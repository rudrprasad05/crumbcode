import Link from "next/link";

/** Server-rendered previous / next links driven by `?page=`. Crawlable, no JS needed. */
export function PageLinks({
  basePath,
  page,
  totalPages,
}: {
  basePath: string;
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;
  const href = (p: number) => (p === 1 ? basePath : `${basePath}?page=${p}`);
  const cls =
    "px-4 py-2 rounded-md border text-sm font-medium hover:bg-gray-50 transition-colors";
  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-4 py-8">
      {page > 1 ? (
        <Link href={href(page - 1)} rel="prev" className={cls}>
          Previous
        </Link>
      ) : (
        <span className={`${cls} opacity-40`}>Previous</span>
      )}
      <span className="text-sm text-gray-600">
        Page {page} of {totalPages}
      </span>
      {page < totalPages ? (
        <Link href={href(page + 1)} rel="next" className={cls}>
          Next
        </Link>
      ) : (
        <span className={`${cls} opacity-40`}>Next</span>
      )}
    </nav>
  );
}
