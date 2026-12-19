import { SiteSettings } from "@/types";

export default function Footer({ settings }: { settings?: SiteSettings | null }) {
  const name = settings?.siteName || "Crumb Code";
  return (
    <footer className="bg-gray-900 text-white py-8">
      <div className="container mx-auto px-4 text-center">
        <p className="mb-2">
          &copy; {new Date().getFullYear()} {name}
        </p>
        {settings?.footerText && (
          <p className="text-gray-400 text-sm">{settings.footerText}</p>
        )}
      </div>
    </footer>
  );
}
