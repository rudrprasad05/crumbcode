import { COOKIE, appRedirect, clearSession, exchangeCode, jwtClaim, safeReturnPath, setSession } from "@/lib/oidc";
import { NextRequest } from "next/server";

// Authentik sends the browser back here with ?code&state.
export async function GET(req: NextRequest) {
  const fail = (reason: string) => {
    const res = appRedirect(`/auth/login?error=${reason}`);
    clearSession(res);
    return res;
  };

  const params = req.nextUrl.searchParams;
  if (params.get("error")) return fail("denied");

  let tx: { state: string; nonce: string; verifier: string; returnTo: string };
  try {
    tx = JSON.parse(req.cookies.get(COOKIE.tx)?.value ?? "");
  } catch {
    return fail("expired");
  }

  const code = params.get("code");
  if (!code || !tx.state || params.get("state") !== tx.state) return fail("state");

  try {
    const tokens = await exchangeCode(code, tx.verifier);
    if (!tokens?.access_token) return fail("exchange");
    if (jwtClaim(tokens.id_token, "nonce") !== tx.nonce) return fail("nonce");

    const res = appRedirect(safeReturnPath(tx.returnTo));
    setSession(res, tokens);
    res.cookies.set(COOKIE.tx, "", { path: "/api/auth", maxAge: 0 });
    return res;
  } catch {
    return fail("exchange");
  }
}
