(() => {
  "use strict";

  const GUARD_KEY = "__ultraxDownloadIntegrityGuardInstalled";
  if (globalThis[GUARD_KEY]) return;

  const nativeFetch = globalThis.fetch.bind(globalThis);
  const downloadEndpoint = /\/functions\/v1\/ultrax-download-project(?:[/?#]|$)/i;

  const parseBody = (body) => {
    try {
      return typeof body === "string" ? JSON.parse(body) : body ? JSON.parse(String(body)) : {};
    } catch {
      return {};
    }
  };

  const nativeDownloadFallback = async (args, responseText = "") => {
    const init = args[1] || {};
    const payload = parseBody(init.body);
    const projectId = payload.projectId || payload.project_id || "";
    const reason = (() => {
      try {
        const data = JSON.parse(responseText || "{}");
        return data.error || data.message || "";
      } catch {
        return responseText || "";
      }
    })();

    if (!chrome?.runtime?.sendMessage) return null;
    const result = await new Promise((resolve) => {
      chrome.runtime.sendMessage({ type: "ULTRAX_DOWNLOAD_PROJECT_NATIVE", projectId }, (reply) => {
        if (chrome.runtime.lastError) {
          resolve({ success: false, ok: false, error: chrome.runtime.lastError.message });
          return;
        }
        resolve(reply || {});
      });
    });

    if (result?.success || result?.ok) {
      return new Response(
        JSON.stringify({
          sucesso: false,
          ok: false,
          nativeFallback: true,
          error: "A API de download falhou, então abri o download nativo direto no Lovable.",
          serverError: reason,
        }),
        { status: 502, headers: { "Content-Type": "application/json", "X-UltraX-Native-Fallback": "1" } },
      );
    }

    return null;
  };

  const guardedFetch = async (...args) => {
    const response = await nativeFetch(...args);
    const request = args[0];
    const requestUrl = String(
      typeof request === "string" || request instanceof URL
        ? request
        : request?.url || "",
    );

    if (!downloadEndpoint.test(requestUrl)) return response;

    if (!response.ok) {
      const text = await response.clone().text().catch(() => "");
      const fallback = await nativeDownloadFallback(args, text).catch(() => null);
      return fallback || response;
    }

    const fileCount = Number(response.headers.get("X-UltraX-File-Count"));
    const contentType = response.headers.get("Content-Type") || "";
    const contentLength = Number(response.headers.get("Content-Length") || 0);
    const valid =
      /application\/(?:zip|octet-stream)/i.test(contentType) &&
      Number.isInteger(fileCount) &&
      fileCount > 0 &&
      (!contentLength || contentLength > 22);

    if (valid) return response;

    const fallback = await nativeDownloadFallback(args, "").catch(() => null);
    if (fallback) return fallback;

    return new Response(
      JSON.stringify({
        sucesso: false,
        ok: false,
        error: globalThis.UltraXI18n?.t('downloadIncomplete') || "The server did not return all project files. The download was canceled.",
      }),
      {
        status: 502,
        headers: { "Content-Type": "application/json" },
      },
    );
  };

  Object.defineProperty(globalThis, GUARD_KEY, {
    value: true,
    configurable: false,
    enumerable: false,
    writable: false,
  });
  globalThis.fetch = guardedFetch;
})();
