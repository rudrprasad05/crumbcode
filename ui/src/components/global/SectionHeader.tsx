"use client";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ESortBy, QueryObject, UserRoles } from "@/types";
import { RefreshCcw, Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button } from "../ui/button";

type HeaderProps = {
  children: React.ReactNode;
  newButton?: React.ReactElement;
  pagination: QueryObject;
  setPagination: React.Dispatch<React.SetStateAction<QueryObject>>;
  showRoleFiler?: boolean;
  /** Extra filter controls shown after the sort select. */
  filters?: React.ReactNode;
};

export function SectionHeader({
  children,
  newButton,
  pagination,
  setPagination,
  showRoleFiler,
  filters,
}: HeaderProps) {
  const [search, setSearch] = useState("");
  const router = useRouter();
  const searchParams = useSearchParams();

  const NewButton = newButton;

  useEffect(() => {
    const urlSearch = searchParams.get("search") ?? "";
    // setSearch(urlSearch);
    if (urlSearch) {
      setPagination((prev: QueryObject) => ({
        ...prev,
        pageNumber: 1,
        search: urlSearch,
      }));
    }
  }, [searchParams, setPagination]);

  const handleSearch = useCallback(() => {
    const trimmed = search.trim();
    router.push(`?search=${encodeURIComponent(trimmed)}`, { scroll: false });
    setPagination((prev: QueryObject) => ({
      ...prev,
      pageNumber: 1,
      search: trimmed,
    }));
  }, [search, router, setPagination]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleSearch();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  const handleFilterReset = () => {
    router.push("?");
    setSearch("");
    // Keep page-level base filters such as isDeleted: false.
    setPagination((prev) => ({
      ...prev,
      pageNumber: 1,
      search: "",
      sortBy: ESortBy.DSC,
      isAvailable: undefined,
      showInGallery: undefined,
    }));
  };

  return (
    <div className="mb-6">
      <div className="mb-4">{children}</div>
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex items-center gap-4 flex-1">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4" />
            <Input
              value={search}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Search..."
              className="pl-10"
            />
          </div>

          {/* Sort */}
          <Select
            value={pagination.sortBy ?? ESortBy.DSC}
            onValueChange={(value) => {
              setPagination({
                ...pagination,
                sortBy: value as ESortBy,
                pageNumber: 1,
              });
            }}
          >
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ESortBy.ASC}>Oldest First</SelectItem>
              <SelectItem value={ESortBy.DSC}>Newest First</SelectItem>
            </SelectContent>
          </Select>

          {filters}

          {showRoleFiler && (
            <Select
              value={pagination.role ?? UserRoles.USER}
              onValueChange={(value) => {
                setPagination({
                  ...pagination,
                  role: value as UserRoles,
                  pageNumber: 1,
                });
              }}
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={UserRoles.USER}>USER</SelectItem>
                <SelectItem value={UserRoles.ADMIN}>Admins</SelectItem>
              </SelectContent>
            </Select>
          )}

          {/* Reset */}
          <Button
            variant="outline"
            onClick={handleFilterReset}
            disabled={
              !pagination.search &&
              pagination.isAvailable === undefined &&
              pagination.showInGallery === undefined &&
              (pagination.sortBy ?? ESortBy.DSC) === ESortBy.DSC
            }
          >
            <RefreshCcw />
          </Button>

          <div className="ml-auto">{NewButton}</div>
        </div>
      </div>
    </div>
  );
}
