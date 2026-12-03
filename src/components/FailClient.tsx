"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, RefreshCw, ShoppingCart } from "lucide-react";
import CourseSidebar from "@/components/CourseSidebar";
import CartDrawer from "@/components/CartDrawer";

export default function FailClient() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const code = searchParams.get("code") || "UNKNOWN_ERROR";
  const message = searchParams.get("message") || "결제 진행 중 문제가 발생했습니다.";
  const orderId = searchParams.get("orderId");

  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const calledRef = useRef(false);

  // 사용자가 결제창을 닫은 경우 확인
  const isCanceledByUser =
    code === "PAY_PROCESS_CANCELED" ||
    code === "USER_CANCEL" ||
    message.includes("사용자가") ||
    message.includes("취소");

  // 해당 주문이 'pending'이면 서버에서 'failed'로 변경
  useEffect(() => {
    if (calledRef.current || !orderId) return;
    calledRef.current = true;

    fetch("/api/payments/fail", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }),
    }).catch((err) => {
      console.error("Failed to mark order as failed:", err);
    });
  }, [orderId]);

  return (
    <div className="min-h-screen bg-[#fbfbfb] text-zinc-900 flex font-sans">
      {/* 1. 좌측 사이드바 */}
      <CourseSidebar
        selectedGubun="기초교양"
        selectedArea=""
        onSelectMenu={() => (window.location.href = "/")}
        onSelectGubunAll={() => (window.location.href = "/")}
      />

      {/* 2. 우측 메인 영역 */}
      <main className="flex-1 p-6 md:p-10 max-w-[1440px] flex items-center justify-center min-h-[90vh]">
        <div className="bg-white rounded-3xl p-8 md:p-10 border border-zinc-200/80 shadow-xs text-center max-w-md w-full animate-in zoom-in-95 duration-200">
          {/* Mascot.jpg 이미지 */}
          <div className="relative w-36 h-36 mx-auto mb-3">
            <Image
              src="/Mascot.jpg"
              alt="INU 마스코트"
              width={144}
              height={144}
              className="object-contain pointer-events-none drop-shadow-sm opacity-90"
              priority
            />
          </div>

          {/* 상태 배지 */}
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold mb-3 ${
              isCanceledByUser
                ? "text-zinc-600 bg-zinc-100 border border-zinc-200"
                : "text-red-500 bg-red-50 border border-red-200/60"
            }`}
          >
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{isCanceledByUser ? "결제 취소" : "결제 실패"}</span>
          </div>

          {/* 제목 */}
          <h2 className="text-xl font-black text-zinc-900 tracking-tight mb-2">
            {isCanceledByUser ? "결제를 취소했어요" : "결제에 실패했어요"}
          </h2>

          {/* 안내 메시지 */}
          <p className="text-xs text-zinc-500 font-medium leading-relaxed max-w-xs mx-auto mb-6">
            {isCanceledByUser
              ? "결제가 진행되지 않고 안전하게 취소되었습니다. 담아두신 과목은 장바구니에 그대로 보관되어 있어요."
              : message}
          </p>

          {/* 세부 오류 정보 박스 */}
          <div className="bg-[#f8f8f9] rounded-2xl p-3.5 border border-zinc-100 text-left space-y-1.5 mb-6 text-[11px]">
            {orderId && (
              <div className="flex items-center justify-between">
                <span className="text-zinc-400 font-medium">주문번호</span>
                <span className="font-bold text-zinc-700 font-mono">{orderId}</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-zinc-400 font-medium">오류 코드</span>
              <span className="font-bold text-zinc-700 font-mono">{code}</span>
            </div>
            {!isCanceledByUser && (
              <div className="pt-1 border-t border-zinc-200/50">
                <span className="text-zinc-400 font-medium block mb-0.5">상세 원인</span>
                <span className="font-medium text-zinc-600 break-words">{message}</span>
              </div>
            )}
          </div>

          {/* 액션 버튼들 */}
          <div className="flex flex-col gap-2.5">
            {/* 다시 결제하기 (장바구니 드로어 열기) */}
            <button
              type="button"
              onClick={() => setIsCartDrawerOpen(true)}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#1d5cff] hover:bg-[#154cdb] text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>다시 결제하기</span>
            </button>

            {/* 메인으로 */}
            <Link
              href="/"
              className="w-full py-3 rounded-2xl text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 text-xs font-bold transition-all cursor-pointer"
            >
              메인으로
            </Link>
          </div>
        </div>
      </main>

      {/* 장바구니 드로어 패널 */}
      <CartDrawer
        isOpen={isCartDrawerOpen}
        onClose={() => setIsCartDrawerOpen(false)}
      />
    </div>
  );
}
