(() => {
  "use strict";
  if (globalThis.__ultraxSecureSendRouteFix) return;
  globalThis.__ultraxSecureSendRouteFix = true;

  const normalize = (value) => ({
    m0: "visual_edit",
    m1: "visual_edit",
    m2: "fix_error",
    m3: "ultrax_ilimited",
    m4: "ultrax_ilimited",
    seo_fix: "visual_edit",
    ultrax_global: "fix_error",
  }[value] || (["visual_edit", "fix_error", "ultrax_ilimited"].includes(value)
    ? value
    : "visual_edit"));

  const originalSend = chrome.runtime.sendMessage.bind(chrome.runtime);
  chrome.runtime.sendMessage = (...args) => {
    const index = typeof args[0] === "string" ? 1 : 0;
    const message = args[index];
    if (["prepare_attachment_upload", "finalize_attachment_upload"].includes(message?.action)) {
      const payload = message.payload && typeof message.payload === "object"
        ? message.payload
        : {};
      args[index] = {
        type: "ULTRAX_SECURE_UPLOAD_ACTION",
        action: message.action === "prepare_attachment_upload" ? "upload_init" : "upload_finalize",
        params: payload,
      };
      return originalSend(...args);
    }
    if (!message || message.action !== "send_message_with_method") {
      return originalSend(...args);
    }

    const payload = message.payload && typeof message.payload === "object"
      ? message.payload
      : {};
    const selectedMethod = normalize(
      payload.selectedMethod || payload.selected_method || payload.method || message.selectedMethod,
    );
    args[index] = {
      type: "ULTRAX_EDGE_ACTION",
      action: "send_message",
      originalAction: "send_message_with_method",
      selectedMethod,
      selected_method: selectedMethod,
      method: selectedMethod,
      params: {
        ...payload,
        message: String(payload.message || message.message || "").trim(),
        selectedMethod,
        selected_method: selectedMethod,
        method: selectedMethod,
      },
    };
    return originalSend(...args);
  };
})();
