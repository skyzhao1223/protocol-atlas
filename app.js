(function () {
  'use strict';

  var DATA = window.PROTOCOL_ATLAS_DATA;
  var ALL = DATA.protocols;
  var CATEGORIES = DATA.categories;
  var I18N = DATA.i18n;
  var LOCALES = (I18N && I18N.locales) || [{ code: 'zh', name: '中文', htmlLang: 'zh-CN' }];
  var FALLBACK_LOCALE = (I18N && I18N.fallbackLocale) || 'en';
  var DEFAULT_LOCALE = (I18N && I18N.defaultLocale) || 'zh';

  function isLocale(code) {
    return LOCALES.some(function (l) { return l.code === code; });
  }

  var state = {
    query: '',
    category: '',
    family: '',
    layer: '',
    transport: '',
    status: '',
    sort: 'default',
    view: 'category',
    model: 'osi',
    locale: DEFAULT_LOCALE,
    localeMode: 'auto',
    expandedLayers: {},
    collapsedGroups: {},
    groupKeys: []
  };

  var currentDrawerId = null;

  var el = {
    search: document.getElementById('search'),
    categoryFilters: document.getElementById('categoryFilters'),
    familyFilter: document.getElementById('familyFilter'),
    layerView: document.getElementById('layerView'),
    layerStack: document.getElementById('layerStack'),
    layerFilter: document.getElementById('layerFilter'),
    transportFilter: document.getElementById('transportFilter'),
    statusFilter: document.getElementById('statusFilter'),
    sortBy: document.getElementById('sortBy'),
    resultCount: document.getElementById('resultCount'),
    clearFilters: document.getElementById('clearFilters'),
    copyLink: document.getElementById('copyLink'),
    densityToggle: document.getElementById('densityToggle'),
    headerRepoLink: document.getElementById('headerRepoLink'),
    footerIssues: document.getElementById('footerIssues'),
    emptyReport: document.getElementById('emptyReport'),
    backTop: document.getElementById('backTop'),
    footerLicenseCode: document.getElementById('footerLicenseCode'),
    footerLicenseData: document.getElementById('footerLicenseData'),
    grid: document.getElementById('grid'),
    empty: document.getElementById('empty'),
    drawer: document.getElementById('drawer'),
    drawerBody: document.getElementById('drawerBody'),
    closeDrawer: document.getElementById('closeDrawer'),
    scrim: document.getElementById('scrim'),
    toast: document.getElementById('toast'),
    themeToggle: document.getElementById('themeToggle'),
    langSelect: document.getElementById('langSelect'),
    versionTag: document.getElementById('versionTag'),
    statProtocols: document.getElementById('statProtocols'),
    statCategories: document.getElementById('statCategories'),
    statFamilies: document.getElementById('statFamilies'),
    footerRepo: document.getElementById('footerRepo'),
    toggleGroups: document.getElementById('toggleGroups')
  };

  var OSI_LAYERS = [
    { id: 'L7', num: '7', name: '应用层', en: 'Application', color: '#ef4444', filterLayer: 'L7', desc: '为应用程序提供网络服务：HTTP、SMTP、DNS、MQTT。' },
    { id: 'L6', num: '6', name: '表示层', en: 'Presentation', color: '#f97316', filterLayer: 'L6', desc: '数据表示、加密与压缩：TLS、X.509、MIME、编解码。' },
    { id: 'L5', num: '5', name: '会话层', en: 'Session', color: '#eab308', filterLayer: 'L5', desc: '会话建立、维持与终止：IKEv2、SOCKS5、NAS。' },
    { id: 'L4', num: '4', name: '传输层', en: 'Transport', color: '#84cc16', filterLayer: 'L4', desc: '端到端可靠或低延迟传输：TCP、UDP、QUIC、SCTP。' },
    { id: 'L3', num: '3', name: '网络层', en: 'Network', color: '#10b981', filterLayer: 'L3', desc: '寻址、分组与路由：IP、ICMP、BGP、OSPF、IPsec。' },
    { id: 'L2', num: '2', name: '数据链路层', en: 'Data Link', color: '#06b6d4', filterLayer: 'L2', desc: '成帧与介质访问：以太网、VLAN、Wi-Fi、PPP、MACsec。' },
    { id: 'L1', num: '1', name: '物理层', en: 'Physical', color: '#6366f1', filterLayer: 'L1', desc: '电气、机械与信号：UART、RS-485、USB、HDMI、CAN。' }
  ];

  var TCPIP_LAYERS = [
    { id: 'app', num: '4', name: '应用层', en: 'Application', color: '#ef4444', filterLayer: 'L7', match: ['L7', 'L6', 'L5'], desc: '把 OSI 上三层合并，承载 HTTP、DNS、SMTP、MQTT 等。' },
    { id: 'transport', num: '3', name: '传输层', en: 'Transport', color: '#84cc16', filterLayer: 'L4', match: ['L4'], desc: 'TCP、UDP、QUIC 与 SCTP，负责主机间通信。' },
    { id: 'internet', num: '2', name: '网际层', en: 'Internet', color: '#10b981', filterLayer: 'L3', match: ['L3'], desc: 'IP、ICMP、BGP、OSPF，负责寻址与路由。' },
    { id: 'link', num: '1', name: '链路层', en: 'Link', color: '#06b6d4', filterLayer: 'L2', match: ['L2', 'L1'], desc: '合并 OSI 物理层与数据链路层：以太网、Wi-Fi、ARP。' }
  ];

  function layersOf(p) {
    if (p.layer === '—') return ['L6'];
    var out = [];
    (p.layer.match(/L[1-7]/g) || []).forEach(function (l) {
      if (out.indexOf(l) === -1) out.push(l);
    });
    return out;
  }

  function modelLayersOf(p, model) {
    var raw = layersOf(p);
    if (model === 'osi') return raw;
    var out = [];
    TCPIP_LAYERS.forEach(function (layer) {
      if (layer.match.some(function (x) { return raw.indexOf(x) !== -1; })) out.push(layer.id);
    });
    return out;
  }

  var lastFocused = null;
  var toastTimer = null;
  var density = 'compact';

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function uiString(key) {
    var order = [state.locale, FALLBACK_LOCALE, DEFAULT_LOCALE];
    for (var i = 0; i < order.length; i++) {
      var pack = I18N && I18N.ui ? I18N.ui[order[i]] : null;
      if (pack && typeof pack[key] === 'string') return pack[key];
    }
    return key;
  }

  function t(key, vars) {
    var value = uiString(key);
    if (!vars) return value;
    return value.replace(/\{(\w+)\}/g, function (match, name) {
      return vars[name] === undefined || vars[name] === null ? match : String(vars[name]);
    });
  }

  function locPick(map, fallback) {
    if (!map) return fallback;
    return map[state.locale] || map[FALLBACK_LOCALE] || fallback;
  }

  function localeName(code) {
    var hit = LOCALES.filter(function (l) { return l.code === code; })[0];
    return hit ? hit.name : code;
  }

  function categoryLabel(key) {
    var cat = CATEGORIES[key];
    if (!cat) return key;
    return locPick(I18N.categories && I18N.categories[key], cat.label);
  }

  function categoryShort(key) {
    var cat = CATEGORIES[key];
    if (!cat) return key;
    return locPick(I18N.categoryShorts && I18N.categoryShorts[key], cat.short);
  }

  function familyLabel(fid) {
    var fam = DATA.families[fid];
    if (!fam) return fid;
    var pack = I18N.families && I18N.families[fid];
    if (state.locale === 'zh') return (pack && pack.zh) || fam.label;
    return locPick(pack, fam.label);
  }

  function familyDesc(fid) {
    var fam = DATA.families[fid];
    if (!fam) return '';
    var pack = I18N.familyDescs && I18N.familyDescs[fid];
    if (state.locale === 'zh') return (pack && pack.zh) || fam.desc;
    return locPick(pack, fam.desc);
  }

  function layerName(layer) {
    return state.locale === 'zh' ? layer.name : layer.en;
  }

  function layerDesc(layer) {
    if (state.locale === 'zh') return layer.desc;
    var override = I18N.layerDescs && I18N.layerDescs[layer.id];
    return locPick(override, layer.desc);
  }

  function summaryOf(p) {
    if (p.summaryI18n && p.summaryI18n[state.locale]) return p.summaryI18n[state.locale];
    if (state.locale === 'zh') return p.summary;
    return p.summaryEn || p.summary;
  }

  function summaryIsFallback(p) {
    if (state.locale === 'zh') return false;
    if (p.summaryI18n && p.summaryI18n[state.locale]) return false;
    var meta = LOCALES.filter(function (l) { return l.code === state.locale; })[0];
    var content = (meta && meta.contentLocale) || state.locale;
    return state.locale !== content;
  }

  function specTarget() {
    try { return window.self !== window.top ? '_self' : '_blank'; } catch (err) { return '_blank'; }
  }

  function specRel() {
    return specTarget() === '_blank' ? ' rel="noopener noreferrer"' : '';
  }

  function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function highlight(text, query) {
    var safe = escapeHtml(text);
    var q = query.trim();
    if (!q) return safe;
    try {
      return safe.replace(new RegExp('(' + escapeRegExp(escapeHtml(q)) + ')', 'ig'), '<mark>$1</mark>');
    } catch (err) {
      return safe;
    }
  }

  function toast(message) {
    el.toast.textContent = message;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.toast.classList.remove('show');
    }, 1800);
  }

  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem('protocol-atlas-theme'); } catch (err) {}
    if (!saved && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) saved = 'dark';
    applyTheme(saved === 'dark' ? 'dark' : 'light');
  }

  function densityLabel() {
    return t(density === 'compact' ? 'action.comfortable' : 'action.compact');
  }

  function applyDensity(mode) {
    density = mode;
    document.documentElement.setAttribute('data-density', mode);
    try { localStorage.setItem('protocol-atlas-density', mode); } catch (err) {}
    if (el.densityToggle) el.densityToggle.textContent = densityLabel();
  }

  function initDensity() {
    var saved = null;
    try { saved = localStorage.getItem('protocol-atlas-density'); } catch (err) {}
    applyDensity(saved === 'comfortable' ? 'comfortable' : 'compact');
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    el.themeToggle.textContent = theme === 'dark' ? t('theme.toLight') : t('theme.toDark');
    el.themeToggle.setAttribute('aria-label', t('theme.aria'));
    try { localStorage.setItem('protocol-atlas-theme', theme); } catch (err) {}
  }

  function buildLangOptions() {
    if (!el.langSelect) return;
    el.langSelect.innerHTML = '';
    var autoOpt = document.createElement('option');
    autoOpt.value = 'auto';
    autoOpt.textContent = t('lang.auto');
    el.langSelect.appendChild(autoOpt);
    LOCALES.forEach(function (loc) {
      var opt = document.createElement('option');
      opt.value = loc.code;
      opt.textContent = loc.name;
      opt.setAttribute('lang', loc.htmlLang || loc.code);
      el.langSelect.appendChild(opt);
    });
  }

  function applyLocale() {
    var meta = LOCALES.filter(function (l) { return l.code === state.locale; })[0] || {};
    if (meta.htmlLang) document.documentElement.setAttribute('lang', meta.htmlLang);
    document.title = t('title');

    var desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', t('description', { n: ALL.length }));

    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (node) {
      node.textContent = t(node.getAttribute('data-i18n'));
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n-placeholder]'), function (node) {
      node.setAttribute('placeholder', t(node.getAttribute('data-i18n-placeholder')));
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n-aria-label]'), function (node) {
      node.setAttribute('aria-label', t(node.getAttribute('data-i18n-aria-label')));
    });

    if (el.search) el.search.setAttribute('aria-label', t('search.aria'));
    if (el.langSelect) {
      el.langSelect.setAttribute('aria-label', t('header.lang'));
      var autoOption = el.langSelect.querySelector('option[value="auto"]');
      if (autoOption) autoOption.textContent = t('lang.auto');
    }
    if (el.densityToggle) el.densityToggle.textContent = densityLabel();
    if (el.headerRepoLink) {
      el.headerRepoLink.setAttribute('aria-label', t('header.github'));
      el.headerRepoLink.title = t('header.github');
    }
    if (el.backTop) el.backTop.setAttribute('aria-label', t('action.backTop'));
    applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  }

  function setLocale(code) {
    var isAuto = code === 'auto';
    if (!isAuto && !isLocale(code)) return;
    var next = isAuto ? detectBrowserLocale() : code;
    var mode = isAuto ? 'auto' : 'manual';
    if (next === state.locale && mode === state.localeMode) return;
    state.locale = next;
    state.localeMode = mode;
    try { localStorage.setItem('protocol-atlas-locale', code); } catch (err) {}
    if (el.langSelect) el.langSelect.value = isAuto ? 'auto' : code;
    applyLocale();
    buildOptions();
    render();
    if (currentDrawerId) openDrawer(currentDrawerId);
  }

  function detectBrowserLocale() {
    var prefs = (navigator.languages && navigator.languages.length)
      ? navigator.languages
      : [navigator.language || ''];
    for (var i = 0; i < prefs.length; i++) {
      var base = String(prefs[i]).toLowerCase().split('-')[0];
      if (isLocale(base)) return base;
    }
    return FALLBACK_LOCALE;
  }

  function detectLocale() {
    var saved = null;
    try { saved = localStorage.getItem('protocol-atlas-locale'); } catch (err) {}
    if (saved === 'auto') return { code: detectBrowserLocale(), mode: 'auto' };
    if (saved && isLocale(saved)) return { code: saved, mode: 'manual' };
    return { code: detectBrowserLocale(), mode: 'auto' };
  }

  function layerOrder(layer) {
    if (layer === '—') return 99;
    var m = String(layer).match(/L(\d)/);
    return m ? parseInt(m[1], 10) + 0.1 * String(layer).length : 50;
  }

  function addOption(select, value, label, title) {
    var opt = document.createElement('option');
    opt.value = value;
    opt.textContent = label;
    if (title) opt.title = title;
    select.appendChild(opt);
  }

  function buildOptions() {
    var counts = {};
    ALL.forEach(function (p) { counts[p.category] = (counts[p.category] || 0) + 1; });

    el.categoryFilters.innerHTML = '';
    var allChip = document.createElement('button');
    allChip.type = 'button';
    allChip.className = 'chip';
    allChip.dataset.category = '';
    allChip.setAttribute('aria-pressed', 'false');
    allChip.textContent = t('filter.allCategories');
    el.categoryFilters.appendChild(allChip);

    Object.keys(CATEGORIES).forEach(function (key) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.dataset.category = key;
      btn.style.setProperty('--chip-color', CATEGORIES[key].color);
      btn.setAttribute('aria-pressed', 'false');
      btn.innerHTML = '<span class="dot"></span><span>' + escapeHtml(categoryLabel(key)) +
        '</span><span class="count">' + (counts[key] || 0) + '</span>';
      el.categoryFilters.appendChild(btn);
    });

    el.familyFilter.innerHTML = '';
    addOption(el.familyFilter, '', t('filter.allFamilies'));
    Object.keys(DATA.families).forEach(function (fid) {
      addOption(el.familyFilter, fid, familyLabel(fid), familyDesc(fid));
    });
    el.familyFilter.value = state.family;

    el.layerFilter.innerHTML = '';
    addOption(el.layerFilter, '', t('filter.allLayers'));
    var layers = Array.from(new Set(ALL.map(function (p) { return p.layer; })))
      .sort(function (a, b) { return layerOrder(a) - layerOrder(b) || a.localeCompare(b); });
    layers.forEach(function (layer) {
      addOption(el.layerFilter, layer, layer === '\u2014' ? t('layer.cross') : layer);
    });
    el.layerFilter.value = state.layer;

    el.transportFilter.innerHTML = '';
    addOption(el.transportFilter, '', t('filter.allTransports'));
    var transports = Array.from(new Set(ALL.map(function (p) { return p.transport; })));
    transports.sort(function (a, b) { return a.localeCompare(b, state.locale); });
    transports.forEach(function (transport) { addOption(el.transportFilter, transport, transport); });
    el.transportFilter.value = state.transport;

    el.statusFilter.innerHTML = '';
    addOption(el.statusFilter, '', t('filter.allStatuses'));
    ['current', 'legacy', 'deprecated'].forEach(function (code) {
      addOption(el.statusFilter, code, t('status.' + code));
    });
    el.statusFilter.value = state.status;

    el.sortBy.innerHTML = '';
    ['default', 'name', 'category', 'layer'].forEach(function (code) {
      addOption(el.sortBy, code, t('sort.' + code));
    });
    el.sortBy.value = state.sort;

    el.statProtocols.textContent = ALL.length;
    el.statCategories.textContent = Object.keys(CATEGORIES).length;
    el.statFamilies.textContent = Object.keys(DATA.families).length;
    if (el.versionTag) {
      el.versionTag.textContent = t('header.version', { v: DATA.version || '1.0', n: ALL.length });
    }
  }

  function refocus(selector) {
    var node = el.grid.querySelector(selector);
    if (node && node.focus) {
      try { node.focus({ preventScroll: true }); } catch (err) { node.focus(); }
    }
  }

  function renderRepoLink() {
    if (!el.footerRepo) return;
    var url = DATA.repo || '';
    el.footerRepo.innerHTML = '';
    if (!url) {
      el.footerRepo.hidden = true;
      if (el.headerRepoLink) el.headerRepoLink.hidden = true;
      if (el.footerIssues) el.footerIssues.hidden = true;
      if (el.emptyReport) el.emptyReport.hidden = true;
      return;
    }
    var link = document.createElement('a');
    link.href = url;
    link.target = specTarget();
    link.rel = 'noopener noreferrer';
    link.textContent = 'GitHub ↗';
    el.footerRepo.hidden = false;
    el.footerRepo.appendChild(link);
    if (el.headerRepoLink) {
      el.headerRepoLink.href = url;
      el.headerRepoLink.hidden = false;
    }
    if (el.footerIssues) {
      el.footerIssues.href = url + '/issues/new/choose';
      el.footerIssues.hidden = false;
    }
    if (el.emptyReport) {
      el.emptyReport.href = url + '/issues/new?template=missing-protocol.md';
      el.emptyReport.hidden = false;
    }
    if (el.footerLicenseCode) el.footerLicenseCode.href = url + '/blob/main/LICENSE';
    if (el.footerLicenseData) el.footerLicenseData.href = url + '/blob/main/DATA-LICENSE';
  }

  function getFiltered() {
    var tokens = state.query.toLowerCase().split(/\s+/).filter(Boolean);
    var list = ALL.filter(function (p) {
      if (state.category && p.category !== state.category) return false;
      if (state.family && p.familyIds.indexOf(state.family) === -1) return false;
      if (state.layer && p.layer !== state.layer) return false;
      if (state.transport && p.transport !== state.transport) return false;
      if (state.status && (p.status || 'current') !== state.status) return false;
      for (var i = 0; i < tokens.length; i++) {
        if (p.searchText.indexOf(tokens[i]) === -1) return false;
      }
      return true;
    });

    if (state.sort === 'name') {
      list.sort(function (a, b) { return a.name.localeCompare(b.name, state.locale); });
    } else if (state.sort === 'category') {
      list.sort(function (a, b) {
        return categoryLabel(a.category).localeCompare(categoryLabel(b.category), state.locale) ||
          a.name.localeCompare(b.name, state.locale);
      });
    } else if (state.sort === 'layer') {
      list.sort(function (a, b) { return layerOrder(a.layer) - layerOrder(b.layer) || a.name.localeCompare(b.name, state.locale); });
    }

    return list;
  }

  function cardHtml(p, opts) {
    opts = opts || {};
    var tags = p.tags.slice(0, 2).map(function (tag) {
      return '<span class="tag">' + highlight(tag, state.query) + '</span>';
    }).join('');
    var otherFamilies = p.familyIds.filter(function (fid) { return fid !== opts.omitFamily; });
    var firstFamily = otherFamilies.length ? DATA.families[otherFamilies[0]] : null;
    var familyTag = firstFamily
      ? '<span class="tag family-tag" style="--tag-color:' + firstFamily.color + '">' +
        highlight(familyLabel(otherFamilies[0]), state.query) + '</span>'
      : '';
    var statusTag = p.status && p.status !== 'current'
      ? '<span class="tag status-' + p.status + '">' + escapeHtml(t('status.' + p.status)) + '</span>'
      : '';
    return '<article class="card" data-id="' + escapeHtml(p.id) + '" style="--card-color:' + p.color + '">' +
      '<button type="button" class="card-open" aria-label="' + escapeHtml(p.name) + '"></button>' +
      '<div class="card-top">' +
        '<div><h3 class="card-name">' + highlight(p.name, state.query) + '</h3>' +
        '<p class="card-full">' + highlight(p.fullName, state.query) + '</p></div>' +
        '<span class="layer-badge">' + escapeHtml(p.layer) + '</span>' +
      '</div>' +
      '<p class="card-summary">' + highlight(summaryOf(p), state.query) + '</p>' +
      '<div class="card-foot">' +
        familyTag + statusTag +
        '<span class="tag primary">' + escapeHtml(categoryShort(p.category)) + '</span>' +
        '<span class="tag port">' + escapeHtml(p.ports) + '</span>' + tags +
        '<a class="card-spec" href="' + escapeHtml(p.spec) + '" target="' + specTarget() + '"' + specRel() +
          ' data-spec title="' + escapeHtml(t('card.specTitle', { url: p.spec })) + '">' +
          escapeHtml(t('card.spec')) + '</a>' +
      '</div>' +
    '</article>';
  }

  var GROUP_LIMIT = 8;

  function groupHeadHtml(key, title, count, desc) {
    var collapsed = !!state.collapsedGroups[key];
    return '<header class="family-head">' +
      '<h2><button type="button" class="group-toggle" data-toggle-group="' + key + '"' +
        ' aria-controls="' + key + '-body" aria-expanded="' + (collapsed ? 'false' : 'true') + '"' +
        ' title="' + escapeHtml(t('group.toggle')) + '">' +
        '<span class="chev" aria-hidden="true"></span>' + escapeHtml(title) + '</button></h2>' +
      '<span class="family-count">' + escapeHtml(t('group.count', { n: count })) + '</span>' +
      (desc ? '<p class="family-desc">' + escapeHtml(desc) + '</p>' : '') +
    '</header>';
  }

  function groupSection(opts) {
    var collapsed = !!state.collapsedGroups[opts.key];
    return '<section class="family-group' + (opts.className ? ' ' + opts.className : '') +
        (collapsed ? ' is-collapsed' : '') + '" style="--family-color:' + opts.color + '">' +
      groupHeadHtml(opts.key, opts.title, opts.count, opts.desc) +
      '<div class="family-body" id="' + opts.key + '-body">' + opts.body + '</div>' +
    '</section>';
  }

  function cardsHtml(items, key, opts) {
    var expanded = !!state.expandedLayers[key];
    var shown = expanded ? items : items.slice(0, GROUP_LIMIT);
    var more = items.length > GROUP_LIMIT
      ? '<button type="button" class="group-more" data-expand-group="' + key + '"' +
        ' aria-expanded="' + (expanded ? 'true' : 'false') + '">' +
        escapeHtml(expanded ? t('group.collapse') : t('group.expand', { n: items.length })) + '</button>'
      : '';
    return '<div class="family-grid">' +
      shown.map(function (p) { return cardHtml(p, opts); }).join('') + '</div>' + more;
  }

  function subgroupHtml(catKey, fid, items) {
    var fam = DATA.families[fid] || {};
    var note = fam.primaryCategory && fam.primaryCategory !== catKey
      ? '<span class="subgroup-note">' + escapeHtml(t('group.home', { cat: categoryLabel(fam.primaryCategory) })) + '</span>'
      : '';
    return '<div class="subgroup" style="--family-color:' + (fam.color || '#64748b') + '">' +
      '<h3 class="subgroup-head"><span class="dot" aria-hidden="true"></span>' +
        '<span class="subgroup-name">' + escapeHtml(familyLabel(fid)) + '</span>' + note +
        '<span class="subgroup-count">' + items.length + '</span></h3>' +
      cardsHtml(items, 'cat-' + catKey + '::' + fid, { omitFamily: fid }) +
    '</div>';
  }

  function renderByCategory(list) {
    var byCat = {};
    list.forEach(function (p) {
      if (!byCat[p.category]) byCat[p.category] = [];
      byCat[p.category].push(p);
    });

    var order = Object.keys(CATEGORIES).filter(function (k) { return byCat[k] && byCat[k].length; });
    state.groupKeys = order.map(function (key) { return 'cat-' + key; });

    el.grid.innerHTML = order.map(function (catKey) {
      var items = byCat[catKey];
      var famItems = {};
      items.forEach(function (p) {
        var fid = p.primaryFamily || (p.familyIds && p.familyIds[0]);
        if (!fid) return;
        if (!famItems[fid]) famItems[fid] = [];
        famItems[fid].push(p);
      });
      var famOrder = Object.keys(famItems).sort(function (a, b) {
        var aHome = (DATA.families[a] || {}).primaryCategory === catKey ? 0 : 1;
        var bHome = (DATA.families[b] || {}).primaryCategory === catKey ? 0 : 1;
        return aHome - bHome || famItems[b].length - famItems[a].length ||
          familyLabel(a).localeCompare(familyLabel(b), state.locale);
      });

      return groupSection({
        key: 'cat-' + catKey,
        title: categoryLabel(catKey),
        color: CATEGORIES[catKey].color,
        count: items.length,
        className: 'category-group',
        body: famOrder.map(function (fid) {
          return subgroupHtml(catKey, fid, famItems[fid]);
        }).join('')
      });
    }).join('');
  }

  function renderGrouped(list) {
    var groups = {};
    list.forEach(function (p) {
      p.familyIds.forEach(function (fid) {
        if (state.family && state.family !== fid) return;
        if (!groups[fid]) groups[fid] = [];
        groups[fid].push(p);
      });
    });

    var order = Object.keys(DATA.families).filter(function (fid) { return groups[fid] && groups[fid].length; });
    state.groupKeys = order.map(function (fid) { return 'fam-' + fid; });

    el.grid.innerHTML = order.map(function (fid) {
      return groupSection({
        key: 'fam-' + fid,
        title: familyLabel(fid),
        color: DATA.families[fid].color,
        count: groups[fid].length,
        desc: familyDesc(fid),
        body: cardsHtml(groups[fid], 'fam-' + fid, { omitFamily: fid })
      });
    }).join('');
  }

  function syncGroupControls(isGrouped) {
    if (!el.toggleGroups) return;
    var keys = state.groupKeys || [];
    if (!isGrouped || !keys.length) {
      el.toggleGroups.hidden = true;
      return;
    }
    var allCollapsed = keys.every(function (key) { return state.collapsedGroups[key]; });
    el.toggleGroups.hidden = false;
    el.toggleGroups.dataset.mode = allCollapsed ? 'expand' : 'collapse';
    el.toggleGroups.textContent = t(allCollapsed ? 'group.expandAll' : 'group.collapseAll');
  }

  function renderLayerView(list) {
    var defs = state.model === 'osi' ? OSI_LAYERS : TCPIP_LAYERS;

    el.layerStack.innerHTML = defs.map(function (layer) {
      var items = list.filter(function (p) {
        return modelLayersOf(p, state.model).indexOf(layer.id) !== -1;
      });
      items.sort(function (a, b) {
        var ac = layersOf(a).length > 1 ? 1 : 0;
        var bc = layersOf(b).length > 1 ? 1 : 0;
        return ac - bc || a.name.localeCompare(b.name, 'zh-Hans-CN');
      });

      var limit = 36;
      var expanded = !!state.expandedLayers[layer.id];
      var shown = expanded ? items : items.slice(0, limit);
      var chips = shown.map(function (p) {
        var cross = layersOf(p).length > 1;
        return '<button type="button" class="layer-chip' + (cross ? ' cross' : '') + '" data-id="' + escapeHtml(p.id) +
          '" title="' + escapeHtml(p.layer + ' · ' + summaryOf(p)) + '">' +
          (cross ? '<span class="mark">↕</span>' : '') + highlight(p.name, state.query) + '</button>';
      }).join('');
      if (!items.length) chips = '<span class="layer-empty">' + escapeHtml(t('layer.empty')) + '</span>';

      var more = items.length > limit
        ? '<button type="button" class="layer-more" data-expand="' + layer.id + '">' +
          escapeHtml(expanded ? t('group.collapse') : t('layer.more', { n: items.length - limit })) + '</button>'
        : '';

      return '<section class="layer-row" style="--layer-color:' + layer.color + '">' +
        '<div class="layer-side" data-filter-layer="' + layer.filterLayer + '" title="' + escapeHtml(t('layer.filterHint')) + '">' +
          '<span class="layer-num">' + layer.num + '</span>' +
          '<span class="layer-title">' + escapeHtml(layerName(layer)) + '</span>' +
          '<span class="layer-en">' + escapeHtml(layer.en) + '</span>' +
          '<span class="layer-hint">' + escapeHtml(layerDesc(layer)) + '</span>' +
        '</div>' +
        '<div class="layer-body"><div class="layer-chips">' + chips + '</div>' + more + '</div>' +
      '</section>';
    }).join('');
  }

  function syncViewButtons() {
    Array.prototype.forEach.call(document.querySelectorAll('.view-btn'), function (btn) {
      var active = btn.dataset.view === state.view;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    Array.prototype.forEach.call(document.querySelectorAll('.model-btn'), function (btn) {
      var active = btn.dataset.model === state.model;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function render() {
    var list = getFiltered();
    var isLayer = state.view === 'layer';
    var isCategory = state.view === 'category';
    var isFamily = state.view === 'family';
    var isGrouped = isCategory || isFamily;

    el.layerView.hidden = !isLayer;
    el.grid.hidden = isLayer;
    el.grid.classList.toggle('grid', !isGrouped);
    el.grid.classList.toggle('grouped', isGrouped);

    if (isLayer) {
      state.groupKeys = [];
      renderLayerView(list);
    } else if (isCategory) {
      renderByCategory(list);
    } else if (isFamily) {
      renderGrouped(list);
    } else {
      state.groupKeys = [];
      el.grid.innerHTML = list.map(function (p) { return cardHtml(p); }).join('');
    }
    el.empty.hidden = list.length !== 0;

    syncViewButtons();
    syncGroupControls(isGrouped);

    var filtered = state.query || state.category || state.family || state.layer || state.transport || state.status || state.sort !== 'default';
    if (isLayer && !filtered) {
      el.resultCount.textContent = t('result.layered', { n: list.length });
    } else {
      el.resultCount.textContent = filtered
        ? t('result.filtered', { n: list.length })
        : t('result.all', { n: list.length });
    }

    Array.prototype.forEach.call(el.categoryFilters.children, function (chip) {
      var active = chip.dataset.category === state.category;
      chip.classList.toggle('active', active);
      chip.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function relatedFor(p) {
    var seen = {};
    seen[p.id] = true;
    var result = [];

    function addWhere(test) {
      ALL.forEach(function (x) {
        if (result.length >= 6 || seen[x.id] || !test(x)) return;
        result.push(x);
        seen[x.id] = true;
      });
    }

    addWhere(function (x) {
      return p.familyIds.some(function (fid) { return x.familyIds.indexOf(fid) !== -1; });
    });
    addWhere(function (x) { return x.category === p.category; });
    addWhere(function (x) { return x.layer === p.layer; });
    return result;
  }

  function chainHtml(p) {
    var chain = [];
    var seen = {};
    seen[p.id] = true;
    var cur = p;
    while (cur && cur.dependsOn && cur.dependsOn.length) {
      var next = ALL.find(function (x) { return x.id === cur.dependsOn[0]; });
      if (!next || seen[next.id]) break;
      seen[next.id] = true;
      chain.push(next);
      cur = next;
    }
    if (!chain.length) return '';
    var nodes = [p].concat(chain);
    return '<div class="stack-chain">' + nodes.map(function (n, i) {
      return (i ? '<span class="stack-arrow">↓</span>' : '') +
        '<button type="button" class="stack-node" data-related="' + escapeHtml(n.id) + '">' +
        '<span class="stack-layer">' + escapeHtml(n.layer) + '</span>' +
        '<span>' + escapeHtml(n.name) + '</span></button>';
    }).join('') + '</div>';
  }

  function openDrawer(id) {
    var p = ALL.find(function (x) { return x.id === id; });
    if (!p) return;

    el.drawer.removeAttribute('inert');
    if (!el.drawer.classList.contains('open')) lastFocused = document.activeElement;
    currentDrawerId = p.id;
    try { window.history.replaceState(null, '', buildShareUrl(p.id)); } catch (err) {}
    var related = relatedFor(p);
    var familyHtml = p.familyIds.map(function (fid) {
      var fam = DATA.families[fid];
      return '<span class="tag family-tag" style="--tag-color:' + (fam ? fam.color : '#64748b') + '" title="' +
        escapeHtml(familyDesc(fid)) + '">' + escapeHtml(familyLabel(fid)) + '</span>';
    }).join('');

    var deps = (p.dependsOn || []).map(function (depId) {
      var target = ALL.find(function (x) { return x.id === depId; });
      return '<button type="button" data-related="' + escapeHtml(depId) + '">' + escapeHtml(target ? target.name : depId) + '</button>';
    }).join('');

    var facts = [
      [t('fact.category'), categoryLabel(p.category)],
      [t('fact.layer'), p.layer],
      [t('fact.transport'), p.transport],
      [t('fact.ports'), p.ports]
    ].map(function (f) {
      return '<div class="fact"><dt>' + escapeHtml(f[0]) + '</dt><dd>' + escapeHtml(f[1]) + '</dd></div>';
    }).join('');

    var note = '';
    if (summaryIsFallback(p)) {
      note = '<p class="translation-note">' + escapeHtml(t('note.fallback', { lang: localeName(state.locale) })) + '</p>';
    } else if (state.locale !== 'zh' && p.summaryEnGenerated) {
      note = '<p class="translation-note">' + escapeHtml(t('note.machine')) + '</p>';
    }

    el.drawerBody.innerHTML =
      '<h2 id="drawerTitle">' + escapeHtml(p.name) + '</h2>' +
      '<p class="drawer-full">' + escapeHtml(p.fullName) + '</p>' +
      '<p class="drawer-summary">' + escapeHtml(summaryOf(p)) + '</p>' +
      note +
      '<div class="drawer-section">' +
        '<h3>' + escapeHtml(t('section.families')) + '</h3>' +
        '<div class="related">' + familyHtml + '</div>' +
      '</div>' +
      '<dl class="facts">' + facts + '</dl>' +
      (p.standard ? '<div class="drawer-section"><h3>' + escapeHtml(t('section.standard')) + '</h3><div class="related"><span class="tag">' +
        escapeHtml(p.standard) + '</span>' + (p.org ? '<span class="tag">' + escapeHtml(p.org) + '</span>' : '') +
        '<span class="tag">' + escapeHtml(t('status.' + (p.status || 'current'))) + '</span></div></div>' : '') +
      ((p.supersededBy || []).length ? '<div class="drawer-section"><h3>' + escapeHtml(t('section.superseded')) + '</h3><div class="related">' + p.supersededBy.map(function (sid) {
        var target = ALL.find(function (x) { return x.id === sid; });
        return '<button type="button" data-related="' + escapeHtml(sid) + '">' + escapeHtml(target ? target.name : sid) + '</button>';
      }).join('') + '</div></div>' : '') +
      (deps ? '<div class="drawer-section"><h3>' + escapeHtml(t('section.stack')) + '</h3>' + chainHtml(p) + '<div class="related">' + deps + '</div></div>' : '') +
      '<div class="drawer-section">' +
        '<h3>' + escapeHtml(t('section.tags')) + '</h3>' +
        '<div class="related">' + p.tags.map(function (tag) { return '<span class="tag">' + escapeHtml(tag) + '</span>'; }).join('') + '</div>' +
      '</div>' +
      '<div class="drawer-section">' +
        '<h3>' + escapeHtml(t('section.related')) + '</h3>' +
        '<div class="related">' + related.map(function (r) {
          return '<button type="button" data-related="' + escapeHtml(r.id) + '">' + escapeHtml(r.name) + '</button>';
        }).join('') + '</div>' +
      '</div>' +
      '<div class="drawer-section">' +
        '<h3>' + escapeHtml(t('section.spec')) + '</h3>' +
        '<a class="btn primary" href="' + escapeHtml(p.spec) + '" target="' + specTarget() + '"' + specRel() + '>' + escapeHtml(t('btn.viewSpec')) + '</a>' +
        '<a class="spec-url" href="' + escapeHtml(p.spec) + '" target="' + specTarget() + '"' + specRel() + '>' + escapeHtml(p.spec) + '</a>' +
        '<div class="drawer-actions">' +
          '<button type="button" class="btn" id="copySpec">' + escapeHtml(t('btn.copySpec')) + '</button>' +
          '<button type="button" class="btn" id="copyProtocol">' + escapeHtml(t('btn.copyEntry')) + '</button>' +
          '<a class="btn" id="reportEntry" href="' + escapeHtml(reportUrl(p)) + '" target="' + specTarget() + '"' + specRel() + '>' + escapeHtml(t('btn.report')) + '</a>' +
        '</div>' +
      '</div>';

    el.drawer.classList.add('open');
    el.drawer.setAttribute('aria-hidden', 'false');
    el.scrim.classList.add('open');
    document.body.style.overflow = 'hidden';
    el.closeDrawer.focus();

    var copyBtn = document.getElementById('copyProtocol');
    copyBtn.addEventListener('click', function () {
      var text = p.name + ' (' + p.fullName + ')\n' +
        t('copy.category') + ': ' + categoryLabel(p.category) + '\n' +
        t('copy.families') + ': ' + p.familyIds.map(familyLabel).join(', ') + '\n' +
        t('copy.layer') + ': ' + p.layer + '\n' +
        t('copy.transport') + ': ' + p.transport + '\n' +
        t('copy.ports') + ': ' + p.ports + '\n' +
        t('copy.summary') + ': ' + summaryOf(p) + '\n' +
        t('copy.spec') + ': ' + p.spec;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          copyBtn.textContent = t('btn.copied');
          toast(t('toast.entryCopied'));
        }).catch(function () { toast(t('toast.textCopyFailed')); });
      } else {
        toast(t('toast.noClipboard'));
      }
    });

    var specBtn = document.getElementById('copySpec');
    specBtn.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(p.spec).then(function () {
          specBtn.textContent = t('btn.copied');
          toast(t('toast.specCopied'));
        }).catch(function () { toast(t('toast.linkCopyFailed')); });
      } else {
        toast(t('toast.noClipboard'));
      }
    });
  }

  function closeDrawer() {
    el.drawer.classList.remove('open');
    el.drawer.setAttribute('aria-hidden', 'true');
    el.drawer.setAttribute('inert', '');
    el.scrim.classList.remove('open');
    document.body.style.overflow = '';
    currentDrawerId = null;
    try { window.history.replaceState(null, '', buildShareUrl(null)); } catch (err) {}
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  }

  function bindEvents() {
    el.search.addEventListener('input', function (e) {
      state.query = e.target.value;
      if (state.query) state.collapsedGroups = {};
      render();
    });

    el.categoryFilters.addEventListener('click', function (e) {
      var chip = e.target.closest('[data-category]');
      if (!chip) return;
      state.category = chip.dataset.category;
      render();
    });

    el.familyFilter.addEventListener('change', function (e) {
      state.family = e.target.value;
      render();
    });

    document.querySelector('.view-switch').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-view]');
      if (!btn) return;
      state.view = btn.dataset.view;
      render();
    });

    document.querySelector('.model-switch').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-model]');
      if (!btn) return;
      state.model = btn.dataset.model;
      render();
    });

    el.layerStack.addEventListener('click', function (e) {
      var more = e.target.closest('[data-expand]');
      if (more) {
        var key = more.dataset.expand;
        state.expandedLayers[key] = !state.expandedLayers[key];
        renderLayerView(getFiltered());
        return;
      }
      var chip = e.target.closest('.layer-chip');
      if (chip) {
        openDrawer(chip.dataset.id);
        return;
      }
      var side = e.target.closest('[data-filter-layer]');
      if (side) {
        state.layer = side.dataset.filterLayer;
        state.view = 'list';
        el.layerFilter.value = state.layer;
        render();
        toast(t('toast.layerFiltered', { layer: state.layer }));
      }
    });

    el.layerFilter.addEventListener('change', function (e) {
      state.layer = e.target.value;
      render();
    });

    el.transportFilter.addEventListener('change', function (e) {
      state.transport = e.target.value;
      render();
    });

    el.statusFilter.addEventListener('change', function (e) {
      state.status = e.target.value;
      render();
    });

    el.sortBy.addEventListener('change', function (e) {
      state.sort = e.target.value;
      render();
    });

    el.clearFilters.addEventListener('click', function () {
      state.query = '';
      state.category = '';
      state.family = '';
      state.layer = '';
      state.transport = '';
      state.status = '';
      state.sort = 'default';
      el.search.value = '';
      el.familyFilter.value = '';
      el.layerFilter.value = '';
      el.transportFilter.value = '';
      el.statusFilter.value = '';
      el.sortBy.value = 'default';
      render();
      el.search.focus();
    });

    if (el.copyLink) {
      el.copyLink.addEventListener('click', function () {
        var url = buildShareUrl(currentDrawerId);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () {
            toast(t('toast.viewCopied'));
          }).catch(function () { toast(t('toast.linkCopyFailed')); });
        } else {
          toast(t('toast.noClipboard'));
        }
      });
    }

    el.grid.addEventListener('click', function (e) {
      var head = e.target.closest('.family-head');
      if (head) {
        var toggle = head.querySelector('[data-toggle-group]');
        if (!toggle) return;
        var groupKey = toggle.dataset.toggleGroup;
        state.collapsedGroups[groupKey] = !state.collapsedGroups[groupKey];
        render();
        refocus('[data-toggle-group="' + groupKey + '"]');
        return;
      }
      var more = e.target.closest('[data-expand-group]');
      if (more) {
        var expandKey = more.dataset.expandGroup;
        state.expandedLayers[expandKey] = !state.expandedLayers[expandKey];
        render();
        refocus('[data-expand-group="' + expandKey + '"]');
        return;
      }
      if (e.target.closest('[data-spec]')) return;
      var card = e.target.closest('.card');
      if (card) openDrawer(card.dataset.id);
    });

    if (el.toggleGroups) {
      el.toggleGroups.addEventListener('click', function () {
        var collapseAll = el.toggleGroups.dataset.mode === 'collapse';
        state.collapsedGroups = {};
        if (collapseAll) {
          (state.groupKeys || []).forEach(function (key) { state.collapsedGroups[key] = true; });
        }
        render();
        if (!collapseAll) el.grid.scrollIntoView({ block: 'start', behavior: 'smooth' });
      });
    }

    el.drawerBody.addEventListener('click', function (e) {
      var related = e.target.closest('[data-related]');
      if (related) openDrawer(related.dataset.related);
    });

    el.closeDrawer.addEventListener('click', closeDrawer);
    el.scrim.addEventListener('click', closeDrawer);
    el.themeToggle.addEventListener('click', function () {
      applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
    if (el.densityToggle) {
      el.densityToggle.addEventListener('click', function () {
        applyDensity(density === 'compact' ? 'comfortable' : 'compact');
      });
    }
    if (el.backTop) {
      window.addEventListener('scroll', function () {
        el.backTop.hidden = window.scrollY < 600;
      }, { passive: true });
      el.backTop.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    el.langSelect.addEventListener('change', function (e) {
      setLocale(e.target.value);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && document.activeElement !== el.search && !el.drawer.classList.contains('open')) {
        e.preventDefault();
        el.search.focus();
      }
      if (e.key === 'Escape' && el.drawer.classList.contains('open')) closeDrawer();
      if (e.key === 'Tab' && el.drawer.classList.contains('open')) {
        var focusable = Array.prototype.filter.call(
          el.drawer.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'),
          function (node) { return node.offsetParent !== null; }
        );
        if (focusable.length) {
          var first = focusable[0];
          var last = focusable[focusable.length - 1];
          var inside = el.drawer.contains(document.activeElement);
          if (e.shiftKey && (document.activeElement === first || !inside)) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    });
  }

  function buildShareUrl(id) {
    var params = new URLSearchParams();
    if (state.locale) params.set('lang', state.locale);
    if (state.view !== 'category') params.set('view', state.view);
    if (state.model !== 'osi') params.set('model', state.model);
    if (state.category) params.set('category', state.category);
    if (state.family) params.set('family', state.family);
    if (state.layer) params.set('layer', state.layer);
    if (state.transport) params.set('transport', state.transport);
    if (state.status) params.set('status', state.status);
    if (state.sort !== 'default') params.set('sort', state.sort);
    if (state.query) params.set('q', state.query);
    if (document.documentElement.getAttribute('data-theme') === 'dark') params.set('theme', 'dark');
    if (id) params.set('id', id);
    var base = window.location.href.split('#')[0].split('?')[0];
    return base + (params.toString() ? '?' + params.toString() : '');
  }

  function reportUrl(p) {
    var base = (DATA.repo || '') + '/issues/new?template=correction.md';
    return base + '&title=' + encodeURIComponent('[Fix] ' + p.name + ' (' + p.id + ')');
  }

  function initFromUrl() {
    try {
      var params = new URLSearchParams(window.location.search);
      var lang = params.get('lang');
      if (lang && isLocale(lang)) {
        state.locale = lang;
        state.localeMode = 'manual';
      }
      var view = params.get('view');
      if (view === 'category' || view === 'list' || view === 'family' || view === 'layer') state.view = view;
      else if (params.get('group') === '1' || params.get('group') === 'true') state.view = 'family';
      var model = params.get('model');
      if (model === 'osi' || model === 'tcpip') state.model = model;
      var family = params.get('family');
      if (family && DATA.families[family]) {
        state.family = family;
        el.familyFilter.value = family;
      }
      var query = params.get('q');
      if (query) {
        state.query = query;
        el.search.value = query;
      }
      var category = params.get('category');
      if (category && CATEGORIES[category]) state.category = category;
      var layer = params.get('layer');
      if (layer) { state.layer = layer; el.layerFilter.value = layer; }
      var transport = params.get('transport');
      if (transport) { state.transport = transport; el.transportFilter.value = transport; }
      var status = params.get('status');
      if (status === 'current' || status === 'legacy' || status === 'deprecated') {
        state.status = status;
        el.statusFilter.value = status;
      }
      var sort = params.get('sort');
      if (sort === 'default' || sort === 'name' || sort === 'category' || sort === 'layer') {
        state.sort = sort;
        el.sortBy.value = sort;
      }
      var theme = params.get('theme');
      if (theme === 'light' || theme === 'dark') applyTheme(theme);
    } catch (err) {}
  }

  initTheme();
  buildLangOptions();
  var detected = detectLocale();
  state.locale = detected.code;
  state.localeMode = detected.mode;
  initFromUrl();
  if (el.langSelect) el.langSelect.value = state.localeMode === 'auto' ? 'auto' : state.locale;
  applyLocale();
  initDensity();
  buildOptions();
  renderRepoLink();
  bindEvents();
  render();
  try {
    var deepId = new URLSearchParams(window.location.search).get('id');
    if (deepId) {
      var target = ALL.find(function (p) { return p.id === deepId; });
      if (target) {
        openDrawer(deepId);
        toast(t('toast.deepLinkFound', { name: target.name }));
      } else {
        toast(t('toast.deepLinkMissing'));
        window.history.replaceState(null, '', buildShareUrl(null));
      }
    }
  } catch (err) {}
})();
