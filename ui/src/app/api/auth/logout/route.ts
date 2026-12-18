import { COOKIE, clearSession, discovery, oidcConfig } from "@/lib/oidc";
import { NextRequest, NextResponse } from "next/server";

// Clears the local session and tells the browser where Authentik's end-session page is,
// so "log out" also ends the SSO session instead of logging straight back in.
export async function POST(req: NextRequest) {
  let redirectTo = "/";
  try {
    const { end_session_endpoint } = await discovery();
    if (end_session_endpoint) {
      const url = new URL(end_session_endpoint);
      const idToken = req.cookies.get(COOKIE.idToken)?.value;
      if (idToken) url.searchParams.set("id_token_hint", idToken);
      url.searchParams.set("post_logout_redirect_uri", `${oidcConfig().appUrl}/`);
      redirectTo = url.toString();
    }
  } catch {
    // Authentik unreachable: still log out locally.
  }
  const res = NextResponse.json({ success: true, redirectTo });
  clearSession(res);
  return res;
}
