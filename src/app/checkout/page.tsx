import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import CheckoutClient from "@/components/CheckoutClient";
import { Order } from "@/types/order";

export const dynamic = "force-dynamic";

interface CheckoutPageProps {
  searchParams: Promise<{ orderId?: string }>;
}

export default async function CheckoutPage({ searchParams }: CheckoutPageProps) {
  const { orderId } = await searchParams;

  // 1. 서버 측 로그인 사용자 검증 (미로그인 시 메인 페이지로 redirect)
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  if (!orderId) {
    redirect("/orders");
  }

  // 2. URL의 orderId(orders.order_no 또는 orders.id)로 orders 및 order_items 조회
  // 사용자가 URL로 넘긴 값이 숫자 ID일 수도 있고 INU-YYYYMMDD-XXXX 형태일 수도 있으므로 둘 다 확인
  const isNumeric = /^\d+$/.test(orderId);

  let query = supabase
    .from("orders")
    .select(`
      id,
      order_no,
      user_id,
      status,
      total_courses,
      total_credits,
      total_price,
      order_name,
      created_at,
      cancelled_at,
      order_items (
        id,
        order_id,
        course_id,
        교과목명,
        담당교수,
        이수구분,
        이수영역,
        시간표,
        학점,
        수강가격
      )
    `);

  if (isNumeric) {
    query = query.or(`id.eq.${orderId},order_no.eq.${orderId}`);
  } else {
    query = query.eq("order_no", orderId);
  }

  const { data: rawData, error } = await query.maybeSingle();
  const orderData = rawData as unknown as Order | null;

  // 3. 내 주문이 아니거나(RLS 자동 차단 포함), 데이터가 없거나, status가 'pending'이 아니면 /orders로 redirect
  if (error || !orderData || orderData.user_id !== user.id || orderData.status !== "pending") {
    redirect("/orders");
  }

  const order = orderData;

  return (
    <CheckoutClient
      order={order}
      user={{
        id: user.id,
        email: user.email || "",
        name:
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          user.email?.split("@")[0] ||
          "수강생",
      }}
    />
  );
}
