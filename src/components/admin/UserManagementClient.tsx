"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Image from "next/image";
import {
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  ShieldCheck,
  User as UserIcon,
  X,
  ShoppingBag,
  ShoppingCart,
  Calendar,
  Clock,
  Mail,
  CreditCard,
  AlertCircle,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { parseScheduleSlots } from "@/utils/schedule";
import { Course } from "@/types/course";

// 교시 시간 매핑 테이블 (1~9교시)
const PERIOD_TIMES = [
  { period: 1, time: "09:00 - 09:50" },
  { period: 2, time: "10:00 - 10:50" },
  { period: 3, time: "11:00 - 11:50" },
  { period: 4, time: "12:00 - 12:50" },
  { period: 5, time: "13:00 - 13:50" },
  { period: 6, time: "14:00 - 14:50" },
  { period: 7, time: "15:00 - 15:50" },
  { period: 8, time: "16:00 - 16:50" },
  { period: 9, time: "17:00 - 17:50" },
];

const DAYS = ["월", "화", "수", "목", "금"];

// 시간표 파스텔 컬러 팔레트
const TIMETABLE_COLORS = [
  { bg: "bg-blue-50/90", border: "border-blue-200", text: "text-blue-800", dot: "bg-blue-500" },
  { bg: "bg-indigo-50/90", border: "border-indigo-200", text: "text-indigo-800", dot: "bg-indigo-500" },
  { bg: "bg-emerald-50/90", border: "border-emerald-200", text: "text-emerald-800", dot: "bg-emerald-500" },
  { bg: "bg-amber-50/90", border: "border-amber-200", text: "text-amber-800", dot: "bg-amber-500" },
  { bg: "bg-rose-50/90", border: "border-rose-200", text: "text-rose-800", dot: "bg-rose-500" },
  { bg: "bg-purple-50/90", border: "border-purple-200", text: "text-purple-800", dot: "bg-purple-500" },
  { bg: "bg-cyan-50/90", border: "border-cyan-200", text: "text-cyan-800", dot: "bg-cyan-500" },
];

interface AdminUserSummary {
  id: string;
  email: string;
  name: string;
  avatar_url: string;
  created_at: string;
  last_sign_in_at: string | null;
  order_count: number;
  total_price: number;
  cart_count: number;
  is_blocked: boolean;
}

interface UserDetailData {
  user: {
    id: string;
    email: string;
    full_name?: string;
    avatar_url?: string;
    created_at: string;
    last_sign_in_at: string | null;
    is_blocked: boolean;
  };
  orders: Array<{
    id: number;
    order_no?: string;
    order_name?: string;
    status: string;
    total_price: number;
    paid_at?: string | null;
    payment_method?: string | null;
    created_at: string;
    order_items?: Array<{
      id: number;
      교과목명?: string;
      담당교수?: string;
      수강가격?: number;
      학점?: number;
      courses?: Course;
    }>;
  }>;
  cartItems: Array<{
    id: number;
    course_id: number;
    created_at: string;
    courses?: Course;
  }>;
}

export default function UserManagementClient() {
  // 회원 목록 상태
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // 검색 및 정렬, 페이지네이션
  const [searchKw, setSearchKw] = useState<string>("");
  const [debouncedKw, setDebouncedKw] = useState<string>("");
  const [sortBy, setSortBy] = useState<"created_at" | "total_price">("created_at");
  const [order, setOrder] = useState<"desc" | "asc">("desc");
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);

  // 상세 드로어 상태
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [detailData, setDetailData] = useState<UserDetailData | null>(null);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [detailTab, setDetailTab] = useState<"orders" | "cart" | "timetable">("timetable");

  // 정지 변경 중 로딩 상태
  const [blockingUserId, setBlockingUserId] = useState<string | null>(null);

  // 검색어 디바운스
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedKw(searchKw);
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchKw]);

  // 목록 불러오기
  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "20",
        kw: debouncedKw,
        sort: sortBy,
        order,
      });

      const res = await fetch(`/api/admin/users?${params.toString()}`);
      if (!res.ok) {
        throw new Error("회원 목록을 불러오지 못했습니다.");
      }
      const data = await res.json();
      setUsers(data.users || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalCount(data.pagination?.totalCount || 0);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedKw, sortBy, order]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // 회원 상세 드로어 데이터 조회
  const openUserDetail = async (userId: string) => {
    setSelectedUserId(userId);
    setDetailLoading(true);
    setDetailData(null);
    try {
      const res = await fetch(`/api/admin/users?userId=${userId}`);
      if (!res.ok) {
        throw new Error("회원 상세 정보를 불러오지 못했습니다.");
      }
      const data = await res.json();
      setDetailData(data);
    } catch (err: any) {
      console.error(err);
      alert(err?.message || "회원 상세 정보를 불러올 수 없습니다.");
    } finally {
      setDetailLoading(false);
    }
  };

  // 정지/정지 해제 토글
  const handleToggleBlock = async (user: AdminUserSummary | UserDetailData["user"]) => {
    const nextState = !user.is_blocked;
    const userName = ("full_name" in user ? user.full_name : null) || ("name" in user ? user.name : null) || user.email;
    const confirmMsg = nextState
      ? `'${userName}' 회원을 이용 정지하시겠습니까?\n정지 시 장바구니 담기, 결제, 수강신청이 전면 차단됩니다.`
      : `'${userName}' 회원의 이용 정지를 해제하시겠습니까?`;

    if (!confirm(confirmMsg)) return;

    setBlockingUserId(user.id);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, isBlocked: nextState }),
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || "상태 변경에 실패했습니다.");
      }

      // 목록 상태 업데이트
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, is_blocked: nextState } : u))
      );

      // 드로어 열려있으면 드로어 상태도 업데이트
      if (detailData && detailData.user.id === user.id) {
        setDetailData({
          ...detailData,
          user: { ...detailData.user, is_blocked: nextState },
        });
      }
    } catch (err: any) {
      alert(err.message || "오류가 발생했습니다.");
    } finally {
      setBlockingUserId(null);
    }
  };

  // 날짜 포맷 함수
  const formatDate = (isoString?: string | null) => {
    if (!isoString) return "-";
    const d = new Date(isoString);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    return `${yyyy}.${mm}.${dd} ${hh}:${min}`;
  };

  // 상세 드로어의 주간 시간표 계산 (현재 장바구니 + 완료된 주문의 과목 결합)
  const timetableMap = useMemo(() => {
    if (!detailData) return new Map();

    const courseList: Course[] = [];
    // 1. 장바구니 과목
    detailData.cartItems?.forEach((ci) => {
      if (ci.courses) courseList.push(ci.courses);
    });
    // 2. 결제완료(completed) 주문의 과목
    detailData.orders?.forEach((o) => {
      if (o.status === "completed" && o.order_items) {
        o.order_items.forEach((item) => {
          if (item.courses && !courseList.some((c) => c.순번 === item.courses?.순번)) {
            courseList.push(item.courses);
          }
        });
      }
    });

    const map = new Map<string, { course: Course; colorIndex: number }>();
    courseList.forEach((course, idx) => {
      const scheduleStr = course["시간표(교시)"] || course["시간표(시간)"];
      const slots = parseScheduleSlots(scheduleStr);
      const colorIndex = idx % TIMETABLE_COLORS.length;

      slots.forEach((slot) => {
        const periodNum = parseInt(slot.period, 10);
        if (!isNaN(periodNum) && periodNum >= 1 && periodNum <= 9) {
          const key = `${slot.day}-${periodNum}`;
          if (!map.has(key)) {
            map.set(key, { course, colorIndex });
          }
        }
      });
    });

    return map;
  }, [detailData]);

  return (
    <div className="space-y-6">
      {/* 1. 상단 타이틀 & 설명 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-zinc-900 tracking-tight flex items-center gap-2.5">
            <span>회원 관리</span>
            <span className="text-xs font-semibold px-2.5 py-1 bg-zinc-100 text-zinc-600 rounded-full">
              총 {totalCount}명
            </span>
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            등록된 수강 회원 목록을 조회하고 상세 내역 및 이용 상태를 관리합니다.
          </p>
        </div>

        <button
          onClick={fetchUsers}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-zinc-700 bg-white border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors shadow-xs self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>새로고침</span>
        </button>
      </div>

      {/* 2. 필터 바 (검색 & 정렬) */}
      <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        {/* 검색 인풋 */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchKw}
            onChange={(e) => setSearchKw(e.target.value)}
            placeholder="이름 또는 이메일 검색..."
            className="w-full pl-10 pr-4 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#1d5cff]/30 focus:border-[#1d5cff] transition-all"
          />
          {searchKw && (
            <button
              onClick={() => setSearchKw("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* 정렬 필터 */}
        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <div className="flex items-center gap-1 bg-zinc-50 p-1 rounded-xl border border-zinc-200 text-xs">
            <button
              onClick={() => {
                if (sortBy === "created_at") {
                  setOrder(order === "desc" ? "asc" : "desc");
                } else {
                  setSortBy("created_at");
                  setOrder("desc");
                }
              }}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1 cursor-pointer ${
                sortBy === "created_at"
                  ? "bg-white text-zinc-900 font-bold shadow-xs"
                  : "text-zinc-500 hover:text-zinc-800"
              }`}
            >
              <span>가입일순</span>
              {sortBy === "created_at" && (
                <ArrowUpDown className="w-3 h-3 text-[#1d5cff]" />
              )}
            </button>

            <button
              onClick={() => {
                if (sortBy === "total_price") {
                  setOrder(order === "desc" ? "asc" : "desc");
                } else {
                  setSortBy("total_price");
                  setOrder("desc");
                }
              }}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1 cursor-pointer ${
                sortBy === "total_price"
                  ? "bg-white text-zinc-900 font-bold shadow-xs"
                  : "text-zinc-500 hover:text-zinc-800"
              }`}
            >
              <span>결제금액순</span>
              {sortBy === "total_price" && (
                <ArrowUpDown className="w-3 h-3 text-[#1d5cff]" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 3. 회원 표 (Table) */}
      <div className="bg-white rounded-3xl border border-zinc-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-50/80 border-b border-zinc-200/80 text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
                <th className="py-3.5 px-4 pl-6">회원 정보</th>
                <th className="py-3.5 px-4">가입일시</th>
                <th className="py-3.5 px-4">마지막 로그인</th>
                <th className="py-3.5 px-4 text-center">주문 수</th>
                <th className="py-3.5 px-4 text-right">총 결제금액</th>
                <th className="py-3.5 px-4 text-center">장바구니</th>
                <th className="py-3.5 px-4 text-center">상태 / 관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-xs text-zinc-700 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-20 text-center text-zinc-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-[#1d5cff]" />
                      <span className="text-xs">회원 데이터를 불러오는 중...</span>
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-red-500">
                    <AlertCircle className="w-6 h-6 mx-auto mb-2 text-red-400" />
                    <span>{error}</span>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-20 text-center text-zinc-400">
                    <p className="font-semibold text-sm">일치하는 회원이 없습니다.</p>
                    <p className="text-xs text-zinc-400 mt-1">검색어를 다시 확인해보세요.</p>
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  return (
                    <tr
                      key={u.id}
                      onClick={() => openUserDetail(u.id)}
                      className="hover:bg-blue-50/40 transition-colors cursor-pointer group"
                    >
                      {/* 프로필 사진 + 이름 + 이메일 */}
                      <td className="py-4 px-4 pl-6">
                        <div className="flex items-center gap-3">
                          <div className="relative w-9 h-9 rounded-full overflow-hidden bg-zinc-100 border border-zinc-200/80 shrink-0">
                            {u.avatar_url ? (
                              <Image
                                src={u.avatar_url}
                                alt={u.name || "User Avatar"}
                                fill
                                sizes="36px"
                                className="object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-zinc-400">
                                <UserIcon className="w-4 h-4" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-zinc-900 group-hover:text-[#1d5cff] transition-colors flex items-center gap-1.5">
                              <span>{u.name || "이름 미정"}</span>
                              {u.is_blocked && (
                                <span className="text-[10px] px-1.5 py-0.5 font-bold rounded-md bg-red-100 text-red-700">
                                  이용정지
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-zinc-400 truncate max-w-[200px]">
                              {u.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 가입일시 */}
                      <td className="py-4 px-4 text-zinc-600 whitespace-nowrap text-[11px]">
                        {formatDate(u.created_at)}
                      </td>

                      {/* 마지막 로그인 */}
                      <td className="py-4 px-4 text-zinc-600 whitespace-nowrap text-[11px]">
                        {formatDate(u.last_sign_in_at)}
                      </td>

                      {/* 주문 수 */}
                      <td className="py-4 px-4 text-center">
                        <span className="font-semibold text-zinc-800 bg-zinc-100 px-2 py-0.5 rounded-full text-[11px]">
                          {u.order_count}건
                        </span>
                      </td>

                      {/* 총 결제금액 */}
                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        <span className="font-bold text-zinc-900">
                          ₩{u.total_price.toLocaleString("ko-KR")}
                        </span>
                      </td>

                      {/* 장바구니 수 */}
                      <td className="py-4 px-4 text-center">
                        <span className="font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full text-[11px]">
                          {u.cart_count}개
                        </span>
                      </td>

                      {/* 정지 토글 버튼 */}
                      <td
                        className="py-4 px-4 text-center whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleBlock(u)}
                          disabled={blockingUserId === u.id}
                          className={`text-[11px] font-bold px-3 py-1.5 rounded-xl transition-all cursor-pointer inline-flex items-center gap-1 shadow-2xs ${
                            u.is_blocked
                              ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
                              : "bg-red-50 text-red-700 hover:bg-red-100 border border-red-200"
                          } disabled:opacity-50`}
                        >
                          {blockingUserId === u.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : u.is_blocked ? (
                            <>
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>정지 해제</span>
                            </>
                          ) : (
                            <>
                              <ShieldAlert className="w-3.5 h-3.5" />
                              <span>이용 정지</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 4. 페이지네이션 (20명 단위) */}
        {!loading && totalPages > 1 && (
          <div className="py-4 px-6 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-500">
            <div>
              <span>페이지 {page} / {totalPages} (총 {totalCount}명)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="p-1.5 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {Array.from({ length: totalPages }).map((_, i) => {
                const pageNum = i + 1;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setPage(pageNum)}
                    className={`w-7 h-7 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      page === pageNum
                        ? "bg-[#1d5cff] text-white shadow-xs"
                        : "text-zinc-600 hover:bg-zinc-100"
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="p-1.5 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 5. 우측 슬라이드오버 드로어 (회원 상세) */}
      {selectedUserId && (
        <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity animate-fade-in"
            onClick={() => setSelectedUserId(null)}
          />

          {/* Drawer Body */}
          <div className="relative w-full max-w-2xl bg-white h-full shadow-2xl z-10 flex flex-col animate-slide-left border-l border-zinc-200">
            {/* Header */}
            <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between bg-zinc-50/60">
              <h2 className="text-base font-black text-zinc-900 flex items-center gap-2">
                <span>회원 상세 정보</span>
                {detailData?.user.is_blocked && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-red-100 text-red-700">
                    이용정지 상태
                  </span>
                )}
              </h2>
              <button
                onClick={() => setSelectedUserId(null)}
                className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Area */}
            {detailLoading ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 text-zinc-400">
                <Loader2 className="w-8 h-8 animate-spin text-[#1d5cff]" />
                <span className="text-xs font-medium">회원 상세 정보를 불러오는 중...</span>
              </div>
            ) : detailData ? (
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* 1. 회원 기본 정보 카드 */}
                <div className="bg-zinc-50 rounded-2xl p-5 border border-zinc-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="relative w-14 h-14 rounded-full overflow-hidden bg-white border border-zinc-200 shadow-xs shrink-0">
                      {detailData.user.avatar_url ? (
                        <Image
                          src={detailData.user.avatar_url}
                          alt="Avatar"
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-300">
                          <UserIcon className="w-7 h-7" />
                        </div>
                      )}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
                        <span>{detailData.user.full_name || "이름 미정"}</span>
                      </h3>
                      <div className="text-xs text-zinc-500 flex items-center gap-1.5 mt-0.5">
                        <Mail className="w-3.5 h-3.5 text-zinc-400" />
                        <span>{detailData.user.email}</span>
                      </div>
                      <div className="text-[11px] text-zinc-400 flex items-center gap-3 mt-1.5">
                        <span>가입: {formatDate(detailData.user.created_at)}</span>
                        <span>•</span>
                        <span>최근 접속: {formatDate(detailData.user.last_sign_in_at)}</span>
                      </div>
                    </div>
                  </div>

                  {/* 계정 정지 버튼 */}
                  <button
                    type="button"
                    onClick={() => handleToggleBlock(detailData.user)}
                    disabled={blockingUserId === detailData.user.id}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer inline-flex items-center gap-1.5 ${
                      detailData.user.is_blocked
                        ? "bg-emerald-600 text-white hover:bg-emerald-700"
                        : "bg-red-500 text-white hover:bg-red-600"
                    } disabled:opacity-50`}
                  >
                    {blockingUserId === detailData.user.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : detailData.user.is_blocked ? (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>이용 정지 해제</span>
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="w-4 h-4" />
                        <span>회원 이용 정지</span>
                      </>
                    )}
                  </button>
                </div>

                {/* 2. 탭 선택 (시간표 / 주문 목록 / 장바구니) */}
                <div className="flex items-center gap-2 border-b border-zinc-200 pb-2">
                  <button
                    onClick={() => setDetailTab("timetable")}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
                      detailTab === "timetable"
                        ? "bg-[#1d5cff] text-white shadow-xs"
                        : "text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100"
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>주간 시간표 미리보기</span>
                  </button>

                  <button
                    onClick={() => setDetailTab("orders")}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
                      detailTab === "orders"
                        ? "bg-[#1d5cff] text-white shadow-xs"
                        : "text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100"
                    }`}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>주문·결제 ({detailData.orders.length})</span>
                  </button>

                  <button
                    onClick={() => setDetailTab("cart")}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
                      detailTab === "cart"
                        ? "bg-[#1d5cff] text-white shadow-xs"
                        : "text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100"
                    }`}
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>장바구니 ({detailData.cartItems.length})</span>
                  </button>
                </div>

                {/* 3. 탭 컨텐츠 */}
                {detailTab === "timetable" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-zinc-500">
                      <span>※ 회원의 장바구니 및 결제완료 과목이 반영된 주간 시간표입니다.</span>
                    </div>

                    <div className="border border-zinc-200/80 rounded-2xl overflow-hidden shadow-xs bg-white">
                      <table className="w-full border-collapse table-fixed text-center">
                        <thead>
                          <tr className="bg-zinc-50 border-b border-zinc-200 text-[10px] font-bold text-zinc-600">
                            <th className="w-14 py-2 border-r border-zinc-100">교시</th>
                            {DAYS.map((day) => (
                              <th key={day} className="py-2 border-r border-zinc-100 last:border-r-0">
                                {day}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100 text-xs">
                          {PERIOD_TIMES.map(({ period, time }) => (
                            <tr key={period} className="h-10">
                              <td className="bg-zinc-50/60 p-1 border-r border-zinc-100 font-bold text-[10px] text-zinc-500">
                                <div>{period}교시</div>
                                <div className="text-[8px] text-zinc-400 font-normal leading-tight">
                                  {time.split(" - ")[0]}
                                </div>
                              </td>

                              {DAYS.map((day) => {
                                const key = `${day}-${period}`;
                                const slotData = timetableMap.get(key);

                                if (!slotData) {
                                  return (
                                    <td
                                      key={key}
                                      className="p-0.5 border-r border-zinc-100 last:border-r-0 bg-white"
                                    >
                                      <div className="w-full h-full min-h-[36px]" />
                                    </td>
                                  );
                                }

                                const { course, colorIndex } = slotData;
                                const palette = TIMETABLE_COLORS[colorIndex];

                                return (
                                  <td
                                    key={key}
                                    className="p-0.5 border-r border-zinc-100 last:border-r-0 align-top"
                                  >
                                    <div
                                      className={`w-full h-full min-h-[36px] rounded-lg p-1 border text-left flex flex-col justify-between ${palette.bg} ${palette.border}`}
                                    >
                                      <div className="flex items-center gap-1">
                                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${palette.dot}`} />
                                        <span
                                          className={`text-[9px] font-bold truncate leading-tight ${palette.text}`}
                                          title={course.교과목명}
                                        >
                                          {course.교과목명}
                                        </span>
                                      </div>
                                      <div className="text-[8px] text-zinc-500 truncate mt-0.5">
                                        {course.담당교수 || ""}
                                      </div>
                                    </div>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {detailTab === "orders" && (
                  <div className="space-y-3">
                    {detailData.orders.length === 0 ? (
                      <div className="py-12 text-center text-zinc-400 text-xs">
                        주문 내역이 없습니다.
                      </div>
                    ) : (
                      detailData.orders.map((o) => (
                        <div
                          key={o.id}
                          className="bg-white rounded-2xl p-4 border border-zinc-200 shadow-xs space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs text-zinc-900">
                                {o.order_no || `주문 #${o.id}`}
                              </span>
                              {o.status === "completed" && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-100 text-blue-700">
                                  결제완료
                                </span>
                              )}
                              {o.status === "pending" && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-700">
                                  결제대기
                                </span>
                              )}
                              {o.status === "cancelled" && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-600">
                                  결제취소
                                </span>
                              )}
                              {o.status === "failed" && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-red-100 text-red-600">
                                  결제실패
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-bold text-zinc-900">
                              ₩{o.total_price.toLocaleString("ko-KR")}
                            </span>
                          </div>

                          <div className="text-[11px] text-zinc-500 flex items-center justify-between">
                            <span>{o.order_name || "주문 내역"}</span>
                            <span>{formatDate(o.paid_at || o.created_at)}</span>
                          </div>

                          {/* 주문 아이템 목록 */}
                          {o.order_items && o.order_items.length > 0 && (
                            <div className="pt-2 border-t border-zinc-100 space-y-1">
                              {o.order_items.map((item) => (
                                <div
                                  key={item.id}
                                  className="flex items-center justify-between text-[11px] text-zinc-600"
                                >
                                  <span>
                                    • {item.교과목명 || item.courses?.교과목명} (
                                    {item.담당교수 || item.courses?.담당교수 || "담당교수 미정"})
                                  </span>
                                  <span className="font-medium">
                                    ₩{(item.수강가격 || item.courses?.수강가격 || 0).toLocaleString(
                                      "ko-KR"
                                    )}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}

                {detailTab === "cart" && (
                  <div className="space-y-3">
                    {detailData.cartItems.length === 0 ? (
                      <div className="py-12 text-center text-zinc-400 text-xs">
                        장바구니에 담긴 교과목이 없습니다.
                      </div>
                    ) : (
                      detailData.cartItems.map((ci) => {
                        const course = ci.courses;
                        return (
                          <div
                            key={ci.id}
                            className="bg-white rounded-2xl p-4 border border-zinc-200 shadow-xs flex items-center justify-between"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700">
                                  {course?.이수구분 || "교양"}
                                </span>
                                <h4 className="text-xs font-bold text-zinc-900">
                                  {course?.교과목명 || "교과목"}
                                </h4>
                              </div>
                              <div className="text-[11px] text-zinc-500 mt-1">
                                교수: {course?.담당교수 || "미정"} | {course?.학점 || 0}학점 |{" "}
                                {course?.["시간표(교시)"] || "시간 미정"}
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="text-xs font-bold text-zinc-900">
                                ₩{(course?.수강가격 || 0).toLocaleString("ko-KR")}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
