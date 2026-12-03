import { NextRequest, NextResponse } from "next/server";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export async function POST(req: NextRequest) {
  try {
    const { orderId } = await req.json();

    if (!orderId) {
      return NextResponse.json({ error: "orderId가 필요합니다." }, { status: 400 });
    }

    // 1. 사용자 확인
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

    // 3. 해당 주문이 'pending'인지 확인
    const isNumeric = /^\d+$/.test(orderId);
    let query = adminSupabase.from("orders").select("id, user_id, status");
    if (isNumeric) {
      query = query.or(`id.eq.${orderId},order_no.eq.${orderId}`);
    } else {
      query = query.eq("order_no", orderId);
    }

    const { data: order } = await query.maybeSingle();

    if (order && order.user_id === user.id && order.status === "pending") {
      await adminSupabase
        .from("orders")
        .update({
          status: "failed",
          cancelled_at: new Date().toISOString(),
        })
        .eq("id", order.id);
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Fail route handler error:", err);
    return NextResponse.json(
      { error: err.message || "서버 내부 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
