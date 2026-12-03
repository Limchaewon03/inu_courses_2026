"use client";

import React from "react";
import { Course } from "@/types/course";
import { Info, User, Clock, Award, Users, DollarSign, Check, ShoppingCart } from "lucide-react";
import { useCart } from "@/context/CartContext";

interface CourseCardProps {
  course: Course;
  onDetail?: (course: Course) => void;
  onAddToCart?: (course: Course) => void;
}

export default function CourseCard({ course, onDetail, onAddToCart }: CourseCardProps) {
  const { isInCart, addToCart, removeFromCart } = useCart();
  const inCart = isInCart(course.순번);

  // 시간표 정보 포맷팅
  const rawSchedule = course["시간표(교시)"] || course["시간표(시간)"] || "시간 미정";

  // 수강가격 포맷팅
  const priceValue = course.수강가격 != null ? Number(course.수강가격) : 100000;
  const formattedPrice = `₩${priceValue.toLocaleString()}`;

  // 이수영역 또는 이수구분 뱃지 텍스트
  const badgeText = course.이수영역 || course.이수구분;

  const handleCartClick = async () => {
    if (inCart) {
      await removeFromCart(course.순번);
    } else {
      if (onAddToCart) {
        onAddToCart(course);
      } else {
        await addToCart(course);
      }
    }
  };

  return (
    <div className="bg-white rounded-[24px] border border-zinc-200/80 p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)] transition-all duration-200 flex flex-col justify-between select-none">
      <div>
        {/* 상단 뱃지 & (i) 인포 아이콘 */}
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-bold text-[#1d5cff] bg-[#eef4ff] px-2.5 py-0.5 rounded-full">
            {badgeText}
          </span>
          <button
            type="button"
            onClick={() => onDetail && onDetail(course)}
            className="text-zinc-400 hover:text-zinc-600 p-1 rounded-full hover:bg-zinc-100 transition-colors cursor-pointer"
            title="자세히 보기"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>

        {/* 교과목명 (영문 또는 한글 큰 굵은 폰트) */}
        <h3
          className="text-base font-extrabold text-zinc-900 tracking-tight leading-snug line-clamp-1 mb-5"
          title={course.교과목명}
        >
          {course["교과목명(영문)"] || course.교과목명}
        </h3>

        {/* 정보 그리드 (PROFESSOR & CREDITS) */}
        <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
          <div>
            <div className="flex items-center gap-1 text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-0.5">
              <User className="w-3 h-3" />
              <span>PROFESSOR</span>
            </div>
            <div className="font-bold text-zinc-800 truncate">
              {course.담당교수 || "미정"}
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1 text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-0.5">
              <Award className="w-3 h-3" />
              <span>CREDITS</span>
            </div>
            <div className="font-bold text-zinc-800">
              {course.학점}학점
            </div>
          </div>
        </div>

        {/* SCHEDULE */}
        <div className="mb-3 text-xs">
          <div className="flex items-center gap-1 text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-0.5">
            <Clock className="w-3 h-3" />
            <span>SCHEDULE</span>
          </div>
          <div
            className="font-medium text-zinc-700 text-xs truncate"
            title={rawSchedule}
          >
            {rawSchedule}
          </div>
        </div>

        {/* CAPACITY & PRICE */}
        <div className="grid grid-cols-2 gap-2 text-xs pt-1">
          <div>
            <div className="flex items-center gap-1 text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-0.5">
              <Users className="w-3 h-3" />
              <span>CAPACITY</span>
            </div>
            <div className="font-bold text-zinc-800">
              {course.정원}명
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1 text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-0.5">
              <DollarSign className="w-3 h-3" />
              <span>PRICE</span>
            </div>
            <div className="font-extrabold text-[#1d5cff]">
              {formattedPrice}
            </div>
          </div>
        </div>
      </div>

      {/* 하단 담기 / 담김 토글 액션 버튼 */}
      <div className="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-end">
        <button
          type="button"
          onClick={handleCartClick}
          className={`flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
            inCart
              ? "bg-[#eef4ff] text-[#1d5cff] hover:bg-blue-100"
              : "text-zinc-500 hover:text-[#1d5cff] hover:bg-zinc-50"
          }`}
        >
          {inCart ? (
            <>
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>담김 (취소)</span>
            </>
          ) : (
            <>
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>장바구니 담기 +</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
