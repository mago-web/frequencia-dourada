(() => {
  'use strict';
  const pixelId = '1578661216899123';
  const storageKey = 'fd-marketing-consent-v2';
  const banner = document.querySelector('[data-cookie-banner]');
  const settings = document.querySelector('[data-cookie-settings]');
  if (!banner || !settings) return;
  let started = false;
  let caktoStarted = false;
  let choice = null;
  try {
    choice = localStorage.getItem(storageKey);
    // Não reaproveitar o aceite anterior: agora há um segundo rastreador.
    if (!choice && localStorage.getItem('fd-marketing-consent-v1') === 'reject') choice = 'reject';
  } catch (_) {}
  settings.hidden = false;

  function startPixel() {
    if (started) return;
    started = true;
    if (!window.fbq) {
      const fbq = function() {
        if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
        else fbq.queue.push(arguments);
      };
      window.fbq = fbq;
      window._fbq = fbq;
      fbq.push = fbq;
      fbq.loaded = true;
      fbq.version = '2.0';
      fbq.queue = [];
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(script);
    }
    // Não usar correspondência avançada ou captura automática de eventos.
    window.fbq('set', 'autoConfig', false, pixelId);
    window.fbq('init', pixelId);
    window.fbq('consent', 'grant');
    window.fbq('trackSingle', pixelId, 'PageView');
    window.fbq('trackSingle', pixelId, 'ViewContent');
  }

  function startCaktoTracker() {
    if (caktoStarted) return;
    caktoStarted = true;
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://api.cakto.com.br/api/product/checkout/tracker.js';
    document.body.appendChild(script);
  }

  function updateCheckoutLinks() {
    // Preservar as UTMs existentes. O identificador de clique é opcional
    // e só é encaminhado quando o visitante aceita o rastreamento.
    const clickId = new URLSearchParams(window.location.search).get('fbclid');
    for (const link of document.querySelectorAll('[data-checkout]')) {
      const url = new URL(link.href);
      if (choice === 'accept' && clickId) url.searchParams.set('fbclid', clickId);
      else url.searchParams.delete('fbclid');
      link.href = url.toString();
    }
  }

  function choose(value) {
    choice = value;
    try { localStorage.setItem(storageKey, value); } catch (_) {}
    banner.hidden = true;
    if (value === 'accept') {
      if (started && window.fbq) window.fbq('consent', 'grant');
      else startPixel();
      startCaktoTracker();
    } else if (started && window.fbq) {
      window.fbq('consent', 'revoke');
      // Remover os identificadores first-party da Meta quando presentes.
      for (const name of ['_fbp', '_fbc']) {
        document.cookie = name + '=; Max-Age=0; path=/; SameSite=Lax';
      }
    }
    updateCheckoutLinks();
    // O script externo não fornece aqui um método de desligamento;
    // recarregar garante que ele não volte a ser executado após a recusa.
    if (value === 'reject' && caktoStarted) window.location.reload();
  }

  for (const button of banner.querySelectorAll('[data-cookie-choice]')) {
    button.addEventListener('click', () => choose(button.dataset.cookieChoice));
  }
  settings.addEventListener('click', () => {
    banner.hidden = false;
    banner.querySelector('button').focus();
  });
  if (choice === 'accept') { startPixel(); startCaktoTracker(); }
  else if (choice !== 'reject') banner.hidden = false;
  updateCheckoutLinks();
})();
