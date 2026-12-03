-- create_order() RPC 함수 생성 마이그레이션

CREATE OR REPLACE FUNCTION public.create_order()
RETURNS TABLE (
  order_id BIGINT,
  order_no TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_cart_count INT;
  v_total_credits NUMERIC;
  v_total_price BIGINT;
  v_order_no TEXT;
  v_order_id BIGINT;
  v_duplicate_course_name TEXT;
  v_today_str TEXT;
  v_seq_num INT;
BEGIN
  -- 1. 로그인 여부 확인 (auth.uid())
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION '로그인이 필요합니다.';
  END IF;

  -- 2. 장바구니 확인
  SELECT COUNT(*) INTO v_cart_count
  FROM public.cart_items
  WHERE user_id = v_user_id;

  IF v_cart_count IS NULL OR v_cart_count = 0 THEN
    RAISE EXCEPTION '장바구니가 비어 있습니다.';
  END IF;

  -- 3. 이미 신청 완료(completed)된 주문에 같은 과목이 있는지 확인
  SELECT c."교과목명" INTO v_duplicate_course_name
  FROM public.cart_items ci
  JOIN public.courses c ON ci.course_id = c."순번"
  WHERE ci.user_id = v_user_id
    AND EXISTS (
      SELECT 1 
      FROM public.order_items oi
      JOIN public.orders o ON oi.order_id = o.id
      WHERE o.user_id = v_user_id
        AND o.status = 'completed'
        AND oi.course_id = ci.course_id
    )
  LIMIT 1;

  IF v_duplicate_course_name IS NOT NULL THEN
    RAISE EXCEPTION '이미 신청한 과목: %', v_duplicate_course_name;
  END IF;

  -- 4. DB 기준 합계 계산 (과목 수, 학점, 수강가격)
  SELECT 
    COUNT(*),
    COALESCE(SUM(c."학점"), 0),
    COALESCE(SUM(COALESCE(c."수강가격", 100000)), 0)
  INTO 
    v_cart_count,
    v_total_credits,
    v_total_price
  FROM public.cart_items ci
  JOIN public.courses c ON ci.course_id = c."순번"
  WHERE ci.user_id = v_user_id;

  -- 5. 고유 주문번호(order_no) 생성 (형식: INU-YYYYMMDD-0001)
  v_today_str := to_char(NOW() AT TIME ZONE 'Asia/Seoul', 'YYYYMMDD');
  
  -- 오늘 날짜 기준 기존 주문 건수 + 1
  SELECT COUNT(*) + 1 INTO v_seq_num
  FROM public.orders
  WHERE order_no LIKE 'INU-' || v_today_str || '-%';

  v_order_no := 'INU-' || v_today_str || '-' || lpad(v_seq_num::TEXT, 4, '0');

  -- 만에 하나 중복 방지 루프
  WHILE EXISTS (SELECT 1 FROM public.orders WHERE orders.order_no = v_order_no) LOOP
    v_seq_num := v_seq_num + 1;
    v_order_no := 'INU-' || v_today_str || '-' || lpad(v_seq_num::TEXT, 4, '0');
  END LOOP;

  -- 6. orders 레코드 생성
  INSERT INTO public.orders (
    order_no,
    user_id,
    status,
    total_courses,
    total_credits,
    total_price,
    created_at
  ) VALUES (
    v_order_no,
    v_user_id,
    'completed',
    v_cart_count,
    v_total_credits,
    v_total_price,
    NOW()
  )
  RETURNING id INTO v_order_id;

  -- 7. order_items 스냅샷 데이터 생성
  INSERT INTO public.order_items (
    order_id,
    course_id,
    "교과목명",
    "담당교수",
    "이수구분",
    "이수영역",
    "시간표",
    "학점",
    "수강가격"
  )
  SELECT 
    v_order_id,
    ci.course_id,
    c."교과목명",
    c."담당교수",
    c."이수구분",
    c."이수영역",
    COALESCE(c."시간표(교시)", c."시간표(시간)"),
    c."학점",
    COALESCE(c."수강가격", 100000)
  FROM public.cart_items ci
  JOIN public.courses c ON ci.course_id = c."순번"
  WHERE ci.user_id = v_user_id;

  -- 8. 사용자의 cart_items 전체 삭제
  DELETE FROM public.cart_items
  WHERE user_id = v_user_id;

  -- 9. 새로 생성된 order_id와 order_no 반환
  RETURN QUERY SELECT v_order_id, v_order_no;
END;
$$;

-- 10. 권한 설정: public 및 anon 권한 회수 후 authenticated에만 GRANT
REVOKE EXECUTE ON FUNCTION public.create_order() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_order() FROM anon;
GRANT EXECUTE ON FUNCTION public.create_order() TO authenticated;
