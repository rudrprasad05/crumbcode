import { GetSiteSettings } from "@/actions/Site";
import type { Metadata } from "next";
import Footer from "../../components/global/footer";
import AboutSection from "../../components/home/about-section";
import { GotOccasionComingUp } from "../../components/home/call-to-actions";
import ContactSection from "../../components/home/contact-section";
import FeaturesSection from "../../components/home/feature-section";
import Hero from "../../components/home/hero";
import PopularCakes from "../../components/home/popular-cakes";

// Settings are fetched with a 60s revalidate, so render on request rather than at build time
// (the API is not reachable during `next build`).
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await GetSiteSettings();
  if (!settings?.metaDescription) return {};
  return { description: settings.metaDescription };
}

export default async function Home() {
  const settings = await GetSiteSettings();

  return (
    <main className="min-h-screen">
      <Hero settings={settings} />
      <PopularCakes />
      <AboutSection settings={settings} />
      <GotOccasionComingUp />
      <FeaturesSection />
      <ContactSection settings={settings} />
      <Footer settings={settings} />
    </main>
  );
}
