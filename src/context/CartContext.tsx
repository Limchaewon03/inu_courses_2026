"use client";

import React, { createContext, useContext, useEffect, useState, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Course } from "@/types/course";
import { checkScheduleConflict } from "@/utils/schedule";

export interface CartItemWithCourse {
  id?: number;
  course_id: number;
  user_id?: string;
  course: Course;
}

export interface AddToCartResult {
  success: boolean;
  reason?: "need_login" | "already_in_cart" | "schedule_conflict" | "error";
  conflictingCourse?: Course;
  conflictingSlots?: string[];
  message?: string;
}

interface CartContextType {
  cartItems: CartItemWithCourse[];
  loading: boolean;
  itemCount: number;
  totalCredits: number;
  totalPrice: number;
  addToCart: (course: Course) => Promise<AddToCartResult>;
  removeFromCart: (courseId: number) => Promise<boolean>;
  clearCart: () => Promise<boolean>;
  resetCartState: () => void;
  isInCart: (courseId: number) => boolean;
}

const CartContext = createContext<CartContextType>({
  cartItems: [],
  loading: false,
  itemCount: 0,
  totalCredits: 0,
  totalPrice: 0,
  addToCart: async () => ({ success: false }),
  removeFromCart: async () => false,
  clearCart: async () => false,
  resetCartState: () => {},
  isInCart: () => false,
});

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [cartItems, setCartItems] = useState<CartItemWithCourse[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const supabase = createClient();

  // 1. 로그인 상태에 따라 장바구니 불러오기 / 비우기
  useEffect(() => {
    if (!user) {
      setCartItems([]);
      return;
    }

    let isMounted = true;
    async function loadCart() {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("cart_items")
          .select(`
            id,
            course_id,
            user_id,
            course:courses!inner(*)
          `)
          .eq("user_id", user!.id);

        if (error) {
          console.error("Failed to load cart items:", error.message);
        } else if (isMounted && data) {
          const items: CartItemWithCourse[] = data.map((row: any) => ({
            id: row.id,
            course_id: row.course_id,
            user_id: row.user_id,
            course: row.course,
          }));
          setCartItems(items);
        }
      } catch (err) {
        console.error("Cart loading error:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadCart();

    return () => {
      isMounted = false;
    };
  }, [user, supabase]);

  // 2. 합계 통계 계산 (useMemo)
  const itemCount = cartItems.length;

  const totalCredits = useMemo(() => {
    return cartItems.reduce((sum, item) => sum + (item.course?.학점 || 0), 0);
  }, [cartItems]);

  const totalPrice = useMemo(() => {
    return cartItems.reduce((sum, item) => sum + (item.course?.수강가격 || 0), 0);
  }, [cartItems]);

  // 3. isInCart
  const isInCart = (courseId: number) => {
    return cartItems.some((item) => item.course_id === courseId);
  };

  // 4. addToCart (시간표 중복 검사 + 낙관적 업데이트 + 토스트)
  const addToCart = async (course: Course): Promise<AddToCartResult> => {
    if (!user) {
      return {
        success: false,
        reason: "need_login",
        message: "로그인이 필요합니다.",
      };
    }

    if (isInCart(course.순번)) {
      showToast(`'${course.교과목명}' 과목은 이미 장바구니에 담겨있습니다.`, "info");
      return {
        success: false,
        reason: "already_in_cart",
        message: "이미 장바구니에 담긴 과목입니다.",
      };
    }

    // 시간표 겹침 검사
    const targetSchedule = course["시간표(교시)"] || course["시간표(시간)"];
    for (const item of cartItems) {
      const existingSchedule = item.course["시간표(교시)"] || item.course["시간표(시간)"];
      const conflictSlots = checkScheduleConflict(targetSchedule, existingSchedule);

      if (conflictSlots && conflictSlots.length > 0) {
        const errorMsg = `'${item.course.교과목명}' 과목과 시간표(${conflictSlots.join(", ")})가 겹쳐서 담을 수 없습니다.`;
        showToast(errorMsg, "error");
        return {
          success: false,
          reason: "schedule_conflict",
          conflictingCourse: item.course,
          conflictingSlots: conflictSlots,
          message: errorMsg,
        };
      }
    }

    const previousItems = [...cartItems];
    const optimisticItem: CartItemWithCourse = {
      course_id: course.순번,
      user_id: user.id,
      course,
    };

    // 0ms 낙관적 업데이트
    setCartItems((prev) => [...prev, optimisticItem]);
    showToast(`'${course.교과목명}' 과목이 장바구니에 담겼습니다.`, "success");

    try {
      const { data, error } = await supabase
        .from("cart_items")
        .insert({
          user_id: user.id,
          course_id: course.순번,
        })
        .select(`
          id,
          course_id,
          user_id
        `)
        .maybeSingle();

      if (error) {
        throw error;
      }

      if (data) {
        setCartItems((prev) =>
          prev.map((item) =>
            item.course_id === course.순번 ? { ...item, id: data.id } : item
          )
        );
      }
      return { success: true };
    } catch (err: any) {
      console.error("Add to cart error:", err?.message || err?.details || err);
      // 실패 시 원래 상태로 롤백
      setCartItems(previousItems);
      const isBlocked =
        err?.message?.includes("row-level security") ||
        err?.message?.includes("policy") ||
        err?.details?.includes("is_blocked");
      const errorMessage = isBlocked
        ? "이용이 제한된 계정입니다"
        : (err?.message || err?.details || (typeof err === "string" ? err : "오류가 발생했습니다."));
      showToast(isBlocked ? errorMessage : `장바구니 담기 실패: ${errorMessage}`, "error");
      return {
        success: false,
        reason: "error",
        message: errorMessage,
      };
    }
  };

  // 5. removeFromCart (낙관적 업데이트 + 토스트)
  const removeFromCart = async (courseId: number): Promise<boolean> => {
    if (!user) return false;

    const previousItems = [...cartItems];
    const targetItem = cartItems.find((item) => item.course_id === courseId);
    const courseName = targetItem?.course?.교과목명 || "과목";

    // 0ms 낙관적 업데이트
    setCartItems((prev) => prev.filter((item) => item.course_id !== courseId));
    showToast(`'${courseName}' 과목을 장바구니에서 뺐습니다.`, "info");

    try {
      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", user.id)
        .eq("course_id", courseId);

      if (error) {
        throw error;
      }
      return true;
    } catch (err: any) {
      console.error("Remove from cart error:", err);
      setCartItems(previousItems);
      showToast(`장바구니 삭제 실패: ${err.message || "오류가 발생했습니다."}`, "error");
      return false;
    }
  };

  // 6. clearCart (낙관적 업데이트 + 토스트)
  const clearCart = async (): Promise<boolean> => {
    if (!user) return false;

    const previousItems = [...cartItems];
    setCartItems([]);
    showToast("장바구니를 모두 비웠습니다.", "info");

    try {
      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", user.id);

      if (error) {
        throw error;
      }
      return true;
    } catch (err: any) {
      console.error("Clear cart error:", err);
      setCartItems(previousItems);
      showToast(`장바구니 비우기 실패: ${err.message || "오류가 발생했습니다."}`, "error");
      return false;
    }
  };

  // 7. 주문 완료 후 클라이언트 장바구니 상태 즉시 비우기 (토스트/DB요청 없이 로컬 상태만 리셋)
  const resetCartState = () => {
    setCartItems([]);
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        loading,
        itemCount,
        totalCredits,
        totalPrice,
        addToCart,
        removeFromCart,
        clearCart,
        resetCartState,
        isInCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
