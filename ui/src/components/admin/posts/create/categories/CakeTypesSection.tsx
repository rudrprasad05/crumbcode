"use client";

import { GetAllCakeTypes } from "@/actions/CakeType";
import { TableSkeleton } from "@/components/global/LoadingContainer";
import NoDataContainer from "@/components/global/NoDataContainer";
import PaginationSection from "@/components/global/PaginationSection";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FIVE_MINUTE_CACHE } from "@/lib/const";
import { QueryObject } from "@/types";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { columns } from "./columns";
import { DataTable } from "./dataTable";

export default function CakeTypesSection() {
  const [searchInput, setSearchInput] = useState("");
  const [pagination, setPagination] = useState<QueryObject>({
    pageNumber: 1,
    pageSize: 10,
  });

  // Debounce typing so each keystroke does not hit the API.
  useEffect(() => {
    const t = setTimeout(
      () => setPagination((p) => ({ ...p, pageNumber: 1, search: searchInput })),
      300,
    );
    return () => clearTimeout(t);
  }, [searchInput]);

  const query = useQuery({
    queryKey: ["admin-cake-type", pagination],
    queryFn: () => GetAllCakeTypes(pagination),
    staleTime: FIVE_MINUTE_CACHE,
    placeholderData: keepPreviousData,
  });

  const data = query.data?.data ?? [];
  const meta = query.data?.meta;

  return (
    <>
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Categories</h1>
        <p className="text-gray-600 mt-2">Create and manage your cake categories</p>
      </div>
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search categories..."
            className="pl-10 bg-white border-gray-200"
          />
        </div>
        <Link
          href="/admin/category/create"
          className={`${buttonVariants({ variant: "default" })} px-2 my-2`}
        >
          <Plus />
          New Category
        </Link>
      </div>

      {query.isError ? (
        <div className="text-red-500">Error loading categories.</div>
      ) : query.isLoading ? (
        <TableSkeleton />
      ) : data.length === 0 ? (
        <NoDataContainer />
      ) : (
        <>
          <DataTable columns={columns} data={data} />
          <div className="py-8">
            <PaginationSection
              pagination={{
                ...pagination,
                totalCount: meta?.totalCount ?? 0,
                totalPages: meta?.totalPages ?? 0,
              }}
              setPagination={setPagination}
            />
          </div>
        </>
      )}
    </>
  );
}
