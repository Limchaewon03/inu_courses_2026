import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/adminAuth";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. /admin/:path* 경로 검사
  if (pathname.startsWith("/admin")) {
    const adminSession = request.cookies.get("admin_session")?.value;
    const verified = await verifyAdminSession(adminSession);

    if (!verified) {
      // 쿠키가 없거나, 서명이 틀리거나, 만료되었으면 메인 페이지('/')로 리다이렉트
      const url = request.nextUrl.clone();
      url.pathname = "/";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  // 2. /api/admin/* (단, /api/admin/login 및 /api/admin/logout 제외) 경로 검사
  if (
    pathname.startsWith("/api/admin") &&
    pathname !== "/api/admin/login" &&
    pathname !== "/api/admin/logout"
  ) {
    const adminSession = request.cookies.get("admin_session")?.value;
    const verified = await verifyAdminSession(adminSession);

    if (!verified) {
      return NextResponse.json(
        { error: "관리자 인증 세션이 없거나 유효하지 않습니다." },
        { status: 401 }
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
