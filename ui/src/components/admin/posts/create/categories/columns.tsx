"use client";

import { DeleteCakeType } from "@/actions/CakeType";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { CakeType, CakeTypeColorClasses } from "@/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ColumnDef } from "@tanstack/react-table";
import { Edit, Loader2, Trash } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

export const columns: ColumnDef<CakeType>[] = [
  {
    accessorKey: "name",
    header: "Name",
  },
  {
    accessorKey: "color",
    header: "Color",
    cell: ({ row }) => {
      const t = row.original;
      return (
        <div className="flex gap-2 items-center">
          <div
            className={cn(
              "w-6 h-6 aspect-square rounded-sm",
              CakeTypeColorClasses[t.color],
            )}
          />
          {t.color.split("-")[0]}
        </div>
      );
    },
  },
  {
    accessorKey: "cakeCount",
    header: "Cakes",
    cell: ({ row }) => row.original.cakeCount ?? 0,
  },
  {
    accessorKey: "createdOn",
    header: "Created On",
    cell: ({ row }) =>
      new Date(row.original.createdOn).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      }),
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => (
      <div className="flex gap-2">
        <Button variant="outline" asChild className="w-24">
          <Link
            href={`/admin/category/edit/${row.original.uuid}`}
            className="w-24 flex items-center justify-between"
          >
            Edit
            <Edit />
          </Link>
        </Button>
        <DeleteModal cakeType={row.original} />
      </div>
    ),
  },
];

function DeleteModal({ cakeType }: { cakeType: CakeType }) {
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();
  const count = cakeType.cakeCount ?? 0;

  const mutation = useMutation({
    mutationFn: () => DeleteCakeType(cakeType.uuid),
    onSuccess: () => {
      toast.success(`${cakeType.name} deleted`);
      setIsOpen(false);
      queryClient.invalidateQueries({ queryKey: ["admin-cake-type"] });
      queryClient.invalidateQueries({ queryKey: ["cake-types"] });
      queryClient.invalidateQueries({ queryKey: ["admin-cake"] });
    },
    onError: () => toast.error("Could not delete category"),
  });

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-24 flex items-center justify-between">
          Delete <Trash />
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-white">
        <DialogHeader>
          <DialogTitle>Delete {cakeType.name}?</DialogTitle>
          <DialogDescription>
            {count > 0
              ? `${count} cake${count === 1 ? "" : "s"} will lose this category and show as "no tag". `
              : ""}
            This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
            variant="destructive"
          >
            Delete
            {mutation.isPending && <Loader2 className="animate-spin" />}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
