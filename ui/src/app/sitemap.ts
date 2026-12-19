import { getSiteCakes, SITE_URL } from "@/lib/site-data";
import type { MetadataRoute } from "next";

// Built per request (data is cached 60s) so it is never frozen at build time
// when the API is unreachable.
export const dynamic = "force-dynamic";

const MAX_PAGES = 20; // 20 x 100 cakes

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/cakes`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/gallery`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/contact`, lastModified: now, changeFrequency: "yearly", priority: 0.5 },
  ];

  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await getSiteCakes(page, 100);
    for (const cake of res?.data ?? []) {
      entries.push({
        url: `${SITE_URL}/cakes/${cake.uuid}`,
        lastModified: new Date(cake.updatedOn),
        changeFrequency: "monthly",
        priority: 0.8,
      });
    }
    if (!res || page >= (res.meta?.totalPages ?? 1)) break;
  }

  return entries;
}
