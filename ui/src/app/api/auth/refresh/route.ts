import { COOKIE, appRedirect, clearSession, refreshTokens, safeReturnPath, setSession } from "@/lib/oidc";
import { NextRequest, NextResponse } from "next/server";

// Silent renewal when the short-lived access token cookie has expired. Path is /api/auth
// so the refresh token cookie is only ever sent to these routes.
export async function GET(req: NextRequest) {
  const back = safeReturnPath(req.nextUrl.searchParams.get("redirect"));
  const refresh = req.cookies.get(COOKIE.refresh)?.value;

  const toLogin = () => {
    const res = appRedirect(`/api/auth/login?redirect=${encodeURIComponent(back)}`);
    clearSession(res);
    return res;
  };
  if (!refresh) return toLogin();

  try {
    const tokens = await refreshTokens(refresh);
    if (!tokens?.access_token) return toLogin();
    const res = appRedirect(back);
    setSession(res, tokens);
    return res;
  } catch {
    return NextResponse.json({ message: "refresh failed" }, { status: 502 });
  }
}
