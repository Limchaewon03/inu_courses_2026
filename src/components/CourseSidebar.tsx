"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  Lock,
  X,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import { COURSE_MENU_DATA } from "@/constants/courseMenu";

interface CourseSidebarProps {
  selectedGubun?: string;
  selectedArea?: string;
  onSelectMenu?: (gubun: string, area: string) => void;
  onSelectGubunAll?: (gubun: string) => void;
}

export default function CourseSidebar({
  selectedGubun = "기초교양",
  selectedArea = "학문의기초",
  onSelectMenu,
  onSelectGubunAll,
}: CourseSidebarProps) {
  const router = useRouter();

  // 열려있는 상위 아코디언 메뉴 목록 (기초/핵심/심화 기본 펼침)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    기초교양: true,
    핵심교양: true,
    심화교양: true,
  });

  // 관리자 비밀번호 입력 모달 상태
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const toggleGroup = (groupName: string) => {
    setOpenGroups((prev) => ({
      ...prev,
      [groupName]: !prev[groupName],
    }));
  };

  const handleSelectArea = (gubun: string, area: string) => {
    if (onSelectMenu) {
      onSelectMenu(gubun, area);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminPassword.trim() || isLoading) {
      if (!adminPassword.trim()) setErrorMessage("비밀번호를 입력해 주세요.");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: adminPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMessage(data.error || "비밀번호가 올바르지 않습니다.");
        setIsLoading(false);
        return;
      }

      // 로그인 성공 시 모달 닫고 /admin으로 이동
      setIsAdminModalOpen(false);
      router.push("/admin");
    } catch (err: any) {
      console.error("Admin login request error:", err);
      setErrorMessage("서버 통신 중 오류가 발생했습니다.");
      setIsLoading(false);
    }
  };

  return (
    <aside className="w-[240px] shrink-0 p-4 select-none">
      <div className="bg-[#191919] text-zinc-100 rounded-[28px] p-4 flex flex-col justify-between min-h-[calc(100vh-2rem)] sticky top-4 shadow-xl border border-white/5">
        <div>
          {/* 상단 알약 뱃지 헤더 '기초교육원' */}
          <div className="mb-6">
            <span className="inline-block px-3.5 py-1.5 rounded-xl bg-white/10 text-white font-bold text-xs tracking-tight">
              기초교육원
            </span>
          </div>

          {/* 메뉴 아코디언 목록 */}
          <div className="space-y-4">
            {COURSE_MENU_DATA.map((group) => {
              const isOpen = openGroups[group.name] ?? true;
              const isGroupSelected = selectedGubun === group.name && !selectedArea;

              return (
                <div key={group.name} className="space-y-1">
                  {/* 상위 메뉴 헤더 */}
                  <div
                    className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                      isGroupSelected
                        ? "bg-white/15 text-white"
                        : "text-zinc-300 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (onSelectGubunAll) {
                          onSelectGubunAll(group.name);
                        }
                      }}
                      className="flex-1 text-left cursor-pointer flex items-center justify-between mr-1"
                    >
                      <span>{group.name}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleGroup(group.name)}
                      className="p-1 rounded-md hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                      title={isOpen ? "접기" : "펼치기"}
                    >
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                          isOpen ? "rotate-0" : "-rotate-90"
                        }`}
                      />
                    </button>
                  </div>

                  {/* 하위 메뉴: 이수영역 불릿 리스트 */}
                  {isOpen && (
                    <div className="pl-2 space-y-1">
                      {group.subAreas.map((sub) => {
                        const isSelected =
                          selectedGubun === group.name && selectedArea === sub.name;

                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => handleSelectArea(group.name, sub.name)}
                            className={`w-full text-left py-1 px-2 rounded-lg text-[11px] font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                              isSelected
                                ? "text-white font-bold bg-white/10"
                                : "text-zinc-400 hover:text-zinc-200 hover:bg-white/5"
                            }`}
                          >
                            <span
                              className={`w-1 h-1 rounded-full ${
                                isSelected ? "bg-white" : "bg-zinc-600"
                              }`}
                            />
                            <span>{sub.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 하단 관리자 버튼 (작고 흐릿하게 opacity 처리) */}
        <div className="pt-4 border-t border-white/5">
          <button
            type="button"
            onClick={() => {
              setAdminPassword("");
              setErrorMessage("");
              setShowPassword(false);
              setIsAdminModalOpen(true);
            }}
            className="text-[11px] font-medium text-white/30 hover:text-white/70 transition-opacity cursor-pointer flex items-center gap-1.5"
          >
            <span>관리자</span>
          </button>
        </div>
      </div>

      {/* 관리자 비밀번호 입력 모달 */}
      {isAdminModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => !isLoading && setIsAdminModalOpen(false)}
          />
          <div className="relative bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-zinc-100 text-zinc-900 animate-in zoom-in-95 duration-200">
            {/* 닫기 버튼 */}
            <div className="flex justify-end">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => setIsAdminModalOpen(false)}
                className="p-1 rounded-full text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 상단 Mascot.jpg 이미지 및 관리자 확인 제목 */}
            <div className="text-center mb-4">
              <div className="relative w-28 h-28 mx-auto mb-2">
                <Image
                  src="/Mascot.jpg"
                  alt="INU 마스코트"
                  width={112}
                  height={112}
                  className="object-contain pointer-events-none drop-shadow-sm"
                  priority
                />
              </div>
              <h3 className="text-lg font-black text-zinc-900 tracking-tight">
                관리자 확인
              </h3>
              <p className="text-xs text-zinc-500 mt-1 font-medium leading-relaxed">
                관리자 기능을 이용하려면 비밀번호를 입력해 주세요.
              </p>
            </div>

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={adminPassword}
                    disabled={isLoading}
                    onChange={(e) => {
                      setAdminPassword(e.target.value);
                      if (errorMessage) setErrorMessage("");
                    }}
                    placeholder="관리자 비밀번호를 입력하세요"
                    autoFocus
                    className="w-full px-3.5 py-3 pr-10 rounded-2xl bg-[#f8f8f9] border border-zinc-200/80 text-xs font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#1d5cff] focus:ring-2 focus:ring-blue-100 transition-all disabled:opacity-50"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors p-0.5 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {errorMessage && (
                  <p className="text-[11px] text-red-500 font-semibold mt-2 pl-1 leading-snug">
                    {errorMessage}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => setIsAdminModalOpen(false)}
                  className="flex-1 py-3 rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-bold transition-all cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-[#1d5cff] hover:bg-[#154cdb] text-white text-xs font-bold shadow-md shadow-blue-500/20 disabled:opacity-60 transition-all cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>확인 중...</span>
                    </>
                  ) : (
                    <>
                      <span>확인</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </aside>
  );
}
