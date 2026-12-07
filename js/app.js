/* ==========================================================================
   App — wires state, form, preview, progress and actions together.
   ========================================================================== */
(function () {
  var cfg = FC.config, S = FC.state, F = FC.form, P = FC.preview, U = FC.ui, X = FC.exporter, I = FC.icons;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- Static text from config ---------- */
  function fillIntro() {
    $('intro-eyebrow').textContent = cfg.intro.eyebrow;
    $('intro-text').textContent = cfg.intro.text;
    $('intro-question').textContent = cfg.intro.question;
    document.querySelectorAll('[data-icon]').forEach(function (el) {
      el.insertAdjacentHTML('afterbegin', I.svg(el.getAttribute('data-icon'), { size: 16 }));
    });
  }

  /* ---------- Progress indicator & section navigation ---------- */
  function buildNav() {
    var nav = $('section-nav');
    var n = 0;
    nav.innerHTML = F.PAGES.map(function (pg) {
      return '<div class="snav__group snav__group--p' + pg.page + '">' +
        '<a href="#form-page-' + pg.page + '" class="snav__page" data-nav-page="' + pg.page + '">Page ' + pg.page + '</a>' +
        '<div class="snav__items">' + pg.sections.map(function (id) {
          n++;
          return '<a href="#sec-' + id + '" class="snav__item" data-nav="' + id + '">' +
            '<span class="snav__dot" aria-hidden="true"></span>' +
            '<span class="snav__num">' + String(n).padStart(2, '0') + '</span>' +
            '<span class="snav__name">' + cfg.sections[id].title + '</span></a>';
        }).join('') + '</div></div>';
    }).join('');
    nav.addEventListener('click', function (e) {
      var pg = e.target.closest('a[data-nav-page]');
      if (pg) {
        e.preventDefault();
        $('form-page-' + pg.getAttribute('data-nav-page')).scrollIntoView({ behavior: 'smooth', block: 'start' });
        P.showPage(Number(pg.getAttribute('data-nav-page')));
        return;
      }
      var a = e.target.closest('a[data-nav]');
      if (!a) return;
      e.preventDefault();
      $('sec-' + a.getAttribute('data-nav')).scrollIntoView({ behavior: 'smooth', block: 'start' });
      P.showPage(F.PAGES[1].sections.indexOf(a.getAttribute('data-nav')) !== -1 ? 2 : 1);
    });
  }

  function refreshProgress() {
    var p = S.progress();
    $('progress-count').textContent = p.done + ' of ' + p.total;
    $('progress-fill').style.width = Math.round(p.ratio * 100) + '%';
    $('progress').setAttribute('aria-valuenow', String(Math.round(p.ratio * 100)));
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      var st = S.sectionStatus(a.getAttribute('data-nav'));
      a.className = 'snav__item is-' + st;
      a.title = cfg.sections[a.getAttribute('data-nav')].title + ' — ' +
        ({ complete: 'complete', partial: 'in progress', empty: 'not started', auto: 'automatic', optional: 'optional' })[st];
    });
  }

  /* ---------- Saving status ---------- */
  function showSaved(date) {
    var el = $('save-status');
    if (!date) { el.textContent = 'Local saving unavailable'; return; }
    el.textContent = 'Draft saved on this device · ' +
      date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  /* ---------- Actions ---------- */
  function loadExample() {
    var go = S.hasContent()
      ? U.confirm({ title: 'Replace your current responses?', message: 'Loading the illustrative example will replace everything currently entered in the form. Your responses cannot be recovered afterwards.', confirmLabel: 'Replace with example', danger: true })
      : Promise.resolve(true);
    go.then(function (ok) {
      if (!ok) return;
      var ex = S.clone(cfg.example);
      var imgPath = ex.exampleImage;
      delete ex.exampleImage;
      S.replace(ex);
      F.setShowErrors(false);
      F.populate();
      FC.media.loadFromUrl(imgPath, 'example-visual.svg').then(function (meta) {
        S.setImage(meta);
        F.populate();
      }, function () {
        FC.media.clear();
        U.toast('The example image could not be loaded. Upload any image to try page 2.');
      });
      U.toast('Illustrative example loaded. Edit any field to see the pages update.');
    });
  }

  function resetForm() {
    if (!S.hasContent()) { U.toast('The form is already empty.'); return; }
    U.confirm({ title: 'Reset the form?', message: 'This clears every response and the draft saved on this device. This cannot be undone.', confirmLabel: 'Reset form', danger: true })
      .then(function (ok) {
        if (!ok) return;
        S.replace(S.blank());
        S.clearSaved();
        FC.media.clear();
        F.setShowErrors(false);
        F.populate();
        $('save-status').textContent = 'Form cleared';
        U.toast('The form has been reset.');
      });
  }

  function requireComplete(action) {
    var miss = S.missing();
    if (!miss.length) return Promise.resolve(true);
    F.setShowErrors(true);
    return U.missing(miss, 'Complete the following before you ' + action + '. Select an item to go straight to it.')
      .then(function (field) { if (field) { showView('form'); F.focusField(field); } return false; });
  }

  /* Text that does not fit would be clipped in print, so stop and say where. */
  function requireFit() {
    P.render();
    var bad = P.checkOverflow();
    if (!bad.length) return Promise.resolve(true);
    return U.dialog({
      title: 'Some text does not fit page ' + bad.join(' and '),
      html: '<p class="dialog__text">Shorten the longest responses on that page until the warning above the preview disappears, then try again. Nothing is cut off automatically.</p>',
      actions: [{ value: 'ok', label: 'Keep editing', primary: true }]
    }).then(function () { P.setPage(bad[0]); return false; });
  }

  function generatePdf() {
    var name = X.pdfFileName();
    requireComplete('generate your PDF').then(function (ok) {
      if (!ok) return false;
      return requireFit();
    }).then(function (ok) {
      if (!ok) return null;
      return U.dialog({
        title: 'Save your two-page PDF',
        html: '<p class="dialog__text">Your browser’s print window opens next. Both pages of your contribution are included.</p>' +
          '<ol class="pdf-steps">' +
            '<li>Set <b>Destination</b> (or the PDF menu) to <b>Save as PDF</b>.</li>' +
            '<li>Check that <b>Paper size</b> is <b>Letter</b> and <b>Margins</b> are <b>None</b> or <b>Default</b>.</li>' +
            '<li>If colors or the image are missing, turn on <b>Background graphics</b>.</li>' +
            '<li>Save the file as <code>' + U.esc(name) + '</code>.</li>' +
          '</ol>' +
          '<p class="dialog__text dialog__text--small">The PDF is created on this device. Nothing is uploaded.</p>',
        actions: [{ value: 'cancel', label: 'Cancel' }, { value: 'print', label: 'Open print window', primary: true }]
      });
    }).then(function (v) {
      if (v !== 'print') return;
      X.generatePdf().then(function (r) {
        U.dialog({
          title: 'Your contribution is ready',
          html: '<p class="dialog__text">Your contribution to <i>The Future Creative: A Living Journal</i> is ready. ' +
            'Review your PDF to confirm both pages look as expected and that each resource link opens, then submit it as your instructor directs.</p>' +
            '<p class="dialog__text dialog__text--small">Suggested file name: <code>' + U.esc(r.fileName) + '</code>. ' +
            'If you closed the print window without saving, select Generate PDF again.</p>',
          actions: [{ value: 'ok', label: 'Done', primary: true }]
        });
      });
    });
  }

  function exportJson() {
    requireComplete('export your submission data').then(function (ok) {
      if (!ok) return;
      X.exportJson().then(function (r) {
        U.toast('Downloaded ' + r.fileName + '. It stays on your device unless you choose to share it.');
      });
    });
  }

  /* ---------- Mobile view switch ---------- */
  function showView(v) {
    document.body.setAttribute('data-view', v);
    document.querySelectorAll('[data-view-btn]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-view-btn') === v));
    });
    if (v === 'preview') P.fit();
  }

  /* ---------- Boot ---------- */
  function boot() {
    U.init();
    fillIntro();
    var restored = S.load();
    F.build($('journal-form'));
    buildNav();
    P.init({ page: $('publication'), page2: $('publication-2'), pages: $('pubs'), pageSwitch: $('page-switch'),
      scaler: $('page-scaler'), stage: $('preview-stage'), warn: $('overflow-warning') });
    F.populate();
    refreshProgress();
    P.render();
    if (restored && S.hasContent()) {
      showSaved(restored);
      U.toast('Welcome back. Your saved draft has been restored.');
    }
    /* Bring back the uploaded image from this browser's IndexedDB. */
    FC.media.restore().then(function (found) {
      var d = S.get();
      if (!found && d.image) {
        S.setImage(null);
        U.toast('Your saved image could not be found in this browser. Please upload it again.');
      } else if (found && !d.image) {
        FC.media.clear();
      }
      F.populate();
      P.render();
    });

    S.subscribe(function (path) {
      P.render();
      F.refreshStatus();
      refreshProgress();
      if (S.hasContent()) S.saveSoon(showSaved);
      else S.clearSaved();
      /* Follow the student: page 2 fields bring page 2 into view. */
      var top = String(path).split('.')[0];
      var map = { image: 'visual', creativeIntent: 'intent', metaPrompt: 'metaPrompt', platform: 'platform', resources: 'resources' };
      if (map[top]) P.showPage(2);
      else if (top !== '*' && top !== 'authors') P.showPage(1);
    });
    FC.media.onChange(function () { P.render(); });

    $('btn-example').addEventListener('click', loadExample);
    $('btn-reset').addEventListener('click', resetForm);
    $('btn-pdf').addEventListener('click', generatePdf);
    $('btn-json').addEventListener('click', exportJson);
    $('btn-zoom').addEventListener('click', function () {
      var m = P.toggleZoom();
      $('btn-zoom-label').textContent = m === 'page' ? 'Fit width' : 'Whole page';
    });
    document.querySelectorAll('[data-view-btn]').forEach(function (b) {
      b.addEventListener('click', function () { showView(b.getAttribute('data-view-btn')); });
    });
    showView('form');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
