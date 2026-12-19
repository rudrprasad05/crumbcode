"use server";

import { revalidateTag } from "next/cache";
import { axiosGlobal } from "@/lib/axios";
import { Allergen, ApiResponse } from "@/types";

export async function GetAllAllergens(): Promise<ApiResponse<Allergen[]>> {
  const res = await axiosGlobal.get<ApiResponse<Allergen[]>>("/allergen/get-all");
  return res.data;
}

export async function SaveAllergen(
  data: { name: string; description: string },
  uuid?: string,
): Promise<ApiResponse<Allergen>> {
  const res = await axiosGlobal.post<ApiResponse<Allergen>>(
    "/allergen/upsert",
    data,
    { params: { uuid }, validateStatus: (s) => s < 500 },
  );
  // Public pages cache API reads; show the change now.
  revalidateTag("site");
  return res.data;
}

export async function DeleteAllergen(uuid: string): Promise<ApiResponse<Allergen>> {
  const res = await axiosGlobal.delete<ApiResponse<Allergen>>(`/allergen/delete/${uuid}`);
  // Public pages cache API reads; show the change now.
  revalidateTag("site");
  return res.data;
}
