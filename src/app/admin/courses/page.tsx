import { Metadata } from "next";
import CourseManagementClient from "@/components/admin/CourseManagementClient";

export const metadata: Metadata = {
  title: "교과목 관리 - 관리자 시스템",
};

export default function AdminCoursesPage() {
  return <CourseManagementClient />;
}
