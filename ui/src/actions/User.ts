"use server";

import { cookies } from "next/headers";

export async function GetToken(): Promise<string | undefined> {
  const a = await cookies();
  return a.get("token")?.value || undefined;
}
