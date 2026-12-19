"use server";

import { axiosGlobal } from "@/lib/axios";
import { revalidateTag } from "next/cache";
import { ApiResponse, SiteSettings } from "@/types";

export async function GetSiteSettingsAdmin(): Promise<ApiResponse<SiteSettings>> {
  const res = await axiosGlobal.get<ApiResponse<SiteSettings>>("/settings");
  return res.data;
}

export async function SaveSiteSettings(
  settings: SiteSettings,
): Promise<ApiResponse<SiteSettings>> {
  const res = await axiosGlobal.put<ApiResponse<SiteSettings>>("/settings", settings);
  revalidateTag("site-settings");
  return res.data;
}
