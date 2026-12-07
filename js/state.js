/* ==========================================================================
   State — the single source of truth for a submission, plus derived values,
   validation, local draft saving and the structured submission record.
   ========================================================================== */
window.FC = window.FC || {};

FC.state = (function () {
  var cfg = FC.config;
  var listeners = [];
  var data = blank();
  var saveTimer = null;

  function blank() {
    return {
      domainKey: '',
      customDomain: '',
      customFamily: cfg.defaultCustomFamily,
      shortTerm: ['', '', ''],
      mediumTerm: ['', '', ''],
      workflow: { automate: '', augment: '', human: '' },
      consequence: '',
      capability: '',
      capabilityWhy: '',
      education: '',
      authors: [''],
      /* Page 2. The image itself lives in IndexedDB (see media.js); only its
         description is kept here. */
      image: null,
      creativeIntent: '',
      metaPrompt: '',
      platform: '',
      resources: []
    };
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* Merge stored or example data defensively so older drafts never break. */
  function normalise(src) {
    var b = blank();
    if (!src || typeof src !== 'object') return b;
    /* Authors: variable-length list. Older drafts stored a `contributors` string. */
    var authors = Array.isArray(src.authors)
      ? src.authors.filter(function (a) { return typeof a === 'string'; })
      : (typeof src.contributors === 'string' && src.contributors.trim()
          ? src.contributors.split(/\s*[,;\n]\s*/).filter(Boolean) : []);
    b.authors = authors.slice(0, cfg.limits.maxAuthors);
    if (!b.authors.length) b.authors = [''];

    if (Array.isArray(src.resources)) {
      b.resources = src.resources.filter(function (r) { return r && typeof r === 'object'; })
        .slice(0, cfg.limits.maxResources)
        .map(function (r) {
          return { title: typeof r.title === 'string' ? r.title : '', url: typeof r.url === 'string' ? r.url : '' };
        });
    }
    if (src.image && typeof src.image === 'object' && typeof src.image.name === 'string') {
      b.image = {
        name: src.image.name,
        type: String(src.image.type || ''),
        width: Number(src.image.width) || 0,
        height: Number(src.image.height) || 0,
        bytes: Number(src.image.bytes) || 0,
        resized: !!src.image.resized
      };
    }

    Object.keys(b).forEach(function (k) {
      if (k === 'authors' || k === 'resources' || k === 'image') return;
      if (k === 'workflow') {
        Object.keys(b.workflow).forEach(function (m) {
          if (src.workflow && typeof src.workflow[m] === 'string') b.workflow[m] = src.workflow[m];
        });
        return;
      }
      if (Array.isArray(b[k])) {
        b[k] = b[k].map(function (_, i) {
          return (Array.isArray(src[k]) && typeof src[k][i] === 'string') ? src[k][i] : '';
        });
      } else if (typeof src[k] === 'string') {
        b[k] = src[k];
      }
    });
    return b;
  }

  function get() { return data; }

  /* path: 'consequence', 'shortTerm.1' or 'workflow.automate' */
  function key(k) { return /^\d+$/.test(k) ? Number(k) : k; }

  /* Paths may be one to three parts deep: 'resources.0.url'. */
  function getPath(path) {
    var parts = path.split('.'), o = data;
    for (var i = 0; i < parts.length; i++) {
      if (o == null) return undefined;
      o = o[key(parts[i])];
    }
    return o;
  }

  function set(path, value) {
    var parts = path.split('.'), o = data;
    for (var i = 0; i < parts.length - 1; i++) o = o[key(parts[i])];
    o[key(parts[parts.length - 1])] = value;
    emit(path);
  }

  function setImage(meta) {
    data.image = meta || null;
    emit('image');
  }

  function replace(next) {
    data = normalise(next);
    emit('*');
  }

  function addAuthor() {
    if (data.authors.length >= cfg.limits.maxAuthors) return false;
    data.authors.push('');
    emit('authors');
    return true;
  }

  function removeAuthor(i) {
    if (data.authors.length <= 1) data.authors = [''];
    else data.authors.splice(i, 1);
    emit('authors');
  }

  function addResource() {
    if (data.resources.length >= cfg.limits.maxResources) return false;
    data.resources.push({ title: '', url: '' });
    emit('resources');
    return true;
  }

  function removeResource(i) {
    data.resources.splice(i, 1);
    emit('resources');
  }

  /* A web address the PDF can link to: http(s) only, with a real host. */
  function normaliseUrl(raw) {
    var s = (raw || '').trim();
    if (!s) return null;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'https://' + s;
    try {
      var u = new URL(s);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
      if (!/^[^.\s]+(\.[^.\s]+)+$/.test(u.hostname) && u.hostname !== 'localhost') return null;
      return u.href;
    } catch (e) { return null; }
  }

  /* Each resource row: 'empty' | 'ok' | 'needsTitle' | 'needsUrl' | 'badUrl' */
  function resourceState(r) {
    var t = r.title.trim(), u = r.url.trim();
    if (!t && !u) return 'empty';
    if (!u) return 'needsUrl';
    if (!normaliseUrl(u)) return 'badUrl';
    if (!t) return 'needsTitle';
    return 'ok';
  }

  /* Complete resources ready for the page and the JSON record. */
  function resourceList() {
    return data.resources.filter(function (r) { return resourceState(r) === 'ok'; })
      .map(function (r) { return { title: r.title.trim(), url: normaliseUrl(r.url) }; });
  }

  /* Trimmed, non-empty author names in entry order. */
  function authorList() {
    return data.authors.map(function (a) { return a.trim(); }).filter(Boolean);
  }

  function subscribe(fn) { listeners.push(fn); }
  function emit(path) { listeners.forEach(function (fn) { fn(path, data); }); }

  /* ---------- Derived values ---------- */

  function familyById(id) {
    for (var i = 0; i < cfg.families.length; i++) if (cfg.families[i].id === id) return cfg.families[i];
    return null;
  }

  function getDomain() {
    if (!data.domainKey) return null;
    if (data.domainKey === 'custom') {
      return {
        name: data.customDomain.trim(),
        family: familyById(data.customFamily) || familyById(cfg.defaultCustomFamily),
        custom: true
      };
    }
    var parts = data.domainKey.split('::');
    var fam = familyById(parts[0]);
    if (!fam) return null;
    return { name: parts[1], family: fam, custom: false };
  }

  function getCapability() {
    for (var i = 0; i < cfg.capabilities.length; i++) {
      if (cfg.capabilities[i].id === data.capability) return cfg.capabilities[i];
    }
    return null;
  }

  /* Month and year from the user's local date. */
  function getVisionDate(d) {
    d = d || new Date();
    var month = d.toLocaleString('en-US', { month: 'long' });
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    return {
      iso: d.getFullYear() + '-' + mm,
      label: (month + ' ' + d.getFullYear()).toUpperCase(),
      month: month,
      year: d.getFullYear()
    };
  }

  function hasContent() {
    var d = data;
    return !!(d.domainKey || d.customDomain.trim() || d.consequence.trim() || d.capability ||
      d.capabilityWhy.trim() || d.education.trim() || authorList().length ||
      d.shortTerm.some(function (s) { return s.trim(); }) ||
      Object.keys(d.workflow).some(function (m) { return d.workflow[m].trim(); }) ||
      d.mediumTerm.some(function (s) { return s.trim(); }) ||
      !!d.image || d.creativeIntent.trim() || d.metaPrompt.trim() || d.platform.trim() ||
      d.resources.some(function (r) { return r.title.trim() || r.url.trim(); }));
  }

  /* ---------- Validation & progress ---------- */

  /* Every required item, with the form section and field it belongs to. */
  function requirements() {
    var d = data;
    var filled = function (s) { return !!(s && s.trim()); };
    var reqs = [
      { section: 'domain', field: 'domainKey', label: 'Choose a professional domain', ok: !!d.domainKey }
    ];
    if (d.domainKey === 'custom') {
      reqs.push({ section: 'domain', field: 'customDomain', label: 'Name your custom domain', ok: filled(d.customDomain) });
    }
    ['First', 'Second', 'Third'].forEach(function (n, i) {
      reqs.push({ section: 'shortTerm', field: 'shortTerm.' + i, label: n + ' short-term development (' + cfg.horizons.shortTerm.label + ')', ok: filled(d.shortTerm[i]) });
    });
    ['First', 'Second', 'Third'].forEach(function (n, i) {
      reqs.push({ section: 'mediumTerm', field: 'mediumTerm.' + i, label: n + ' medium-term development (' + cfg.horizons.mediumTerm.label + ')', ok: filled(d.mediumTerm[i]) });
    });
    cfg.workflowModes.forEach(function (m) {
      reqs.push({ section: 'workflow', field: 'workflow.' + m.id, label: m.name + ': ' + m.tagline, ok: filled(d.workflow[m.id]) });
    });
    reqs.push({ section: 'consequence', field: 'consequence', label: 'The unintended consequence', ok: filled(d.consequence) });
    reqs.push({ section: 'advantage', field: 'capability', label: 'Select a human creative capability', ok: !!d.capability });
    reqs.push({ section: 'advantage', field: 'capabilityWhy', label: 'Explain why the capability will be valuable', ok: filled(d.capabilityWhy) });
    reqs.push({ section: 'education', field: 'education', label: 'Your educational recommendation', ok: filled(d.education) });
    reqs.push({ section: 'visual', field: 'image', label: 'Upload your image', ok: !!d.image });
    reqs.push({ section: 'intent', field: 'creativeIntent', label: 'Your creative intent', ok: filled(d.creativeIntent) });
    var promptOver = d.metaPrompt.length > cfg.limits.metaPrompt;
    reqs.push(promptOver
      ? { section: 'metaPrompt', field: 'metaPrompt', over: true, ok: false,
          label: 'Shorten your prompt to ' + cfg.limits.metaPrompt + ' characters (currently ' + d.metaPrompt.length + ') so it prints in full' }
      : { section: 'metaPrompt', field: 'metaPrompt', label: 'The final prompt used to generate your image', ok: filled(d.metaPrompt) });
    reqs.push({ section: 'platform', field: 'platform', label: 'The generative AI platform you used', ok: filled(d.platform) });
    /* Resources are optional, but a started row must be finished and valid. */
    d.resources.forEach(function (r, i) {
      var st = resourceState(r);
      if (st === 'empty' || st === 'ok') return;
      var n = 'Resource ' + (i + 1) + ': ';
      var map = {
        needsTitle: { field: 'resources.' + i + '.title', label: n + 'add a title' },
        needsUrl: { field: 'resources.' + i + '.url', label: n + 'add a link' },
        badUrl: { field: 'resources.' + i + '.url', label: n + 'enter a valid web address (https://…)' }
      }[st];
      reqs.push({ section: 'resources', field: map.field, label: map.label, ok: false, optional: true });
    });
    if (cfg.authorsRequired) {
      reqs.push({ section: 'authors', field: 'authors.0', label: 'Add at least one author', ok: authorList().length > 0 });
    }
    return reqs;
  }

  function missing() { return requirements().filter(function (r) { return !r.ok; }); }

  function progress() {
    var r = requirements().filter(function (x) { return !x.optional; });
    var done = r.filter(function (x) { return x.ok; }).length;
    return { done: done, total: r.length, ratio: r.length ? done / r.length : 0 };
  }

  /* 'complete' | 'partial' | 'empty' | 'auto' | 'optional' */
  function sectionStatus(id) {
    if (id === 'date') return 'auto';
    if (id === 'authors' && !cfg.authorsRequired) return authorList().length ? 'complete' : 'optional';
    if (id === 'resources') {
      var bad = requirements().some(function (x) { return x.section === 'resources' && !x.ok; });
      if (bad) return 'partial';
      return resourceList().length ? 'complete' : 'optional';
    }
    var r = requirements().filter(function (x) { return x.section === id; });
    var ok = r.filter(function (x) { return x.ok; }).length;
    if (ok === r.length) return 'complete';
    return ok === 0 ? 'empty' : 'partial';
  }

  /* ---------- Local draft storage ---------- */

  function save() {
    try {
      localStorage.setItem(cfg.storageKey, JSON.stringify({ savedAt: new Date().toISOString(), data: data }));
      return new Date();
    } catch (e) { return null; }
  }

  function saveSoon(cb) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { var t = save(); if (cb) cb(t); }, 400);
  }

  function load() {
    try {
      var raw = localStorage.getItem(cfg.storageKey);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      data = normalise(parsed.data);
      return parsed.savedAt ? new Date(parsed.savedAt) : new Date();
    } catch (e) { return null; }
  }

  function clearSaved() {
    try { localStorage.removeItem(cfg.storageKey); } catch (e) { /* ignore */ }
  }

  /* ---------- Structured submission record (used by JSON export) ---------- */

  function toSubmission() {
    var dom = getDomain();
    var cap = getCapability();
    var vd = getVisionDate();
    var clean = function (s) { return (s || '').trim(); };
    return {
      schema: 'future-creative-journal/submission',
      schemaVersion: cfg.schemaVersion,
      appVersion: cfg.appVersion,
      course: cfg.publication.course + ': ' + cfg.publication.courseTitle,
      institution: cfg.publication.institution,
      submissionDate: new Date().toISOString(),
      visionDate: { yearMonth: vd.iso, label: vd.label },
      timeHorizons: { shortTerm: cfg.horizons.shortTerm.label, mediumTerm: cfg.horizons.mediumTerm.label },
      domain: {
        familyId: dom ? dom.family.id : null,
        family: dom ? dom.family.name : null,
        familyColor: dom ? dom.family.color : null,
        name: dom ? dom.name : null,
        isCustom: dom ? dom.custom : false
      },
      shortTermPredictions: data.shortTerm.map(clean),
      mediumTermPredictions: data.mediumTerm.map(clean),
      futureCreativeWorkflow: {
        automate: clean(data.workflow.automate),
        augment: clean(data.workflow.augment),
        exclusivelyHuman: clean(data.workflow.human)
      },
      unintendedConsequence: clean(data.consequence),
      humanCapability: {
        id: cap ? cap.id : null,
        name: cap ? cap.name : null,
        explanation: clean(data.capabilityWhy)
      },
      educationalRecommendation: clean(data.education),
      authors: authorList(),
      visualizingTheFuture: {
        image: data.image ? {
          fileName: data.image.name,
          mimeType: data.image.type,
          widthPx: data.image.width,
          heightPx: data.image.height,
          aspectRatio: data.image.height ? Math.round(data.image.width / data.image.height * 1000) / 1000 : null,
          note: 'The image file itself is included in the PDF, not in this JSON record.'
        } : null,
        creativeIntent: clean(data.creativeIntent),
        metaPrompt: clean(data.metaPrompt),
        generativeAiPlatform: clean(data.platform)
      },
      projectResources: resourceList()
    };
  }

  /* File-name stem: FutureCreative_YYYY-MM_Domain */
  function fileStem() {
    var dom = getDomain();
    var name = dom && dom.name ? dom.name : 'Domain';
    var slug = name.replace(/&/g, 'and').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return 'FutureCreative_' + getVisionDate().iso + '_' + (slug || 'Domain');
  }

  return {
    blank: blank, get: get, getPath: getPath, set: set, replace: replace, subscribe: subscribe, clone: clone,
    addAuthor: addAuthor, removeAuthor: removeAuthor, authorList: authorList,
    addResource: addResource, removeResource: removeResource, resourceList: resourceList,
    resourceState: resourceState, normaliseUrl: normaliseUrl, setImage: setImage,
    getDomain: getDomain, getCapability: getCapability, getVisionDate: getVisionDate,
    familyById: familyById, hasContent: hasContent,
    requirements: requirements, missing: missing, progress: progress, sectionStatus: sectionStatus,
    save: save, saveSoon: saveSoon, load: load, clearSaved: clearSaved,
    toSubmission: toSubmission, fileStem: fileStem
  };
})();
