/* Quadleo — interactions & scroll choreography */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  let vh = window.innerHeight, vw = window.innerWidth;

  /* ---------------------------------------------------------
     Nav: scrolled state, mobile menu, active link
     --------------------------------------------------------- */
  const nav = $('.nav');
  const burger = $('.nav__burger');
  const menu = $('#mobile-menu');
  const setMenu = open => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); burger.focus(); } });

  const navLinks = $$('.nav__pill a');
  const spy = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) navLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean).forEach(s => spy.observe(s));

  /* ---------------------------------------------------------
     Small builders
     --------------------------------------------------------- */
  // client marquee: duplicate the set for a seamless loop
  const track = $('.marquee__track');
  $$('img', track).forEach(img => { const c = img.cloneNode(true); c.alt = ''; c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });

  // uptime bars
  const bars = $('.uptime__bars');
  if (bars) bars.innerHTML = Array.from({ length: 30 }, (_, i) => `<i style="--i:${i};height:${i === 16 ? 55 : 100}%;align-self:end"></i>`).join('');

  // footer wordmark: split into letters
  const giant = $('[data-giant]');
  if (giant) {
    giant.innerHTML = [...giant.textContent].map((c, i) => c === ' ' ? ' ' : `<span class="ch" style="transition-delay:${i * 28}ms">${c}</span>`).join('');
    /* each letter shows its own slice of one gradient spanning the word */
    const paintGiant = () => {
      const g = giant.getBoundingClientRect();
      giant.querySelectorAll('.ch').forEach(ch => {
        ch.style.backgroundSize = g.width + 'px 100%';
        ch.style.backgroundPosition = (g.left - ch.getBoundingClientRect().left) + 'px 0';
      });
    };
    paintGiant();
    window.addEventListener('resize', paintGiant);
    document.fonts && document.fonts.ready.then(paintGiant);
    new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { giant.classList.add('in'); o.disconnect(); } }), { threshold: .4 }).observe(giant);
  }

  /* ---------------------------------------------------------
     Services: rows fade up 16px as they enter; mockups start
     --------------------------------------------------------- */
  /* products: one panel open; hover (mouse), click or keyboard opens another */
  const prodsEl = $('[data-prods]');
  if (prodsEl) {
    const prods = $$('[data-prod]');
    const openProd = el => {
      if (el.classList.contains('is-open')) return;
      prods.forEach(p => { const on = p === el; p.classList.toggle('is-open', on); $('.prod__tab', p).setAttribute('aria-expanded', on); });
    };
    const sizeProds = () => {
      const w = prodsEl.clientWidth, n = prods.length, gap = 12;
      prodsEl.style.setProperty('--ow', ((w - gap * (n - 1)) * 5.4 / (5.4 + n - 1)).toFixed(0) + 'px');
    };
    sizeProds(); addEventListener('resize', sizeProds);
    const fine = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 901px)');
    let hoverT;
    prods.forEach(p => {
      $('.prod__tab', p).addEventListener('click', () => openProd(p));
      p.addEventListener('mouseenter', () => { if (!fine.matches) return; clearTimeout(hoverT); hoverT = setTimeout(() => openProd(p), 90); });
      p.addEventListener('mouseleave', () => clearTimeout(hoverT));
    });
  }
  const feats = $$('[data-feat]');
  const featIO = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); featIO.unobserve(e.target); }
  }), { threshold: .25, rootMargin: '0px 0px -8% 0px' });
  feats.forEach(f => featIO.observe(f));

  /* ---------------------------------------------------------
     FAQ: smooth open / close, one at a time
     --------------------------------------------------------- */
  const faqs = $$('.acc details');
  const animateBody = (d, open) => {
    const body = $('.acc__body', d);
    if (reduce) { d.open = open; return; }
    if (open) {
      d.open = true;
      body.animate([{ height: '0px', opacity: 0 }, { height: body.scrollHeight + 'px', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
    } else {
      const a = body.animate([{ height: body.scrollHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
      a.onfinish = () => { d.open = false; };
    }
  };
  faqs.forEach(d => $('summary', d).addEventListener('click', e => {
    e.preventDefault();
    const willOpen = !d.open;
    if (willOpen) faqs.forEach(o => { if (o !== d && o.open) animateBody(o, false); });
    animateBody(d, willOpen);
  }));

  /* ---------------------------------------------------------
     Count-ups and number rows
     --------------------------------------------------------- */
  const countUp = el => {
    const end = +el.dataset.count, t0 = performance.now(), dur = 1500;
    const tick = now => { const k = clamp((now - t0) / dur); el.textContent = Math.round(end * easeOut(k)); if (k < 1) requestAnimationFrame(tick); };
    el.textContent = '0'; requestAnimationFrame(tick);
  };
  const rowIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    rowIO.unobserve(e.target);
    e.target.classList.add('in');
    const c = $('[data-count]', e.target);
    if (c && !reduce) countUp(c);
  }), { threshold: .5 });
  $$('[data-row]').forEach(r => rowIO.observe(r));

  /* ---------------------------------------------------------
     Contact form
     --------------------------------------------------------- */
  const cap = $('.captcha');
  if (cap) cap.addEventListener('error', () => { cap.style.visibility = 'hidden'; });
  const form = $('#contact-form');
  if (form) {
    const status = $('.form__status', form);
    const fields = $$('input:not([type=hidden]), textarea', form);
    const msg = el => {
      if (el.validity.valueMissing) return 'Please fill this in.';
      if (el.type === 'email' && el.validity.typeMismatch) return 'Enter an email like name@company.com.';
      if (el.name === 'form_phone' && el.validity.patternMismatch) return 'Enter a 10-digit phone number.';
      return '';
    };
    const check = el => {
      const m = msg(el), f = el.closest('.field');
      f.classList.toggle('has-error', !!m);
      $('.err', f).textContent = m;
      el.setAttribute('aria-invalid', String(!!m));
      return !m;
    };
    fields.forEach(el => el.addEventListener('blur', () => { if (el.value) check(el); }));
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!fields.map(check).every(Boolean)) { fields.find(f => f.getAttribute('aria-invalid') === 'true').focus(); return; }
      const btn = $('button[type=submit]', form);
      btn.disabled = true; btn.textContent = 'Sending…'; status.textContent = '';
      try {
        const res = await fetch(form.action, { method: 'POST', body: new FormData(form) });
        if (!res.ok) throw new Error(res.status);
        form.reset();
        status.textContent = 'Thanks — your message is with our team. We will get back to you soon.';
      } catch {
        status.textContent = 'We couldn’t send that just now. Please email info@quadleo.com or WhatsApp +91 70127 33393.';
      } finally {
        btn.disabled = false; btn.textContent = 'Send message';
        if (cap && cap.style.visibility !== 'hidden') cap.src = 'mail/captcha.php?' + Date.now();
      }
    });
  }

  const y = $('[data-year]');
  if (y) y.textContent = new Date().getFullYear();

  /* ---------------------------------------------------------
     Nav background (needed with or without motion)
     --------------------------------------------------------- */
  const navState = () => nav.classList.toggle('is-scrolled', window.scrollY > 10);
  window.addEventListener('scroll', navState, { passive: true });
  navState();

  if (reduce) { feats.forEach(f => f.classList.add('in')); return; }

  /* =========================================================
     Scroll choreography (one rAF loop)
     ========================================================= */
  const hero = $('[data-hero]');
  const heroCopy = $('[data-hero-copy]');
  const tech = $('[data-tech]');
  const prodSec = $('#products');
  const pcards = $$('[data-prod]');
  const reveal = $('[data-lines]');
  const process = $('[data-process]');
  const trackFill = $('[data-track-fill]');
  const steps = $$('.step');
  const voices = $('[data-voices]');
  const qcols = $$('.qcol');
  const cta = $('[data-grow-card]');

  // hero start geometry
  let t0 = 0, l0 = 0;
  const measureHero = () => {
    const copyBottom = heroCopy.offsetTop + heroCopy.offsetHeight;
    t0 = clamp(copyBottom + 40, vh * .42, vh * .8);
    const cs = getComputedStyle(heroCopy);
    l0 = heroCopy.getBoundingClientRect().left + parseFloat(cs.paddingLeft);
  };

  // paragraph → masked lines
  let lines = [];
  const original = reveal ? reveal.innerHTML : '';
  const buildLines = () => {
    if (!reveal) return;
    reveal.innerHTML = original;
    const tokens = [];
    [...reveal.childNodes].forEach(n => {
      if (n.nodeType === 3) n.textContent.split(/\s+/).filter(Boolean).forEach(w => { const s = document.createElement('span'); s.textContent = w; s.style.whiteSpace = 'nowrap'; tokens.push(s); });
      else tokens.push(n.cloneNode(true));
    });
    reveal.innerHTML = '';
    tokens.forEach((t, i) => { reveal.appendChild(t); if (i < tokens.length - 1) reveal.appendChild(document.createTextNode(' ')); });
    const tol = parseFloat(getComputedStyle(reveal).fontSize) * .5;
    const groups = []; let top = null;
    tokens.forEach(t => {
      const r = t.getBoundingClientRect(), tp = r.top + r.height / 2;
      if (top === null || Math.abs(tp - top) > tol) { groups.push([]); top = tp; }
      groups[groups.length - 1].push(t);
    });
    reveal.innerHTML = '';
    lines = groups.map(g => {
      const ln = document.createElement('span'); ln.className = 'ln';
      const inner = document.createElement('span');
      g.forEach((t, i) => { inner.appendChild(t); if (i < g.length - 1) inner.appendChild(document.createTextNode(' ')); });
      ln.appendChild(inner); reveal.appendChild(ln);
      return ln;
    });
  };

  const frame = () => {
    const sy = window.scrollY;

    /* hero: deck opens to full-bleed, image keeps zooming as the curtain arrives */
    const hs = sy - hero.offsetTop;
    const hp = easeInOut(clamp(hs / (vh * .95)));
    hero.style.setProperty('--p', hp.toFixed(4));
    hero.style.setProperty('--t', (t0 * (1 - hp)).toFixed(1) + 'px');
    hero.style.setProperty('--l', (l0 * (1 - hp)).toFixed(1) + 'px');
    hero.style.setProperty('--z', (1.18 - .16 * clamp(hs / (vh * 1.9))).toFixed(4));

    /* tech: icons fly in around the big word */
    {
      const r = tech.getBoundingClientRect();
      const tp = clamp(-r.top / (tech.offsetHeight - vh) * 1.25 + .05);
      tech.style.setProperty('--tp', easeOut(tp).toFixed(4));
    }

    /* products: cards rise one after another */
    {
      const r = prodSec.getBoundingClientRect();
      const base = (vh - r.top) / (vh * .9);
      pcards.forEach((c, i) => {
        const k = clamp(base * 1.5 - .35 - i * .14);
        c.style.setProperty('--rise', (1 - easeOut(k)).toFixed(4));
      });
    }

    /* about: masked lines slide up in turn */
    lines.forEach(ln => {
      const top = ln.getBoundingClientRect().top;
      const k = clamp((vh * .9 - top) / (vh * .22));
      ln.style.setProperty('--lp', (1 - easeOut(k)).toFixed(4));
    });

    /* process: track fills, dots light */
    {
      const r = process.getBoundingClientRect();
      const f = clamp((vh * .75 - r.top) / (r.height * .55));
      trackFill.style.setProperty('--tf', f.toFixed(4));
      steps.forEach((s, i) => s.classList.toggle('on', f >= i / (steps.length - 1) - .02));
    }

    /* testimonials: columns drift at different speeds */
    if (vw > 1080) {
      const r = voices.getBoundingClientRect();
      const p = clamp((vh - r.top) / (vh + r.height)) - .5;
      qcols.forEach(c => c.style.setProperty('--qy', (p * 2 * +c.dataset.speed).toFixed(1) + 'px'));
    }

    /* contact: card grows into place */
    {
      const r = cta.getBoundingClientRect();
      const g = clamp((vh - r.top) / (vh * .75));
      cta.style.setProperty('--g', (1 - easeOut(g)).toFixed(4));
    }
  };

  let queued = false;
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; frame(); }); } };
  const layout = () => { vh = window.innerHeight; vw = window.innerWidth; measureHero(); buildLines(); frame(); };

  window.addEventListener('scroll', request, { passive: true });
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(layout, 120); });
  layout();
  if (document.fonts) document.fonts.ready.then(layout);
})();
