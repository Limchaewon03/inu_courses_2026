import { NextRequest, NextResponse } from "next/server";
import { adminClient } from "@/lib/supabase/admin";
import { cookies } from "next/headers";
import { verifyAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/adminLogger";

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
    const category = searchParams.get("category") || ""; // 이수구분
    const subArea = searchParams.get("subArea") || ""; // 이수영역
    const kw = (searchParams.get("kw") || "").trim().toLowerCase(); // 교과목명 또는 교수명
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, parseInt(searchParams.get("limit") || "20", 10));
    const filterOverCapacity = searchParams.get("overCapacity") === "true"; // 정원초과 필터 (옵션)

    // 3. 교과목 목록 조회 (courses)
    let query = adminClient
      .from("courses")
      .select("*")
      .order("순번", { ascending: true });

    if (category) {
      query = query.eq("이수구분", category);
    }
    if (subArea) {
      query = query.eq("이수영역", subArea);
    }

    const { data: courses, error: coursesError } = await query;
    if (coursesError) {
      console.error("Admin courses query error:", coursesError);
      return NextResponse.json(
        { error: "교과목 목록 조회 중 오류가 발생했습니다." },
        { status: 500 }
      );
    }

    // 4. 장바구니 담긴 수 (cart_items count by course_id)
    const { data: cartData, error: cartError } = await adminClient
      .from("cart_items")
      .select("course_id");

    // 5. 신청 수 (order_items where orders.status = 'completed')
    const { data: orderItemsData, error: orderItemsError } = await adminClient
      .from("order_items")
      .select("course_id, orders(status)");

    if (cartError || orderItemsError) {
      console.error("Cart/Order items query error:", cartError || orderItemsError);
    }

    // 통계 매핑 맵 생성
    const cartCountMap = new Map<number, number>();
    cartData?.forEach((ci) => {
      cartCountMap.set(ci.course_id, (cartCountMap.get(ci.course_id) || 0) + 1);
    });

    const enrolledCountMap = new Map<number, number>();
    orderItemsData?.forEach((oi: any) => {
      if (oi.orders?.status === "completed") {
        enrolledCountMap.set(oi.course_id, (enrolledCountMap.get(oi.course_id) || 0) + 1);
      }
    });

    // 6. 데이터 합성 & 필터링
    let enrichedCourses = (courses || []).map((c) => {
      const cartCount = cartCountMap.get(c.순번) || 0;
      const enrolledCount = enrolledCountMap.get(c.순번) || 0;
      const capacity = Number(c.정원) || 0;
      const enrollmentRate = capacity > 0 ? (enrolledCount / capacity) * 100 : 0;
      const isOverCapacity = capacity > 0 && enrolledCount > capacity;

      return {
        ...c,
        cart_count: cartCount,
        enrolled_count: enrolledCount,
        enrollment_rate: Math.round(enrollmentRate * 10) / 10,
        is_over_capacity: isOverCapacity,
      };
    });

    // 키워드 검색 (교과목명 또는 담당교수)
    if (kw) {
      enrichedCourses = enrichedCourses.filter(
        (c) =>
          (c.교과목명 && c.교과목명.toLowerCase().includes(kw)) ||
          (c.담당교수 && c.담당교수.toLowerCase().includes(kw))
      );
    }

    if (filterOverCapacity) {
      enrichedCourses = enrichedCourses.filter((c) => c.is_over_capacity);
    }

    // 페이지네이션
    const totalCount = enrichedCourses.length;
    const totalPages = Math.ceil(totalCount / limit) || 1;
    const startIndex = (page - 1) * limit;
    const paginatedCourses = enrichedCourses.slice(startIndex, startIndex + limit);

    return NextResponse.json({
      courses: paginatedCourses,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages,
      },
    });
  } catch (err: any) {
    console.error("Admin courses API error:", err);
    return NextResponse.json(
      { error: err?.message || "서버 내부 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

// 교과목 수강가격 및 정원 수정 (PATCH)
export async function PATCH(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const adminSession = cookieStore.get("admin_session")?.value;
    const session = await verifyAdminSession(adminSession);
    if (!session) {
      return NextResponse.json(
        { error: "관리자 인증 세션이 유효하지 않습니다." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { courseId, price, capacity } = body;

    if (!courseId) {
      return NextResponse.json(
        { error: "교과목 ID(순번)가 누락되었습니다." },
        { status: 400 }
      );
    }

    const updates: Record<string, any> = {};
    if (price !== undefined) {
      const numPrice = Number(price);
      if (isNaN(numPrice) || numPrice < 0) {
        return NextResponse.json(
          { error: "수강가격은 0원 이상의 숫자여야 합니다." },
          { status: 400 }
        );
      }
      updates["수강가격"] = numPrice;
    }

    if (capacity !== undefined) {
      const numCap = Number(capacity);
      if (isNaN(numCap) || numCap < 0) {
        return NextResponse.json(
          { error: "정원은 0명 이상의 숫자여야 합니다." },
          { status: 400 }
        );
      }
      updates["정원"] = numCap;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "수정할 항목이 지정되지 않았습니다." },
        { status: 400 }
      );
    }

    const { data, error } = await adminClient
      .from("courses")
      .update(updates)
      .eq("순번", courseId)
      .select()
      .single();

    if (error) {
      console.error("Course update error:", error);
      return NextResponse.json(
        { error: "교과목 정보 수정에 실패했습니다." },
        { status: 500 }
      );
    }

    // 관리자 활동 로깅
    await logAdminAction({
      action: "course_updated",
      target_type: "course",
      target_id: String(courseId),
      detail: {
        course_name: data?.교과목명,
        updates,
      },
    });

    return NextResponse.json({
      success: true,
      course: data,
    });
  } catch (err: any) {
    console.error("Course PATCH API error:", err);
    return NextResponse.json(
      { error: err?.message || "서버 내부 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
