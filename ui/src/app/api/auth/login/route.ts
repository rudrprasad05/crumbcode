import { API_BASE_URL } from "@/lib/axios";
import { ApiResponse, User } from "@/types";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    const apiBaseUrl = API_BASE_URL;
    const response = await fetch(`${apiBaseUrl}auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
      credentials: "include",
    });

    const data: ApiResponse<User> = await response.json();
    const resp: ApiResponse<User> = {
      ...data,
      data: {
        id: data.data?.id || "",
        username: data.data?.username || "",
        email: data.data?.email || "",
        token: data.data?.token,
        role: data.data?.role || "",
      },
    } as ApiResponse<User>;

    const setCookieHeader = response.headers.get("set-cookie");
    const headers = new Headers();
    if (setCookieHeader) {
      headers.append("Set-Cookie", setCookieHeader);
    }

    return new NextResponse(JSON.stringify({ ...resp }), {
      status: 200,
      headers,
    });
  } catch (error) {
    console.error("Login error:", error);
    return new NextResponse(
      JSON.stringify({ message: "Internal server error" }),
      {
        status: 500,
      },
    );
  }
}
