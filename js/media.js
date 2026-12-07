/* ==========================================================================
   Media — the uploaded "Visualizing the Future" image.
   Everything happens inside this browser: the file is read, checked and (if
   very large) resized with a canvas, then kept in IndexedDB so it is still
   there when a student returns. Nothing is uploaded anywhere.
   ========================================================================== */
window.FC = window.FC || {};

FC.media = (function () {
  var cfg = FC.config;
  var DB = 'futureCreative.media';
  var STORE = 'images';
  var KEY = 'visual';
  var currentUrl = null;   /* object URL for the image on display */
  var listeners = [];

  /* ---------- IndexedDB (tiny promise wrapper) ---------- */

  function open() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error('IndexedDB unavailable')); return; }
      var req = indexedDB.open(DB, 1);
      req.onupgradeneeded = function () { req.result.createObjectStore(STORE); };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function tx(mode, fn) {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        var t = db.transaction(STORE, mode);
        var store = t.objectStore(STORE);
        var out = fn(store);
        t.oncomplete = function () { db.close(); resolve(out && out.result); };
        t.onerror = function () { db.close(); reject(t.error); };
        t.onabort = function () { db.close(); reject(t.error); };
      });
    });
  }

  function put(blob) { return tx('readwrite', function (s) { return s.put(blob, KEY); }); }
  function read() { return tx('readonly', function (s) { return s.get(KEY); }); }
  function remove() { return tx('readwrite', function (s) { return s.delete(KEY); }); }

  /* ---------- Display ---------- */

  function setDisplay(blob) {
    if (currentUrl) URL.revokeObjectURL(currentUrl);
    currentUrl = blob ? URL.createObjectURL(blob) : null;
    listeners.forEach(function (fn) { fn(currentUrl); });
  }

  function url() { return currentUrl; }
  function onChange(fn) { listeners.push(fn); }

  /* ---------- Processing ---------- */

  function decode(blob) {
    return new Promise(function (resolve, reject) {
      var u = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function () { resolve({ img: img, url: u }); };
      img.onerror = function () { URL.revokeObjectURL(u); reject(new Error('decode')); };
      img.src = u;
    });
  }

  /* Downscale only when wider than maxStoredWidth. Aspect ratio is always kept. */
  function shrink(img, type) {
    var max = cfg.image.maxStoredWidth;
    var w = img.naturalWidth, h = img.naturalHeight;
    if (w <= max) return Promise.resolve(null);
    var nw = max, nh = Math.round(h * max / w);
    var c = document.createElement('canvas');
    c.width = nw; c.height = nh;
    var ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, nw, nh);
    var outType = type === 'image/png' ? 'image/png' : 'image/jpeg';
    return new Promise(function (resolve) {
      c.toBlob(function (b) { resolve(b ? { blob: b, width: nw, height: nh } : null); }, outType, 0.92);
    });
  }

  /* Returns { meta, warnings[] } or throws Error(message for the student). */
  function accept(file) {
    var okType = cfg.image.accept.indexOf(file.type) !== -1 ||
      /\.(jpe?g|png|webp)$/i.test(file.name || '');
    if (!okType) return Promise.reject(new Error('Please choose a ' + cfg.image.acceptLabel + ' image.'));
    if (file.size > cfg.image.maxFileMB * 1024 * 1024) {
      return Promise.reject(new Error('That file is larger than ' + cfg.image.maxFileMB + ' MB. Please export a smaller version.'));
    }
    return decode(file).catch(function () {
      throw new Error('This browser could not open that image. Try saving it as JPG or PNG.');
    }).then(function (d) {
      var img = d.img;
      var w = img.naturalWidth, h = img.naturalHeight;
      return shrink(img, file.type).then(function (small) {
        URL.revokeObjectURL(d.url);
        var blob = small ? small.blob : file;
        var meta = {
          name: file.name || 'image',
          type: blob.type || file.type,
          width: small ? small.width : w,
          height: small ? small.height : h,
          bytes: blob.size,
          resized: !!small
        };
        return put(blob).then(function () {
          setDisplay(blob);
          return { meta: meta, warnings: check(w, h) };
        }, function () {
          /* Storage refused (private mode, quota): still show it for this visit. */
          setDisplay(blob);
          var warn = check(w, h);
          warn.push('This browser could not save the image for later. Keep the original file and upload it again if you come back.');
          return { meta: meta, warnings: warn };
        });
      });
    });
  }

  /* Advice for the student; never blocks the upload. */
  function check(w, h) {
    var out = [];
    if (w < cfg.image.recommendedMinWidth) {
      out.push('Your image is ' + w + ' px wide. At least ' + cfg.image.recommendedMinWidth + ' px is recommended so it prints sharply.');
    }
    if (h > w) {
      out.push('Your image is portrait. It will be shown in full, but a landscape image (16:9 or 4:3) fills the page better.');
    }
    return out;
  }

  function warningsFor(meta) { return meta ? check(meta.width, meta.height) : []; }

  /* Load the bundled example artwork into storage, like a student upload. */
  function loadFromUrl(path, name) {
    return fetch(path).then(function (r) {
      if (!r.ok) throw new Error('missing');
      return r.blob();
    }).then(function (blob) {
      return decode(blob).then(function (d) {
        /* SVGs may report no intrinsic size; fall back to 16:9. */
        var w = d.img.naturalWidth || 1600, h = d.img.naturalHeight || 900;
        URL.revokeObjectURL(d.url);
        var meta = { name: name, type: blob.type || 'image/svg+xml', width: w, height: h, bytes: blob.size, resized: false };
        return put(blob).catch(function () {}).then(function () { setDisplay(blob); return meta; });
      });
    });
  }

  /* On start-up: show the saved image, if any. Resolves true when found. */
  function restore() {
    return read().then(function (blob) {
      if (blob) { setDisplay(blob); return true; }
      setDisplay(null);
      return false;
    }, function () { setDisplay(null); return false; });
  }

  function clear() {
    setDisplay(null);
    return remove().catch(function () {});
  }

  return {
    accept: accept, restore: restore, clear: clear, loadFromUrl: loadFromUrl,
    url: url, onChange: onChange, warningsFor: warningsFor
  };
})();
