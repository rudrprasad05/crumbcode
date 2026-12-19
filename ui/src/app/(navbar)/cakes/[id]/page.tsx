import { GetSiteSettings } from "@/actions/Site";
import Footer from "@/components/global/footer";
import { JsonLd } from "@/components/global/JsonLd";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { getSiteCake, SITE_URL } from "@/lib/site-data";
import { CakeTypeColorClasses } from "@/types";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cake = await getSiteCake((await params).id);
  if (!cake) return { title: "Cake not found" };

  const description =
    cake.description?.slice(0, 160) || `${cake.name} from Crumb Code.`;
  return {
    title: cake.name,
    description,
    alternates: { canonical: `/cakes/${cake.uuid}` },
    openGraph: {
      title: cake.name,
      description,
      url: `/cakes/${cake.uuid}`,
      // Signed S3 URLs expire, so share previews use the stable site image.
      images: [{ url: "/place-holder-cake.jpeg", alt: cake.name }],
    },
  };
}

export default async function CakePage({ params }: Props) {
  const { id } = await params;
  const [cake, settings] = await Promise.all([getSiteCake(id), GetSiteSettings()]);
  if (!cake) notFound();

  const allergens = cake.allergens ?? [];
  const url = `${SITE_URL}/cakes/${cake.uuid}`;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: cake.name,
          description: cake.description,
          url,
          image: `${SITE_URL}/place-holder-cake.jpeg`,
          ...(cake.cakeType ? { category: cake.cakeType.name } : {}),
          brand: { "@type": "Brand", name: settings?.siteName || "Crumb Code" },
          ...(cake.price > 0
            ? {
                offers: {
                  "@type": "Offer",
                  price: cake.price,
                  priceCurrency: "FJD",
                  availability: "https://schema.org/InStock",
                  url,
                },
              }
            : {}),
        }}
      />
      <section className="container mx-auto px-4 py-12 min-h-[60vh]">
        <nav className="text-sm text-gray-500 mb-6">
          <Link href="/" className="hover:underline">
            Home
          </Link>{" "}
          /{" "}
          <Link href="/cakes" className="hover:underline">
            Cakes
          </Link>{" "}
          / <span className="text-gray-800">{cake.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-gray-100">
            <Image
              src={cake.media?.url || "/place-holder-cake.jpeg"}
              alt={cake.media?.altText || cake.name}
              fill
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>

          <div className="flex flex-col gap-4">
            {cake.cakeType && (
              <Badge
                className={cn(
                  "text-white w-fit",
                  CakeTypeColorClasses[cake.cakeType.color],
                )}
              >
                {cake.cakeType.name}
              </Badge>
            )}
            <h1 className="text-4xl font-bold text-gray-900">{cake.name}</h1>
            {cake.price > 0 && (
              <p className="text-2xl font-semibold text-rose-600">
                From ${cake.price}
              </p>
            )}
            <p className="text-gray-700 whitespace-pre-line">{cake.description}</p>

            {allergens.length > 0 && (
              <div>
                <h2 className="font-semibold text-gray-900 mb-2">Allergens</h2>
                <ul className="flex flex-wrap gap-2">
                  {allergens.map((a) => (
                    <li
                      key={a.uuid}
                      className="text-sm bg-amber-50 border border-amber-200 text-amber-900 px-3 py-1 rounded-full"
                    >
                      {a.name}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <Link
              href="/contact"
              className="mt-4 w-fit bg-rose-600 text-white px-6 py-3 rounded-md hover:bg-rose-700 transition-colors"
            >
              Order this cake
            </Link>
          </div>
        </div>
      </section>
      <Footer settings={settings} />
    </>
  );
}
