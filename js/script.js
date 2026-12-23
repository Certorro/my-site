/* ===== DATA LAYER =====
 * Always fetches fresh JSON from server. Admin uses its own loadFromStorage.
 */
const DATA_KEYS = {
  lawyers:  'certorro_lawyers',
  articles: 'certorro_articles',
  settings: 'certorro_settings',
};

/* Root-relative path: '' for root pages, '../' for articles/, team/ */
const ROOT = (() => {
  const parts = location.pathname.replace(/\/$/, '').split('/').filter(Boolean);
  const depth = parts.length > 0 ? parts.length - 1 : 0;
  return '../'.repeat(depth);
})();

function escHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/* Версия данных проставляется scripts/build.py при публикации.
   Раньше здесь стоял Date.now(), из-за чего CDN-кеш не срабатывал ни разу. */
const DATA_VERSION = '324bfc4bcc';

async function loadData(key, jsonPath) {
  try {
    const res = await fetch(jsonPath + '?v=' + DATA_VERSION);
    if (!res.ok) throw new Error(res.status);
    return await res.json();
  } catch(e) {
    console.warn('Could not load', jsonPath, e);
    return key === DATA_KEYS.settings ? {} : [];
  }
}

/* ===== FORMAT DATE ===== */
function formatDate(d) {
  try { return new Date(d).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'}); }
  catch { return d; }
}

/* ===== READING TIME ===== */
function readingTime(text) {
  const words = (text || '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/* ===== ACTIVE NAV ===== */
function setActiveNav() {
  const page = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(a => {
    const href = a.getAttribute('href') || '';
    const hPage = href.split('/').pop().split('#')[0] || 'index.html';
    a.classList.toggle('nav-active', hPage === page);
  });
}

/* ===== SETTINGS ===== */
async function applySettings() {
  const s = await loadData(DATA_KEYS.settings, ROOT + 'data/settings.json');
  if (!s) return;

  if (s.siteName) {
    /* document.title намеренно не трогаем: у каждой страницы свой title,
       собранный под запрос. Перезапись затирала его generic-заголовком. */
    const el = document.getElementById('heroSiteName');
    if (el) {
      const shortName = s.siteName.replace(/Адвокатская коллегия\s*/i,'').replace(/Коллегия\s*/i,'').trim();
      el.textContent = shortName || s.siteName;
    }
  }
  if (s.heroSubtitle) setEl('heroSubtitle', s.heroSubtitle);
  if (s.about)        { setEl('aboutText', s.about); setEl('aboutFullText', s.about); }
  if (s.phone) {
    ['contactPhone','contactPhone2'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.textContent = s.phone; el.href = 'tel:' + s.phone.replace(/\D/g,''); }
    });
  }
  if (s.email) {
    ['contactEmail','contactEmail2'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.textContent = s.email; el.href = 'mailto:' + s.email; }
    });
  }
  if (s.address)       { setEl('contactAddress', s.address); setEl('contactAddress2', s.address); }
  if (s.fullName)      setEl('legalFullName', s.fullName);
  if (s.inn)           setEl('legalINN', s.inn);
  if (s.ogrn)          setEl('legalOGRN', s.ogrn);
  if (s.reestryNumber) setEl('legalReestry', s.reestryNumber);
  if (s.address)       setEl('factAddress', s.address);
  if (s.advokatPalata) setEl('advokatPalata', s.advokatPalata);
}
function setEl(id, text) { const el = document.getElementById(id); if (el) el.textContent = text; }

/* ===== LAWYER CARD HTML (dark team section on home.html) ===== */
function lawyerCardHTML(l) {
  const photo = l.photo
    ? `<img src="${escHtml(l.photo)}" alt="${escHtml(l.name)}" loading="lazy">`
    : `<div class="lawyer-photo-placeholder"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></div>`;
  return `
    <div class="lawyer-card fade-up">
      <div class="lawyer-photo${l.photoCutout ? ' lawyer-photo--cutout' : ''}">${photo}</div>
      <div class="lawyer-info">
        <h3>${l.slug ? `<a href="team/${escHtml(l.slug)}.html" style="color:inherit;text-decoration:none">${escHtml(l.name)}</a>` : escHtml(l.name)}</h3>
        <div class="lawyer-spec">${escHtml(l.specialization || l.position)}</div>
        <div class="lawyer-exp">${escHtml(l.experience)}</div>
        ${l.bio ? `<p style="color:rgba(255,255,255,0.48);font-size:0.82rem;margin-top:10px;line-height:1.6">${escHtml(l.bio)}</p>` : ''}
        ${l.regNumber ? `<div class="lawyer-reg">Рег. № ${escHtml(l.regNumber)}</div>` : ''}
        ${l.palata    ? `<div class="lawyer-palata">${escHtml(l.palata)}</div>` : ''}
      </div>
    </div>`;
}

/* ===== LAWYER FULL CARD HTML (team.html) ===== */
function lawyerFullCardHTML(l) {
  const photo = l.photo
    ? `<img src="${escHtml(l.photo)}" alt="${escHtml(l.name)}" loading="lazy">`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
  return `
    <div class="lawyer-full-card fade-up">
      <div class="lawyer-full-photo${l.photoCutout ? ' lawyer-full-photo--cutout' : ''}">${photo}</div>
      <div class="lawyer-full-info">
        <h3>${l.slug ? `<a href="team/${escHtml(l.slug)}.html" style="color:inherit;text-decoration:none">${escHtml(l.name)}</a>` : escHtml(l.name)}</h3>
        <div class="lawyer-full-spec">${escHtml(l.specialization || l.position)}</div>
        ${l.bio ? `<p class="lawyer-full-bio">${escHtml(l.bio)}</p>` : ''}
        <div class="lawyer-full-meta">
          ${l.experience ? `<span><strong>Опыт:</strong> ${escHtml(l.experience)}</span>` : ''}
          ${l.regNumber  ? `<span><strong>Рег. №</strong> ${escHtml(l.regNumber)}</span>` : ''}
          ${l.palata     ? `<span><strong>Палата:</strong> ${escHtml(l.palata)}</span>` : ''}
        </div>
      </div>
    </div>`;
}

/* ===== TEAM (home page — max 3) ===== */
async function renderTeam() {
  const grid = document.getElementById('teamGrid');
  if (!grid || grid.dataset.prerendered === 'true') return;
  const lawyers = await loadData(DATA_KEYS.lawyers, ROOT + 'data/lawyers.json');
  if (!lawyers.length) {
    grid.innerHTML = '<p style="color:rgba(255,255,255,0.4);text-align:center;grid-column:1/-1;padding:32px">Информация о команде скоро появится</p>';
    return;
  }
  grid.innerHTML = lawyers.map(lawyerCardHTML).join('');
}

/* ===== TEAM FULL (team.html) ===== */
async function renderFullTeam() {
  const grid = document.getElementById('teamFullGrid');
  if (!grid || grid.dataset.prerendered === 'true') return;
  const lawyers = await loadData(DATA_KEYS.lawyers, ROOT + 'data/lawyers.json');
  if (!lawyers.length) {
    grid.innerHTML = '<p style="color:var(--text-light);text-align:center;grid-column:1/-1;padding:48px">Информация о команде скоро появится</p>';
    return;
  }
  const advocates = lawyers.filter(l => l.position !== 'Партнёр');
  const partners  = lawyers.filter(l => l.position === 'Партнёр');
  let html = advocates.map(lawyerFullCardHTML).join('');
  if (partners.length) {
    html +=
      '<div class="team-section-divider">' +
        '<span class="section-label">Партнёры</span>' +
        '<h3>Партнёры коллегии</h3>' +
      '</div>' +
      partners.map(lawyerFullCardHTML).join('');
  }
  grid.innerHTML = html;
}

/* ===== ARTICLE CARD HTML (home page — links to articles.html) ===== */
/* ── Связка «статья ↔ адвокат» ──────────────────────────────────────
   Разметку тега задаёт scripts/build.py — здесь она повторена, потому
   что при фильтрации на странице «Статьи» карточки перерисовываются в
   браузере. Два определения одного шаблона обязаны меняться вместе:
   разойдутся — теги пропадут после первого клика по фильтру. */

let LAWYERS_BY_SLUG = {};

function indexLawyers(list) {
  LAWYERS_BY_SLUG = {};
  (list || []).forEach(l => { if (l && l.slug) LAWYERS_BY_SLUG[l.slug] = l; });
  return LAWYERS_BY_SLUG;
}

function shortName(full) {
  const p = String(full || '').trim().split(/\s+/);
  return p.length >= 3 ? `${p[0]} ${p[1][0]}. ${p[2][0]}.` : String(full || '');
}

const LAWYER_TAG_ICON =
  '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" ' +
  'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';

function lawyerTagsHTML(a, root) {
  const prefix = root || '';
  return (a.lawyers || []).map(link => {
    const l = LAWYERS_BY_SLUG[link.slug];
    if (!l) return '';
    const label = link.role ? link.role + ' — перейти к адвокату' : 'Перейти к адвокату';
    return `<a class="article-lawyer-tag" href="${prefix}team/${escHtml(l.slug)}.html"` +
           ` title="${escHtml(label)}">${LAWYER_TAG_ICON}` +
           `<span>${escHtml(shortName(l.name))}</span></a>`;
  }).join('');
}


function homeArticleCardHTML(a) {
  const mins = readingTime(a.content || a.summary || '');
  const href = a.slug ? 'articles/' + escHtml(a.slug) + '.html' : 'articles.html';
  return `
  <div class="article-card">
    <div class="article-category">${escHtml(a.category || '')}</div>
    <h3>${escHtml(a.title)}</h3>
    <div class="article-date">${escHtml(formatDate(a.date))}<span class="article-reading-time">${mins} мин</span></div>
    <div class="article-excerpt">${escHtml(a.summary)}</div>
    <a href="${href}" class="read-more">Читать далее →</a>
  </div>`;
}

/* ===== ARTICLES (home page — first 3) ===== */
async function renderArticles() {
  const grid = document.getElementById('articlesGrid');
  if (!grid) return;

  if (grid.dataset.prerendered !== 'true') {
    const articles = await loadData(DATA_KEYS.articles, ROOT + 'data/articles.json');
    const recent = articles.slice(0, 3);
    if (!recent.length) {
      grid.innerHTML = '<p style="text-align:center;color:var(--text-light);grid-column:1/-1">Статьи скоро появятся</p>';
      return;
    }
    grid.innerHTML = recent.map(homeArticleCardHTML).join('');
  }

  revealCards(grid);
}

/* Появление карточек — усиление, а не условие показа.
   Карточки видимы в разметке (.article-card в CSS больше не opacity:0),
   скрытое состояние навешивается отсюда и только если анимация уместна. */
function revealCards(grid) {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const cards = grid.querySelectorAll('.article-card');
  if (!cards.length) return;

  const shifts = [-6, 0, 4];
  cards.forEach((card, i) => {
    card.classList.add('pre-reveal');
    card.style.transform = `translateY(${shifts[i % shifts.length]}px)`;
  });

  const show = card => {
    card.classList.remove('pre-reveal');
    card.style.transform = '';
  };

  requestAnimationFrame(() => requestAnimationFrame(() => {
    const obs = new IntersectionObserver(entries => {
      entries.forEach((entry, i) => {
        if (!entry.isIntersecting) return;
        setTimeout(() => show(entry.target), i * 80);
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    cards.forEach(card => obs.observe(card));
  }));

  /* Страховка: если наблюдатель почему-то не сработал, карточки не должны
     остаться невидимыми — это контент, а не декорация. */
  setTimeout(() => cards.forEach(show), 2500);
}

/* ===== HEADER ===== */
function initHeader() {
  const header = document.getElementById('header');
  const burger = document.getElementById('burger');
  const nav    = document.getElementById('navLinks');
  if (!header) return;

  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const closeNav = () => {
    burger.classList.remove('open');
    nav.classList.remove('open');
    document.body.classList.remove('nav-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
  };

  burger?.addEventListener('click', () => {
    const open = burger.classList.toggle('open');
    nav.classList.toggle('open', open);
    document.body.classList.toggle('nav-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  });

  nav?.querySelectorAll('a').forEach(a => a.addEventListener('click', closeNav));

  document.addEventListener('click', e => {
    if (nav?.classList.contains('open') && !nav.contains(e.target) && !burger?.contains(e.target)) {
      closeNav();
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeNav();
  });
}

/* ===== ФОРМА ЗАЯВКИ (Яндекс Формы) =====
 * Заявки принимает форма Яндекса: ответы хранятся в кабинете Яндекс Форм,
 * копия уходит на post@al-e.net. Форма встроена как iframe, поэтому данные
 * посетителя не проходят через код сайта.
 *
 * Форма сообщает странице две вещи: свою высоту и факт отправки.
 * Цель в Метрике засчитывается только по подтверждённой отправке.
 */
function initYandexForm() {
  const frame = document.querySelector('iframe[name^="ya-form-"]');
  if (!frame) return;
  window.addEventListener('message', e => {
    if (e.origin !== 'https://forms.yandex.ru' || e.source !== frame.contentWindow) return;
    let data = e.data;
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch (_) { return; }
    }
    if (!data || data.name !== frame.name) return;
    const height = Number(data['iframe-height']);
    if (height > 0 && height < 5000) frame.style.height = height + 'px';
    if (data.message === 'sent' && typeof ym !== 'undefined') {
      ym(109534459, 'reachGoal', 'contact_form_submit');
    }
  });
}

/* ===== MOUSE PARALLAX — all .grid-bg elements ===== */
function initParallax() {
  if (window.matchMedia('(max-width: 768px)').matches) return;
  const grids = document.querySelectorAll('.grid-bg');
  const heroBg = document.getElementById('heroBg');
  if (!grids.length && !heroBg) return;
  let ticking = false;

  document.addEventListener('mousemove', e => {
    if (ticking) return;
    requestAnimationFrame(() => {
      const xPct = (e.clientX / window.innerWidth)  - 0.5;
      const yPct = (e.clientY / window.innerHeight) - 0.5;
      grids.forEach(bg => {
        const x = xPct * 10;
        const y = yPct * 10;
        bg.style.transform = `translate(calc(-5% + ${x}px), calc(-5% + ${y}px))`;
      });
      if (heroBg) {
        heroBg.style.transform = `translate(calc(-5% + ${xPct * 14}px), calc(-5% + ${yPct * 10}px))`;
      }
      ticking = false;
    });
    ticking = true;
  });
}

/* ===== RIPPLE EFFECT ===== */
function initRipple() {
  document.addEventListener('click', e => {
    const btn = e.target.closest('.btn, .cat-btn, .page-btn');
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.style.left = (e.clientX - rect.left) + 'px';
    ripple.style.top  = (e.clientY - rect.top)  + 'px';
    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 700);
  });
}


/* ===== INIT ===== */
document.addEventListener('DOMContentLoaded', async () => {
  const page = window.location.pathname.split('/').pop() || 'index.html';

  // Track article reads (stored per-article in localStorage)
  if (window.location.pathname.includes('/articles/') && page.endsWith('.html') && page !== 'articles.html') {
    const slug = page.replace('.html', '');
    const key = 'ae_reads_' + slug;
    localStorage.setItem(key, (parseInt(localStorage.getItem(key) || '0') + 1));
  }

  initYandexForm();
  initHeader();
  setActiveNav();
  initParallax();
  initRipple();

  await applySettings();

  if (!page || page === 'home.html' || page === 'index.html') {
    await renderTeam();
    await renderArticles();
  }

  if (page === 'team.html') {
    await renderFullTeam();
  }

});
