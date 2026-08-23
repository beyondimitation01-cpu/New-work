(() => {
  "use strict";
  if (globalThis.__ultraxSecureMessageRouter) return;
  globalThis.__ultraxSecureMessageRouter = true;

  const BASE_URL = "https://hzlajptzsscmzjblodgb.supabase.co/functions/v1";
  const first = (...values) => values.map((value) => String(value || "").trim()).find(Boolean) || "";
  const getStorage = () => new Promise((resolve) => chrome.storage.local.get(null, (data) => resolve(data || {})));
  const setStorage = (data) => new Promise((resolve) => chrome.storage.local.set(data, resolve));

  const normalizeMethod = (value) => ({
    m0: "visual_edit", m1: "visual_edit", seo_fix: "visual_edit",
    m2: "fix_error", ultrax_global: "fix_error",
    m3: "ultrax_ilimited", m4: "ultrax_ilimited",
  }[value] || (["visual_edit", "fix_error", "ultrax_ilimited"].includes(value) ? value : "visual_edit"));
  const routeFor = (method) => ({ visual_edit: "0", fix_error: "2", ultrax_ilimited: "3" }[normalizeMethod(method)] || "0");
  const labelFor = (method) => method === "fix_error"
    ? "UltraX 3 - Global"
    : method === "ultrax_ilimited" ? "UltraX - ILIMITED" : "UltraX Mode";

  function headersFor(stored) {
    const manifest = chrome.runtime.getManifest();
    const license = first(stored.license_key, stored.license_id);
    const device = first(stored.device_id);
    return {
      "Content-Type": "application/json",
      "x-extension-id": chrome.runtime.id,
      "x-extension-name": "UltraX Pro",
      "x-extension-version": first(manifest.version_name, manifest.version),
      ...(license ? { "x-ultrax-license-key": license } : {}),
      ...(device ? { "x-ultrax-device-id": device } : {}),
    };
  }

  async function recoverLovableContext() {
    const stored = await getStorage();
    const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    const tab = tabs.find((item) => /https:\/\/([^.]+\.)?lovable\.dev\//i.test(item.url || ""));
    if (!tab?.id) return stored;

    const execution = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      world: "MAIN",
      func: () => {
        const projectId = location.href.match(/\/projects\/([0-9a-f-]{36})/i)?.[1] || "";
        const tokens = [];
        const collect = (storage) => {
          try {
            for (let index = 0; index < storage.length; index += 1) {
              const value = String(storage.getItem(storage.key(index)) || "");
              tokens.push(...(value.match(/[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/g) || []));
            }
          } catch (_) {}
        };
        const decode = (token) => {
          try {
            const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
            return JSON.parse(atob(part.padEnd(part.length + (4 - part.length % 4) % 4, "=")));
          } catch (_) { return {}; }
        };
        collect(localStorage);
        collect(sessionStorage);
        const unique = [...new Set(tokens)].filter((token) => {
          const payload = decode(token);
          return !payload.exp || Number(payload.exp) * 1000 > Date.now() + 30000;
        });
        unique.sort((left, right) => {
          const score = (token) => {
            const payload = decode(token);
            return (payload.access_type === "project" ? 10 : 0)
              + (payload.project_id === projectId ? 12 : 0)
              + (payload.exp ? 1 : 0);
          };
          return score(right) - score(left);
        });
        return { token: unique[0] || "", projectId, url: location.href };
      },
    });
    const recovered = execution?.[0]?.result || {};
    const update = {};
    if (recovered.projectId) update.current_project_id = recovered.projectId;
    if (recovered.token) update.captured_lovable_token = recovered.token;
    if (recovered.url) update.current_lovable_url = recovered.url;
    if (Object.keys(update).length) await setStorage(update);
    return { ...stored, ...update };
  }

  async function bindSession(stored, headers, force = false) {
    const current = first(stored.ultrax_session_id);
    const expiresAt = Date.parse(stored.ultrax_session_expires_at || "");
    if (!force && current && Number.isFinite(expiresAt) && expiresAt > Date.now() + 60000) return current;
    const response = await fetch(`${BASE_URL}/ultrax-session-bind`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        licenseKey: first(stored.license_key, stored.license_id),
        deviceId: first(stored.device_id),
        current_project_id: first(stored.current_project_id),
        current_workspace_id: first(stored.current_workspace_id),
        captured_lovable_token: first(stored.captured_lovable_token, stored.captured_lovable_token_v2),
        captured_auth_token: first(stored.captured_auth_token),
        captured_browser_session_id: first(stored.captured_browser_session_id),
        captured_client_git_sha: first(stored.captured_client_git_sha),
        current_lovable_url: first(stored.current_lovable_url),
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data?.ultraxSessionId) {
      throw new Error(data?.error || data?.message || "Falha ao iniciar sessão segura.");
    }
    const session = String(data.ultraxSessionId);
    await setStorage({
      ultrax_session_id: session,
      ultrax_session_expires_at: String(data.expiresAt || ""),
    });
    return session;
  }

  globalThis.__ultraxRecoverSecureContext = recoverLovableContext;
  globalThis.__ultraxSecureSessionFor = bindSession;
  globalThis.__ultraxSecureHeadersFor = headersFor;

  async function callTier(stored, headers, method, params, forceSession = false) {
    const sessionId = await bindSession(stored, headers, forceSession);
    return fetch(`${BASE_URL}/ultrax-tier`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        session_id: sessionId,
        request_id: `uxr_${crypto.randomUUID().replaceAll("-", "")}`,
        route: routeFor(method),
        params,
      }),
    });
  }

  async function routeMessage(message) {
    const params = message.params && typeof message.params === "object" ? message.params : {};
    const prompt = first(params.message, params.user_prompt);
    if (!prompt && !params.file_refs?.length && !params.files_inline?.length && !params.files?.length) {
      throw new Error("Mensagem vazia.");
    }
    const stored = await recoverLovableContext();
    const method = normalizeMethod(first(params.selectedMethod, params.selected_method, params.method, message.selectedMethod, stored.ultrax_selected_method));
    const headers = headersFor(stored);
    let response = await callTier(stored, headers, method, { ...params, message: prompt });
    if (response.status === 401) {
      await setStorage({ ultrax_session_id: "", ultrax_session_expires_at: "" });
      const refreshed = await recoverLovableContext();
      response = await callTier(refreshed, headersFor(refreshed), method, { ...params, message: prompt }, true);
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data?.ok === false || data?.success === false || data?.sucesso === false) {
      throw new Error(data?.error || data?.message || `Falha HTTP ${response.status}.`);
    }
    await setStorage({
      ultrax_native_chat_mask: {
        mode: method,
        text: labelFor(method),
        displayText: labelFor(method),
        promptText: prompt,
        ts: Date.now(),
      },
    });
    return { ok: true, success: true, method, response: data, data };
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== "ULTRAX_EDGE_ACTION" || message?.action !== "send_message") return false;
    message.type = "ULTRAX_SECURE_MESSAGE_ROUTED";
    message.action = "ULTRAX_SECURE_MESSAGE_ROUTED";
    routeMessage(message)
      .then(sendResponse)
      .catch((error) => sendResponse({ ok: false, success: false, error: error?.message || String(error) }));
    return true;
  });
})();
