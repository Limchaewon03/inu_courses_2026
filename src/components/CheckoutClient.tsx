"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { loadTossPayments, TossPaymentsWidgets } from "@tosspayments/tosspayments-sdk";
import CourseSidebar from "@/components/CourseSidebar";
import UserProfilePopover from "@/components/UserProfilePopover";
import CartDrawer from "@/components/CartDrawer";
import LoginModal from "@/components/LoginModal";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import { Order } from "@/types/order";
import {
  CreditCard,
  ShoppingCart,
  ReceiptText,
  FileText,
  LogIn,
  ArrowLeft,
  Clock,
  User as UserIcon,
  Award,
  DollarSign,
  Loader2,
  ShieldCheck,
} from "lucide-react";

interface CheckoutClientProps {
  order: Order;
  user: {
    id: string;
    email: string;
    name: string;
  };
}

export default function CheckoutClient({ order, user }: CheckoutClientProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const { user: authUser } = useAuth();
  const { itemCount } = useCart();

  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isPaying, setIsPaying] = useState(false);

  const widgetsRef = useRef<TossPaymentsWidgets | null>(null);
  const initializedRef = useRef(false);

  const clientKey =
    process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY || "test_gck_docs_Ovk5rk1EwkEbP0W43n07xlzm";

  // 토스 결제위젯 초기화 (React Strict Mode 중복 렌더링 방지)
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    async function initTossWidget() {
      try {
        const tossPayments = await loadTossPayments(clientKey);
        const widgets = tossPayments.widgets({
          customerKey: user.id, // 사용자 ID (UUID)
        });

        widgetsRef.current = widgets;

        // 1. 결제 금액 설정
        await widgets.setAmount({
          currency: "KRW",
          value: Number(order.total_price),
        });

        // 2. 결제수단 및 약관 위젯 렌더링
        await Promise.all([
          widgets.renderPaymentMethods({
            selector: "#payment-method",
          }),
          widgets.renderAgreement({
            selector: "#agreement",
          }),
        ]);

        setIsReady(true);
      } catch (err: any) {
        console.error("Toss widget init error:", err);
        showToast(err.message || "결제위젯 로딩 중 오류가 발생했습니다.", "error");
      }
    }

    initTossWidget();
  }, [clientKey, order.total_price, user.id, showToast]);

  // '₩000,000 결제하기' 버튼 클릭 핸들러
  const handlePayment = async () => {
    if (!widgetsRef.current || isPaying || !isReady) return;

    setIsPaying(true);
    try {
      const origin = window.location.origin;

      await widgetsRef.current.requestPayment({
        orderId: order.order_no, // 고유 주문번호 (예: INU-20261126-0001)
        orderName: order.order_name || `${order.total_courses}개 교과목 수강료 결제`,
        customerEmail: user.email,
        customerName: user.name,
        successUrl: `${origin}/payments/success`,
        failUrl: `${origin}/payments/fail`,
      });
    } catch (err: any) {
      console.error("Request payment error:", err);
      // 사용자가 결제창을 닫거나 취소한 경우는 안내만 표시
      if (err.code !== "USER_CANCEL") {
        showToast(err.message || "결제 요청 중 오류가 발생했습니다.", "error");
      }
      setIsPaying(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fbfbfb] text-zinc-900 flex font-sans">
      {/* 1. 좌측 사이드바 (메인과 동일) */}
      <CourseSidebar
        selectedGubun="기초교양"
        selectedArea=""
        onSelectMenu={() => (window.location.href = "/")}
        onSelectGubunAll={() => (window.location.href = "/")}
      />

      {/* 2. 우측 메인 영역 */}
      <main className="flex-1 p-6 md:p-8 max-w-[1440px] overflow-x-hidden">
        {/* 상단 공통 헤더 */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-1.5 h-4 bg-[#1d5cff] rounded-full inline-block" />
              <h1 className="text-2xl font-black text-zinc-900 tracking-tight">
                수강료 결제
              </h1>
            </div>
            <p className="text-xs text-zinc-500 font-medium">
              신청하신 교과목 내역을 확인하고 안전하게 결제를 완료하세요.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {/* 주문내역 링크 */}
            <Link
              href="/orders"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white border border-zinc-200/80 hover:bg-zinc-50 text-xs font-bold text-zinc-700 hover:text-[#1d5cff] shadow-2xs transition-colors"
            >
              <ReceiptText className="w-3.5 h-3.5 text-zinc-600" />
              <span>주문내역</span>
            </Link>

            {/* 장바구니 버튼 (누르면 오른쪽 드로어 오픈) */}
            <button
              type="button"
              onClick={() => setIsCartDrawerOpen(true)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white border border-zinc-200/80 hover:bg-zinc-50 text-xs font-bold text-zinc-700 hover:text-[#1d5cff] shadow-2xs transition-colors cursor-pointer"
            >
              <div className="relative flex items-center">
                <ShoppingCart className="w-3.5 h-3.5 text-zinc-600" />
                <span className="ml-1.5 px-1.5 py-0.2 rounded-full bg-[#1d5cff] text-white text-[10px] font-bold min-w-[18px] text-center">
                  {itemCount}
                </span>
              </div>
              <span>장바구니</span>
            </button>

            {/* 프로필 팝오버 */}
            {authUser ? (
              <UserProfilePopover />
            ) : (
              <button
                type="button"
                onClick={() => setIsLoginModalOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white border border-zinc-200/80 hover:bg-zinc-50 text-xs font-bold text-zinc-700 hover:text-[#1d5cff] shadow-2xs transition-colors cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 text-zinc-400" />
                <span>로그인</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => (window.location.href = "/")}
              className="p-2.5 rounded-2xl bg-white border border-zinc-200/80 text-zinc-600 hover:bg-zinc-50 transition-colors shadow-2xs cursor-pointer"
              title="과목 목록 홈으로"
            >
              <FileText className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* 3. 결제 컨테이너 (좌측: 주문 요약 / 우측: 토스 결제위젯) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* [좌측] 주문 요약 카드 (5컬럼) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-3xl p-6 border border-zinc-200/80 shadow-xs">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-zinc-100">
                <div>
                  <h2 className="text-base font-black text-zinc-900 tracking-tight">
                    주문 정보 요약
                  </h2>
                  <p className="text-[11px] text-zinc-400 font-mono mt-0.5">
                    {order.order_no}
                  </p>
                </div>
                <span className="text-[10px] font-bold text-[#1d5cff] bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200/60">
                  결제 대기
                </span>
              </div>

              {/* 신청 과목 목록 */}
              <div className="space-y-3 mb-6 max-h-[360px] overflow-y-auto pr-1 custom-scrollbar">
                {order.order_items && order.order_items.length > 0 ? (
                  order.order_items.map((item) => (
                    <div
                      key={item.id}
                      className="bg-[#f8f8f9] rounded-2xl p-3.5 border border-zinc-100/80 flex flex-col gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-1 min-w-0">
                          <span className="text-[9px] font-bold text-[#1d5cff] bg-white px-2 py-0.5 rounded-md border border-blue-100 shrink-0">
                            {item.이수영역 || item.이수구분 || "교양"}
                          </span>
                          <h4
                            className="text-xs font-bold text-zinc-900 truncate"
                            title={item.교과목명 || ""}
                          >
                            {item.교과목명}
                          </h4>
                        </div>
                        <span className="text-xs font-extrabold text-[#1d5cff] shrink-0">
                          ₩{Number(item.수강가격 || 100000).toLocaleString()}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-1 border-t border-zinc-200/40">
                        <span className="flex items-center gap-1">
                          <UserIcon className="w-3 h-3 text-zinc-400" />
                          {item.담당교수 || "미정"} 교수
                        </span>
                        <span className="flex items-center gap-1 font-semibold text-zinc-700">
                          <Award className="w-3 h-3 text-zinc-400" />
                          {item.학점}학점
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-zinc-400 py-4 text-center">
                    과목 정보가 없습니다.
                  </p>
                )}
              </div>

              {/* 합계 요약 영역 */}
              <div className="bg-zinc-50 rounded-2xl p-4 border border-zinc-100 space-y-2 mb-6">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>총 신청 과목 수</span>
                  <span className="font-bold text-zinc-800">{order.total_courses}개</span>
                </div>
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>총 신청 학점</span>
                  <span className="font-bold text-zinc-800">{order.total_credits}학점</span>
                </div>
                <div className="flex items-center justify-between pt-2.5 border-t border-zinc-200/70">
                  <span className="text-sm font-black text-zinc-900">최종 결제 금액</span>
                  <span className="text-lg font-black text-[#1d5cff]">
                    ₩{Number(order.total_price).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* 장바구니로 돌아가기 버튼 */}
              <button
                type="button"
                onClick={() => {
                  router.push("/");
                }}
                className="w-full flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-bold transition-all cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>장바구니로 돌아가기</span>
              </button>
            </div>

            {/* 안전결제 안내 카드 */}
            <div className="bg-white rounded-3xl p-4 border border-zinc-200/80 shadow-2xs flex items-center gap-3">
              <div className="w-9 h-9 rounded-2xl bg-blue-50 text-[#1d5cff] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-zinc-800">토스페이먼츠 안전결제</h4>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  안전한 암호화 통신을 통해 결제가 처리됩니다.
                </p>
              </div>
            </div>
          </div>

          {/* [우측] 토스 결제위젯 영역 (7컬럼) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white rounded-3xl p-6 md:p-8 border border-zinc-200/80 shadow-xs relative">
              {/* 위젯 로딩 중 표시 */}
              {!isReady && (
                <div className="py-20 flex flex-col items-center justify-center text-center">
                  <Loader2 className="w-8 h-8 text-[#1d5cff] animate-spin mb-3" />
                  <p className="text-xs font-bold text-zinc-700">결제위젯을 불러오고 있습니다</p>
                  <p className="text-[11px] text-zinc-400 mt-1">잠시만 기다려 주세요...</p>
                </div>
              )}

              {/* 1. 결제수단 렌더링 컨테이너 */}
              <div id="payment-method" className="w-full" />

              {/* 2. 이용약관 렌더링 컨테이너 */}
              <div id="agreement" className="w-full" />

              {/* 3. 결제하기 버튼 */}
              <div className="mt-6 pt-4 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={handlePayment}
                  disabled={!isReady || isPaying}
                  className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-[#1d5cff] hover:bg-[#154cdb] active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-bold shadow-lg shadow-blue-500/25 transition-all cursor-pointer"
                >
                  {isPaying ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>결제 처리 중...</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4" />
                      <span>₩{Number(order.total_price).toLocaleString()} 결제하기</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* 오른쪽 장바구니 드로어 패널 */}
      <CartDrawer
        isOpen={isCartDrawerOpen}
        onClose={() => setIsCartDrawerOpen(false)}
      />

      {/* 로그인 모달 */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
      />
    </div>
  );
}
