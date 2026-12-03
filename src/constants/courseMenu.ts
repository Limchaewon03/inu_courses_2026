export interface CourseMenuItem {
  id: string;
  name: string;
  count?: number;
}

export interface CourseMenuGroup {
  id: string;
  name: string; // 이수구분
  subAreas: CourseMenuItem[]; // 이수영역 하위 목록
}

/**
 * courses 테이블의 '이수구분'(상위) 및 '이수영역'(하위) 고유값 매핑 데이터
 * 첨부 이미지 기준: 기초교양 -> 핵심교양 -> 심화교양 순서
 */
export const COURSE_MENU_DATA: CourseMenuGroup[] = [
  {
    id: "basic",
    name: "기초교양",
    subAreas: [{ id: "basic-foundation", name: "학문의기초" }],
  },
  {
    id: "core",
    name: "핵심교양",
    subAreas: [
      { id: "core-inu", name: "(핵심)INU세미나" },
      { id: "core-science", name: "(핵심)과학기술" },
      { id: "core-society", name: "(핵심)사회" },
      { id: "core-arts-pe", name: "(핵심)예술체육" },
      { id: "core-foreign", name: "(핵심)외국어" },
      { id: "core-humanities", name: "(핵심)인문" },
    ],
  },
  {
    id: "advanced",
    name: "심화교양",
    subAreas: [
      { id: "adv-science", name: "과학기술" },
      { id: "adv-society", name: "사회" },
      { id: "adv-arts-pe", name: "예술체육" },
      { id: "adv-foreign", name: "외국어" },
      { id: "adv-humanities", name: "인문" },
    ],
  },
];
