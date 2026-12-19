"use client";

import { GetBin, PurgeBinItem, RestoreBinItem } from "@/actions/Bin";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BinItem, BinType } from "@/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, RotateCcw, Trash2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

const TYPES: { value: BinType; label: string; note?: string }[] = [
  { value: "cake", label: "Cakes" },
  { value: "media", label: "Media", note: "Deleting media permanently also removes the file from storage and the image from any cake using it." },
  { value: "social", label: "Socials" },
  { value: "message", label: "Messages" },
];
const PAGE_SIZE = 20;

// Lists that show live (non-deleted) items and must refresh after a restore.
const LIVE_KEYS: Record<BinType, string> = {
  cake: "admin-cake",
  media: "admin-media",
  social: "admin-social",
  message: "admin-messages",
};

export default function BinSection() {
  const router = useRouter();
  const params = useSearchParams();
  const queryClient = useQueryClient();
  const typeParam = params.get("type") as BinType | null;
  const type: BinType = TYPES.some((t) => t.value === typeParam) ? typeParam! : "cake";
  const [page, setPage] = useState(1);
  const [purging, setPurging] = useState<BinItem | null>(null);

  const query = useQuery({
    queryKey: ["admin-bin", type, page],
    queryFn: () => GetBin(type, { pageNumber: page, pageSize: PAGE_SIZE }),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-bin"] });
    queryClient.invalidateQueries({ queryKey: [LIVE_KEYS[type]] });
  };

  const restore = useMutation({
    mutationFn: (item: BinItem) => RestoreBinItem(item.type, item.uuid),
    onSuccess: (_, item) => {
      toast.success(`Restored ${item.title}`);
      refresh();
    },
    onError: () => toast.error("Could not restore item"),
  });

  const purge = useMutation({
    mutationFn: (item: BinItem) => PurgeBinItem(item.type, item.uuid),
    onSuccess: (_, item) => {
      toast.success(`Deleted ${item.title} permanently`);
      setPurging(null);
      refresh();
    },
    onError: () => toast.error("Could not delete item"),
  });

  const items = query.data?.data ?? [];
  const totalPages = query.data?.meta?.totalPages ?? 1;
  const note = TYPES.find((t) => t.value === type)?.note;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Recycle Bin</h1>
        <p className="text-gray-600 mt-2">
          Deleted items stay here until you restore them or delete them permanently.
        </p>
      </div>

      <Tabs
        value={type}
        onValueChange={(v) => {
          setPage(1);
          router.replace(`/admin/bin?type=${v}`);
        }}
      >
        <TabsList>
          {TYPES.map((t) => (
            <TabsTrigger key={t.value} value={t.value}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {note && <p className="text-sm text-muted-foreground">{note}</p>}

      {query.isLoading ? (
        <Loader2 className="animate-spin" />
      ) : query.isError ? (
        <div className="text-red-500">Could not load the bin.</div>
      ) : items.length === 0 ? (
        <p className="text-muted-foreground py-8 text-center">Nothing in the bin.</p>
      ) : (
        <div className="rounded-md border bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>Deleted</TableHead>
                <TableHead className="w-64" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.uuid}>
                  <TableCell>
                    <div className="font-medium">{item.title || "(untitled)"}</div>
                    {item.subtitle && (
                      <div className="text-xs text-muted-foreground truncate max-w-md">
                        {item.subtitle}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(item.deletedOn).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={restore.isPending}
                      onClick={() => restore.mutate(item)}
                    >
                      <RotateCcw /> Restore
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setPurging(item)}
                    >
                      <Trash2 /> Delete forever
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </div>
      )}

      {purging && (
        <Dialog open onOpenChange={(open) => !open && setPurging(null)}>
          <DialogContent className="bg-white">
            <DialogHeader>
              <DialogTitle>Delete {purging.title} permanently?</DialogTitle>
              <DialogDescription>
                {purging.type === "media"
                  ? "The file is removed from storage and from any cake using it. This cannot be undone."
                  : "This cannot be undone."}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPurging(null)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                disabled={purge.isPending}
                onClick={() => purge.mutate(purging)}
              >
                {purge.isPending && <Loader2 className="animate-spin" />}
                Delete forever
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
