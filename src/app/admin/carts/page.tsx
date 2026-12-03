import { Metadata } from "next";
import CartManagementClient from "@/components/admin/CartManagementClient";

export const metadata: Metadata = {
  title: "장바구니 현황 - 관리자 시스템",
};

export default function AdminCartsPage() {
  return <CartManagementClient />;
}
