"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ReceiptText,
  ShoppingCart,
  LogIn,
  FileText,
  ChevronDown,
  ChevronUp,
  Clock,
  User as UserIcon,
  Award,
  DollarSign,
  Calendar,
  AlertCircle,
  ExternalLink,
  Search,
  X,
  Loader2,
  AlertTriangle,
  CreditCard,
} from "lucide-react";
import CourseSidebar from "@/components/CourseSidebar";
import CourseDetailModal from "@/components/CourseDetailModal";
import CartDrawer from "@/components/CartDrawer";
import LoginModal from "@/components/LoginModal";
import UserProfilePopover from "@/components/UserProfilePopover";
import Pagination from "@/components/Pagination";
import { Order, OrderItem } from "@/types/order";
import { Course } from "@/types/course";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import { createClient } from "@/lib/supabase/client";

interface OrdersClientProps {
  initialOrders: Order[];
  allCourses: Course[];
}

const ITEMS_PER_PAGE = 10;

export default function OrdersClient({
  initialOrders,
  allCourses,
}: OrdersClientProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const supabase = createClient();
  const { itemCount } = useCart();

  // 상태 관리
  // 'pending'이나 'failed' 상태로 30분이 지난 주문은 목록에서 제외
  const initialValidOrders = useMemo(() => {
    const now = Date.now();
    const THIRTY_MINUTES = 30 * 60 * 1000;

    return initialOrders.filter((order) => {
      if (order.status === "pending" || order.status === "failed") {
        const orderTime = new Date(order.created_at).getTime();
        if (now - orderTime > THIRTY_MINUTES) {
          return false;
        }
      }
      return true;
    });
  }, [initialOrders]);

  const [orders, setOrders] = useState<Order[]>(initialValidOrders);
  const [filterStatus, setFilterStatus] = useState<"ALL" | "completed" | "cancelled">("ALL");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [expandedOrders, setExpandedOrders] = useState<Record<number, boolean>>(() => {
    // 기본적으로 첫 번째 주문은 펼쳐둠
    if (initialValidOrders.length > 0) {
      return { [initialValidOrders[0].id]: true };
    }
    return {};
  });

  // 취소 확인 모달 및 로딩 상태
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  // 모달 및 드로어 상태
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);

  // 삭제 확인 모달 및 로딩 상태
  const [orderToDelete, setOrderToDelete] = useState<Order | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // 결제 취소(환불) 실행 함수 (/api/payments/cancel)
  const handleExecuteCancel = async () => {
    if (!orderToCancel || isCancelling) return;
    setIsCancelling(true);

    try {
      const res = await fetch("/api/payments/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: orderToCancel.id }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || data.error || "결제 취소 처리에 실패했습니다.");
      }

      // 상태 즉시 업데이트 (status -> 'cancelled')
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderToCancel.id
            ? { ...o, status: "cancelled", cancelled_at: new Date().toISOString() }
            : o
        )
      );

      showToast(
        `주문번호 '${orderToCancel.order_no}'의 결제가 취소(환불)되었습니다.`,
        "success"
      );
      setOrderToCancel(null);
    } catch (err: any) {
      console.error("Payment cancel error:", err);
      showToast(err.message || "결제 취소 중 오류가 발생했습니다.", "error");
    } finally {
      setIsCancelling(false);
    }
  };

  // 취소됨/실패한 주문 삭제 실행 함수 (/api/orders/delete)
  const handleExecuteDelete = async () => {
    if (!orderToDelete || isDeleting) return;
    setIsDeleting(true);

    try {
      const res = await fetch("/api/orders/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: orderToDelete.id }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "주문 내역 삭제에 실패했습니다.");
      }

      setOrders((prev) => prev.filter((o) => o.id !== orderToDelete.id));
      showToast(`주문번호 '${orderToDelete.order_no}' 내역이 삭제되었습니다.`, "info");
      setOrderToDelete(null);
    } catch (err: any) {
      console.error("Order delete error:", err);
      showToast(err.message || "주문 삭제 중 오류가 발생했습니다.", "error");
    } finally {
      setIsDeleting(false);
    }
  };

  // 상단 요약 통계 계산 (취소된 주문 제외)
  const summary = useMemo(() => {
    const validOrders = orders.filter((o) => o.status === "completed");
    const totalCourses = validOrders.reduce((sum, o) => sum + (o.total_courses || 0), 0);
    const totalCredits = validOrders.reduce(
      (sum, o) => sum + Number(o.total_credits || 0),
      0
    );
    const totalPrice = validOrders.reduce(
      (sum, o) => sum + Number(o.total_price || 0),
      0
    );
    return {
      orderCount: validOrders.length,
      totalCourses,
      totalCredits,
      totalPrice,
    };
  }, [orders]);

  // 필터링된 주문 목록
  const filteredOrders = useMemo(() => {
    if (filterStatus === "ALL") return orders;
    return orders.filter((o) => o.status === filterStatus);
  }, [orders, filterStatus]);

  // 페이지네이션 슬라이스
  const totalPages = Math.ceil(filteredOrders.length / ITEMS_PER_PAGE);
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredOrders.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredOrders, currentPage]);

  const toggleExpand = (orderId: number) => {
    setExpandedOrders((prev) => ({
      ...prev,
      [orderId]: !prev[orderId],
    }));
  };

  // 과목 클릭 시 상세 모달 열기
  const handleOpenCourseDetail = (item: OrderItem) => {
    // 1. 전체 courses 중 course_id로 실제 코스 객체 탐색
    let matchedCourse = allCourses.find((c) => c.순번 === item.course_id);

    // 2. 만약 없다면 스냅샷 정보로 임시 코스 객체 생성
    if (!matchedCourse) {
      matchedCourse = {
        순번: item.course_id,
        교과목명: item.교과목명 || "과목 정보",
        담당교수: item.담당교수 || "미정",
        이수구분: item.이수구분 || "기타",
        이수영역: item.이수영역 || "",
        "시간표(교시)": item.시간표 || "",
        "시간표(시간)": item.시간표 || "",
        학점: item.학점 || 0,
        수강가격: item.수강가격 || 0,
      } as Course;
    }

    setSelectedCourse(matchedCourse);
    setIsModalOpen(true);
  };

  // 날짜 포맷 함수 (YYYY.MM.DD HH:mm)
  const formatDateTime = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const hh = String(d.getHours()).padStart(2, "0");
      const min = String(d.getMinutes()).padStart(2, "0");
      return `${yyyy}.${mm}.${dd} ${hh}:${min}`;
    } catch {
      return dateStr;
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
            <h1 className="text-2xl font-black text-zinc-900 tracking-tight">
              수강신청 주문내역
            </h1>
            <p className="text-xs text-zinc-500 mt-1 font-medium">
              신청하신 수강 과목 내역과 결제 정보를 확인하실 수 있습니다.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {/* 주문내역 링크 (현재 페이지) */}
            <Link
              href="/orders"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-blue-50 border border-blue-200 text-xs font-bold text-[#1d5cff] shadow-2xs transition-colors"
            >
              <ReceiptText className="w-3.5 h-3.5" />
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
            {user ? (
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

        {/* 3. 상단 요약 카드 (총 신청 과목 수, 총 신청 학점, 총 결제금액) */}
        <section className="mb-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-3xl p-5 border border-zinc-200/80 shadow-xs flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-zinc-400 block mb-1">
                  총 신청 과목 수
                </span>
                <span className="text-2xl font-black text-zinc-900 tracking-tight">
                  {summary.totalCourses}
                  <span className="text-sm font-semibold text-zinc-500 ml-1">개</span>
                </span>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-blue-50 text-[#1d5cff] flex items-center justify-center font-bold">
                <FileText className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-3xl p-5 border border-zinc-200/80 shadow-xs flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-zinc-400 block mb-1">
                  총 신청 학점
                </span>
                <span className="text-2xl font-black text-zinc-900 tracking-tight">
                  {summary.totalCredits}
                  <span className="text-sm font-semibold text-zinc-500 ml-1">학점</span>
                </span>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                <Award className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-3xl p-5 border border-zinc-200/80 shadow-xs flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-zinc-400 block mb-1">
                  총 결제 금액
                </span>
                <span className="text-2xl font-black text-[#1d5cff] tracking-tight">
                  ₩{summary.totalPrice.toLocaleString()}
                </span>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                <DollarSign className="w-5 h-5" />
              </div>
            </div>
          </div>
        </section>

        {/* 4. 필터 탭 (전체 / 결제완료 / 결제취소) */}
        <section className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-1.5 p-1 bg-zinc-100/90 rounded-2xl border border-zinc-200/50">
            <button
              type="button"
              onClick={() => {
                setFilterStatus("ALL");
                setCurrentPage(1);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterStatus === "ALL"
                  ? "bg-white text-zinc-900 shadow-xs"
                  : "text-zinc-500 hover:text-zinc-800"
              }`}
            >
              전체 ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setFilterStatus("completed");
                setCurrentPage(1);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterStatus === "completed"
                  ? "bg-white text-[#1d5cff] shadow-xs"
                  : "text-zinc-500 hover:text-zinc-800"
              }`}
            >
              결제완료 ({orders.filter((o) => o.status === "completed").length})
            </button>
            <button
              type="button"
              onClick={() => {
                setFilterStatus("cancelled");
                setCurrentPage(1);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterStatus === "cancelled"
                  ? "bg-white text-zinc-700 shadow-xs"
                  : "text-zinc-500 hover:text-zinc-800"
              }`}
            >
              결제취소 ({orders.filter((o) => o.status === "cancelled").length})
            </button>
          </div>
        </section>

        {/* 5. 주문 내역 목록 또는 빈 화면 */}
        {orders.length === 0 ? (
          <div className="bg-white rounded-3xl p-16 border border-zinc-200/80 shadow-xs text-center flex flex-col items-center justify-center my-6">
            <div className="relative w-40 h-40 mb-5">
              <Image
                src="/Mascot.jpg"
                alt="INU 마스코트"
                width={160}
                height={160}
                className="object-contain pointer-events-none drop-shadow-sm"
                priority
              />
            </div>
            <h3 className="text-lg font-black text-zinc-900 tracking-tight mb-1.5">
              아직 신청한 내역이 없어요
            </h3>
            <p className="text-xs text-zinc-500 font-medium leading-relaxed max-w-xs mb-6">
              원하는 교양 과목을 장바구니에 담고 수강신청을 완료해보세요!
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#1d5cff] hover:bg-[#154cdb] text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer"
            >
              <span>과목 둘러보기</span>
            </Link>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 border border-zinc-200/80 shadow-xs text-center">
            <p className="text-xs text-zinc-500 font-medium">
              해당 상태의 주문 내역이 없습니다.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {paginatedOrders.map((order) => {
              const isExpanded = expandedOrders[order.id] ?? false;
              const isCompleted = order.status === "completed";

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-3xl border border-zinc-200/80 shadow-xs overflow-hidden transition-all"
                >
                  {/* 주문 카드 상단 요약 바 */}
                  <div
                    onClick={() => toggleExpand(order.id)}
                    className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:bg-zinc-50/70 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      {/* 상태 배지: completed(파랑), pending(주황), cancelled(회색), failed(빨강) */}
                      {order.status === "completed" && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black tracking-tight self-start sm:self-auto bg-blue-50 text-[#1d5cff] border border-blue-200/60">
                          결제완료
                        </span>
                      )}
                      {order.status === "pending" && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black tracking-tight self-start sm:self-auto bg-amber-50 text-amber-600 border border-amber-200/60">
                          결제대기
                        </span>
                      )}
                      {order.status === "cancelled" && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black tracking-tight self-start sm:self-auto bg-zinc-100 text-zinc-500 border border-zinc-200">
                          결제취소
                        </span>
                      )}
                      {order.status === "failed" && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black tracking-tight self-start sm:self-auto bg-red-50 text-red-500 border border-red-200/60">
                          결제실패
                        </span>
                      )}

                      {/* 결제완료 상태일 때 '결제 취소' 버튼 표시 */}
                      {order.status === "completed" && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOrderToCancel(order);
                          }}
                          className="px-2.5 py-1 rounded-xl text-[11px] font-bold text-red-500 hover:text-red-600 bg-red-50 hover:bg-red-100/80 border border-red-200/50 transition-colors cursor-pointer self-start sm:self-auto"
                        >
                          결제 취소
                        </button>
                      )}

                      {/* 취소됨('cancelled') 또는 실패('failed') 상태일 때만 '삭제' 버튼 표시 */}
                      {(order.status === "cancelled" || order.status === "failed") && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOrderToDelete(order);
                          }}
                          className="px-2.5 py-1 rounded-xl text-[11px] font-bold text-zinc-500 hover:text-zinc-700 bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 transition-colors cursor-pointer self-start sm:self-auto"
                        >
                          삭제
                        </button>
                      )}

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-zinc-900">
                            {order.order_no}
                          </span>
                          <span className="text-[11px] text-zinc-400 font-medium">
                            {formatDateTime(order.created_at)}
                          </span>
                        </div>
                        {/* 결제수단 및 결제일시(paid_at) 표시 */}
                        {(order.payment_method || order.paid_at) && (
                          <div className="flex items-center gap-2 text-[11px] text-zinc-500 font-medium mt-0.5">
                            {order.payment_method && (
                              <span className="inline-flex items-center gap-1 bg-zinc-100 px-1.5 py-0.2 rounded text-zinc-600 text-[10px]">
                                <CreditCard className="w-3 h-3 text-zinc-400" />
                                {order.payment_method}
                              </span>
                            )}
                            {order.paid_at && (
                              <span className="text-zinc-400">
                                결제: {formatDateTime(order.paid_at)}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-5">
                      <div className="text-right">
                        <div className="text-xs text-zinc-500 font-medium">
                          {order.total_courses}개 과목 · {order.total_credits}학점
                        </div>
                        <div className="text-base font-black text-zinc-900 tracking-tight">
                          ₩{Number(order.total_price).toLocaleString()}
                        </div>
                      </div>

                      <div className="p-2 rounded-full text-zinc-400 hover:text-zinc-700 bg-zinc-100/80">
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 펼쳐졌을 때의 order_items 세부 목록 */}
                  {isExpanded && (
                    <div className="p-5 sm:p-6 pt-0 border-t border-zinc-100 bg-zinc-50/40">
                      <div className="pt-4 space-y-2.5">
                        <div className="text-xs font-bold text-zinc-600 mb-2">
                          신청 교과목 상세 ({order.order_items?.length || 0})
                        </div>

                        {order.order_items && order.order_items.length > 0 ? (
                          order.order_items.map((item) => (
                            <div
                              key={item.id}
                              className="bg-white rounded-2xl p-4 border border-zinc-200/70 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-blue-200 transition-colors"
                            >
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-bold text-[#1d5cff] bg-blue-50 px-2 py-0.5 rounded-full">
                                    {item.이수영역 || item.이수구분 || "교양"}
                                  </span>
                                  {/* 과목명 클릭 시 자세히 팝업 열기 */}
                                  <button
                                    type="button"
                                    onClick={() => handleOpenCourseDetail(item)}
                                    className="text-sm font-bold text-zinc-900 hover:text-[#1d5cff] text-left transition-colors cursor-pointer inline-flex items-center gap-1 group"
                                  >
                                    <span>{item.교과목명}</span>
                                    <ExternalLink className="w-3 h-3 text-zinc-300 group-hover:text-[#1d5cff]" />
                                  </button>
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 font-medium">
                                  <span className="flex items-center gap-1">
                                    <UserIcon className="w-3 h-3 text-zinc-400" />
                                    {item.담당교수 || "담당 미정"} 교수
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-3 h-3 text-zinc-400" />
                                    {item.시간표 || "시간 미정"}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-100">
                                <span className="text-xs font-bold text-zinc-700">
                                  {item.학점}학점
                                </span>
                                <span className="text-xs font-extrabold text-[#1d5cff]">
                                  ₩{Number(item.수강가격 || 100000).toLocaleString()}
                                </span>
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="text-xs text-zinc-400 py-2">
                            포함된 과목 정보가 없습니다.
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* 페이지네이션 (10건 단위) */}
            {totalPages > 1 && (
              <div className="pt-4">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={(page) => {
                    setCurrentPage(page);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                />
              </div>
            )}
          </div>
        )}
      </main>

      {/* 교과목 상세 모달 */}
      <CourseDetailModal
        course={selectedCourse}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />

      {/* 로그인 모달 */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
      />

      {/* 결제 취소(환불) 확인 모달 */}
      {orderToCancel && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={() => !isCancelling && setOrderToCancel(null)}
          />
          <div className="relative bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-zinc-100 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-4 bg-red-500 rounded-full inline-block" />
                <h3 className="text-base font-black text-zinc-900 tracking-tight">
                  결제 취소
                </h3>
              </div>
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setOrderToCancel(null)}
                className="p-1 rounded-full text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-600 mb-4 leading-relaxed font-medium">
              정말 결제를 취소할까요? 결제금액{" "}
              <strong className="text-red-600 font-extrabold">
                ₩{Number(orderToCancel.total_price).toLocaleString()}
              </strong>
              이 환불됩니다.
            </p>

            <div className="bg-red-50/60 rounded-2xl p-3.5 border border-red-100/70 mb-5 text-[11px] text-red-700 leading-relaxed flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span>
                취소된 주문의 과목들은 다시 장바구니에 담아 결제하실 수 있습니다.
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setOrderToCancel(null)}
                className="flex-1 py-3 rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-bold transition-all cursor-pointer"
              >
                닫기
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={handleExecuteCancel}
                className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-red-500 hover:bg-red-600 text-white text-xs font-bold shadow-md shadow-red-500/20 disabled:opacity-60 transition-all cursor-pointer"
              >
                {isCancelling ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>환불 처리 중...</span>
                  </>
                ) : (
                  <span>결제 취소 확정</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 주문 삭제 확인 모달 */}
      {orderToDelete && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={() => !isDeleting && setOrderToDelete(null)}
          />
          <div className="relative bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-zinc-100 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-4 bg-zinc-600 rounded-full inline-block" />
                <h3 className="text-base font-black text-zinc-900 tracking-tight">
                  주문 내역 삭제
                </h3>
              </div>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setOrderToDelete(null)}
                className="p-1 rounded-full text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-600 mb-5 leading-relaxed font-medium">
              주문번호 <strong className="text-zinc-900 font-mono">[{orderToDelete.order_no}]</strong>의 내역을 목록에서 완전히 삭제하시겠습니까?
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setOrderToDelete(null)}
                className="flex-1 py-3 rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-bold transition-all cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleExecuteDelete}
                className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-zinc-800 hover:bg-zinc-900 text-white text-xs font-bold shadow-md disabled:opacity-60 transition-all cursor-pointer"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>삭제 중...</span>
                  </>
                ) : (
                  <span>삭제 확정</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 오른쪽 장바구니 드로어 패널 */}
      <CartDrawer
        isOpen={isCartDrawerOpen}
        onClose={() => setIsCartDrawerOpen(false)}
        onDetailCourse={(course) => {
          setSelectedCourse(course);
          setIsModalOpen(true);
        }}
      />
    </div>
  );
}
