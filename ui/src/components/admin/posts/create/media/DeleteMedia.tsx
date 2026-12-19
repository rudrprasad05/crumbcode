"use client";

import { GetMediaUsage, SafeDeleteMedia } from "@/actions/Media";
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
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Trash } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

export function DeleteMedia({ uuid }: { uuid: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();

  // Only ask which cakes use this image once the dialog is open.
  const usage = useQuery({
    queryKey: ["media-usage", uuid],
    queryFn: async () => (await GetMediaUsage(uuid)).data ?? [],
    enabled: isOpen && !!uuid,
  });

  const mutation = useMutation({
    mutationFn: () => SafeDeleteMedia(uuid),
    onSuccess: (res) => {
      if (!res.success) {
        toast.error(res.message || "Could not delete media");
        return;
      }
      toast.success("Media moved to the recycle bin");
      setIsOpen(false);
      queryClient.invalidateQueries({ queryKey: ["admin-media"] });
      queryClient.invalidateQueries({ queryKey: ["admin-bin"] });
      router.push("/admin/media");
    },
    onError: () => toast.error("Could not delete media"),
  });

  const cakes = usage.data ?? [];

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          disabled={!uuid}
          className="w-24 flex items-center justify-between"
        >
          Delete <Trash />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] bg-white">
        <DialogHeader>
          <DialogTitle>Delete media?</DialogTitle>
          <DialogDescription>
            It moves to the recycle bin. You can restore it from there.
          </DialogDescription>
        </DialogHeader>

        {usage.isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" /> Checking where it is used
          </div>
        ) : cakes.length > 0 ? (
          <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm">
            <p className="font-medium text-amber-900">
              Used by {cakes.length} cake{cakes.length === 1 ? "" : "s"}. They
              will show a placeholder image.
            </p>
            <ul className="mt-2 list-disc pl-5 text-amber-900">
              {cakes.slice(0, 5).map((c) => (
                <li key={c.uuid}>
                  <Link href={`/admin/cakes/edit/${c.uuid}`} className="underline">
                    {c.name}
                  </Link>
                </li>
              ))}
              {cakes.length > 5 && <li>and {cakes.length - 5} more</li>}
            </ul>
          </div>
        ) : null}

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || usage.isLoading}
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
