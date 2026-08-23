(function(){
  'use strict';
  // Minimal safe UltraX config to avoid syntax errors when loading in the service worker.
  // This provides only the values the background script needs at runtime so the worker can start.
  const ULTRAX_BACKEND_BASE = 'https://hzlajptzsscmzjblodgb.supabase.co/functions/v1';
  const ULTRAX_METHOD_ENDPOINTS = {
    auto: `${ULTRAX_BACKEND_BASE}/v3-visual-edit`,
    visual_edit: `${ULTRAX_BACKEND_BASE}/v3-visual-edit`,
    fix_error: `${ULTRAX_BACKEND_BASE}/v3-fix-error`,
    ultrax_ilimited: `${ULTRAX_BACKEND_BASE}/v3-fix-error`
  };

  globalThis.ULTRAX_CONFIG = {
    backendBase: ULTRAX_BACKEND_BASE,
    methodEndpoints: ULTRAX_METHOD_ENDPOINTS
  };

  // Provide harmless fallbacks for helper functions that may be referenced by the background
  // script but are not strictly necessary for the extension to register. If your real
  // implementations are required for full behavior, restore them later.
  if (typeof globalThis.publishNativeChatMask !== 'function') {
    globalThis.publishNativeChatMask = async function() { return; };
  }
  if (typeof globalThis.extractNativeMaskFileNames !== 'function') {
    globalThis.extractNativeMaskFileNames = function(payload) { return []; };
  }
})();
