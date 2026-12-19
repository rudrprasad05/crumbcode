"use server";

import { ContactFormValues } from "@/components/home/contact-form";
import { axiosGlobal } from "@/lib/axios";
import { buildMediaQueryParams } from "@/lib/params";
import {
  ApiResponse,
  QueryObject,
  ContactMessage,
  ContactMessageStatus,
} from "@/types";
import { headers } from "next/headers";
import { GetToken } from "./User";

export async function CreateMessage(
  data: ContactFormValues,
): Promise<ApiResponse<ContactMessage>> {
  // Public endpoint: no session needed. Forward the visitor IP so rate limiting is per visitor.
  const h = await headers();
  const res = await axiosGlobal.post<ApiResponse<ContactMessage>>(
    `/contact/upsert`,
    data,
    { headers: { "X-Forwarded-For": h.get("x-forwarded-for") ?? "" } },
  );
  return res.data;
}

export async function GetAllContactMessages(
  query?: QueryObject,
): Promise<ApiResponse<ContactMessage[]>> {
  const token = await GetToken();
  const params = buildMediaQueryParams(query);

  const res = await axiosGlobal.get<ApiResponse<ContactMessage[]>>(
    `/contact/get-all?${params}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );

  return res.data;
}

export async function UpdateMessageStatus(
  uuid: string,
  status: ContactMessageStatus,
): Promise<ApiResponse<ContactMessage>> {
  const res = await axiosGlobal.post<ApiResponse<ContactMessage>>(
    "/contact/status",
    null,
    { params: { uuid, status } },
  );
  return res.data;
}

export async function MarkMessageRead(
  uuid: string,
  isRead = true,
): Promise<ApiResponse<ContactMessage>> {
  const res = await axiosGlobal.post<ApiResponse<ContactMessage>>(
    "/contact/mark-read",
    null,
    { params: { uuid, isRead } },
  );
  return res.data;
}

export async function DeleteMessage(uuid: string): Promise<ApiResponse<ContactMessage>> {
  const res = await axiosGlobal.delete<ApiResponse<ContactMessage>>(
    `/contact/safe-delete/${uuid}`,
  );
  return res.data;
}
