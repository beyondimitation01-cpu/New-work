(function () {
  "use strict";

  if (window.__ultraxLanguageHeaderFix) return;
  window.__ultraxLanguageHeaderFix = true;

  const MAIN_SLOT_ID = "main-language-slot";
  const LICENSE_SLOT_ID = "license-language-slot";
  const CONTROL_SELECTOR = "[data-ultrax-i18n-control],.ultrax-language-picker-v2,.ultrax-three-language-picker,#ultrax-three-language-picker";

  function isVisible(node) {
    if (!node) return false;
    const style = window.getComputedStyle(node);
    return style.display !== "none" && style.visibility !== "hidden" && node.offsetParent !== null;
  }

  function moveSelectorToHeader() {
    const mainSlot = document.getElementById(MAIN_SLOT_ID);
    const licenseSlot = document.getElementById(LICENSE_SLOT_ID);
    const mainScreen = document.getElementById("screen-main");
    const licenseScreen = document.getElementById("screen-license");
    const usingMain = isVisible(mainScreen) || !isVisible(licenseScreen);

    if (!mainSlot || !usingMain) return;

    mainSlot.style.display = "inline-flex";
    mainSlot.style.alignItems = "center";
    mainSlot.style.justifyContent = "center";
    mainSlot.style.position = "relative";
    mainSlot.style.zIndex = "120";
    mainSlot.style.width = "34px";
    mainSlot.style.height = "34px";
    mainSlot.style.flex = "0 0 auto";
    mainSlot.style.marginRight = "6px";

    const controls = Array.from(document.querySelectorAll(CONTROL_SELECTOR))
      .filter((node) => node instanceof HTMLElement);

    const headerControls = controls.filter((node) => mainSlot.contains(node));
    const licenseControls = controls.filter((node) => licenseSlot && licenseSlot.contains(node));
    const floatingControls = controls.filter((node) => !mainSlot.contains(node) && !(licenseSlot && licenseSlot.contains(node)));

    const candidate = headerControls[0] || floatingControls[0] || null;
    if (candidate && candidate.parentElement !== mainSlot) {
      mainSlot.appendChild(candidate);
    }

    [...headerControls.slice(1), ...floatingControls.filter((node) => node !== candidate)].forEach((node) => {
      if (node.id === "ultrax-utility-control-row" || node.closest("#ultrax-utility-control-row")) {
        node.remove();
      } else if (candidate && node !== candidate) {
        node.remove();
      }
    });

    licenseControls.forEach((node) => {
      if (!isVisible(licenseScreen)) node.remove();
    });

    const current = mainSlot.querySelector(CONTROL_SELECTOR);
    if (current instanceof HTMLElement) {
      current.style.position = "relative";
      current.style.left = "auto";
      current.style.right = "auto";
      current.style.top = "auto";
      current.style.bottom = "auto";
      current.style.width = "32px";
      current.style.height = "32px";
      current.style.margin = "0";
      current.style.zIndex = "121";
      current.style.display = "inline-flex";
      current.style.alignItems = "center";
      current.style.justifyContent = "center";
      current.dataset.ultraxHeaderLanguage = "1";
    }

    const utility = document.getElementById("ultrax-utility-control-row");
    if (utility && !mainSlot.contains(utility)) utility.remove();
  }

  const style = document.createElement("style");
  style.id = "ultrax-language-header-fix-style";
  style.textContent = `
    body .panel-header-actions {
      display: flex !important;
      align-items: center !important;
      justify-content: flex-end !important;
      gap: 6px !important;
    }
    body #main-language-slot {
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      width: 34px !important;
      height: 34px !important;
      flex: 0 0 auto !important;
      order: 1 !important;
      position: relative !important;
      z-index: 120 !important;
      margin: 0 6px 0 0 !important;
    }
    body #access-badge {
      order: 2 !important;
      flex: 0 0 auto !important;
    }
    body #main-language-slot [data-ultrax-i18n-control],
    body #main-language-slot .ultrax-language-picker-v2,
    body #main-language-slot .ultrax-three-language-picker,
    body #main-language-slot #ultrax-three-language-picker {
      position: relative !important;
      inset: auto !important;
      left: auto !important;
      right: auto !important;
      top: auto !important;
      bottom: auto !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      width: 32px !important;
      height: 32px !important;
      min-width: 32px !important;
      min-height: 32px !important;
      margin: 0 !important;
      z-index: 121 !important;
    }
    body #main-language-slot .ultrax-i18n-button {
      width: 32px !important;
      height: 32px !important;
      min-width: 32px !important;
      min-height: 32px !important;
      border-radius: 999px !important;
    }
    body #main-language-slot [data-ultrax-i18n-menu] {
      position: absolute !important;
      top: calc(100% + 8px) !important;
      right: 0 !important;
      bottom: auto !important;
      left: auto !important;
      z-index: 30000 !important;
    }
    body #ultrax-utility-control-row {
      display: none !important;
    }
  `;
  document.head.appendChild(style);

  const run = () => {
    moveSelectorToHeader();
    window.setTimeout(moveSelectorToHeader, 80);
    window.setTimeout(moveSelectorToHeader, 350);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run, { once: true });
  } else {
    run();
  }

  new MutationObserver(run).observe(document.documentElement, { childList: true, subtree: true });
})();
