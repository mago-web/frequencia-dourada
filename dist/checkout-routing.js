// Roteamento por tamanho de tela e oferta de saída, sem distinção por origem do anúncio.
(() => {
  'use strict';
  const checkout = new URL('https://pay.cakto.com.br/qrimjbr');
  const query = new URLSearchParams(location.search);
  // Modo de visualização manual: permite abrir a página completa no desktop.
  const manualView = query.get('visualizar') === '1';
  for (const key of ['src', 'sck', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']) {
    if (query.get(key)) checkout.searchParams.set(key, query.get(key));
  }
  try {
    if (localStorage.getItem('fd-marketing-consent-v2') === 'accept' && query.get('fbclid')) {
      checkout.searchParams.set('fbclid', query.get('fbclid'));
    }
  } catch (_) {}

  // A mesma URL de compra dos demais CTAs; replace evita um ciclo ao voltar.
  if (!manualView && matchMedia('(min-width: 981px) and (hover: hover) and (pointer: fine)').matches) {
    location.replace(checkout.href);
    return;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const dialog = document.querySelector('#exit-offer');
    if (!dialog || typeof dialog.showModal !== 'function') return;
    const checkoutLink = dialog.querySelector('[data-checkout]');
    const leaveButton = dialog.querySelector('[data-exit-leave]');
    const stayButton = dialog.querySelector('[data-exit-stay]');
    const key = 'fdExitOfferShown';
    const stateKey = 'fdExitOffer';
    let shown = false;
    let armed = false;
    let backIntent = false;
    let token = '';
    try { shown = sessionStorage.getItem(key) === '1'; } catch (_) {}
    checkoutLink.href = checkout.href;

    function showOffer(fromBack) {
      if (shown || dialog.open) return;
      shown = true;
      backIntent = fromBack;
      try { sessionStorage.setItem(key, '1'); } catch (_) {}
      leaveButton.hidden = !fromBack;
      stayButton.hidden = fromBack;
      dialog.showModal();
    }

    // Só registra a intenção depois de interação real e quando há histórico.
    // A opção Sair continua voltando à página anterior, sem redirecionamento obrigatório.
    function armBack() {
      if (shown || armed || history.length < 2 || history.state?.[stateKey]) return;
      token = String(Date.now());
      try {
        const current = history.state && typeof history.state === 'object' ? history.state : {};
        history.replaceState({ ...current, [stateKey]: token + ':base' }, '', location.href);
        history.pushState({ ...current, [stateKey]: token + ':active' }, '', location.href);
        armed = true;
      } catch (_) {}
    }
    document.addEventListener('pointerdown', armBack, { passive: true });
    document.addEventListener('keydown', armBack);
    window.addEventListener('popstate', event => {
      if (armed && event.state?.[stateKey] === token + ':base') {
        armed = false;
        showOffer(true);
      }
    });
    // Em telas com ponteiro, também detecta a intenção de sair pelo topo.
    document.addEventListener('mouseout', event => {
      if (event.relatedTarget === null && event.clientY <= 0 && matchMedia('(hover: hover)').matches) {
        showOffer(false);
      }
    });
    leaveButton.addEventListener('click', () => {
      dialog.close();
      if (backIntent) history.back();
    });
    stayButton.addEventListener('click', () => dialog.close());
  }, { once: true });
})();
