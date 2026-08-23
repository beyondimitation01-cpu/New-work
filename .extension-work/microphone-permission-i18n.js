(() => {
  'use strict';

  const fallbackByLang = {
    pt: {
      microphonePageTitle: 'UltraX — Autorizar microfone',
      microphoneEyebrow: 'AUTORIZAÇÃO SEGURA',
      microphoneTitle: 'Permitir microfone',
      microphoneDescription: 'A UltraX usa o microfone somente durante o ditado para transformar sua voz em texto.',
      microphoneInstruction: 'Clique abaixo e escolha Permitir no aviso do Chrome.',
      microphoneAllow: 'Permitir microfone',
      microphonePrivacy: 'O áudio não é armazenado pela extensão.',
    },
    en: {
      microphonePageTitle: 'UltraX — Microphone permission',
      microphoneEyebrow: 'SECURE AUTHORIZATION',
      microphoneTitle: 'Allow microphone',
      microphoneDescription: 'UltraX uses the microphone only during dictation to convert your voice into text.',
      microphoneInstruction: 'Click below and choose Allow in the Chrome prompt.',
      microphoneAllow: 'Allow microphone',
      microphonePrivacy: 'Audio is not stored by the extension.',
    },
    es: {
      microphonePageTitle: 'UltraX — Autorizar micrófono',
      microphoneEyebrow: 'AUTORIZACIÓN SEGURA',
      microphoneTitle: 'Permitir micrófono',
      microphoneDescription: 'UltraX usa el micrófono solo durante el dictado para convertir tu voz en texto.',
      microphoneInstruction: 'Haz clic abajo y elige Permitir en el aviso de Chrome.',
      microphoneAllow: 'Permitir micrófono',
      microphonePrivacy: 'La extensión no almacena el audio.',
    },
  };

  const STORAGE_KEY = 'ultrax_ui_locale';
  const MANUAL_KEY = 'ultrax_ui_locale_manual';

  function normalizeLang(value) {
    const language = String(value || '').toLowerCase().replace('_', '-');
    if (language.startsWith('pt')) return 'pt';
    if (language.startsWith('es')) return 'es';
    if (language.startsWith('en')) return 'en';
    return '';
  }

  function detectedLang() {
    const list = Array.isArray(navigator.languages) && navigator.languages.length ? navigator.languages : [navigator.language];
    for (const language of list) {
      const locale = normalizeLang(language);
      if (locale) return locale;
    }
    return normalizeLang(chrome.i18n?.getUILanguage?.()) || 'en';
  }

  function apply(lang) {
    lang = normalizeLang(lang) || detectedLang();
    const fallback = fallbackByLang[lang] || fallbackByLang.en;
    const t = (key) => chrome.i18n?.getMessage(key) || fallback[key] || '';
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
    document.title = t('microphonePageTitle');

    set('microphone-eyebrow', 'microphoneEyebrow', t);
    set('microphone-title', 'microphoneTitle', t);
    set('permission-description', 'microphoneDescription', t);
    set('permission-status', 'microphoneInstruction', t);
    set('allow-microphone', 'microphoneAllow', t);
    set('microphone-privacy', 'microphonePrivacy', t);
  }

  const set = (id, key, t) => {
    const node = document.getElementById(id);
    if (node) node.textContent = t(key);
  };

  let initial = '';
  try { initial = normalizeLang(localStorage.getItem(MANUAL_KEY)); } catch (_) {}
  apply(initial || detectedLang());
  try {
    chrome.storage?.local?.get?.([MANUAL_KEY, STORAGE_KEY], (stored = {}) => {
      const manual = normalizeLang(stored[MANUAL_KEY]);
      if (manual) {
        try { localStorage.setItem(MANUAL_KEY, manual); localStorage.setItem(STORAGE_KEY, manual); } catch (_) {}
        apply(manual);
      }
    });
  } catch (_) {}
})();
