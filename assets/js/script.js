/* ==========================================================================
   Logeshwari R — Software Test Engineer Portfolio
   Interactive Modules & Accessibility Engine
   ========================================================================== */

if (!('IntersectionObserver' in window)) {
  window.IntersectionObserver = class {
    constructor(cb) { this.cb = cb; }
    observe(el) { this.cb([{ isIntersecting: true, target: el }]); }
    unobserve() {}
    disconnect() {}
  };
}

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const root = document.documentElement;
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

const osReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const motionOff = () => osReducedMotion || root.dataset.motion === 'reduced';

const yearEl = $('#year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ---------- Theme Toggle ---------- */
const themeBtn = $('#themeToggle');
function setTheme(t) {
  root.dataset.theme = t;
  store.set('lr_theme', t);
  if (themeBtn) {
    themeBtn.setAttribute('aria-pressed', t === 'dark');
    themeBtn.innerHTML = `<i class="bi bi-${t === 'dark' ? 'sun' : 'moon-stars'}" aria-hidden="true"></i>`;
  }
}
setTheme(store.get('lr_theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
if (themeBtn) {
  themeBtn.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));
}

/* ---------- Accessibility Preferences ---------- */
const fontRange = $('#fontRange');
const fontOut = $('#fontOut');
const opts = {
  contrast: $('#optContrast'),
  motion: $('#optMotion'),
  spacing: $('#optSpacing'),
  readable: $('#optReadable')
};

const narrow = matchMedia('(max-width: 700px), (max-height: 480px)');
function applyReflow(font) {
  const on = font >= 200 || narrow.matches;
  if (on) root.dataset.reflow = 'on'; else delete root.dataset.reflow;
  if (font >= 200) root.dataset.largeText = 'on'; else delete root.dataset.largeText;
  const n = document.getElementById('nav');
  if (n) n.classList.toggle('navbar-expand-xl', !on);
}

const defaults = { font: 100, contrast: false, motion: false, spacing: false, readable: false };
let prefs = { ...defaults, ...store.get('lr_prefs', {}) };

function applyPrefs(p) {
  root.style.setProperty('--fs', p.font + '%');
  if (fontRange) fontRange.value = p.font;
  if (fontOut) fontOut.textContent = p.font + '%';
  p.contrast ? (root.dataset.contrast = 'high') : delete root.dataset.contrast;
  p.motion ? (root.dataset.motion = 'reduced') : delete root.dataset.motion;
  p.spacing ? (root.dataset.spacing = 'wide') : delete root.dataset.spacing;
  p.readable ? (root.dataset.font = 'readable') : delete root.dataset.font;
  if (opts.contrast) opts.contrast.checked = p.contrast;
  if (opts.motion) opts.motion.checked = p.motion;
  if (opts.spacing) opts.spacing.checked = p.spacing;
  if (opts.readable) opts.readable.checked = p.readable;
  store.set('lr_prefs', p);
  applyReflow(p.font);
}

applyPrefs(prefs);
const onNarrow = () => applyReflow(prefs.font);
narrow.addEventListener ? narrow.addEventListener('change', onNarrow) : narrow.addListener(onNarrow);

const updatePrefs = () => applyPrefs(prefs = {
  font: +(fontRange?.value || 100),
  contrast: !!opts.contrast?.checked,
  motion: !!opts.motion?.checked,
  spacing: !!opts.spacing?.checked,
  readable: !!opts.readable?.checked
});

fontRange?.addEventListener('input', updatePrefs);
Object.values(opts).forEach(o => o?.addEventListener('change', updatePrefs));
$('#a11yReset')?.addEventListener('click', () => applyPrefs(prefs = { ...defaults }));

function stepFont(delta) {
  prefs = { ...prefs, font: Math.min(400, Math.max(100, prefs.font + delta)) };
  applyPrefs(prefs);
}
$('#fontDec')?.addEventListener('click', () => stepFont(-50));
$('#fontInc')?.addEventListener('click', () => stepFont(50));
$('#fontReset')?.addEventListener('click', () => {
  prefs = { ...prefs, font: 100 };
  applyPrefs(prefs);
  $('#fontReset').focus();
});

/* ---------- Scroll Progress, Navbar, Back-to-Top, Scrollspy ---------- */
const bar = $('#progress');
const nav = $('#nav');
const toTop = $('#toTop');

function onScroll() {
  const h = root.scrollHeight - innerHeight;
  if (bar) bar.style.width = (h > 0 ? (scrollY / h) * 100 : 0) + '%';
  nav?.classList.toggle('scrolled', scrollY > 30);
  if (toTop) toTop.hidden = scrollY < 520;
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

toTop?.addEventListener('click', () => {
  scrollTo({ top: 0, behavior: motionOff() ? 'auto' : 'smooth' });
});

const navLinks = $$('.nav-link');
const spy = new IntersectionObserver(entries => entries.forEach(e => {
  if (!e.isIntersecting) return;
  navLinks.forEach(l => {
    const on = l.getAttribute('href') === '#' + e.target.id;
    l.classList.toggle('active', on);
    on ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current');
  });
}), { rootMargin: '-42% 0px -50% 0px' });
$$('main section[id]').forEach(s => spy.observe(s));

navLinks.forEach(l => l.addEventListener('click', () => {
  const m = $('#menu');
  if (m && m.classList.contains('show')) bootstrap.Collapse.getOrCreateInstance(m).hide();
}));

/* ---------- Reveal & Decimal-Aware Counters ---------- */
const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('show');
  io.unobserve(e.target);
}), { threshold: 0.1 });
$$('.reveal').forEach(el => io.observe(el));

function countUp(el) {
  const target = parseFloat(el.dataset.target);
  const suf = el.dataset.suffix || '';
  const hasDecimal = String(el.dataset.target).includes('.');
  if (motionOff() || isNaN(target)) {
    el.textContent = el.dataset.target + suf;
    return;
  }
  const duration = 900;
  const start = performance.now();
  function tick(now) {
    const p = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    const val = target * eased;
    el.textContent = (hasDecimal ? val.toFixed(1) : Math.round(val)) + suf;
    if (p < 1) requestAnimationFrame(tick);
    else el.textContent = el.dataset.target + suf;
  }
  requestAnimationFrame(tick);
}

const cio = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) {
    countUp(e.target);
    cio.unobserve(e.target);
  }
}), { threshold: 0.5 });
$$('.counter').forEach(c => cio.observe(c));

/* ---------- Hero Interactive QA Domain Highlights ---------- */
const qaSuites = {
  ecommerce: {
    meta: "Amazon Online Shopping · Oct '25 – Present",
    coverage: 'End-to-End Coverage',
    items: [
      { icon: 'bi-bag-check', name: 'Checkout, pricing, coupons & refund workflows', tag: 'Purchase Flow' },
      { icon: 'bi-database-check', name: 'Order, shipping & inventory checks via Postman + SQL', tag: 'API & SQL' },
      { icon: 'bi-shield-check', name: 'Smoke, sanity & post-release regression validation', tag: 'Release QA' },
      { icon: 'bi-kanban', name: 'JIRA defect lifecycle, RCA & fix verification', tag: 'Agile / JIRA' }
    ]
  },
  kindle: {
    meta: "Kindle Digital Reading Platform · Jun '24 – Sep '25",
    coverage: 'Chrome · Firefox · Edge',
    items: [
      { icon: 'bi-journal-check', name: 'E-book ingestion, publishing & version workflows', tag: 'Publishing QA' },
      { icon: 'bi-braces', name: 'REST API schemas, auth & status code validation', tag: 'Postman API' },
      { icon: 'bi-file-earmark-check', name: 'Metadata accuracy, formatting & role access control', tag: 'Functional QA' },
      { icon: 'bi-clipboard2-data', name: 'Traceability reports & release readiness sign-off', tag: 'Stakeholder Docs' }
    ]
  },
  genai: {
    meta: "GenAI Q&A & Device Hardware · Amazon Dev Centre",
    coverage: 'Online + Offline AI',
    items: [
      { icon: 'bi-stars', name: 'GenAI Q&A search, summarization & refinement', tag: 'GenAI QA' },
      { icon: 'bi-wifi-off', name: 'Offline AI validation & notebook workflows', tag: 'Offline AI' },
      { icon: 'bi-cpu', name: 'Design Validation (DVT) & FOTA firmware updates', tag: 'Firmware / DVT' },
      { icon: 'bi-tablet', name: 'Display module, touch hardware & device debugging', tag: 'Hardware QA' }
    ]
  }
};

const suiteTabs = $$('.console-tab');
const suiteList = $('#suiteList');
const suiteMeta = $('#suiteMeta');
const suiteCoverage = $('#suiteCoverage');

function renderSuite(key) {
  const data = qaSuites[key];
  if (!data || !suiteList) return;
  suiteList.innerHTML = data.items.map(it => `
    <li class="suite-item">
      <span class="suite-ico" aria-hidden="true"><i class="bi ${it.icon}"></i></span>
      <span class="suite-name">${it.name}</span>
      <span class="suite-tag">${it.tag}</span>
    </li>
  `).join('');
  if (suiteMeta) suiteMeta.innerHTML = `<i class="bi bi-briefcase me-1" aria-hidden="true"></i>${data.meta}`;
  if (suiteCoverage) suiteCoverage.textContent = data.coverage;
}

suiteTabs.forEach(tab => tab.addEventListener('click', () => {
  suiteTabs.forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
  tab.classList.add('active');
  tab.setAttribute('aria-selected', 'true');
  renderSuite(tab.dataset.suite);
}));

/* ---------- STLC Workflow Accordion handled natively by Bootstrap Collapse ---------- */

/* ---------- Skills Search + Category Filter ---------- */
const skillSearch = $('#skillSearch');
const skillClear = $('#skillClear');
const skillStatus = $('#skillStatus');
const noSkills = $('#noSkills');
const skCatBtns = $$('#skillCatFilters .chip-btn');
let activeSkillCat = 'all';

function applySkillFilters() {
  const q = (skillSearch?.value || '').trim().toLowerCase();
  if (skillClear) skillClear.classList.toggle('d-none', !q);

  let totalMatches = 0;
  let visibleGroups = 0;

  $$('.skill-group').forEach(group => {
    const catMatch = activeSkillCat === 'all' || group.dataset.skcat === activeSkillCat;
    let hits = 0;

    $$('.chips li', group).forEach(li => {
      const m = !!q && li.textContent.toLowerCase().includes(q);
      li.classList.toggle('match', m);
      if (m) hits++;
    });

    if (!catMatch) {
      group.classList.add('hide');
      group.classList.remove('dim');
    } else {
      group.classList.remove('hide');
      group.classList.toggle('dim', !!q && !hits);
      if (!q || hits > 0) visibleGroups++;
      totalMatches += hits;
    }
  });

  if (noSkills) noSkills.classList.toggle('d-none', !(q && totalMatches === 0));
  if (skillStatus) {
    skillStatus.textContent = q
      ? `${totalMatches} matching skill${totalMatches === 1 ? '' : 's'} found`
      : `Showing ${visibleGroups} skill categories`;
  }
}

skillSearch?.addEventListener('input', applySkillFilters);
skillClear?.addEventListener('click', () => {
  if (skillSearch) {
    skillSearch.value = '';
    skillSearch.focus();
  }
  applySkillFilters();
});

skCatBtns.forEach(btn => btn.addEventListener('click', () => {
  skCatBtns.forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
  btn.classList.add('active');
  btn.setAttribute('aria-pressed', 'true');
  activeSkillCat = btn.dataset.skcat;
  applySkillFilters();
}));

/* ---------- Project Filter & QA Breakdown Modal ---------- */
const projFilterBtns = $$('#filters .chip-btn');
const projStatus = $('#projStatus');

projFilterBtns.forEach(b => b.addEventListener('click', () => {
  projFilterBtns.forEach(x => { x.classList.remove('active'); x.setAttribute('aria-pressed', 'false'); });
  b.classList.add('active');
  b.setAttribute('aria-pressed', 'true');
  let shown = 0;
  $$('.project').forEach(p => {
    const hide = b.dataset.filter !== 'all' && p.dataset.cat !== b.dataset.filter;
    p.classList.toggle('hide', hide);
    if (!hide) shown++;
  });
  if (projStatus) projStatus.textContent = `Showing ${shown} project${shown === 1 ? '' : 's'}`;
}));

const projectDetails = {
  ecommerce: {
    domain: 'E-Commerce Domain',
    title: 'Amazon Online Shopping',
    date: "Oct '25 – Present",
    role: 'Associate Quality Services · Amazon Dev Centre',
    summary: 'Comprehensive manual functional, API, and SQL quality assurance across high-traffic customer purchase journeys, alongside supporting Playwright regression runs.',
    bullets: [
      'Designed and executed Functional, Smoke, Sanity, Regression, Integration, and End-to-End (E2E) manual testing for business-critical e-commerce workflows.',
      'Validated end-to-end customer purchase journeys: pricing, discounts, coupons, inventory, shipping, order placement, cancellation, refunds, and payment workflows.',
      'Performed REST API testing using Postman and SQL Database Validation to verify API responses, data integrity, customer/order information, inventory updates, and third-party integrations.',
      'Supported existing Playwright regression and E2E runs across key e-commerce workflows while performing primary manual functional testing.',
      'Managed the full Defect Lifecycle using JIRA in Agile/Scrum environments: defect identification, logging, retesting, regression validation, Root Cause Analysis (RCA), and developer collaboration.',
      'Supported release validation, documented test results, and reported reproducible defects with supporting evidence.'
    ],
    tools: ['Manual Functional QA', 'Postman (REST API)', 'SQL Database Validation', 'JIRA & RCA', 'Agile / Scrum', 'Smoke & Sanity', 'Regression & E2E', 'Playwright (Support)']
  },
  kindle: {
    domain: 'Digital Media & Publishing',
    title: 'Kindle Digital Reading Platform',
    date: "Jun '24 – Sep '25",
    role: 'Associate Quality Services · Amazon Dev Centre',
    summary: 'End-to-end quality validation of e-books, digital assets, author content, subscriptions, search, and publishing operations across web browsers and backend REST services.',
    bullets: [
      'Conducted end-to-end quality validation of e-books, digital assets, author content, subscriptions, user profiles, search, and publishing operations.',
      'Created and executed comprehensive test scenarios covering content ingestion, validation, publishing, unpublishing, version updates, search, access control, subscription, and payment workflows.',
      'Verified metadata accuracy, content formatting, file processing, publishing status, content availability, and delivery across different user roles and publishing stages.',
      'Validated REST APIs through Postman by checking endpoints, headers, authentication, response schemas, status codes, error handling, and service-to-service communication.',
      'Performed multi-browser compatibility and UI validation across Chrome, Firefox, and Edge; investigated failures and documented them using JIRA.',
      'Tracked defects in JIRA, performed impact analysis, coordinated with developers and business teams, and executed defect verification, regression checks, and release readiness validation.',
      'Prepared test execution reports, test evidence, traceability updates, and release validation summaries for project stakeholders.'
    ],
    tools: ['Manual Testing', 'Postman (REST API)', 'JSON Validation', 'Chrome / Firefox / Edge', 'JIRA', 'Traceability & Test Plans', 'Release Validation Summaries']
  },
  genai: {
    domain: 'GenAI & Device Hardware Ecosystem',
    title: 'GenAI Q&A, Notebooks & Device Firmware QA',
    date: "Jun '24 – Present",
    role: 'Associate Quality Services · Amazon Dev Centre',
    summary: 'Quality validation spanning GenAI Q&A and notebook features alongside device-level hardware, display, touch, and firmware testing.',
    bullets: [
      'Validated GenAI Q&A and notebook-related features, including search, summarization, refinement, and offline-related workflows.',
      'Executed Design Validation Testing (DVT), Firmware Over-The-Air (FOTA) validation, release validation, and hardware testing.',
      'Supported device hardware validation across display modules, touch hardware, firmware validation, and debugging.',
      'Documented reproducible issues in JIRA with detailed logs, screenshots, and reproduction steps, collaborating with Agile cross-functional teams for faster resolution.'
    ],
    tools: ['GenAI Q&A Feature Testing', 'Offline AI Validation', 'Notebook Development', 'Design Validation (DVT)', 'FOTA', 'Display Modules', 'Touch Hardware', 'Firmware Validation', 'Debugging', 'JIRA']
  }
};

let activeModalProjectTitle = '';

$$('.proj-modal-btn').forEach(btn => btn.addEventListener('click', () => {
  const data = projectDetails[btn.dataset.proj];
  if (!data) return;
  activeModalProjectTitle = data.title;
  $('#pmDomain').textContent = data.domain;
  $('#projectModalTitle').textContent = data.title;
  $('#pmDate').textContent = data.date;
  $('#pmRole').textContent = data.role;
  $('#pmSummary').textContent = data.summary;
  $('#pmBullets').innerHTML = data.bullets.map(b => `<li>${b}</li>`).join('');
  $('#pmTools').innerHTML = data.tools.map(t => `<li>${t}</li>`).join('');
}));

const projectModalEl = $('#projectModal');
const pmContactBtn = $('#pmContactBtn');

pmContactBtn?.addEventListener('click', () => {
  const modal = projectModalEl ? bootstrap.Modal.getOrCreateInstance(projectModalEl) : null;
  const goToContact = () => {
    const contactSection = $('#contact');
    const msgField = $('#message');
    const nameField = $('#name');
    if (msgField && activeModalProjectTitle) {
      msgField.value = `Hi Logeshwari, I would like to discuss your work on ${activeModalProjectTitle}.`;
    }
    if (contactSection) {
      contactSection.scrollIntoView({ behavior: motionOff() ? 'auto' : 'smooth', block: 'start' });
    }
    setTimeout(() => {
      if (nameField) nameField.focus({ preventScroll: true });
    }, motionOff() ? 0 : 450);
  };

  if (modal && projectModalEl) {
    projectModalEl.addEventListener('hidden.bs.modal', goToContact, { once: true });
    modal.hide();
  } else {
    goToContact();
  }
});

/* ---------- Toast Engine ---------- */
const toastEl = $('#successToast');
const toastTitle = $('#toastTitle');
const toastMsg = $('#toastMsg');
const toastClose = $('#toastClose');
let toastTimer = null;

function hideToast() {
  clearTimeout(toastTimer);
  toastTimer = null;
  if (!toastEl) return;
  toastEl.classList.remove('show');
  toastEl.hidden = true;
  if (toastTitle) toastTitle.textContent = '';
  if (toastMsg) toastMsg.textContent = '';
}

function scheduleToastDismiss(ms = 4200) {
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, ms);
}

function showToast(title, msg) {
  if (!toastEl) return;
  hideToast();
  setTimeout(() => {
    toastTitle.textContent = title;
    toastMsg.textContent = msg;
    toastEl.hidden = false;
    requestAnimationFrame(() => toastEl.classList.add('show'));
    scheduleToastDismiss(4200);
  }, 40);
}

if (toastEl) {
  toastClose?.addEventListener('click', hideToast);
  toastEl.addEventListener('pointerenter', () => clearTimeout(toastTimer));
  toastEl.addEventListener('pointerleave', () => { if (!toastEl.hidden) scheduleToastDismiss(3000); });
  toastEl.addEventListener('focusin', () => clearTimeout(toastTimer));
  toastEl.addEventListener('focusout', () => { if (!toastEl.hidden) scheduleToastDismiss(3000); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !toastEl.hidden) hideToast(); });
}

/* ---------- One-Click Copy Email ---------- */
const copyEmailBtn = $('#copyEmailBtn');
copyEmailBtn?.addEventListener('click', async () => {
  const email = 'logeshwari120@gmail.com';
  try {
    await navigator.clipboard.writeText(email);
    copyEmailBtn.innerHTML = '<i class="bi bi-check2" aria-hidden="true"></i> <span>Copied</span>';
    showToast('Email copied!', 'logeshwari120@gmail.com is now on your clipboard.');
    setTimeout(() => {
      copyEmailBtn.innerHTML = '<i class="bi bi-clipboard" aria-hidden="true"></i> <span>Copy</span>';
    }, 2200);
  } catch {
    showToast('Email address', 'You can reach Logeshwari R at logeshwari120@gmail.com');
  }
});

/* ---------- Contact Form Validation ---------- */
const form = $('#contactForm');
const fstat = $('#formStatus');

form?.addEventListener('submit', e => {
  e.preventDefault();
  let firstBad = null;
  let badCount = 0;

  $$('.form-control', form).forEach(i => {
    const ok = i.checkValidity() && i.value.trim() !== '';
    i.classList.toggle('is-invalid', !ok);
    ok ? i.removeAttribute('aria-invalid') : i.setAttribute('aria-invalid', 'true');
    if (!ok) {
      badCount++;
      if (!firstBad) firstBad = i;
    }
  });

  if (firstBad) {
    fstat.className = 'mt-3 invalid-feedback d-block';
    fstat.textContent = `Please fix the ${badCount} ${badCount === 1 ? 'field' : 'fields'} highlighted above before sending.`;
    firstBad.focus();
    return;
  }

  const senderName = $('#name').value.trim();
  fstat.textContent = '';
  showToast(
    'Message sent successfully!',
    `Thank you, ${senderName}. Your message has been received — Logeshwari R will get back to you soon.`
  );
  form.reset();
});

$$('.form-control', form || document).forEach(i => i.addEventListener('input', () => {
  if (i.classList.contains('is-invalid') && i.checkValidity() && i.value.trim()) {
    i.classList.remove('is-invalid');
    i.removeAttribute('aria-invalid');
  }
}));

/* ---------- Cursor Spotlight (Cards & Hero) ---------- */
document.addEventListener('pointermove', e => {
  if (motionOff()) return;
  const card = e.target.closest && e.target.closest('.card');
  if (card) {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    card.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }
  const hero = $('#home');
  if (hero) {
    const hr = hero.getBoundingClientRect();
    if (e.clientY >= hr.top && e.clientY <= hr.bottom) {
      hero.style.setProperty('--hx', (e.clientX - hr.left) + 'px');
      hero.style.setProperty('--hy', (e.clientY - hr.top) + 'px');
    }
  }
}, { passive: true });

/* ---------- Calm Hero Dot-Glow Canvas ---------- */
(() => {
  const hero = $('#home');
  const canvas = hero && $('.hero-particles', hero);
  if (!hero || !canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 0, h = 0, dots = [], mx = -9999, my = -9999, raf = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = hero.clientWidth;
    h = hero.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const gap = w < 640 ? 52 : 42;
    dots = [];
    for (let y = gap / 2; y < h; y += gap) {
      for (let x = gap / 2; x < w; x += gap) {
        dots.push({ x, y });
      }
    }
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const isDark = root.dataset.theme === 'dark';
    const radius = 150;
    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];
      const dist = Math.hypot(d.x - mx, d.y - my);
      const glow = !motionOff() && dist < radius ? 1 - dist / radius : 0;
      const r = 1.15 + glow * 1.9;
      ctx.beginPath();
      ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
      if (isDark) {
        ctx.fillStyle = glow > 0.05
          ? `rgba(86, 240, 255, ${0.18 + glow * 0.62})`
          : 'rgba(182, 175, 255, 0.14)';
      } else {
        ctx.fillStyle = glow > 0.05
          ? `rgba(86, 68, 224, ${0.22 + glow * 0.52})`
          : 'rgba(86, 68, 224, 0.12)';
      }
      ctx.fill();
    }
  }

  new MutationObserver(draw).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  hero.addEventListener('pointermove', e => {
    if (motionOff()) return;
    const rect = hero.getBoundingClientRect();
    mx = e.clientX - rect.left;
    my = e.clientY - rect.top;
    if (!raf) {
      raf = requestAnimationFrame(() => {
        raf = 0;
        draw();
      });
    }
  }, { passive: true });

  hero.addEventListener('pointerleave', () => {
    mx = -9999;
    my = -9999;
    draw();
  });

  addEventListener('resize', resize, { passive: true });
  resize();
})();
