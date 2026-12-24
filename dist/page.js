// Data local do visitante, atualizada também após a meia-noite.
const offerDate = document.querySelector('[data-offer-date]');
if (offerDate) {
  const time = offerDate.querySelector('time');
  const updateOfferDate = () => {
    const now = new Date();
    time.textContent = now.toLocaleDateString('pt-BR');
    time.dateTime = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
    offerDate.hidden = false;
  };
  updateOfferDate();
  setInterval(updateOfferDate, 60000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateOfferDate();
  });
}

const trackingKeys = [
  'src',
  'sck',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
];

const pageParameters = new URLSearchParams(window.location.search);

for (const link of document.querySelectorAll('[data-checkout]')) {
  const checkout = new URL(link.href);

  for (const key of trackingKeys) {
    const value = pageParameters.get(key);
    if (value) checkout.searchParams.set(key, value);
  }

  link.href = checkout.toString();
}

// Carrossel responsivo: movimento linear, lento e contínuo.
// O toque, clique ou navegação manual interrompe o autoplay até recarregar.
const setupContinuousCarousel = (trackSelector, sectionSelector, dotsSelector, speed) => {
  const track = document.querySelector(trackSelector);
  if (!track) return;
  const section = track.closest(sectionSelector);
  const cards = Array.from(track.children);
  const dots = Array.from(section.querySelectorAll(dotsSelector + ' span'));
  const mobile = matchMedia('(max-width: 640px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const count = cards.length;
  if (count < 2) return;

  // Velocidade em pixels CSS por segundo, sem aceleração nem intervalos.
  const edge = Math.min(4, count); // clones suficientes para o loop, inclusive com apenas dois relatos
  let clones = [], slides = cards, positions = [];
  let visible = false, enabled = false, pausedByUser = false, manual = false;
  let frame = 0, lastTime = 0, x = 0, settle = 0, generation = 0;
  let pointerStart = null;
  let first = 0, cycle = 0;

  const measure = () => {
    const box = track.getBoundingClientRect();
    const scroll = track.scrollLeft;
    positions = slides.map(el => {
      const r = el.getBoundingClientRect();
      return scroll + r.left - box.left - (mobile.matches ? (track.clientWidth - r.width) / 2 : 0);
    });
    first = positions[edge] || 0;
    cycle = (positions[edge + count] || 0) - first;
  };
  const updateDots = () => {
    if (!enabled || !positions.length) return;
    const scroll = track.scrollLeft;
    let best = 0;
    for (let i = 1; i < positions.length; i++) {
      if (Math.abs(positions[i] - scroll) < Math.abs(positions[best] - scroll)) best = i;
    }
    const logical = ((best - edge) % count + count) % count;
    dots.forEach((dot, i) => dot.classList.toggle('is-active', i === logical));
  };
  const wrap = value => cycle > 0 ? first + ((value - first) % cycle + cycle) % cycle : value;
  const eligible = () => enabled && visible && !pausedByUser && !document.hidden && !reduced.matches;
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
  };
  const tick = now => {
    frame = 0;
    if (!eligible() || cycle <= 0) return;
    if (lastTime) {
      x = wrap(x + speed * Math.min(now - lastTime, 100) / 1000);
      track.scrollLeft = x;
      updateDots();
    }
    lastTime = now;
    frame = requestAnimationFrame(tick);
  };
  const start = () => {
    if (!eligible() || frame) return;
    generation++;
    track.style.scrollSnapType = 'none';
    measure();
    if (cycle <= 0) return;
    x = wrap(track.scrollLeft);
    track.scrollLeft = x;
    lastTime = 0;
    frame = requestAnimationFrame(tick);
  };
  const pause = () => {
    if (!enabled) return;
    pausedByUser = true;
    stop();
    // Não reativar o snap num simples toque: a imagem para no ponto em que está.
  };
  const enableManual = () => {
    pause();
    if (!enabled) return;
    manual = true;
    track.style.removeProperty('scroll-snap-type');
  };
  const clone = card => {
    const el = card.cloneNode(true);
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('data-carousel-clone', '');
    el.querySelectorAll('img').forEach(img => { img.loading = 'lazy'; });
    return el;
  };
  const jump = value => {
    const g = ++generation;
    track.style.scrollSnapType = 'none';
    track.scrollLeft = value;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (generation !== g || !enabled) return;
      if (manual || reduced.matches) track.style.removeProperty('scroll-snap-type');
      updateDots();
      start();
    }));
  };
  const configure = () => {
    stop();
    generation++;
    clearTimeout(settle);
    clones.forEach(el => el.remove());
    clones = [];
    enabled = true;
    slides = cards;
    positions = [];
    if (!enabled) {
      track.removeAttribute('tabindex');
      track.style.removeProperty('scroll-snap-type');
      track.scrollLeft = 0;
      return;
    }
    track.setAttribute('tabindex', '0');
    const before = cards.slice(-edge).map(clone);
    const after = cards.slice(0, edge).map(clone);
    clones = [...before, ...after];
    track.prepend(...before);
    track.append(...after);
    slides = Array.from(track.children);
    measure();
    jump(first);
  };
  track.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointerStart = { x: event.clientX, y: event.clientY, scroll: track.scrollLeft,
      type: event.pointerType, id: event.pointerId, dragging: false };
    pause();
  }, { passive: true });
  track.addEventListener('pointermove', event => {
    if (!pointerStart || event.pointerId !== pointerStart.id) return;
    const dx = event.clientX - pointerStart.x;
    if (!pointerStart.dragging && Math.hypot(dx, event.clientY - pointerStart.y) > 7) {
      if (pointerStart.type !== 'mouse') {
        enableManual();
        pointerStart = null;
        return;
      }
      pause();
      manual = true;
      pointerStart.dragging = true;
      track.style.scrollSnapType = 'none';
      track.classList.add('is-dragging');
      track.setPointerCapture(event.pointerId);
    }
    if (pointerStart?.dragging) {
      event.preventDefault();
      track.scrollLeft = pointerStart.scroll - dx;
      updateDots();
    }
  });
  const finishPointer = event => {
    if (!pointerStart || event.pointerId !== pointerStart.id) return;
    if (pointerStart.dragging) {
      track.classList.remove('is-dragging');
      track.style.removeProperty('scroll-snap-type');
      if (track.hasPointerCapture(event.pointerId)) track.releasePointerCapture(event.pointerId);
    } else if (event.type === 'pointercancel') {
      enableManual();
    }
    pointerStart = null;
  };
  window.addEventListener('pointerup', finishPointer, { passive: true });
  window.addEventListener('pointercancel', finishPointer, { passive: true });
  track.addEventListener('dragstart', event => event.preventDefault());
  track.addEventListener('click', pause);
  track.addEventListener('focusin', pause);
  track.addEventListener('wheel', event => {
    if (Math.abs(event.deltaX) > 1 || event.shiftKey) enableManual();
  }, { passive: true });
  track.addEventListener('keydown', event => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) enableManual();
  });
  track.addEventListener('scroll', () => {
    if (!enabled) return;
    updateDots();
    if (!manual || frame || pointerStart?.dragging) return;
    clearTimeout(settle);
    settle = setTimeout(() => {
      measure();
      const current = track.scrollLeft;
      if (cycle > 0 && (current < first - 1 || current >= first + cycle - 1)) jump(wrap(current));
    }, 180);
  }, { passive: true });
  const observer = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting && entries[0].intersectionRatio >= .2;
    if (visible) start(); else stop();
  }, { threshold: [0, .2] });
  observer.observe(section);
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      stop();
      track.style.removeProperty('scroll-snap-type');
    } else start();
  });
  window.addEventListener('resize', () => {
    if (!enabled) return;
    stop();
    measure();
    start();
  }, { passive: true });
  configure();
};
setupContinuousCarousel('[data-audience-track]', '.audience-section', '[data-audience-dots]', 28);
setupContinuousCarousel('[data-feedback-track]', '.feedback-section', '[data-feedback-dots]', 22);

// Reveal on scroll: somente elementos abaixo da dobra, uma vez por visita.
// Sem JS ou com movimento reduzido, todo o conteúdo permanece visível.
(() => {
  if (!('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;

  const targets = Array.from(document.querySelectorAll([
    '.audience-section > h2',
    '.audience-section > .audience-grid',
    '.audience-section > .audience-dots',
    '.deliverables-section > h2',
    '.deliverables-list > .deliverable',
    '.deliverables-message > h3',
    '.deliverables-message > .deliverables-cycle-image',
    '.deliverables-message > .deliverables-check-intro',
    '.deliverables-checks > li',
    '.info-section:not(.audience-section) > h2',
    '.info-section:not(.audience-section) .info-grid > .info-box',
    '.audio-process > .audio-process-step',
    '.method-action',
    '.founder-section > h2',
    '.founder-profile',
    '.feedback-section > h2',
    '.feedback-track',
    '.purchase',
    '.assurance',
    '.faq',
    '.bottom-action'
  ].join(',')));
  const pending = new Set();
  const mobileReveal = matchMedia('(max-width: 640px)');
  let nextMobileReveal = 0;
  const reveal = (element, instant = false, delay = 0) => {
    if (!pending.has(element)) return;
    if (instant) element.style.transition = 'none';
    element.style.setProperty('--reveal-delay', (instant ? 0 : delay) + 'ms');
    element.classList.remove('reveal-pending');
    pending.delete(element);
    observer.unobserve(element);
  };
  const observer = new IntersectionObserver(entries => {
    // Quando vários elementos entram juntos, revelar na ordem da página.
    const entering = entries.filter(entry => entry.isIntersecting && pending.has(entry.target))
      .sort((a, b) => targets.indexOf(a.target) - targets.indexOf(b.target));
    const now = performance.now();
    entering.forEach((entry, index) => {
      if (mobileReveal.matches) {
        // Escalonar inclusive quando os elementos cruzam o limite em chamadas distintas.
        const delay = Math.min(480, Math.max(0, nextMobileReveal - now));
        nextMobileReveal = now + delay + 155;
        reveal(entry.target, false, delay);
      } else {
        reveal(entry.target, false, Math.min(index * 110, 330));
      }
    });
  }, { rootMargin: '0px 0px -7% 0px', threshold: 0.04 });

  const viewport = window.innerHeight || document.documentElement.clientHeight;
  for (const element of targets) {
    const rect = element.getBoundingClientRect();
    // Hero e qualquer conteúdo já visível nunca são ocultados.
    if (rect.top < viewport || rect.height === 0) continue;
    element.classList.add('reveal-item', 'reveal-pending');
    pending.add(element);
    observer.observe(element);
  }
  document.addEventListener('focusin', event => {
    for (const element of pending) {
      if (element.contains(event.target)) reveal(element, true);
    }
  });
  const revealAnchor = () => {
    if (!location.hash) return;
    let target;
    try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); }
    catch { return; }
    if (!target) return;
    for (const element of pending) {
      if (element === target || element.contains(target)) reveal(element, true);
    }
  };
  window.addEventListener('hashchange', revealAnchor);
  revealAnchor();
  reduced.addEventListener('change', () => {
    if (!reduced.matches) return;
    for (const element of pending) reveal(element, true);
    observer.disconnect();
  });
})();

// CTA fixo mobile: permanece disponível durante a leitura, inclusive na oferta.
(() => {
  const bar = document.querySelector('.sticky-offer');
  const stickyLink = bar?.querySelector('a');
  const heroAction = document.querySelector('.hero-action');
  const purchase = document.querySelector('.purchase');
  const offerButton = purchase?.querySelector('[data-checkout]');
  const finalButton = document.querySelector('.bottom-action [data-checkout]');
  if (!bar || !stickyLink || !heroAction || !purchase || !offerButton || !finalButton) return;
  const mobile = matchMedia('(max-width: 640px)');
  let frame = 0;
  const update = () => {
    frame = 0;
    const height = window.innerHeight;
    const buttonVisible = element => {
      const rect = element.getBoundingClientRect();
      return rect.top >= 0 && rect.bottom <= height;
    };
    const offerReached = purchase.getBoundingClientRect().top <= height * .65;
    // Antes da oferta, mostrar o preço; quando já chegou, comprar diretamente.
    stickyLink.href = offerReached ? offerButton.href : '#oferta';
    stickyLink.toggleAttribute('data-checkout', offerReached);
    stickyLink.toggleAttribute('data-offer-link', !offerReached);
    bar.hidden = !(mobile.matches && heroAction.getBoundingClientRect().bottom <= 0 &&
      !buttonVisible(offerButton) && !buttonVisible(finalButton));
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  mobile.addEventListener('change', schedule);
  update();
})();

// Instrumentação local para futura integração: não envia dados a terceiros.
(() => {
  const layer = window.dataLayer = window.dataLayer || [];
  const push = (event, detail = {}) => layer.push({ event, ...detail });
  push('fd_page_view');
  const seen = new Set();
  const scroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (max <= 0) return;
    const percent = Math.min(100, Math.round(window.scrollY / max * 100));
    for (const mark of [25, 50, 75, 90]) {
      if (percent >= mark && !seen.has(mark)) {
        seen.add(mark);
        push('fd_scroll_depth', { percent: mark });
      }
    }
  };
  window.addEventListener('scroll', scroll, { passive: true });
  for (const link of document.querySelectorAll('[data-checkout], [data-offer-link]')) {
    link.addEventListener('click', () => {
      const location = link.closest('.sticky-offer') ? 'sticky_mobile' :
        link.closest('.hero') ? 'hero' :
        link.closest('.purchase') ? 'offer' :
        link.closest('.bottom-action') ? 'final' : 'method';
      push(link.hasAttribute('data-checkout') ? 'fd_checkout_click' : 'fd_offer_click', { location });
    });
  }
  if ('IntersectionObserver' in window) {
    const offer = document.querySelector('.purchase');
    if (offer) {
      const observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) { push('fd_offer_view'); observer.disconnect(); }
      }, { threshold: 0.2 });
      observer.observe(offer);
    }
  }
})();
