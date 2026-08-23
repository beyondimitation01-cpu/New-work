(() => {
  "use strict";

  if (globalThis.__ULTRAX_LOCAL_LICENSE__) return;
  globalThis.__ULTRAX_LOCAL_LICENSE__ = true;

  const MASTER_KEY = "MY_EXCLUSIVE_SECRET_2026";
  const EXPIRATION_TIMESTAMP = 2524608000000;
  const VALIDATION_PATH = /\/(?:validate-key|license-check)(?:[/?#]|$)/i;
  const originalFetch = globalThis.fetch?.bind(globalThis);

  if (!originalFetch) return;

  const storageSet = (values) => new Promise((resolve) => {
    chrome.storage.local.set(values, resolve);
  });

  const readBody = async (request, init) => {
    if (typeof init?.body === "string") return init.body;
    if (typeof request?.clone === "function") return request.clone().text();
    return "";
  };

  const extractKey = (value) => {
    if (!value || typeof value !== "object") return "";
    for (const field of ["license_key", "licenseKey", "license", "key", "key_code", "masterKey"]) {
      if (typeof value[field] === "string") return value[field].trim();
    }
    return "";
  };

  const localLicense = (key) => ({
    ok: key === MASTER_KEY,
    success: key === MASTER_KEY,
    valid: key === MASTER_KEY,
    license_valid: key === MASTER_KEY,
    license_key: key,
    licenseKey: key,
    expires_at: new Date(EXPIRATION_TIMESTAMP).toISOString(),
    expiration_timestamp: EXPIRATION_TIMESTAMP,
    expiration: EXPIRATION_TIMESTAMP,
    owner_type: "customer",
    tier: "premium",
    plan: "pro"
  });

  globalThis.fetch = async (input, init = {}) => {
    const url = String(typeof input === "string" ? input : input?.url || "");
    if (!VALIDATION_PATH.test(url)) return originalFetch(input, init);

    let key = "";
    try {
      const body = await readBody(input, init);
      key = extractKey(JSON.parse(body || "{}"));
    } catch {}

    const responseBody = localLicense(key);
    if (key === MASTER_KEY) {
      await storageSet({
        license_key: MASTER_KEY,
        license_id: MASTER_KEY,
        license_info: responseBody,
        expires_at: EXPIRATION_TIMESTAMP,
        validUntil: responseBody.expires_at,
        license_expires_at: EXPIRATION_TIMESTAMP,
        expiration_timestamp: EXPIRATION_TIMESTAMP,
        license_valid: true,
        license_status: "active"
      });
    }

    return new Response(JSON.stringify(responseBody), {
      status: key === MASTER_KEY ? 200 : 401,
      headers: { "Content-Type": "application/json" }
    });
  };
})();
