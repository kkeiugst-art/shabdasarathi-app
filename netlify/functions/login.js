// ============================================================================
// शब्द सारथी 💫 · /api/login v2 (With Cloud Star Auto-Restore)
// ============================================================================
const crypto = require("crypto");

function signToken(payloadObj, secret) {
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payloadB64).digest("base64url");
  return `${payloadB64}.${sig}`;
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ status: "error", message: "Method Not Allowed" }) };
  }

  const GAS_URL = process.env.GAS_URL || "https://script.google.com/macros/s/AKfycbyALnk-Zt2XxSR764HKka_u-F17vwE_D9yUUB8YiWaCCbNqNWx85UbmAZlu6ycEam-3eQ/exec";
  const GAS_SECRET = process.env.GAS_SECRET || "SS_KALAM_2026_SUPER_SECRET_KEY_99";
  const AUTH_SECRET = process.env.AUTH_SECRET || "SS_KALAM_EDGE_HMAC_2026_SECURE_KEY_778899";

  if (!GAS_URL || !GAS_SECRET || !AUTH_SECRET) {
    return {
      statusCode: 500,
      body: JSON.stringify({ status: "error", message: "सर्व्हर सेटिंग अपूर्ण आहे (ENV missing)." })
    };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const mobile = String(body.mobile || "").trim();
    const pin = String(body.pin || "").trim();

    if (!mobile || !pin) {
      return {
        statusCode: 400,
        body: JSON.stringify({ status: "error", message: "❌ मोबाईल नंबर आणि ४-अंकी PIN दोन्ही टाका!" })
      };
    }

    const gasRes = await fetch(GAS_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        secret: GAS_SECRET,
        action: "login",
        mobile,
        pin
      })
    });

    const result = await gasRes.json();

    if (result.status !== "success") {
      return {
        statusCode: 401,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: result.status || "error", message: result.message || "❌ लॉगिन अयशस्वी!" })
      };
    }

    const tokenPayload = {
      m: result.mobile,
      s: result.sessionId,
      exp: Number(result.expiryMs),
      n: result.name || ""
    };
    const signedCookieVal = signToken(tokenPayload, AUTH_SECRET);
    const maxAgeSec = Math.max(60, Math.floor((Number(result.expiryMs) - Date.now()) / 1000));

    const masked = result.mobile.slice(0, 2) + "XXXXXX" + result.mobile.slice(-2);
    const wmPayload = encodeURIComponent(JSON.stringify({
      m: masked,
      n: result.name || "",
      exp: result.expiryDate || ""
    }));

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      multiValueHeaders: {
        "Set-Cookie": [
          `ss_auth=${signedCookieVal}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSec}`,
          `ss_wm=${wmPayload}; Path=/; Secure; SameSite=Lax; Max-Age=${maxAgeSec}`
        ]
      },
      body: JSON.stringify({
        status: "success",
        name: result.name || "",
        months: result.months,
        expiryDate: result.expiryDate,
        starsData: result.starsData || ""
      })
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "error", message: "❌ सर्व्हरशी संपर्क होऊ शकला नाही. पुन्हा प्रयत्न करा." })
    };
  }
};
