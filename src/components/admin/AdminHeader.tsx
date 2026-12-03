"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Shield, ArrowLeft, LogOut, Loader2 } from "lucide-react";

export default function AdminHeader() {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      await fetch("/api/admin/logout", {
        method: "POST",
      });
      router.push("/");
      router.refresh();
    } catch (err) {
      console.error("Admin logout error:", err);
      window.location.href = "/";
    }
  };

  return (
    <header className="p-6 md:p-8 pb-0 max-w-[1440px] flex items-center justify-between gap-4">
      <div className="flex items-center gap-2.5">
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-blue-50 text-[#1d5cff] text-xs font-black border border-blue-200/60 shadow-2xs">
          <Shield className="w-3.5 h-3.5" />
          <span>관리자 모드</span>
        </span>
      </div>

      <div className="flex items-center gap-2">
        {/* 사이트로 돌아가기 */}
        <Link
          href="/"
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white border border-zinc-200/80 hover:bg-zinc-50 text-xs font-bold text-zinc-700 hover:text-zinc-900 shadow-2xs transition-all cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-zinc-400" />
          <span>사이트로 돌아가기</span>
        </Link>

        {/* 관리자 로그아웃 */}
        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white border border-red-200/70 hover:bg-red-50 text-xs font-bold text-red-600 shadow-2xs transition-all cursor-pointer disabled:opacity-50"
        >
          {isLoggingOut ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <LogOut className="w-3.5 h-3.5" />
          )}
          <span>관리자 로그아웃</span>
        </button>
      </div>
    </header>
  );
}
