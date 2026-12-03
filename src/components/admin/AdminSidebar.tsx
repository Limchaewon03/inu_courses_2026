"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  CreditCard,
  BookOpen,
  ShoppingCart,
  ShieldCheck,
  FileText,
} from "lucide-react";

const ADMIN_MENUS = [
  { name: "대시보드", href: "/admin", icon: LayoutDashboard },
  { name: "회원 관리", href: "/admin/users", icon: Users },
  { name: "주문·결제 관리", href: "/admin/orders", icon: CreditCard },
  { name: "교과목 관리", href: "/admin/courses", icon: BookOpen },
  { name: "장바구니 현황", href: "/admin/carts", icon: ShoppingCart },
  { name: "활동 로그", href: "/admin/logs", icon: FileText },
];

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-[240px] shrink-0 p-4 select-none">
      <div className="bg-[#191919] text-zinc-100 rounded-[28px] p-4 flex flex-col justify-between min-h-[calc(100vh-2rem)] sticky top-4 shadow-xl border border-white/5">
        <div>
          {/* 상단 뱃지 헤더 */}
          <div className="mb-6 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-500/20 text-blue-400 font-bold text-xs tracking-tight border border-blue-500/30">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>관리자 포털</span>
            </span>
          </div>

          {/* 메뉴 목록 */}
          <nav className="space-y-1.5">
            {ADMIN_MENUS.map((menu) => {
              const Icon = menu.icon;
              const isActive =
                menu.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(menu.href);

              return (
                <Link
                  key={menu.name}
                  href={menu.href}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? "bg-white/15 text-white shadow-xs"
                      : "text-zinc-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? "text-[#1d5cff]" : "text-zinc-500"
                    }`}
                  />
                  <span>{menu.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* 하단 시스템 정보 */}
        <div className="pt-4 border-t border-white/5 text-[11px] text-zinc-500 font-medium">
          INU 기초교육원 관리 시스템
        </div>
      </div>
    </aside>
  );
}
