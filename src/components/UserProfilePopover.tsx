"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { LogOut, User as UserIcon, Mail } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function UserProfilePopover() {
  const { user, signOut } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // 외부 클릭 시 닫기
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!user) return null;

  const avatarUrl =
    user.user_metadata?.avatar_url || user.user_metadata?.picture;
  const fullName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split("@")[0] ||
    "사용자";
  const email = user.email || "";

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      {/* 사용자 프로필 사진 버튼 (호버 및 클릭 시 팝오버 표시) */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-full bg-white border border-zinc-200/90 shadow-2xs hover:shadow-xs transition-all cursor-pointer group"
      >
        <div className="relative w-7 h-7 rounded-full overflow-hidden bg-zinc-100 flex items-center justify-center border border-zinc-200 shrink-0">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt={fullName}
              width={28}
              height={28}
              className="object-cover w-full h-full"
            />
          ) : (
            <UserIcon className="w-4 h-4 text-zinc-500" />
          )}
        </div>
        <span className="text-xs font-bold text-zinc-800 tracking-tight max-w-[100px] truncate group-hover:text-[#1d5cff]">
          {fullName}
        </span>
      </button>

      {/* 팝오버 메뉴 (호버 시 아래에 signout 노출) */}
      {isOpen && (
        <div className="absolute right-0 top-full pt-2 z-50 w-60 animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="bg-white rounded-2xl shadow-xl border border-zinc-200/90 p-3 flex flex-col gap-2">
            {/* 프로필 정보 요약 */}
            <div className="flex items-center gap-2.5 px-2 py-1.5 border-b border-zinc-100">
              <div className="relative w-9 h-9 rounded-full overflow-hidden bg-zinc-100 flex items-center justify-center border border-zinc-200 shrink-0">
                {avatarUrl ? (
                  <Image
                    src={avatarUrl}
                    alt={fullName}
                    width={36}
                    height={36}
                    className="object-cover w-full h-full"
                  />
                ) : (
                  <UserIcon className="w-5 h-5 text-zinc-500" />
                )}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold text-zinc-900 truncate">
                  {fullName}
                </span>
                <span className="text-[10px] text-zinc-400 truncate flex items-center gap-1">
                  <Mail className="w-2.5 h-2.5 shrink-0" />
                  {email}
                </span>
              </div>
            </div>

            {/* signout (로그아웃) 액션 버튼 */}
            <button
              type="button"
              onClick={async () => {
                setIsOpen(false);
                await signOut();
              }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer text-left"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>로그아웃 (Sign out)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
