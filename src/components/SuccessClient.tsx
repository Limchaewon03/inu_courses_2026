"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { CheckCircle2, Loader2, ArrowRight, ReceiptText, CreditCard } from "lucide-react";
import { useCart } from "@/context/CartContext";
import CourseSidebar from "@/components/CourseSidebar";

export default function SuccessClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { resetCartState } = useCart();

  const [isLoading, setIsLoading] = useState(true);
  const [paymentResult, setPaymentResult] = useState<{
    orderId: string;
    orderName?: string;
    paymentMethod?: string;
    amount?: number;
  } | null>(null);

  const calledRef = useRef(false);

  useEffect(() => {
    if (calledRef.current) return;
    calledRef.current = true;

    const paymentKey = searchParams.get("paymentKey");
    const orderId = searchParams.get("orderId");
    const amount = searchParams.get("amount");

    if (!paymentKey || !orderId || !amount) {
      router.replace(
        `/payments/fail?code=INVALID_PARAMS&message=${encodeURIComponent("결제 승인 파라미터가 유효하지 않습니다.")}`
      );
      return;
    }

    async function confirmPayment() {
      try {
        const res = await fetch("/api/payments/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ paymentKey, orderId, amount }),
        });

        const data = await res.json();

        if (!res.ok) {
          const code = data.code || "PAYMENT_CONFIRM_FAIL";
          const message = data.message || data.error || "결제 승인에 실패했습니다.";
          router.replace(
            `/payments/fail?code=${encodeURIComponent(code)}&message=${encodeURIComponent(message)}`
          );
          return;
        }

        // 성공 처리
        resetCartState(); // 장바구니 비우기 및 헤더 배지 0 초기화
        setPaymentResult({
          orderId: data.orderId || orderId,
          orderName: data.orderName,
          paymentMethod: data.paymentMethod,
          amount: data.amount ? Number(data.amount) : Number(amount),
        });
        setIsLoading(false);
      } catch (err: any) {
        console.error("Confirm error:", err);
        router.replace(
          `/payments/fail?code=CONFIRM_NETWORK_ERROR&message=${encodeURIComponent(err.message || "결제 승인 통신 중 오류가 발생했습니다.")}`
        );
      }
    }

    confirmPayment();
  }, [searchParams, router, resetCartState]);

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
        {isLoading ? (
          /* 결제 확인 중 로딩 화면 */
          <div className="bg-white rounded-3xl p-10 md:p-12 border border-zinc-200/80 shadow-xs text-center max-w-md w-full animate-in fade-in duration-300">
            <Loader2 className="w-10 h-10 text-[#1d5cff] animate-spin mx-auto mb-4" />
            <h2 className="text-lg font-black text-zinc-900 tracking-tight mb-2">
              결제를 확인하고 있어요
            </h2>
            <p className="text-xs text-zinc-500 font-medium leading-relaxed">
              토스페이먼츠 승인 처리를 안전하게 진행하고 있습니다.<br />
              잠시만 기다려 주세요.
            </p>
          </div>
        ) : (
          /* 결제 완료 화면 */
          <div className="bg-white rounded-3xl p-8 md:p-10 border border-zinc-200/80 shadow-xs text-center max-w-md w-full animate-in zoom-in-95 duration-200">
            {/* Mascot 이미지 */}
            <div className="relative w-36 h-36 mx-auto mb-3">
              <Image
                src="/Mascot.jpg"
                alt="INU 마스코트"
                width={144}
                height={144}
                className="object-contain pointer-events-none drop-shadow-sm"
                priority
              />
            </div>

            <div className="inline-flex items-center gap-1.5 text-[#1d5cff] bg-blue-50 px-3 py-1 rounded-full text-xs font-bold mb-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>결제 성공</span>
            </div>

            <h2 className="text-xl font-black text-zinc-900 tracking-tight mb-1">
              결제가 완료되었어요!
            </h2>
            <p className="text-xs text-zinc-500 font-medium mb-6">
              수강료 결제가 성공적으로 승인되었습니다.
            </p>

            {/* 결제 정보 요약 카드 */}
            <div className="bg-[#f8f8f9] rounded-2xl p-4 border border-zinc-100/90 text-left space-y-2.5 mb-6 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400 font-medium">주문번호</span>
                <span className="font-bold text-zinc-800 font-mono">
                  {paymentResult?.orderId ? paymentResult.orderId.slice(0, 8) : "-"}
                </span>
              </div>

              {paymentResult?.orderName && (
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400 font-medium">주문명</span>
                  <span className="font-bold text-zinc-800 truncate max-w-[190px]">
                    {paymentResult.orderName}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className="text-zinc-400 font-medium">결제수단</span>
                <span className="font-bold text-zinc-800 flex items-center gap-1">
                  <CreditCard className="w-3.5 h-3.5 text-zinc-400" />
                  {paymentResult?.paymentMethod || "카드/간편결제"}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-zinc-200/60">
                <span className="text-zinc-700 font-bold">결제금액</span>
                <span className="text-base font-black text-[#1d5cff]">
                  ₩{Number(paymentResult?.amount || 0).toLocaleString()}
                </span>
              </div>
            </div>

            {/* 이동 액션 버튼들 */}
            <div className="flex flex-col gap-2.5">
              <Link
                href="/orders"
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#1d5cff] hover:bg-[#154cdb] text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer"
              >
                <ReceiptText className="w-4 h-4" />
                <span>주문내역 보기</span>
              </Link>
              <Link
                href="/"
                className="w-full py-3 rounded-2xl text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 text-xs font-bold transition-all cursor-pointer"
              >
                계속 둘러보기
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
