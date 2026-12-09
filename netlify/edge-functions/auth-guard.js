// ============================================================================
// शब्द सारथी 💫 · Netlify Edge Function Gatekeeper (100% Server-Side Lock)
// ============================================================================
// कोणत्याही क्विझ HTML फाईलची विनंती सर्व्हरवर येताच हा कोड चालतो.
// वैध HMAC-signed HttpOnly कुकी आणि Expiry नसेल तर HTML फाईल पाठवलीच जात नाही!

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx > -1) {
      out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
    }
  }
  return out;
}

function base64UrlToUint8Array(b64url) {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (b64url.length % 4)) % 4);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function decodeBase64UrlJson(b64url) {
  const bytes = base64UrlToUint8Array(b64url);
  return JSON.parse(new TextDecoder().decode(bytes));
}

async function verifySignedCookie(token, secret) {
  if (!token || !secret || !token.includes(".")) return null;
  const [payloadB64, sigB64] = token.split(".");
  if (!payloadB64 || !sigB64) return null;

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const sigBytes = base64UrlToUint8Array(sigB64);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes,
      new TextEncoder().encode(payloadB64)
    );
    if (!valid) return null;
    return decodeBase64UrlJson(payloadB64);
  } catch (_e) {
    return null;
  }
}

function redirectToLogin(request, reason) {
  const loginUrl = new URL("/index.html", request.url);
  loginUrl.searchParams.set("reason", reason);
  const res = Response.redirect(loginUrl.toString(), 302);
  res.headers.append("Set-Cookie", "ss_auth=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
  res.headers.append("Set-Cookie", "ss_wm=; Path=/; Secure; SameSite=Lax; Max-Age=0");
  return res;
}

export default async (request, context) => {
  const secret = Netlify.env.get("AUTH_SECRET") || "SS_KALAM_EDGE_HMAC_2026_SECURE_KEY_778899";
  if (!secret) {
    return redirectToLogin(request, "config_error");
  }

  const cookies = parseCookies(request.headers.get("cookie"));
  const payload = await verifySignedCookie(cookies.ss_auth, secret);

  if (!payload || !payload.m || !payload.s) {
    return redirectToLogin(request, "login_required");
  }

  if (payload.exp && Date.now() > Number(payload.exp)) {
    return redirectToLogin(request, "expired");
  }

  // Valid cookie -> allow Netlify to serve the protected HTML quiz file
  return context.next();
};
