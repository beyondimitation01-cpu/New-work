
// --- ULTRAX SIDEBAR BRIDGE ---
(function() {
    console.log("[UltraX PRO] Inicializando Sidebar Bridge no Background...");
    let activeLocale = 'en';
    const copies = {
        pt: { projectTabMissing: 'Aba do projeto Lovable não encontrada.', sendButtonMissing: 'Botão de envio não encontrado na página.', publishButtonMissing: 'Botão de publicação não encontrado.', downloadButtonMissing: 'Botão de download não encontrado.', resetButtonMissing: 'Botão de redefinição não encontrado.', suggestionsButtonMissing: 'Botão de sugestões não encontrado.' },
        en: { projectTabMissing: 'Lovable project tab not found.', sendButtonMissing: 'Send button not found on the page.', publishButtonMissing: 'Publish button not found.', downloadButtonMissing: 'Download button not found.', resetButtonMissing: 'Reset button not found.', suggestionsButtonMissing: 'Suggestions button not found.' },
        es: { projectTabMissing: 'No se encontró la pestaña del proyecto de Lovable.', sendButtonMissing: 'No se encontró el botón de envío en la página.', publishButtonMissing: 'No se encontró el botón de publicación.', downloadButtonMissing: 'No se encontró el botón de descarga.', resetButtonMissing: 'No se encontró el botón de restablecimiento.', suggestionsButtonMissing: 'No se encontró el botón de sugerencias.' }
    };
    chrome.storage.local.get('ultrax_ui_locale', (value) => { activeLocale = value?.ultrax_ui_locale || activeLocale; });
    chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'local' && changes.ultrax_ui_locale) activeLocale = changes.ultrax_ui_locale.newValue || 'en';
    });
    const tr = (key, fallback) => copies[activeLocale]?.[key] || chrome.i18n?.getMessage(key) || fallback;

    const actions = {
        'ULTRAX_SEND_PROJECT': async (token, projectId) => {
            return await executeLovableAction(token, projectId, async (t, pid) => {
                const btn = document.querySelector('button[aria-label*="Sync"], button[aria-label*="Send"], button[type="submit"]');
                if (btn) { btn.click(); return { success: true }; }
                return { success: false, errorKey: "sendButtonMissing" };
            });
        },
        'ULTRAX_PUBLISH_PROJECT': async (token, projectId) => {
            return await executeLovableAction(token, projectId, async (t, pid) => {
                const btn = document.querySelector('button[aria-label*="Publish"]');
                if (btn) { btn.click(); return { success: true }; }
                return { success: false, errorKey: "publishButtonMissing" };
            });
        },
        'ULTRAX_DOWNLOAD_PROJECT': async (token, projectId) => {
            return await executeLovableAction(token, projectId, async (t, pid) => {
                const btn = document.querySelector('button[aria-label*="Download"], button[aria-label*="Export"]');
                if (btn) { btn.click(); return { success: true }; }
                return { success: false, errorKey: "downloadButtonMissing" };
            });
        },
        'ULTRAX_RESET_PROJECT': async (token, projectId) => {
            return await executeLovableAction(token, projectId, async (t, pid) => {
                const btn = document.querySelector('button[aria-label*="Reset"], button[aria-label*="Discard"]');
                if (btn) { btn.click(); return { success: true }; }
                return { success: false, errorKey: "resetButtonMissing" };
            });
        },
        'ULTRAX_TOGGLE_SUGGESTIONS': async (token, projectId) => {
            return await executeLovableAction(token, projectId, async (t, pid) => {
                const btn = document.querySelector('button[aria-label*="Suggestions"], button[aria-label*="Ideas"]');
                if (btn) { btn.click(); return { success: true }; }
                return { success: false, errorKey: "suggestionsButtonMissing" };
            });
        }
    };

    async function executeLovableAction(token, projectId, func) {
        try {
            const tabs = await chrome.tabs.query({ url: "*://lovable.dev/projects/*" });
            const targetTab = tabs.find(t => t.url.includes(projectId)) || tabs[0];
            if (!targetTab) return { success: false, error: tr('projectTabMissing', 'Lovable project tab not found.') };
            const results = await chrome.scripting.executeScript({
                target: { tabId: targetTab.id },
                world: "MAIN",
                func: func,
                args: [token, projectId]
            });
            const result = results[0].result;
            if (result?.errorKey) {
                const fallbacks = {
                    sendButtonMissing: 'Send button not found on the page.', publishButtonMissing: 'Publish button not found.',
                    downloadButtonMissing: 'Download button not found.', resetButtonMissing: 'Reset button not found.',
                    suggestionsButtonMissing: 'Suggestions button not found.'
                };
                return { ...result, error: tr(result.errorKey, fallbacks[result.errorKey] || result.errorKey) };
            }
            return result;
        } catch (e) {
            return { success: false, error: e.message };
        }
    }

    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (actions[message.type]) {
            actions[message.type](message.token, message.projectId)
                .then(sendResponse)
                .catch(err => sendResponse({ success: false, error: err.message }));
            return true;
        }
    });
})();
