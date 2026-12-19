"use client";

import { SaveCakeType } from "@/actions/CakeType";
import { PostSidebarLogo } from "@/components/admin/sidebar/sidebar-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SidebarHeader } from "@/components/ui/sidebar";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { CakeType, CakeTypeColorClasses, CakeTypeColors } from "@/types";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, CloudOff, CloudUpload, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

type Form = { name: string; description: string; color: string };

const EMPTY: Form = { name: "", description: "", color: "gray-600" };

function toForm(t?: CakeType): Form {
  return t ? { name: t.name, description: t.description, color: t.color } : EMPTY;
}

/** Create a category when `cakeType` is undefined, otherwise edit it. */
export default function CakeTypeEditor({ cakeType }: { cakeType?: CakeType }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState<Form>(() => toForm(cakeType));
  const [form, setForm] = useState<Form>(() => toForm(cakeType));
  const [isSaving, setIsSaving] = useState(false);

  const isEdit = !!cakeType;
  const hasChanged =
    form.name !== saved.name ||
    form.description !== saved.description ||
    form.color !== saved.color;
  const canSave = hasChanged && form.name.trim().length > 0 && !isSaving;

  function update<K extends keyof Form>(key: K, value: Form[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function save() {
    setIsSaving(true);
    try {
      const res = await SaveCakeType(form, cakeType?.uuid);
      if (!res.success || !res.data) {
        toast.error(res.message || "Could not save category");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["admin-cake-type"] });
      queryClient.invalidateQueries({ queryKey: ["cake-types"] });
      toast.success("Category saved");
      if (isEdit) {
        setSaved(form);
      } else {
        router.replace(`/admin/category/edit/${res.data.uuid}`);
      }
    } catch {
      toast.error("Could not save category");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="min-h-screen w-full overflow-hidden bg-gray-50 relative">
      <div className="w-full flex items-center border border-gray-200 p-4">
        <button
          type="button"
          className="cursor-pointer flex gap-2 items-center text-sm"
          onClick={() => router.push("/admin/category")}
        >
          <ArrowLeft /> Back
        </button>
        <div className="ml-5 text-xl font-bold">
          <h1>{isEdit ? `Edit ${saved.name}` : "Create New Category"}</h1>
        </div>
        <div className="flex gap-2 items-center ml-auto">
          <div className="text-sm text-gray-500">
            {hasChanged ? (
              <div className="flex items-center gap-2">
                <CloudOff className="w-4 h-4" /> Changes not saved
              </div>
            ) : isEdit ? (
              <div className="flex items-center gap-2">
                <CloudUpload className="w-4 h-4" /> Saved
              </div>
            ) : null}
          </div>
          <Button disabled={!canSave} onClick={save} variant="outline">
            {isSaving && <Loader2 className="animate-spin" />}
            Save
          </Button>
        </div>
        <SidebarHeader className="ml-5">
          <PostSidebarLogo />
        </SidebarHeader>
      </div>

      <div className="flex-1 min-h-screen flex flex-row">
        <main className="flex-1 p-6">
          <div className="w-full h-full grid grid-cols-1 place-items-center">
            <div className="flex flex-col items-center gap-2">
              <Badge className={cn("text-white", CakeTypeColorClasses[form.color])}>
                {form.name || "Category name"}
              </Badge>
              {isEdit && (
                <p className="text-sm text-muted-foreground">
                  Used by {cakeType.cakeCount ?? 0} cake
                  {cakeType.cakeCount === 1 ? "" : "s"}
                </p>
              )}
            </div>
          </div>
        </main>

        <div className="overflow-hidden relative h-screen w-[500px] p-4 border border-gray-200 border-t-0 flex flex-col">
          <div className="font-bold">Enter details</div>
          <div className="space-y-6 w-full py-4">
            <div>
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                maxLength={50}
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                maxLength={500}
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
              />
            </div>
            <div>
              <Label>Color</Label>
              <div className="flex flex-wrap gap-2">
                {CakeTypeColors.map((item) => (
                  <button
                    type="button"
                    key={item}
                    aria-label={item}
                    onClick={() => update("color", item)}
                    className={cn(
                      "relative w-8 h-8 rounded-lg shadow-sm",
                      CakeTypeColorClasses[item],
                    )}
                  >
                    {item === form.color && (
                      <div className="rounded-full p-0.5 absolute bg-blue-500 text-white top-0 right-0">
                        <Check className="w-3 h-3" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
