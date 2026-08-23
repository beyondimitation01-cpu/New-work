(function () {
  'use strict';

  const STORAGE_KEY = 'ultrax_ui_locale';
  const MANUAL_KEY = 'ultrax_ui_locale_manual';
  const HTML_LANG = { pt: 'pt-BR', en: 'en', es: 'es' };
  let pruning = false;
  let timer = 0;

  function normalize(value) {
    const language = String(value || '').trim().toLowerCase().replace('_', '-');
    if (language.startsWith('pt')) return 'pt';
    if (language.startsWith('es')) return 'es';
    if (language.startsWith('en')) return 'en';
    return '';
  }

  function detectLocale() {
    for (const language of navigator.languages || [navigator.language]) {
      const locale = normalize(language);
      if (locale) return locale;
    }
    return 'en';
  }

  function savedManualLocale() {
    return normalize(localStorage.getItem(MANUAL_KEY));
  }

  function optionLocale(node) {
    return normalize(
      node.dataset?.ultraxLang ||
      node.dataset?.language ||
      node.dataset?.locale ||
      node.getAttribute?.('lang') ||
      ''
    );
  }

  function rawOptionValue(node) {
    return String(
      node.dataset?.ultraxLang ||
      node.dataset?.language ||
      node.dataset?.locale ||
      node.getAttribute?.('lang') ||
      ''
    ).trim();
  }

  function menuOptionLocale(node) {
    const fromAttribute = optionLocale(node);
    if (fromAttribute) return fromAttribute;
    const text = String(node.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (/\b(pt|portugu[eê]s|portuguese)\b/.test(text)) return 'pt';
    if (/\b(en|english|ingl[eê]s)\b/.test(text)) return 'en';
    if (/\b(es|espa[nñ]ol|spanish)\b/.test(text)) return 'es';
    return '';
  }

  function removeDuplicateSelectors() {
    document.querySelectorAll(
      '.ultrax-three-language-picker,.ultrax-language-picker-v2,#ultrax-three-language-picker'
    ).forEach((node) => node.remove());

    ['license-language-slot', 'main-language-slot'].forEach((slotId) => {
      const slot = document.getElementById(slotId);
      if (!slot) return;
      const controls = Array.from(slot.querySelectorAll('[data-ultrax-i18n-control]'));
      controls.slice(1).forEach((control) => control.remove());
    });
  }

  function pruneLanguageOptions(root) {
    if (pruning) return;
    pruning = true;
    try {
      const scope = root?.querySelectorAll ? root : document;
      scope.querySelectorAll('[data-ultrax-lang],[data-language],[data-locale]').forEach((node) => {
        const raw = rawOptionValue(node);
        if (raw && !optionLocale(node)) node.remove();
      });
      scope.querySelectorAll('[data-ultrax-i18n-menu] button').forEach((node) => {
        if (!menuOptionLocale(node)) node.remove();
      });
      removeDuplicateSelectors();
    } finally {
      pruning = false;
    }
  }

  function schedulePrune() {
    if (pruning || timer) return;
    timer = window.setTimeout(() => {
      timer = 0;
      pruneLanguageOptions(document);
    }, 40);
  }

  function applyLocale(locale, manual) {
    const next = normalize(locale) || 'en';
    const html = document && document.documentElement ? document.documentElement : null;
    if (html && html.lang !== HTML_LANG[next]) html.lang = HTML_LANG[next];
    const values = { [STORAGE_KEY]: next };
    if (manual) values[MANUAL_KEY] = next;
    try { localStorage.setItem(STORAGE_KEY, next); } catch (_) {}
    if (manual) {
      try { localStorage.setItem(MANUAL_KEY, next); } catch (_) {}
    }
    try { chrome.storage.local.set(values); } catch (_) {}
    try { window.UltraXI18n?.setLocale?.(next, { manual: Boolean(manual) }); } catch (_) {}
    try { window.UltraXI18n?.applyStatic?.(); } catch (_) {}
    document.querySelectorAll('.license-manual-languages [data-ultrax-lang]').forEach((button) => {
      const active = optionLocale(button) === next;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    window.dispatchEvent(new CustomEvent('ultrax:language-changed', { detail: { locale: next, manual: Boolean(manual) } }));
  }

  document.addEventListener('click', (event) => {
    const option = event.target?.closest?.('[data-ultrax-lang],[data-language],[data-locale]');
    if (!option) return;
    const locale = optionLocale(option);
    if (locale) applyLocale(locale, true);
  }, true);

  const html = document && document.documentElement ? document.documentElement : null;
  if (html && typeof MutationObserver !== 'undefined') {
    new MutationObserver((mutations) => {
      if (mutations.some((mutation) => mutation.type === 'childList' && mutation.addedNodes.length)) schedulePrune();
    }).observe(html, { childList: true, subtree: true });
  }

  const localManual = savedManualLocale();
  if (localManual) applyLocale(localManual, true);

  chrome.storage.local.get([STORAGE_KEY, MANUAL_KEY], (stored) => {
    const manual = savedManualLocale() || normalize(stored?.[MANUAL_KEY]);
    const saved = normalize(localStorage.getItem(STORAGE_KEY)) || normalize(stored?.[STORAGE_KEY]);
    applyLocale(manual || saved || detectLocale(), Boolean(manual));
    pruneLanguageOptions(document);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => pruneLanguageOptions(document), { once: true });
  } else {
    pruneLanguageOptions(document);
  }
})();
