import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { logAdminAction } from "@/lib/adminLogger";

// 메모리 기반 IP별 로그인 시도 제한 (연속 5회 실패 시 5분간 차단)
interface AttemptRecord {
  count: number;
  blockedUntil: number;
}

const loginAttempts = new Map<string, AttemptRecord>();

// HMAC 서명 생성 유틸
function signSession(data: string, secret: string): string {
  const hmac = crypto.createHmac("sha256", secret);
  hmac.update(data);
  const signature = hmac.digest("base64url");
  return `${data}.${signature}`;
}

export async function POST(req: NextRequest) {
  try {
    const { password } = await req.json();

    // 1. 클라이언트 IP 추출
    const forwarded = req.headers.get("x-forwarded-for");
    const ip = forwarded ? forwarded.split(",")[0].trim() : "127.0.0.1";

    const now = Date.now();
    const attempt = loginAttempts.get(ip) || { count: 0, blockedUntil: 0 };

    // 2. 차단 여부 확인 (5분 차단)
    if (attempt.blockedUntil > now) {
      const remainingMinutes = Math.ceil((attempt.blockedUntil - now) / (60 * 1000));
      return NextResponse.json(
        {
          error: `비밀번호를 5회 연속 잘못 입력하여 ${remainingMinutes}분 동안 로그인이 제한됩니다.`,
        },
        { status: 429 }
      );
    }

    if (!password) {
      return NextResponse.json(
        { error: "비밀번호를 입력해 주세요." },
        { status: 400 }
      );
    }

    // 3. process.env.ADMIN_PASSWORD 비교 (timingSafeEqual 사용)
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminPassword) {
      return NextResponse.json(
        { error: "서버에 관리자 비밀번호가 설정되어 있지 않습니다." },
        { status: 500 }
      );
    }

    // 길이를 일정하게 맞추기 위해 SHA256 해시 후 비교
    const inputHash = crypto.createHash("sha256").update(String(password)).digest();
    const actualHash = crypto.createHash("sha256").update(adminPassword).digest();

    const isMatch = crypto.timingSafeEqual(inputHash, actualHash);

    if (!isMatch) {
      const newCount = attempt.count + 1;
      if (newCount >= 5) {
        // 5분 동안 차단
        loginAttempts.set(ip, {
          count: newCount,
          blockedUntil: now + 5 * 60 * 1000,
        });
        await logAdminAction({
          action: "login_failed",
          detail: { reason: "5회 연속 오류로 5분 차단", count: newCount },
          ip,
        });
        return NextResponse.json(
          {
            error: "비밀번호 5회 오류로 인해 5분 동안 로그인이 제한됩니다.",
          },
          { status: 429 }
        );
      } else {
        loginAttempts.set(ip, {
          count: newCount,
          blockedUntil: 0,
        });
        await logAdminAction({
          action: "login_failed",
          detail: { reason: "비밀번호 불일치", remainingAttempts: 5 - newCount },
          ip,
        });
        return NextResponse.json(
          {
            error: `비밀번호가 올바르지 않습니다. (남은 시도: ${5 - newCount}회)`,
          },
          { status: 401 }
        );
      }
    }

    // 4. 인증 성공: 시도 횟수 리셋
    loginAttempts.delete(ip);
    await logAdminAction({
      action: "login_success",
      detail: { message: "관리자 로그인 성공" },
      ip,
    });

    // 5. ADMIN_SESSION_SECRET으로 서명한 admin_session 쿠키 생성 (만료 2시간)
    const secret = process.env.ADMIN_SESSION_SECRET;
    if (!secret) {
      return NextResponse.json(
        { error: "서버에 세션 시크릿이 설정되어 있지 않습니다." },
        { status: 500 }
      );
    }
    const sessionPayload = JSON.stringify({
      role: "admin",
      iat: Math.floor(now / 1000),
      exp: Math.floor(now / 1000) + 2 * 60 * 60, // 2시간
    });
    const payloadBase64 = Buffer.from(sessionPayload).toString("base64url");
    const sessionToken = signSession(payloadBase64, secret);

    const isProduction = process.env.NODE_ENV === "production";

    // 6. 쿠키 설정 및 성공 반환
    const response = NextResponse.json({ success: true, redirectUrl: "/admin" });

    response.cookies.set("admin_session", sessionToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: 2 * 60 * 60, // 2시간
    });

    return response;
  } catch (err: any) {
    console.error("Admin login error:", err);
    return NextResponse.json(
      { error: err.message || "서버 내부 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
