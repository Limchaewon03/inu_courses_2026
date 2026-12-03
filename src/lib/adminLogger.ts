import "server-only";
import { adminClient } from "@/lib/supabase/admin";
import { headers } from "next/headers";

export interface AdminLogParams {
  action: string;
  target_type?: string;
  target_id?: string;
  detail?: Record<string, any>;
  ip?: string;
}

export async function logAdminAction(params: AdminLogParams) {
  try {
    let clientIp = params.ip;
    if (!clientIp) {
      try {
        const headerList = await headers();
        const forwarded = headerList.get("x-forwarded-for");
        clientIp = forwarded ? forwarded.split(",")[0].trim() : "127.0.0.1";
      } catch {
        clientIp = "127.0.0.1";
      }
    }

    const { error } = await adminClient.from("admin_logs").insert({
      action: params.action,
      target_type: params.target_type || null,
      target_id: params.target_id || null,
      detail: params.detail || null,
      ip: clientIp,
    });

    if (error) {
      console.error("Failed to insert admin_log:", error);
    }
  } catch (err) {
    console.error("logAdminAction error:", err);
  }
}
