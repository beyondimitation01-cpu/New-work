(() => {
  "use strict";
  if (globalThis.__ultraxSecureUploadRouter) return;
  globalThis.__ultraxSecureUploadRouter = true;

  const BASE_URL = "https://hzlajptzsscmzjblodgb.supabase.co/functions/v1";
  const first = (...values) => values.map((value) => String(value || "").trim()).find(Boolean) || "";
  const storageGet = () => new Promise((resolve) => chrome.storage.local.get(null, (data) => resolve(data || {})));
  const storageSet = (data) => new Promise((resolve) => chrome.storage.local.set(data, resolve));

  const headersFor = (stored) => {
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
  };

  async function sessionFor(stored, headers) {
    const current = first(stored.ultrax_session_id);
    const expiresAt = Date.parse(stored.ultrax_session_expires_at || "");
    if (current && Number.isFinite(expiresAt) && expiresAt > Date.now() + 60000) return current;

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
      throw new Error(data?.error || data?.message || "Falha ao iniciar sessão segura para o anexo.");
    }
    await storageSet({
      ultrax_session_id: String(data.ultraxSessionId),
      ultrax_session_expires_at: String(data.expiresAt || ""),
    });
    return String(data.ultraxSessionId);
  }

  async function routeUpload(action, params) {
    const stored = globalThis.__ultraxRecoverSecureContext
      ? await globalThis.__ultraxRecoverSecureContext()
      : await storageGet();
    const headers = globalThis.__ultraxSecureHeadersFor
      ? globalThis.__ultraxSecureHeadersFor(stored)
      : headersFor(stored);
    const sessionId = globalThis.__ultraxSecureSessionFor
      ? await globalThis.__ultraxSecureSessionFor(stored, headers)
      : await sessionFor(stored, headers);
    const response = await fetch(`${BASE_URL}/ultrax-tier`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        session_id: sessionId,
        request_id: `uxr_${crypto.randomUUID().replaceAll("-", "")}`,
        action,
        params,
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data?.ok === false || data?.success === false || data?.sucesso === false) {
      if (response.status === 401) {
        await storageSet({ ultrax_session_id: "", ultrax_session_expires_at: "" });
      }
      throw new Error(data?.error || data?.message || `Falha no anexo (HTTP ${response.status}).`);
    }

    const result = data?.data && typeof data.data === "object" ? data.data : data;
    const file = params?.file && typeof params.file === "object" ? params.file : {};
    if (action === "upload_init") {
      return {
        ok: true,
        attachment: {
          ...file,
          ...result,
          file_id: first(result.file_id, data.file_id, result.upload_ticket, data.upload_ticket),
          upload_url: first(result.upload_url, result.url, data.upload_url, data.url),
          upload_headers: result.upload_headers && typeof result.upload_headers === "object"
            ? result.upload_headers
            : result.headers && typeof result.headers === "object" ? result.headers : {},
          content_type: first(file.content_type, file.type, "application/octet-stream"),
        },
      };
    }
    return {
      ok: true,
      attachment: {
        ...file,
        ...result,
        file_id: first(result.file_id, data.file_id, result.file_ref, data.file_ref, file.file_id),
        file_ref: first(result.file_ref, data.file_ref, result.file_id, data.file_id, file.file_id),
        upload_complete: true,
      },
    };
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== "ULTRAX_SECURE_UPLOAD_ACTION") return false;
    const action = message.action;
    if (!["upload_init", "upload_finalize"].includes(action)) return false;

    message.type = "ULTRAX_SECURE_UPLOAD_ROUTED";
    message.action = "ULTRAX_SECURE_UPLOAD_ROUTED";
    routeUpload(action, message.params || {})
      .then(sendResponse)
      .catch((error) => sendResponse({ ok: false, error: error?.message || String(error) }));
    return true;
  });
})();
