import { Course } from "./course";

export interface CartItem {
  id: number;
  user_id: string;
  course_id: number;
  created_at: string;
  course?: Course;
}
