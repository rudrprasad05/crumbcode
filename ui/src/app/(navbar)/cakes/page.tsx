import CakeCard from "@/components/home/cake-card";
import Footer from "@/components/global/footer";
import { PageLinks } from "@/components/global/PageLinks";
import { GetSiteSettings } from "@/actions/Site";
import { getSiteCakes, parsePage } from "@/lib/site-data";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cakes",
  description:
    "Browse every cake from Crumb Code: birthday, wedding and custom celebration cakes, baked fresh in Fiji.",
  alternates: { canonical: "/cakes" },
};

const PAGE_SIZE = 12;

export default async function CakesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const page = parsePage((await searchParams).page);
  const [res, settings] = await Promise.all([
    getSiteCakes(page, PAGE_SIZE),
    GetSiteSettings(),
  ]);
  const cakes = res?.data ?? [];

  return (
    <>
      <section className="py-12 container mx-auto px-4 min-h-[60vh]">
        <h1 className="text-3xl font-bold text-gray-900">Our Cakes</h1>
        <p className="text-gray-600 mt-2 mb-8">
          Every cake is made to order. Tap a cake for details and allergens.
        </p>
        {cakes.length === 0 ? (
          <p className="text-gray-500">No cakes to show right now.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {cakes.map((cake) => (
              <CakeCard key={cake.uuid} cake={cake} />
            ))}
          </div>
        )}
        <PageLinks
          basePath="/cakes"
          page={page}
          totalPages={res?.meta?.totalPages ?? 1}
        />
      </section>
      <Footer settings={settings} />
    </>
  );
}
