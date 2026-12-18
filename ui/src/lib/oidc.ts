import "server-only";
import { createHash, randomBytes } from "crypto";
import { NextResponse } from "next/server";

// Sign-in is delegated to Authentik (OIDC authorization code + PKCE, confidential client).
// Tokens live only in HttpOnly cookies on this origin; browser code never sees them.

export const COOKIE = {
  access: "token", // access token (JWT). The API validates it.
  refresh: "refresh_token",
  idToken: "id_token", // only used as id_token_hint on logout
  tx: "oidc_tx", // short-lived login transaction (state, nonce, PKCE verifier, return path)
} as const;

type Discovery = {
  issuer: string;
  authorization_endpoint: string;
  token_endpoint: string;
  end_session_endpoint?: string;
};

export type TokenSet = {
  access_token: string;
  refresh_token?: string;
  id_token?: string;
  expires_in?: number;
};

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
}

export const oidcConfig = () => ({
  issuer: required("OIDC_ISSUER"), // e.g. https://auth.procyonfiji.com/application/o/crumbcode/
  clientId: required("OIDC_CLIENT_ID"),
  clientSecret: required("OIDC_CLIENT_SECRET"),
  appUrl: required("APP_URL").replace(/\/+$/, ""), // public origin of this site
});

export const redirectUri = () => `${oidcConfig().appUrl}/api/auth/callback`;

let discoveryCache: { at: number; doc: Discovery } | null = null;

export async function discovery(): Promise<Discovery> {
  if (discoveryCache && Date.now() - discoveryCache.at < 10 * 60_000) return discoveryCache.doc;
  const base = oidcConfig().issuer.replace(/\/?$/, "/");
  const res = await fetch(`${base}.well-known/openid-configuration`, { cache: "no-store" });
  if (!res.ok) throw new Error(`OIDC discovery failed: ${res.status}`);
  const doc = (await res.json()) as Discovery;
  discoveryCache = { at: Date.now(), doc };
  return doc;
}

const b64url = (b: Buffer) => b.toString("base64url");
export const randomToken = () => b64url(randomBytes(32));
export const pkceChallenge = (verifier: string) => b64url(createHash("sha256").update(verifier).digest());

/** Only same-site absolute paths: blocks open redirects. */
export function safeReturnPath(p: string | null | undefined): string {
  return p && /^\/(?!\/|\\)/.test(p) ? p : "/admin";
}

async function tokenRequest(params: Record<string, string>): Promise<TokenSet | null> {
  const { clientId, clientSecret } = oidcConfig();
  const { token_endpoint } = await discovery();
  const res = await fetch(token_endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${encodeURIComponent(clientId)}:${encodeURIComponent(clientSecret)}`).toString("base64")}`,
    },
    body: new URLSearchParams(params),
    cache: "no-store",
  });
  if (!res.ok) return null;
  return (await res.json()) as TokenSet;
}

export const exchangeCode = (code: string, verifier: string) =>
  tokenRequest({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri(),
    code_verifier: verifier,
  });

export const refreshTokens = (refreshToken: string) =>
  tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken });

/** Reads a claim from a JWT we just received directly from the token endpoint (no signature check needed there). */
export function jwtClaim(jwt: string | undefined, claim: string): unknown {
  try {
    return JSON.parse(Buffer.from(jwt!.split(".")[1], "base64url").toString())[claim];
  } catch {
    return undefined;
  }
}

const secure = () => oidcConfig().appUrl.startsWith("https://");

export function setSession(res: NextResponse, t: TokenSet) {
  const base = { httpOnly: true, secure: secure(), sameSite: "lax" as const };
  // Lax, not Strict: the callback is reached from another site, and Strict cookies are
  // withheld on the redirect chain that follows. Lax still blocks cross-site POSTs.
  res.cookies.set(COOKIE.access, t.access_token, {
    ...base,
    path: "/",
    maxAge: Math.max(30, (t.expires_in ?? 300) - 10),
  });
  if (t.refresh_token)
    res.cookies.set(COOKIE.refresh, t.refresh_token, { ...base, path: "/api/auth", maxAge: 60 * 60 * 24 * 30 });
  if (t.id_token)
    res.cookies.set(COOKIE.idToken, t.id_token, { ...base, path: "/api/auth", maxAge: 60 * 60 * 24 * 30 });
}

export function clearSession(res: NextResponse) {
  res.cookies.set(COOKIE.access, "", { path: "/", maxAge: 0 });
  res.cookies.set(COOKIE.refresh, "", { path: "/api/auth", maxAge: 0 });
  res.cookies.set(COOKIE.idToken, "", { path: "/api/auth", maxAge: 0 });
  res.cookies.set(COOKIE.tx, "", { path: "/api/auth", maxAge: 0 });
}

export const txCookieOptions = () => ({
  httpOnly: true,
  secure: secure(),
  sameSite: "lax" as const,
  path: "/api/auth",
  maxAge: 600,
});

/** Absolute URL on the public origin (req.url behind a proxy is the internal one). */
export const appRedirect = (path: string) => NextResponse.redirect(`${oidcConfig().appUrl}${path}`, 303);
