"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import { X, ShieldCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function LoginModal({ isOpen, onClose }: LoginModalProps) {
  const { signInWithGoogle, user } = useAuth();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  // 이미 로그인된 상태면 닫기
  useEffect(() => {
    if (user && isOpen) {
      onClose();
    }
  }, [user, isOpen, onClose]);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    await signInWithGoogle();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200 select-none">
      {/* 배경 오버레이 클릭 시 닫기 */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* 모달 창 본체 */}
      <div className="relative w-full max-w-sm bg-white rounded-[32px] shadow-2xl border border-zinc-100 p-8 z-10 flex flex-col items-center text-center overflow-hidden">
        {/* 우측 상단 닫기 버튼 */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 p-2 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 rounded-full transition-colors cursor-pointer"
          title="닫기"
        >
          <X className="w-4 h-4" />
        </button>

        {/* 1. 상단 Mascot.jpg 마스코트 이미지 */}
        <div className="relative w-32 h-32 mb-2 flex items-center justify-center">
          <Image
            src="/Mascot.jpg"
            alt="INU 마스코트"
            width={128}
            height={128}
            className="object-contain drop-shadow-sm pointer-events-none"
            priority
          />
        </div>

        {/* 2. 타이틀 & 설명 문구 */}
        <span className="text-[11px] font-bold text-[#1d5cff] bg-[#eef4ff] px-3 py-1 rounded-full mb-2">
          INU 기초교육원
        </span>
        <h2 className="text-xl font-black text-zinc-900 tracking-tight mb-1">
          로그인
        </h2>
        <p className="text-xs text-zinc-500 font-medium leading-relaxed mb-6">
          별도의 회원가입 없이<br />
          Google 계정으로 간편하게 시작하세요.
        </p>

        {/* 3. Google 소셜 로그인 버튼 */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          className="w-full flex items-center justify-center gap-3 py-3.5 px-4 rounded-2xl bg-white hover:bg-zinc-50 active:scale-[0.99] border border-zinc-200/90 shadow-xs hover:shadow-sm text-zinc-800 text-xs font-bold transition-all cursor-pointer group"
        >
          {/* 공식 구글 'G' 심볼 SVG */}
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span className="tracking-tight group-hover:text-zinc-950">
            Google 계정으로 로그인
          </span>
        </button>

        {/* 4. 하단 안전 안내 */}
        <div className="mt-6 pt-4 border-t border-zinc-100 w-full flex items-center justify-center gap-1.5 text-[10px] text-zinc-400">
          <ShieldCheck className="w-3.5 h-3.5 text-zinc-400" />
          <span>안전한 Google OAuth 인증을 사용합니다</span>
        </div>
      </div>
    </div>
  );
}
