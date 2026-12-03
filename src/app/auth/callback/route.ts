import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  // 로그인이 이루어지면 메인 페이지 ('/')로 이동
  const next = searchParams.get("next") ?? "/";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      // 데이터베이스 users 테이블에 사용자 정보 동기화 (트리거 보조 또는 직접 저장)
      const { user } = data;
      const avatarUrl =
        user.user_metadata?.avatar_url ||
        user.user_metadata?.picture ||
        null;
      const fullName =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split("@")[0] ||
        "사용자";

      // users 테이블에 upsert
      await supabase.from("users").upsert({
        id: user.id,
        email: user.email,
        raw_user_meta_data: user.user_metadata,
        avatar_url: avatarUrl,
        full_name: fullName,
        updated_at: new Date().toISOString(),
      });

      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // 오류 발생 시 홈 또는 auth 페이지로 리다이렉트
  return NextResponse.redirect(`${origin}/auth?error=auth_failed`);
}
