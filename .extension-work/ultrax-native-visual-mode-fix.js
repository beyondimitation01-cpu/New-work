(() => {
  "use strict";
  if (globalThis.__ultraxNativeSelectedMethodFix) return;
  globalThis.__ultraxNativeSelectedMethodFix = true;

  const STORAGE_KEY = "ultrax_selected_method";
  const normalize = (value) => ({
    m0: "visual_edit",
    m1: "visual_edit",
    m2: "fix_error",
    m3: "ultrax_ilimited",
    m4: "ultrax_ilimited",
    seo_fix: "visual_edit",
    ultrax_global: "fix_error",
    ultrax_ilimited: "ultrax_ilimited",
  }[value] || (["visual_edit", "fix_error", "ultrax_ilimited"].includes(value) ? value : "visual_edit"));

  let selectedMethod = "visual_edit";
  chrome.storage.local.get(STORAGE_KEY, (result) => {
    selectedMethod = normalize(result?.[STORAGE_KEY]);
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes[STORAGE_KEY]) {
      selectedMethod = normalize(changes[STORAGE_KEY].newValue);
    }
  });

  const routeForMethod = (method) => ({
    visual_edit: "0",
    fix_error: "2",
    ultrax_ilimited: "3",
  }[normalize(method)] || "0");

  const originalSend = chrome.runtime.sendMessage.bind(chrome.runtime);
  const attachSelectedMethod = (message) => {
    if (!message || typeof message !== "object") return message;
    const isNativeSend = message.action === "ULTRAX_NATIVE_SEND";
    const isMaskedEdgeSend = message.type === "ULTRAX_EDGE_ACTION" && message.action === "send_message";
    if (!isNativeSend && !isMaskedEdgeSend) return message;
    const payload = message.payload && typeof message.payload === "object" ? message.payload : {};
    const params = message.params && typeof message.params === "object" ? message.params : {};
    const routedPayload = {
      ...payload,
      ...params,
      message: String(params.message || payload.message || message.message || "").trim(),
      projectId: params.project_id || payload.projectId || payload.project_id || message.context?.project_id,
      project_id: params.project_id || payload.project_id || payload.projectId || message.context?.project_id,
      file_refs: Array.isArray(params.file_refs) ? params.file_refs : payload.file_refs,
      files_inline: Array.isArray(params.files_inline) ? params.files_inline : payload.files_inline,
      selectedMethod,
      selected_method: selectedMethod,
      method: selectedMethod,
      route: routeForMethod(selectedMethod),
      source: params.source || payload.source || "native_lovable_composer",
    };
    if (isMaskedEdgeSend) {
      return {
        ...message,
        selectedMethod,
        selected_method: selectedMethod,
        method: selectedMethod,
        params: routedPayload,
      };
    }

    // The masked Lovable composer emits ULTRAX_NATIVE_SEND. Convert it to the
    // secure Edge action so the background must bind a session and use ultrax-tier.
    if (isNativeSend) {
      return {
        ...message,
        type: "ULTRAX_EDGE_ACTION",
        action: "send_message",
        originalAction: "ULTRAX_NATIVE_SEND",
        selectedMethod,
        selected_method: selectedMethod,
        method: selectedMethod,
        params: routedPayload,
      };
    }

    return {
      ...message,
      selectedMethod,
      selected_method: selectedMethod,
      method: selectedMethod,
      payload: routedPayload,
    };
  };

  chrome.runtime.sendMessage = (...args) => {
    const index = typeof args[0] === "string" ? 1 : 0;
    args[index] = attachSelectedMethod(args[index]);
    return originalSend(...args);
  };
})();
