import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * 관리자 전용 Supabase 클라이언트 (SUPABASE_SERVICE_ROLE_KEY)
 * RLS를 우회하여 전체 데이터 조회 및 조작이 가능한 서버 전용 클라이언트입니다.
 */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("Supabase admin credentials are missing from environment variables.");
}

export const adminClient = createSupabaseClient(supabaseUrl, serviceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});
