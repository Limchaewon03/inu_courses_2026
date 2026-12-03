import { Metadata } from "next";
import AdminLogsClient from "@/components/admin/AdminLogsClient";

export const metadata: Metadata = {
  title: "활동 로그 - 관리자 시스템",
};

export default function AdminLogsPage() {
  return <AdminLogsClient />;
}
