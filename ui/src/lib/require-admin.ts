import "server-only";
import { API_BASE_URL } from "@/lib/axios";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export type AdminUser = { id: string; username: string; email: string; role: string };

/** Server-side guard: asks the API whether the session cookie is a valid Admin session. */
export async function requireAdmin(): Promise<AdminUser> {
  const token = (await cookies()).get("token")?.value;
  if (!token) redirect("/api/auth/login?redirect=/admin");

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch {
    redirect("/error/internal-server-error");
  }
  if (res.status === 403) redirect("/auth/login?error=denied");
  if (!res.ok) redirect("/api/auth/login?redirect=/admin");

  const body = await res.json();
  return body.data as AdminUser;
}
