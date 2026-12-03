import React from "react";
import { adminClient } from "@/lib/supabase/admin";
import { Users, CreditCard, BookOpen, ShoppingCart } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  // adminClient로 핵심 현황 수치 병렬 조회
  const [
    { count: userCount },
    { count: orderCount },
    { count: courseCount },
    { count: cartItemCount },
  ] = await Promise.all([
    adminClient.from("users").select("id", { count: "exact", head: true }),
    adminClient.from("orders").select("id", { count: "exact", head: true }),
    adminClient.from("courses").select("순번", { count: "exact", head: true }),
    adminClient.from("cart_items").select("id", { count: "exact", head: true }),
  ]);

  const cards = [
    {
      title: "총 회원 수",
      value: `${userCount || 0}명`,
      icon: Users,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      title: "총 주문 건수",
      value: `${orderCount || 0}건`,
      icon: CreditCard,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      title: "등록 교과목 수",
      value: `${courseCount || 0}개`,
      icon: BookOpen,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
    {
      title: "장바구니 담김 수",
      value: `${cartItemCount || 0}개`,
      icon: ShoppingCart,
      color: "text-violet-600",
      bg: "bg-violet-50",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-zinc-900 tracking-tight">
          관리자 대시보드
        </h1>
        <p className="text-xs text-zinc-500 mt-1 font-medium">
          INU 기초교육원 수강신청 시스템의 전반적인 운영 지표를 확인합니다.
        </p>
      </div>

      {/* 요약 통계 카드 그리드 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="bg-white rounded-3xl p-6 border border-zinc-200/80 shadow-xs flex items-center justify-between"
            >
              <div>
                <span className="text-xs font-bold text-zinc-400 block mb-1">
                  {card.title}
                </span>
                <span className="text-2xl font-black text-zinc-900 tracking-tight">
                  {card.value}
                </span>
              </div>
              <div
                className={`w-12 h-12 rounded-2xl ${card.bg} ${card.color} flex items-center justify-center font-bold`}
              >
                <Icon className="w-6 h-6" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
