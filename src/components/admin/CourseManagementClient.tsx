"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Search,
  Filter,
  RefreshCw,
  Save,
  Check,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Loader2,
  X,
  BookOpen,
} from "lucide-react";
import { COURSE_MENU_DATA } from "@/constants/courseMenu";
import { Course } from "@/types/course";

interface AdminCourseItem extends Course {
  cart_count: number;
  enrolled_count: number;
  enrollment_rate: number;
  is_over_capacity: boolean;
}

export default function CourseManagementClient() {
  // 교과목 목록 상태
  const [courses, setCourses] = useState<AdminCourseItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // 검색 및 필터 옵션
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedSubArea, setSelectedSubArea] = useState<string>("");
  const [searchKw, setSearchKw] = useState<string>("");
  const [debouncedKw, setDebouncedKw] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);

  // 테이블 내 인라인 편집 상태 (순번 -> { price, capacity, isModified })
  const [editValues, setEditValues] = useState<
    Record<number, { price: number; capacity: number; isModified?: boolean }>
  >({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [savedSuccessId, setSavedSuccessId] = useState<number | null>(null);

  // 검색어 디바운스
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedKw(searchKw);
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchKw]);

  // 선택된 이수구분에 따른 하위 이수영역 옵션 목록
  const currentSubAreas =
    COURSE_MENU_DATA.find((g) => g.name === selectedCategory)?.subAreas || [];

  // 목록 fetch
  const fetchCourses = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "20",
        category: selectedCategory,
        subArea: selectedSubArea,
        kw: debouncedKw,
      });

      const res = await fetch(`/api/admin/courses?${params.toString()}`);
      if (!res.ok) {
        throw new Error("교과목 목록을 불러오지 못했습니다.");
      }
      const data = await res.json();
      setCourses(data.courses || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalCount(data.pagination?.totalCount || 0);

      // 인라인 편집 초기값 세팅
      const initialEdits: Record<number, { price: number; capacity: number }> = {};
      (data.courses || []).forEach((c: AdminCourseItem) => {
        initialEdits[c.순번] = {
          price: c.수강가격 != null ? Number(c.수강가격) : 100000,
          capacity: Number(c.정원) || 0,
        };
      });
      setEditValues(initialEdits);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "교과목 목록 조회 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }, [page, selectedCategory, selectedSubArea, debouncedKw]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  // 값 변경 핸들러
  const handlePriceChange = (id: number, value: string) => {
    const num = Math.max(0, parseInt(value || "0", 10));
    setEditValues((prev) => ({
      ...prev,
      [id]: {
        price: num,
        capacity: prev[id]?.capacity ?? 0,
        isModified: true,
      },
    }));
  };

  const handleCapacityChange = (id: number, value: string) => {
    const num = Math.max(0, parseInt(value || "0", 10));
    setEditValues((prev) => ({
      ...prev,
      [id]: {
        price: prev[id]?.price ?? 100000,
        capacity: num,
        isModified: true,
      },
    }));
  };

  // 행 단위 저장 핸들러
  const handleSaveCourse = async (course: AdminCourseItem) => {
    const edit = editValues[course.순번];
    if (!edit) return;

    setSavingId(course.순번);
    try {
      const res = await fetch("/api/admin/courses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: course.순번,
          price: edit.price,
          capacity: edit.capacity,
        }),
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || "수정에 실패했습니다.");
      }

      // 목록 상태 업데이트 (신청률 및 정원초과 여부 재계산)
      setCourses((prev) =>
        prev.map((c) => {
          if (c.순번 === course.순번) {
            const newCap = edit.capacity;
            const rate = newCap > 0 ? (c.enrolled_count / newCap) * 100 : 0;
            return {
              ...c,
              수강가격: edit.price,
              정원: newCap,
              enrollment_rate: Math.round(rate * 10) / 10,
              is_over_capacity: newCap > 0 && c.enrolled_count > newCap,
            };
          }
          return c;
        })
      );

      // 수정 완료 표시
      setEditValues((prev) => ({
        ...prev,
        [course.순번]: {
          ...edit,
          isModified: false,
        },
      }));

      setSavedSuccessId(course.순번);
      setTimeout(() => setSavedSuccessId(null), 2000);
    } catch (err: any) {
      alert(err.message || "오류가 발생했습니다.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. 상단 타이틀 & 설명 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-zinc-900 tracking-tight flex items-center gap-2.5">
            <span>교과목 관리</span>
            <span className="text-xs font-semibold px-2.5 py-1 bg-zinc-100 text-zinc-600 rounded-full">
              총 {totalCount}개 과목
            </span>
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            개설 교과목의 정원 및 수강가격을 표에서 즉시 수정하고, 장바구니 담긴 수와 신청률을 실시간으로 확인합니다.
          </p>
        </div>

        <button
          onClick={fetchCourses}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-zinc-700 bg-white border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors shadow-xs self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>새로고침</span>
        </button>
      </div>

      {/* 2. 필터 및 검색 바 */}
      <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        {/* 이수구분 & 이수영역 셀렉트 */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* 이수구분 */}
          <div className="flex items-center gap-1.5 bg-zinc-50 px-3 py-1.5 rounded-xl border border-zinc-200 text-xs">
            <Filter className="w-3.5 h-3.5 text-zinc-400" />
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setSelectedSubArea(""); // 하위 영역 초기화
                setPage(1);
              }}
              className="bg-transparent font-medium text-zinc-700 focus:outline-hidden cursor-pointer"
            >
              <option value="">이수구분 전체</option>
              {COURSE_MENU_DATA.map((group) => (
                <option key={group.id} value={group.name}>
                  {group.name}
                </option>
              ))}
            </select>
          </div>

          {/* 이수영역 (이수구분이 선택되었을 때만 활성화) */}
          {selectedCategory && currentSubAreas.length > 0 && (
            <div className="flex items-center gap-1.5 bg-zinc-50 px-3 py-1.5 rounded-xl border border-zinc-200 text-xs animate-fade-in">
              <select
                value={selectedSubArea}
                onChange={(e) => {
                  setSelectedSubArea(e.target.value);
                  setPage(1);
                }}
                className="bg-transparent font-medium text-zinc-700 focus:outline-hidden cursor-pointer"
              >
                <option value="">이수영역 전체</option>
                {currentSubAreas.map((sub) => (
                  <option key={sub.id} value={sub.name}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {(selectedCategory || selectedSubArea) && (
            <button
              onClick={() => {
                setSelectedCategory("");
                setSelectedSubArea("");
                setPage(1);
              }}
              className="text-xs text-zinc-400 hover:text-zinc-600 flex items-center gap-0.5 px-2 py-1 cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>필터 초기화</span>
            </button>
          )}
        </div>

        {/* 교과목명 / 교수명 검색 */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchKw}
            onChange={(e) => setSearchKw(e.target.value)}
            placeholder="교과목명 또는 담당교수 검색..."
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

      {/* 3. 교과목 관리 표 (Table) */}
      <div className="bg-white rounded-3xl border border-zinc-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-50/80 border-b border-zinc-200/80 text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
                <th className="py-3.5 px-4 pl-6">구분 / 영역</th>
                <th className="py-3.5 px-4">교과목명 / 학수번호</th>
                <th className="py-3.5 px-4">담당교수</th>
                <th className="py-3.5 px-4">시간표</th>
                <th className="py-3.5 px-3 text-center">학점</th>
                <th className="py-3.5 px-4 text-center w-28">정원 (명)</th>
                <th className="py-3.5 px-4 text-center w-36">수강가격 (원)</th>
                <th className="py-3.5 px-3 text-center">장바구니</th>
                <th className="py-3.5 px-3 text-center">신청수</th>
                <th className="py-3.5 px-3 text-center">신청률</th>
                <th className="py-3.5 px-4 pr-6 text-center w-20">저장</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-xs text-zinc-700 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={11} className="py-20 text-center text-zinc-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-[#1d5cff]" />
                      <span className="text-xs">교과목 데이터를 불러오는 중...</span>
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={11} className="py-16 text-center text-red-500">
                    <span>{error}</span>
                  </td>
                </tr>
              ) : courses.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-20 text-center text-zinc-400">
                    <BookOpen className="w-8 h-8 mx-auto mb-2 text-zinc-300" />
                    <p className="font-semibold text-sm">해당 조건의 교과목이 없습니다.</p>
                  </td>
                </tr>
              ) : (
                courses.map((c) => {
                  const edit = editValues[c.순번] || {
                    price: c.수강가격 ?? 100000,
                    capacity: c.정원 ?? 0,
                  };
                  const isModified = !!edit.isModified;
                  const isSaving = savingId === c.순번;
                  const isSaved = savedSuccessId === c.순번;

                  return (
                    <tr
                      key={c.순번}
                      className="hover:bg-blue-50/30 transition-colors group"
                    >
                      {/* 이수구분 & 이수영역 */}
                      <td className="py-3.5 px-4 pl-6 whitespace-nowrap">
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] font-bold text-zinc-700 bg-zinc-100 px-2 py-0.5 rounded-md inline-block w-fit">
                            {c.이수구분}
                          </span>
                          {c.이수영역 && (
                            <span className="text-[10px] font-semibold text-[#1d5cff] bg-[#eef4ff] px-2 py-0.5 rounded-md inline-block w-fit">
                              {c.이수영역}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 교과목명 & 학수번호 */}
                      <td className="py-3.5 px-4 max-w-[200px]">
                        <div className="font-bold text-zinc-900 truncate">
                          {c.교과목명}
                        </div>
                        <div className="text-[10px] text-zinc-400 mt-0.5">
                          {c.학수번호}
                        </div>
                      </td>

                      {/* 담당교수 */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-zinc-700">
                        {c.담당교수 || "교수 미정"}
                      </td>

                      {/* 시간표 */}
                      <td className="py-3.5 px-4 max-w-[160px] text-[11px] text-zinc-500 truncate" title={c["시간표(교시)"] || c["시간표(시간)"] || "-"}>
                        {c["시간표(교시)"] || c["시간표(시간)"] || "-"}
                      </td>

                      {/* 학점 */}
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <span className="font-semibold text-zinc-700">
                          {c.학점}
                        </span>
                      </td>

                      {/* 정원 (인라인 수정 가능) */}
                      <td className="py-3.5 px-4 text-center">
                        <input
                          type="number"
                          min="0"
                          value={edit.capacity}
                          onChange={(e) => handleCapacityChange(c.순번, e.target.value)}
                          className="w-20 px-2.5 py-1 text-center font-bold text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#1d5cff]/30 focus:border-[#1d5cff] transition-all"
                        />
                      </td>

                      {/* 수강가격 (인라인 수정 가능) */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="relative flex items-center">
                          <span className="absolute left-2.5 text-zinc-400 text-xs">₩</span>
                          <input
                            type="number"
                            step="1000"
                            min="0"
                            value={edit.price}
                            onChange={(e) => handlePriceChange(c.순번, e.target.value)}
                            className="w-28 pl-6 pr-2 py-1 text-right font-bold text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#1d5cff]/30 focus:border-[#1d5cff] transition-all"
                          />
                        </div>
                      </td>

                      {/* 장바구니 담긴 수 */}
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <span className="font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full text-[11px]">
                          {c.cart_count}
                        </span>
                      </td>

                      {/* 신청 수 (정원 초과 시 빨간 배지) */}
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        {c.is_over_capacity ? (
                          <span
                            className="inline-flex items-center gap-1 font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded-full text-[11px]"
                            title="정원을 초과했습니다!"
                          >
                            <AlertTriangle className="w-3 h-3 text-red-600" />
                            <span>{c.enrolled_count}</span>
                          </span>
                        ) : (
                          <span className="font-semibold text-zinc-800 bg-zinc-100 px-2 py-0.5 rounded-full text-[11px]">
                            {c.enrolled_count}
                          </span>
                        )}
                      </td>

                      {/* 신청률 */}
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <span
                          className={`font-bold text-[11px] ${
                            c.is_over_capacity
                              ? "text-red-600"
                              : c.enrollment_rate >= 80
                              ? "text-amber-600"
                              : "text-zinc-600"
                          }`}
                        >
                          {c.enrollment_rate}%
                        </span>
                      </td>

                      {/* 저장 버튼 */}
                      <td className="py-3.5 px-4 pr-6 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleSaveCourse(c)}
                          disabled={!isModified || isSaving}
                          className={`p-1.5 rounded-xl transition-all inline-flex items-center justify-center cursor-pointer ${
                            isSaved
                              ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                              : isModified
                              ? "bg-[#1d5cff] text-white hover:bg-blue-600 shadow-xs"
                              : "bg-zinc-100 text-zinc-300 cursor-not-allowed"
                          }`}
                          title={isModified ? "수정사항 저장" : "수정사항 없음"}
                        >
                          {isSaving ? (
                            <Loader2 className="w-4 h-4 animate-spin text-white" />
                          ) : isSaved ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <Save className="w-4 h-4" />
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

        {/* 4. 페이지네이션 (20개 단위) */}
        {!loading && totalPages > 1 && (
          <div className="py-4 px-6 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-500">
            <div>
              <span>페이지 {page} / {totalPages} (총 {totalCount}개)</span>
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

              {/* 최대 7개 번호 노출 */}
              {Array.from({ length: Math.min(7, totalPages) }).map((_, i) => {
                let pageNum = page - 3 + i;
                if (pageNum < 1) pageNum = i + 1;
                if (pageNum > totalPages) return null;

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
    </div>
  );
}
