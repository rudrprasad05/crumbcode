import { GetSiteSettings } from "@/actions/Site";
import { JsonLd } from "@/components/global/JsonLd";
import { getSiteSocials, SITE_URL } from "@/lib/site-data";
import type { Metadata } from "next";
import Footer from "../../components/global/footer";
import AboutSection from "../../components/home/about-section";
import { GotOccasionComingUp } from "../../components/home/call-to-actions";
import ContactSection from "../../components/home/contact-section";
import FeaturesSection from "../../components/home/feature-section";
import Hero from "../../components/home/hero";
import PopularCakes from "../../components/home/popular-cakes";

// Rendered per request from cached API data (60s). Not prerendered at build,
// because the API is not reachable during `next build`.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await GetSiteSettings();
  return {
    alternates: { canonical: "/" },
    ...(settings?.metaDescription ? { description: settings.metaDescription } : {}),
  };
}

export default async function Home() {
  const [settings, socials] = await Promise.all([
    GetSiteSettings(),
    getSiteSocials(),
  ]);

  return (
    <main className="min-h-screen">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Bakery",
          name: settings?.siteName || "Crumb Code",
          url: SITE_URL,
          image: `${SITE_URL}/place-holder-cake.jpeg`,
          ...(settings?.metaDescription ? { description: settings.metaDescription } : {}),
          ...(settings?.email ? { email: settings.email } : {}),
          ...(settings?.phone ? { telephone: settings.phone } : {}),
          ...(settings?.address ? { address: settings.address } : {}),
          ...(socials.length ? { sameAs: socials.map((s) => s.url) } : {}),
        }}
      />
      <Hero settings={settings} />
      <PopularCakes />
      <AboutSection settings={settings} />
      <GotOccasionComingUp />
      <FeaturesSection />
      <ContactSection settings={settings} socials={socials} />
      <Footer settings={settings} />
    </main>
  );
}
