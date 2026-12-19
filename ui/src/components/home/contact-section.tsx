"use client";

import { GetAllSocialMedia } from "@/actions/SocialMedia";
import { Default, SocialIcons } from "@/components/svg/icons";
import { Card, CardContent } from "@/components/ui/card";
import { parseSocialLink } from "@/lib/link-parse";
import { ESortBy, MetaData, SiteSettings, SocialMedia } from "@/types";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { FC, SVGProps, useEffect, useState } from "react";
import ContactForm from "./contact-form";
import { GetAllSocialMediaSite } from "@/actions/Site";
import SocialCard from "./SocialCard";
type IconType = FC<SVGProps<SVGSVGElement>>;

export default function ContactSection({
  settings,
}: {
  settings?: SiteSettings | null;
}) {
  const [socialIcons, setSocialIcons] = useState<SocialMedia[]>([]);
  const [loading, setLoading] = useState(true);

  const [pagination, setPagination] = useState<MetaData>({
    pageNumber: 1,
    totalCount: 0,
    pageSize: 5,
    totalPages: 0,
  });

  useEffect(() => {
    setSocialIcons([]);
    const getData = async () => {
      const data = await GetAllSocialMediaSite({
        pageNumber: pagination.pageNumber,
        pageSize: pagination.pageSize,
        sortBy: ESortBy.ASC,
      });

      setSocialIcons(data.data as SocialMedia[]);
      setPagination((prev) => ({
        ...prev,
        totalCount: data.meta?.totalCount as number,
        totalPages: Math.ceil(
          (data.meta?.totalCount as number) / pagination.pageSize
        ),
      }));

      setLoading(false);
    };
    getData();
  }, [pagination.pageNumber, pagination.pageSize]);

  return (
    <section className="py-16 bg-white" id="contact">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900">Contact Us</h2>
          <p className="text-gray-700 mt-2">
            {settings?.tagline || "Reach Out for a Custom Cake"}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
          <div className="">
            <ContactForm />
          </div>

          <div className="flex flex-col justify-center">
            <ContactDetails settings={settings} />
            <div className="space-y-4 flex flex-col">
              {socialIcons.map((i, index) => (
                <SocialCard key={index} data={i} />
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
