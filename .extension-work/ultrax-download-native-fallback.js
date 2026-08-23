(function () {
  "use strict";

  const PROJECT_URL = "*://lovable.dev/projects/*";

  async function findProjectTab(projectId) {
    const tabs = await chrome.tabs.query({ url: PROJECT_URL });
    return tabs.find((tab) => String(tab.url || "").includes(projectId || "")) || tabs[0] || null;
  }

  async function runNativeDownload(projectId) {
    const tab = await findProjectTab(projectId);
    if (!tab?.id) {
      return { success: false, ok: false, error: "Aba do projeto Lovable não encontrada." };
    }

    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      world: "MAIN",
      func: async () => {
        const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
        const norm = (value) => String(value || "").replace(/\s+/g, " ").trim().toLowerCase();
        const visible = (el) => {
          if (!el) return false;
          const rect = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          return rect.width > 1 && rect.height > 1 && style.visibility !== "hidden" && style.display !== "none";
        };
        const textOf = (el) => norm([el?.innerText, el?.textContent, el?.getAttribute?.("aria-label"), el?.getAttribute?.("title")].filter(Boolean).join(" "));
        const allClickable = () => [...document.querySelectorAll('button, [role="button"], a, [data-radix-collection-item], [cmdk-item]')].filter(visible);
        const isDownload = (el) => {
          const text = textOf(el);
          return /\b(download|export|baixar|baixar projeto|download project|export project|descargar|exportar)\b/i.test(text);
        };
        const isMenuTrigger = (el) => {
          const text = textOf(el);
          return /\b(share|publish|compartilhar|publicar|more|mais|menu|options|opções|opcoes|detalhes|details)\b/i.test(text)
            || el.matches?.('[aria-haspopup="menu"], [data-radix-menu-trigger]');
        };

        const direct = allClickable().find(isDownload);
        if (direct) {
          direct.click();
          return { success: true, ok: true, mode: "direct" };
        }

        const codeTab = allClickable().find((el) => /\b(code|código|codigo)\b/i.test(textOf(el)));
        if (codeTab) {
          codeTab.click();
          await sleep(800);
          const afterCodeDirect = allClickable().find(isDownload);
          if (afterCodeDirect) {
            afterCodeDirect.click();
            return { success: true, ok: true, mode: "code-direct" };
          }
        }

        const triggers = allClickable()
          .filter(isMenuTrigger)
          .sort((a, b) => {
            const score = (el) => /\b(code|código|codigo|more|mais|share|publish)\b/i.test(textOf(el)) ? 0 : 1;
            return score(a) - score(b);
          })
          .slice(0, 20);
        for (const trigger of triggers) {
          trigger.click();
          await sleep(280);
          const item = allClickable().find(isDownload);
          if (item) {
            item.click();
            return { success: true, ok: true, mode: "menu" };
          }
        }

        return {
          success: false,
          ok: false,
          error: "Botão de download/exportação não encontrado na tela do Lovable. Abra o menu Publish/Share e tente novamente.",
        };
      },
    });

    return result?.result || { success: false, ok: false, error: "Lovable não retornou confirmação do download." };
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type !== "ULTRAX_DOWNLOAD_PROJECT_NATIVE" && message?.type !== "ULTRAX_DOWNLOAD_PROJECT") return false;
    runNativeDownload(message.projectId)
      .then(sendResponse)
      .catch((error) => sendResponse({ success: false, ok: false, error: error?.message || String(error) }));
    return true;
  });
})();
