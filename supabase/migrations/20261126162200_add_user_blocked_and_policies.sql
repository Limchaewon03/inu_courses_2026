-- Migration: Add is_blocked to users and enforce restrictions
-- Date: 2026-11-26

-- 1. Add is_blocked to users table
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT FALSE;

-- Grant permissions according to AGENTS.md
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.users TO anon, authenticated;

-- 2. Update cart_items RLS to prevent blocked users from inserting or updating
DROP POLICY IF EXISTS "Users can insert their own cart items" ON public.cart_items;
CREATE POLICY "Users can insert their own cart items"
  ON public.cart_items
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND NOT EXISTS (
      SELECT 1 FROM public.users
      WHERE public.users.id = auth.uid()
      AND public.users.is_blocked = TRUE
    )
  );

DROP POLICY IF EXISTS "Users can update their own cart items" ON public.cart_items;
CREATE POLICY "Users can update their own cart items"
  ON public.cart_items
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = user_id
    AND NOT EXISTS (
      SELECT 1 FROM public.users
      WHERE public.users.id = auth.uid()
      AND public.users.is_blocked = TRUE
    )
  )
  WITH CHECK (
    auth.uid() = user_id
    AND NOT EXISTS (
      SELECT 1 FROM public.users
      WHERE public.users.id = auth.uid()
      AND public.users.is_blocked = TRUE
    )
  );

-- 3. Update create_order RPC function to block restricted users
CREATE OR REPLACE FUNCTION public.create_order(p_order_name TEXT)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id UUID;
  v_is_blocked BOOLEAN;
  v_total_price INTEGER := 0;
  v_cart_count INTEGER := 0;
  v_order_id UUID;
  v_item RECORD;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION '로그인이 필요합니다.';
  END IF;

  SELECT is_blocked INTO v_is_blocked FROM public.users WHERE id = v_user_id;
  IF v_is_blocked = TRUE THEN
    RAISE EXCEPTION '이용이 제한된 계정입니다.';
  END IF;

  SELECT COUNT(*), COALESCE(SUM(c.price), 0)
  INTO v_cart_count, v_total_price
  FROM public.cart_items ci
  JOIN public.courses c ON c.id = ci.course_id
  WHERE ci.user_id = v_user_id;

  IF v_cart_count = 0 THEN
    RAISE EXCEPTION '장바구니가 비어 있습니다.';
  END IF;

  INSERT INTO public.orders (
    user_id,
    order_name,
    total_price,
    status
  ) VALUES (
    v_user_id,
    p_order_name,
    v_total_price,
    'pending'
  ) RETURNING id INTO v_order_id;

  FOR v_item IN
    SELECT ci.course_id, c.price
    FROM public.cart_items ci
    JOIN public.courses c ON c.id = ci.course_id
    WHERE ci.user_id = v_user_id
  LOOP
    INSERT INTO public.order_items (
      order_id,
      course_id,
      price
    ) VALUES (
      v_order_id,
      v_item.course_id,
      v_item.price
    );
  END LOOP;

  RETURN json_build_object(
    'orderId', v_order_id,
    'totalPrice', v_total_price,
    'orderName', p_order_name
  );
END;
$$;
