/* ==========================================================================
   UI helpers — accessible confirmation dialog, missing-fields dialog, toasts.
   ========================================================================== */
window.FC = window.FC || {};

FC.ui = (function () {
  var I = FC.icons;
  var dlg, toastEl, toastTimer;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function init() {
    dlg = document.getElementById('dialog');
    toastEl = document.getElementById('toast');
  }

  /* Opens the dialog; resolves with the value of the button pressed. */
  function open(html) {
    return new Promise(function (resolve) {
      dlg.innerHTML = html;
      var done = function (v) { dlg.close(); resolve(v); };
      dlg.querySelectorAll('[data-value]').forEach(function (b) {
        b.addEventListener('click', function () { done(b.getAttribute('data-value')); });
      });
      dlg.addEventListener('cancel', function onCancel(e) {
        e.preventDefault(); dlg.removeEventListener('cancel', onCancel); done('cancel');
      });
      dlg.showModal();
      var focus = dlg.querySelector('[data-autofocus]') || dlg.querySelector('button');
      if (focus) focus.focus();
    });
  }

  function confirm(o) {
    return open(
      '<div class="dialog__body">' +
        '<h2 class="dialog__title">' + esc(o.title) + '</h2>' +
        '<p class="dialog__text">' + esc(o.message) + '</p>' +
      '</div>' +
      '<div class="dialog__actions">' +
        '<button type="button" class="btn btn--ghost" data-value="cancel" data-autofocus>' + esc(o.cancelLabel || 'Cancel') + '</button>' +
        '<button type="button" class="btn ' + (o.danger ? 'btn--danger' : 'btn--primary') + '" data-value="ok">' + esc(o.confirmLabel || 'Continue') + '</button>' +
      '</div>'
    ).then(function (v) { return v === 'ok'; });
  }

  /* Lists missing required fields; resolves with the field path chosen, or null. */
  function missing(items, intro) {
    var rows = items.map(function (r) {
      return '<li><button type="button" class="missing__item" data-value="' + esc(r.field) + '">' +
        I.svg('alert', { size: 15 }) + '<span>' + esc(r.label) + '</span></button></li>';
    }).join('');
    return open(
      '<div class="dialog__body">' +
        '<h2 class="dialog__title">A few sections still need your input</h2>' +
        '<p class="dialog__text">' + esc(intro) + '</p>' +
        '<ul class="missing">' + rows + '</ul>' +
      '</div>' +
      '<div class="dialog__actions">' +
        '<button type="button" class="btn btn--primary" data-value="cancel" data-autofocus>Keep writing</button>' +
      '</div>'
    ).then(function (v) { return v === 'cancel' ? null : v; });
  }

  /* General dialog: o.title, o.html (trusted markup built by the app), o.actions. */
  function dialog(o) {
    return open(
      '<div class="dialog__body">' +
        '<h2 class="dialog__title">' + esc(o.title) + '</h2>' + o.html +
      '</div>' +
      '<div class="dialog__actions">' + o.actions.map(function (a, i) {
        return '<button type="button" class="btn ' + (a.primary ? 'btn--primary' : 'btn--ghost') + '" data-value="' + esc(a.value) + '"' +
          (a.primary ? ' data-autofocus' : '') + '>' + esc(a.label) + '</button>';
      }).join('') + '</div>'
    );
  }

  function toast(message, tone) {
    toastEl.innerHTML = I.svg(tone === 'warn' ? 'alert' : 'check', { size: 16 }) + '<span>' + esc(message) + '</span>';
    toastEl.className = 'toast is-visible' + (tone ? ' toast--' + tone : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.className = 'toast'; }, 4200);
  }

  return { init: init, confirm: confirm, missing: missing, dialog: dialog, toast: toast, esc: esc };
})();
