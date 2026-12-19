// Server-side reads for the public site. Each call uses the Next.js data cache,
// so pages render on request but only hit the API once per `revalidate` window.
// Signed S3 image URLs last 1 hour, so keep `revalidate` well under that.

import { API_BASE_URL } from "@/lib/axios";
import { ApiResponse, Cake, Media, SocialMedia } from "@/types";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://crumbcodefiji.com"
).replace(/\/$/, "");

const REVALIDATE_SECONDS = 60;

async function siteFetch<T>(
  path: string,
  tags: string[] = [],
): Promise<ApiResponse<T> | null> {
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      next: { revalidate: REVALIDATE_SECONDS, tags: ["site", ...tags] },
    });
    if (!res.ok) return null;
    return (await res.json()) as ApiResponse<T>;
  } catch {
    // API down or unreachable (e.g. during `next build`): render the empty state.
    return null;
  }
}

export function getSiteCakes(pageNumber = 1, pageSize = 12) {
  return siteFetch<Cake[]>(
    `site/get-all-cakes?pageNumber=${pageNumber}&pageSize=${pageSize}&sortBy=DSC`,
    ["site-cakes"],
  );
}

export async function getSiteCake(uuid: string): Promise<Cake | null> {
  const res = await siteFetch<Cake>(
    `site/cake/${encodeURIComponent(uuid)}`,
    ["site-cakes"],
  );
  return res?.data ?? null;
}

export function getGalleryMedia(pageNumber = 1, pageSize = 20) {
  return siteFetch<Media[]>(
    `site/get-all-media?pageNumber=${pageNumber}&pageSize=${pageSize}&sortBy=DSC`,
    ["site-media"],
  );
}

export async function getSiteSocials(): Promise<SocialMedia[]> {
  const res = await siteFetch<SocialMedia[]>(
    "site/get-all-social-media?pageSize=20&sortBy=ASC",
    ["site-social"],
  );
  return res?.data ?? [];
}

/** Reads `?page=` safely. */
export function parsePage(value: string | string[] | undefined): number {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(n) && n > 0 ? n : 1;
}
