"use client";

import React, { useState } from "react";
import { Search, ChevronDown, RotateCcw } from "lucide-react";
import { COURSE_MENU_DATA } from "@/constants/courseMenu";

export interface SearchFilters {
  target: "교과목명" | "담당교수" | "학수번호";
  keyword: string;
  gubun: string;
  area: string;
}

interface CourseSearchBarProps {
  filters?: SearchFilters;
  onSearchChange?: (filters: SearchFilters) => void;
  onReset?: () => void;
}

export default function CourseSearchBar({
  filters,
  onSearchChange,
  onReset,
}: CourseSearchBarProps) {
  const [target, setTarget] = useState<"교과목명" | "담당교수" | "학수번호">(
    filters?.target || "교과목명"
  );
  const [keyword, setKeyword] = useState<string>(filters?.keyword || "");
  const [gubun, setGubun] = useState<string>(filters?.gubun || "전체");
  const [area, setArea] = useState<string>(filters?.area || "전체");

  const currentGroup = COURSE_MENU_DATA.find((g) => g.name === gubun);
  const availableAreas = currentGroup ? currentGroup.subAreas : [];

  // 검색 트리거
  const triggerSearch = (
    nextTarget = target,
    nextKeyword = keyword,
    nextGubun = gubun,
    nextArea = area
  ) => {
    if (onSearchChange) {
      onSearchChange({
        target: nextTarget,
        keyword: nextKeyword,
        gubun: nextGubun,
        area: nextArea,
      });
    }
  };

  const handleTargetChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextTarget = e.target.value as "교과목명" | "담당교수" | "학수번호";
    setTarget(nextTarget);
    triggerSearch(nextTarget, keyword, gubun, area);
  };

  const handleKeywordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextKeyword = e.target.value;
    setKeyword(nextKeyword);
    triggerSearch(target, nextKeyword, gubun, area);
  };

  const handleGubunChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextGubun = e.target.value;
    setGubun(nextGubun);
    setArea("전체");
    triggerSearch(target, keyword, nextGubun, "전체");
  };

  const handleAreaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextArea = e.target.value;
    setArea(nextArea);
    triggerSearch(target, keyword, gubun, nextArea);
  };

  const handleReset = () => {
    setTarget("교과목명");
    setKeyword("");
    setGubun("전체");
    setArea("전체");
    if (onReset) onReset();
  };

  // 플레이스홀더 동적 변경
  const getPlaceholder = () => {
    switch (target) {
      case "담당교수":
        return "교수명으로 검색 (예: 윤영규, 차현지...)";
      case "학수번호":
        return "학수번호로 검색 (예: 0002644...)";
      default:
        return "교과목명으로 검색 (예: Academic English, 미학의이해...)";
    }
  };

  return (
    <div className="w-full bg-white rounded-2xl p-2.5 shadow-xs border border-zinc-200/70 mb-8 flex flex-col md:flex-row items-center gap-2">
      {/* 1. 검색 대상 (교과목명 / 담당교수 / 학수번호) 드롭다운 */}
      <div className="relative shrink-0 w-full md:w-auto">
        <select
          value={target}
          onChange={handleTargetChange}
          className="appearance-none bg-zinc-50 hover:bg-zinc-100 text-zinc-700 text-xs font-semibold pl-3.5 pr-7 py-2.5 rounded-xl border border-zinc-200/80 focus:outline-none transition-colors cursor-pointer w-full md:w-28"
        >
          <option value="교과목명">교과목명</option>
          <option value="담당교수">교수명</option>
          <option value="학수번호">학수번호</option>
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>

      {/* 2. 실시간 검색 인풋창 */}
      <div className="relative flex-1 w-full">
        <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={keyword}
          onChange={handleKeywordChange}
          placeholder={getPlaceholder()}
          className="w-full bg-transparent text-zinc-800 placeholder-zinc-400 text-xs pl-9 pr-8 py-2.5 focus:outline-none"
        />
        {keyword && (
          <button
            type="button"
            onClick={() => {
              setKeyword("");
              triggerSearch(target, "", gubun, area);
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-300 hover:text-zinc-600 text-xs p-1"
          >
            ✕
          </button>
        )}
      </div>

      {/* 3. 이수구분 드롭다운 */}
      <div className="relative shrink-0 w-full md:w-auto">
        <select
          value={gubun}
          onChange={handleGubunChange}
          className="appearance-none bg-zinc-50 hover:bg-zinc-100 text-zinc-700 text-xs font-semibold pl-3.5 pr-7 py-2.5 rounded-xl border border-zinc-200/80 focus:outline-none transition-colors cursor-pointer w-full md:w-32"
        >
          <option value="전체">이수구분 전체</option>
          {COURSE_MENU_DATA.map((group) => (
            <option key={group.id} value={group.name}>
              {group.name}
            </option>
          ))}
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>

      {/* 4. 이수영역 드롭다운 */}
      <div className="relative shrink-0 w-full md:w-auto">
        <select
          value={area}
          onChange={handleAreaChange}
          disabled={gubun === "전체"}
          className="appearance-none bg-zinc-50 hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-700 text-xs font-semibold pl-3.5 pr-7 py-2.5 rounded-xl border border-zinc-200/80 focus:outline-none transition-colors cursor-pointer w-full md:w-32"
        >
          <option value="전체">이수영역 전체</option>
          {availableAreas.map((item) => (
            <option key={item.id} value={item.name}>
              {item.name}
            </option>
          ))}
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>

      {/* 5. 검색 초기화 버튼 (검색 중일 때 노출) */}
      {(keyword || gubun !== "전체" || area !== "전체") && (
        <button
          type="button"
          onClick={handleReset}
          title="검색 필터 초기화"
          className="p-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-600 transition-colors cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      )}

      {/* 6. 파란색 '검색' 버튼 */}
      <button
        type="button"
        onClick={() => triggerSearch(target, keyword, gubun, area)}
        className="w-full md:w-auto px-5 py-2.5 rounded-xl bg-[#1d5cff] hover:bg-[#154cdb] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer shrink-0"
      >
        검색
      </button>
    </div>
  );
}
