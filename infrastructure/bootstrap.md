# Crumbcode production bootstrap (manual, one time)

Pushing a tag `vX.Y.Z` on a commit reachable from `main` builds `crumbcode-api` and `crumbcode-web`, pushes them to ECR, then deploys them to the shared EC2 instance (`.github/workflows/release.yml`, `make tag-release VERSION=1.2.3`).

## What is shared with the other app on the instance, and what is not

| Thing | Crumbcode | Shared |
| --- | --- | --- |
| Instance, Docker daemon, SSM agent | | yes |
| Caddy (ports 80/443) | one extra site file | yes |
| Docker network `kana-edge` | only the aliases `crumbcode-web`, `crumbcode-api` | yes |
| Database | own MySQL container `crumbcode-mysql`, own volume, own network `crumbcode-internal` | no |
| Files | `/opt/crumbcode`, `/var/log/crumbcode` | no |
| Compose project | `crumbcode-app` (`crumbcode-infra` for MySQL) | no |
| Host ports (127.0.0.1 only) | `5180` (api), `3100` (web) | no |
| ECR | `crumbcode-api`, `crumbcode-web` | no |
| SSM | `/crumbcode/prod/api/*`, `/crumbcode/prod/web/*` | no |
| Deploy bucket prefix | `s3://mctechfiji/deploys/crumbcode/` | no |
| IAM | roles `crumbcode-github-build`, `crumbcode-github-deploy`; extra inline policy on the instance role | no |

`deploy.sh` never runs a global prune and never touches containers, images or files it does not own. Check ports `5180` and `3100` are free first: `ss -ltn | grep -E ':(5180|3100)\b'`.

Placeholders: `<ACCOUNT_ID>` = `516670701616`, `<REGION>` = `us-east-1`, `<INSTANCE_ID>` = `i-006ecd0493ff18f9d`, `<BUCKET>` = `mctechfiji` (same as the existing app). Domains below assume `crumbcodefiji.com` / `api.crumbcodefiji.com`.

## 1. ECR
```bash
for r in crumbcode-api crumbcode-web; do
  aws ecr create-repository --region <REGION> --repository-name $r \
    --image-tag-mutability IMMUTABLE --image-scanning-configuration scanOnPush=true
  aws ecr put-lifecycle-policy --region <REGION> --repository-name $r \
    --lifecycle-policy-text file://infrastructure/iam/ecr-lifecycle.json
done
```

## 2. GitHub OIDC roles
The OIDC provider already exists (created for the other app). Create two roles so a job that only builds images can never reach the server:
```bash
aws iam create-role --role-name crumbcode-github-build  --assume-role-policy-document file://infrastructure/iam/github-build-trust.json
aws iam put-role-policy --role-name crumbcode-github-build  --policy-name crumbcode-build  --policy-document file://infrastructure/iam/github-build-policy.json
aws iam create-role --role-name crumbcode-github-deploy --assume-role-policy-document file://infrastructure/iam/github-oidc-trust.json
aws iam put-role-policy --role-name crumbcode-github-deploy --policy-name crumbcode-deploy --policy-document file://infrastructure/iam/github-deploy-policy.json
```
If a job fails with `Not authorized to perform sts:AssumeRoleWithWebIdentity`, print the real `sub` claim and add it to the trust policy (GitHub may send the ID-based form `repo:<OWNER>@<OWNER_ID>/<REPO>@<REPO_ID>:environment:<NAME>`).

## 3. Instance role (additive)
Add a **new** inline policy; leave the existing one alone:
```bash
aws iam put-role-policy --role-name <INSTANCE_ROLE_NAME> --policy-name crumbcode-instance --policy-document file://infrastructure/iam/ec2-instance-policy.json
```
The existing policy already allows `kms:Decrypt` via SSM, which covers the SecureStrings below.

## 4. Directories and network (on the instance, as root)
```bash
mkdir -p /opt/crumbcode/{infra,releases,state,backups} /var/log/crumbcode
chmod 700 /opt/crumbcode/releases /opt/crumbcode/backups
docker network create crumbcode-internal
```

## 5. MySQL
Copy `infrastructure/host/compose.infra.yml` to `/opt/crumbcode/infra/` and create `infra.env` (`chmod 600`, shape in `infra.env.example`; passwords are also kept in SSM `/crumbcode/prod/infra/`), then:
```bash
cd /opt/crumbcode/infra
docker compose -f compose.infra.yml up -d
```
It is capped to a small InnoDB buffer pool (128M). `deploy.sh` reads `MYSQL_ROOT_PASSWORD` and `MYSQL_DATABASE` from inside the container; the app connects as `MYSQL_USER`.

To import existing data: `mysqldump` the old database and pipe it into `docker exec -i crumbcode-mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot "$MYSQL_DATABASE"'` **before** the first release (migrations are idempotent against the existing `__EFMigrationsHistory`).

## 6. Caddy: add the crumbcode site (one-time, zero downtime)
Caddy is owned by the shared stack in `/opt/kana/infra/`. Other apps (sgs) append their blocks to its Caddyfile; do the same:
```bash
cd /opt/kana/infra
cp Caddyfile Caddyfile.bak-crumbcode
cat Caddyfile.crumbcode >> Caddyfile      # file from infrastructure/host/Caddyfile.crumbcode; append with >>, not an editor/sed -i, to keep the bind-mount inode
docker exec kana-caddy caddy validate --config /etc/caddy/Caddyfile
docker exec kana-caddy caddy reload --config /etc/caddy/Caddyfile
```
A reload with a bad config keeps the old one running. Existing sites are untouched.

## 7. DNS
A records to the instance's Elastic IP: `crumbcodefiji.com`, `www`, `api`.

## 8. SSM parameters
Standard tier. The name after the prefix is the env var name. SSM rejects empty values: leave optional keys out. Avoid `$` in values (compose env files interpolate it).

`/crumbcode/prod/api/` (backend):

| Key | Type | Example |
| --- | --- | --- |
| `ConnectionStrings__DefaultConnection` | SecureString | `server=crumbcode-mysql;port=3306;database=crumbcode;user=crumbcode;password=<MYSQL_PASSWORD>;AllowPublicKeyRetrieval=True;SslMode=None;Connection Timeout=60;Default Command Timeout=300;` |
| `OIDC__Authority` | String | `https://auth.procyonfiji.com/application/o/crumbcode/` (Authentik provider issuer URL, with trailing slash) |
| `OIDC__ClientId` | String | client ID of the Authentik provider. Tokens must have this as `aud` |
| `OIDC__RequiredGroup` | String | `crumbcode-admins`. Only tokens whose `groups` claim has this group get the Admin role |
| `AllowedHosts` | String | `*` (Caddy is the edge) or `crumbcodefiji.com;api.crumbcodefiji.com` |
| `AllowedOrigins` | String | `https://crumbcodefiji.com,https://www.crumbcodefiji.com` (comma separated; CORS allowlist, credentials on) |
| `AWS_S3__AccessKey` | SecureString | optional. Leave out (with SecretKey) to use the EC2 instance role instead |
| `AWS_S3__SecretKey` | SecureString | |
| `AWS_S3__BucketName` | String | `mctechfiji` |
| `AWS_S3__FolderName` | String | `crumbcode` |
| `AWS_S3__Region` | String | `us-east-1` |
| `AWS_S3__ServiceURL` | String | optional. Leave out on real AWS (region is used). Only for S3-compatible stores |

`/crumbcode/prod/web/` (frontend):

| Key | Type | Example |
| --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | String | `https://api.crumbcodefiji.com/api/` (what the browser uses; keep the trailing slash) |
| `API_INTERNAL_URL` | String | `http://crumbcode-api:5080/api/` (what Next server code uses, over the Docker network; keep the trailing slash) |
| `APP_URL` | String | `https://crumbcodefiji.com` (public origin; builds the SSO redirect URI `APP_URL/api/auth/callback`) |
| `OIDC_ISSUER` | String | same value as `OIDC__Authority` |
| `OIDC_CLIENT_ID` | String | same value as `OIDC__ClientId` |
| `OIDC_CLIENT_SECRET` | SecureString | client secret of the Authentik provider |

The `ConnectionStrings__DefaultConnection` host must stay `crumbcode-mysql`.

## 9. GitHub
Settings → Environments (these are per repository, so the names do not clash with the other repo):

| Environment | Required reviewers | Deployment branches and tags |
| --- | --- | --- |
| `release-build` | none | **Selected tags** only: `v*` |
| `production` | **you** | **Selected tags** only: `v*` |

Add a **tag ruleset** for `v*` (restrict creations, updates, deletions; bypass = you only).

Repository variables (Settings → Secrets and variables → Actions → Variables). Docker Hub secrets are no longer used:

| Variable | Value |
| --- | --- |
| `AWS_REGION` | `us-east-1` |
| `AWS_BUILD_ROLE_ARN` | `arn:aws:iam::516670701616:role/crumbcode-github-build` |
| `AWS_DEPLOY_ROLE_ARN` | `arn:aws:iam::516670701616:role/crumbcode-github-deploy` |
| `ECR_REGISTRY` | `516670701616.dkr.ecr.us-east-1.amazonaws.com` |
| `DEPLOY_BUCKET` | `mctechfiji` |
| `EC2_INSTANCE_ID` | `i-006ecd0493ff18f9d` |
| `DEPLOY_PLATFORM` | `linux/amd64` (or `linux/arm64` if the instance is Graviton; must match the instance) |

## 10. First release
```bash
make tag-release VERSION=0.1.0     # git tag v0.1.0 && git push origin v0.1.0
```
Approve the `production` environment when prompted. Check `https://api.crumbcodefiji.com/health` and `https://crumbcodefiji.com`.

## 11. Operations
- Log of the last deploy: SSM session, `cat /var/log/crumbcode/last-deploy.log`.
- A failed deploy rolls back by itself: new containers removed, database restored from `/opt/crumbcode/backups/pre-deploy.sql`, previous release restarted. Exit code 2 means the rollback failed: fix by hand.
- Manual rollback: `p=$(cat /opt/crumbcode/state/previous); cur=$(cat /opt/crumbcode/state/current)`; `TAG=$cur ECR_REGISTRY=<registry> docker compose -f /opt/crumbcode/releases/$cur/compose.app.yml down`; start `releases/$p/compose.app.yml` the same way with `up -d`; swap the two state files. Restore the dump too if the newer release migrated.
- Only the latest pre-deploy dump is kept. No nightly off-host backup is set up here; add EBS snapshots or a `mysqldump` timer.
- Deploys briefly stop crumbcode (not the other app) while migrations run.

## 12. How the browser, Next and the API talk
- Browser to Next: `https://crumbcodefiji.com`. Sign-in is SSO: `/api/auth/login` redirects to Authentik (authorization code + PKCE), `/api/auth/callback` exchanges the code and stores the tokens in HttpOnly cookies on the Next origin. `/api/auth/refresh` renews the access token silently.
- Next server actions call the API over `API_INTERNAL_URL` (Docker network) with `Authorization: Bearer <token>`.
- Browser code that calls the API directly (media download) uses `NEXT_PUBLIC_API_BASE_URL`; the API's CORS allows only `AllowedOrigins`.
- `NEXT_PUBLIC_API_BASE_URL` is baked into the image as a placeholder and swapped at container start, so one image works for any environment.


## 13. Authentik setup (the only admin login)
There are no local accounts. Whoever can sign in to Authentik **and** is in the group below is the admin.
1. Directory → Groups → create `crumbcode-admins`; add only the admin user.
2. Applications → Providers → create an **OAuth2/OpenID Provider**: client type Confidential, signing key = an RSA certificate (RS256), redirect URI (strict) `https://crumbcodefiji.com/api/auth/callback`, post-logout redirect URI `https://crumbcodefiji.com/`, scopes `openid`, `email`, `profile`, `offline_access`, access token validity 30 to 60 minutes, refresh token validity as long as you want a session to last.
3. Make sure the `profile` scope mapping returns `groups` (the default "authentik default OAuth Mapping: OpenID 'profile'" does). Decode an access token once to confirm `groups` and `aud` (= client ID) are present.
4. Applications → create application slug `crumbcode` using that provider. Open its **Policy / Group / User Bindings** tab, bind the group `crumbcode-admins`, and keep "Enforce policy" on. Users outside the group cannot even start a login.
5. Copy the client ID and secret into the SSM parameters above (`OIDC__ClientId`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`).
Defense in depth: the API independently checks signature, issuer, audience, lifetime and the `groups` claim, so a token for another Authentik app or a user outside the group gets 401 or 403.
