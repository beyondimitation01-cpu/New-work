(() => {
  "use strict";

  const BLOCKED_IDS = [
    "ultrax-floating-panel-icon",
    "ultrax-floating-panel-icon-style",
    "ultrax-floating-panel-icon-position",
  ];

  const BLOCKED_SELECTORS = [
    "#ultrax-floating-panel-icon",
    "#ultrax-floating-panel-icon-style",
    "[id^='ultrax-floating-panel-icon']",
    "[class*='ultrax-orb']",
    "[class*='ultrax-floating-panel-icon']",
  ];

  function removeOrbital() {
    for (const selector of BLOCKED_SELECTORS) {
      document.querySelectorAll(selector).forEach((node) => node.remove());
    }
  }

  function installCssKillSwitch() {
    if (document.getElementById("ultrax-disable-floating-orbital")) return;
    const style = document.createElement("style");
    style.id = "ultrax-disable-floating-orbital";
    style.textContent = `
      #ultrax-floating-panel-icon,
      #ultrax-floating-panel-icon-style,
      [id^="ultrax-floating-panel-icon"],
      [class*="ultrax-orb"],
      [class*="ultrax-floating-panel-icon"] {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
        pointer-events: none !important;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function patchAppendMethods() {
    const proto = Node.prototype;
    if (proto.__ultraxNoOrbitalPatch) return;

    const originalAppendChild = proto.appendChild;
    const originalInsertBefore = proto.insertBefore;
    const originalPrepend = Element.prototype.prepend;
    const originalAppend = Element.prototype.append;

    const shouldBlock = (node) => {
      if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
      const el = node;
      const id = String(el.id || "");
      const cls = String(el.className || "");
      return (
        BLOCKED_IDS.includes(id) ||
        id.startsWith("ultrax-floating-panel-icon") ||
        cls.includes("ultrax-orb") ||
        cls.includes("ultrax-floating-panel-icon")
      );
    };

    proto.appendChild = function patchedAppendChild(node) {
      if (shouldBlock(node)) return node;
      return originalAppendChild.call(this, node);
    };

    proto.insertBefore = function patchedInsertBefore(node, child) {
      if (shouldBlock(node)) return node;
      return originalInsertBefore.call(this, node, child);
    };

    Element.prototype.prepend = function patchedPrepend(...nodes) {
      return originalPrepend.apply(this, nodes.filter((node) => !shouldBlock(node)));
    };

    Element.prototype.append = function patchedAppend(...nodes) {
      return originalAppend.apply(this, nodes.filter((node) => !shouldBlock(node)));
    };

    Object.defineProperty(proto, "__ultraxNoOrbitalPatch", {
      value: true,
      configurable: false,
      enumerable: false,
      writable: false,
    });
  }

  installCssKillSwitch();
  patchAppendMethods();
  removeOrbital();

  const observer = new MutationObserver(() => {
    installCssKillSwitch();
    removeOrbital();
  });

  const start = () => {
    installCssKillSwitch();
    removeOrbital();
    observer.observe(document.documentElement || document, { childList: true, subtree: true });
  };

  if (document.documentElement) start();
  else document.addEventListener("DOMContentLoaded", start, { once: true });

  window.addEventListener("load", removeOrbital, { once: true });
  setTimeout(removeOrbital, 500);
  setTimeout(removeOrbital, 1500);
})();
