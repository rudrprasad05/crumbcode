"use client";

import { Cake } from "@/types";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

export default function CakeCard({ cake }: { cake: Cake }) {
  const [isLoading, setIsLoading] = useState(true);
  const href = `/cakes/${cake.uuid}`;
  const allergens = cake.allergens?.map((a) => a.name) ?? [];

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden flex flex-col">
      <Link href={href} className="relative w-full h-64 block">
        {isLoading && (
          <div className="absolute inset-0 bg-gray-300 animate-pulse rounded" />
        )}
        <Image
          src={cake.media?.url || "/place-holder-cake.jpeg"}
          alt={cake.media?.altText || cake.name}
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 100vw"
          className={`object-cover transition-opacity duration-500 ${
            isLoading ? "opacity-0" : "opacity-100"
          }`}
          onLoad={() => setIsLoading(false)}
          onError={() => setIsLoading(false)}
        />
      </Link>
      <div className="p-6 flex flex-col flex-1">
        <div className="flex justify-between gap-2 mb-2">
          <h3 className="text-xl font-semibold text-gray-900">
            <Link href={href} className="hover:text-rose-700">
              {cake.name}
            </Link>
          </h3>
          {cake.price > 0 && (
            <span className="text-rose-600 font-semibold whitespace-nowrap">
              ${cake.price}
            </span>
          )}
        </div>
        <p className="text-gray-600 mb-4 line-clamp-3">{cake.description}</p>
        {allergens.length > 0 && (
          <p className="text-xs text-gray-500 mb-4">
            <span className="font-medium">Contains:</span> {allergens.join(", ")}
          </p>
        )}
        <div className="mt-auto flex gap-4">
          <Link
            href={href}
            className="text-rose-600 text-sm underline font-medium hover:text-rose-800 transition-colors"
          >
            View details
          </Link>
          <Link
            href="/contact"
            className="text-rose-600 text-sm underline font-medium hover:text-rose-800 transition-colors"
          >
            Order
          </Link>
        </div>
      </div>
    </div>
  );
}
