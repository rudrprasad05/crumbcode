"use client";

import { DeleteSocialMedia, GetAllSocialMedia } from "@/actions/SocialMedia";
import { toast } from "sonner";
import { LoadingCard } from "@/components/global/LoadingContainer";
import NoDataContainer from "@/components/global/NoDataContainer";
import PaginationSection from "@/components/global/PaginationSection";
import { Default, SocialIcons } from "@/components/svg/icons";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FIVE_MINUTE_CACHE } from "@/lib/const";
import { parseSocialLink } from "@/lib/link-parse";
import { ESortBy, QueryObject, SocialMedia } from "@/types";
import { SectionHeader } from "@/components/global/SectionHeader";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { FC, SVGProps, useEffect, useState } from "react";

interface ISocialSection {
  data: SocialMedia[];
  isLoading: boolean;
}

export default function SocialSection() {
  const [pagination, setPagination] = useState<QueryObject>({
    pageNumber: 1,
    pageSize: 9,
    sortBy: ESortBy.DSC,
    isDeleted: false,
  });
  const query = useQuery({
    queryKey: ["admin-social", pagination],
    queryFn: () => GetAllSocialMedia({ ...pagination }),
    staleTime: FIVE_MINUTE_CACHE,
  });

  const data = query.data?.data ?? [];
  const meta = query.data?.meta;

  return (
    <div>
      <SectionHeader
        pagination={pagination}
        setPagination={setPagination}
        newButton={
          <Link
            href="/admin/socials/create"
            className={`${buttonVariants({ variant: "default" })} px-2 my-2`}
          >
            <Plus />
            New Link
          </Link>
        }
      >
        <h1 className="text-3xl font-bold text-gray-900">Social Links</h1>
        <p className="text-gray-600 mt-2">Create and manage your links here</p>
      </SectionHeader>
      {query.isError ? (
        <div className="text-red-500">Error loading links.</div>
      ) : (
        <HandleDataSection isLoading={query.isLoading} data={data} />
      )}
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
    </div>
  );
}

type IconType = FC<SVGProps<SVGSVGElement>>;

function HandleDataSection({ data, isLoading }: ISocialSection) {
  if (data.length === 0 && !isLoading) {
    return <NoDataContainer />;
  }
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 py-2">
        {Array.from({ length: 8 }, (_, i) => (
          <LoadingCard key={i} />
        ))}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 py-2">
      {data.map((i, index) => (
        <SocialMediaCard data={i} key={index} />
      ))}
    </div>
  );
}

export function SocialMediaCard({ data }: { data: SocialMedia }) {
  const queryClient = useQueryClient();
  const deleteMutation = useMutation({
    mutationFn: () => DeleteSocialMedia(data.uuid),
    onSuccess: () => {
      toast.success(`${data.name} moved to the recycle bin`);
      queryClient.invalidateQueries({ queryKey: ["admin-social"] });
      queryClient.invalidateQueries({ queryKey: ["admin-bin"] });
    },
    onError: () => toast.error("Could not delete link"),
  });
  const [username, setUsername] = useState<string>("");
  const [Icon, setIcon] = useState<IconType>(() => Default);

  useEffect(() => {
    setUsername(parseSocialLink(data.url as string).username as string);
  }, [data.url]);

  useEffect(() => {
    const foundIcon = SocialIcons.find(
      (icon) => icon.name.toLowerCase() === data?.icon?.toLowerCase(),
    )?.Icon;

    setIcon(() => foundIcon || Default);
  }, [data.icon]);

  return (
    <Card
      className={`grow w-full max-w-sm transition-colors cursor-pointer border-0 shadow-sm hover:shadow-md`}
    >
      <CardContent className="flex justify-between">
        <div className="flex items-center space-x-4">
          <div className={`p-2 rounded-full bg-white shadow-sm`}>
            <Icon className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {data.name}
            </p>
            <p className="text-sm text-gray-500 truncate">@{username}</p>
          </div>
        </div>
        <div className="text-end text-sm flex flex-col">
          <Link
            className="underline-offset-4 hover:underline"
            href={"/admin/socials/edit/" + data.uuid}
          >
            Edit
          </Link>
          <Link
            className="underline-offset-4 hover:underline"
            href={"//" + data.url}
          >
            Open
          </Link>
          <button
            type="button"
            className="text-end text-red-600 underline-offset-4 hover:underline disabled:opacity-50"
            disabled={deleteMutation.isPending}
            onClick={() => {
              if (confirm(`Move ${data.name} to the recycle bin?`)) deleteMutation.mutate();
            }}
          >
            Delete
          </button>
        </div>
      </CardContent>
    </Card>
  );
}
