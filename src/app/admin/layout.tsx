import type { Metadata } from "next";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminHeader from "@/components/admin/AdminHeader";

export const metadata: Metadata = {
  title: "관리자 시스템 - INU 기초교육원",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#fbfbfb] text-zinc-900 flex font-sans">
      {/* 1. 관리자 다크 사이드바 (메인 스타일 기반) */}
      <AdminSidebar />

      {/* 2. 관리자 메인 컨텐츠 영역 */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        {/* 관리자 공통 상단 헤더 */}
        <AdminHeader />

        {/* 페이지 컨텐츠 */}
        <main className="flex-1 p-6 md:p-8 max-w-[1440px]">
          {children}
        </main>
      </div>
    </div>
  );
}
