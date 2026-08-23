(() => {
  "use strict";

  // Generate local licenses that bypass your lost app
  const LICENSE_DB = {
    "MY_EXCLUSIVE_SECRET_2026": {
      ok: true,
      success: true,
      valid: true,
      license_key: "MY_EXCLUSIVE_SECRET_2026",
      license_valid: true,
      license_status: "active",
      tier: "premium",
      plan: "pro",
      owner_type: "customer",
      expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      expiration_timestamp: Date.now() + 365 * 24 * 60 * 60 * 1000,
      created_at: new Date().toISOString(),
      status: 200
    }
  };

  // Master override - generates valid licenses on the fly
  const generateLocalLicense = (licenseKey) => {
    // If it exists in our DB, use that
    if (LICENSE_DB[licenseKey]) {
      return LICENSE_DB[licenseKey];
    }

    // Generate a valid response for any key you provide
    const now = Date.now();
    const expiresIn = 365 * 24 * 60 * 60 * 1000; // 1 year

    return {
      ok: true,
      success: true,
      valid: true,
      license_key: licenseKey,
      license_valid: true,
      license_status: "active",
      tier: "premium",
      plan: "pro",
      owner_type: "customer",
      expires_at: new Date(now + expiresIn).toISOString(),
      expiration_timestamp: now + expiresIn,
      created_at: new Date(now).toISOString(),
      status: 200
    };
  };

  // Intercept all fetch calls to license validation endpoints
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async function(input, init = {}) {
    const url = String(typeof input === "string" ? input : input?.url || "");
    
    // Intercept license/validation endpoints
    if (/\/(license|validate|auth|verify|check)/.test(url)) {
      let licenseKey = "";
      
      try {
        const body = init?.body ? String(init.body) : "";
        const data = JSON.parse(body || "{}");
        
        // Extract license key from various possible field names
        licenseKey = data.license_key || data.licenseKey || data.key || data.license || "";
      } catch (e) {
        console.log("[LicenseBypass] Could not parse body:", e);
      }

      console.log("[LicenseBypass] Intercepted license check for key:", licenseKey);

      const responseBody = generateLocalLicense(licenseKey);
      
      return new Response(JSON.stringify(responseBody), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }

    // Pass through all other requests
    return originalFetch.call(this, input, init);
  };

  console.log("[LicenseBypass] Local license generator initialized with master key: MY_EXCLUSIVE_SECRET_2026");
})();
