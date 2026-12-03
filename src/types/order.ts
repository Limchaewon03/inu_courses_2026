import { Course } from "./course";

export interface OrderItem {
  id: number;
  order_id: number;
  course_id: number;
  교과목명: string | null;
  담당교수: string | null;
  이수구분: string | null;
  이수영역: string | null;
  시간표: string | null;
  학점: number | null;
  수강가격: number | null;
  course?: Course | null;
}

export interface Order {
  id: number;
  order_no: string;
  user_id: string;
  status: "pending" | "completed" | "cancelled" | "failed";
  total_courses: number;
  total_credits: number;
  total_price: number;
  created_at: string;
  cancelled_at: string | null;
  payment_key?: string | null;
  order_name?: string | null;
  payment_method?: string | null;
  paid_at?: string | null;
  order_items?: OrderItem[];
}
