-- cancel_order(p_order_id) RPC 함수 생성 마이그레이션

CREATE OR REPLACE FUNCTION public.cancel_order(p_order_id BIGINT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_order RECORD;
BEGIN
  -- 1. 로그인 여부 확인
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION '로그인이 필요합니다.';
  END IF;

  -- 2. 대상 주문 조회
  SELECT id, user_id, status INTO v_order
  FROM public.orders
  WHERE id = p_order_id;

  -- 주문 존재 여부 및 권한 확인 (남의 주문 또는 존재하지 않는 주문)
  IF v_order.id IS NULL OR v_order.user_id <> v_user_id THEN
    RAISE EXCEPTION '해당 주문을 찾을 수 없거나 취소 권한이 없습니다.';
  END IF;

  -- 3. 상태 확인 (이미 취소된 주문 여부)
  IF v_order.status = 'cancelled' THEN
    RAISE EXCEPTION '이미 취소된 주문입니다.';
  END IF;

  IF v_order.status <> 'completed' THEN
    RAISE EXCEPTION '신청완료 상태의 주문만 취소할 수 있습니다.';
  END IF;

  -- 4. 상태 변경 및 cancelled_at 기록
  UPDATE public.orders
  SET 
    status = 'cancelled',
    cancelled_at = NOW()
  WHERE id = p_order_id
    AND user_id = v_user_id;

END;
$$;

-- 5. 권한 설정: public 및 anon 권한 회수, authenticated에만 GRANT
REVOKE EXECUTE ON FUNCTION public.cancel_order(BIGINT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.cancel_order(BIGINT) FROM anon;
GRANT EXECUTE ON FUNCTION public.cancel_order(BIGINT) TO authenticated;
