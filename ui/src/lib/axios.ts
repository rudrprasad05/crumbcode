import axios from "axios";

// Server code (server actions, route handlers) talks to the API over the internal
// network via API_INTERNAL_URL; the browser uses the public URL.
export const API_BASE_URL =
  typeof window === "undefined"
    ? process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_BASE_URL
    : process.env.NEXT_PUBLIC_API_BASE_URL;

// Auth is a HttpOnly cookie held by the Next server; browser code never sees a token.
export const axiosGlobal = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  withCredentials: true,
});

// Server actions attach the admin token from the HttpOnly cookie when a call does not set
// Authorization itself, so a forgotten header can no longer turn an admin call into a 401.
if (typeof window === "undefined") {
  axiosGlobal.interceptors.request.use(async (config) => {
    if (!config.headers.Authorization) {
      try {
        const { cookies } = await import("next/headers");
        const token = (await cookies()).get("token")?.value;
        if (token) config.headers.Authorization = `Bearer ${token}`;
      } catch {
        // Outside a request scope (build time): send the call without a token.
      }
    }
    return config;
  });
}
