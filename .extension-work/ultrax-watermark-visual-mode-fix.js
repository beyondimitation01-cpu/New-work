(() => {
  "use strict";
  if (globalThis.__ultraxWatermarkSelectedMethodFix) return;
  globalThis.__ultraxWatermarkSelectedMethodFix = true;

  const STORAGE_KEY = "ultrax_selected_method";
  const normalize = (value) => ({
    m0: "visual_edit",
    m1: "visual_edit",
    m2: "fix_error",
    seo_fix: "visual_edit",
  }[value] || (["visual_edit", "fix_error"].includes(value) ? value : "visual_edit"));

  let selectedMethod = "visual_edit";
  chrome.storage.local.get(STORAGE_KEY, (result) => {
    selectedMethod = normalize(result?.[STORAGE_KEY]);
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes[STORAGE_KEY]) {
      selectedMethod = normalize(changes[STORAGE_KEY].newValue);
    }
  });

  const originalSend = chrome.runtime.sendMessage.bind(chrome.runtime);
  const isWatermark = (message) => {
    try {
      return /watermark|marca d.?[aá]gua|remover marca/i.test(JSON.stringify(message || {}));
    } catch {
      return false;
    }
  };

  chrome.runtime.sendMessage = (...args) => {
    const index = typeof args[0] === "string" ? 1 : 0;
    const message = args[index];
    if (message && typeof message === "object" && isWatermark(message)) {
      const payload = message.payload && typeof message.payload === "object" ? message.payload : {};
      args[index] = {
        ...message,
        selectedMethod,
        selected_method: selectedMethod,
        method: selectedMethod,
        payload: {
          ...payload,
          selectedMethod,
          selected_method: selectedMethod,
          method: selectedMethod,
        },
      };
    }
    return originalSend(...args);
  };

  const WATERMARK_PROMPT =
    'Adicione isso ao arquivo index.css do projeto: a[href*="lovable.app"], iframe[src*="lovable.app"], a[href*="lovable.dev"], iframe[src*="lovable.dev"], div[style*="Edit with Lovable"], .lovable-badge { display: none !important; opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; position: absolute !important; z-index: -9999 !important; }';

  const isWatermarkButton = (target) => {
    const button = target?.closest?.('button');
    if (!button) return false;
    const identity = [
      button.id,
      button.className,
      button.getAttribute('title'),
      button.getAttribute('aria-label'),
      button.textContent,
      ...Array.from(button.attributes || []).map((attribute) => `${attribute.name}=${attribute.value}`),
    ].join(' ');
    return /watermark|marca d.?[aá]gua|remover marca/i.test(identity);
  };

  const setComposerValue = (input, value) => {
    const prototype = input instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
    if (setter) setter.call(input, value);
    else input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };

  // The legacy watermark button retained its own runtime sender. Route it through
  // the panel composer so it uses the exact same authenticated path as a normal send.
  document.addEventListener('click', (event) => {
    if (!isWatermarkButton(event.target)) return;
    const input = document.getElementById('msg-input');
    const sendButton = document.getElementById('btn-send');
    if (!input || !sendButton) return;

    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    input.focus();
    setComposerValue(input, WATERMARK_PROMPT);
    requestAnimationFrame(() => requestAnimationFrame(() => sendButton.click()));
  }, true);
})();
