import { NextRequest, NextResponse } from "next/server";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { paymentKey, orderId, amount } = body;

    if (!paymentKey || !orderId || amount == null) {
      return NextResponse.json(
        { error: "필수 파라미터(paymentKey, orderId, amount)가 누락되었습니다." },
        { status: 400 }
      );
    }

    // 1. 로그인 사용자 확인
    const supabaseUserClient = await createServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabaseUserClient.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "인증되지 않은 사용자입니다. 로그인이 필요합니다." },
        { status: 401 }
      );
    }

    // 2. 서비스 롤 클라이언트 (DB 검증 및 업데이트용)
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const adminSupabase = createSupabaseClient(supabaseUrl, serviceRoleKey);

    // 3. DB의 orders에서 orderId(order_no 또는 id) 조회
    const isNumeric = /^\d+$/.test(orderId);
    let query = adminSupabase.from("orders").select("*");
    if (isNumeric) {
      query = query.or(`id.eq.${orderId},order_no.eq.${orderId}`);
    } else {
      query = query.eq("order_no", orderId);
    }

    const { data: order, error: orderError } = await query.maybeSingle();

    if (orderError || !order) {
      return NextResponse.json(
        { error: "해당 주문을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // 4. 주문 검증
    // 4-1. 로그인 사용자의 주문인지 확인
    if (order.user_id !== user.id) {
      return NextResponse.json(
        { error: "본인의 주문만 결제 승인할 수 있습니다." },
        { status: 403 }
      );
    }

    // 4-2. 멱등성 보장: 이미 'completed'면 승인 성공으로 바로 처리
    if (order.status === "completed") {
      return NextResponse.json({
        success: true,
        orderId: order.order_no,
        orderName: order.order_name,
        paymentMethod: order.payment_method || "간편결제",
        amount: order.total_price,
        message: "이미 결제 승인이 완료된 주문입니다.",
      });
    }

    // 4-3. status가 'pending'인지 확인
    if (order.status !== "pending") {
      return NextResponse.json(
        { error: `결제 대기 중인 주문이 아닙니다. (현재 상태: ${order.status})` },
        { status: 400 }
      );
    }

    // 4-4. amount가 total_price와 같은지 확인
    if (Number(amount) !== Number(order.total_price)) {
      return NextResponse.json(
        { error: "결제 요청 금액과 주문 금액이 일치하지 않습니다." },
        { status: 400 }
      );
    }

    // 5. 토스페이먼츠 승인 API 호출
    const tossSecretKey = process.env.TOSS_SECRET_KEY!;
    const basicAuth = Buffer.from(`${tossSecretKey}:`).toString("base64");

    const tossRes = await fetch("https://api.tosspayments.com/v1/payments/confirm", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        paymentKey,
        orderId,
        amount,
      }),
    });

    const tossData = await tossRes.json();

    // 6. 승인 실패 시: status를 'failed'로 변경하고 토스 에러 반환
    if (!tossRes.ok) {
      console.error("Toss payments confirm failed:", tossData);
      await adminSupabase
        .from("orders")
        .update({
          status: "failed",
          cancelled_at: new Date().toISOString(),
        })
        .eq("id", order.id);

      return NextResponse.json(
        {
          code: tossData.code || "PAYMENT_FAILED",
          message: tossData.message || "결제 승인에 실패했습니다.",
        },
        { status: tossRes.status }
      );
    }

    // 7. 승인 성공 시: orders 업데이트
    const paidAt = tossData.approvedAt || new Date().toISOString();
    const paymentMethod = tossData.method || "카드";

    const { error: updateError } = await adminSupabase
      .from("orders")
      .update({
        status: "completed",
        payment_key: paymentKey,
        payment_method: paymentMethod,
        paid_at: paidAt,
      })
      .eq("id", order.id);

    if (updateError) {
      console.error("Order status update error:", updateError);
    }

    // 8. 사용자의 cart_items 전체 삭제 (장바구니 비우기)
    const { error: deleteCartError } = await adminSupabase
      .from("cart_items")
      .delete()
      .eq("user_id", user.id);

    if (deleteCartError) {
      console.error("Cart deletion after payment error:", deleteCartError);
    }

    return NextResponse.json({
      success: true,
      orderId: order.order_no,
      orderName: order.order_name,
      paymentMethod,
      amount: order.total_price,
      paidAt,
    });
  } catch (err: any) {
    console.error("Payment confirm unexpected error:", err);
    return NextResponse.json(
      { code: "INTERNAL_ERROR", message: err.message || "서버 내부 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
