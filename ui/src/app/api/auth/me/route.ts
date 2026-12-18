import { API_BASE_URL } from "@/lib/axios";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const token = req.cookies.get("token")?.value;
  if (!token) return NextResponse.json({ user: null }, { status: 401 });

  const res = await fetch(`${API_BASE_URL}auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  }).catch(() => null);

  if (!res || !res.ok) return NextResponse.json({ user: null }, { status: 401 });
  const body = await res.json();
  return NextResponse.json({ user: body.data });
}
