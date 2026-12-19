import { GetSiteSettings } from "@/actions/Site";
import Footer from "@/components/global/footer";
import ContactSection from "@/components/home/contact-section";
import { getSiteSocials } from "@/lib/site-data";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Order a custom cake or ask a question. Send Crumb Code a message and we will get back to you.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const [socials, settings] = await Promise.all([
    getSiteSocials(),
    GetSiteSettings(),
  ]);

  return (
    <>
      <ContactSection settings={settings} socials={socials} asPage />
      <Footer settings={settings} />
    </>
  );
}
