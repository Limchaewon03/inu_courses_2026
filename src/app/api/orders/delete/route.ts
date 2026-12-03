import { NextRequest, NextResponse } from "next/server";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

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
      .select("id, user_id, status")
      .eq("id", orderId)
      .maybeSingle();

    if (orderError || !order) {
      return NextResponse.json({ error: "해당 주문을 찾을 수 없습니다." }, { status: 404 });
    }

    if (order.user_id !== user.id) {
      return NextResponse.json({ error: "본인의 주문만 삭제할 수 있습니다." }, { status: 403 });
    }

    // 결제 완료('completed')된 주문은 삭제 불가 (오직 취소/환불로만 처리)
    if (order.status === "completed") {
      return NextResponse.json(
        { error: "결제 완료된 주문은 삭제할 수 없습니다. 결제 취소를 진행해주세요." },
        { status: 400 }
      );
    }

    // 4. 'cancelled' 또는 'failed' 주문 삭제
    const { error: deleteError } = await adminSupabase
      .from("orders")
      .delete()
      .eq("id", order.id);

    if (deleteError) {
      console.error("Order delete error:", deleteError);
      return NextResponse.json({ error: "주문 삭제에 실패했습니다." }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Delete order route handler error:", err);
    return NextResponse.json(
      { error: err.message || "서버 내부 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
