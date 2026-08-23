(() => {
  "use strict";

  const SHIM_ID = "ultrax-publish-route-shim";
  const LOG_PREFIX = "[UltraX Publish Fix]";

  const PRIMARY_RE =
    /\b(publish|publicar|deploy|go live|launch|make public|put online|colocar no ar|publicar agora)\b/i;
  const CONFIRM_RE =
    /\b(publish|publicar|deploy|confirm|confirmar|update|atualizar|save and publish|salvar e publicar|go live|launch)\b/i;
  const BAD_RE =
    /\b(unpublish|despublicar|cancel|cancelar|delete|deletar|remove|remover|discard|descartar)\b/i;

  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let publishPanelOpenedAt = 0;
  let lastFinalClickAt = 0;

  function textOf(el) {
    if (!el) return "";
    const parts = [
      el.innerText,
      el.textContent,
      el.getAttribute?.("aria-label"),
      el.getAttribute?.("title"),
      el.getAttribute?.("data-testid"),
      el.getAttribute?.("data-test"),
      el.getAttribute?.("href"),
    ];
    return parts.filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
  }

  function isVisible(el) {
    if (!el || el.id === SHIM_ID) return false;
    const style = window.getComputedStyle(el);
    if (
      style.display === "none" ||
      style.visibility === "hidden" ||
      Number(style.opacity || "1") === 0
    ) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function isDisabled(el) {
    return (
      el.disabled ||
      el.getAttribute?.("aria-disabled") === "true" ||
      el.closest?.("[disabled],[aria-disabled='true']")
    );
  }

  function candidateScore(el, phase) {
    const label = textOf(el);
    if (!label || BAD_RE.test(label) || isDisabled(el) || !isVisible(el)) return -1;

    const lower = label.toLowerCase();
    const regex = phase === "confirm" ? CONFIRM_RE : PRIMARY_RE;
    if (!regex.test(label)) return -1;

    let score = 0;
    if (el.tagName === "BUTTON") score += 25;
    if (el.getAttribute?.("role") === "button") score += 18;
    if (/data-testid|testid/i.test(label)) score += 5;

    if (/\bpublish\b/i.test(label)) score += 40;
    if (/\bpublicar\b/i.test(label)) score += 40;
    if (/\bdeploy\b/i.test(label)) score += 32;
    if (/go live|colocar no ar|publicar agora|publish now/i.test(label)) score += 30;
    if (/^publicar alterações$/i.test(lower) || /^publish changes$/i.test(lower)) score += 90;
    if (/publicar alterações|publish changes|save and publish|salvar e publicar/i.test(label)) score += 70;
    if (phase === "confirm" && /confirm|confirmar|update|atualizar|save and publish|salvar e publicar/i.test(label)) {
      score += 20;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top >= 0 && rect.left >= 0 && rect.top < window.innerHeight && rect.left < window.innerWidth) {
      score += 8;
    }

    return score;
  }

  function findCandidates(phase = "primary") {
    const nodes = Array.from(document.querySelectorAll("button,[role='button'],a[href]"));
    return nodes
      .map((el) => ({ el, score: candidateScore(el, phase), label: textOf(el) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score);
  }

  async function clickBest(phase = "primary") {
    const [best] = findCandidates(phase);
    if (!best) {
      return { ok: false, phase, error: "publish_button_not_found" };
    }

    best.el.scrollIntoView?.({ block: "center", inline: "center" });
    await delay(60);
    best.el.click();
    return { ok: true, phase, label: best.label, score: best.score };
  }

  function isPublishPanelFinalButton(el) {
    const label = textOf(el);
    if (!label || BAD_RE.test(label) || isDisabled(el) || !isVisible(el)) return false;
    return /^(publicar alterações|publish changes)$/i.test(label.trim()) ||
      /\b(publicar alterações|publish changes|save and publish|salvar e publicar)\b/i.test(label);
  }

  async function clickFinalPublishButtonIfVisible(reason = "observer") {
    const now = Date.now();
    if (now - lastFinalClickAt < 2500) return false;

    const buttons = Array.from(document.querySelectorAll("button,[role='button']"));
    const finalButtons = buttons
      .filter(isPublishPanelFinalButton)
      .map((el) => ({ el, label: textOf(el), rect: el.getBoundingClientRect() }))
      .sort((a, b) => b.rect.top - a.rect.top);

    const target = finalButtons[0];
    if (!target) return false;

    lastFinalClickAt = now;
    target.el.scrollIntoView?.({ block: "center", inline: "center" });
    await delay(80);
    target.el.click();
    console.info(LOG_PREFIX, "botão final de publicação clicado", { reason, label: target.label });
    return true;
  }

  async function runPublishFlow() {
    const first = await clickBest("primary");
    if (!first.ok) {
      console.warn(LOG_PREFIX, first.error);
      return first;
    }

    // Lovable may open a dropdown, dialog or confirmation step after the first click.
    // Try a few short passes for the final publish/confirm action.
    const confirmations = [];
    for (let i = 0; i < 8; i += 1) {
      await delay(450);
      if (await clickFinalPublishButtonIfVisible("flow")) break;
      const next = await clickBest("confirm");
      if (next.ok) {
        confirmations.push(next);
        // Some UIs need only one confirmation; extra clicks are risky, so stop
        // unless a visible confirmation button remains after a tiny debounce.
        await delay(350);
        if (!findCandidates("confirm").length) break;
      }
    }

    const result = {
      ok: true,
      status: "publish_flow_started",
      first,
      confirmations,
    };
    console.info(LOG_PREFIX, result);
    return result;
  }

  function installShimButton() {
    let btn = document.getElementById(SHIM_ID);
    if (btn) return btn;

    btn = document.createElement("button");
    btn.id = SHIM_ID;
    btn.type = "button";
    btn.setAttribute("aria-label", "Publish UltraX route shim");
    btn.setAttribute("data-ultrax-publish-shim", "true");
    btn.style.cssText = [
      "position:fixed",
      "left:-10000px",
      "top:-10000px",
      "width:1px",
      "height:1px",
      "opacity:0.01",
      "pointer-events:none",
      "z-index:-1",
    ].join(";");

    btn.addEventListener(
      "click",
      (event) => {
        event.preventDefault();
        event.stopPropagation();
        publishPanelOpenedAt = Date.now();
        runPublishFlow().catch((error) => console.error(LOG_PREFIX, error));
      },
      true
    );

    (document.documentElement || document.body || document).prepend(btn);
    return btn;
  }

  installShimButton();
  document.addEventListener("click", (event) => {
    const target = event.target?.closest?.("button,[role='button']");
    if (!target) return;
    const label = textOf(target);
    if (/\b(publish|publicar)\b/i.test(label) && !/unpublish|despublicar/i.test(label)) {
      publishPanelOpenedAt = Date.now();
      setTimeout(() => clickFinalPublishButtonIfVisible("publish-click"), 350);
      setTimeout(() => clickFinalPublishButtonIfVisible("publish-click-late"), 900);
    }
  }, true);

  new MutationObserver(() => {
    installShimButton();
    if (Date.now() - publishPanelOpenedAt < 8000) {
      clickFinalPublishButtonIfVisible("mutation").catch((error) => console.warn(LOG_PREFIX, error));
    }
  }).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });

  window.__ULTRAX_PUBLISH_FIX__ = {
    run: runPublishFlow,
    candidates: () =>
      findCandidates("primary").map((item) => ({
        label: item.label,
        score: item.score,
        tag: item.el.tagName,
      })),
  };

  console.info(LOG_PREFIX, "compatibilidade de publicar carregada");
})();
