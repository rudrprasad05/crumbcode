"use client";

import { Media } from "@/types";
import Image from "next/image";
import { useState } from "react";

export function GalleryImage({ item }: { item: Media }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  if (failed || !item.contentType?.startsWith("image/")) return null;

  return (
    <figure className="relative aspect-square overflow-hidden rounded-lg bg-gray-100 group">
      {!loaded && <div className="absolute inset-0 bg-gray-200 animate-pulse" />}
      <Image
        src={item.url}
        alt={item.altText || "Crumb Code cake"}
        fill
        sizes="(min-width: 1280px) 20vw, (min-width: 768px) 33vw, 50vw"
        className={`object-cover transition duration-300 group-hover:scale-105 ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
      />
      {item.altText && (
        <figcaption className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent p-3 text-sm text-white opacity-0 group-hover:opacity-100 transition-opacity">
          {item.altText}
        </figcaption>
      )}
    </figure>
  );
}
