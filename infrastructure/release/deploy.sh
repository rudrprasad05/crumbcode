#!/usr/bin/env bash
# Usage: deploy.sh <tag> <ecr_registry> <aws_region>
# Exit codes: 0 deployed | 1 failed, rolled back | 2 failed, rollback failed | 3 aborted, nothing changed
# Touches only /opt/crumbcode, the crumbcode-app compose project and crumbcode-* images and containers.
set -Eeuo pipefail

TAG="${1:?usage: deploy.sh <tag> <ecr_registry> <aws_region>}"
ECR_REGISTRY="${2:?missing ecr_registry}"
AWS_REGION="${3:?missing aws_region}"

ROOT=/opt/crumbcode
RELEASES="$ROOT/releases"
STATE="$ROOT/state"
BACKUP="$ROOT/backups/pre-deploy.sql"
INFRA_ENV="$ROOT/infra/infra.env"
LOG_DIR=/var/log/crumbcode
SSM_API_PATH=/crumbcode/prod/api/
SSM_WEB_PATH=/crumbcode/prod/web/
MYSQL_CONTAINER=crumbcode-mysql
API_HEALTH_URL=http://127.0.0.1:5180/health
WEB_HEALTH_URL=http://127.0.0.1:3100/

CURRENT=""
MIGRATION_STARTED=0
ROLLING_BACK=0
STEP="setup"

mkdir -p "$LOG_DIR" "$STATE"
exec > >(tee "$LOG_DIR/last-deploy.log") 2>&1

log() { printf '%s %s\n' "$(date -u +%FT%TZ)" "$*"; }

compose_for() { # <tag> <compose args...>
  local t="$1"; shift
  TAG="$t" ECR_REGISTRY="$ECR_REGISTRY" docker compose -f "$RELEASES/$t/compose.app.yml" "$@"
}

health_ok_once() {
  curl -fsS --max-time 5 "$API_HEALTH_URL" >/dev/null \
    && curl -fsS --max-time 5 -o /dev/null "$WEB_HEALTH_URL"
}

# Both endpoints must pass 3 times in a row within 120 s, then no container may be restarting/exited.
check_health() { # <tag>
  local t="$1" deadline=$((SECONDS + 120)) streak=0
  while (( SECONDS < deadline )); do
    if health_ok_once; then streak=$((streak + 1)); else streak=0; fi
    if (( streak >= 3 )); then
      if compose_for "$t" ps --format '{{.Service}} {{.State}}' | grep -Eq ' (restarting|exited|dead)$'; then
        log "container in bad state after health passed"; return 1
      fi
      return 0
    fi
    sleep 3
  done
  log "health check timed out"
  return 1
}

# Reads KEY from infra.env without sourcing it.
infra_val() { grep -E "^$1=" "$INFRA_ENV" | head -n1 | cut -d= -f2-; }

mysql_in_container() { # reads SQL on stdin; the password never reaches argv or the log
  docker exec -i "$MYSQL_CONTAINER" sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot "$@"' sh "$@"
}

abort() { # nothing live changed
  log "ABORT (step: $STEP): $*"
  exit 3
}

rollback() {
  local code=$?
  trap - ERR
  set +e
  set +o pipefail
  if (( ROLLING_BACK )); then return; fi
  ROLLING_BACK=1
  log "FAILURE in step: $STEP (exit $code). Rolling back."

  if [[ -f "$RELEASES/$TAG/compose.app.yml" ]]; then
    log "--- last 200 log lines of new release ---"
    compose_for "$TAG" logs --no-color --tail 200 crumbcode-api crumbcode-web 2>&1
    log "--- end logs ---"
    compose_for "$TAG" down --remove-orphans
    docker rmi "$ECR_REGISTRY/crumbcode-api:$TAG" "$ECR_REGISTRY/crumbcode-web:$TAG"
  fi

  local failed=0
  if (( MIGRATION_STARTED )); then
    log "Restoring database from $BACKUP"
    local db; db="$(infra_val MYSQL_DATABASE)"
    mysql_in_container -e "DROP DATABASE IF EXISTS \`$db\`; CREATE DATABASE \`$db\`;" || failed=1
    if (( ! failed )); then
      mysql_in_container "$db" < "$BACKUP" || failed=1
    fi
    (( failed )) && log "database restore FAILED"
  fi

  if [[ -n "$CURRENT" ]]; then
    if (( failed )); then
      log "ROLLBACK FAILED (database restore). Previous version not started."
      exit 2
    fi
    log "Starting previous release $CURRENT"
    if compose_for "$CURRENT" up -d && check_health "$CURRENT"; then
      log "Rolled back to $CURRENT"
      rm -rf "${RELEASES:?}/$TAG"
      exit 1
    fi
    log "ROLLBACK FAILED: previous release $CURRENT is not healthy"
    exit 2
  fi

  rm -rf "${RELEASES:?}/$TAG"
  if (( failed )); then log "ROLLBACK FAILED"; exit 2; fi
  log "First deploy failed; nothing to restore."
  exit 1
}

fail() { log "ERROR: $*"; rollback; }

# Writes every SSM parameter under <path> to <out> as KEY=value. Parameter names after the path are the env var names.
render_env() { # <ssm path> <out file>
  local path="$1" out="$2" tmp token="" resp
  tmp="$(mktemp "$RELEASES/$TAG/.env.XXXXXX")"
  chmod 600 "$tmp"
  while :; do
    if [[ -n "$token" ]]; then
      resp="$(aws ssm get-parameters-by-path --region "$AWS_REGION" --path "$path" --recursive \
        --with-decryption --max-items 100 --starting-token "$token" --output json)"
    else
      resp="$(aws ssm get-parameters-by-path --region "$AWS_REGION" --path "$path" --recursive \
        --with-decryption --max-items 100 --output json)"
    fi
    jq -r --arg p "$path" '.Parameters[] | "\(.Name | ltrimstr($p))=\(.Value | gsub("\n"; "\\n"))"' <<<"$resp" >>"$tmp"
    token="$(jq -r '.NextToken // empty' <<<"$resp")"
    [[ -n "$token" ]] || break
  done
  mv "$tmp" "$out"
  chmod 600 "$out"
}

main() {
  [[ "$TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || abort "invalid tag '$TAG'"
  exec 9>"$STATE/deploy.lock"
  flock -n 9 || abort "another deploy is running"
  log "Deploy $TAG started"

  [[ -f "$STATE/current" ]] && CURRENT="$(tr -d '[:space:]' < "$STATE/current")"
  if [[ "$TAG" == "$CURRENT" ]]; then log "$TAG already live"; exit 0; fi
  [[ -n "$(infra_val MYSQL_DATABASE)" ]] || abort "cannot read MYSQL_DATABASE from $INFRA_ENV"

  # --- 1. Prepare (old version keeps serving) ---
  STEP="prepare"
  trap 'abort "prepare failed at line $LINENO"' ERR
  command -v jq >/dev/null || abort "jq is required on the host"
  aws ecr get-login-password --region "$AWS_REGION" | docker login --username AWS --password-stdin "$ECR_REGISTRY"
  log "Rendering env files from SSM"
  render_env "$SSM_API_PATH" "$RELEASES/$TAG/api.env"
  render_env "$SSM_WEB_PATH" "$RELEASES/$TAG/web.env"
  grep -q '^ConnectionStrings__DefaultConnection=' "$RELEASES/$TAG/api.env" || abort "ConnectionStrings__DefaultConnection missing in $SSM_API_PATH"
  grep -q '^NEXT_PUBLIC_API_BASE_URL=' "$RELEASES/$TAG/web.env" || abort "NEXT_PUBLIC_API_BASE_URL missing in $SSM_WEB_PATH"
  log "Pulling images"
  compose_for "$TAG" pull
  docker network inspect kana-edge >/dev/null
  docker network inspect crumbcode-internal >/dev/null
  [[ "$(docker inspect -f '{{.State.Health.Status}}' "$MYSQL_CONTAINER")" == "healthy" ]] \
    || abort "$MYSQL_CONTAINER is not healthy"

  # --- 2. Backup ---
  STEP="backup"
  mkdir -p "$(dirname "$BACKUP")"
  docker exec "$MYSQL_CONTAINER" sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysqldump -uroot --single-transaction --routines --triggers "$MYSQL_DATABASE"' > "$BACKUP.tmp"
  tail -n 1 "$BACKUP.tmp" | grep -q 'Dump completed' || abort "backup is incomplete"
  mv "$BACKUP.tmp" "$BACKUP"
  log "Backup written ($(du -h "$BACKUP" | cut -f1))"

  # --- 3. Arm rollback ---
  trap rollback ERR

  # --- 4. Stop old ---
  STEP="stop-old"
  if [[ -n "$CURRENT" ]]; then
    log "Stopping $CURRENT"
    compose_for "$CURRENT" down
  fi

  # --- 5. Migrate ---
  STEP="migrate"
  MIGRATION_STARTED=1
  log "Running migrations"
  compose_for "$TAG" run --rm --no-deps crumbcode-api --migrate

  # --- 6. Start new ---
  STEP="start"
  log "Starting $TAG"
  compose_for "$TAG" up -d

  # --- 7. Health ---
  STEP="health"
  check_health "$TAG" || fail "new release unhealthy"

  # --- 8. Success ---
  STEP="finalize"
  trap - ERR
  set +e
  [[ -n "$CURRENT" ]] && printf '%s\n' "$CURRENT" > "$STATE/previous.tmp" && mv "$STATE/previous.tmp" "$STATE/previous"
  printf '%s\n' "$TAG" > "$STATE/current.tmp" && mv "$STATE/current.tmp" "$STATE/current"
  local previous=""
  [[ -f "$STATE/previous" ]] && previous="$(tr -d '[:space:]' < "$STATE/previous")"
  local d name
  for d in "$RELEASES"/*/; do
    name="$(basename "$d")"
    [[ "$name" == "$TAG" || "$name" == "$previous" ]] || rm -rf "${RELEASES:?}/$name"
  done
  # Only crumbcode images; no global prune, other apps share this Docker daemon.
  docker image ls --format '{{.Repository}} {{.Tag}}' | while read -r repo tag; do
    case "$repo" in
      */crumbcode-api|*/crumbcode-web)
        [[ "$tag" == "$TAG" || "$tag" == "$previous" ]] || docker rmi "$repo:$tag" ;;
    esac
  done
  log "Deploy $TAG succeeded (previous: ${previous:-none})"
  exit 0
}

main
