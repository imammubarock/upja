/**
 * ============================================================================
 * CLOUDFLARE WORKER FULL-STACK — PROYEK UPJA TUNAS HARAPAN
 * ============================================================================
 * - Frontend Static Assets : Disajikan dari folder frontend/ (via env.ASSETS)
 * - API Proxy (/api)       : Meneruskan request frontend ke Google Apps Script
 *                            (Code.gs) dengan CORS aman & menyembunyikan URL GAS
 * - 0 Pemakaian Kuota D1   : Tidak memakai kuota tulis/baca D1 Cloudflare
 */

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400"
};

const ALLOWED_ACTIONS = new Set([
  "ping",
  "getInitialAppData",
  "verifyAdminPassword",
  "saveTransaction",
  "updateTransaction",
  "deleteTransaction",
  "saveMasterMachines",
  "saveMasterCategories",
  "saveSettings",
  "saveLoan",
  "updateLoan",
  "deleteLoan",
  "uploadDocument",
  "updateDocument",
  "deleteDocument"
]);

function jsonResp(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS_HEADERS }
  });
}

function isGasConfigured(gasUrl) {
  const u = String(gasUrl || "").trim();
  return u.startsWith("https://script.google.com/macros/s/") && u.endsWith("/exec");
}

async function forwardToGas(env, action, bodyObj = {}) {
  const gasUrl = String(env.GAS_API_URL || "").trim();
  if (!isGasConfigured(gasUrl)) {
    throw new Error("GAS_API_URL pada wrangler.jsonc / Cloudflare Environment Variables belum diisi URL Web App Apps Script (/exec).");
  }
  const sep = gasUrl.includes("?") ? "&" : "?";
  const resp = await fetch(`${gasUrl}${sep}action=${encodeURIComponent(action)}`, {
    method: "POST",
    redirect: "follow",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({
      ...bodyObj,
      action,
      api_key: String(env.UPJA_API_KEY || "")
    })
  });

  const text = await resp.text();
  let parsed = null;
  try {
    parsed = JSON.parse(text);
  } catch (_) {
    throw new Error(`Respons Apps Script tidak valid (HTTP ${resp.status}). Pastikan Web App di-deploy dengan akses 'Anyone / Siapa saja'.`);
  }
  if (!parsed || parsed.status !== "ok") {
    throw new Error((parsed && parsed.message) || `Apps Script error (HTTP ${resp.status})`);
  }
  return parsed.data;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname || "/";
    const isApiPath = pathname === "/api" || pathname.startsWith("/api/");

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    // 1. Sajikan Frontend Static Assets untuk semua request non-/api
    if (!isApiPath && (request.method === "GET" || request.method === "HEAD") && env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    // 2. Endpoint Health Check GET /api
    if (request.method === "GET") {
      const action = String(url.searchParams.get("action") || "ping").trim();
      if (action === "ping") {
        const gasReady = isGasConfigured(env.GAS_API_URL);
        return jsonResp({
          status: "ok",
          data: {
            status: "online",
            engine: "cloudflare-worker-proxy-gas",
            app: env.APP_NAME || "UPJA Tunas Harapan",
            version: env.API_VERSION || "1.0.0-upja-worker",
            gasConfigured: gasReady,
            timestamp: new Date().toISOString()
          }
        });
      }
      if (action === "getInitialAppData") {
        try {
          const data = await forwardToGas(env, "getInitialAppData", {});
          return jsonResp({ status: "ok", data });
        } catch (err) {
          return jsonResp({ status: "error", message: err && err.message ? err.message : String(err) }, 200);
        }
      }
      return jsonResp({ status: "error", message: "Action GET tidak didukung." }, 400);
    }

    // 3. Endpoint REST POST /api?action=...
    if (request.method !== "POST") {
      return jsonResp({ status: "error", message: "Method tidak didukung. Gunakan GET atau POST." }, 405);
    }

    try {
      const rawBody = await request.text();
      let payload = {};
      if (rawBody) {
        try {
          payload = JSON.parse(rawBody);
        } catch (_) {
          return jsonResp({ status: "error", message: "Payload JSON tidak valid." }, 400);
        }
      }

      const action = String(url.searchParams.get("action") || payload.action || "").trim();
      if (!action || !ALLOWED_ACTIONS.has(action)) {
        return jsonResp({ status: "error", message: `Action '${action || "(kosong)"}' tidak diizinkan.` }, 400);
      }

      const data = await forwardToGas(env, action, payload);
      return jsonResp({ status: "ok", data });
    } catch (err) {
      const msg = err && err.message ? err.message : String(err);
      console.error(JSON.stringify({ event: "upja_worker_error", error: msg }));
      return jsonResp({ status: "error", message: msg }, 200);
    }
  }
};
