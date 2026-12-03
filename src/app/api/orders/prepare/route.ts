import { NextResponse } from "next/server";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export async function POST() {
  try {
    // 1. 로그인 사용자 확인 (쿠키 기반 Supabase Auth)
    const supabaseUserClient = await createServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabaseUserClient.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "로그인이 필요합니다." },
        { status: 401 }
      );
    }

    // 2. 서비스 롤 클라이언트 (DB 무결성 작업 및 RLS 우회 안전 처리)
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const adminSupabase = createSupabaseClient(supabaseUrl, serviceRoleKey);

    // 2-1. 회원 정지 여부 확인
    const { data: userRecord, error: userError } = await adminSupabase
      .from("users")
      .select("is_blocked")
      .eq("id", user.id)
      .single();

    if (userRecord?.is_blocked) {
      return NextResponse.json(
        { error: "이용이 제한된 계정입니다." },
        { status: 403 }
      );
    }

    // 3. 사용자의 cart_items 및 courses 조회
    const { data: cartItems, error: cartError } = await adminSupabase
      .from("cart_items")
      .select(`
        id,
        course_id,
        courses:courses (
          "순번",
          "교과목명",
          "담당교수",
          "이수구분",
          "이수영역",
          "시간표(교시)",
          "시간표(시간)",
          "학점",
          "수강가격"
        )
      `)
      .eq("user_id", user.id);

    if (cartError) {
      console.error("Cart query error:", cartError);
      return NextResponse.json(
        { error: "장바구니 조회 중 오류가 발생했습니다." },
        { status: 500 }
      );
    }

    if (!cartItems || cartItems.length === 0) {
      return NextResponse.json(
        { error: "장바구니가 비어 있습니다." },
        { status: 400 }
      );
    }

    // 4. 서버 측 합계 계산 (과목 수, 학점, 수강가격)
    const totalCourses = cartItems.length;
    let totalCredits = 0;
    let totalPrice = 0;

    cartItems.forEach((item: any) => {
      const course = item.courses;
      if (course) {
        totalCredits += Number(course["학점"] || 0);
        totalPrice += Number(course["수강가격"] ?? 100000);
      }
    });

    // 5. order_name 구성 ('첫 과목명 외 N건' / 1건이면 '과목명')
    const firstCourseName =
      (cartItems[0] as any)?.courses?.["교과목명"] || "교양 교과목";
    const orderName =
      totalCourses > 1
        ? `${firstCourseName} 외 ${totalCourses - 1}건`
        : firstCourseName;

    // 6. order_no 생성 (INU-YYYYMMDD-0001 형식)
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const datePrefix = `INU-${yyyy}${mm}${dd}`;

    const { count } = await adminSupabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .like("order_no", `${datePrefix}-%`);

    const seqNum = (count || 0) + 1;
    let orderNo = `${datePrefix}-${String(seqNum).padStart(4, "0")}`;

    // 중복 방지 루프
    let retry = 0;
    while (retry < 5) {
      const { data: existing } = await adminSupabase
        .from("orders")
        .select("id")
        .eq("order_no", orderNo)
        .maybeSingle();

      if (!existing) break;
      orderNo = `${datePrefix}-${String(seqNum + retry + 1).padStart(4, "0")}`;
      retry++;
    }

    // 7. orders 테이블에 status 'pending'으로 주문 1건 생성
    const { data: orderData, error: orderInsertError } = await adminSupabase
      .from("orders")
      .insert({
        order_no: orderNo,
        user_id: user.id,
        status: "pending",
        order_name: orderName,
        total_courses: totalCourses,
        total_credits: totalCredits,
        total_price: totalPrice,
      })
      .select("id, order_no")
      .single();

    if (orderInsertError || !orderData) {
      console.error("Order insert error:", orderInsertError);
      return NextResponse.json(
        { error: "주문 정보 생성에 실패했습니다." },
        { status: 500 }
      );
    }

    const createdOrderId = orderData.id;

    // 8. order_items 스냅샷 저장
    const itemsToInsert = cartItems.map((item: any) => {
      const course = item.courses;
      return {
        order_id: createdOrderId,
        course_id: item.course_id,
        교과목명: course?.["교과목명"] || null,
        담당교수: course?.["담당교수"] || null,
        이수구분: course?.["이수구분"] || null,
        이수영역: course?.["이수영역"] || null,
        시간표: course?.["시간표(교시)"] || course?.["시간표(시간)"] || null,
        학점: course?.["학점"] ? Number(course["학점"]) : null,
        수강가격: course?.["수강가격"] ? Number(course["수강가격"]) : 100000,
      };
    });

    const { error: itemsInsertError } = await adminSupabase
      .from("order_items")
      .insert(itemsToInsert);

    // order_items 저장이 실패하면 방금 만든 order를 삭제 (롤백)
    if (itemsInsertError) {
      console.error("Order items insert error, rolling back order:", itemsInsertError);
      await adminSupabase.from("orders").delete().eq("id", createdOrderId);
      return NextResponse.json(
        { error: "주문 세부 항목 저장에 실패했습니다." },
        { status: 500 }
      );
    }

    // 9. 성공 응답: orderId, orderName, amount
    return NextResponse.json({
      orderId: orderData.order_no, // 토스 결제 시 주문 식별자로 고유 order_no 전달
      internalOrderId: createdOrderId,
      orderName,
      amount: totalPrice,
    });
  } catch (err: any) {
    console.error("Prepare order unexpected error:", err);
    return NextResponse.json(
      { error: err.message || "서버 내부 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
