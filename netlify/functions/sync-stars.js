// ============================================================================
// शब्द सारथी 💫 · /api/sync-stars (Cloud Star Sync to Google Sheet Column J)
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
  } catch (_e) {
    return null;
  }
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ status: "error", message: "Method Not Allowed" }) };
  }

  const GAS_URL = process.env.GAS_URL || "https://script.google.com/macros/s/AKfycbyALnk-Zt2XxSR764HKka_u-F17vwE_D9yUUB8YiWaCCbNqNWx85UbmAZlu6ycEam-3eQ/exec";
  const GAS_SECRET = process.env.GAS_SECRET || "SS_KALAM_2026_SUPER_SECRET_KEY_99";
  const AUTH_SECRET = process.env.AUTH_SECRET || "SS_KALAM_EDGE_HMAC_2026_SECURE_KEY_778899";

  const cookies = parseCookies(event.headers && (event.headers.cookie || event.headers.Cookie));
  const payload = verifyToken(cookies.ss_auth, AUTH_SECRET || "");

  if (!payload || !payload.m || !payload.s) {
    return {
      statusCode: 401,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "unauthenticated", message: "कृपया लॉगिन करा." })
    };
  }

  if (payload.exp && Date.now() > Number(payload.exp)) {
    return {
      statusCode: 401,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "expired", message: "⏳ तुमची बॅच मुदत संपली आहे!" })
    };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const starsObj = body.stars && typeof body.stars === "object" ? body.stars : {};
    const starsStr = JSON.stringify(starsObj);

    if (starsStr.length > 48000) {
      return {
        statusCode: 400,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "error", message: "Stars डेटा मर्यादेपेक्षा मोठा आहे." })
      };
    }

    const gasRes = await fetch(GAS_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        secret: GAS_SECRET,
        action: "save_stars",
        mobile: payload.m,
        sessionId: payload.s,
        starsData: starsStr
      })
    });

    const result = await gasRes.json();
    if (result.status !== "saved") {
      return {
        statusCode: 401,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: result.status || "error", message: result.message || "सिंक अयशस्वी." })
      };
    }

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "saved" })
    };
  } catch (_err) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "error", message: "क्लाउड सिंक करताना अडचण आली." })
    };
  }
};
