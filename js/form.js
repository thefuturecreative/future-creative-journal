/* ==========================================================================
   Form — builds the submission form from FC.config, keeps fields in sync
   with FC.state, and shows counters, section status and missing fields.
   ========================================================================== */
window.FC = window.FC || {};

FC.form = (function () {
  var cfg = FC.config, S = FC.state, I = FC.icons;
  var root = null;
  var showErrors = false;
  var touched = {};        /* resource fields the student has left at least once */
  var imageNotes = [];     /* advice from the last upload (size, orientation) */
  var imageError = '';

  /* Form sections grouped by the publication page they fill. */
  var PAGES = [
    { page: 1, sections: ['domain', 'date', 'shortTerm', 'mediumTerm', 'workflow', 'consequence', 'advantage', 'education', 'authors'] },
    { page: 2, sections: ['visual', 'intent', 'metaPrompt', 'platform', 'resources'] }
  ];
  var ORDER = PAGES[0].sections.concat(PAGES[1].sections);

  function fid(path) { return path.replace(/\./g, '-'); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- Building blocks ---------- */

  function sectionHead(id, n) {
    var s = cfg.sections[id];
    return '' +
      '<header class="fsec__head">' +
        '<div class="fsec__meta"><span class="fsec__num">' + String(n).padStart(2, '0') + '</span>' +
        '<h2 class="fsec__title">' + esc(s.title) + '</h2>' +
        '<span class="fsec__status" data-status-for="' + id + '"></span></div>' +
        '<p class="fsec__question">' + esc(s.question) + '</p>' +
        '<p class="fsec__guidance">' + esc(s.guidance) + '</p>' +
        (s.note ? '<p class="fsec__guidance fsec__note">' + esc(s.note) + '</p>' : '') +
        (s.consider ? '<p class="fsec__consider"><span>Consider</span> ' +
          s.consider.map(esc).join('<i aria-hidden="true">·</i>') + '</p>' : '') +
      '</header>';
  }

  function textField(o) {
    var tag = o.multiline ? 'textarea' : 'input';
    /* Soft limits accept a longer paste (never cutting it silently) and flag it instead. */
    var attrs = 'id="f-' + fid(o.path) + '" data-path="' + o.path + '" ' + (o.soft ? 'data-max' : 'maxlength') + '="' + o.max + '"' +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
      (o.type ? ' inputmode="' + o.type + '"' : '') +
      ' aria-describedby="c-' + fid(o.path) + '"';
    var control = o.multiline
      ? '<textarea ' + attrs + ' rows="' + (o.rows || 2) + '"></textarea>'
      : '<input type="text" ' + attrs + ' autocomplete="off">';
    return '' +
      '<div class="field' + (o.className ? ' ' + o.className : '') + '" data-field="' + o.path + '">' +
        (o.label ? '<label class="field__label" for="f-' + fid(o.path) + '">' +
          (o.index ? '<span class="field__index">' + o.index + '</span>' : '') + esc(o.label) + '</label>' : '') +
        control +
        (o.hint ? '<p class="field__hint">' + esc(o.hint) + '</p>' : '') +
        '<div class="field__foot"><span class="field__error" role="alert"></span>' +
        '<span class="field__count" id="c-' + fid(o.path) + '" aria-live="off">0 / ' + o.max + '</span></div>' +
      '</div>';
  }

  function domainSection() {
    var s = cfg.sections.domain;
    var opts = '<option value="">Select a professional domain…</option>';
    cfg.families.forEach(function (f) {
      opts += '<optgroup label="' + esc(f.name) + '">';
      f.domains.forEach(function (d) {
        opts += '<option value="' + esc(f.id + '::' + d) + '">' + esc(d) + '</option>';
      });
      if (f.id === cfg.defaultCustomFamily) opts += '<option value="custom">' + esc(cfg.customOptionLabel) + '</option>';
      opts += '</optgroup>';
    });
    var famOpts = cfg.families.map(function (f) {
      return '<option value="' + f.id + '">' + esc(f.name) + '</option>';
    }).join('');
    var legend = cfg.families.map(function (f) {
      return '<li><span class="swatch" style="background:' + f.color + '"></span>' + esc(f.name) + '</li>';
    }).join('');

    return '' +
      '<div class="field" data-field="domainKey">' +
        '<label class="field__label" for="f-domainKey">Professional domain</label>' +
        '<div class="select"><span class="select__swatch" aria-hidden="true"></span>' +
        '<select id="f-domainKey" data-path="domainKey">' + opts + '</select></div>' +
        '<div class="field__foot"><span class="field__error" role="alert"></span></div>' +
      '</div>' +
      '<div class="custom-domain" hidden>' +
        textField({ path: 'customDomain', max: cfg.limits.customDomain, label: s.customLabel, placeholder: 'e.g. Architecture, Fashion, Sports Science' }) +
        '<div class="field"><label class="field__label" for="f-customFamily">' + esc(s.customFamilyLabel) + '</label>' +
        '<div class="select"><span class="select__swatch" aria-hidden="true"></span>' +
        '<select id="f-customFamily" data-path="customFamily">' + famOpts + '</select></div>' +
        '<p class="field__hint">The family sets your page’s accent color. If none fits, keep Interdisciplinary &amp; Emerging Domains.</p></div>' +
      '</div>' +
      '<ul class="family-legend" aria-label="Domain family colors">' + legend + '</ul>';
  }

  function dateSection() {
    var vd = S.getVisionDate();
    return '' +
      '<div class="datecard">' +
        '<span class="datecard__icon">' + I.svg('calendar', { size: 18 }) + '</span>' +
        '<div><span class="datecard__label">Date of vision</span>' +
        '<span class="datecard__value" id="vision-date">' + esc(vd.label) + '</span></div>' +
      '</div>';
  }

  function predictionSection(key) {
    var out = '<div class="stack">';
    ['Development one', 'Development two', 'Development three'].forEach(function (label, i) {
      out += textField({ path: key + '.' + i, max: cfg.limits.prediction, label: label, index: String(i + 1), multiline: true, rows: 2,
        placeholder: 'Within ' + cfg.horizons[key].label + '…' });
    });
    return out + '</div>';
  }

  function advantageSection() {
    var cards = cfg.capabilities.map(function (c) {
      return '' +
        '<label class="capcard" data-cap="' + c.id + '">' +
          '<input type="radio" name="capability" value="' + c.id + '" data-path="capability" class="visually-hidden">' +
          '<span class="capcard__icon">' + I.svg(c.icon, { size: 26, stroke: 1.6 }) + '</span>' +
          '<span class="capcard__name">' + esc(c.name) + '</span>' +
          '<span class="capcard__desc">' + esc(c.description) + '</span>' +
          '<span class="capcard__check" aria-hidden="true">' + I.svg('check', { size: 14, stroke: 2.5 }) + '</span>' +
        '</label>';
    }).join('');
    return '' +
      '<div class="field" data-field="capability">' +
        '<fieldset class="capgrid" aria-label="Human creative capabilities (select one)">' + cards + '</fieldset>' +
        '<div class="field__foot"><span class="field__error" role="alert"></span></div>' +
      '</div>' +
      textField({ path: 'capabilityWhy', max: cfg.limits.capabilityWhy, label: cfg.sections.advantage.whyLabel, multiline: true, rows: 3 });
  }

  /* ---------- The Future Creative Workflow: automate / augment / human ---------- */

  function workflowSection() {
    return '<div class="wf-stack">' + cfg.workflowModes.map(function (m) {
      return '' +
        '<div class="wf-field wf-field--' + m.id + '">' +
          '<div class="wf-field__head">' +
            '<span class="wf-field__icon">' + I.svg(m.icon, { size: 20, stroke: 1.75 }) + '</span>' +
            '<span class="wf-field__name">' + esc(m.name) + '</span>' +
            '<span class="wf-field__tag">' + esc(m.tagline) + '</span>' +
          '</div>' +
          '<p class="wf-field__help">' + esc(m.help) + '</p>' +
          textField({ path: 'workflow.' + m.id, max: cfg.limits.workflow, label: m.question, multiline: true, rows: 2,
            placeholder: cfg.sections.workflow.fieldHint }) +
        '</div>';
    }).join('') + '</div>';
  }

  /* ---------- Authors: one field per group member ---------- */

  function authorsSection() {
    var s = cfg.sections.authors;
    return '' +
      '<div class="authors" id="authors-list"></div>' +
      '<button type="button" class="btn btn--secondary btn--small authors__add" id="btn-add-author">' +
        I.svg('plus', { size: 15 }) + '<span>' + esc(s.addLabel) + '</span></button>' +
      '<p class="notice">' + I.svg('eye', { size: 15 }) + '<span>' + esc(s.notice) + '</span></p>';
  }

  function renderAuthors() {
    var list = root.querySelector('#authors-list');
    var authors = S.get().authors;
    list.innerHTML = authors.map(function (name, i) {
      var id = 'f-authors-' + i;
      return '' +
        '<div class="field author-row" data-field="authors.' + i + '">' +
          '<label class="visually-hidden" for="' + id + '">Author ' + (i + 1) + ' full name</label>' +
          '<div class="author-row__line">' +
            '<span class="field__index" aria-hidden="true">' + String(i + 1).padStart(2, '0') + '</span>' +
            '<input type="text" id="' + id + '" data-path="authors.' + i + '" maxlength="' + cfg.limits.authorName + '"' +
              ' placeholder="' + esc(cfg.sections.authors.placeholder) + '" autocomplete="off" spellcheck="false">' +
            '<button type="button" class="author-row__remove" data-remove-author="' + i + '" aria-label="Remove author ' + (i + 1) + '">' +
              I.svg('x', { size: 15 }) + '</button>' +
          '</div>' +
          '<div class="field__foot"><span class="field__error" role="alert"></span></div>' +
        '</div>';
    }).join('');
    list.querySelectorAll('input[data-path]').forEach(function (inp, i) { inp.value = authors[i] || ''; });
    var add = root.querySelector('#btn-add-author');
    var full = authors.length >= cfg.limits.maxAuthors;
    add.disabled = full;
    add.title = full ? 'Maximum of ' + cfg.limits.maxAuthors + ' authors' : '';
    markField('authors.0');
  }

  /* ---------- Page 2: the image ---------- */

  function visualSection() {
    var s = cfg.sections.visual;
    return '' +
      '<div class="field" data-field="image">' +
        '<div class="upload" id="upload">' +
          '<input type="file" id="f-image" class="visually-hidden" accept="' + cfg.image.accept.join(',') + ',.jpg,.jpeg,.png,.webp">' +
          '<label for="f-image" class="upload__drop" id="upload-drop">' +
            '<span class="upload__icon">' + I.svg('image', { size: 26, stroke: 1.6 }) + '</span>' +
            '<span class="upload__title">Upload your image</span>' +
            '<span class="upload__sub">Drag an image here, or click to choose a file</span>' +
            '<span class="upload__spec">' + esc(s.uploadHint) + '</span>' +
          '</label>' +
          '<div class="upload__done" id="upload-done" hidden>' +
            '<div class="upload__thumb"><img id="upload-img" alt="Your uploaded image"></div>' +
            '<div class="upload__info">' +
              '<span class="upload__name" id="upload-name"></span>' +
              '<span class="upload__dims" id="upload-dims"></span>' +
              '<div class="upload__actions">' +
                '<label for="f-image" class="btn btn--secondary btn--small" tabindex="0" role="button" id="btn-replace-image">' + I.svg('rotateCcw', { size: 14 }) + '<span>Replace</span></label>' +
                '<button type="button" class="btn btn--ghost btn--small" id="btn-remove-image">' + I.svg('x', { size: 14 }) + '<span>Remove</span></button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<ul class="upload__notes" id="upload-notes"></ul>' +
        '<div class="field__foot"><span class="field__error" role="alert"></span></div>' +
      '</div>' +
      '<p class="notice">' + I.svg('eye', { size: 15 }) + '<span>Your image stays on this device. It is processed in your browser and is never uploaded to a server.</span></p>';
  }

  function renderImage() {
    if (!root) return;
    var meta = S.get().image, url = FC.media.url();
    var has = !!(meta && url);
    root.querySelector('#upload-drop').hidden = has;
    root.querySelector('#upload-done').hidden = !has;
    if (has) {
      root.querySelector('#upload-img').src = url;
      root.querySelector('#upload-name').textContent = meta.name;
      root.querySelector('#upload-dims').textContent = meta.width + ' × ' + meta.height + ' px' +
        (meta.resized ? ' · resized in your browser for storage' : '');
    } else {
      root.querySelector('#upload-img').removeAttribute('src');
    }
    var notes = imageError ? [imageError] : (has ? (imageNotes.length ? imageNotes : FC.media.warningsFor(meta)) : []);
    root.querySelector('#upload-notes').innerHTML = notes.map(function (n) {
      return '<li class="' + (imageError ? 'is-error' : '') + '">' + I.svg('alert', { size: 14 }) + '<span>' + esc(n) + '</span></li>';
    }).join('');
    markField('image');
  }

  function takeFile(file) {
    if (!file) return;
    imageError = '';
    var drop = root.querySelector('#upload');
    drop.classList.add('is-busy');
    FC.media.accept(file).then(function (r) {
      imageNotes = r.warnings;
      S.setImage(r.meta);
    }, function (err) {
      imageError = err.message;
      imageNotes = [];
    }).then(function () {
      drop.classList.remove('is-busy');
      root.querySelector('#f-image').value = '';
      renderImage();
    });
  }

  function bindUpload() {
    var box = root.querySelector('#upload');
    root.querySelector('#f-image').addEventListener('change', function (e) { takeFile(e.target.files[0]); });
    ['dragenter', 'dragover'].forEach(function (t) {
      box.addEventListener(t, function (e) { e.preventDefault(); box.classList.add('is-over'); });
    });
    ['dragleave', 'drop'].forEach(function (t) {
      box.addEventListener(t, function (e) { e.preventDefault(); box.classList.remove('is-over'); });
    });
    box.addEventListener('drop', function (e) {
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      takeFile(f);
    });
    root.querySelector('#btn-replace-image').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); root.querySelector('#f-image').click(); }
    });
    FC.media.onChange(renderImage);
  }

  /* ---------- Page 2: project resources (optional links) ---------- */

  function resourcesSection() {
    var s = cfg.sections.resources;
    return '' +
      '<div class="resources" id="resources-list"></div>' +
      '<button type="button" class="btn btn--secondary btn--small authors__add" id="btn-add-resource">' +
        I.svg('plus', { size: 15 }) + '<span>' + esc(s.addLabel) + '</span></button>' +
      '<p class="notice">' + I.svg('alert', { size: 15 }) + '<span>' + esc(s.notice) + '</span></p>';
  }

  function renderResources() {
    var list = root.querySelector('#resources-list');
    var items = S.get().resources;
    list.innerHTML = items.length ? items.map(function (r, i) {
      var n = i + 1;
      return '' +
        '<div class="res-row" data-res="' + i + '">' +
          '<div class="res-row__head"><span class="field__index" aria-hidden="true">' + String(n).padStart(2, '0') + '</span>' +
          '<span class="res-row__label">Resource ' + n + '</span>' +
          '<button type="button" class="author-row__remove" data-remove-resource="' + i + '" aria-label="Remove resource ' + n + '">' + I.svg('x', { size: 15 }) + '</button></div>' +
          '<div class="field" data-field="resources.' + i + '.title">' +
            '<label class="field__label" for="f-resources-' + i + '-title">Title</label>' +
            '<input type="text" id="f-resources-' + i + '-title" data-path="resources.' + i + '.title" maxlength="' + cfg.limits.resourceTitle + '" placeholder="e.g. Group research presentation" autocomplete="off">' +
            '<div class="field__foot"><span class="field__error" role="alert"></span><span class="field__count">0 / ' + cfg.limits.resourceTitle + '</span></div>' +
          '</div>' +
          '<div class="field" data-field="resources.' + i + '.url">' +
            '<label class="field__label" for="f-resources-' + i + '-url">Link (URL)</label>' +
            '<input type="url" id="f-resources-' + i + '-url" data-path="resources.' + i + '.url" maxlength="' + cfg.limits.resourceUrl + '" placeholder="https://" autocomplete="off" spellcheck="false" inputmode="url">' +
            '<div class="field__foot"><span class="field__error" role="alert"></span></div>' +
          '</div>' +
        '</div>';
    }).join('') : '<p class="res-empty">No resources added. This section is optional and is left off the page when empty.</p>';
    list.querySelectorAll('input[data-path]').forEach(function (inp) {
      inp.value = S.getPath(inp.getAttribute('data-path')) || '';
      updateField(inp.getAttribute('data-path'));
    });
    var add = root.querySelector('#btn-add-resource');
    var full = items.length >= cfg.limits.maxResources;
    add.disabled = full;
    add.title = full ? 'Maximum of ' + cfg.limits.maxResources + ' resources' : '';
  }

  function onClick(e) {
    if (e.target.closest('#btn-remove-image')) {
      imageNotes = []; imageError = '';
      FC.media.clear();
      S.setImage(null);
      renderImage();
      return;
    }
    if (e.target.closest('#btn-add-resource')) {
      if (S.addResource()) {
        renderResources();
        var rows = root.querySelectorAll('#resources-list input');
        rows[rows.length - 2].focus();
      }
      return;
    }
    var rr = e.target.closest('[data-remove-resource]');
    if (rr) {
      S.removeResource(Number(rr.getAttribute('data-remove-resource')));
      touched = {};
      renderResources();
      root.querySelector('#btn-add-resource').focus();
      return;
    }
    if (e.target.closest('#btn-add-author')) {
      if (S.addAuthor()) {
        renderAuthors();
        var inputs = root.querySelectorAll('#authors-list input');
        inputs[inputs.length - 1].focus();
      }
      return;
    }
    var rm = e.target.closest('[data-remove-author]');
    if (rm) {
      var i = Number(rm.getAttribute('data-remove-author'));
      S.removeAuthor(i);
      renderAuthors();
      var all = root.querySelectorAll('#authors-list input');
      all[Math.min(i, all.length - 1)].focus();
    }
  }

  function build(el) {
    root = el;
    var html = '';
    ORDER.forEach(function (id, idx) {
      var body;
      PAGES.forEach(function (pg) {
        if (pg.sections[0] !== id) return;
        var info = cfg.pages[pg.page - 1];
        html += '<div class="fpage" id="form-page-' + pg.page + '"><span class="fpage__num">Page ' + pg.page + ' of ' + PAGES.length + '</span>' +
          '<span class="fpage__title">' + esc(info.title) + '</span></div>';
      });
      switch (id) {
        case 'domain': body = domainSection(); break;
        case 'date': body = dateSection(); break;
        case 'shortTerm': case 'mediumTerm': body = predictionSection(id); break;
        case 'workflow': body = workflowSection(); break;
        case 'consequence': body = textField({ path: 'consequence', max: cfg.limits.consequence, label: 'Your unintended consequence (1–2 sentences)', multiline: true, rows: 4 }); break;
        case 'advantage': body = advantageSection(); break;
        case 'education': body = textField({ path: 'education', max: cfg.limits.education, label: 'Your educational recommendation (2–3 sentences)', multiline: true, rows: 5 }); break;
        case 'authors': body = authorsSection(); break;
        case 'visual': body = visualSection(); break;
        case 'intent': body = textField({ path: 'creativeIntent', max: cfg.limits.creativeIntent, label: 'Your creative intent (1–2 sentences)', multiline: true, rows: 3,
          hint: 'Shown directly beneath your image.' }); break;
        case 'metaPrompt': body = textField({ path: 'metaPrompt', max: cfg.limits.metaPrompt, soft: true, label: 'Your complete final prompt', multiline: true, rows: 8,
          hint: 'Paste the prompt exactly as you used it. It is printed in full on page 2; nothing is cut off.', className: 'field--prompt' }); break;
        case 'platform': body = textField({ path: 'platform', max: cfg.limits.platform, label: 'Platform name', placeholder: cfg.sections.platform.placeholder }); break;
        case 'resources': body = resourcesSection(); break;
      }
      html += '<section class="fsec" id="sec-' + id + '" data-section="' + id + '" aria-labelledby="sec-' + id + '-t">' +
        sectionHead(id, idx + 1).replace('class="fsec__title"', 'class="fsec__title" id="sec-' + id + '-t"') +
        '<div class="fsec__body">' + body + '</div></section>';
    });
    root.innerHTML = html;
    renderAuthors();
    renderResources();
    bind();
    bindUpload();
  }

  /* ---------- Events ---------- */

  function bind() {
    root.addEventListener('input', onInput);
    root.addEventListener('change', onInput);
    root.addEventListener('click', onClick);
    root.addEventListener('submit', function (e) { e.preventDefault(); });
    /* Resource links are checked once the student leaves the field. */
    root.addEventListener('focusout', function (e) {
      var p = e.target.getAttribute && e.target.getAttribute('data-path');
      if (p && /^resources\./.test(p)) {
        var row = p.split('.')[1];
        touched['resources.' + row + '.title'] = touched['resources.' + row + '.url'] = true;
        S.requirements().forEach(function (r) { if (r.section === 'resources') markField(r.field); });
        markField('resources.' + row + '.title'); markField('resources.' + row + '.url');
      }
    });
  }

  function onInput(e) {
    var t = e.target;
    var path = t.getAttribute('data-path');
    if (!path) return;
    if (t.type === 'file') return;
    if (t.type === 'radio' && !t.checked) return;
    if (e.type === 'change' && t.tagName !== 'SELECT' && t.type !== 'radio') return;
    S.set(path, t.value);
    if (t.tagName === 'TEXTAREA') autogrow(t);
    updateField(path);
    if (path === 'domainKey') toggleCustom();
    if (path === 'capability') syncCapability();
  }

  function autogrow(t) {
    t.style.height = 'auto';
    t.style.height = (t.scrollHeight + 2) + 'px';
  }

  /* ---------- Sync state → fields ---------- */

  function populate() {
    var d = S.get();
    touched = {};
    imageNotes = []; imageError = '';
    renderAuthors();
    renderResources();
    renderImage();
    root.querySelectorAll('[data-path]').forEach(function (f) {
      var path = f.getAttribute('data-path');
      if (f.type === 'file') return;
      var val = S.getPath(path);
      if (f.type === 'radio') f.checked = (f.value === val);
      else f.value = val || '';
      if (f.tagName === 'TEXTAREA') autogrow(f);
      if (f.type !== 'radio') updateField(path);
    });
    toggleCustom();
    syncCapability();
    refreshStatus();
  }

  function toggleCustom() {
    var box = root.querySelector('.custom-domain');
    box.hidden = S.get().domainKey !== 'custom';
  }

  function syncCapability() {
    var id = S.get().capability;
    root.querySelectorAll('.capcard').forEach(function (c) {
      c.classList.toggle('is-selected', c.getAttribute('data-cap') === id);
    });
    updateField('capability');
  }

  function updateField(path) {
    var wrap = root.querySelector('[data-field="' + path + '"]');
    if (!wrap) return;
    var input = wrap.querySelector('[data-path]');
    var count = wrap.querySelector('.field__count');
    if (count && input) {
      var max = Number(input.getAttribute('maxlength') || input.getAttribute('data-max'));
      var len = input.value.length;
      count.textContent = len + ' / ' + max;
      count.classList.toggle('is-near', len >= max * 0.9 && len < max);
      count.classList.toggle('is-full', len >= max);
      count.classList.toggle('is-over', len > max);
    }
    markField(path);
  }

  function markField(path) {
    var wrap = root.querySelector('[data-field="' + path + '"]');
    if (!wrap) return;
    var req = S.requirements().filter(function (r) { return r.field === path; })[0];
    var over = req && req.over;
    var bad = (showErrors || touched[path] || over) && req && !req.ok;
    wrap.classList.toggle('is-missing', !!bad);
    var err = wrap.querySelector('.field__error');
    if (err) err.textContent = !bad ? '' : over ? req.label : (req.optional ? req.label.replace(/^Resource \d+: /, '').replace(/^./, function (c) { return c.toUpperCase(); }) : 'Required');
    var input = wrap.querySelector('[data-path]');
    if (input && input.type !== 'radio') input.setAttribute('aria-invalid', bad ? 'true' : 'false');
  }

  function refreshStatus() {
    var labels = { complete: 'Complete', partial: 'In progress', empty: 'Not started', auto: 'Automatic', optional: 'Optional' };
    ORDER.forEach(function (id) {
      var st = S.sectionStatus(id);
      var el = root.querySelector('[data-status-for="' + id + '"]');
      if (el) { el.className = 'fsec__status is-' + st; el.textContent = labels[st]; }
    });
    if (showErrors) S.requirements().forEach(function (r) { markField(r.field); });
    /* Clear stale resource messages once a row is fixed. */
    root.querySelectorAll('[data-field^="resources."]').forEach(function (w) { markField(w.getAttribute('data-field')); });
    var vd = document.getElementById('vision-date');
    if (vd) vd.textContent = S.getVisionDate().label;
  }

  function setShowErrors(v) {
    showErrors = v;
    S.requirements().forEach(function (r) { markField(r.field); });
  }

  function focusField(path) {
    var wrap = root.querySelector('[data-field="' + path + '"]');
    if (!wrap) return;
    wrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
    var input = path === 'image' ? wrap.querySelector('#upload-drop:not([hidden]), #btn-replace-image')
      : wrap.querySelector('textarea, input:not([type=radio]):not([type=file]), select, input[type=radio]');
    if (input) setTimeout(function () { input.focus({ preventScroll: true }); }, 350);
  }

  return { ORDER: ORDER, PAGES: PAGES, build: build, populate: populate, refreshStatus: refreshStatus, setShowErrors: setShowErrors, focusField: focusField };
})();
