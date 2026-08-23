(() => {
  "use strict";

  const HIDDEN_FLAG = "ultraxExecutionReportHidden";

  const normalizeText = (value) =>
    String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

  const reportMarkers = [
    "relatorio de execucao",
    "execution report",
    "reporte de ejecucion",
    "informe de ejecucion",
    "padrao utilizado",
    "pattern used",
    "patron utilizado",
    "sub-agentes ativados",
    "sub-agents activated",
    "subagentes activados",
  ].map(normalizeText);

  const detailMarkers = [
    "ui architect",
    "supabase engineer",
    "code auditor",
    "testing agent",
    "sub-agentes",
    "sub-agents",
    "subagentes",
    "padrao utilizado",
    "pattern used",
    "patron utilizado",
    "feature",
    "optimize",
  ].map(normalizeText);

  function looksLikeExecutionReport(text) {
    const normalized = normalizeText(text);
    if (!normalized) return false;
    return reportMarkers.some((marker) => normalized.includes(marker)) &&
      detailMarkers.some((marker) => normalized.includes(marker));
  }

  function containsInputArea(element) {
    return Boolean(
      element?.matches?.("textarea,input,[contenteditable='true']") ||
        element?.querySelector?.("textarea,input,[contenteditable='true']")
    );
  }

  function findSafeContainer(source) {
    let element = source?.nodeType === Node.ELEMENT_NODE ? source : source?.parentElement;

    for (let depth = 0; element && depth < 9; depth += 1, element = element.parentElement) {
      if (element === document.body || element === document.documentElement) continue;
      if (element.dataset?.[HIDDEN_FLAG] === "1") return element;
      if (containsInputArea(element)) continue;

      const text = element.innerText || element.textContent || "";
      if (!looksLikeExecutionReport(text)) continue;

      const className = normalizeText(element.className);
      const role = normalizeText(element.getAttribute?.("role"));
      const textLength = normalizeText(text).length;
      const isMessageLike =
        element.matches?.(
          "article,[data-message-id],[data-testid*='message'],[class*='message'],[class*='bubble'],[class*='markdown'],[class*='prose']"
        ) ||
        className.includes("message") ||
        className.includes("bubble") ||
        className.includes("markdown") ||
        className.includes("prose") ||
        role === "article";

      if (isMessageLike || (textLength >= 80 && textLength <= 7000)) return element;
    }

    return null;
  }

  function hideExecutionReports(root = document.body) {
    if (!root) return;

    const candidates = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    let node = walker.currentNode;

    while (node) {
      if (node.dataset?.[HIDDEN_FLAG] !== "1") {
        const text = node.innerText || node.textContent || "";
        if (looksLikeExecutionReport(text)) candidates.push(node);
      }
      node = walker.nextNode();
    }

    candidates.forEach((node) => {
      const container = findSafeContainer(node);
      if (!container || container === document.body || container === document.documentElement) return;
      container.dataset[HIDDEN_FLAG] = "1";
      container.setAttribute("aria-hidden", "true");
      container.style.setProperty("display", "none", "important");
    });
  }

  let scanTimer = 0;
  function scheduleScan() {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(() => hideExecutionReports(document.body), 120);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", scheduleScan, { once: true });
  } else {
    scheduleScan();
  }

  new MutationObserver(scheduleScan).observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true,
  });
})();
