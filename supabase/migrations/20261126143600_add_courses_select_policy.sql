-- courses 테이블에 대한 SELECT Policy 추가 (누구나 교과목 목록 조회 가능)
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access to courses" ON public.courses;
CREATE POLICY "Allow public read access to courses"
  ON public.courses
  FOR SELECT
  TO public
  USING (true);
