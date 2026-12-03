"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import CourseSidebar from "@/components/CourseSidebar";
import CourseSearchBar, { SearchFilters } from "@/components/CourseSearchBar";
import CourseCard from "@/components/CourseCard";
import CourseDetailModal from "@/components/CourseDetailModal";
import LoginModal from "@/components/LoginModal";
import CartDrawer from "@/components/CartDrawer";
import UserProfilePopover from "@/components/UserProfilePopover";
import Pagination from "@/components/Pagination";
import { Course } from "@/types/course";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import {
  FileText,
  ShoppingCart,
  ChevronDown,
  ArrowLeft,
  Search,
  LogIn,
  ReceiptText,
} from "lucide-react";

interface CourseCatalogProps {
  allCourses: Course[];
  basicCourses: Course[];
  coreCourses: Course[];
  advancedCourses: Course[];
}

const ITEMS_PER_PAGE = 24; // 4개씩 6줄 = 24개

export default function CourseCatalog({
  allCourses,
  basicCourses,
  coreCourses,
  advancedCourses,
}: CourseCatalogProps) {
  const { user } = useAuth();
  const { itemCount, addToCart, removeFromCart, isInCart } = useCart();
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState<boolean>(false);

  // 사이드바 및 '+' 버튼 필터 상태
  const [sidebarGubun, setSidebarGubun] = useState<string | null>(null);
  const [sidebarArea, setSidebarArea] = useState<string | null>(null);

  // 상단 검색바 필터 상태
  const [searchFilters, setSearchFilters] = useState<SearchFilters>({
    target: "교과목명",
    keyword: "",
    gubun: "전체",
    area: "전체",
  });

  const [currentPage, setCurrentPage] = useState<number>(1);

  const handleOpenDetail = (course: Course) => {
    setSelectedCourse(course);
    setIsModalOpen(true);
  };

  const handleCloseDetail = () => {
    setIsModalOpen(false);
    setSelectedCourse(null);
  };

  const handleCartAction = async (course: Course) => {
    // 1. 로그인하지 않은 상태인 경우 로그인 팝업 모달 열기
    if (!user) {
      setIsLoginModalOpen(true);
      return;
    }

    // 2. 이미 담긴 과목이면 장바구니에서 빼기
    if (isInCart(course.순번)) {
      await removeFromCart(course.순번);
      return;
    }

    // 3. 아직 안 담긴 과목이면 시간표 중복 검사 후 장바구니에 담기
    const res = await addToCart(course);
    if (!res.success && res.reason === "need_login") {
      setIsLoginModalOpen(true);
    }
  };

  // 1. 사이드바 '+' 클릭 시: 해당 이수구분 전체 목록 보기
  const handleSelectGubunAll = (gubun: string) => {
    setSidebarGubun(gubun);
    setSidebarArea(null);
    // 상단 검색 필터 동기화
    setSearchFilters((prev) => ({ ...prev, gubun, area: "전체" }));
    setCurrentPage(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // 2. 사이드바 이수영역 클릭 시
  const handleSelectMenu = (gubun: string, area: string) => {
    setSidebarGubun(gubun);
    setSidebarArea(area);
    setSearchFilters((prev) => ({ ...prev, gubun, area }));
    setCurrentPage(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // 3. 검색창 변경 시 핸들러
  const handleSearchChange = (filters: SearchFilters) => {
    setSearchFilters(filters);
    setCurrentPage(1);
  };

  // 4. 필터 초기화 (메인 추천 뷰 복귀)
  const handleResetFilter = () => {
    setSidebarGubun(null);
    setSidebarArea(null);
    setSearchFilters({
      target: "교과목명",
      keyword: "",
      gubun: "전체",
      area: "전체",
    });
    setCurrentPage(1);
  };

  // 검색어가 있거나, 이수구분/영역 필터가 걸려있는지 여부
  const isFiltering = Boolean(
    searchFilters.keyword.trim() ||
      (searchFilters.gubun && searchFilters.gubun !== "전체") ||
      (searchFilters.area && searchFilters.area !== "전체") ||
      sidebarGubun
  );

  // 전체 필터링 결과 계산
  const filteredCourses = useMemo(() => {
    if (!isFiltering) return [];

    const kw = searchFilters.keyword.trim().toLowerCase();
    const effectiveGubun =
      searchFilters.gubun !== "전체" ? searchFilters.gubun : sidebarGubun;
    const effectiveArea =
      searchFilters.area !== "전체" ? searchFilters.area : sidebarArea;

    return allCourses.filter((course) => {
      // 1. 이수구분 매칭
      if (effectiveGubun && effectiveGubun !== "전체") {
        const matchGubun =
          effectiveGubun === "기초교양" || effectiveGubun === "학문의 기초"
            ? course.이수구분 === "기초교양" || course.이수영역 === "학문의기초"
            : course.이수구분 === effectiveGubun;
        if (!matchGubun) return false;
      }

      // 2. 이수영역 매칭
      if (effectiveArea && effectiveArea !== "전체") {
        if (course.이수영역 !== effectiveArea) return false;
      }

      // 3. 검색어 매칭 (교과목명 / 교수명 / 학수번호)
      if (kw) {
        if (searchFilters.target === "담당교수") {
          const prof = (course.담당교수 || "").toLowerCase();
          return prof.includes(kw);
        } else if (searchFilters.target === "학수번호") {
          const code = (course.학수번호 || "").toLowerCase();
          return code.includes(kw);
        } else {
          // 기본 교과목명 (한글 및 영문명 모두 검색 지원)
          const nameKo = (course.교과목명 || "").toLowerCase();
          const nameEn = (course["교과목명(영문)"] || "").toLowerCase();
          return nameKo.includes(kw) || nameEn.includes(kw);
        }
      }

      return true;
    });
  }, [allCourses, isFiltering, searchFilters, sidebarGubun, sidebarArea]);

  const totalPages = Math.ceil(filteredCourses.length / ITEMS_PER_PAGE);
  const paginatedCourses = filteredCourses.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // 헤더 설명 텍스트
  const getFilterTitle = () => {
    const parts = [];
    if (searchFilters.gubun !== "전체") parts.push(searchFilters.gubun);
    else if (sidebarGubun) parts.push(sidebarGubun);

    if (searchFilters.area !== "전체") parts.push(searchFilters.area);
    else if (sidebarArea) parts.push(sidebarArea);

    if (searchFilters.keyword.trim()) {
      parts.push(`'${searchFilters.keyword.trim()}' (${searchFilters.target})`);
    }

    return parts.length > 0 ? parts.join(" > ") : "검색 결과";
  };

  return (
    <div className="min-h-screen bg-[#fbfbfb] text-zinc-900 flex font-sans">
      {/* 1. 좌측 사이드바 */}
      <CourseSidebar
        selectedGubun={
          (searchFilters.gubun !== "전체" ? searchFilters.gubun : sidebarGubun) ||
          "기초교양"
        }
        selectedArea={
          (searchFilters.area !== "전체" ? searchFilters.area : sidebarArea) || ""
        }
        onSelectMenu={handleSelectMenu}
        onSelectGubunAll={handleSelectGubunAll}
      />

      {/* 2. 우측 메인 영역 */}
      <main className="flex-1 p-6 md:p-8 max-w-[1440px] overflow-x-hidden">
        {/* 상단 헤더 */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-black text-zinc-900 tracking-tight">
              INU 기초교육원 교양 교과목
            </h1>
            <p className="text-xs text-zinc-500 mt-1 font-medium">
              인천대학교 교양 과목을 한눈에 확인하세요.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {/* 주문내역 링크 */}
            <Link
              href="/orders"
              onClick={(e) => {
                if (!user) {
                  e.preventDefault();
                  setIsLoginModalOpen(true);
                }
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white border border-zinc-200/80 hover:bg-zinc-50 text-xs font-bold text-zinc-700 hover:text-[#1d5cff] shadow-2xs transition-colors cursor-pointer"
            >
              <ReceiptText className="w-3.5 h-3.5 text-zinc-600" />
              <span>주문내역</span>
            </Link>

            {/* 장바구니 링크 (누르면 로그인 확인 후 오른쪽 드로어 오픈) */}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                if (!user) {
                  setIsLoginModalOpen(true);
                } else {
                  setIsCartDrawerOpen(true);
                }
              }}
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

            {/* 로그인 상태에 따라 '로그인' 버튼 또는 '사용자 프로필 팝오버' 표시 */}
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
              className="p-2.5 rounded-2xl bg-white border border-zinc-200/80 text-zinc-600 hover:bg-zinc-50 transition-colors shadow-2xs cursor-pointer"
              title="수강 내역 / 서류"
            >
              <FileText className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* 상단 검색바 (교과목명 / 교수명 / 학수번호 검색 및 실시간 필터링) */}
        <CourseSearchBar
          filters={searchFilters}
          onSearchChange={handleSearchChange}
          onReset={handleResetFilter}
        />

        {/* 
          조건부 렌더링:
          검색 중이거나 필터링 중일 때는 24개 단위 페이지네이션 결과 화면 표시
          그렇지 않으면 기본 3단 추천 메인 뷰 표시
        */}
        {isFiltering ? (
          <section className="mb-12">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-zinc-200">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleResetFilter}
                  className="p-2 rounded-xl bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-600 hover:text-zinc-900 transition-colors cursor-pointer shadow-2xs"
                  title="추천 화면으로 돌아가기"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-5 bg-[#1d5cff] rounded-full inline-block"></span>
                    <h2 className="text-xl font-black text-zinc-900">
                      {getFilterTitle()}
                    </h2>
                  </div>
                  <p className="text-xs text-zinc-500 mt-1">
                    총 {filteredCourses.length}개 과목 검색됨 (한 페이지에 24개씩 표시)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-3 py-1 rounded-xl bg-zinc-900 text-white">
                  {currentPage} / {totalPages || 1} 페이지
                </span>
                <button
                  type="button"
                  onClick={handleResetFilter}
                  className="text-xs font-medium text-zinc-600 hover:text-zinc-900 bg-white px-3 py-1 rounded-xl border border-zinc-200 transition-colors cursor-pointer shadow-2xs"
                >
                  전체 추천 화면
                </button>
              </div>
            </div>

            {paginatedCourses.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {paginatedCourses.map((course) => (
                  <CourseCard
                    key={course.학수번호 || course.순번}
                    course={course}
                    onDetail={handleOpenDetail}
                    onAddToCart={handleCartAction}
                  />
                ))}
              </div>
            ) : (
              <div className="p-16 text-center bg-white rounded-3xl border border-zinc-200 text-zinc-400">
                <Search className="w-8 h-8 text-zinc-300 mx-auto mb-3" />
                <p className="text-sm font-semibold text-zinc-600">
                  일치하는 교과목이 없습니다.
                </p>
                <p className="text-xs text-zinc-400 mt-1">
                  검색어 철자나 선택한 이수구분/이수영역 조건을 다시 확인해 보세요.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilter}
                  className="mt-4 px-4 py-2 text-xs font-bold text-[#1d5cff] bg-blue-50 rounded-xl hover:bg-blue-100 transition-colors cursor-pointer"
                >
                  필터 초기화
                </button>
              </div>
            )}

            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={(page) => {
                setCurrentPage(page);
                window.scrollTo({ top: 120, behavior: "smooth" });
              }}
            />
          </section>
        ) : (
          /* 기본 3단 추천 섹션 뷰 (각 4개씩 2줄 = 8개) */
          <>
            {/* 1. 학문의 기초 */}
            <section className="mb-12">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-5 bg-[#1d5cff] rounded-full inline-block"></span>
                  <h2 className="text-lg font-black text-zinc-900 tracking-tight">
                    학문의 기초
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectGubunAll("기초교양")}
                  className="text-xs font-semibold text-zinc-400 hover:text-zinc-800 transition-colors cursor-pointer"
                >
                  전체보기 +
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {basicCourses.map((course) => (
                  <CourseCard
                    key={course.학수번호 || course.순번}
                    course={course}
                    onDetail={handleOpenDetail}
                    onAddToCart={handleCartAction}
                  />
                ))}
              </div>
            </section>

            {/* 2. 핵심교양 */}
            <section className="mb-12">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-5 bg-[#1d5cff] rounded-full inline-block"></span>
                  <h2 className="text-lg font-black text-zinc-900 tracking-tight">
                    핵심교양
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectGubunAll("핵심교양")}
                  className="text-xs font-semibold text-zinc-400 hover:text-zinc-800 transition-colors cursor-pointer"
                >
                  전체보기 +
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {coreCourses.map((course) => (
                  <CourseCard
                    key={course.학수번호 || course.순번}
                    course={course}
                    onDetail={handleOpenDetail}
                    onAddToCart={handleCartAction}
                  />
                ))}
              </div>
            </section>

            {/* 3. 심화교양 */}
            <section className="mb-12">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-5 bg-[#1d5cff] rounded-full inline-block"></span>
                  <h2 className="text-lg font-black text-zinc-900 tracking-tight">
                    심화교양
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectGubunAll("심화교양")}
                  className="text-xs font-semibold text-zinc-400 hover:text-zinc-800 transition-colors cursor-pointer"
                >
                  전체보기 +
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {advancedCourses.map((course) => (
                  <CourseCard
                    key={course.학수번호 || course.순번}
                    course={course}
                    onDetail={handleOpenDetail}
                    onAddToCart={handleCartAction}
                  />
                ))}
              </div>
            </section>
          </>
        )}
      </main>

      <CourseDetailModal
        course={selectedCourse}
        isOpen={isModalOpen}
        onClose={handleCloseDetail}
        onCartAction={handleCartAction}
      />

      {/* 페이지 이동 없는 로그인 모달 */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
      />

      {/* 오른쪽 장바구니 드로어 패널 */}
      <CartDrawer
        isOpen={isCartDrawerOpen}
        onClose={() => setIsCartDrawerOpen(false)}
        onDetailCourse={handleOpenDetail}
      />
    </div>
  );
}
