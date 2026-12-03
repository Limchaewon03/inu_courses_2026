export interface AdminSessionData {
  role: string;
  iat: number;
  exp: number;
}

// Web Crypto API 기반 HMAC-SHA256 서명 (Node.js & Edge Runtime 모두 호환)
async function getHmacSha256Signature(dataBase64: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyData,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signatureBuffer = await crypto.subtle.sign(
    "HMAC",
    cryptoKey,
    encoder.encode(dataBase64)
  );

  // base64url 변환
  const uint8 = new Uint8Array(signatureBuffer);
  let binary = "";
  for (let i = 0; i < uint8.byteLength; i++) {
    binary += String.fromCharCode(uint8[i]);
  }
  const base64 = btoa(binary);
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * admin_session 토큰 생성 (Edge & Node 호환)
 */
export async function createAdminSessionToken(payload: AdminSessionData): Promise<string> {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) {
    throw new Error("ADMIN_SESSION_SECRET is not configured");
  }
  const jsonStr = JSON.stringify(payload);
  const dataBase64 = btoa(unescape(encodeURIComponent(jsonStr)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  const signature = await getHmacSha256Signature(dataBase64, secret);
  return `${dataBase64}.${signature}`;
}

/**
 * admin_session 쿠키 서명 및 만료 검증 (Edge & Node 호환)
 */
export async function verifyAdminSession(token?: string | null): Promise<AdminSessionData | null> {
  if (!token) return null;

  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) {
    throw new Error("ADMIN_SESSION_SECRET is not configured");
  }
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [dataBase64, signature] = parts;

  // 서명 계산 및 비교
  const expectedSignature = await getHmacSha256Signature(dataBase64, secret);

  if (signature !== expectedSignature) {
    return null;
  }

  try {
    // base64url 디코딩
    let base64 = dataBase64.replace(/-/g, "+").replace(/_/g, "/");
    while (base64.length % 4) {
      base64 += "=";
    }
    const jsonStr = decodeURIComponent(escape(atob(base64)));
    const data = JSON.parse(jsonStr) as AdminSessionData;

    // 만료 시간 검증
    const now = Math.floor(Date.now() / 1000);
    if (data.exp && data.exp < now) {
      return null;
    }

    if (data.role !== "admin") {
      return null;
    }

    return data;
  } catch {
    return null;
  }
}
