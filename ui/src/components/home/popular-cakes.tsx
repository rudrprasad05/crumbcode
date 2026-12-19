import { getSiteCakes } from "@/lib/site-data";
import Link from "next/link";
import CakeCard from "./cake-card";

export default async function PopularCakes() {
  const res = await getSiteCakes(1, 4);
  const cakes = res?.data ?? [];

  return (
    <section className="py-16 bg-white scroll-mt-20" id="cakes">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <span className="text-rose-600 font-medium">Most Popular</span>
          <h2 className="text-3xl font-bold text-gray-900 mt-2">
            Our Exclusive Cakes
          </h2>
        </div>

        {cakes.length === 0 ? (
          <p className="text-center text-gray-500">
            New cakes are on their way. Check back soon.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {cakes.map((cake) => (
              <CakeCard key={cake.uuid} cake={cake} />
            ))}
          </div>
        )}

        {(res?.meta?.totalCount ?? 0) > cakes.length && (
          <div className="text-center mt-10">
            <Link
              href="/cakes"
              className="inline-block bg-rose-600 text-white px-6 py-3 rounded-md hover:bg-rose-700 transition-colors"
            >
              View all cakes
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
