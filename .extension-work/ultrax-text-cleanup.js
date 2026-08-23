(() => {
  'use strict';

  const STORAGE_KEY = 'ultrax_ui_locale';
  const MANUAL_KEY = 'ultrax_ui_locale_manual';
  const messages = {
    pt: {
      secureAccess: 'Acesso seguro',
      licenseEyebrow: 'IDENTIFICAÇÃO SEGURA',
      welcomeBack: 'Bem-vindo de volta',
      licenseIntro: 'Informe sua licença UltraX para acessar seu ambiente inteligente.',
      licenseLabel: 'Chave de licença',
      activateLicense: 'Ativar Licença',
      protectedSession: 'Sessão protegida e vinculada ao seu dispositivo',
      attach: 'Anexar arquivo',
      mic: 'Usar microfone',
      placeholder: 'Escreva seu comando...',
      optimize: 'Otimizar com IA',
      poweredBy: 'Powered by UltraX 5.2 • Edição Premium',
      guide: 'GUIA RÁPIDO',
      tutorialTitle: 'Tutorial de como usar os métodos',
      premiumMethod: 'USE PRIMEIRO O MÉTODO PREMIUM',
      premiumMethodCopy: 'UltraX Mode é o método padrão. Mantenha-o selecionado para uso normal.',
      ownQuota: 'Use sempre primeiro. Possui 100 envios próprios por janela de 24 horas e permanece como padrão.',
      ifNot: 'Se não resolver',
      ifNotCopy: 'Troque para UltraX 3 - Global e tente novamente.',
      confirm: 'Confirmação',
      confirmCopy: 'Aguarde a confirmação do servidor antes de enviar novamente.',
      limit: 'ATENÇÃO AO LIMITE',
      limitCopy: 'O UltraX Mode possui 100 prompts próprios. Ao atingir 100 usos, ele fica bloqueado e a cota é renovada após completar 24 horas.',
      limitRelease: 'Ao atingir o limite, a liberação acontece após completar 24 horas.',
      emergencyCopy: 'Faça isso somente em uma urgência real, como uma correção crítica de backend. Para uso normal, aguarde a renovação das 24 horas.',
      understood: 'Entendi — usar UltraX Mode',
    },
    en: {
      secureAccess: 'Secure access',
      licenseEyebrow: 'SECURE IDENTIFICATION',
      welcomeBack: 'Welcome back',
      licenseIntro: 'Enter your UltraX license to access your intelligent environment.',
      licenseLabel: 'License key',
      activateLicense: 'Activate License',
      protectedSession: 'Session protected and linked to your device',
      attach: 'Attach file',
      mic: 'Use microphone',
      placeholder: 'Enter your command...',
      optimize: 'Optimize with AI',
      poweredBy: 'Powered by UltraX 5.2 • Premium Edition',
      guide: 'QUICK GUIDE',
      tutorialTitle: 'How to use the methods',
      premiumMethod: 'USE THE PREMIUM METHOD FIRST',
      premiumMethodCopy: 'UltraX Mode is the default method. Keep it selected for normal use.',
      ownQuota: 'Use it first. It has 100 dedicated sends per 24-hour window and remains the default.',
      ifNot: 'If it does not solve it',
      ifNotCopy: 'Switch to UltraX 3 - Global and try again.',
      confirm: 'Confirmation',
      confirmCopy: 'Wait for server confirmation before sending again.',
      limit: 'LIMIT WARNING',
      limitCopy: 'UltraX Mode has 100 dedicated prompts. When it reaches 100 uses, it is blocked and the quota renews after 24 hours.',
      limitRelease: 'When the limit is reached, access returns after 24 hours.',
      emergencyCopy: 'Do this only in a real emergency, like a critical backend fix. For normal use, wait for the 24-hour renewal.',
      understood: 'Got it — use UltraX Mode',
    },
    es: {
      secureAccess: 'Acceso seguro',
      licenseEyebrow: 'IDENTIFICACIÓN SEGURA',
      welcomeBack: 'Bienvenido de nuevo',
      licenseIntro: 'Introduce tu licencia UltraX para acceder a tu entorno inteligente.',
      licenseLabel: 'Clave de licencia',
      activateLicense: 'Activar licencia',
      protectedSession: 'Sesión protegida y vinculada a tu dispositivo',
      attach: 'Adjuntar archivo',
      mic: 'Usar micrófono',
      placeholder: 'Escribe tu comando...',
      optimize: 'Optimizar con IA',
      poweredBy: 'Powered by UltraX 5.2 • Edición Premium',
      guide: 'GUÍA RÁPIDA',
      tutorialTitle: 'Tutorial de cómo usar los métodos',
      premiumMethod: 'USA PRIMERO EL MÉTODO PREMIUM',
      premiumMethodCopy: 'UltraX Mode es el método predeterminado. Mantenlo seleccionado para uso normal.',
      ownQuota: 'Úsalo primero. Tiene 100 envíos propios por ventana de 24 horas y permanece como predeterminado.',
      ifNot: 'Si no se resuelve',
      ifNotCopy: 'Cambia a UltraX 3 - Global e inténtalo de nuevo.',
      confirm: 'Confirmación',
      confirmCopy: 'Espera la confirmación del servidor antes de enviar otra vez.',
      limit: 'ATENCIÓN AL LÍMITE',
      limitCopy: 'UltraX Mode tiene 100 prompts propios. Al llegar a 100 usos, se bloquea y la cuota se renueva después de 24 horas.',
      limitRelease: 'Al alcanzar el límite, la liberación ocurre después de 24 horas.',
      emergencyCopy: 'Haz esto solo en una urgencia real, como una corrección crítica de backend. Para uso normal, espera la renovación de 24 horas.',
      understood: 'Entendido — usar UltraX Mode',
    },
  };

  function getLang() {
    const html = document && document.documentElement ? document.documentElement : null;
    const stored = localStorage.getItem(MANUAL_KEY) ||
      localStorage.getItem(STORAGE_KEY) ||
      (html && html.lang) ||
      navigator.language ||
      'en';
    const value = String(stored).toLowerCase();
    if (value.startsWith('pt')) return 'pt';
    if (value.startsWith('es')) return 'es';
    return 'en';
  }

  function setText(selector, text) {
    const node = document.querySelector(selector);
    if (node) node.textContent = text;
  }

  function setAttr(selector, name, value) {
    const node = document.querySelector(selector);
    if (node) node.setAttribute(name, value);
  }

  function runCleanup() {
    const t = messages[getLang()] || messages.en;
    document.querySelectorAll('.topbar-badge').forEach((node) => { node.textContent = '● PRO'; });
    setText('.hero-access-chip', t.secureAccess);
    const heroChip = document.querySelector('.hero-access-chip');
    if (heroChip && !heroChip.querySelector('span')) heroChip.prepend(document.createElement('span'));
    setText('.license-eyebrow', t.licenseEyebrow);
    setText('.license-welcome h2', t.welcomeBack);
    setText('.license-welcome p', t.licenseIntro);
    setText('.license-field-label', t.licenseLabel);
    setText('#btn-activate-text', t.activateLicense);
    const activateArrow = document.querySelector('.btn-arrow');
    if (activateArrow) activateArrow.textContent = '→';
    setText('.license-security-note span:last-child', t.protectedSession);
    setAttr('#btn-attach', 'title', t.attach);
    setAttr('#btn-attach', 'aria-label', t.attach);
    setAttr('#btn-mic', 'title', t.mic);
    setAttr('#btn-mic', 'aria-label', t.mic);
    setAttr('#msg-input', 'placeholder', t.placeholder);
    const optimize = document.querySelector('#btn-ai-optimize');
    if (optimize) {
      optimize.innerHTML = `<span class="ai-spark">✦</span> ${t.optimize}`;
    }
    setText('.footer-powered', t.poweredBy);
    const close = document.querySelector('#ultrax-tutorial-close');
    if (close) {
      close.textContent = '×';
      close.setAttribute('aria-label', getLang() === 'en' ? 'Close tutorial' : getLang() === 'es' ? 'Cerrar tutorial' : 'Fechar tutorial');
    }
    setText('.ultrax-tutorial-kicker', t.guide);
    setText('#ultrax-tutorial-title', t.tutorialTitle);
    setText('.ultrax-tutorial-alert strong', t.premiumMethod);
    setText('.ultrax-tutorial-alert span', t.premiumMethodCopy);
    const steps = document.querySelectorAll('.ultrax-tutorial-steps li');
    if (steps[0]) {
      steps[0].querySelector('b').textContent = 'UltraX Mode';
      steps[0].querySelector('span').textContent = t.ownQuota;
    }
    if (steps[1]) {
      steps[1].querySelector('b').textContent = t.ifNot;
      steps[1].querySelector('span').textContent = t.ifNotCopy;
    }
    if (steps[2]) {
      steps[2].querySelector('b').textContent = t.confirm;
      steps[2].querySelector('span').textContent = t.confirmCopy;
    }
    setText('.ultrax-tutorial-limit strong', t.limit);
    const limitParagraphs = document.querySelectorAll('.ultrax-tutorial-limit p');
    if (limitParagraphs[0]) limitParagraphs[0].textContent = t.limitCopy;
    if (limitParagraphs[2]) limitParagraphs[2].textContent = t.limitRelease;
    const emergencyParagraphs = document.querySelectorAll('.ultrax-tutorial-emergency p');
    if (emergencyParagraphs[1]) emergencyParagraphs[1].textContent = t.emergencyCopy;
    setText('#ultrax-tutorial-understood', t.understood);
  }

  runCleanup();
  window.addEventListener('ultrax:language-changed', runCleanup);
  document.addEventListener('DOMContentLoaded', runCleanup, { once: true });
  const html = document && document.documentElement ? document.documentElement : null;
  if (html && typeof MutationObserver !== 'undefined') {
    new MutationObserver((mutations) => {
      if (mutations.some((mutation) => mutation.type === 'attributes' && mutation.attributeName === 'lang')) {
        runCleanup();
      }
    }).observe(html, { attributes: true, attributeFilter: ['lang'] });
  }
  setTimeout(runCleanup, 100);
  setTimeout(runCleanup, 600);
})();
