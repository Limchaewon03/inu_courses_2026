"use client";

import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  X,
  ShoppingCart,
  Trash2,
  Clock,
  User,
  Award,
  DollarSign,
  ArrowRight,
  Sparkles,
  Calendar,
  List as ListIcon,
  ReceiptText,
  Loader2,
  CheckCircle2,
  CreditCard,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { createClient } from "@/lib/supabase/client";
import { parseScheduleSlots } from "@/utils/schedule";
import { Course } from "@/types/course";

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onDetailCourse?: (course: Course) => void;
}

// 교과목 카드별 고유 색상 팔레트 (부드러운 파스텔 배경 및 테두리/텍스트)
const COURSE_COLORS = [
  { bg: "bg-blue-50 hover:bg-blue-100", border: "border-blue-300", text: "text-blue-700", badge: "bg-blue-500" },
  { bg: "bg-emerald-50 hover:bg-emerald-100", border: "border-emerald-300", text: "text-emerald-700", badge: "bg-emerald-500" },
  { bg: "bg-violet-50 hover:bg-violet-100", border: "border-violet-300", text: "text-violet-700", badge: "bg-violet-500" },
  { bg: "bg-amber-50 hover:bg-amber-100", border: "border-amber-300", text: "text-amber-700", badge: "bg-amber-500" },
  { bg: "bg-rose-50 hover:bg-rose-100", border: "border-rose-300", text: "text-rose-700", badge: "bg-rose-500" },
  { bg: "bg-cyan-50 hover:bg-cyan-100", border: "border-cyan-300", text: "text-cyan-700", badge: "bg-cyan-500" },
  { bg: "bg-indigo-50 hover:bg-indigo-100", border: "border-indigo-300", text: "text-indigo-700", badge: "bg-indigo-500" },
  { bg: "bg-fuchsia-50 hover:bg-fuchsia-100", border: "border-fuchsia-300", text: "text-fuchsia-700", badge: "bg-fuchsia-500" },
];

const DAYS = ["월", "화", "수", "목", "금"] as const;
const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export default function CartDrawer({ isOpen, onClose, onDetailCourse }: CartDrawerProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { showToast } = useToast();
  const supabase = createClient();
  const [activeTab, setActiveTab] = useState<"list" | "timetable">("list");
  
  // 신청 확인 모달 & 완료 모달 상태
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPaymentLoading, setIsPaymentLoading] = useState(false);
  const [createdOrderInfo, setCreatedOrderInfo] = useState<{
    orderId: number;
    orderNo: string;
  } | null>(null);

  const {
    cartItems,
    itemCount,
    totalCredits,
    totalPrice,
    removeFromCart,
    clearCart,
    resetCartState,
  } = useCart();

  // ESC 키로 드로어 닫기 및 스크롤 잠금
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

  // 시간표 격자용 매핑: day ("월"~"금") -> period (1~9) -> { course, colorIndex }
  const timetableMap = useMemo(() => {
    const map = new Map<string, { course: Course; colorIndex: number }>();
    
    cartItems.forEach((item, idx) => {
      const { course } = item;
      const slots = parseScheduleSlots(course["시간표(교시)"] || course["시간표(시간)"]);
      const colorIndex = idx % COURSE_COLORS.length;

      slots.forEach((slot) => {
        // 교시 숫자로 파싱 (예: "1", "2", "7-8A"의 경우 정수 앞자리 파싱)
        const periodNum = parseInt(slot.period, 10);
        if (!isNaN(periodNum) && periodNum >= 1 && periodNum <= 9) {
          const key = `${slot.day}-${periodNum}`;
          // 겹침이 있을 경우 첫 번째 과목 혹은 현재 과목 등록
          if (!map.has(key)) {
            map.set(key, { course, colorIndex });
          }
        }
      });
    });

    return map;
  }, [cartItems]);

  if (!isOpen) return null;

  // 신청하기 클릭 시: 확인 모달 띄우기
  const handleOpenConfirm = () => {
    if (itemCount === 0) {
      showToast("장바구니에 담긴 교과목이 없습니다.", "info");
      return;
    }
    setIsConfirmModalOpen(true);
  };

  // 모달에서 '확인' 클릭 시: create_order RPC 호출
  const handleExecuteOrder = async () => {
    if (isSubmitting || itemCount === 0) return;
    setIsSubmitting(true);

    try {
      const { data, error } = await supabase.rpc("create_order");

      if (error) {
        throw error;
      }

      // data는 배열 형태로 반환: [{ order_id: 1, order_no: 'INU-...' }]
      const result = Array.isArray(data) ? data[0] : data;
      const orderId = result?.order_id;
      const orderNo = result?.order_no || "";

      // 성공 처리
      // 1. 확인 모달 닫기
      setIsConfirmModalOpen(false);
      // 2. 주문 정보 저장
      setCreatedOrderInfo({ orderId, orderNo });
      // 3. CartContext 상태 즉시 비우기 (배지 0 및 장바구니 리셋)
      resetCartState();
      // 4. 완료 모달 오픈
      setIsSuccessModalOpen(true);
    } catch (err: any) {
      console.error("create_order error:", err);
      // RPC 오류 메시지를 토스트로 출력 (장바구니는 그대로 유지)
      showToast(err.message || "수강신청 중 오류가 발생했습니다.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // 결제하기 클릭 시: /api/orders/prepare 호출 후 /checkout으로 이동
  const handlePayment = async () => {
    if (!user) {
      showToast("결제를 진행하려면 로그인이 필요합니다.", "info");
      return;
    }
    if (itemCount === 0 || isPaymentLoading) return;

    setIsPaymentLoading(true);
    try {
      const res = await fetch("/api/orders/prepare", {
        method: "POST",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "주문 준비 중 오류가 발생했습니다.");
      }

      // 성공 시 드로어를 닫고 결제 페이지(/checkout?orderId=...)로 이동
      onClose();
      router.push(`/checkout?orderId=${encodeURIComponent(data.orderId)}`);
    } catch (err: any) {
      console.error("Payment prepare error:", err);
      showToast(err.message || "결제 준비 중 오류가 발생했습니다.", "error");
    } finally {
      setIsPaymentLoading(false);
    }
  };

  const handleClearAll = async () => {
    if (itemCount === 0) return;
    if (confirm("장바구니에 담긴 모든 과목을 비우시겠습니까?")) {
      await clearCart();
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden select-none animate-in fade-in duration-200">
      {/* 1. 배경 어두운 딤드 오버레이 */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* 2. 우측 슬라이드 드로어 패널 */}
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-[#fbfbfb] shadow-2xl border-l border-zinc-200/80 flex flex-col justify-between animate-in slide-in-from-right duration-300">
          {/* 드로어 상단 헤더 */}
          <div className="p-6 pb-3 bg-white border-b border-zinc-200/80">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-blue-50 text-[#1d5cff] flex items-center justify-center">
                  <ShoppingCart className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-black text-zinc-900 tracking-tight">
                      수강 장바구니
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-[#1d5cff] text-white text-[10px] font-bold">
                      {itemCount}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 font-medium mt-0.5">
                    선택한 교양 과목을 확인하고 신청하세요
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {/* 장바구니 드로어 내 '주문내역' 링크 */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    onClose();
                    router.push("/orders");
                  }}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-600 hover:text-zinc-900 text-xs font-bold transition-colors cursor-pointer"
                  title="주문내역"
                >
                  <ReceiptText className="w-3.5 h-3.5" />
                  <span>주문내역</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 rounded-full transition-colors cursor-pointer"
                  title="닫기"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 목록 / 시간표 탭 전환 바 */}
            <div className="flex items-center p-1 bg-zinc-100/80 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveTab("list")}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  activeTab === "list"
                    ? "bg-white text-zinc-900 shadow-xs"
                    : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                <ListIcon className="w-3.5 h-3.5" />
                <span>목록</span>
                {itemCount > 0 && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-zinc-200 text-zinc-700">
                    {itemCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("timetable")}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  activeTab === "timetable"
                    ? "bg-white text-[#1d5cff] shadow-xs"
                    : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>시간표</span>
              </button>
            </div>
          </div>

          {/* 드로어 본문 (과목 리스트 or 시간표 격자 or 비어있음 표시) */}
          <div className="flex-1 overflow-y-auto p-5 space-y-3 custom-scrollbar">
            {itemCount === 0 ? (
              /* 빈 장바구니 화면 (Mascot.jpg 이미지 포함) */
              <div className="h-full flex flex-col items-center justify-center text-center p-6 my-auto">
                <div className="relative w-36 h-36 mb-4">
                  <Image
                    src="/Mascot.jpg"
                    alt="INU 마스코트"
                    width={144}
                    height={144}
                    className="object-contain pointer-events-none drop-shadow-sm"
                    priority
                  />
                </div>
                <h3 className="text-base font-black text-zinc-800 tracking-tight mb-1">
                  장바구니가 비어 있어요
                </h3>
                <p className="text-xs text-zinc-500 font-medium leading-relaxed max-w-[220px]">
                  마음에 드는 교양 과목을 찾아<br />
                  장바구니에 담아보세요!
                </p>
              </div>
            ) : activeTab === "timetable" ? (
              /* 시간표 탭: 월~금 x 1~9교시 격자 */
              <div className="bg-white rounded-2xl p-3 border border-zinc-200/80 shadow-xs">
                <div className="flex items-center justify-between mb-3 px-1">
                  <span className="text-xs font-bold text-zinc-700">주간 시간표 (1~9교시)</span>
                  <span className="text-[10px] text-zinc-400">과목 클릭 시 상세정보 확인</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse table-fixed text-center">
                    <thead>
                      <tr className="border-b border-zinc-200 text-[11px] font-bold text-zinc-600 bg-zinc-50/70">
                        <th className="py-2 w-10 text-zinc-400 font-medium">교시</th>
                        {DAYS.map((day) => (
                          <th key={day} className="py-2 font-bold text-zinc-700">
                            {day}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {PERIODS.map((period) => (
                        <tr key={period} className="border-b border-zinc-100 last:border-b-0 h-12">
                          {/* 교시 열 */}
                          <td className="text-[10px] font-semibold text-zinc-400 bg-zinc-50/40 border-r border-zinc-100">
                            <div>{period}교시</div>
                          </td>

                          {/* 요일별 셀 */}
                          {DAYS.map((day) => {
                            const key = `${day}-${period}`;
                            const slotData = timetableMap.get(key);

                            if (!slotData) {
                              return (
                                <td
                                  key={key}
                                  className="p-0.5 border-r border-zinc-100/60 last:border-r-0 bg-white"
                                >
                                  <div className="w-full h-full min-h-[44px]" />
                                </td>
                              );
                            }

                            const { course, colorIndex } = slotData;
                            const palette = COURSE_COLORS[colorIndex];

                            return (
                              <td
                                key={key}
                                className="p-0.5 border-r border-zinc-100/60 last:border-r-0 align-top"
                              >
                                <button
                                  type="button"
                                  onClick={() => onDetailCourse?.(course)}
                                  title={`${course.교과목명} (${course.담당교수 || "교수 미정"}) - 클릭하여 상세보기`}
                                  className={`w-full h-full min-h-[44px] rounded-lg p-1 border text-left flex flex-col justify-between transition-all cursor-pointer shadow-xs active:scale-[0.98] ${palette.bg} ${palette.border}`}
                                >
                                  <div className="flex items-center gap-1">
                                    <span className={`w-1.5 h-1.5 rounded-full ${palette.badge}`} />
                                    <span
                                      className={`text-[10px] font-bold truncate leading-tight ${palette.text}`}
                                    >
                                      {course.교과목명}
                                    </span>
                                  </div>
                                  <div className="text-[9px] text-zinc-500 truncate mt-0.5">
                                    {course.담당교수 || ""}
                                  </div>
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* 하단 과목 컬러 범례 목록 */}
                <div className="mt-3 pt-3 border-t border-zinc-100 flex flex-wrap gap-1.5">
                  {cartItems.map((item, idx) => {
                    const palette = COURSE_COLORS[idx % COURSE_COLORS.length];
                    return (
                      <button
                        key={item.course.순번}
                        type="button"
                        onClick={() => onDetailCourse?.(item.course)}
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border flex items-center gap-1.5 transition-all hover:opacity-80 cursor-pointer ${palette.bg} ${palette.border} ${palette.text}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${palette.badge}`} />
                        <span className="truncate max-w-[100px]">{item.course.교과목명}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* 담긴 과목 카드 리스트 */
              cartItems.map((item) => {
                const { course } = item;
                const badgeText = course.이수영역 || course.이수구분;
                const rawSchedule =
                  course["시간표(교시)"] || course["시간표(시간)"] || "시간 미정";
                const priceValue =
                  course.수강가격 != null ? Number(course.수강가격) : 100000;

                return (
                  <div
                    key={course.순번}
                    className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-[0_2px_8px_rgba(0,0,0,0.03)] hover:shadow-md transition-all flex flex-col justify-between gap-3 relative group"
                  >
                    <div>
                      {/* 이수영역 배지 & 삭제(X) 버튼 */}
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[10px] font-bold text-[#1d5cff] bg-[#eef4ff] px-2 py-0.5 rounded-full">
                          {badgeText}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromCart(course.순번)}
                          className="p-1 rounded-lg text-zinc-300 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                          title="삭제"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* 교과목명 (클릭 시 모달 열기 가능) */}
                      <h4
                        onClick={() => onDetailCourse?.(course)}
                        className="text-sm font-bold text-zinc-900 tracking-tight leading-snug line-clamp-1 mb-2 hover:text-[#1d5cff] cursor-pointer transition-colors"
                        title={`${course.교과목명} (클릭하여 상세보기)`}
                      >
                        {course.교과목명}
                      </h4>

                      {/* 세부 정보 그리드 */}
                      <div className="bg-[#f8f8f9] rounded-xl p-2.5 space-y-1.5 border border-zinc-100 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="text-zinc-400 flex items-center gap-1 font-medium">
                            <User className="w-3 h-3" /> 담당교수
                          </span>
                          <span className="font-semibold text-zinc-800">
                            {course.담당교수 || "미정"} 교수
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-zinc-400 flex items-center gap-1 font-medium">
                            <Clock className="w-3 h-3" /> 시간표
                          </span>
                          <span
                            className="font-semibold text-zinc-800 max-w-[180px] truncate"
                            title={rawSchedule}
                          >
                            {rawSchedule}
                          </span>
                        </div>

                        <div className="flex items-center justify-between pt-1 border-t border-zinc-200/50">
                          <span className="text-zinc-400 flex items-center gap-1 font-medium">
                            <Award className="w-3 h-3" /> 학점
                          </span>
                          <span className="font-bold text-zinc-800">
                            {course.학점}학점
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-zinc-400 flex items-center gap-1 font-medium">
                            <DollarSign className="w-3 h-3" /> 수강가격
                          </span>
                          <span className="font-extrabold text-[#1d5cff]">
                            ₩{priceValue.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* 드로어 하단 요약 및 액션 바 */}
          <div className="p-6 bg-white border-t border-zinc-200/80 shadow-lg">
            {/* 총 과목 수, 총 학점, 총 결제금액 요약 */}
            <div className="space-y-2 mb-4 bg-zinc-50 p-3.5 rounded-2xl border border-zinc-100">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-500 font-medium">총 담긴 과목</span>
                <span className="font-bold text-zinc-900">{itemCount}개</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-500 font-medium">총 신청 학점</span>
                <span className="font-bold text-zinc-900">{totalCredits}학점</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-zinc-200 text-sm">
                <span className="font-extrabold text-zinc-800">총 결제금액</span>
                <span className="text-base font-black text-[#1d5cff]">
                  ₩{totalPrice.toLocaleString()}
                </span>
              </div>
            </div>

            {/* 전체 비우기, 결제하기, 신청하기 버튼 영역 */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearAll}
                  disabled={itemCount === 0}
                  className="flex items-center justify-center gap-1.5 px-3.5 py-3 rounded-2xl bg-zinc-100 hover:bg-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-700 text-xs font-bold transition-all cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>전체 비우기</span>
                </button>

                {/* 결제하기 버튼 */}
                <button
                  type="button"
                  onClick={handlePayment}
                  disabled={itemCount === 0 || !user || isPaymentLoading}
                  className="flex-1 flex items-center justify-center gap-1.5 py-3 px-4 rounded-2xl bg-white border border-blue-200 hover:bg-blue-50/70 text-[#1d5cff] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold shadow-2xs transition-all cursor-pointer"
                >
                  {isPaymentLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>준비 중...</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>결제하기</span>
                    </>
                  )}
                </button>

                {/* 신청하기 버튼 */}
                <button
                  type="button"
                  onClick={handleOpenConfirm}
                  disabled={itemCount === 0 || isSubmitting}
                  className="flex-1 flex items-center justify-center gap-1.5 py-3 px-4 rounded-2xl bg-[#1d5cff] hover:bg-[#154cdb] active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer"
                >
                  <span>신청하기</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. 수강신청 확인 모달 */}
      {isConfirmModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={() => !isSubmitting && setIsConfirmModalOpen(false)}
          />
          <div className="relative bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-zinc-100 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-4 bg-[#1d5cff] rounded-full inline-block" />
                <h3 className="text-base font-black text-zinc-900 tracking-tight">
                  수강신청 확인
                </h3>
              </div>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setIsConfirmModalOpen(false)}
                className="p-1 rounded-full text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-600 mb-4 leading-relaxed font-medium">
              장바구니에 담긴 교과목을 확인하고 수강신청을 완료하시겠습니까?
            </p>

            {/* 수강신청 요약 카드 */}
            <div className="bg-[#f8f8f9] rounded-2xl p-4 border border-zinc-100 space-y-2 mb-5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-500 font-medium">신청 교과목</span>
                <span className="font-bold text-zinc-800">{itemCount}개 과목</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-500 font-medium">총 신청 학점</span>
                <span className="font-bold text-zinc-800">{totalCredits}학점</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-zinc-200/60 text-sm">
                <span className="font-bold text-zinc-700">총 결제금액</span>
                <span className="font-black text-[#1d5cff]">
                  ₩{totalPrice.toLocaleString()}
                </span>
              </div>
            </div>

            {/* 액션 버튼 */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setIsConfirmModalOpen(false)}
                className="flex-1 py-3 rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-bold transition-all cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleExecuteOrder}
                className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-[#1d5cff] hover:bg-[#154cdb] text-white text-xs font-bold shadow-md shadow-blue-500/20 disabled:opacity-60 transition-all cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>신청 처리 중...</span>
                  </>
                ) : (
                  <span>신청 확정</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. 수강신청 완료 모달 */}
      {isSuccessModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={() => {
              setIsSuccessModalOpen(false);
              onClose();
            }}
          />
          <div className="relative bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-zinc-100 text-center animate-in zoom-in-95 duration-200">
            {/* Mascot 이미지 */}
            <div className="relative w-32 h-32 mx-auto mb-3">
              <Image
                src="/Mascot.jpg"
                alt="INU 마스코트"
                width={128}
                height={128}
                className="object-contain pointer-events-none drop-shadow-sm"
                priority
              />
            </div>

            <div className="inline-flex items-center gap-1 text-[#1d5cff] bg-blue-50 px-2.5 py-1 rounded-full text-[11px] font-bold mb-2">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>수강신청 완료</span>
            </div>

            <h3 className="text-lg font-black text-zinc-900 tracking-tight mb-1">
              신청이 완료되었어요!
            </h3>
            <p className="text-xs text-zinc-500 font-medium mb-4">
              성공적으로 수강신청이 접수되었습니다.
            </p>

            {/* 주문 번호 배지 */}
            {createdOrderInfo?.orderNo && (
              <div className="bg-[#f8f8f9] rounded-2xl p-3 border border-zinc-100 mb-5">
                <span className="text-[10px] text-zinc-400 block font-medium">주문번호</span>
                <span className="text-xs font-bold text-zinc-800 tracking-wide font-mono">
                  {createdOrderInfo.orderNo}
                </span>
              </div>
            )}

            {/* 액션 버튼들 */}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsSuccessModalOpen(false);
                  onClose();
                  router.push("/orders");
                }}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#1d5cff] hover:bg-[#154cdb] text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer"
              >
                <ReceiptText className="w-3.5 h-3.5" />
                <span>주문내역 보기</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsSuccessModalOpen(false);
                  onClose();
                }}
                className="w-full py-2.5 rounded-2xl text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 text-xs font-bold transition-all cursor-pointer"
              >
                계속 둘러보기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
