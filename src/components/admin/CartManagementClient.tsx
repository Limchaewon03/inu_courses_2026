"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import {
  Search,
  ShoppingCart,
  Clock,
  AlertCircle,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  User as UserIcon,
  Calendar,
  AlertTriangle,
  Loader2,
  X,
} from "lucide-react";

interface CartGroupItem {
  userId: string;
  user: {
    id: string;
    name: string;
    email: string;
    avatar_url: string;
    is_blocked: boolean;
  };
  items: Array<{
    id: number;
    course_id: number;
    created_at: string;
    courses: {
      순번: number;
      교과목명: string;
      담당교수: string;
      학점: number;
      수강가격: number;
      이수구분: string;
      이수영역: string;
      "시간표(교시)"?: string;
    };
  }>;
  courseCount: number;
  totalCredits: number;
  totalPrice: number;
  lastAddedAt: string;
  isStale: boolean;
  staleDays: number;
}

export default function CartManagementClient() {
  const [carts, setCarts] = useState<CartGroupItem[]>([]);
  const [summary, setSummary] = useState<{
    totalUsersWithCart: number;
    totalCartItems: number;
    staleUsersCount: number;
  }>({ totalUsersWithCart: 0, totalCartItems: 0, staleUsersCount: 0 });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // 필터 옵션
  const [searchKw, setSearchKw] = useState<string>("");
  const [debouncedKw, setDebouncedKw] = useState<string>("");
  const [staleOnly, setStaleOnly] = useState<boolean>(false);

  // 펼쳐진 유저 ID 목록 (상세 과목 토글)
  const [expandedUserIds, setExpandedUserIds] = useState<Set<string>>(new Set());

  // 검색어 디바운스
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedKw(searchKw);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchKw]);

  // 목록 fetch
  const fetchCarts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({
        kw: debouncedKw,
        stale: staleOnly ? "true" : "false",
      });

      const res = await fetch(`/api/admin/carts?${params.toString()}`);
      if (!res.ok) {
        throw new Error("장바구니 현황을 불러오지 못했습니다.");
      }
      const data = await res.json();
      setCarts(data.carts || []);
      setSummary(
        data.summary || {
          totalUsersWithCart: 0,
          totalCartItems: 0,
          staleUsersCount: 0,
        }
      );
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }, [debouncedKw, staleOnly]);

  useEffect(() => {
    fetchCarts();
  }, [fetchCarts]);

  const toggleExpand = (userId: string) => {
    setExpandedUserIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) {
        next.delete(userId);
      } else {
        next.add(userId);
      }
      return next;
    });
  };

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

  return (
    <div className="space-y-6">
      {/* 1. 상단 타이틀 & 요약 통계 카드 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-zinc-900 tracking-tight flex items-center gap-2.5">
            <span>장바구니 현황</span>
            <span className="text-xs font-semibold px-2.5 py-1 bg-zinc-100 text-zinc-600 rounded-full">
              총 {carts.length}명
            </span>
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            회원별 현재 장바구니 담긴 과목 및 학점/금액 합계를 조회하고, 7일 이상 미결제 상태의 장바구니를 모니터링합니다.
          </p>
        </div>

        <button
          onClick={fetchCarts}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-zinc-700 bg-white border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors shadow-xs self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>새로고침</span>
        </button>
      </div>

      {/* 요약 통계 위젯 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1d5cff] flex items-center justify-center shrink-0">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-zinc-400">장바구니 보유 회원</div>
            <div className="text-lg font-black text-zinc-900">
              {summary.totalUsersWithCart}명
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-zinc-400">총 담긴 과목 수</div>
            <div className="text-lg font-black text-zinc-900">
              {summary.totalCartItems}개
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-zinc-400">7일 이상 미결제 장바구니</div>
            <div className="text-lg font-black text-amber-600">
              {summary.staleUsersCount}명
            </div>
          </div>
        </div>
      </div>

      {/* 2. 필터 바 (검색 & 미결제 필터 탭) */}
      <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        {/* 미결제 필터 탭 */}
        <div className="flex items-center gap-1.5 bg-zinc-50 p-1 rounded-xl border border-zinc-200 text-xs w-full md:w-auto">
          <button
            onClick={() => setStaleOnly(false)}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
              !staleOnly
                ? "bg-white text-zinc-900 shadow-xs"
                : "text-zinc-500 hover:text-zinc-800"
            }`}
          >
            전체 장바구니 ({summary.totalUsersWithCart})
          </button>
          <button
            onClick={() => setStaleOnly(true)}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              staleOnly
                ? "bg-amber-500 text-white shadow-xs"
                : "text-amber-700 hover:bg-amber-50/50"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>7일 이상 미결제 ({summary.staleUsersCount})</span>
          </button>
        </div>

        {/* 검색 인풋 */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchKw}
            onChange={(e) => setSearchKw(e.target.value)}
            placeholder="회원 이름 또는 이메일 검색..."
            className="w-full pl-10 pr-8 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#1d5cff]/30 focus:border-[#1d5cff] transition-all"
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
      </div>

      {/* 3. 장바구니 현황 표 (Table) */}
      <div className="bg-white rounded-3xl border border-zinc-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-50/80 border-b border-zinc-200/80 text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
                <th className="py-3.5 px-4 pl-6">회원 정보</th>
                <th className="py-3.5 px-3 text-center">담긴 과목 수</th>
                <th className="py-3.5 px-3 text-center">총 학점</th>
                <th className="py-3.5 px-4 text-right">총 금액</th>
                <th className="py-3.5 px-4">마지막으로 담은 시각</th>
                <th className="py-3.5 px-4 text-center">미결제 상태</th>
                <th className="py-3.5 px-4 pr-6 text-center w-20">상세 과목</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-xs text-zinc-700 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-20 text-center text-zinc-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-[#1d5cff]" />
                      <span className="text-xs">장바구니 데이터를 불러오는 중...</span>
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
              ) : carts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-20 text-center text-zinc-400">
                    <ShoppingCart className="w-8 h-8 mx-auto mb-2 text-zinc-300" />
                    <p className="font-semibold text-sm">
                      {staleOnly
                        ? "7일 이상 경과한 미결제 장바구니가 없습니다."
                        : "장바구니에 교과목을 담은 회원이 없습니다."}
                    </p>
                  </td>
                </tr>
              ) : (
                carts.map((c) => {
                  const isExpanded = expandedUserIds.has(c.userId);

                  return (
                    <React.Fragment key={c.userId}>
                      <tr
                        onClick={() => toggleExpand(c.userId)}
                        className={`hover:bg-blue-50/30 transition-colors cursor-pointer group ${
                          c.isStale ? "bg-amber-50/20" : ""
                        }`}
                      >
                        {/* 회원 정보 */}
                        <td className="py-4 px-4 pl-6">
                          <div className="flex items-center gap-3">
                            <div className="relative w-9 h-9 rounded-full overflow-hidden bg-zinc-100 border border-zinc-200/80 shrink-0">
                              {c.user.avatar_url ? (
                                <Image
                                  src={c.user.avatar_url}
                                  alt="Avatar"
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
                                <span>{c.user.name}</span>
                                {c.user.is_blocked && (
                                  <span className="text-[10px] px-1.5 py-0.2 font-bold rounded-md bg-red-100 text-red-700">
                                    이용정지
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-zinc-400 truncate max-w-[200px]">
                                {c.user.email}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* 과목 수 */}
                        <td className="py-4 px-3 text-center whitespace-nowrap">
                          <span className="font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full text-[11px]">
                            {c.courseCount}개
                          </span>
                        </td>

                        {/* 총 학점 */}
                        <td className="py-4 px-3 text-center whitespace-nowrap">
                          <span className="font-semibold text-zinc-800">
                            {c.totalCredits}학점
                          </span>
                        </td>

                        {/* 총 금액 */}
                        <td className="py-4 px-4 text-right whitespace-nowrap">
                          <span className="font-bold text-zinc-900">
                            ₩{c.totalPrice.toLocaleString("ko-KR")}
                          </span>
                        </td>

                        {/* 마지막 담은 시각 */}
                        <td className="py-4 px-4 text-zinc-600 whitespace-nowrap text-[11px]">
                          {formatDate(c.lastAddedAt)}
                        </td>

                        {/* 미결제 배지 (7일 이상 경과 시 빨간색/주황색 미결제 장바구니 배지) */}
                        <td className="py-4 px-4 text-center whitespace-nowrap">
                          {c.isStale ? (
                            <span
                              className="inline-flex items-center gap-1 font-bold text-amber-700 bg-amber-100 px-2.5 py-1 rounded-full text-[10px] shadow-2xs"
                              title={`${c.staleDays}일째 미결제 상태입니다.`}
                            >
                              <Clock className="w-3 h-3 text-amber-600" />
                              <span>미결제 ({c.staleDays}일 경과)</span>
                            </span>
                          ) : (
                            <span className="font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full text-[10px]">
                              정상
                            </span>
                          )}
                        </td>

                        {/* 펼치기 / 접기 버튼 */}
                        <td className="py-4 px-4 pr-6 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleExpand(c.userId);
                            }}
                            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                        </td>
                      </tr>

                      {/* 드롭다운 형태의 회원 장바구니 상세 과목 목록 */}
                      {isExpanded && (
                        <tr className="bg-zinc-50/70">
                          <td colSpan={7} className="p-4 pl-12 pr-6">
                            <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs space-y-2">
                              <div className="text-xs font-bold text-zinc-800 mb-2 flex items-center justify-between">
                                <span>장바구니 교과목 세부 목록 ({c.items.length}개)</span>
                                <span className="text-[11px] font-normal text-zinc-400">
                                  합계: {c.totalCredits}학점 / ₩{c.totalPrice.toLocaleString("ko-KR")}
                                </span>
                              </div>

                              <div className="divide-y divide-zinc-100">
                                {c.items.map((item) => {
                                  const course = item.courses;
                                  return (
                                    <div
                                      key={item.id}
                                      className="py-2.5 flex items-center justify-between text-xs"
                                    >
                                      <div className="flex items-center gap-3">
                                        <span className="text-[10px] font-bold text-zinc-600 bg-zinc-100 px-2 py-0.5 rounded-md">
                                          {course?.이수구분 || "교양"}
                                        </span>
                                        <div>
                                          <div className="font-bold text-zinc-900">
                                            {course?.교과목명 || "교과목"}
                                          </div>
                                          <div className="text-[11px] text-zinc-500 mt-0.5">
                                            교수: {course?.담당교수 || "미정"} | {course?.학점}학점 |{" "}
                                            {course?.["시간표(교시)"] || "시간 미정"}
                                          </div>
                                        </div>
                                      </div>

                                      <div className="text-right">
                                        <div className="font-bold text-zinc-900">
                                          ₩{(course?.수강가격 || 0).toLocaleString("ko-KR")}
                                        </div>
                                        <div className="text-[10px] text-zinc-400 mt-0.5">
                                          담은 시각: {formatDate(item.created_at)}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
