import { NextRequest, NextResponse } from "next/server";

// Cheap first gate for /admin. Real checks (signature, group) happen in the admin layout
// and on every API call. No access token: /api/auth/refresh renews it silently if a refresh
// token exists (that cookie is scoped to /api/auth, so only that route can see it), otherwise
// it starts the SSO login. GET only, so server actions never get redirected mid-POST.
export function middleware(req: NextRequest) {
  if (req.cookies.get("token")?.value) return NextResponse.next();

  const back = encodeURIComponent(req.nextUrl.pathname);
  const target =
    req.method === "GET" ? `/api/auth/refresh?redirect=${back}` : `/auth/login?redirect=${back}`;
  return NextResponse.redirect(new URL(target, req.url));
}

export const config = {
  matcher: ["/admin/:path*"],
};
