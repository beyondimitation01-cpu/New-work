(function () {
  "use strict";

  const STORAGE_KEY = "ultrax_selected_method";
  const METHODS = {
    m0: "UltraX Mode",
    m1: "UltraX Mode",
    m2: "UltraX 3 - Global",
    m3: "UltraX - ILIMITED",
    m4: "UltraX - ILIMITED",
    visual_edit: "UltraX Mode",
    fix_error: "UltraX 3 - Global",
    ultrax_global: "UltraX 3 - Global",
    ultrax_ilimited: "UltraX - ILIMITED",
  };

  const METHOD_NAMES = new Set(Object.values(METHODS));
  const VISUAL_EDIT_LABEL = /(?:edi[cç][aã]o visual|edicao visual|visual edits?|visual edit|edici[oó]n visual)/i;
  const FIX_ERROR_CARD = /(?:corrigir erro|fix error|corregir error)/i;
  const SHOW_MORE_LABEL = /^(?:mostrar mais|show more|ver m[aá]s)$/i;
  const LEGACY_PREFIXED = /^(?:run|executar|ejecutar)\s+ultrax/i;

  let selectedMethod = "visual_edit";
  let timer = 0;

  const clean = (value) => String(value || "").replace(/\s+/g, " ").trim();
  const currentLabel = () => METHODS[selectedMethod] || METHODS.visual_edit;

  function isRawLovableMethodText(text) {
    const value = clean(text);
    if (!value || value.length > 80) return false;
    if (METHOD_NAMES.has(value)) return false;
    return VISUAL_EDIT_LABEL.test(value) || LEGACY_PREFIXED.test(value);
  }

  function replaceText(element, label) {
    if (element.dataset?.ultraxMethodFrozen === "1") return false;
    const directNodes = Array.from(element.childNodes || []).filter((node) => node.nodeType === Node.TEXT_NODE && clean(node.nodeValue));
    if (directNodes.length === 1) {
      directNodes[0].nodeValue = label;
      element.dataset.ultraxMethodFrozen = "1";
      return true;
    }
    if (!element.children?.length) {
      element.textContent = label;
      element.dataset.ultraxMethodFrozen = "1";
      return true;
    }
    const leaf = Array.from(element.querySelectorAll("span,div,p,button")).find((node) =>
      node.children.length === 0 && isRawLovableMethodText(node.textContent)
    );
    if (leaf && leaf.dataset?.ultraxMethodFrozen !== "1") {
      leaf.textContent = label;
      leaf.dataset.ultraxMethodFrozen = "1";
      return true;
    }
    return false;
  }

  function maskFixErrorCard(root, label) {
    if (root.dataset?.ultraxMethodFrozen === "1") return;
    if (!FIX_ERROR_CARD.test(root.textContent || "")) return;

    const leaves = Array.from(root.querySelectorAll("span,div,p,button")).filter((node) => node.children.length === 0);
    let touched = false;
    for (const leaf of leaves) {
      if (leaf.dataset?.ultraxMethodFrozen === "1") continue;
      const text = clean(leaf.textContent);
      if (FIX_ERROR_CARD.test(text)) {
        leaf.textContent = label;
        leaf.dataset.ultraxMethodFrozen = "1";
        touched = true;
      }
      if (SHOW_MORE_LABEL.test(text)) {
        leaf.textContent = "";
        touched = true;
      }
    }
    if (!root.children?.length && FIX_ERROR_CARD.test(root.textContent || "")) {
      root.textContent = label;
      root.dataset.ultraxMethodFrozen = "1";
      touched = true;
    }
    if (touched) root.dataset.ultraxMethodMasked = "1";
  }

  function updateLabels() {
    timer = 0;
    const label = currentLabel();
    document.querySelectorAll('button,[role="button"],[role="menuitem"],[data-radix-collection-item],span,div').forEach((element) => {
      maskFixErrorCard(element, label);
      if (!isRawLovableMethodText(element.textContent)) return;
      replaceText(element, label);
      if (element.getAttribute?.("aria-label") && VISUAL_EDIT_LABEL.test(element.getAttribute("aria-label") || "")) {
        element.setAttribute("aria-label", label);
      }
      if (element.getAttribute?.("title") && VISUAL_EDIT_LABEL.test(element.getAttribute("title") || "")) {
        element.setAttribute("title", label);
      }
    });
  }

  function scheduleUpdate() {
    if (!timer) timer = window.setTimeout(updateLabels, 180);
  }

  chrome.storage.local.get([STORAGE_KEY], (value) => {
    selectedMethod = METHODS[value[STORAGE_KEY]] ? value[STORAGE_KEY] : "visual_edit";
    scheduleUpdate();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !changes[STORAGE_KEY]) return;
    selectedMethod = METHODS[changes[STORAGE_KEY].newValue] ? changes[STORAGE_KEY].newValue : "visual_edit";
  });

  new MutationObserver(scheduleUpdate).observe(document.documentElement, {
    childList: true,
    characterData: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["aria-label", "title"],
  });
})();
