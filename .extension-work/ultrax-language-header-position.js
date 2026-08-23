(() => {
  "use strict";

  const STYLE_ID = "ultrax-language-header-position-style";
  const CONTROL_SELECTOR = "[data-ultrax-i18n-control]";
  const HEADER_CONTROL_ID = "ultrax-header-language-control";
  const MENU_ID = "ultrax-header-language-menu";
  const STORAGE_KEY = "ultrax_ui_locale";
  const MANUAL_KEY = "ultrax_ui_locale_manual";
  const LANGS = [
    { code: "pt", short: "PT", label: "Português" },
    { code: "en", short: "EN", label: "English" },
    { code: "es", short: "ES", label: "Español" },
  ];

  function installStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      body #main-language-slot,
      body #license-language-slot {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 34px !important;
        min-width: 34px !important;
        height: 34px !important;
        min-height: 34px !important;
        margin: 0 !important;
        padding: 0 !important;
        position: relative !important;
        left: auto !important;
        right: auto !important;
        top: auto !important;
        bottom: auto !important;
        z-index: 1000 !important;
        overflow: visible !important;
      }

      body #main-language-slot {
        transform: translateX(7px) !important;
      }

      body #license-language-slot {
        transform: translateX(5px) !important;
      }

      body .license-topbar-actions {
        display: flex !important;
        align-items: center !important;
        justify-content: flex-end !important;
        gap: 12px !important;
        overflow: visible !important;
      }

      body #main-language-slot #${HEADER_CONTROL_ID},
      body #license-language-slot #${HEADER_CONTROL_ID} {
        display: inline-flex !important;
      }

      body #main-language-slot ${CONTROL_SELECTOR} {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 34px !important;
        min-width: 34px !important;
        max-width: 34px !important;
        height: 34px !important;
        min-height: 34px !important;
        max-height: 34px !important;
        margin: 0 !important;
        padding: 0 !important;
        position: relative !important;
        left: auto !important;
        right: auto !important;
        top: auto !important;
        bottom: auto !important;
        transform: none !important;
        overflow: visible !important;
      }

      body #main-language-slot .ultrax-i18n-button {
        width: 34px !important;
        min-width: 34px !important;
        height: 34px !important;
        min-height: 34px !important;
        border-radius: 999px !important;
      }

      body #main-language-slot [data-ultrax-i18n-menu] {
        position: absolute !important;
        top: calc(100% + 8px) !important;
        right: 0 !important;
        bottom: auto !important;
        left: auto !important;
        z-index: 2147483647 !important;
      }

      body #ultrax-utility-control-row ${CONTROL_SELECTOR},
      body .sidebar-bottom ${CONTROL_SELECTOR},
      body .sidebar ${CONTROL_SELECTOR},
      body .license-manual-languages {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
        pointer-events: none !important;
      }

      body #${HEADER_CONTROL_ID} {
        position: relative !important;
        width: 34px !important;
        height: 34px !important;
        min-width: 34px !important;
        min-height: 34px !important;
        margin: 0 !important;
        padding: 0 !important;
        overflow: visible !important;
        z-index: 2147483647 !important;
      }

      body #${HEADER_CONTROL_ID} .ultrax-header-lang-button {
        position: relative !important;
        width: 34px !important;
        height: 34px !important;
        border-radius: 999px !important;
        border: 1px solid rgba(216, 180, 254, .44) !important;
        background: rgba(16, 7, 29, .92) !important;
        color: #f4e8ff !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        padding: 0 !important;
        cursor: pointer !important;
        box-shadow: 0 0 14px rgba(168,85,247,.2), inset 0 1px 0 rgba(255,255,255,.08) !important;
      }

      body #${HEADER_CONTROL_ID} .ultrax-header-lang-button svg {
        width: 17px !important;
        height: 17px !important;
      }

      body #${HEADER_CONTROL_ID} .ultrax-header-lang-code {
        position: absolute !important;
        right: -2px !important;
        bottom: -3px !important;
        min-width: 15px !important;
        height: 12px !important;
        padding: 0 2px !important;
        border-radius: 999px !important;
        border: 1px solid rgba(34,211,238,.65) !important;
        background: #06020d !important;
        color: #9eefff !important;
        font: 800 7px/10px Inter, system-ui, sans-serif !important;
        text-align: center !important;
      }

      body #${MENU_ID} {
        position: absolute !important;
        top: calc(100% + 8px) !important;
        right: 0 !important;
        width: 150px !important;
        padding: 6px !important;
        border: 1px solid rgba(182,108,255,.48) !important;
        border-radius: 13px !important;
        background: rgba(12,5,21,.98) !important;
        box-shadow: 0 18px 50px rgba(0,0,0,.55), 0 0 24px rgba(168,85,247,.18) !important;
        z-index: 2147483647 !important;
      }

      body #${MENU_ID}[hidden] {
        display: none !important;
      }

      body #${MENU_ID} button {
        width: 100% !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 8px !important;
        padding: 8px 9px !important;
        border: 1px solid transparent !important;
        border-radius: 9px !important;
        background: transparent !important;
        color: #f4e8ff !important;
        cursor: pointer !important;
        font: 800 11px/1.1 Inter, system-ui, sans-serif !important;
      }

      body #${MENU_ID} button:hover,
      body #${MENU_ID} button[data-active="1"] {
        border-color: rgba(217,70,239,.5) !important;
        background: rgba(168,85,247,.22) !important;
      }
    `;
    document.head.appendChild(style);
  }

  function isMainScreenVisible() {
    const main = document.getElementById("screen-main");
    return !!main && window.getComputedStyle(main).display !== "none";
  }

  function preferredSlot() {
    if (isMainScreenVisible()) {
      return document.getElementById("main-language-slot");
    }
    return document.getElementById("license-language-slot") || document.getElementById("main-language-slot");
  }

  function normalizeLocale(value) {
    const raw = String(value || "").toLowerCase().replace("_", "-");
    if (raw.startsWith("pt")) return "pt";
    if (raw.startsWith("es")) return "es";
    return "en";
  }

  function normalizeStoredLocale(value) {
    const raw = String(value || "").toLowerCase().replace("_", "-");
    if (raw.startsWith("pt")) return "pt";
    if (raw.startsWith("es")) return "es";
    if (raw.startsWith("en")) return "en";
    return "";
  }

  function currentLocale() {
    const manual = normalizeStoredLocale(localStorage.getItem(MANUAL_KEY) || "");
    if (manual) return manual;
    return normalizeLocale(window.UltraXI18n?.locale || document.documentElement?.lang || navigator.language || "en");
  }

  function applyLocale(locale) {
    const next = normalizeLocale(locale);
    document.documentElement.lang = next === "pt" ? "pt-BR" : next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
      localStorage.setItem(MANUAL_KEY, next);
    } catch (_) {}
    try {
      chrome.storage?.local?.set?.({ [STORAGE_KEY]: next, [MANUAL_KEY]: next });
    } catch (_) {}
    try {
      window.UltraXI18n?.setLocale?.(next, { manual: true });
    } catch (_) {}
    try {
      window.UltraXI18n?.applyStatic?.();
    } catch (_) {}
    window.dispatchEvent(new CustomEvent("ultrax:language-changed", { detail: { locale: next, manual: true, source: "header" } }));
    renderHeaderControl();
  }

  function globeSvg() {
    return `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
        <circle cx="12" cy="12" r="9"></circle>
        <path d="M3 12h18"></path>
        <path d="M12 3c2.3 2.5 3.4 5.5 3.4 9s-1.1 6.5-3.4 9"></path>
        <path d="M12 3c-2.3 2.5-3.4 5.5-3.4 9s1.1 6.5 3.4 9"></path>
      </svg>
    `;
  }

  function renderHeaderControl() {
    const slot = preferredSlot();
    if (!slot) return null;

    let control = document.getElementById(HEADER_CONTROL_ID);
    if (!control) {
      control = document.createElement("div");
      control.id = HEADER_CONTROL_ID;
      control.setAttribute("data-ultrax-header-i18n-control", "1");
      control.innerHTML = `
        <button type="button" class="ultrax-header-lang-button" aria-label="Language">
          ${globeSvg()}
          <span class="ultrax-header-lang-code"></span>
        </button>
        <div id="${MENU_ID}" hidden></div>
      `;
      control.querySelector(".ultrax-header-lang-button")?.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        const menu = document.getElementById(MENU_ID);
        if (menu) menu.hidden = !menu.hidden;
      });
      document.addEventListener("click", (event) => {
        if (!event.target?.closest?.(`#${HEADER_CONTROL_ID}`)) {
          const menu = document.getElementById(MENU_ID);
          if (menu) menu.hidden = true;
        }
      }, true);
    }

    const locale = currentLocale();
    const active = LANGS.find((lang) => lang.code === locale) || LANGS[1];
    const code = control.querySelector(".ultrax-header-lang-code");
    if (code) code.textContent = active.short;
    const menu = control.querySelector(`#${MENU_ID}`);
    if (menu) {
      if (!menu.dataset.ultraxMenuReady) {
        menu.innerHTML = LANGS.map((lang) => `
          <button type="button" data-ultrax-header-lang="${lang.code}">
            <span>${lang.label}</span><strong>${lang.short}</strong>
          </button>
        `).join("");
        menu.querySelectorAll("[data-ultrax-header-lang]").forEach((button) => {
          button.addEventListener("click", (event) => {
            event.preventDefault();
            event.stopPropagation();
            applyLocale(button.getAttribute("data-ultrax-header-lang"));
            menu.hidden = true;
          });
        });
        menu.dataset.ultraxMenuReady = "1";
      }
      menu.querySelectorAll("[data-ultrax-header-lang]").forEach((button) => {
        const isActive = button.getAttribute("data-ultrax-header-lang") === active.code;
        if (button.getAttribute("data-active") !== (isActive ? "1" : "0")) {
          button.setAttribute("data-active", isActive ? "1" : "0");
        }
      });
    }

    if (control.parentElement !== slot) slot.appendChild(control);
    return control;
  }

  function hideExternalLanguageControls() {
    document.querySelectorAll(CONTROL_SELECTOR).forEach((control) => {
      control.style.setProperty("display", "none", "important");
      control.style.setProperty("visibility", "hidden", "important");
      control.style.setProperty("opacity", "0", "important");
      control.style.setProperty("pointer-events", "none", "important");
    });
  }

  function moveLanguageControl() {
    installStyle();

    const slot = preferredSlot();
    if (!slot) return;

    renderHeaderControl();
    hideExternalLanguageControls();

    if (slot.id === "main-language-slot") {
      const actions = document.querySelector(".panel-header-actions");
      const accessBadge = document.getElementById("access-badge");
      if (actions && slot.parentElement !== actions) {
        actions.insertBefore(slot, accessBadge || actions.firstChild);
      } else if (actions && accessBadge && slot.nextElementSibling !== accessBadge) {
        actions.insertBefore(slot, accessBadge);
      }
    } else {
      const licenseActions = document.querySelector(".license-topbar-actions");
      const badge = licenseActions?.querySelector(".topbar-badge");
      if (licenseActions && slot.parentElement !== licenseActions) {
        licenseActions.insertBefore(slot, badge || licenseActions.firstChild);
      } else if (licenseActions && badge && slot.nextElementSibling !== badge) {
        licenseActions.insertBefore(slot, badge);
      }
    }

    slot.dataset.ultraxLanguagePinned = "header";
  }

  let timer = 0;
  function scheduleMove() {
    clearTimeout(timer);
    timer = window.setTimeout(moveLanguageControl, 60);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", scheduleMove, { once: true });
  } else {
    scheduleMove();
  }

  window.addEventListener("ultrax:i18n-changed", scheduleMove);
  window.addEventListener("ultrax:language-changed", scheduleMove);

  new MutationObserver((mutations) => {
    if (mutations.some((mutation) =>
      (mutation.type === "attributes" && (mutation.target?.id === "screen-main" || mutation.target?.id === "screen-license")) ||
      Array.from(mutation.addedNodes || []).some((node) =>
        node.nodeType === 1 && (
          node.id === "main-language-slot" ||
          node.id === "license-language-slot" ||
          node.querySelector?.("#main-language-slot,#license-language-slot")
        )
      )
    )) scheduleMove();
  }).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["style"],
  });
})();
