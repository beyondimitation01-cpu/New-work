/**
 * UltraX PRO - Method Selector Module
 * Gerencia a seleção manual de métodos de envio.
 */

(function () {
  "use strict";

  const STORAGE_KEY = "ultrax_selected_method";
  const QUOTA_STORAGE_KEY = "ultrax_limited_method_quota";
  const ILIMITED_ACCEPT_KEY = "ultrax_ilimited_terms_accepted";
  const DEFAULT_METHOD = "visual_edit";
  const tr = (key, values) => window.UltraXI18n?.t(key, values) || key;
  const i18nText = {
    pt: {
      ilimitedStatus: "Sem limite UltraX. Pode gastar créditos da conta Lovable.",
      ilimitedTitle: "Você aceitou usar este método por sua conta e risco. Recomendação: suba seus projetos no GitHub.",
      ilimitedBadge: "⚠ Método sem limite",
      ilimitedBody: "Esse método é ilimitado dentro da UltraX, porém o uso é por conta e risco do usuário. A equipe UltraX não se responsabiliza por perdas, bloqueios, consumo de créditos, alterações indevidas ou qualquer consequência dentro da conta Lovable.",
      ilimitedAttention: "Atenção:",
      ilimitedAttentionText: "depois de alguns prompts, o Lovable pode começar a gastar créditos da própria conta. Se isso acontecer, crie outra conta, compartilhe o projeto com ela e continue editando por lá.",
      ilimitedRecommendation: "Recomendação:",
      ilimitedRecommendationText: "suba seus projetos no GitHub para ter backup e segurança antes de usar esse método.",
      reject: "Rejeitar",
      acceptRisk: "Aceito o risco",
    },
    en: {
      ilimitedStatus: "Unlimited UltraX. It may spend credits from the Lovable account.",
      ilimitedTitle: "You accepted this method at your own risk. Recommendation: upload your projects to GitHub.",
      ilimitedBadge: "⚠ Unlimited method",
      ilimitedBody: "This method is unlimited inside UltraX, but usage is at the user's own risk. The UltraX team is not responsible for losses, blocks, credit consumption, unwanted changes, or any consequence inside the Lovable account.",
      ilimitedAttention: "Attention:",
      ilimitedAttentionText: "after some prompts, Lovable may start spending credits from the account itself. If that happens, create another account, share the project with it, and keep editing there.",
      ilimitedRecommendation: "Recommendation:",
      ilimitedRecommendationText: "upload your projects to GitHub to keep a backup and stay safer before using this method.",
      reject: "Reject",
      acceptRisk: "I accept the risk",
    },
    es: {
      ilimitedStatus: "UltraX ilimitado. Puede gastar créditos de la cuenta Lovable.",
      ilimitedTitle: "Aceptaste usar este método bajo tu propio riesgo. Recomendación: sube tus proyectos a GitHub.",
      ilimitedBadge: "⚠ Método sin límite",
      ilimitedBody: "Este método es ilimitado dentro de UltraX, pero el uso es bajo responsabilidad del usuario. El equipo UltraX no se responsabiliza por pérdidas, bloqueos, consumo de créditos, cambios no deseados ni cualquier consecuencia dentro de la cuenta Lovable.",
      ilimitedAttention: "Atención:",
      ilimitedAttentionText: "después de algunos prompts, Lovable puede empezar a gastar créditos de la propia cuenta. Si eso ocurre, crea otra cuenta, comparte el proyecto con ella y continúa editando allí.",
      ilimitedRecommendation: "Recomendación:",
      ilimitedRecommendationText: "sube tus proyectos a GitHub para tener respaldo y más seguridad antes de usar este método.",
      reject: "Rechazar",
      acceptRisk: "Acepto el riesgo",
    },
  };

  function localeCode() {
    const raw = String(window.UltraXI18n?.locale || document.documentElement?.lang || navigator.language || "en").toLowerCase();
    if (raw.startsWith("pt")) return "pt";
    if (raw.startsWith("es")) return "es";
    return "en";
  }

  function mt(key) {
    const locale = localeCode();
    return i18nText[locale]?.[key] || i18nText.en[key] || key;
  }

  const ENDPOINTS = {
    auto: "v3",
    visual_edit: "v3-visual-edit",
    fix_error: "v3-fix-error",
    ultrax_ilimited: "v3-fix-error",
  };

  const METHODS = {
    visual_edit: { label: "UltraX Mode", icon: "✦", color: "#22c55e" },
    fix_error: { label: "UltraX 3 - Global", icon: "◈", color: "#ef4444" },
    ultrax_ilimited: { label: "UltraX - ILIMITED", icon: "∞", color: "#f59e0b" },
  };

  const LEGACY_METHODS = {
    m0: "visual_edit",
    m1: "visual_edit",
    m2: "fix_error",
    m3: "ultrax_ilimited",
    m4: "ultrax_ilimited",
    seo_fix: "visual_edit",
    ultrax_global: "fix_error",
  };

  let lastRuntimeResult = null;
  let previousMethod = DEFAULT_METHOD;
  let lastVisualFallbackCountAt = 0;

  const normalizeMethod = (method) => LEGACY_METHODS[method] || method || DEFAULT_METHOD;

  function initMethodSelector() {
    const selectElement = document.getElementById("method-select");
    if (!selectElement) {
      console.warn("[MethodSelector] Elemento #method-select não encontrado");
      return;
    }

    ensureIlimitedOption(selectElement);

    const storedMethod = normalizeMethod(localStorage.getItem(STORAGE_KEY) || DEFAULT_METHOD);
    const savedMethod = METHODS[storedMethod] ? storedMethod : DEFAULT_METHOD;
    if (savedMethod !== storedMethod) localStorage.setItem(STORAGE_KEY, savedMethod);

    selectElement.value = savedMethod;
    previousMethod = savedMethod;

    selectElement.addEventListener("change", (event) => {
      const selectedMethod = normalizeMethod(event.target.value);
      const oldMethod = previousMethod || DEFAULT_METHOD;

      if (selectedMethod === "ultrax_ilimited") {
        event.target.value = oldMethod;
        showIlimitedWarning({
          onAccept() {
            applySelectedMethod("ultrax_ilimited");
          },
          onReject() {
            applySelectedMethod(oldMethod);
          },
        });
        return;
      }

      applySelectedMethod(selectedMethod);
    });

    updateMethodIndicator(savedMethod);
    updateRuntimeStatus({ state: "selected", method: savedMethod });
    notifyBackgroundOfMethodChange(savedMethod);

    console.log("[MethodSelector] Inicializado com método:", savedMethod);
  }

  function ensureIlimitedOption(selectElement) {
    if ([...selectElement.options].some((option) => option.value === "ultrax_ilimited")) return;
    const option = document.createElement("option");
    option.value = "ultrax_ilimited";
    option.textContent = "UltraX - ILIMITED";
    selectElement.appendChild(option);
  }

  function applySelectedMethod(method) {
    method = normalizeMethod(method);
    if (!METHODS[method]) method = DEFAULT_METHOD;
    const selectElement = document.getElementById("method-select");
    if (selectElement) selectElement.value = method;
    saveSelectedMethod(method);
    notifyBackgroundOfMethodChange(method);
    updateMethodIndicator(method);
    updateRuntimeStatus({ state: "selected", method });
    previousMethod = method;
  }

  function saveSelectedMethod(method) {
    method = normalizeMethod(method);
    try {
      localStorage.setItem(STORAGE_KEY, method);
      chrome.storage?.local?.set?.({ [STORAGE_KEY]: method });
      console.log("[MethodSelector] Método salvo:", method);
    } catch (err) {
      console.error("[MethodSelector] Erro ao salvar método:", err);
    }
  }

  function notifyBackgroundOfMethodChange(method) {
    method = normalizeMethod(method);
    try {
      chrome.runtime.sendMessage({ action: "method_changed", selectedMethod: method }, (response) => {
        if (chrome.runtime.lastError) {
          console.warn("[MethodSelector] Erro ao notificar background:", chrome.runtime.lastError);
        } else {
          console.log("[MethodSelector] Background notificado:", response);
        }
      });
    } catch (err) {
      console.error("[MethodSelector] Erro ao enviar mensagem:", err);
    }
  }

  function updateMethodIndicator(method) {
    const methodInfo = METHODS[method] || METHODS[DEFAULT_METHOD];
    const selectElement = document.getElementById("method-select");
    if (selectElement) {
      selectElement.setAttribute("data-method", method);
      selectElement.title = tr("sendMode", { label: methodInfo.label });
    }
  }

  function ensureRuntimeStatus() {
    let status = document.getElementById("ultrax-method-runtime-status");
    if (status) return status;
    const group = document.querySelector(".method-selector-group");
    if (!group) return null;
    status = document.createElement("div");
    status.id = "ultrax-method-runtime-status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    group.appendChild(status);
    return status;
  }

  function renderStatus(status, title, subtitle) {
    status.replaceChildren();
    const dot = document.createElement("span");
    dot.className = "ultrax-status-dot";
    const copy = document.createElement("span");
    copy.className = "ultrax-status-copy";
    const main = document.createElement("strong");
    main.textContent = title;
    const sub = document.createElement("small");
    sub.textContent = subtitle;
    copy.append(main, sub);
    status.append(dot, copy);
    const credit = document.createElement("span");
    credit.className = "ultrax-credit-signal";
    const creditState = lastRuntimeResult?.lovableCredit || "unknown";
    credit.dataset.state = creditState;
    credit.textContent = creditState === "used"
      ? (localeCode() === "pt" ? "Crédito Lovable detectado" : localeCode() === "es" ? "Crédito Lovable detectado" : "Lovable credit detected")
      : creditState === "not_used"
        ? (localeCode() === "pt" ? "Sem crédito Lovable" : localeCode() === "es" ? "Sin crédito Lovable" : "No Lovable credit")
        : (localeCode() === "pt" ? "Consumo Lovable não confirmado" : localeCode() === "es" ? "Consumo Lovable no confirmado" : "Lovable usage unconfirmed");
    status.append(credit);
  }

  function updateRuntimeStatus(result) {
    lastRuntimeResult = { ...result };
    const status = ensureRuntimeStatus();
    if (!status) return;

    const method = normalizeMethod(result.method || localStorage.getItem(STORAGE_KEY) || DEFAULT_METHOD);
    const label = (METHODS[method] || METHODS[DEFAULT_METHOD]).label;
    const isLimited = method === "fix_error";
    const isUnlimitedRisk = method === "ultrax_ilimited";
    const methodLimit = method === "visual_edit" ? 100 : 10;
    const quota = result.quota || readStoredQuota(method);
    const blocked = result.code === "DAILY_METHOD_LIMIT_REACHED" || result.state === "blocked";

    status.className = `ultrax-method-runtime-status is-${blocked ? "blocked" : (result.state || "selected")}`;

    if (blocked) {
      const reset = formatResetTime(result.resets_at || quota?.resets_at);
      renderStatus(status, tr("paused"), tr("limitUsed", { limit: methodLimit, reset }));
      status.title = tr("sharedHelp");
      storeQuota(method, { used: methodLimit, remaining: 0, resets_at: result.resets_at || quota?.resets_at, blocked: true });
      return;
    }

    if (result.state === "success") {
      if (!isUnlimitedRisk && Number.isFinite(Number(result.remaining))) {
        const used = Number(result.used ?? (methodLimit - Number(result.remaining)));
        const remaining = Number(result.remaining);
        const reset = formatResetTime(result.resets_at);
        storeQuota(method, { used, remaining, resets_at: result.resets_at, blocked: remaining <= 0 });
        renderStatus(status, tr("operational", { label: label.toUpperCase() }), method === "visual_edit"
          ? tr("availableVisual", { remaining, reset })
          : tr("available", { remaining, reset }));
      } else if (method === "visual_edit") {
        // v3-visual-edit does not consistently include quota fields in its
        // successful response. Count only a confirmed successful execution
        // locally so the UI does not incorrectly remain at 100/100.
        // The fetch router and the panel bridge can both report the same
        // completed request. Collapse those near-simultaneous confirmations.
        const now = Date.now();
        if (now - lastVisualFallbackCountAt < 1500) {
          const current = readStoredQuota(method);
          const remaining = current?.remaining ?? methodLimit;
          renderStatus(status, tr("operational", { label: label.toUpperCase() }), tr("availableVisual", {
            remaining,
            reset: formatResetTime(current?.resets_at),
          }));
          return;
        }
        lastVisualFallbackCountAt = now;
        const current = readStoredQuota(method);
        const resetAt = current?.resets_at || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
        const previousUsed = Number.isFinite(Number(current?.used)) ? Number(current.used) : 0;
        const used = Math.min(methodLimit, previousUsed + 1);
        const remaining = Math.max(0, methodLimit - used);
        storeQuota(method, { used, remaining, resets_at: resetAt, blocked: remaining <= 0 });
        renderStatus(status, tr("operational", { label: label.toUpperCase() }), tr("availableVisual", {
          remaining,
          reset: formatResetTime(resetAt),
        }));
        if (remaining <= 0) status.className = "ultrax-method-runtime-status is-blocked";
      } else {
        renderStatus(
          status,
          tr("operational", { label: label.toUpperCase() }),
          isUnlimitedRisk ? "Sem limite UltraX. Use por sua conta e risco." : (method === "visual_edit" ? tr("unlimited") : tr("confirmed")),
        );
      }
      status.title = tr("serverConfirmed");
      return;
    }

    if (result.state === "error") {
      renderStatus(status, tr("failed"), tr("retry", { label }));
      status.title = result.error || tr("serverNoConfirm");
      return;
    }

    if (method === "visual_edit" && quota) {
      const reset = formatResetTime(quota.resets_at);
      renderStatus(status, "ULTRAX MODE", tr("visualRemaining", { remaining: quota.remaining, reset }));
      if (quota.remaining <= 0) status.className = "ultrax-method-runtime-status is-blocked";
    } else if (method === "visual_edit") {
      renderStatus(status, "ULTRAX MODE", tr("visualFull"));
    } else if (isUnlimitedRisk) {
      renderStatus(status, "ULTRAX - ILIMITED", mt("ilimitedStatus"));
      status.title = mt("ilimitedTitle");
    } else if (isLimited && quota) {
      const reset = formatResetTime(quota.resets_at);
      if (quota.remaining <= 0) renderStatus(status, tr("paused"), tr("used10", { reset }));
      else renderStatus(status, label.toUpperCase(), tr("available", { remaining: quota.remaining, reset }));
      if (quota.remaining <= 0) status.className = "ultrax-method-runtime-status is-blocked";
    } else if (isLimited) {
      renderStatus(status, label.toUpperCase(), tr("quotaAvailable"));
    } else {
      renderStatus(status, label.toUpperCase(), tr("selectedReady"));
    }
  }

  function formatResetTime(value) {
    if (!value) return tr("within24h");
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return tr("within24h");
    return date.toLocaleString(window.UltraXI18n?.locale === "pt" ? "pt-BR" : window.UltraXI18n?.locale, {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function readStoredQuota(method) {
    try {
      const key = method === "visual_edit" ? `${QUOTA_STORAGE_KEY}_visual` : `${QUOTA_STORAGE_KEY}_${method}`;
      const quota = JSON.parse(localStorage.getItem(key) || "null");
      if (!quota) return null;
      if (quota.resets_at && new Date(quota.resets_at).getTime() <= Date.now()) {
        localStorage.removeItem(key);
        return null;
      }
      return quota;
    } catch (_) {
      return null;
    }
  }

  function storeQuota(method, quota) {
    try {
      const key = method === "visual_edit" ? `${QUOTA_STORAGE_KEY}_visual` : `${QUOTA_STORAGE_KEY}_${method}`;
      localStorage.setItem(key, JSON.stringify(quota));
    } catch (_) {}
  }

  function showIlimitedWarning({ onAccept, onReject }) {
    document.getElementById("ultrax-ilimited-warning")?.remove();
    const overlay = document.createElement("div");
    overlay.id = "ultrax-ilimited-warning";
    overlay.style.cssText = "position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:18px;background:rgba(0,0,0,.72);backdrop-filter:blur(10px);";
    overlay.innerHTML = `
      <section role="dialog" aria-modal="true" aria-labelledby="ultrax-ilimited-title" style="width:min(92vw,430px);border:1px solid rgba(245,158,11,.55);border-radius:20px;background:linear-gradient(180deg,rgba(19,12,5,.98),rgba(5,7,18,.98));box-shadow:0 24px 80px rgba(0,0,0,.65),0 0 36px rgba(245,158,11,.18);padding:22px;color:#fff;font-family:Inter,Segoe UI,system-ui,sans-serif;">
        <div style="display:inline-flex;align-items:center;gap:8px;padding:6px 10px;border-radius:999px;background:rgba(245,158,11,.14);border:1px solid rgba(245,158,11,.36);color:#fbbf24;font-weight:900;font-size:11px;letter-spacing:.12em;text-transform:uppercase;">${mt("ilimitedBadge")}</div>
        <h2 id="ultrax-ilimited-title" style="margin:14px 0 8px;font-size:24px;line-height:1.05;">UltraX - ILIMITED</h2>
        <p style="margin:0 0 12px;color:#e5e7eb;font-size:13px;line-height:1.55;">${mt("ilimitedBody")}</p>
        <p style="margin:0 0 12px;color:#fef3c7;font-size:13px;line-height:1.55;"><b>${mt("ilimitedAttention")}</b> ${mt("ilimitedAttentionText")}</p>
        <p style="margin:0 0 18px;color:#bae6fd;font-size:13px;line-height:1.55;"><b>${mt("ilimitedRecommendation")}</b> ${mt("ilimitedRecommendationText")}</p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <button type="button" data-ultrax-ilimited-reject style="height:42px;border-radius:14px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#e5e7eb;font-weight:900;cursor:pointer;">${mt("reject")}</button>
          <button type="button" data-ultrax-ilimited-accept style="height:42px;border-radius:14px;border:0;background:linear-gradient(90deg,#f59e0b,#ff2bb8);color:#08020a;font-weight:950;cursor:pointer;">${mt("acceptRisk")}</button>
        </div>
      </section>
    `;
    const close = (accepted) => {
      overlay.remove();
      if (accepted) onAccept?.();
      else onReject?.();
    };
    overlay.querySelector("[data-ultrax-ilimited-accept]")?.addEventListener("click", () => close(true));
    overlay.querySelector("[data-ultrax-ilimited-reject]")?.addEventListener("click", () => close(false));
    document.body.appendChild(overlay);
  }

  window.reportUltraXMethodResult = function (result) {
    const response = result?.response || {};
    const quotaSource = result?.quota || response;
    updateRuntimeStatus({
      state: result?.code === "DAILY_METHOD_LIMIT_REACHED" || quotaSource?.code === "DAILY_METHOD_LIMIT_REACHED"
        ? "blocked"
        : (result?.ok === false ? "error" : "success"),
      method: result?.method || response.selected_method || localStorage.getItem(STORAGE_KEY),
      endpoint: result?.endpoint || response.ultrax_endpoint_slug,
      status: result?.status || response.status,
      error: result?.error || quotaSource?.error,
      code: result?.code || quotaSource?.code,
      used: result?.used ?? quotaSource?.used,
      remaining: result?.remaining ?? quotaSource?.remaining,
      resets_at: result?.resets_at || quotaSource?.resets_at,
      quota: quotaSource,
      lovableCredit: result?.lovableCredit,
    });
  };

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.action === "ultrax_method_execution_result") window.reportUltraXMethodResult(message.result);
  });

  window.addEventListener("ultrax:i18n-changed", () => {
    const method = normalizeMethod(localStorage.getItem(STORAGE_KEY) || DEFAULT_METHOD);
    updateMethodIndicator(method);
    updateRuntimeStatus(lastRuntimeResult || { state: "selected", method });
  });

  window.getSelectedMethod = function () {
    return normalizeMethod(localStorage.getItem(STORAGE_KEY) || DEFAULT_METHOD);
  };

  window.setSelectedMethod = function (method) {
    method = normalizeMethod(method);
    if (!METHODS[method]) return false;
    if (method === "ultrax_ilimited") {
      showIlimitedWarning({
        onAccept() {
          applySelectedMethod("ultrax_ilimited");
        },
        onReject() {},
      });
      return false;
    }
    applySelectedMethod(method);
    return true;
  };

  window.getMethodInfo = function (method) {
    return METHODS[method] || null;
  };

  window.getAvailableMethods = function () {
    return Object.keys(METHODS).map((key) => ({ id: key, ...METHODS[key] }));
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initMethodSelector);
  } else {
    initMethodSelector();
  }

  console.log("[MethodSelector] Módulo carregado");
})();
