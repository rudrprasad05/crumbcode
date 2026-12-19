"use server";

import { revalidateTag } from "next/cache";
import { axiosGlobal } from "@/lib/axios";
import { buildMediaQueryParams } from "@/lib/params";
import { ApiResponse, CakeType, NewCakeTypeRequest, QueryObject } from "@/types";

export async function GetAllCakeTypes(
  query?: QueryObject,
): Promise<ApiResponse<CakeType[]>> {
  const params = buildMediaQueryParams(query);
  const res = await axiosGlobal.get<ApiResponse<CakeType[]>>(
    `/caketype/get-all?${params}`,
  );
  return res.data;
}

export async function GetOneCakeType(
  uuid: string,
): Promise<ApiResponse<CakeType>> {
  const res = await axiosGlobal.get<ApiResponse<CakeType>>(
    `/caketype/get-one/${uuid}`,
    { validateStatus: (s) => s < 500 },
  );
  return res.data;
}

/** Creates when uuid is empty, otherwise updates. A duplicate name comes back as a 409 response, not an error. */
export async function SaveCakeType(
  form: NewCakeTypeRequest,
  uuid?: string,
): Promise<ApiResponse<CakeType>> {
  const res = await axiosGlobal.post<ApiResponse<CakeType>>(
    "/caketype/upsert",
    form,
    { params: { uuid }, validateStatus: (s) => s < 500 },
  );
  // Public pages cache API reads; show the change now.
  revalidateTag("site");
  return res.data;
}

export async function DeleteCakeType(
  uuid: string,
): Promise<ApiResponse<CakeType>> {
  const res = await axiosGlobal.delete<ApiResponse<CakeType>>(
    `/caketype/delete/${uuid}`,
  );
  // Public pages cache API reads; show the change now.
  revalidateTag("site");
  return res.data;
}
