import { GetSiteSettings } from "@/actions/Site";
import { GalleryImage } from "@/components/gallery/GalleryImage";
import Footer from "@/components/global/footer";
import { PageLinks } from "@/components/global/PageLinks";
import { getGalleryMedia, parsePage } from "@/lib/site-data";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gallery",
  description:
    "Photos of cakes, celebrations and events from Crumb Code in Fiji.",
  alternates: { canonical: "/gallery" },
};

const PAGE_SIZE = 20;

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const page = parsePage((await searchParams).page);
  const [res, settings] = await Promise.all([
    getGalleryMedia(page, PAGE_SIZE),
    GetSiteSettings(),
  ]);
  const items = res?.data ?? [];

  return (
    <>
      <section className="container mx-auto px-4 py-12 min-h-[60vh]">
        <h1 className="text-3xl font-bold text-gray-900">Gallery</h1>
        <p className="text-gray-600 mt-2 mb-8">
          A collection of memories, cakes and events from Crumb Code
        </p>
        {items.length === 0 ? (
          <p className="text-gray-500">No photos yet.</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
            {items.map((item) => (
              <GalleryImage key={item.uuid} item={item} />
            ))}
          </div>
        )}
        <PageLinks
          basePath="/gallery"
          page={page}
          totalPages={res?.meta?.totalPages ?? 1}
        />
      </section>
      <Footer settings={settings} />
    </>
  );
}
