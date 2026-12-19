"use server";

import { revalidateTag } from "next/cache";
import { axiosGlobal } from "@/lib/axios";
import { buildMediaQueryParams } from "@/lib/params";
import { ApiResponse, QueryObject, SocialMedia } from "@/types";
import { GetToken } from "./User";

export async function GetAllSocialMedia(
  query?: QueryObject,
): Promise<ApiResponse<SocialMedia[]>> {
  const token = await GetToken();
  const params = buildMediaQueryParams(query);

  try {
    const res = await axiosGlobal.get<ApiResponse<SocialMedia[]>>(
      `/social-media/get-all?${params}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );

    return res.data;
  } catch (error) {
    const tmp: ApiResponse<SocialMedia[]> = {
      success: false,
      statusCode: 400,
      timestamp: Date.now().toLocaleString(),
      data: [],
    };
    return tmp;
  }
}

export async function CreateSocialMedia(
  dto: Partial<SocialMedia>,
  uuid?: string,
): Promise<SocialMedia> {
  const res = await axiosGlobal.post<SocialMedia>(
    "/social-media/upsert?uuid=" + uuid,
    dto,
  );

  // Public pages cache API reads; show the change now.

  revalidateTag("site");

  return res.data;
}

export async function GetOneSocialMedia(
  uuid?: string,
): Promise<ApiResponse<SocialMedia>> {
  const res = await axiosGlobal.get<ApiResponse<SocialMedia>>(
    "/social-media/get-one?uuid=" + uuid,
  );
  return res.data;
}

export async function DeleteSocialMedia(uuid: string): Promise<ApiResponse<SocialMedia>> {
  const res = await axiosGlobal.delete<ApiResponse<SocialMedia>>(
    `/social-media/safe-delete/${uuid}`,
  );
  // Public pages cache API reads; show the change now.
  revalidateTag("site");
  return res.data;
}
