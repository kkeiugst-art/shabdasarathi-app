// ============================================================================
// शब्द सारथी 💫 · /api/logout (Clears HttpOnly & UI Cookies)
// ============================================================================
exports.handler = async () => {
  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    multiValueHeaders: {
      "Set-Cookie": [
        "ss_auth=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0",
        "ss_wm=; Path=/; Secure; SameSite=Lax; Max-Age=0"
      ]
    },
    body: JSON.stringify({ status: "logged_out" })
  };
};
