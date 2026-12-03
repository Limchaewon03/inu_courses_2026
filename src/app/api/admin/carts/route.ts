import { NextRequest, NextResponse } from "next/server";
import { adminClient } from "@/lib/supabase/admin";
import { cookies } from "next/headers";
import { verifyAdminSession } from "@/lib/adminAuth";

export async function GET(request: NextRequest) {
  try {
    // 1. 관리자 세션 검증
    const cookieStore = await cookies();
    const adminSession = cookieStore.get("admin_session")?.value;
    const session = await verifyAdminSession(adminSession);
    if (!session) {
      return NextResponse.json(
        { error: "관리자 인증 세션이 유효하지 않습니다." },
        { status: 401 }
      );
    }

    // 2. 쿼리 파라미터 파싱
    const { searchParams } = new URL(request.url);
    const filterStaleOnly = searchParams.get("stale") === "true"; // 7일 이상 미결제 필터
    const kw = (searchParams.get("kw") || "").trim().toLowerCase();

    // 3. 모든 장바구니 아이템 및 교과목 상세 조회
    const { data: cartItems, error: cartError } = await adminClient
      .from("cart_items")
      .select(`
        id,
        user_id,
        course_id,
        created_at,
        courses:courses (
          "순번",
          "교과목명",
          "담당교수",
          "학점",
          "수강가격",
          "이수구분",
          "이수영역",
          "시간표(교시)"
        )
      `)
      .order("created_at", { ascending: false });

    if (cartError) {
      console.error("Cart items fetch error:", cartError);
      return NextResponse.json(
        { error: "장바구니 목록을 조회하지 못했습니다." },
        { status: 500 }
      );
    }

    // 4. 회원 정보 (public.users) 조회
    const { data: users, error: usersError } = await adminClient
      .from("users")
      .select("*");

    if (usersError) {
      console.error("Users fetch error:", usersError);
    }

    const userMap = new Map<string, any>();
    users?.forEach((u) => {
      userMap.set(u.id, u);
    });

    // 5. 회원별 그룹화
    // 7일 기준 (ms 단위)
    const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
    const now = Date.now();

    const groupedMap = new Map<
      string,
      {
        userId: string;
        user: {
          id: string;
          name: string;
          email: string;
          avatar_url: string;
          is_blocked: boolean;
        };
        items: any[];
        courseCount: number;
        totalCredits: number;
        totalPrice: number;
        lastAddedAt: string;
        isStale: boolean; // 7일 초과 여부
        staleDays: number;
      }
    >();

    (cartItems || []).forEach((item: any) => {
      const uId = item.user_id;
      const uData = userMap.get(uId) || {};
      const uName = uData.full_name || uData.raw_user_meta_data?.full_name || uData.raw_user_meta_data?.name || "이름 미정";
      const uEmail = uData.email || uData.raw_user_meta_data?.email || "";
      const uAvatar = uData.avatar_url || uData.raw_user_meta_data?.avatar_url || "";
      const isBlocked = !!uData.is_blocked;

      if (!groupedMap.has(uId)) {
        groupedMap.set(uId, {
          userId: uId,
          user: {
            id: uId,
            name: uName,
            email: uEmail,
            avatar_url: uAvatar,
            is_blocked: isBlocked,
          },
          items: [],
          courseCount: 0,
          totalCredits: 0,
          totalPrice: 0,
          lastAddedAt: item.created_at,
          isStale: false,
          staleDays: 0,
        });
      }

      const group = groupedMap.get(uId)!;
      group.items.push(item);
      group.courseCount += 1;
      group.totalCredits += item.courses?.학점 || 0;
      group.totalPrice += item.courses?.수강가격 || 0;

      // 가장 최신 담은 시각 갱신
      if (new Date(item.created_at).getTime() > new Date(group.lastAddedAt).getTime()) {
        group.lastAddedAt = item.created_at;
      }
    });

    // 6. 경과 일수 계산 및 미결제(7일 초과) 여부 산정
    let cartsList = Array.from(groupedMap.values()).map((c) => {
      const diffMs = now - new Date(c.lastAddedAt).getTime();
      const isStale = diffMs > SEVEN_DAYS_MS;
      const staleDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));
      return {
        ...c,
        isStale,
        staleDays,
      };
    });

    // 7. 검색어 필터 (이름 또는 이메일)
    if (kw) {
      cartsList = cartsList.filter(
        (c) =>
          c.user.name.toLowerCase().includes(kw) ||
          c.user.email.toLowerCase().includes(kw)
      );
    }

    // 8. 7일 초과 미결제 필터
    if (filterStaleOnly) {
      cartsList = cartsList.filter((c) => c.isStale);
    }

    // 최신 담은 시각 기준 내림차순 정렬
    cartsList.sort(
      (a, b) => new Date(b.lastAddedAt).getTime() - new Date(a.lastAddedAt).getTime()
    );

    // 전체 요약 통계
    const summary = {
      totalUsersWithCart: groupedMap.size,
      totalCartItems: cartItems?.length || 0,
      staleUsersCount: Array.from(groupedMap.values()).filter((g) => g.isStale).length,
    };

    return NextResponse.json({
      carts: cartsList,
      summary,
    });
  } catch (err: any) {
    console.error("Admin carts API error:", err);
    return NextResponse.json(
      { error: err?.message || "서버 내부 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
