import { SiteSettings, SocialMedia } from "@/types";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import ContactForm from "./contact-form";
import SocialCard from "./SocialCard";

/** Contact form, contact details and social links. Server component: pass data in. */
export default function ContactSection({
  settings,
  socials,
  asPage = false,
}: {
  settings?: SiteSettings | null;
  socials: SocialMedia[];
  /** On /contact the heading is the page's h1. */
  asPage?: boolean;
}) {
  const Heading = asPage ? "h1" : "h2";
  return (
    <section className="py-16 bg-white" id="contact">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <Heading className="text-3xl font-bold text-gray-900">Contact Us</Heading>
          <p className="text-gray-700 mt-2">
            {settings?.tagline || "Reach Out for a Custom Cake"}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
          <ContactForm />
          <div className="flex flex-col justify-center">
            <ContactDetails settings={settings} />
            <div className="space-y-4 flex flex-col">
              {socials.map((s) => (
                <SocialCard key={s.uuid} data={s} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ContactDetails({ settings }: { settings?: SiteSettings | null }) {
  const rows = [
    { icon: Mail, value: settings?.email, href: settings?.email ? `mailto:${settings.email}` : undefined },
    { icon: Phone, value: settings?.phone, href: settings?.phone ? `tel:${settings.phone.replace(/\s+/g, "")}` : undefined },
    { icon: MapPin, value: settings?.address },
    { icon: Clock, value: settings?.openingHours },
  ].filter((r) => r.value);

  if (rows.length === 0) return null;

  return (
    <ul className="space-y-3 mb-6">
      {rows.map(({ icon: Icon, value, href }) => (
        <li key={value} className="flex items-start gap-3 text-gray-700">
          <Icon className="h-5 w-5 text-rose-600 mt-0.5 shrink-0" aria-hidden />
          {href ? (
            <a href={href} className="hover:underline">
              {value}
            </a>
          ) : (
            <span className="whitespace-pre-line">{value}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
