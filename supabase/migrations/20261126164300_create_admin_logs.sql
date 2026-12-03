-- Migration: Create admin_logs table
-- Date: 2026-11-26

CREATE TABLE IF NOT EXISTS public.admin_logs (
  id BIGSERIAL PRIMARY KEY,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  detail JSONB,
  ip TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS 활성화
ALTER TABLE public.admin_logs ENABLE ROW LEVEL SECURITY;

-- anon과 authenticated에는 아무 권한도 주지 마. service role로만 쓰고 읽어.
REVOKE ALL ON TABLE public.admin_logs FROM anon, authenticated;
