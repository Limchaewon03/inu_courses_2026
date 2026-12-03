import { Metadata } from "next";
import UserManagementClient from "@/components/admin/UserManagementClient";

export const metadata: Metadata = {
  title: "회원 관리 - 관리자 시스템",
};

export default function AdminUsersPage() {
  return <UserManagementClient />;
}
