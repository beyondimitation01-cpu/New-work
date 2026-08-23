(function(){
  'use strict';

  // Restored UltraX runtime configuration (no secrets embedded). This provides the
  // endpoints and helper fallbacks required by background.js while avoiding
  // committing any sensitive tokens to the repository.
  const BACKEND_HOST = 'hzlajptzsscmzjblodgb.supabase.co';
  const BACKEND_BASE = `https://${BACKEND_HOST}/functions/v1`;

  const METHOD_ENDPOINTS = {
    auto: `${BACKEND_BASE}/v3-visual-edit`,
    visual_edit: `${BACKEND_BASE}/v3-visual-edit`,
    fix_error: `${BACKEND_BASE}/v3-fix-error`,
    ultrax_ilimited: `${BACKEND_BASE}/v3-fix-error`
  };

  globalThis.ULTRAX_CONFIG = {
    backendHost: BACKEND_HOST,
    backendBase: BACKEND_BASE,
    methodEndpoints: METHOD_ENDPOINTS,
    getEndpointFor: (method) => METHOD_ENDPOINTS[method] || METHOD_ENDPOINTS.auto
  };

  // Provide fallback helpers expected by background.js if not present.
  if (typeof globalThis.publishNativeChatMask !== 'function') {
    globalThis.publishNativeChatMask = async function() { return; };
  }
  if (typeof globalThis.extractNativeMaskFileNames !== 'function') {
    globalThis.extractNativeMaskFileNames = function(payload) { return []; };
  }

})();
