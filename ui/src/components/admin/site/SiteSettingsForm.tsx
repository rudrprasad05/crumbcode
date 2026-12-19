"use client";

import { GetSiteSettingsAdmin, SaveSiteSettings } from "@/actions/Settings";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SiteSettings } from "@/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

type Field = {
  key: keyof SiteSettings;
  label: string;
  max: number;
  multiline?: boolean;
  type?: string;
  hint?: string;
};

const SECTIONS: { title: string; description: string; fields: Field[] }[] = [
  {
    title: "General",
    description: "Name and search-engine text.",
    fields: [
      { key: "siteName", label: "Site name", max: 100 },
      { key: "tagline", label: "Tagline", max: 200, hint: "Shown under the contact heading." },
      {
        key: "metaDescription",
        label: "Search description",
        max: 300,
        multiline: true,
        hint: "Used by Google and link previews.",
      },
    ],
  },
  {
    title: "Contact details",
    description: "Shown in the contact section of the home page. Leave blank to hide.",
    fields: [
      { key: "email", label: "Email", max: 200, type: "email" },
      { key: "phone", label: "Phone", max: 50, type: "tel" },
      { key: "address", label: "Address", max: 300, multiline: true },
      { key: "openingHours", label: "Opening hours", max: 300, multiline: true },
    ],
  },
  {
    title: "Home page",
    description: "Hero banner and about section.",
    fields: [
      { key: "heroTitle", label: "Hero title", max: 200 },
      { key: "heroSubtitle", label: "Hero subtitle", max: 500, multiline: true },
      { key: "aboutHeading", label: "About heading", max: 200 },
      { key: "aboutText", label: "About text", max: 2000, multiline: true },
    ],
  },
  {
    title: "Footer",
    description: "Small print at the bottom of every public page.",
    fields: [{ key: "footerText", label: "Footer text", max: 300 }],
  },
];

export default function SiteSettingsForm() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["admin-site-settings"],
    queryFn: GetSiteSettingsAdmin,
  });
  const [form, setForm] = useState<SiteSettings | null>(null);

  useEffect(() => {
    if (query.data?.data) setForm(query.data.data);
  }, [query.data]);

  const mutation = useMutation({
    mutationFn: SaveSiteSettings,
    onSuccess: (res) => {
      if (res.data) setForm(res.data);
      queryClient.setQueryData(["admin-site-settings"], res);
      toast.success("Site settings saved");
    },
    onError: () => toast.error("Could not save settings. Check the fields and try again."),
  });

  if (query.isLoading || (!form && !query.isError)) {
    return <Loader2 className="animate-spin" />;
  }
  if (query.isError || !form) {
    return <div className="text-red-500">Could not load site settings.</div>;
  }

  const saved = query.data?.data;
  const dirty = JSON.stringify(saved) !== JSON.stringify(form);

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (!form.siteName.trim()) {
          toast.error("Site name is required");
          return;
        }
        mutation.mutate(form);
      }}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Site</h1>
          <p className="text-gray-600 mt-2">
            Text shown on the public site. Changes appear within a minute.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={!dirty || mutation.isPending}
            onClick={() => saved && setForm(saved)}
          >
            Discard
          </Button>
          <Button type="submit" disabled={!dirty || mutation.isPending}>
            {mutation.isPending && <Loader2 className="animate-spin" />}
            Save
          </Button>
        </div>
      </div>

      {SECTIONS.map((section) => (
        <Card key={section.title}>
          <CardHeader>
            <CardTitle>{section.title}</CardTitle>
            <CardDescription>{section.description}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {section.fields.map((f) => {
              const value = (form[f.key] as string) ?? "";
              const id = `site-${f.key}`;
              return (
                <div
                  key={f.key}
                  className={f.multiline ? "flex flex-col gap-2 md:col-span-2" : "flex flex-col gap-2"}
                >
                  <div className="flex justify-between">
                    <Label htmlFor={id}>{f.label}</Label>
                    <span className="text-xs text-muted-foreground">
                      {value.length}/{f.max}
                    </span>
                  </div>
                  {f.multiline ? (
                    <Textarea
                      id={id}
                      value={value}
                      maxLength={f.max}
                      onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    />
                  ) : (
                    <Input
                      id={id}
                      type={f.type ?? "text"}
                      value={value}
                      maxLength={f.max}
                      onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    />
                  )}
                  {f.hint && <p className="text-xs text-muted-foreground">{f.hint}</p>}
                </div>
              );
            })}
          </CardContent>
        </Card>
      ))}
    </form>
  );
}
