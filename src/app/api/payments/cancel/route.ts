import { NextRequest, NextResponse } from "next/server";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { logAdminAction } from "@/lib/adminLogger";

export async function POST(req: NextRequest) {
  try {
    const { orderId } = await req.json();

    if (!orderId) {
      return NextResponse.json({ error: "orderId가 누락되었습니다." }, { status: 400 });
    }

    // 1. 로그인 사용자 확인
    const supabaseUserClient = await createServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabaseUserClient.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "인증되지 않은 사용자입니다." }, { status: 401 });
    }

    // 2. 서비스 롤 클라이언트
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const adminSupabase = createSupabaseClient(supabaseUrl, serviceRoleKey);

    // 3. 주문 조회 및 검증
    const { data: order, error: orderError } = await adminSupabase
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .maybeSingle();

    if (orderError || !order) {
      return NextResponse.json({ error: "해당 주문을 찾을 수 없습니다." }, { status: 404 });
    }

    if (order.user_id !== user.id) {
      return NextResponse.json({ error: "본인의 주문만 취소할 수 있습니다." }, { status: 403 });
    }

    if (order.status !== "completed") {
      return NextResponse.json(
        { error: "결제 완료 상태의 주문만 결제 취소(환불)가 가능합니다." },
        { status: 400 }
      );
    }

    // 4. payment_key가 있는 경우 토스페이먼츠 결제 취소 API 호출
    if (order.payment_key) {
      const tossSecretKey = process.env.TOSS_SECRET_KEY!;
      const basicAuth = Buffer.from(`${tossSecretKey}:`).toString("base64");

      const tossRes = await fetch(
        `https://api.tosspayments.com/v1/payments/${encodeURIComponent(order.payment_key)}/cancel`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${basicAuth}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            cancelReason: "사용자 요청",
          }),
        }
      );

      const tossData = await tossRes.json();

      if (!tossRes.ok) {
        console.error("Toss payments cancel error:", tossData);
        return NextResponse.json(
          {
            code: tossData.code || "PAYMENT_CANCEL_FAIL",
            message: tossData.message || "토스페이먼츠 결제 취소 요청이 거부되었습니다.",
          },
          { status: tossRes.status }
        );
      }
    }

    // 5. 성공 시 orders status를 'cancelled', cancelled_at을 now()로 업데이트
    const { error: updateError } = await adminSupabase
      .from("orders")
      .update({
        status: "cancelled",
        cancelled_at: new Date().toISOString(),
      })
      .eq("id", order.id);

    if (updateError) {
      console.error("Orders status update to cancelled error:", updateError);
      return NextResponse.json(
        { error: "주문 상태 업데이트 중 오류가 발생했습니다." },
        { status: 500 }
      );
    }

    // 결제 취소 활동 기록
    await logAdminAction({
      action: "payment_cancelled",
      target_type: "order",
      target_id: String(order.id),
      detail: {
        order_no: order.order_no,
        amount: order.total_price,
        user_id: user.id,
        user_email: user.email,
        cancel_reason: "사용자 요청 (결제 취소)",
      },
    });

    return NextResponse.json({
      success: true,
      orderId: order.order_no,
      amount: order.total_price,
    });
  } catch (err: any) {
    console.error("Cancel payment route handler unexpected error:", err);
    return NextResponse.json(
      { error: err.message || "서버 내부 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
