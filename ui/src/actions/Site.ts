"use server";

import { API_BASE_URL, axiosGlobal } from "@/lib/axios";
import { buildMediaQueryParams } from "@/lib/params";
import {
  ApiResponse,
  Cake,
  QueryObject,
  Media,
  SiteSettings,
  SocialMedia,
} from "@/types";
import { GetToken } from "./User";

export async function GetAllCakesSite(
  query?: QueryObject,
): Promise<ApiResponse<Cake[]>> {
  const params = buildMediaQueryParams(query);

  const res = await axiosGlobal.get<ApiResponse<Cake[]>>(
    `/site/get-all-cakes?${params}`,
  );

  return res.data;
}

export async function GetAllSocialMediaSite(
  query?: QueryObject,
): Promise<ApiResponse<SocialMedia[]>> {
  const params = buildMediaQueryParams(query);

  try {
    const res = await axiosGlobal.get<ApiResponse<SocialMedia[]>>(
      `/site/get-all-social-media?${params}`,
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

export async function GetStorageUsed(): Promise<ApiResponse<number>> {
  const token = await GetToken();
  try {
    const res = await axiosGlobal.get<ApiResponse<number>>(`/media/sum`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data;
  } catch {
    return {
      success: false,
      statusCode: 400,
      timestamp: new Date().toISOString(),
      data: 0,
    };
  }
}

export async function GetMediaSite(
  query?: QueryObject,
): Promise<ApiResponse<Media[]>> {
  const params = buildMediaQueryParams(query);

  const res = await axiosGlobal.get<ApiResponse<Media[]>>(
    `/site/get-all-media?${params}`,
  );
  return res.data;
}

// Public, cached for a minute so the home page does not hit the API on every view.
export async function GetSiteSettings(): Promise<SiteSettings | null> {
  try {
    const res = await fetch(`${API_BASE_URL}site/settings`, {
      next: { revalidate: 60, tags: ["site-settings"] },
    });
    if (!res.ok) return null;
    const body = (await res.json()) as ApiResponse<SiteSettings>;
    return body.data ?? null;
  } catch {
    return null;
  }
}
