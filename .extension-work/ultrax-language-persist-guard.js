(function () {
  "use strict";

  const STORAGE_KEY = "ultrax_ui_locale";
  const MANUAL_KEY = "ultrax_ui_locale_manual";
  const HTML_LANG = { pt: "pt-BR", en: "en", es: "es" };
  let applying = false;

  function normalize(value) {
    const raw = String(value || "").trim().toLowerCase().replace("_", "-");
    if (raw.startsWith("pt")) return "pt";
    if (raw.startsWith("es")) return "es";
    if (raw.startsWith("en")) return "en";
    return "";
  }

  function readManual() {
    try {
      return normalize(localStorage.getItem(MANUAL_KEY));
    } catch (_) {
      return "";
    }
  }

  function writeLocale(locale, manual) {
    const next = normalize(locale);
    if (!next) return "";
    try { localStorage.setItem(STORAGE_KEY, next); } catch (_) {}
    if (manual) {
      try { localStorage.setItem(MANUAL_KEY, next); } catch (_) {}
    }
    try {
      chrome.storage?.local?.set?.({ [STORAGE_KEY]: next, ...(manual ? { [MANUAL_KEY]: next } : {}) });
    } catch (_) {}
    return next;
  }

  function detectLocale() {
    const languages = Array.isArray(navigator.languages) && navigator.languages.length ? navigator.languages : [navigator.language];
    for (const language of languages) {
      const locale = normalize(language);
      if (locale) return locale;
    }
    try {
      return normalize(chrome.i18n?.getUILanguage?.()) || "en";
    } catch (_) {
      return "en";
    }
  }

  function applyLocale(locale, manual) {
    const next = writeLocale(locale, manual);
    if (!next || applying) return;
    applying = true;
    try {
      const html = document.documentElement;
      const htmlLang = HTML_LANG[next] || next;
      if (html && html.lang !== htmlLang) html.lang = htmlLang;
      try { window.UltraXI18n?.setLocale?.(next, { manual: Boolean(manual) }); } catch (_) {}
      try { window.UltraXI18n?.applyStatic?.(); } catch (_) {}
    } finally {
      window.setTimeout(() => { applying = false; }, 0);
    }
  }

  function installI18nOverrideGuard() {
    const api = window.UltraXI18n;
    if (!api || api.__ultraxManualLocaleGuard || typeof api.setLocale !== "function") return false;
    const originalSetLocale = api.setLocale.bind(api);
    api.__ultraxManualLocaleGuard = true;
    api.setLocale = function guardedSetLocale(value, options = {}) {
      const requested = normalize(value);
      const manualLocale = readManual();
      if (options && options.manual) {
        if (requested) writeLocale(requested, true);
        return originalSetLocale(requested || manualLocale || detectLocale(), { ...options, manual: true });
      }
      if (manualLocale) {
        if (requested && requested !== manualLocale) {
          return originalSetLocale(manualLocale, { ...options, manual: true });
        }
        return originalSetLocale(manualLocale, { ...options, manual: true });
      }
      return originalSetLocale(requested || detectLocale(), options);
    };
    return true;
  }

  function enforceManualLocale() {
    installI18nOverrideGuard();
    const manual = readManual();
    if (!manual || applying) return;
    const current = normalize(window.UltraXI18n?.locale || document.documentElement.lang);
    if (current !== manual) applyLocale(manual, true);
  }

  function optionLocale(node) {
    if (!node) return "";
    return normalize(
      node.dataset?.ultraxHeaderLang ||
      node.dataset?.ultraxLang ||
      node.dataset?.language ||
      node.dataset?.locale ||
      node.getAttribute?.("lang") ||
      ""
    );
  }

  function bootstrap() {
    installI18nOverrideGuard();
    const manual = readManual();
    if (manual) {
      applyLocale(manual, true);
      return;
    }
    try {
      chrome.storage?.local?.get?.([STORAGE_KEY, MANUAL_KEY], (stored = {}) => {
        const storedManual = normalize(stored?.[MANUAL_KEY]);
        if (storedManual) applyLocale(storedManual, true);
        else writeLocale(normalize(stored?.[STORAGE_KEY]) || detectLocale(), false);
      });
    } catch (_) {
      writeLocale(detectLocale(), false);
    }
  }

  document.addEventListener("click", (event) => {
    const option = event.target?.closest?.("[data-ultrax-header-lang],[data-ultrax-lang],[data-language],[data-locale]");
    const locale = optionLocale(option);
    if (locale) window.setTimeout(() => applyLocale(locale, true), 0);
  }, true);

  window.addEventListener("ultrax:language-changed", (event) => {
    const locale = normalize(event?.detail?.locale);
    const current = normalize(window.UltraXI18n?.locale || document.documentElement.lang);
    if (locale && event?.detail?.manual && current !== locale) applyLocale(locale, true);
    else if (locale && event?.detail?.manual) writeLocale(locale, true);
    else enforceManualLocale();
  });

  window.addEventListener("ultrax:i18n-changed", () => {
    window.setTimeout(enforceManualLocale, 0);
  });

  try {
    chrome.storage?.onChanged?.addListener?.((changes, area) => {
      if (area !== "local") return;
      const nextManual = normalize(changes?.[MANUAL_KEY]?.newValue);
      const nextLocale = normalize(changes?.[STORAGE_KEY]?.newValue);
      if (nextManual) applyLocale(nextManual, true);
      else if (readManual()) enforceManualLocale();
      else if (nextLocale) applyLocale(nextLocale, false);
    });
  } catch (_) {}

  if (typeof MutationObserver !== "undefined" && document.documentElement) {
    new MutationObserver(() => {
      const manual = readManual();
      if (!manual || applying) return;
      const current = normalize(document.documentElement.lang);
      if (current !== manual) applyLocale(manual, true);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }

  bootstrap();
})();
