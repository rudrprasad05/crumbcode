import { API_BASE_URL } from "@/lib/axios";
import { NextRequest, NextResponse } from "next/server";

// Streams an admin-only download through the Next server so the browser never needs the token.
export async function GET(req: NextRequest) {
  const token = req.cookies.get("token")?.value;
  const uuid = req.nextUrl.searchParams.get("uuid");
  if (!token || !uuid) return new NextResponse(null, { status: 401 });

  const res = await fetch(
    `${API_BASE_URL}media/download?uuid=${encodeURIComponent(uuid)}`,
    { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" },
  );
  if (!res.ok || !res.body) return new NextResponse(null, { status: res.status });

  const headers = new Headers();
  for (const h of ["content-type", "content-disposition", "content-length"]) {
    const v = res.headers.get(h);
    if (v) headers.set(h, v);
  }
  headers.set("X-Content-Type-Options", "nosniff");
  return new NextResponse(res.body, { status: 200, headers });
}
