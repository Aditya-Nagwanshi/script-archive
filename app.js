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
    return out
      .replace(/\bAi\b/g, 'AI')
      .replace(/\bYoutube\b/g, 'YouTube')
      .replace(/\bUs\b/g, 'US')
      .replace(/\bFd\b/g, 'FD')
      .replace(/\bCapcut\b/g, 'CapCut')
      .replace(/\bOpencode\b/g, 'OpenCode')
      .replace(/\bFfmpeg\b/g, 'FFmpeg')
      .replace(/\bApis\b/g, 'APIs');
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

  /* Build the shelf and the featured hero book */
  $('#books').innerHTML = SCRIPTS.map(bookMarkup).join('');
  $('#featureBook').innerHTML = bookMarkup(SCRIPTS[0]);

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
      if (href === '#home') {
        scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
        return;
      }
      const target = document.querySelector(href);
      if (target) target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    });
  });

  const tickClock = () => {
    const now = new Date();
    $('#clock').textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  };
  tickClock();
  setInterval(tickClock, 30000);

  /* header background only — no continuous scroll effects */
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      head.classList.toggle('scrolled', scrollY > 24);
      ticking = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* one-time reveal */
  const revealTargets = $$('.section-head, .studio-copy, .studio-contact, .site-foot');
  if ('IntersectionObserver' in window && !reduced) {
    revealTargets.forEach(el => el.classList.add('reveal'));
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
    revealTargets.forEach(el => io.observe(el));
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
    $('#readerQuote').textContent = script.quote;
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
    requestAnimationFrame(updateProgress);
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
      flapTimer = setTimeout(() => reader.classList.add('flap-hidden'), 1300);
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

  const step = delta => {
    if (current < 0 || switching) return;
    switching = true;
    const next = (current + delta + SCRIPTS.length) % SCRIPTS.length;
    current = next;
    populate(SCRIPTS[next]);
    setHash(SCRIPTS[next].id);
    switching = false;
  };

  /* clicks: books, contents */
  document.addEventListener('click', e => {
    const book = e.target.closest('.book');
    if (book) { openReader(book.dataset.id); return; }
    const toc = e.target.closest('#readerToc a[data-target]');
    if (toc) {
      e.preventDefault();
      const target = document.getElementById(toc.dataset.target);
      if (!target) return;
      const top = target.getBoundingClientRect().top - page.getBoundingClientRect().top + page.scrollTop - 20;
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

  /* deep links */
  const hash = location.hash.match(/^#read-(.+)$/);
  if (hash) {
    const index = SCRIPTS.findIndex(s => s.id === hash[1]);
    if (index >= 0) setTimeout(() => openReader(index, { instant: true }), 200);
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
})();
