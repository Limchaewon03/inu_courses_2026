import React from "react";
import CourseCatalog from "@/components/CourseCatalog";
import { getRandomSectionCourses } from "@/lib/courses";

export default async function Home() {
  const { allCourses, basicCourses, coreCourses, advancedCourses } =
    await getRandomSectionCourses();

  return (
    <CourseCatalog
      allCourses={allCourses}
      basicCourses={basicCourses}
      coreCourses={coreCourses}
      advancedCourses={advancedCourses}
    />
  );
}
