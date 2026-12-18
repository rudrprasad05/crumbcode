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
