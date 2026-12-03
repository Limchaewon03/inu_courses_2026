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
    const actionFilter = searchParams.get("action") || "";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, parseInt(searchParams.get("limit") || "30", 10));

    // 3. 로그 조회 (최신순)
    let query = adminClient
      .from("admin_logs")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false });

    if (actionFilter) {
      query = query.eq("action", actionFilter);
    }

    const startIndex = (page - 1) * limit;
    query = query.range(startIndex, startIndex + limit - 1);

    const { data: logs, error: logsError, count } = await query;

    if (logsError) {
      console.error("Admin logs query error:", logsError);
      return NextResponse.json(
        { error: "활동 로그를 조회하지 못했습니다." },
        { status: 500 }
      );
    }

    const totalCount = count || 0;
    const totalPages = Math.ceil(totalCount / limit) || 1;

    return NextResponse.json({
      logs: logs || [],
      pagination: {
        page,
        limit,
        totalCount,
        totalPages,
      },
    });
  } catch (err: any) {
    console.error("Admin logs API error:", err);
    return NextResponse.json(
      { error: err?.message || "서버 내부 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
