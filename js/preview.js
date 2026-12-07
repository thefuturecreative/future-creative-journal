/* ==========================================================================
   Publication — renders the two-page US Letter publication from state.
     Page 1  Envisioning the Future
     Page 2  Visualizing the Future
   The same markup is printed to PDF, so the export matches the preview.
   ========================================================================== */
window.FC = window.FC || {};

FC.preview = (function () {
  var cfg = FC.config, S = FC.state, I = FC.icons, C = FC.color;
  var PAGE_W = 816, PAGE_H = 1056;          /* 8.5 × 11 in at 96 px/in */
  var GAP = 28;                              /* space between pages in "Both" */
  var page, page2, pagesEl, scaler, stage, warnEl, switchEl;
  var zoomMode = 'page';                     /* 'page' | 'width' */
  var showing = 1;                           /* 1 | 2 | 'both' */
  var NEUTRAL = '#3F4249';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* Text or placeholder */
  function t(value, placeholder, tag, cls) {
    tag = tag || 'p';
    var v = (value || '').trim();
    var c = (cls ? cls + ' ' : '') + (v ? '' : 'is-placeholder');
    return '<' + tag + (c.trim() ? ' class="' + c.trim() + '"' : '') + '>' + esc(v || placeholder) + '</' + tag + '>';
  }

  /* Section heading: mono number + sans title, e.g. 01 / The Short-Term Future */
  function label(num, title) {
    return '<h3 class="pub-label"><span class="pub-label__num">' + num + ' /</span>' +
      '<span class="pub-label__title">' + esc(title) + '</span></h3>';
  }

  function list(items, placeholders) {
    return '<ol class="pub-list">' + items.map(function (v, i) {
      return '<li><span class="pub-list__n">' + String(i + 1).padStart(2, '0') + '</span>' + t(v, placeholders[i]) + '</li>';
    }).join('') + '</ol>';
  }

  function horizonBox(num, title, range, items, placeholders) {
    return '' +
      '<section class="pub-box pub-horizon">' +
        '<header class="pub-horizon__head">' +
          label(num, title) +
          '<span class="pub-horizon__range"><b>' + range + '</b><span>Years</span></span>' +
        '</header>' +
        list(items, placeholders) +
      '</section>';
  }

  /* Horizontal timeline: Today → Year 3 → Year 5. Each half sits directly
     above its prediction box, so the two boxes read as one progression. */
  function timeline() {
    var H = cfg.horizons, segs = [H.shortTerm, H.mediumTerm];
    var marks = '';
    segs.forEach(function (seg, si) {
      for (var y = seg.startYear + 1; y < seg.endYear; y++) {
        var pos = si * 50 + (y - seg.startYear) / (seg.endYear - seg.startYear) * 50;
        marks += '<span class="tl-tick tl-tick--' + (si ? 'medium' : 'short') + '" style="left:' + pos.toFixed(3) + '%"></span>';
      }
    });
    return '' +
      '<div class="pub-timeline">' +
        '<span class="tl-label tl-label--start">' + esc(cfg.timelineStartLabel) + '</span>' +
        '<span class="tl-label tl-label--mid">Year ' + H.shortTerm.endYear + '</span>' +
        '<span class="tl-label tl-label--end">Year ' + H.mediumTerm.endYear + '</span>' +
        '<div class="tl-track" aria-hidden="true">' +
          '<span class="tl-seg tl-seg--short"></span><span class="tl-seg tl-seg--medium"></span>' +
          marks +
          '<span class="tl-dot tl-dot--start"></span><span class="tl-dot tl-dot--mid"></span><span class="tl-dot tl-dot--end"></span>' +
        '</div>' +
      '</div>';
  }

  /* 03 The Future Creative Workflow: three equal components */
  function workflow() {
    var d = S.get(), ph = cfg.previewPlaceholders.workflow;
    return '' +
      '<section class="pub-box pub-workflow">' +
        label('03', 'The Future Creative Workflow') +
        '<div class="pub-workflow__grid">' +
          cfg.workflowModes.map(function (m) {
            return '' +
              '<div class="wf wf--' + m.id + '">' +
                '<div class="wf__head">' +
                  '<span class="wf__icon">' + I.svg(m.icon, { size: 14, stroke: 1.75 }) + '</span>' +
                  '<span class="wf__titles"><span class="wf__name">' + esc(m.name) + '</span>' +
                  '<span class="wf__tag">' + esc(m.tagline) + '</span></span>' +
                '</div>' +
                t(d.workflow[m.id], ph[m.id], 'p', 'wf__text') +
              '</div>';
          }).join('') +
        '</div>' +
      '</section>';
  }

  function authors() {
    var names = S.authorList();
    var body = names.length
      ? names.map(esc).join('<span class="pub-authors__sep" aria-hidden="true"> / </span>')
      : esc(cfg.previewPlaceholders.authors);
    return '' +
      '<div class="pub-authors">' +
        '<span class="pub-authors__label">Authors</span>' +
        '<p class="pub-authors__names' + (names.length ? '' : ' is-placeholder') + '">' + body + '</p>' +
      '</div>';
  }

  /* Page indicator, top of each page */
  function folio(n) {
    var total = cfg.pages.length;
    return '<div class="pub-folio"><span class="pub-folio__n">' + String(n).padStart(2, '0') + ' / ' + String(total).padStart(2, '0') + '</span>' +
      '<span class="pub-folio__title">' + esc(cfg.pages[n - 1].title) + '</span>' +
      '<span class="pub-folio__course">' + esc(cfg.publication.course) + '</span></div>';
  }

  function head() {
    var p = cfg.publication, vd = S.getVisionDate();
    return '' +
      '<header class="pub-head">' +
        '<div class="pub-head__title">' +
          '<h1 class="pub-title">' + esc(p.title) + '</h1>' +
          '<p class="pub-subtitle">' + esc(p.subtitle) + '</p>' +
        '</div>' +
        '<div class="pub-head__date">' +
          '<span class="pub-kicker">' + esc(p.dateKicker) + '</span>' +
          '<span class="pub-date">' + esc(vd.label) + '</span>' +
        '</div>' +
      '</header>';
  }

  function foot() {
    var p = cfg.publication;
    return '' +
      '<footer class="pub-foot">' +
        authors() +
        '<div class="pub-attrib">' +
          '<span class="pub-attrib__course">' + esc(p.course) + ': ' + esc(p.courseTitle) + '</span>' +
          '<span class="pub-attrib__instructor">Instructor: ' + esc(p.instructor) + '</span>' +
          '<span class="pub-attrib__inst">' + esc(p.institution) + '</span>' +
        '</div>' +
      '</footer>';
  }

  /* Short URL for print: host + path, no protocol or trailing slash. */
  function shortUrl(u) {
    return u.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '');
  }

  /* ---------- Page 2: Visualizing the Future ---------- */
  function markup2() {
    var d = S.get(), ph = cfg.previewPlaceholders;
    var dom = S.getDomain();
    var domName = dom && dom.name ? dom.name : '';
    var famName = dom ? dom.family.name : ph.family;
    var url = FC.media.url();
    var hasImg = !!(d.image && url);
    var res = S.resourceList();
    var platform = d.platform.trim();
    var portrait = hasImg && d.image.height > d.image.width;

    return '' +
    '<div class="pub__inner">' +
      folio(2) +
      head() +

      '<section class="pub-banner pub-banner--compact' + (dom ? '' : ' is-neutral') + '">' +
        '<span class="pub-banner__lead">The Future of</span>' +
        '<h2 class="pub-banner__domain' + (domName ? '' : ' is-placeholder') + '">' + esc(domName || ph.domain) + '</h2>' +
        '<span class="pub-banner__family' + (dom ? '' : ' is-placeholder') + '">' + esc(famName) + '</span>' +
      '</section>' +

      '<section class="pub-visual">' +
        label('07', 'Visualizing the Future') +
        '<figure class="pub-figure' + (hasImg ? '' : ' is-empty') + (portrait ? ' is-portrait' : '') + '">' +
          (hasImg
            ? '<img class="pub-figure__img" src="' + url + '" alt="' + esc('Image visualizing the future of ' + (domName || 'creativity')) + '">'
            : '<span class="pub-figure__ph">' + I.svg('image', { size: 40, stroke: 1.2 }) + '<span>' + esc(ph.image) + '</span></span>') +
        '</figure>' +
        '<div class="pub-intent">' +
          '<div class="pub-intent__body">' +
            label('08', 'Creative Intent') +
            t(d.creativeIntent, ph.intent, 'p', 'pub-intent__text') +
          '</div>' +
        '</div>' +
      '</section>' +

      '<section class="pub-box pub-prompt">' +
        '<header class="pub-prompt__head">' +
          label('09', 'The Meta-Prompt') +
          '<span class="pub-prompt__platform' + (platform ? '' : ' is-placeholder') + '">' +
            '<span>Generated with</span> <b>' + esc(platform || ph.platform) + '</b></span>' +
        '</header>' +
        '<div class="pub-prompt__frame">' +
          '<span class="pub-prompt__mark" aria-hidden="true">' + I.svg('quote', { size: 16, stroke: 1.5 }) + '</span>' +
          t(d.metaPrompt, ph.metaPrompt, 'p', 'pub-prompt__text') +
        '</div>' +
      '</section>' +

      (res.length ? '' +
      '<section class="pub-resources">' +
        label('10', 'Project Resources') +
        '<ul class="pub-res pub-res--' + res.length + '">' + res.map(function (r) {
          return '<li><a href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer">' +
            '<span class="pub-res__icon">' + I.svg('link', { size: 12, stroke: 1.9 }) + '</span>' +
            '<span class="pub-res__text"><span class="pub-res__title">' + esc(r.title) + '</span>' +
            '<span class="pub-res__url">' + esc(shortUrl(r.url)) + '</span></span></a></li>';
        }).join('') + '</ul>' +
      '</section>' : '') +

      foot() +
    '</div>';
  }

  /* ---------- Page 1: Envisioning the Future ---------- */
  function markup() {
    var d = S.get();
    var p = cfg.publication, ph = cfg.previewPlaceholders;
    var dom = S.getDomain();
    var cap = S.getCapability();
    var domName = dom && dom.name ? dom.name : '';
    var famName = dom ? dom.family.name : ph.family;
    var H = cfg.horizons;

    return '' +
    '<div class="pub__inner">' +
      folio(1) +
      '<header class="pub-head">' +
        '<div class="pub-head__title">' +
          '<h1 class="pub-title">' + esc(p.title) + '</h1>' +
          '<p class="pub-subtitle">' + esc(p.subtitle) + '</p>' +
        '</div>' +
        '<div class="pub-head__date">' +
          '<span class="pub-kicker">' + esc(p.dateKicker) + '</span>' +
          '<span class="pub-date">' + esc(S.getVisionDate().label) + '</span>' +
        '</div>' +
      '</header>' +

      '<section class="pub-banner' + (dom ? '' : ' is-neutral') + '">' +
        '<div class="pub-banner__meta">' +
          '<span class="pub-banner__lead">The Future of</span>' +
          '<span class="pub-banner__family' + (dom ? '' : ' is-placeholder') + '">' + esc(famName) + '</span>' +
        '</div>' +
        '<h2 class="pub-banner__domain' + (domName ? '' : ' is-placeholder') + '">' + esc(domName || ph.domain) + '</h2>' +
      '</section>' +

      '<div class="pub-forecast">' +
        timeline() +
        '<div class="pub-row">' +
          horizonBox('01', 'The Short-Term Future', H.shortTerm.range, d.shortTerm, ph.shortTerm) +
          horizonBox('02', 'The Medium-Term Future', H.mediumTerm.range, d.mediumTerm, ph.mediumTerm) +
        '</div>' +
      '</div>' +

      workflow() +

      '<section class="pub-box pub-consequence">' +
        '<span class="pub-consequence__icon">' + I.svg('ripple', { size: 28, stroke: 1.5 }) + '</span>' +
        '<div class="pub-consequence__body">' +
          label('04', 'The Unintended Consequence') +
          t(d.consequence, ph.consequence, 'p', 'pub-consequence__text') +
        '</div>' +
      '</section>' +

      '<section class="pub-box pub-advantage' + (cap ? '' : ' is-empty') + '">' +
        '<div class="pub-advantage__mark">' +
          (cap ? I.svg(cap.icon, { size: 84, stroke: 1.35, label: cap.name })
               : '<span class="pub-advantage__q">?</span>') +
        '</div>' +
        '<div class="pub-advantage__body">' +
          label('05', 'The Human Advantage') +
          t(cap ? cap.name : '', ph.capability, 'h3', 'pub-advantage__name') +
          t(cap ? cap.description : '', ph.capabilityDef, 'p', 'pub-advantage__def') +
          '<span class="pub-advantage__rule" aria-hidden="true"></span>' +
          t(d.capabilityWhy, ph.capabilityWhy, 'p', 'pub-advantage__why') +
        '</div>' +
      '</section>' +

      '<section class="pub-education">' +
        label('06', 'Educating the Future Creative') +
        t(d.education, ph.education, 'p', 'pub-education__text') +
      '</section>' +

      foot() +
    '</div>';
  }

  /* Apply the domain family palette as CSS custom properties. */
  function applyPalette() {
    var dom = S.getDomain();
    var pal = C.palette(dom ? dom.family.color : NEUTRAL);
    [page, page2, document.documentElement].forEach(function (el) {
      el.style.setProperty('--accent', pal.accent);
      el.style.setProperty('--accent-on', pal.on);
      el.style.setProperty('--accent-text', pal.text);
      el.style.setProperty('--accent-text-on-tint', pal.textOnTint);
      el.style.setProperty('--accent-tint', pal.tint);
      el.style.setProperty('--accent-tint-strong', pal.tintStrong);
      el.style.setProperty('--accent-line', pal.line);
    });
  }

  /* Shrink long domain names so they always sit on one line. */
  function fitDomain() {
    [[page, 36, 22], [page2, 26, 16]].forEach(function (o) {
      var el = o[0].querySelector('.pub-banner__domain');
      if (!el) return;
      var size = o[1];
      el.style.fontSize = size + 'px';
      while (el.scrollWidth > el.clientWidth && size > o[2]) {
        size -= 1;
        el.style.fontSize = size + 'px';
      }
    });
  }

  /* The meta-prompt uses whatever space page 2 has left: larger type when the
     prompt is short or there are no resources, never below 12 px. */
  var PROMPT_MAX = 14, PROMPT_MIN = 12;
  function fitPrompt() {
    var el = page2.querySelector('.pub-prompt__text');
    var box = page2.querySelector('.pub-prompt__frame');
    if (!el || !box) return;
    var size = PROMPT_MAX;
    el.style.fontSize = size + 'px';
    while (box.scrollHeight > box.clientHeight + 1 && size > PROMPT_MIN) {
      size -= 0.25;
      el.style.fontSize = size + 'px';
    }
  }

  /* Detect any content that would not fit on one page. */
  function overflows(pg) {
    var inner = pg.querySelector('.pub__inner');
    var over = inner.scrollHeight > inner.clientHeight + 1;
    pg.querySelectorAll('.pub-box, .pub-education, .pub-prompt__frame, .pub-intent').forEach(function (b) {
      if (b.scrollHeight > b.clientHeight + 1) over = true;
    });
    return over;
  }

  /* Returns the pages (1, 2) where text does not fit; [] when all is well. */
  function checkOverflow() {
    if (!document.body.classList.contains('fc-measure')) return measured(checkOverflow);
    var bad = [];
    if (overflows(page)) bad.push(1);
    if (overflows(page2)) bad.push(2);
    if (warnEl) {
      warnEl.hidden = !bad.length;
      warnEl.textContent = bad.length ? 'Some text does not fit page ' + bad.join(' and ') : '';
    }
    return bad;
  }

  /* Author names: prefer two lines at 13–11.5px; only very long author lists
     use a third line (down to 10px). Names are never clipped. */
  function fitAuthors() {
    fitAuthorsIn(page);
    fitAuthorsIn(page2);
  }

  function fitAuthorsIn(pg) {
    var el = pg.querySelector('.pub-authors__names');
    if (!el) return;
    var fits = function (lines) {
      return el.scrollHeight <= parseFloat(getComputedStyle(el).lineHeight) * lines + 1;
    };
    var size = 13;
    el.style.fontSize = size + 'px';
    while (!fits(2) && size > 11.5) { size -= 0.25; el.style.fontSize = size + 'px'; }
    if (fits(2)) return;
    size = 12;
    el.style.fontSize = size + 'px';
    while (!fits(3) && size > 10) { size -= 0.25; el.style.fontSize = size + 'px'; }
  }

  /* Text fitting needs real measurements, so both pages must be laid out even
     when the preview shows one page or is hidden (phone "Write" view). The
     class is removed in the same task, so nothing flickers on screen. */
  function measured(fn) {
    var b = document.body;
    var had = b.classList.contains('fc-measure');
    if (!had) b.classList.add('fc-measure');
    try { return fn(); } finally { if (!had) b.classList.remove('fc-measure'); }
  }

  function render() {
    applyPalette();
    page.innerHTML = markup();
    page2.innerHTML = markup2();
    measured(function () {
      fitDomain();
      fitAuthors();
      fitPrompt();
      checkOverflow();
    });
    /* Re-check once the image has decoded (its frame is fixed, but be safe). */
    var img = page2.querySelector('img');
    if (img && !img.complete) img.addEventListener('load', function () { measured(function () { fitPrompt(); checkOverflow(); }); }, { once: true });
  }

  /* ---------- Scaling the page into the preview pane ---------- */

  function fit() {
    if (!stage || !stage.clientWidth) return;
    var both = showing === 'both';
    var pad = window.innerWidth < 600 ? 12 : 28;
    var w = stage.clientWidth - pad * 2;
    var h = stage.clientHeight - pad * 2;
    var s = zoomMode === 'page' ? Math.min(w / PAGE_W, h / PAGE_H) : Math.min(w / PAGE_W, 1.5);
    s = Math.max(0.2, s);
    var totalH = both ? PAGE_H * 2 + GAP : PAGE_H;
    scaler.style.width = (PAGE_W * s) + 'px';
    scaler.style.height = (totalH * s) + 'px';
    pagesEl.style.transform = 'scale(' + s + ')';
    stage.classList.toggle('is-scrollable', zoomMode === 'width' || both);
  }

  /* Which page the preview shows: 1, 2 or 'both'. */
  function showPage(v) {
    if (v === showing) return;
    showing = v;
    pagesEl.setAttribute('data-showing', String(v));
    if (switchEl) switchEl.querySelectorAll('[data-show-page]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-show-page') === String(v)));
    });
    fit();
    if (v === 'both') stage.scrollTop = 0;
  }

  /* Follows the form as the student works, unless they chose "Both". */
  function autoPage(n) {
    if (showing === 'both') return;
    showPage(n);
  }

  function toggleZoom() {
    zoomMode = zoomMode === 'page' ? 'width' : 'page';
    fit();
    return zoomMode;
  }

  function init(opts) {
    page = opts.page; page2 = opts.page2; pagesEl = opts.pages;
    scaler = opts.scaler; stage = opts.stage; warnEl = opts.warn; switchEl = opts.pageSwitch;
    if (switchEl) switchEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-show-page]');
      if (!b) return;
      var v = b.getAttribute('data-show-page');
      showPage(v === 'both' ? 'both' : Number(v));
    });
    pagesEl.setAttribute('data-showing', '1');
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(stage);
    window.addEventListener('resize', fit);
    render();
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { render(); fit(); });
  }

  return { init: init, render: render, fit: fit, toggleZoom: toggleZoom, checkOverflow: checkOverflow,
    showPage: autoPage, setPage: showPage, current: function () { return showing; }, PAGE_W: PAGE_W, PAGE_H: PAGE_H };
})();
