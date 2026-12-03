import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { Course } from "@/types/course";

// 배열을 무작위로 섞는 유틸 함수 (Fisher-Yates shuffle)
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export interface SectionCourses {
  allCourses: Course[]; // 전체 과목 목록 (클라이언트 사이드 즉시 필터링/페이지네이션용)
  basicCourses: Course[]; // 메인 화면 학문의 기초 8개
  coreCourses: Course[]; // 메인 화면 핵심교양 8개
  advancedCourses: Course[]; // 메인 화면 심화교양 8개
}

export async function getRandomSectionCourses(): Promise<SectionCourses> {
  // 서버 사이드 조회 시 SERVICE_ROLE_KEY 우선 사용하여 RLS 조회 보장
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  const supabase = createSupabaseClient(supabaseUrl, supabaseKey);

  // courses 전체에서 모든 필드 조회 (이수구분 ~ 원어강의 전체)
  const { data: allCourses, error } = await supabase
    .from("courses")
    .select("*")
    .order("순번", { ascending: true });

  if (error || !allCourses) {
    console.error("Failed to fetch courses:", error);
    return {
      allCourses: [],
      basicCourses: [],
      coreCourses: [],
      advancedCourses: [],
    };
  }

  const typedCourses = allCourses as unknown as Course[];

  // 이수구분 및 이수영역별 분류
  // 1. 학문의 기초 (이수구분이 '기초교양'이거나 이수영역이 '학문의기초')
  const rawBasic = typedCourses.filter(
    (c) => c.이수구분 === "기초교양" || c.이수영역 === "학문의기초"
  );

  // 2. 핵심교양
  const rawCore = typedCourses.filter((c) => c.이수구분 === "핵심교양");

  // 3. 심화교양
  const rawAdvanced = typedCourses.filter((c) => c.이수구분 === "심화교양");

  return {
    allCourses: typedCourses,
    basicCourses: shuffleArray(rawBasic).slice(0, 8),
    coreCourses: shuffleArray(rawCore).slice(0, 8),
    advancedCourses: shuffleArray(rawAdvanced).slice(0, 8),
  };
}
