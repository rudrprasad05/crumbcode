import {
  COOKIE,
  appRedirect,
  discovery,
  oidcConfig,
  pkceChallenge,
  randomToken,
  redirectUri,
  safeReturnPath,
  txCookieOptions,
} from "@/lib/oidc";
import { NextRequest, NextResponse } from "next/server";

// Starts the OIDC login: redirects the browser to Authentik.
export async function GET(req: NextRequest) {
  try {
    const { clientId } = oidcConfig();
    const { authorization_endpoint } = await discovery();

    const state = randomToken();
    const nonce = randomToken();
    const verifier = randomToken();
    const returnTo = safeReturnPath(req.nextUrl.searchParams.get("redirect"));

    const url = new URL(authorization_endpoint);
    url.search = new URLSearchParams({
      response_type: "code",
      client_id: clientId,
      redirect_uri: redirectUri(),
      scope: "openid profile email offline_access",
      state,
      nonce,
      code_challenge: pkceChallenge(verifier),
      code_challenge_method: "S256",
    }).toString();

    const res = NextResponse.redirect(url.toString(), 303);
    res.cookies.set(COOKIE.tx, JSON.stringify({ state, nonce, verifier, returnTo }), txCookieOptions());
    return res;
  } catch {
    return appRedirect("/auth/login?error=config");
  }
}
