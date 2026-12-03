/**
 * 인천대학교 시간표 문자열에서 요일과 교시 슬롯을 파싱하고 중복을 감지하는 유틸리티
 * 
 * 형식 예시:
 * "[12-203:수(2)(3)(4)]"
 * "[12-407:화(7)(8)]"
 * "[12-401:월(4)(5)]"
 * "[04-101:화(1)(2)], [15-218:목(6)(7)]"
 * "[12-403:월(7-8A)(8B-9)]"
 */

export interface ScheduleSlot {
  day: string; // 월, 화, 수, 목, 금, 토, 일
  period: string; // 1, 2, 3... 또는 7-8A 등
  raw: string; // "수-2"
}

/**
 * 시간표 문자열로부터 개별 요일-교시 슬롯 배열을 반환합니다.
 */
export function parseScheduleSlots(scheduleStr?: string | null): ScheduleSlot[] {
  if (!scheduleStr || typeof scheduleStr !== "string") return [];

  const slots: ScheduleSlot[] = [];

  // 대괄호 블록 단위로 분리: e.g. "[12-203:수(2)(3)(4)]"
  const bracketMatches = scheduleStr.match(/\[([^\]]+)\]/g);
  const blocks = bracketMatches ? bracketMatches.map((b) => b.slice(1, -1)) : [scheduleStr];

  for (const block of blocks) {
    // block 예시: "12-203:수(2)(3)(4)" 또는 "수(2)(3)(4)"
    const colonIndex = block.lastIndexOf(":");
    const timePart = colonIndex !== -1 ? block.slice(colonIndex + 1).trim() : block.trim();

    // 요일(월/화/수/목/금/토/일)과 뒤따르는 교시들 매칭
    // 예: "수(2)(3)(4)", "화(7)(8)", "월(4)(5)"
    const dayMatches = timePart.match(/([월화수목금토일])\s*((?:\([^)]+\))+)/g);
    if (dayMatches) {
      for (const dm of dayMatches) {
        const day = dm[0]; // '수', '화' 등
        const periodsPart = dm.slice(1);
        const periods = periodsPart.match(/\(([^)]+)\)/g);
        if (periods) {
          for (const p of periods) {
            const periodVal = p.slice(1, -1).trim(); // "2", "3", "7-8A"
            slots.push({
              day,
              period: periodVal,
              raw: `${day}-${periodVal}`,
            });
          }
        }
      }
    } else {
      // 괄호 형식이 다르게 구성된 경우 보조 파싱
      const daySingle = timePart.match(/[월화수목금토일]/);
      if (daySingle) {
        const day = daySingle[0];
        const periods = timePart.match(/\(([^)]+)\)/g);
        if (periods) {
          for (const p of periods) {
            const periodVal = p.slice(1, -1).trim();
            slots.push({
              day,
              period: periodVal,
              raw: `${day}-${periodVal}`,
            });
          }
        }
      }
    }
  }

  return slots;
}

/**
 * 두 시간표 간에 겹치는 요일/교시 슬롯이 있는지 검사합니다.
 * 겹치는 슬롯이 있으면 겹친 슬롯 문자열 목록(e.g. ["수 2교시", "수 3교시"])을 반환하고, 없으면 null을 반환합니다.
 */
export function checkScheduleConflict(
  scheduleA?: string | null,
  scheduleB?: string | null
): string[] | null {
  const slotsA = parseScheduleSlots(scheduleA);
  const slotsB = parseScheduleSlots(scheduleB);

  if (slotsA.length === 0 || slotsB.length === 0) {
    return null; // 시간표 정보가 없거나 미정인 경우 겹침으로 처리하지 않음
  }

  const conflicts: string[] = [];

  for (const a of slotsA) {
    for (const b of slotsB) {
      if (a.day === b.day && a.period === b.period) {
        const label = `${a.day}요일 ${a.period}교시`;
        if (!conflicts.includes(label)) {
          conflicts.push(label);
        }
      }
    }
  }

  return conflicts.length > 0 ? conflicts : null;
}
