import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getRandomSectionCourses } from "@/lib/courses";
import OrdersClient from "@/components/OrdersClient";
import { Order } from "@/types/order";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const supabase = await createClient();

  // 1. 서버 측 로그인 사용자 검증 (비로그인 시 메인 페이지로 redirect)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  // 2. 로그인 사용자의 orders 및 order_items 함께 조회 (RLS 적용)
  const { data: ordersData, error: ordersError } = await supabase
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
      payment_method,
      paid_at,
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
    `)
    .order("created_at", { ascending: false });

  if (ordersError) {
    console.error("Failed to fetch orders:", ordersError.message);
  }

  // 3. 교과목 상세 팝업 오픈을 위한 allCourses 조회
  const { allCourses } = await getRandomSectionCourses();

  const orders = (ordersData as unknown as Order[]) || [];

  return (
    <OrdersClient
      initialOrders={orders}
      allCourses={allCourses}
    />
  );
}
