(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const pad = n => String(n).padStart(2, '0');
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const esc = str => String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const mark = str => str.replace(/\[([^\]]+)\]/g, '<mark>[$1]</mark>');

  const titleCase = str => {
    let out = str.toLowerCase().replace(/(^|[\s\-–:/(])([a-z])/g, (_, p, c) => p + c.toUpperCase());
    out = out
      .replace(/\bAi\b/g, 'AI')
      .replace(/\bYoutube\b/g, 'YouTube')
      .replace(/\bUs\b/g, 'US')
      .replace(/\bFd\b/g, 'FD')
      .replace(/\bCapcut\b/g, 'CapCut')
      .replace(/\bOpencode\b/g, 'OpenCode')
      .replace(/\bFfmpeg\b/g, 'FFmpeg')
      .replace(/\bApis\b/g, 'APIs');
    return out;
  };

  const splitHeading = text => {
    const m = text.match(/^(PART\s+\d+|STEP\s+\d+)\s*[–:-]\s*(.+)$/i);
    if (m) return { kicker: m[1].toUpperCase(), title: titleCase(m[2]) };
    return { kicker: '', title: titleCase(text) };
  };

  const coverMarkup = script => `
    <div class="cover-art"></div>
    <div class="cover-content">
      <span class="cover-kicker">${esc(script.kicker)}</span>
      <div class="cover-title">${script.cover.map(line => `<span>${esc(line)}</span>`).join('')}</div>
      <div class="cover-foot"><span>${esc(script.category)}</span><span>Vol. ${script.no}</span></div>
    </div>
    <span class="cover-no">${script.no}</span>`;

  const bookMarkup = script => `
    <article class="book" data-id="${script.id}" data-accent="${script.accent}" tabindex="0" role="button"
      aria-label="Open ${esc(script.title)}" style="--c1:${script.colors[0]};--c2:${script.colors[1]}">
      <div class="book-3d">
        <div class="book-back"></div>
        <div class="book-spine"><span>${esc(script.spine)}</span></div>
        <div class="book-pages"></div>
        <div class="book-front">${coverMarkup(script)}</div>
      </div>
      <div class="book-shadow"></div>
    </article>`;

  /* ---------------------------------------------------------
     Build the shelf, floating hero stack and index
     --------------------------------------------------------- */
  $('#heroStack').innerHTML = SCRIPTS.map(script => `<div class="float-book">${bookMarkup(script)}</div>`).join('');
  $('#books').innerHTML = SCRIPTS.map(bookMarkup).join('');

  $('#index').innerHTML = SCRIPTS.map((script, i) => `
    <button class="index-row" data-open="${i}" aria-label="Read ${esc(script.title)}">
      <span class="index-no">${script.no}</span>
      <span class="index-title">${esc(script.title)}</span>
      <span class="index-cat">${esc(script.category)} · ${esc(script.format)}</span>
      <span class="index-read">${esc(script.read)}</span>
      <span class="index-arrow" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
      </span>
    </button>`).join('');

  /* ---------------------------------------------------------
     Header, menu, clock
     --------------------------------------------------------- */
  const head = $('#siteHead');
  const menuBtn = $('#menuBtn');
  const mobileNav = $('#mobileNav');

  const setMenu = open => {
    mobileNav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    mobileNav.setAttribute('aria-hidden', String(!open));
  };
  menuBtn.addEventListener('click', () => setMenu(!mobileNav.classList.contains('open')));

  $$('[data-scroll]').forEach(link => {
    link.addEventListener('click', e => {
      const href = link.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      e.preventDefault();
      setMenu(false);
      const target = document.querySelector(href);
      if (target) target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      else if (href === '#home') scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  });

  const clock = () => {
    const now = new Date();
    $('#clock').textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  };
  clock();
  setInterval(clock, 20000);

  /* ---------------------------------------------------------
     Scroll: progress, header, hero parallax, shelf tilt
     --------------------------------------------------------- */
  const shelf = $('#shelf');
  const shelfScene = $('#shelfScene');
  const heroWord = $('#heroWord');
  const heroArt = $('#heroArt');
  const scrollBar = $('#scrollBar');
  let ticking = false;

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = scrollY;
      const max = document.documentElement.scrollHeight - innerHeight;
      scrollBar.style.width = `${max > 0 ? clamp((y / max) * 100, 0, 100) : 0}%`;
      head.classList.toggle('scrolled', y > 24);

      if (!reduced) {
        heroWord.style.transform = `translateX(-50%) translateY(${y * 0.14}px)`;
        if (y < innerHeight * 1.2) heroArt.style.transform = `translateY(${y * 0.055}px)`;
        const rect = shelfScene.getBoundingClientRect();
        const p = clamp((innerHeight - rect.top) / (innerHeight + rect.height), 0, 1);
        if (innerWidth > 820) {
          const tilt = 8 - p * 12;
          const yaw = -3 + p * 6;
          const lift = 22 - p * 26;
          shelf.style.transform = `rotateX(${tilt.toFixed(2)}deg) rotateY(${yaw.toFixed(2)}deg) translateY(${lift.toFixed(1)}px)`;
        } else {
          shelf.style.transform = '';
        }
      }
      ticking = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);

  /* hero pointer tilt */
  const heroStack = $('#heroStack');
  if (!reduced && matchMedia('(pointer:fine)').matches) {
    heroArt.addEventListener('pointermove', e => {
      const r = heroArt.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      heroStack.style.transform = `rotateX(${(-y * 9).toFixed(2)}deg) rotateY(${(x * 12).toFixed(2)}deg)`;
    });
    heroArt.addEventListener('pointerleave', () => { heroStack.style.transform = ''; });
  }

  /* reveal */
  const revealTargets = $$('.section-head, .about-copy, .info-card, .process, .contact-head, .contact-body, .site-foot');
  revealTargets.forEach((el, i) => {
    el.classList.add('reveal');
    el.style.transitionDelay = `${Math.min(i % 4, 3) * 70}ms`;
  });
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealTargets.forEach(el => io.observe(el));
  } else {
    revealTargets.forEach(el => el.classList.add('in'));
  }

  /* index hover highlights the matching book */
  $$('.index-row').forEach(row => {
    const id = SCRIPTS[Number(row.dataset.open)].id;
    const book = $(`.books .book[data-id="${id}"]`);
    row.addEventListener('mouseenter', () => book && book.classList.add('is-active'));
    row.addEventListener('mouseleave', () => book && book.classList.remove('is-active'));
    row.addEventListener('focus', () => book && book.classList.add('is-active'));
    row.addEventListener('blur', () => book && book.classList.remove('is-active'));
  });

  /* custom cursor */
  if (matchMedia('(pointer:fine)').matches) {
    const dot = $('#cursor');
    const ring = $('#cursorRing');
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my, shown = false;

    addEventListener('pointermove', e => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate(${mx}px,${my}px)`;
      if (!shown) {
        shown = true;
        dot.classList.add('is-on');
        ring.classList.add('is-on');
      }
    }, { passive: true });

    const loop = () => {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      ring.style.transform = `translate(${rx}px,${ry}px)`;
      requestAnimationFrame(loop);
    };
    loop();

    document.addEventListener('pointerover', e => {
      const hot = e.target.closest('a, button, .book, [role="button"]');
      ring.classList.toggle('is-hover', Boolean(hot));
    });
    addEventListener('pointerdown', () => ring.classList.add('is-down'));
    addEventListener('pointerup', () => ring.classList.remove('is-down'));
    addEventListener('pointerleave', () => {
      dot.classList.remove('is-on');
      ring.classList.remove('is-on');
      shown = false;
    });
  }

  /* ---------------------------------------------------------
     Reader
     --------------------------------------------------------- */
  const reader = $('#reader');
  const page = $('#readerPage');
  const scriptBody = $('#scriptBody');
  const readerToc = $('#readerToc');
  const flapFront = $('.flap-front', reader);
  const miniCover = $('#readerMiniCover');
  const progressBar = $('#readerProgress');
  const percent = $('#readerPercent');
  let current = -1;
  let lastFocus = null;
  let switching = false;
  let flapTimer = null;

  const renderBody = script => {
    let h = 0;
    return script.body.map(block => {
      if (block.t === 'h') {
        h += 1;
        const parts = splitHeading(block.x);
        return `<h3 class="script-h" id="sec-${script.id}-${h}">
          ${parts.kicker ? `<span class="h-kicker">${esc(parts.kicker)}</span>` : ''}
          <span class="h-title">${esc(parts.title)}</span>
        </h3>`;
      }
      const text = esc(block.x);
      const beat = /^₹[\d,]+/.test(block.x) && block.x.length < 70;
      const winner = /^\[WINNER/i.test(block.x);
      const cls = `script-p${beat ? ' script-beat' : ''}${winner ? ' script-winner' : ''}`;
      return `<p class="${cls}">${mark(text)}</p>`;
    }).join('');
  };

  const updateProgress = () => {
    const max = page.scrollHeight - page.clientHeight;
    const p = max > 0 ? clamp(Math.round((page.scrollTop / max) * 100), 0, 100) : 0;
    progressBar.style.width = `${p}%`;
    percent.textContent = `${p}% read`;
  };

  const populate = script => {
    reader.dataset.accent = script.accent;
    $('#readerNo').textContent = script.no;
    $('#readerCat').textContent = `${script.category} · ${script.format}`;
    $('#readerTitle').textContent = script.title;
    $('#readerSub').textContent = script.subtitle;
    $('#readerSyn').textContent = script.synopsis;
    $('#readerTags').innerHTML = script.tags.map(tag => `<span>${esc(tag)}</span>`).join('');
    $('#readerFormat').textContent = script.format;
    $('#readerRead').textContent = script.read;
    $('#readerYear').textContent = script.year;
    $('#readerMobileCat').textContent = `${script.category} · ${script.format}`;
    $('#readerMobileTitle').textContent = script.title;
    $('#readerMobileSub').textContent = script.subtitle;
    miniCover.innerHTML = coverMarkup(script);
    flapFront.innerHTML = coverMarkup(script);

    const headings = script.body.filter(block => block.t === 'h');
    readerToc.innerHTML = headings.map((block, i) => {
      const parts = splitHeading(block.x);
      return `<a href="#sec-${script.id}-${i + 1}" data-target="sec-${script.id}-${i + 1}">
        <span>${pad(i + 1)}</span>${esc(parts.kicker ? `${parts.kicker} — ${parts.title}` : parts.title)}
      </a>`;
    }).join('');

    scriptBody.innerHTML = renderBody(script);
    page.scrollTop = 0;
    updateProgress();
  };

  const setHash = id => {
    try { history.replaceState(null, '', `#read-${id}`); } catch (_) {}
  };
  const clearHash = () => {
    try { history.replaceState(null, '', `${location.pathname}${location.search}`); } catch (_) {}
  };

  const openReader = (id, options = {}) => {
    const index = typeof id === 'number' ? id : SCRIPTS.findIndex(s => s.id === id);
    if (index < 0) return;
    if (current === index && reader.classList.contains('open')) return;

    lastFocus = document.activeElement;
    current = index;
    const script = SCRIPTS[index];
    populate(script);
    setHash(script.id);

    document.body.classList.add('reader-open');
    reader.classList.add('open');
    reader.setAttribute('aria-hidden', 'false');
    reader.classList.remove('flap-hidden');
    clearTimeout(flapTimer);

    if (options.instant) {
      reader.classList.add('opening', 'flap-hidden');
    } else {
      reader.classList.remove('opening');
      void reader.offsetWidth;
      requestAnimationFrame(() => reader.classList.add('opening'));
      flapTimer = setTimeout(() => reader.classList.add('flap-hidden'), 1250);
    }

    setTimeout(() => $('#readerClose').focus({ preventScroll: true }), 80);
  };

  const closeReader = () => {
    if (!reader.classList.contains('open')) return;
    reader.classList.add('flap-hidden');
    reader.classList.remove('open', 'opening');
    reader.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('reader-open');
    clearHash();
    clearTimeout(flapTimer);
    const restore = lastFocus;
    current = -1;
    setTimeout(() => {
      if (reader.classList.contains('open')) return;
      reader.classList.remove('flap-hidden');
      if (restore && typeof restore.focus === 'function') restore.focus({ preventScroll: true });
    }, 460);
  };

  const switchTo = index => {
    if (switching || index < 0) return;
    switching = true;
    const next = (index + SCRIPTS.length) % SCRIPTS.length;
    reader.classList.add('switching');
    setTimeout(() => {
      current = next;
      populate(SCRIPTS[next]);
      setHash(SCRIPTS[next].id);
      reader.classList.remove('switching');
      switching = false;
    }, reduced ? 0 : 180);
  };

  const step = delta => {
    if (current < 0) return;
    switchTo((current + delta + SCRIPTS.length) % SCRIPTS.length);
  };

  /* clicks and keyboard on books / index */
  document.addEventListener('click', e => {
    const book = e.target.closest('.book');
    if (book) { openReader(book.dataset.id); return; }
    const row = e.target.closest('[data-open]');
    if (row) { openReader(Number(row.dataset.open)); return; }
    const toc = e.target.closest('#readerToc a[data-target]');
    if (toc) {
      e.preventDefault();
      const target = document.getElementById(toc.dataset.target);
      if (!target) return;
      const top = target.getBoundingClientRect().top - page.getBoundingClientRect().top + page.scrollTop - 22;
      page.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
    }
  });

  document.addEventListener('keydown', e => {
    const book = document.activeElement && document.activeElement.closest('.book');
    if (book && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      openReader(book.dataset.id);
      return;
    }
    if (reader.classList.contains('open')) {
      if (e.key === 'Escape') { e.preventDefault(); closeReader(); }
      if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      if (e.key === 'Tab') {
        const focusables = $$('button, a[href], [tabindex]:not([tabindex="-1"])', reader)
          .filter(el => el.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    } else if (e.key === 'Escape' && mobileNav.classList.contains('open')) {
      setMenu(false);
    }
  });

  $('#readerClose').addEventListener('click', closeReader);
  $('#readerPrev').addEventListener('click', () => step(-1));
  $('#readerNext').addEventListener('click', () => step(1));
  $('#nextScriptBtn').addEventListener('click', () => step(1));
  page.addEventListener('scroll', updateProgress, { passive: true });

  /* open from a shared hash */
  const hash = location.hash.match(/^#read-(.+)$/);
  if (hash) {
    const index = SCRIPTS.findIndex(s => s.id === hash[1]);
    if (index >= 0) setTimeout(() => openReader(index, { instant: true }), 240);
  }

  addEventListener('hashchange', () => {
    const match = location.hash.match(/^#read-(.+)$/);
    if (match) {
      const index = SCRIPTS.findIndex(s => s.id === match[1]);
      if (index >= 0 && index !== current) openReader(index, { instant: true });
    } else if (reader.classList.contains('open')) {
      closeReader();
    }
  });

  /* initial scroll state */
  onScroll();
})();
