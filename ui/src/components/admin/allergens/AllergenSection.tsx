"use client";

import { DeleteAllergen, GetAllAllergens, SaveAllergen } from "@/actions/Allergen";
import NoDataContainer from "@/components/global/NoDataContainer";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Allergen } from "@/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Pencil, Plus, Search, Trash } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const QUERY_KEY = ["admin-allergens"];

export default function AllergenSection() {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Allergen | "new" | null>(null);
  const [deleting, setDeleting] = useState<Allergen | null>(null);
  const query = useQuery({ queryKey: QUERY_KEY, queryFn: GetAllAllergens });

  const all = query.data?.data ?? [];
  const term = search.trim().toLowerCase();
  const rows = term
    ? all.filter(
        (a) =>
          a.name.toLowerCase().includes(term) ||
          a.description.toLowerCase().includes(term),
      )
    : all;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Allergens</h1>
          <p className="text-gray-600 mt-2">
            Allergens you can tag on cakes. Shown to customers on the cake.
          </p>
        </div>
        <Button onClick={() => setEditing("new")}>
          <Plus /> New allergen
        </Button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
        <Input
          placeholder="Search allergens..."
          className="pl-10 bg-white"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {query.isLoading ? (
        <Loader2 className="animate-spin" />
      ) : query.isError ? (
        <div className="text-red-500">Could not load allergens.</div>
      ) : rows.length === 0 ? (
        <NoDataContainer />
      ) : (
        <div className="rounded-md border bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="w-24 text-right">Cakes</TableHead>
                <TableHead className="w-28" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((a) => (
                <TableRow key={a.uuid}>
                  <TableCell className="font-medium">{a.name}</TableCell>
                  <TableCell className="text-muted-foreground max-w-md truncate">
                    {a.description}
                  </TableCell>
                  <TableCell className="text-right">{a.cakeCount}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${a.name}`}
                      onClick={() => setEditing(a)}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${a.name}`}
                      onClick={() => setDeleting(a)}
                    >
                      <Trash />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {editing && (
        <AllergenDialog
          allergen={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <DeleteAllergenDialog allergen={deleting} onClose={() => setDeleting(null)} />
      )}
    </div>
  );
}

function AllergenDialog({
  allergen,
  onClose,
}: {
  allergen: Allergen | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(allergen?.name ?? "");
  const [description, setDescription] = useState(allergen?.description ?? "");

  const mutation = useMutation({
    mutationFn: () => SaveAllergen({ name, description }, allergen?.uuid),
    onSuccess: (res) => {
      if (!res.success) {
        toast.error(res.message ?? "Could not save allergen");
        return;
      }
      toast.success(allergen ? "Allergen updated" : "Allergen created");
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      onClose();
    },
    onError: () => toast.error("Could not save allergen"),
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-white">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return toast.error("Name is required");
            mutation.mutate();
          }}
          className="space-y-4"
        >
          <DialogHeader>
            <DialogTitle>{allergen ? "Edit allergen" : "New allergen"}</DialogTitle>
            <DialogDescription>
              Renaming updates every cake that lists this allergen.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="allergen-name">Name</Label>
            <Input
              id="allergen-name"
              value={name}
              maxLength={100}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="allergen-description">Description</Label>
            <Textarea
              id="allergen-description"
              value={description}
              maxLength={500}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteAllergenDialog({
  allergen,
  onClose,
}: {
  allergen: Allergen;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => DeleteAllergen(allergen.uuid),
    onSuccess: () => {
      toast.success("Allergen deleted");
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      onClose();
    },
    onError: () => toast.error("Could not delete allergen"),
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-white">
        <DialogHeader>
          <DialogTitle>Delete {allergen.name}?</DialogTitle>
          <DialogDescription>
            {allergen.cakeCount > 0
              ? `It will be removed from ${allergen.cakeCount} cake${allergen.cakeCount === 1 ? "" : "s"}. This cannot be undone.`
              : "This cannot be undone."}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending && <Loader2 className="animate-spin" />}
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
