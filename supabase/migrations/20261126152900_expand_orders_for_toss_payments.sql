-- orders 테이블 확장 마이그레이션 (토스페이먼츠 연동 지원)

-- 1. status 제약조건 및 기본값 변경 ('pending', 'completed', 'cancelled', 'failed')
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE public.orders ADD CONSTRAINT orders_status_check 
  CHECK (status IN ('pending', 'completed', 'cancelled', 'failed'));
ALTER TABLE public.orders ALTER COLUMN status SET DEFAULT 'pending';

-- 2. 토스페이먼츠 연동을 위한 신규 컬럼 추가
-- payment_key (text, unique, null 허용)
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_key TEXT NULL;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'orders_payment_key_key'
  ) THEN
    ALTER TABLE public.orders ADD CONSTRAINT orders_payment_key_key UNIQUE (payment_key);
  END IF;
END $$;

-- order_name (text, null 허용) : 결제창에 표시할 주문명 (예: 'AI시대의글쓰기이론과실제 외 1건')
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS order_name TEXT NULL;

-- payment_method (text, null 허용) : 카드, 간편결제 등 결제수단
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_method TEXT NULL;

-- paid_at (timestamptz, null 허용) : 결제 승인 시각
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ NULL;

-- cancelled_at (timestamptz, null 허용) : 결제 취소 시각 (기존 존재 확인)
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ NULL;

-- 3. AGENTS.md 규칙: 명시적 GRANT 권한 유지
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.orders TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- ※ status, payment_key, paid_at 등의 승인 변경은 클라이언트 정책을 추가하지 않고,
--    서버 Route Handler에서 SUPABASE_SERVICE_ROLE_KEY를 통하여 안전하게 처리합니다.
