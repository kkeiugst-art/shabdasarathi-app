// ============================================================================
// शब्द सारथी 💫 · Central Quiz UI Guard v2 (15-Min Check + Cloud Star Sync)
// ============================================================================
(function () {
  function getCookie(name) {
    const parts = document.cookie.split(";");
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i].trim();
      if (p.startsWith(name + "=")) return p.slice(name.length + 1);
    }
    return "";
  }

  // 1. Check UI session cookie immediately
  const rawWm = getCookie("ss_wm");
  if (!rawWm) {
    window.location.replace("../index.html?reason=login_required");
    throw new Error("Unauthorized access blocked.");
  }

  let studentInfo = { m: "Protected", n: "", exp: "" };
  try {
    studentInfo = JSON.parse(decodeURIComponent(rawWm));
  } catch (_e) {}

  // 2. Live Single-Device & Active Status Check (15 Minutes = 900000ms -> Free Tier Safe!)
  async function verifyLiveSession() {
    if (document.hidden) return;
    try {
      const res = await fetch("/api/check-session", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store"
      });
      const data = await res.json();
      if (data.status !== "active") {
        alert(data.message || "🚨 सुरक्षा अलर्ट: तुमचे खाते ब्लॉक झाले आहे किंवा दुसऱ्या डिव्हाइसवर लॉगिन झाले आहे!");
        window.location.replace("../index.html?reason=" + encodeURIComponent(data.status || "kicked"));
      }
    } catch (_e) {
      // तात्पुरती नेटवर्क अडचण असल्यास अभ्यास थांबवू नका
    }
  }

  verifyLiveSession();
  setInterval(verifyLiveSession, 900000); // दर १५ मिनिटांनी तपासणी (फ्री लिमिट सुरक्षित)

  // 3. Smart Cloud Star Sync (फक्त बदल झाला असेल तरच सेव्ह होते — ० वाया गेलेले API Calls!)
  function collectAllStars() {
    const out = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !/star/i.test(k)) continue;
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            out[k] = parsed;
          }
        } catch (_e) {}
      }
    } catch (_e) {}
    return out;
  }

  function syncStarsIfChanged() {
    try {
      const starsObj = collectAllStars();
      const payloadStr = JSON.stringify({ stars: starsObj });
      const lastSynced = sessionStorage.getItem("ss_last_synced_stars") || "";
      if (payloadStr === lastSynced) return; // काहीच नवीन बदल नाही -> कॉल वाचला!

      sessionStorage.setItem("ss_last_synced_stars", payloadStr);
      if (navigator.sendBeacon) {
        const blob = new Blob([payloadStr], { type: "text/plain;charset=UTF-8" });
        navigator.sendBeacon("/api/sync-stars", blob);
      } else {
        fetch("/api/sync-stars", {
          method: "POST",
          credentials: "same-origin",
          keepalive: true,
          headers: { "Content-Type": "application/json" },
          body: payloadStr
        }).catch(() => {});
      }
    } catch (_e) {}
  }

  // Sync automatically when student switches tab, closes page, or clicks Dashboard
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) syncStarsIfChanged();
  });
  window.addEventListener("pagehide", syncStarsIfChanged);

  // 4. Dynamic Anti-Piracy Student Watermark Overlay
  function injectWatermark() {
    if (document.getElementById("ss-dynamic-watermark")) return;
    const label = `© शब्दसारथी 💫 · ${studentInfo.m}${studentInfo.n ? " · " + studentInfo.n : ""}`;
    const wm = document.createElement("div");
    wm.id = "ss-dynamic-watermark";
    wm.setAttribute("aria-hidden", "true");
    wm.style.cssText = [
      "position:fixed",
      "inset:0",
      "pointer-events:none",
      "z-index:9999",
      "overflow:hidden",
      "opacity:0.065",
      "display:flex",
      "flex-wrap:wrap",
      "align-content:space-around",
      "justify-content:space-around",
      "transform:rotate(-24deg) scale(1.25)",
      "font-family:'Plus Jakarta Sans','Noto Sans Devanagari',sans-serif",
      "font-weight:800",
      "font-size:15px",
      "color:#0f172a",
      "user-select:none",
      "-webkit-user-select:none"
    ].join(";");

    const tiles = Array.from({ length: 18 }, () =>
      `<span style="padding:28px 36px;white-space:nowrap">${label}</span>`
    ).join("");
    wm.innerHTML = tiles;
    document.body.appendChild(wm);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", injectWatermark);
  } else {
    injectWatermark();
  }

  // 5. Anti-Copy & DevTools Deterrence
  document.addEventListener("contextmenu", (e) => e.preventDefault());
  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    const inInput = tag === "INPUT" || tag === "TEXTAREA";
    if (
      e.key === "F12" ||
      (e.ctrlKey && e.shiftKey && ["I", "i", "J", "j", "C", "c"].includes(e.key)) ||
      (e.ctrlKey && ["U", "u", "S", "s", "P", "p"].includes(e.key)) ||
      (!inInput && e.ctrlKey && ["C", "c"].includes(e.key))
    ) {
      e.preventDefault();
      return false;
    }
  });
})();
