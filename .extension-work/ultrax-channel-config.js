(function(){
  'use strict';
  // Safe minimal stub for UltraX channel config used while debugging.
  // This prevents importScripts from failing due to syntax errors or embedded secrets.
  globalThis.ULTRAX_CHANNEL = {
    validateKeyUrl: ''
  };

  if (typeof globalThis.__ULTRAX_PUBLISHABLE_FETCH_GUARD__ === 'undefined') {
    globalThis.__ULTRAX_PUBLISHABLE_FETCH_GUARD__ = true;
  }

  // Provide a harmless validate function if code calls it
  if (typeof globalThis.validateUltraXKey !== 'function') {
    globalThis.validateUltraXKey = async function() {
      return { ok: false, reason: 'stub' };
    };
  }
})();
