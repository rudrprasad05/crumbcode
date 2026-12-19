import { GetOneCakeType } from "@/actions/CakeType";
import CakeTypeEditor from "@/components/admin/posts/create/categories/CakeTypeEditor";
import { notFound } from "next/navigation";

export default async function EditCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const res = await GetOneCakeType(id);
  if (!res.success || !res.data) notFound();

  return <CakeTypeEditor cakeType={res.data} />;
}
