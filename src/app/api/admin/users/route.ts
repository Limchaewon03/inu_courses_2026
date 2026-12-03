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
    const userId = searchParams.get("userId");

    // 상세 조회 모드 (단일 유저 상세 정보: 기본 정보, 주문 목록, 장바구니 목록)
    if (userId) {
      // (1) public.users 정보
      const { data: user, error: userError } = await adminClient
        .from("users")
        .select("*")
        .eq("id", userId)
        .single();

      if (userError || !user) {
        return NextResponse.json(
          { error: "해당 사용자를 찾을 수 없습니다." },
          { status: 404 }
        );
      }

      // (2) auth.users의 last_sign_in_at 조회
      const { data: authData } = await adminClient.auth.admin.getUserById(userId);
      const lastSignInAt = authData?.user?.last_sign_in_at || null;

      // (3) 주문 목록 및 주문 아이템(교과목 정보 포함)
      const { data: orders, error: ordersError } = await adminClient
        .from("orders")
        .select(`
          *,
          order_items (
            *,
            courses (*)
          )
        `)
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      // (4) 장바구니 목록 및 교과목 정보
      const { data: cartItems, error: cartError } = await adminClient
        .from("cart_items")
        .select(`
          *,
          courses (*)
        `)
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      return NextResponse.json({
        user: {
          ...user,
          last_sign_in_at: lastSignInAt,
        },
        orders: orders || [],
        cartItems: cartItems || [],
      });
    }

    // 3. 목록 조회 모드
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, parseInt(searchParams.get("limit") || "20", 10));
    const kw = (searchParams.get("kw") || "").trim().toLowerCase();
    const sortBy = searchParams.get("sort") || "created_at"; // 'created_at' | 'total_price'
    const order = searchParams.get("order") === "asc" ? "asc" : "desc";

    // (1) 전체 users 조회
    const { data: users, error: usersError } = await adminClient
      .from("users")
      .select("*")
      .order("created_at", { ascending: false });

    if (usersError) {
      console.error("Admin fetch users error:", usersError);
      return NextResponse.json(
        { error: "회원 목록을 조회하는 중 오류가 발생했습니다." },
        { status: 500 }
      );
    }

    // (2) 전체 orders 조회 (완료된 주문 기준 결제금액 및 총 주문 건수 집계)
    const { data: allOrders } = await adminClient
      .from("orders")
      .select("id, user_id, status, total_price");

    // (3) 전체 cart_items 조회 (회원별 장바구니 과목 수 집계)
    const { data: allCartItems } = await adminClient
      .from("cart_items")
      .select("id, user_id");

    // (4) auth.users 조회 (last_sign_in_at 매핑)
    const { data: authUsersRes } = await adminClient.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    const authMap = new Map<string, string | null>();
    authUsersRes?.users?.forEach((u) => {
      authMap.set(u.id, u.last_sign_in_at || null);
    });

    // (5) 회원별 통계 데이터 매핑
    const orderCountMap = new Map<string, number>();
    const totalPriceMap = new Map<string, number>();
    allOrders?.forEach((o) => {
      orderCountMap.set(o.user_id, (orderCountMap.get(o.user_id) || 0) + 1);
      if (o.status === "completed") {
        totalPriceMap.set(
          o.user_id,
          (totalPriceMap.get(o.user_id) || 0) + (o.total_price || 0)
        );
      }
    });

    const cartCountMap = new Map<string, number>();
    allCartItems?.forEach((c) => {
      cartCountMap.set(c.user_id, (cartCountMap.get(c.user_id) || 0) + 1);
    });

    let combinedUsers = (users || []).map((u) => {
      const name = u.full_name || u.raw_user_meta_data?.full_name || u.raw_user_meta_data?.name || "";
      const email = u.email || u.raw_user_meta_data?.email || "";
      const avatarUrl = u.avatar_url || u.raw_user_meta_data?.avatar_url || u.raw_user_meta_data?.picture || "";
      const lastSignInAt = authMap.get(u.id) || null;
      const orderCount = orderCountMap.get(u.id) || 0;
      const totalPrice = totalPriceMap.get(u.id) || 0;
      const cartItemCount = cartCountMap.get(u.id) || 0;

      return {
        id: u.id,
        email,
        name,
        avatar_url: avatarUrl,
        created_at: u.created_at,
        last_sign_in_at: lastSignInAt,
        order_count: orderCount,
        total_price: totalPrice,
        cart_count: cartItemCount,
        is_blocked: !!u.is_blocked,
      };
    });

    // (6) 검색 필터 (이름 / 이메일)
    if (kw) {
      combinedUsers = combinedUsers.filter(
        (u) =>
          u.name.toLowerCase().includes(kw) || u.email.toLowerCase().includes(kw)
      );
    }

    // (7) 정렬 (가입일 created_at 또는 결제금액 total_price)
    combinedUsers.sort((a, b) => {
      if (sortBy === "total_price") {
        return order === "asc"
          ? a.total_price - b.total_price
          : b.total_price - a.total_price;
      }
      // default: created_at
      const dateA = new Date(a.created_at).getTime();
      const dateB = new Date(b.created_at).getTime();
      return order === "asc" ? dateA - dateB : dateB - dateA;
    });

    const totalCount = combinedUsers.length;
    const totalPages = Math.ceil(totalCount / limit) || 1;
    const startIndex = (page - 1) * limit;
    const paginatedUsers = combinedUsers.slice(startIndex, startIndex + limit);

    return NextResponse.json({
      users: paginatedUsers,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages,
      },
    });
  } catch (err: any) {
    console.error("Admin users API error:", err);
    return NextResponse.json(
      { error: err?.message || "서버 내부 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

// 회원 이용 정지 토글 (PATCH)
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
    const { userId, isBlocked } = body;

    if (!userId || typeof isBlocked !== "boolean") {
      return NextResponse.json(
        { error: "잘못된 요청 파라미터입니다." },
        { status: 400 }
      );
    }

    const { data, error } = await adminClient
      .from("users")
      .update({ is_blocked: isBlocked, updated_at: new Date().toISOString() })
      .eq("id", userId)
      .select()
      .single();

    if (error) {
      console.error("Failed to update user is_blocked:", error);
      return NextResponse.json(
        { error: "회원 상태 변경에 실패했습니다." },
        { status: 500 }
      );
    }

    // 관리자 활동 로깅
    await logAdminAction({
      action: isBlocked ? "user_blocked" : "user_unblocked",
      target_type: "user",
      target_id: userId,
      detail: {
        is_blocked: isBlocked,
        user_email: data?.email,
        user_name: data?.full_name || data?.name,
      },
    });

    return NextResponse.json({
      success: true,
      user: data,
    });
  } catch (err: any) {
    console.error("Admin user block toggle error:", err);
    return NextResponse.json(
      { error: err?.message || "서버 내부 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
