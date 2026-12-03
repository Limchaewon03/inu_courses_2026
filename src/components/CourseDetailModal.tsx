"use client";

import React, { useEffect } from "react";
import { Course } from "@/types/course";
import { X, Check, ShoppingCart } from "lucide-react";
import { useCart } from "@/context/CartContext";

interface CourseDetailModalProps {
  course: Course | null;
  isOpen: boolean;
  onClose: () => void;
  onCartAction?: (course: Course) => void;
}

export default function CourseDetailModal({
  course,
  isOpen,
  onClose,
  onCartAction,
}: CourseDetailModalProps) {
  const { isInCart, addToCart, removeFromCart } = useCart();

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

  if (!isOpen || !course) return null;

  const inCart = isInCart(course.순번);

  const handleCartClick = async () => {
    if (onCartAction) {
      onCartAction(course);
    } else {
      if (inCart) {
        await removeFromCart(course.순번);
      } else {
        await addToCart(course);
      }
    }
  };

  const fields = [
    { label: "이수구분", value: course["이수구분"] },
    { label: "이수영역", value: course["이수영역"] || "-" },
    { label: "학수번호", value: course["학수번호"] },
    { label: "교과목명", value: course["교과목명"] },
    { label: "교과목명(영문)", value: course["교과목명(영문)"] || "-" },
    { label: "담당교수", value: course["담당교수"] || "-" },
    { label: "강의실", value: course["강의실"] || "-" },
    { label: "시간표(교시)", value: course["시간표(교시)"] || "-" },
    { label: "시간표(시간)", value: course["시간표(시간)"] || "-" },
    { label: "교시유형", value: course["교시유형"] || "-" },
    {
      label: "수강가격",
      value: course["수강가격"] != null ? `${Number(course["수강가격"]).toLocaleString()}원` : "-",
      highlight: true,
    },
    {
      label: "단가",
      value: course["단가"] != null ? `${Number(course["단가"]).toLocaleString()}원` : "-",
    },
    { label: "학점", value: `${course["학점"]}학점` },
    { label: "시수", value: course["시수"] != null ? `${course["시수"]}시간` : "-" },
    { label: "이론", value: course["이론"] != null ? `${course["이론"]}시간` : "-" },
    { label: "실습", value: course["실습"] != null ? `${course["실습"]}시간` : "-" },
    { label: "정원", value: `${course["정원"]}명` },
    { label: "수업구분", value: course["수업구분"] || "-" },
    { label: "수업유형", value: course["수업유형"] || "-" },
    { label: "성적평가", value: course["성적평가"] || "-" },
    {
      label: "원어강의",
      value: course["원어강의"] === "Y" ? "원어강의 (Y)" : "한국어 (N)",
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      {/* 배경 클릭 시 닫기 */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* 모달 창 */}
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden flex flex-col max-h-[90vh] z-10">
        {/* 모달 헤더 */}
        <div className="px-6 py-5 border-b border-zinc-100 flex items-start justify-between bg-zinc-50/70">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-zinc-900 text-white">
                {course.이수구분}
              </span>
              {course.이수영역 && (
                <span className="text-xs font-medium text-zinc-500">
                  {course.이수영역}
                </span>
              )}
              <span className="text-xs text-zinc-400 font-mono">
                #{course.학수번호}
              </span>
            </div>
            <h2 className="text-xl font-bold text-zinc-900">
              {course.교과목명}
            </h2>
            {course["교과목명(영문)"] && (
              <p className="text-xs text-zinc-400 mt-0.5">
                {course["교과목명(영문)"]}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-200/60 rounded-full transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 모달 본문 */}
        <div className="p-6 overflow-y-auto space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-zinc-50 p-3 rounded-2xl border border-zinc-100">
              <span className="text-[11px] text-zinc-400 font-medium">담당교수</span>
              <p className="text-sm font-bold text-zinc-800 mt-0.5">{course.담당교수 || "-"}</p>
            </div>
            <div className="bg-zinc-50 p-3 rounded-2xl border border-zinc-100">
              <span className="text-[11px] text-zinc-400 font-medium">학점/시수</span>
              <p className="text-sm font-bold text-zinc-800 mt-0.5">{course.학점}학점 / {course.시수 || course.학점}시수</p>
            </div>
            <div className="bg-zinc-50 p-3 rounded-2xl border border-zinc-100">
              <span className="text-[11px] text-zinc-400 font-medium">수강정원</span>
              <p className="text-sm font-bold text-zinc-800 mt-0.5">{course.정원}명</p>
            </div>
            <div className="bg-amber-50/60 p-3 rounded-2xl border border-amber-100">
              <span className="text-[11px] text-amber-700 font-medium">수강가격</span>
              <p className="text-sm font-bold text-amber-900 mt-0.5">
                {course.수강가격 != null ? `${Number(course.수강가격).toLocaleString()}원` : "-"}
              </p>
            </div>
          </div>

          <div className="border border-zinc-100 rounded-2xl overflow-hidden divide-y divide-zinc-100 text-xs">
            <div className="bg-zinc-100/70 px-4 py-2 font-semibold text-zinc-700">
              교과목 상세 정보 (courses 테이블 스키마)
            </div>
            <div className="divide-y divide-zinc-100">
              {fields.map((field) => (
                <div
                  key={field.label}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between px-4 py-2.5 hover:bg-zinc-50/80 transition-colors ${
                    field.highlight ? "bg-amber-50/30" : ""
                  }`}
                >
                  <span className="font-medium text-zinc-500 w-36 shrink-0">
                    {field.label}
                  </span>
                  <span
                    className={`font-semibold break-all sm:text-right mt-0.5 sm:mt-0 ${
                      field.highlight ? "text-amber-800 font-bold" : "text-zinc-800"
                    }`}
                  >
                    {field.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 모달 푸터 */}
        <div className="px-6 py-4 bg-zinc-50 border-t border-zinc-100 flex items-center justify-between">
          <div className="text-xs text-zinc-500">
            인천대학교 학사 데이터 기준
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 hover:bg-zinc-200 transition-colors cursor-pointer"
            >
              닫기
            </button>
            <button
              type="button"
              onClick={handleCartClick}
              className={`flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                inCart
                  ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200"
                  : "bg-[#1d5cff] hover:bg-[#154cdb] text-white shadow-sm"
              }`}
            >
              {inCart ? (
                <>
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>담김 ✓ (장바구니에서 빼기)</span>
                </>
              ) : (
                <>
                  <ShoppingCart className="w-4 h-4" />
                  <span>장바구니 담기 +</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
