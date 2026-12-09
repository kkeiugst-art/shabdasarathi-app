// ============================================================================
// शब्द सारथी 💫 · /api/check-session (Single-Device & Live Expiry Check)
// ============================================================================
const crypto = require("crypto");

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  cookieHeader.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx > -1) {
      out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
    }
  });
  return out;
}

function verifyToken(token, secret) {
  if (!token || !token.includes(".")) return null;
  const [payloadB64, sig] = token.split(".");
  const expectedSig = crypto.createHmac("sha256", secret).update(payloadB64).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
  } catch (e) {
    return null;
  }
}

const CLEAR_COOKIES = [
  "ss_auth=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0",
  "ss_wm=; Path=/; Secure; SameSite=Lax; Max-Age=0"
];

exports.handler = async (event) => {
  const GAS_URL = process.env.GAS_URL || "https://script.google.com/macros/s/AKfycbyALnk-Zt2XxSR764HKka_u-F17vwE_D9yUUB8YiWaCCbNqNWx85UbmAZlu6ycEam-3eQ/exec";
  const GAS_SECRET = process.env.GAS_SECRET || "SS_KALAM_2026_SUPER_SECRET_KEY_99";
  const AUTH_SECRET = process.env.AUTH_SECRET || "SS_KALAM_EDGE_HMAC_2026_SECURE_KEY_778899";

  const cookies = parseCookies(event.headers && (event.headers.cookie || event.headers.Cookie));
  const payload = verifyToken(cookies.ss_auth, AUTH_SECRET || "");

  if (!payload || !payload.m || !payload.s) {
    return {
      statusCode: 401,
      headers: { "Content-Type": "application/json" },
      multiValueHeaders: { "Set-Cookie": CLEAR_COOKIES },
      body: JSON.stringify({ status: "unauthenticated", message: "कृपया लॉगिन करा." })
    };
  }

  if (payload.exp && Date.now() > Number(payload.exp)) {
    return {
      statusCode: 401,
      headers: { "Content-Type": "application/json" },
      multiValueHeaders: { "Set-Cookie": CLEAR_COOKIES },
      body: JSON.stringify({ status: "expired", message: "⏳ तुमची बॅच मुदत संपली आहे!" })
    };
  }

  // Verify live sessionId & active status against Google Sheet
  try {
    const gasRes = await fetch(GAS_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        secret: GAS_SECRET,
        action: "check_status",
        mobile: payload.m,
        sessionId: payload.s
      })
    });
    const result = await gasRes.json();

    if (result.status !== "active") {
      return {
        statusCode: 401,
        headers: { "Content-Type": "application/json" },
        multiValueHeaders: { "Set-Cookie": CLEAR_COOKIES },
        body: JSON.stringify({
          status: result.status || "kicked",
          message: result.message || "🚨 सुरक्षा अलर्ट: तुमचे सत्र बंद करण्यात आले आहे!"
        })
      };
    }

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "active", name: result.name || payload.n || "" })
    };
  } catch (err) {
    // जर Google Sheet तात्पुरती स्लो असेल, तर वैध क्रिप्टोग्राफिक कुकीवर अभ्यास चालू ठेवू द्या
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "active", fallback: true })
    };
  }
};
