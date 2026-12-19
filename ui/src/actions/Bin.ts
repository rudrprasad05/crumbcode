"use server";

import { axiosGlobal } from "@/lib/axios";
import { ApiResponse, BinItem, BinType, QueryObject } from "@/types";

export async function GetBin(
  type: BinType,
  query?: QueryObject,
): Promise<ApiResponse<BinItem[]>> {
  const res = await axiosGlobal.get<ApiResponse<BinItem[]>>(`/bin/${type}`, {
    params: { pageNumber: query?.pageNumber ?? 1, pageSize: query?.pageSize ?? 20 },
  });
  return res.data;
}

export async function RestoreBinItem(type: BinType, uuid: string): Promise<ApiResponse<string>> {
  const res = await axiosGlobal.post<ApiResponse<string>>(`/bin/${type}/${uuid}/restore`);
  return res.data;
}

export async function PurgeBinItem(type: BinType, uuid: string): Promise<ApiResponse<string>> {
  const res = await axiosGlobal.delete<ApiResponse<string>>(`/bin/${type}/${uuid}`);
  return res.data;
}
