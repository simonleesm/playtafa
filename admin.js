/* PlayTAFA 工作室统一发布后台逻辑 */
(function () {
  'use strict';

  const DEFAULT_TAXONOMIES = {
    gameThemes: [
      { value: 'fighting', label: '格斗对战' },
      { value: 'lifeforms', label: '数字生命体' },
      { value: 'ecosystems', label: '沉浸式生态' },
      { value: 'sound', label: '响应式声音' },
      { value: 'futures', label: '积极未来' }
    ],
    gameFormats: [
      { value: 'interactive', label: '实时交互游戏' },
      { value: 'ar', label: '增强现实体验' },
      { value: 'installation', label: '大型交互装置' },
      { value: 'prototype', label: '实验原型' }
    ],
    filmThemes: [
      { value: 'brand', label: '鲜活品牌' },
      { value: 'art', label: '影像艺术' },
      { value: 'exhibition', label: '展览纪录' },
      { value: 'futures', label: '积极未来' }
    ],
    filmFormats: [
      { value: 'short', label: '艺术短片' },
      { value: 'commercial', label: '品牌影片' },
      { value: 'wall', label: '建筑巨幕' }
    ]
  };
  const FILM_SPANS = [
    { value: 'tile-span-6', label: '全宽大图（span-6）' },
    { value: 'tile-span-4-left', label: '偏左宽幅（span-4-left）' },
    { value: 'tile-span-4-right', label: '偏右宽幅（span-4-right）' },
    { value: 'tile-span-3', label: '标准双列（span-3）' }
  ];
  const PROFILE_SPANS = [
    { value: 'cb-span-8-c3', label: '居中 8 列（标准正文/引语）' },
    { value: 'cb-span-8-c1', label: '偏左 8 列（左侧错位段落）' },
    { value: 'cb-span-8-c5', label: '偏右 8 列（右侧错位段落）' },
    { value: 'cb-span-10-c2', label: '居中宽幅 10 列（视频默认）' },
    { value: 'cb-span-12', label: '全宽 12 列（通栏大图）' }
  ];
  const PROFILE_BLOCK_TYPES = [
    { value: 'text', label: '文字段落' },
    { value: 'jumbo', label: '巨幅引语' },
    { value: 'image', label: '图片模块' },
    { value: 'video', label: '视频模块' }
  ];

  const DEFAULT_SITE_CONTENT = {
    global: {
      brandName: 'PlayTAFA',
      nav: { home: '首页', games: '游戏', films: '影片', news: '动态', studio: '工作室', profile: '简介', people: '团队成员', contact: '联系我们' },
      loader: { phrase: 'Play With Us', sub: 'Games · Videos · News', logoText: 'PlayTAFA' },
      pageHeaders: {
        homeTitle: 'PlayTAFA · 媒体艺术与体验设计工作室',
        gamesSubtitle: '以实时模拟、生成算法与空间交互构建鲜活的游戏世界',
        filmsSubtitle: '为银幕、巨型建筑屏幕与远见品牌打造的影片导演与动态影像',
        newsSubtitle: '记录 PlayTAFA 的每一次发布、展览现场、技术对谈与跨界实验',
        peopleTitle: '团队成员',
        profileTitle: '工作室简介'
      },
      footer: {
        contactHeading: '联系我们：',
        email: 'wanzhuantianmei@gmail.com',
        newsletterHeading: '订阅通讯：',
        newsletterPlaceholder: '邮箱地址',
        newsletterBtn: '提交',
        socialHeading: '关注我们：',
        xiaohongshuUrl: '',
        douyinUrl: '',
        weixinUrl: '',
        legalText: '法律声明',
        icpNumber: '津ICP备2026021512号',
        icpUrl: 'https://beian.miit.gov.cn/',
        psbNumber: '',
        psbUrl: 'https://beian.mps.gov.cn/',
        privacyTitle: '隐私政策',
        privacyUpdatedAt: '2026 年 12 月',
        privacyContent: '',
        legalTitle: '法律声明',
        legalUpdatedAt: '2026 年 12 月',
        legalContent: ''
      }
    },
    home: {
      visibility: {
        hero: true,
        intro: true,
        systems: true,
        prototype: true,
        projects: true,
        exhibitions: true,
        partners: true
      },
      intro: {
        line1: '我们是媒体艺术家与体验设计师',
        line2: '我们为未来体验创造鲜活的动态',
        line3: '我们的活态动态系统贯穿所做的一切……'
      },
      systems: [],
      prototypeSection: { heading: '原型实验是我们实践的核心……', extraVideo: '' },
      projectsSection: { heading: '这些原型孕育了我们的项目……', items: [] },
      transitionHeading: '并最终成就……',
      exhibitions: { heading: '展览', subheading: '国际个展与群展', video: '' },
      partners: { heading: '合作伙伴', items: [] }
    },
    profile: { title: '工作室简介', blocks: [] },
    festivals: {
      activeFestival: 'winter',
      winter: {
        snowEnabled: true,
        snowIntensity: 'light',
        footerSnowEnabled: true,
        easterEggsEnabled: true
      },
      spring: {
        ambientEnabled: true,
        intensity: 'light',
        footerDecorEnabled: true,
        easterEggsEnabled: true
      }
    }
  };

  const state = {
    tab: 'home',
    uploadFilter: 'all',
    data: { taxonomies: DEFAULT_TAXONOMIES, siteContent: JSON.parse(JSON.stringify(DEFAULT_SITE_CONTENT)), games: [], films: [], news: [], people: [] },
    uploads: { items: [], totalFormatted: '0 B' },
    subscribers: { items: [], total: 0 },
    mailConfig: { enabled: false, host: 'smtp.qq.com', port: 465, secure: true, user: '', hasPass: false, toEmail: 'wanzhuantianmei@gmail.com' },
    analytics: null,
    analyticsRange: '7d',
    analyticsChartMode: 'area',
    analyticsGameSort: 'heat',
    analyticsRecentFilter: 'all',
    analyticsBrowserTab: 'browsers',
    analyticsAutoRefresh: true,
    analyticsTimer: null,
    editor: null, // { type: 'game'|'film'|'person', isNew: bool, originalId: string, draft: object }
    homeDraft: null,
    profileDraft: null,
    globalDraft: null,
    festivalsDraft: null
  };

  function getSiteContent() {
    const raw = (state.data && state.data.siteContent) || {};
    const def = JSON.parse(JSON.stringify(DEFAULT_SITE_CONTENT));
    if (raw.global) {
      Object.assign(def.global, raw.global);
      if (raw.global.nav) Object.assign(def.global.nav, raw.global.nav);
      if (raw.global.loader) Object.assign(def.global.loader, raw.global.loader);
      if (raw.global.pageHeaders) Object.assign(def.global.pageHeaders, raw.global.pageHeaders);
      if (raw.global.footer) Object.assign(def.global.footer, raw.global.footer);
    }
    if (raw.home) {
      Object.assign(def.home, raw.home);
      def.home.visibility = Object.assign(
        { hero: true, intro: true, systems: true, prototype: true, projects: true, exhibitions: true, partners: true },
        (raw.home.visibility && typeof raw.home.visibility === 'object') ? raw.home.visibility : {}
      );
      if (raw.home.intro) Object.assign(def.home.intro, raw.home.intro);
      if (raw.home.prototypeSection) Object.assign(def.home.prototypeSection, raw.home.prototypeSection);
      if (raw.home.projectsSection) {
        def.home.projectsSection = {
          heading: raw.home.projectsSection.heading || def.home.projectsSection.heading,
          items: Array.isArray(raw.home.projectsSection.items) ? JSON.parse(JSON.stringify(raw.home.projectsSection.items)) : []
        };
      }
      if (raw.home.exhibitions) Object.assign(def.home.exhibitions, raw.home.exhibitions);
      if (raw.home.partners) {
        def.home.partners = {
          heading: raw.home.partners.heading || def.home.partners.heading,
          items: Array.isArray(raw.home.partners.items) ? JSON.parse(JSON.stringify(raw.home.partners.items)) : []
        };
      }
      if (Array.isArray(raw.home.systems)) {
        def.home.systems = JSON.parse(JSON.stringify(raw.home.systems));
      }
    }
    if (raw.profile) {
      def.profile.title = raw.profile.title || def.profile.title;
      def.profile.blocks = Array.isArray(raw.profile.blocks) ? JSON.parse(JSON.stringify(raw.profile.blocks)) : [];
    }
    if (raw.festivals && typeof raw.festivals === 'object') {
      const activeRaw = raw.festivals.activeFestival;
      if (activeRaw === 'none') def.festivals.activeFestival = 'none';
      else if (activeRaw === 'winter' || activeRaw === 'christmas') def.festivals.activeFestival = 'winter';
      else if (activeRaw === 'spring' || activeRaw === 'newyear' || activeRaw === 'cny') def.festivals.activeFestival = 'spring';
      const wSrc = raw.festivals.winter || raw.festivals.christmas;
      if (wSrc && typeof wSrc === 'object') {
        Object.assign(def.festivals.winter, wSrc);
      }
      const sSrc = raw.festivals.spring || raw.festivals.newyear;
      if (sSrc && typeof sSrc === 'object') {
        Object.assign(def.festivals.spring, sSrc);
      }
    }
    return def;
  }

  function getTaxonomyList(key) {
    const tax = state.data && state.data.taxonomies;
    if (tax && Array.isArray(tax[key])) return tax[key];
    return DEFAULT_TAXONOMIES[key] || [];
  }

  function makeTagSlug(label, existingList) {
    const base = String(label || '').trim().toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fa5_-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || ('tag-' + Date.now().toString(36));
    const used = new Set((existingList || []).map((x) => x.value));
    if (!used.has(base)) return base;
    let n = 2;
    while (used.has(base + '-' + n)) n++;
    return base + '-' + n;
  }

  async function saveTaxonomyList(taxKey, nextList) {
    const payload = {};
    payload[taxKey] = nextList;
    const res = await api('/api/taxonomies', { method: 'PUT', body: payload });
    if (res && res.taxonomies) {
      state.data.taxonomies = res.taxonomies;
    }
    return getTaxonomyList(taxKey);
  }

  /**
   * 渲染支持「勾选 + 行内改名 + 删除 + 回车新增」的动态标签组
   */
  function mountEditableTaxonomy(container, taxKey, inputName, initialSelected) {
    if (!container) return;
    let selectedSet = new Set(Array.isArray(initialSelected) ? initialSelected : []);
    let editingValue = null;

    function syncCheckedFromDom() {
      const boxes = $$(`input[type="checkbox"][name="${inputName}"]`, container);
      if (boxes.length) {
        selectedSet = new Set(boxes.filter((b) => b.checked).map((b) => b.value));
      }
    }

    function render() {
      const list = getTaxonomyList(taxKey);
      container.innerHTML = `
        <div class="check-group">
          ${list.map((t) => {
            if (editingValue === t.value) {
              return `
                <span class="check-chip check-chip--editing">
                  <input type="checkbox" name="${esc(inputName)}" value="${esc(t.value)}" ${selectedSet.has(t.value) ? 'checked' : ''} hidden />
                  <input type="text" class="chip-edit-input" data-edit-input value="${esc(t.label)}" />
                  <button type="button" class="chip-op" data-edit-save="${esc(t.value)}" title="保存修改">✓</button>
                  <button type="button" class="chip-op" data-edit-cancel title="取消">✕</button>
                </span>`;
            }
            return `
              <span class="check-chip">
                <label class="check-chip__main">
                  <input type="checkbox" name="${esc(inputName)}" value="${esc(t.value)}" ${selectedSet.has(t.value) ? 'checked' : ''} />
                  <span data-chip-label="${esc(t.value)}">${esc(t.label)}</span>
                </label>
                <span class="check-chip__ops">
                  <button type="button" class="chip-op" data-chip-edit="${esc(t.value)}" title="编辑标签名">✎</button>
                  <button type="button" class="chip-op chip-op--del" data-chip-del="${esc(t.value)}" title="删除标签">×</button>
                </span>
              </span>`;
          }).join('')}
        </div>
        <div class="tax-add-row">
          <input type="text" data-tax-new-input placeholder="输入新标签名，按回车或点击新增..." />
          <button type="button" class="btn btn--secondary btn--sm" data-tax-add-btn>+ 新增</button>
        </div>`;

      // 勾选变化实时同步到 selectedSet
      $$(`input[type="checkbox"][name="${inputName}"]`, container).forEach((cb) => {
        cb.addEventListener('change', () => {
          if (cb.checked) selectedSet.add(cb.value);
          else selectedSet.delete(cb.value);
        });
      });

      // 编辑按钮
      $$('[data-chip-edit]', container).forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          syncCheckedFromDom();
          editingValue = btn.dataset.chipEdit;
          render();
          const inp = $('[data-edit-input]', container);
          if (inp) { inp.focus(); inp.select(); }
        });
      });

      // 编辑态保存 / 取消
      const editInput = $('[data-edit-input]', container);
      const saveEditBtn = $('[data-edit-save]', container);
      const cancelEditBtn = $('[data-edit-cancel]', container);
      async function commitEdit() {
        if (!editInput || !saveEditBtn) return;
        const val = saveEditBtn.dataset.editSave;
        const newLabel = editInput.value.trim();
        if (!newLabel) return toast('标签名不能为空', 'err');
        const current = getTaxonomyList(taxKey);
        if (current.some((x) => x.value !== val && x.label === newLabel)) {
          return toast('已存在同名标签', 'err');
        }
        const nextList = current.map((x) => x.value === val ? { value: x.value, label: newLabel } : x);
        try {
          await saveTaxonomyList(taxKey, nextList);
          editingValue = null;
          render();
          toast(`标签已更名为「${newLabel}」，前台筛选器已同步`);
        } catch (err) {
          toast(err.message, 'err');
        }
      }
      if (saveEditBtn) saveEditBtn.addEventListener('click', commitEdit);
      if (cancelEditBtn) cancelEditBtn.addEventListener('click', () => { editingValue = null; render(); });
      if (editInput) {
        editInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); commitEdit(); }
          if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); editingValue = null; render(); }
        });
      }

      // 删除标签
      $$('[data-chip-del]', container).forEach((btn) => {
        btn.addEventListener('click', async (e) => {
          e.preventDefault();
          e.stopPropagation();
          syncCheckedFromDom();
          const val = btn.dataset.chipDel;
          const current = getTaxonomyList(taxKey);
          const target = current.find((x) => x.value === val);
          if (!target) return;
          if (!window.confirm(`确定删除标签「${target.label}」吗？删除后前台筛选器也会同步移除。`)) return;
          const nextList = current.filter((x) => x.value !== val);
          try {
            await saveTaxonomyList(taxKey, nextList);
            selectedSet.delete(val);
            render();
            toast(`已删除标签「${target.label}」`);
          } catch (err) {
            toast(err.message, 'err');
          }
        });
      });

      // 新增标签
      const newInput = $('[data-tax-new-input]', container);
      const addBtn = $('[data-tax-add-btn]', container);
      async function addTag() {
        const label = (newInput.value || '').trim();
        if (!label) return;
        syncCheckedFromDom();
        const current = getTaxonomyList(taxKey);
        const dup = current.find((x) => x.label === label);
        if (dup) {
          selectedSet.add(dup.value);
          newInput.value = '';
          render();
          toast(`标签「${label}」已存在，已自动为您勾选`);
          return;
        }
        const value = makeTagSlug(label, current);
        const nextList = current.concat([{ value, label }]);
        try {
          await saveTaxonomyList(taxKey, nextList);
          selectedSet.add(value);
          render();
          toast(`已新增标签「${label}」并同步到前台筛选器`);
        } catch (err) {
          toast(err.message, 'err');
        }
      }
      if (addBtn) addBtn.addEventListener('click', addTag);
      if (newInput) {
        newInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); addTag(); }
        });
      }
    }

    render();
  }

  /* ---------------- 通用工具 ---------------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    const units = ['KB', 'MB', 'GB', 'TB'];
    let v = bytes / 1024;
    let u = 0;
    while (v >= 1024 && u < units.length - 1) { v /= 1024; u++; }
    return (v >= 100 ? v.toFixed(0) : v.toFixed(1)) + ' ' + units[u];
  }

  function toast(msg, type) {
    const box = $('#toast-container');
    const el = document.createElement('div');
    el.className = 'toast ' + (type === 'err' ? 'toast--err' : 'toast--ok');
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => { el.remove(); }, 3400);
  }

  async function api(path, opts) {
    const options = Object.assign({ credentials: 'same-origin' }, opts || {});
    if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
      options.headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
      options.body = JSON.stringify(options.body);
    }
    const res = await fetch(path, options);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json.error || `请求失败 (${res.status})`);
    }
    return json;
  }

  /**
   * 流式上传单个文件（带实时进度、速率与取消支持）
   */
  function uploadFileStream(file, category, onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const url = `/api/upload?category=${encodeURIComponent(category || '')}&filename=${encodeURIComponent(file.name)}`;
      const startTime = Date.now();

      xhr.open('POST', url, true);
      xhr.withCredentials = true;
      xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
      xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name));
      if (category) xhr.setRequestHeader('X-File-Category', category);

      xhr.upload.onprogress = function (e) {
        if (!e.lengthComputable || !onProgress) return;
        const elapsedSec = Math.max(0.1, (Date.now() - startTime) / 1000);
        const speed = e.loaded / elapsedSec;
        const pct = Math.min(100, Math.round((e.loaded / e.total) * 100));
        onProgress({ pct, loaded: e.loaded, total: e.total, speed, xhr });
      };

      xhr.onload = function () {
        let resp = {};
        try { resp = JSON.parse(xhr.responseText || '{}'); } catch (_) {}
        if (xhr.status >= 200 && xhr.status < 300 && resp.file) {
          resolve(resp.file);
        } else {
          reject(new Error(resp.error || `上传失败 (${xhr.status})`));
        }
      };
      xhr.onerror = () => reject(new Error('网络错误，上传中断'));
      xhr.onabort = () => reject(new Error('已取消上传'));
      xhr.send(file);
    });
  }

  function renderProgress(container, info, filename) {
    if (!container) return;
    container.hidden = false;
    container.innerHTML =
      `<div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;">` +
        `<span>正在上传：<strong>${esc(filename)}</strong> (${info.pct}%)</span>` +
        `<span class="muted">${formatBytes(info.loaded)} / ${formatBytes(info.total)} · ${formatBytes(info.speed)}/s</span>` +
      `</div>` +
      `<div class="progress-bar-track"><div class="progress-bar-fill" style="width:${info.pct}%"></div></div>`;
  }

  /* ---------------- 登录与初始化 ---------------- */
  async function boot() {
    if (window.location.protocol === 'file:') {
      $('#offline-banner').hidden = false;
      return;
    }
    try {
      const auth = await api('/api/auth/me');
      if (auth.isDefaultPassword) {
        $('#login-hint').hidden = false;
      }
      if (auth.authenticated) {
        showApp();
      }
    } catch (_) {
      $('#offline-banner').hidden = false;
    }
  }

  async function showApp() {
    $('#login-view').hidden = true;
    $('#app-view').hidden = false;
    await refreshAllData();
    switchTab(state.tab);
  }

  async function refreshAllData() {
    const [siteData, uploadsData, subsData, mailCfg, analyticsData] = await Promise.all([
      api('/api/site-data'),
      api('/api/uploads'),
      api('/api/subscribers').catch(() => ({ items: [], total: 0 })),
      api('/api/mail/config').catch(() => state.mailConfig),
      api('/api/analytics/summary?range=' + encodeURIComponent(state.analyticsRange || '7d')).catch(() => null)
    ]);
    state.data = siteData;
    state.uploads = uploadsData;
    state.subscribers = subsData || { items: [], total: 0 };
    if (mailCfg) state.mailConfig = mailCfg;
    if (analyticsData) state.analytics = analyticsData;
    const sc = getSiteContent();
    if (!sectionStage.home.dirty && !sectionStage.home.saved) {
      state.homeDraft = JSON.parse(JSON.stringify(sc.home));
    }
    if (!sectionStage.profile.dirty && !sectionStage.profile.saved) {
      state.profileDraft = JSON.parse(JSON.stringify(sc.profile));
    }
    if (!sectionStage.global.dirty && !sectionStage.global.saved) {
      state.globalDraft = JSON.parse(JSON.stringify(sc.global));
    }
    if (!sectionStage.festivals.dirty && !sectionStage.festivals.saved) {
      state.festivalsDraft = JSON.parse(JSON.stringify(sc.festivals));
    }
    syncSidebarCounts();
    syncAnalyticsBadge();
    const countSubsEl = $('#count-subscribers');
    if (countSubsEl) countSubsEl.textContent = (state.subscribers.items || []).length;
    $('#count-uploads').textContent = uploadsData.items.length;
    $('#sync-status').textContent = `已同步 · ${new Date(siteData.updatedAt || Date.now()).toLocaleTimeString('zh-CN', { hour12: false })}`;
    syncNavPendingDots();
    renderCurrentTab();
  }

  function formatCompactCount(n) {
    const v = Number(n) || 0;
    if (v >= 10000) return (v / 10000).toFixed(1).replace(/\.0$/, '') + 'w';
    if (v >= 1000) return (v / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return String(v);
  }

  function syncAnalyticsBadge() {
    const el = $('#count-analytics-today');
    if (!el) return;
    const todayPv = state.analytics && state.analytics.meta ? state.analytics.meta.todayPv : 0;
    el.textContent = formatCompactCount(todayPv);
    el.title = `今日累计页面浏览量：${todayPv}`;
  }

  function stopAnalyticsTimer() {
    if (state.analyticsTimer) {
      clearInterval(state.analyticsTimer);
      state.analyticsTimer = null;
    }
  }

  function syncAnalyticsTimer() {
    stopAnalyticsTimer();
    if (state.tab === 'analytics' && state.analyticsAutoRefresh) {
      state.analyticsTimer = setInterval(() => {
        if (state.tab === 'analytics' && !document.hidden) {
          refreshAnalytics(true);
        }
      }, 30000);
    }
  }

  async function refreshAnalytics(silent) {
    try {
      const data = await api('/api/analytics/summary?range=' + encodeURIComponent(state.analyticsRange || '7d'));
      state.analytics = data;
      syncAnalyticsBadge();
      if (state.tab === 'analytics') renderAnalyticsPanel();
      if (!silent) toast('访问统计数据已刷新');
    } catch (err) {
      if (!silent) toast(err.message, 'err');
    }
  }

  function syncSidebarCounts() {
    $('#count-games').textContent = (state.data.games || []).length;
    $('#count-films').textContent = (state.data.films || []).length;
    const countNewsEl = $('#count-news');
    if (countNewsEl) countNewsEl.textContent = (state.data.news || []).length;
    $('#count-people').textContent = (state.data.people || []).length;
    const badgeFest = $('#badge-festivals');
    if (badgeFest) {
      const f = state.festivalsDraft || getSiteContent().festivals;
      const af = f && f.activeFestival;
      badgeFest.textContent = (af === 'spring' || af === 'newyear' || af === 'cny')
        ? '新春'
        : ((af === 'winter' || af === 'christmas') ? '冬日' : '关');
    }
  }

  /* ---------------- 全板块统一「先保存、后上传」状态机（左边保存 · 右边上传） ---------------- */
  const SECTION_BAR_META = {
    home: { label: '官网主页', previewHref: 'index.html', previewLabel: '预览首页' },
    games: { label: '游戏作品', previewHref: 'games.html', previewLabel: '预览游戏页' },
    films: { label: '影片作品', previewHref: 'films.html', previewLabel: '预览影片页' },
    news: { label: '动态 / 新闻', previewHref: 'news.html', previewLabel: '预览动态页' },
    people: { label: '团队成员', previewHref: 'people.html', previewLabel: '预览成员页' },
    profile: { label: '工作室简介', previewHref: 'profile.html', previewLabel: '预览简介页' },
    global: { label: '全局与页脚', previewHref: 'index.html', previewLabel: '预览官网' },
    festivals: { label: '节日彩蛋', previewHref: 'index.html', previewLabel: '预览官网' }
  };
  const sectionStage = {
    home: { dirty: false, saved: false, savedAt: '' },
    games: { dirty: false, saved: false, savedAt: '' },
    films: { dirty: false, saved: false, savedAt: '' },
    news: { dirty: false, saved: false, savedAt: '' },
    people: { dirty: false, saved: false, savedAt: '' },
    profile: { dirty: false, saved: false, savedAt: '' },
    global: { dirty: false, saved: false, savedAt: '' },
    festivals: { dirty: false, saved: false, savedAt: '' }
  };

  function syncNavPendingDots() {
    $$('.nav-item').forEach((btn) => {
      const st = sectionStage[btn.dataset.tab];
      if (!st) return;
      btn.classList.toggle('has-pending', Boolean(st.dirty && !st.saved));
      btn.classList.toggle('has-saved', Boolean(st.saved));
    });
  }

  function renderSectionBarHtml(tab) {
    const meta = SECTION_BAR_META[tab];
    const st = sectionStage[tab];
    if (!meta || !st) return '';
    let statusHtml = `<span class="muted">修改或排序后，请先点左侧「保存」，再点右侧「上传」同步到官网。</span>`;
    if (st.saved) {
      statusHtml = `<span class="save-bar-status is-saved">✓ 已保存草稿（${esc(st.savedAt)}）— 请点击右侧「上传」同步到官网</span>`;
    } else if (st.dirty) {
      statusHtml = `<span class="save-bar-status is-dirty">● 有未保存的修改 — 请先点「保存」确认，再点「上传」</span>`;
    }
    return `
      <div class="editor-save-bar">
        ${statusHtml}
        <div class="editor-save-bar__actions">
          ${meta.previewHref ? `<a class="btn btn--ghost btn--sm" href="${meta.previewHref}" target="_blank" rel="noopener">${meta.previewLabel} ↗</a>` : ''}
          <button type="button" class="btn btn--save-step ${st.dirty && !st.saved ? 'is-dirty-focus' : ''}" data-panel-save="${tab}">保存</button>
          <button type="button" class="btn btn--primary btn--upload-step ${st.saved ? 'is-ready' : 'is-locked'}" data-panel-upload="${tab}">${st.saved ? '↑ 上传' : '上传'}</button>
        </div>
      </div>`;
  }

  function updateSectionBarDOM(tab) {
    const host = $('#bar-' + tab);
    if (host) host.innerHTML = renderSectionBarHtml(tab);
    syncNavPendingDots();
  }

  function markSectionDirty(tab) {
    const st = sectionStage[tab];
    if (!st) return;
    st.dirty = true;
    st.saved = false;
    updateSectionBarDOM(tab);
  }

  function handlePanelSave(tab) {
    const st = sectionStage[tab];
    const meta = SECTION_BAR_META[tab];
    if (!st || !meta) return;
    if (tab === 'home') syncHomeFormToDraft();
    if (tab === 'profile') syncProfileFormToDraft();
    if (tab === 'global') syncGlobalFormToDraft();
    if (tab === 'festivals') syncFestivalsFormToDraft();

    try {
      const snap = tab === 'home' ? state.homeDraft
        : tab === 'profile' ? state.profileDraft
        : tab === 'global' ? state.globalDraft
        : tab === 'festivals' ? state.festivalsDraft
        : (state.data[tab] || []);
      localStorage.setItem('playtafa_admin_draft_' + tab, JSON.stringify(snap));
    } catch (_) {}

    st.dirty = false;
    st.saved = true;
    st.savedAt = new Date().toLocaleTimeString('zh-CN', { hour12: false });
    updateSectionBarDOM(tab);
    toast(`已保存「${meta.label}」草稿，现在请点击右侧「上传」同步到官网！`);
  }

  async function handlePanelUpload(tab) {
    const st = sectionStage[tab];
    const meta = SECTION_BAR_META[tab];
    if (!st || !meta) return;
    if (!st.saved) {
      toast('请先点击左侧「保存」按钮确认修改，再点击右侧「上传」发布到官网', 'err');
      const saveBtn = document.querySelector(`[data-panel-save="${tab}"]`);
      if (saveBtn) {
        saveBtn.classList.add('is-dirty-focus');
        saveBtn.focus();
      }
      return;
    }

    const uploadBtn = document.querySelector(`[data-panel-upload="${tab}"]`);
    if (uploadBtn) {
      uploadBtn.disabled = true;
      uploadBtn.textContent = '上传中...';
    }
    try {
      if (tab === 'home') {
        const res = await api('/api/site-content', { method: 'PUT', body: { home: state.homeDraft } });
        if (res && res.siteContent) {
          state.data.siteContent = res.siteContent;
          state.homeDraft = JSON.parse(JSON.stringify(res.siteContent.home));
        }
      } else if (tab === 'profile') {
        const res = await api('/api/site-content', { method: 'PUT', body: { profile: state.profileDraft } });
        if (res && res.siteContent) {
          state.data.siteContent = res.siteContent;
          state.profileDraft = JSON.parse(JSON.stringify(res.siteContent.profile));
        }
      } else if (tab === 'global') {
        const res = await api('/api/site-content', { method: 'PUT', body: { global: state.globalDraft } });
        if (res && res.siteContent) {
          state.data.siteContent = res.siteContent;
          state.globalDraft = JSON.parse(JSON.stringify(res.siteContent.global));
        }
      } else if (tab === 'festivals') {
        const res = await api('/api/site-content', { method: 'PUT', body: { festivals: state.festivalsDraft } });
        if (res && res.siteContent) {
          state.data.siteContent = res.siteContent;
          state.festivalsDraft = JSON.parse(JSON.stringify(res.siteContent.festivals));
        }
      } else if (['games', 'films', 'news', 'people'].includes(tab)) {
        const res = await api(`/api/collection/${tab}`, { method: 'PUT', body: { items: state.data[tab] || [] } });
        if (res && Array.isArray(res.items)) {
          state.data[tab] = res.items;
        }
      }

      try { localStorage.removeItem('playtafa_admin_draft_' + tab); } catch (_) {}
      st.dirty = false;
      st.saved = false;
      st.savedAt = '';
      $('#sync-status').textContent = `已同步 · ${new Date().toLocaleTimeString('zh-CN', { hour12: false })}`;
      syncSidebarCounts();
      syncNavPendingDots();
      renderCurrentTab();
      toast(`✓ 「${meta.label}」已成功上传并同步到官网！`);
    } catch (err) {
      toast(err.message, 'err');
      if (uploadBtn) {
        uploadBtn.disabled = false;
        uploadBtn.textContent = '↑ 上传';
      }
    }
  }

  function slugifyClientId(raw, fallbackPrefix) {
    const clean = String(raw || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return clean || `${fallbackPrefix}-${Date.now().toString(36).slice(-5)}`;
  }

  const TAB_META = {
    home: { title: '官网主页编辑', desc: '编辑首页开场宣言、活态动态系统视频卡片、原型实验板块、项目展示、展览与合作伙伴全部图文及视频。', btn: '' },
    games: { title: '游戏作品管理', desc: '发布新游戏、上传实机视频与大体积安装包，支持拖拽调整顺序；完成后请点击底部「保存」→「上传」。', btn: '+ 发布新游戏' },
    films: { title: '影片作品管理', desc: '上传与管理动态影像艺术、毕业季短片与展示作品，支持拖拽调整顺序；完成后请点击底部「保存」→「上传」。', btn: '+ 新增影片' },
    news: { title: '动态 / 新闻管理', desc: '发布与编辑工作室动态、展览讯息与对谈，支持拖拽排序；完成后请点击底部「保存」→「上传」。', btn: '+ 发布新动态' },
    people: { title: '团队成员管理', desc: '维护工作室成员头像、职位、简介与参与项目，支持首字母排序与拖拽调整；完成后请点击底部「保存」→「上传」。', btn: '+ 新增成员' },
    profile: { title: '工作室简介页编辑', desc: '自由增删、拖拽排序工作室简介页（profile.html）的文字段落、巨幅引语、大合照与展示视频。', btn: '' },
    global: { title: '全站导航、开场动画与页脚', desc: '统一管理品牌名、顶部菜单、开场加载动画文案、各页标题副标题、联系邮箱与社媒外链。', btn: '' },
    festivals: { title: '季节与节日彩蛋管理', desc: '按季节或节日一键开关克制的氛围动效与物理微互动（当前内置冬日初雪、新年春节双主题，预留毕业季等拓展位）。', btn: '' },
    analytics: { title: '网站访问量监测', desc: '实时监测官网浏览量（PV）、独立访客（UV）、网页即玩与安装包下载热度、来源渠道及设备分布（无 Cookie 隐私脱敏）。', btn: '导出统计报表 (CSV)' },
    subscribers: { title: '订阅用户与邮箱提醒', desc: '查看官网页脚收集的全部订阅邮箱，支持一键复制/导出 CSV，并可配置 SMTP 实时邮件提醒到你的个人邮箱。', btn: '导出 CSV 名单' },
    uploads: { title: '上传资源库', desc: '查看已上传到 uploads/ 目录的安装包、实机视频与图片素材，支持一键复制路径与清理。', btn: '' },
    settings: { title: '系统与迁云设置', desc: '修改后台登录密码、备份数据配置，查看后续无缝迁移云端对象存储的路径。', btn: '' }
  };

  function switchTab(tab) {
    state.tab = tab;
    $$('.nav-item').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tab));
    ['home', 'games', 'films', 'news', 'people', 'profile', 'global', 'festivals', 'analytics', 'subscribers', 'uploads', 'settings'].forEach((k) => {
      const el = $('#panel-' + k);
      if (el) el.hidden = k !== tab;
    });
    const meta = TAB_META[tab];
    $('#view-title').textContent = meta.title;
    $('#view-desc').textContent = meta.desc;
    const addBtn = $('#btn-primary-add');
    if (meta.btn) {
      addBtn.hidden = false;
      addBtn.textContent = meta.btn;
    } else {
      addBtn.hidden = true;
    }
    syncAnalyticsTimer();
    if (tab === 'analytics') {
      renderCurrentTab();
      refreshAnalytics(true);
    } else {
      renderCurrentTab();
    }
  }

  function renderCurrentTab() {
    if (state.tab === 'home') renderHomeEditor();
    if (state.tab === 'games') renderGamesList();
    if (state.tab === 'films') renderFilmsList();
    if (state.tab === 'news') renderNewsList();
    if (state.tab === 'people') renderPeopleList();
    if (state.tab === 'profile') renderProfileEditor();
    if (state.tab === 'global') renderGlobalEditor();
    if (state.tab === 'festivals') renderFestivalsEditor();
    if (state.tab === 'analytics') renderAnalyticsPanel();
    if (state.tab === 'subscribers') renderSubscribersPanel();
    if (state.tab === 'uploads') renderUploadsList();
  }

  /* ---------------- 通用拖拽排序工具（支持纵向列表 & 网格，不干扰表单文本选中） ---------------- */
  const DRAG_GRIP_SVG = '<span class="drag-handle" title="按住拖拽调整顺序" aria-hidden="true"><svg viewBox="0 0 16 16" fill="currentColor"><circle cx="5.5" cy="3.5" r="1.3"/><circle cx="10.5" cy="3.5" r="1.3"/><circle cx="5.5" cy="8" r="1.3"/><circle cx="10.5" cy="8" r="1.3"/><circle cx="5.5" cy="12.5" r="1.3"/><circle cx="10.5" cy="12.5" r="1.3"/></svg></span>';

  function bindDragSort(container, opts) {
    if (!container) return;
    const itemSelector = opts.itemSelector;
    const axis = opts.axis || 'y';
    const handleOnly = Boolean(opts.handleOnly);
    const items = $$(itemSelector, container);
    if (items.length < 2) return;

    let fromIdx = -1;
    let overEl = null;
    let placeAfter = false;

    function clearOver() {
      if (overEl) {
        overEl.classList.remove('is-drag-over-before', 'is-drag-over-after', 'is-drag-over-left', 'is-drag-over-right');
        overEl = null;
      }
    }

    items.forEach((el, idx) => {
      if (!handleOnly) {
        el.setAttribute('draggable', 'true');
      } else {
        el.setAttribute('draggable', 'false');
        const head = el.querySelector('.repeater-item__head') || el.querySelector('.drag-handle');
        if (head) {
          head.addEventListener('pointerdown', (e) => {
            if (e.target.closest('button, a, input, textarea, select')) return;
            el.setAttribute('draggable', 'true');
          });
          head.addEventListener('pointerup', () => el.setAttribute('draggable', 'false'));
        }
      }

      el.addEventListener('dragstart', (e) => {
        if (!handleOnly && e.target && e.target.closest && e.target.closest('button, a, input, textarea, select')) {
          e.preventDefault();
          return;
        }
        fromIdx = idx;
        el.classList.add('is-dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          try { e.dataTransfer.setData('text/plain', String(idx)); } catch (_) {}
        }
      });

      el.addEventListener('dragend', () => {
        el.classList.remove('is-dragging');
        if (handleOnly) el.setAttribute('draggable', 'false');
        clearOver();
        fromIdx = -1;
      });

      el.addEventListener('dragover', (e) => {
        if (fromIdx < 0) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
        if (idx === fromIdx) {
          clearOver();
          return;
        }
        const rect = el.getBoundingClientRect();
        const after = axis === 'x'
          ? (e.clientX > rect.left + rect.width * 0.5)
          : (e.clientY > rect.top + rect.height * 0.5);
        if (overEl !== el || placeAfter !== after) {
          clearOver();
          overEl = el;
          placeAfter = after;
          if (axis === 'x') {
            el.classList.add(after ? 'is-drag-over-right' : 'is-drag-over-left');
          } else {
            el.classList.add(after ? 'is-drag-over-after' : 'is-drag-over-before');
          }
        }
      });

      el.addEventListener('drop', (e) => {
        if (fromIdx < 0) return;
        e.preventDefault();
        const src = fromIdx;
        let dest = idx + (placeAfter ? 1 : 0);
        if (src < dest) dest -= 1;
        clearOver();
        el.classList.remove('is-dragging');
        fromIdx = -1;
        if (src !== dest && dest >= 0 && dest < items.length) {
          opts.onReorder(src, dest);
        }
      });
    });
  }

  async function reorderCollectionByDrag(col, fromIdx, toIdx) {
    const list = state.data[col] || [];
    if (fromIdx < 0 || toIdx < 0 || fromIdx >= list.length || toIdx >= list.length || fromIdx === toIdx) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    markSectionDirty(col);
    renderCurrentTab();
    toast('顺序已调整，请点击底部「保存」→「上传」发布到官网');
  }

  /* ---------------- 0. 主页编辑（index.html 全部图文与视频） ---------------- */
  function syncHomeFormToDraft() {
    const form = $('#home-editor-form');
    if (!form || !state.homeDraft) return;
    const val = (name) => ($('[name="' + name + '"]', form)?.value ?? '').trim();
    const prevVis = (state.homeDraft.visibility && typeof state.homeDraft.visibility === 'object')
      ? state.homeDraft.visibility
      : {};
    state.homeDraft.visibility = {
      hero: prevVis.hero !== false,
      intro: prevVis.intro !== false,
      systems: prevVis.systems !== false,
      prototype: prevVis.prototype !== false,
      projects: prevVis.projects !== false,
      exhibitions: prevVis.exhibitions !== false,
      partners: prevVis.partners !== false
    };
    $$('[data-home-vis]', form).forEach((cb) => {
      const k = cb.dataset.homeVis;
      if (k && Object.prototype.hasOwnProperty.call(state.homeDraft.visibility, k)) {
        state.homeDraft.visibility[k] = Boolean(cb.checked);
      }
    });
    state.homeDraft.intro = {
      line1: val('intro_line1'),
      line2: val('intro_line2'),
      line3: val('intro_line3')
    };
    state.homeDraft.systems = $$('[data-sys-idx]', form).map((el, i) => {
      const srcVal = ($('[data-sys-source]', el)?.value ?? '').trim();
      const parts = srcVal ? srcVal.split(':') : [];
      return {
        sourceType: parts[0] === 'game' || parts[0] === 'film' ? parts[0] : '',
        sourceId: parts.length > 1 ? parts.slice(1).join(':') : '',
        title: ($('[data-sys-title]', el)?.value ?? '').trim(),
        desc: ($('[data-sys-desc]', el)?.value ?? '').trim(),
        video: ($(`input[name="sys_video_${i}"]`, el)?.value ?? '').trim(),
        poster: ($(`input[name="sys_poster_${i}"]`, el)?.value ?? '').trim()
      };
    });
    state.homeDraft.prototypeSection = {
      heading: val('proto_heading'),
      extraVideo: val('proto_extraVideo')
    };
    state.homeDraft.projectsSection = {
      heading: val('proj_heading'),
      items: $$('[data-proj-idx]', form).map((el, i) => {
        const srcVal = ($('[data-proj-source]', el)?.value ?? '').trim();
        const parts = srcVal ? srcVal.split(':') : [];
        return {
          id: ($('[data-proj-id]', el)?.value ?? '').trim() || ('proj-' + i),
          sourceType: parts[0] === 'game' || parts[0] === 'film' ? parts[0] : '',
          sourceId: parts.length > 1 ? parts.slice(1).join(':') : '',
          title: ($('[data-proj-title]', el)?.value ?? '').trim(),
          video: ($(`input[name="proj_video_${i}"]`, el)?.value ?? '').trim()
        };
      })
    };
    state.homeDraft.transitionHeading = val('transitionHeading');
    state.homeDraft.exhibitions = {
      heading: val('exh_heading'),
      subheading: val('exh_subheading'),
      video: val('exh_video')
    };
    state.homeDraft.partners = {
      heading: val('partners_heading'),
      items: $$('[data-partner-idx]', form).map((el) => ({
        name: ($('[data-partner-name]', el)?.value ?? '').trim(),
        href: ($('[data-partner-href]', el)?.value ?? '').trim() || '#'
      }))
    };
  }

  function renderHomeEditor() {
    const panel = $('#panel-home');
    if (!panel) return;
    if (!state.homeDraft) state.homeDraft = JSON.parse(JSON.stringify(getSiteContent().home));
    const h = state.homeDraft;
    const vis = Object.assign(
      { hero: true, intro: true, systems: true, prototype: true, projects: true, exhibitions: true, partners: true },
      (h.visibility && typeof h.visibility === 'object') ? h.visibility : {}
    );
    h.visibility = vis;
    const HOME_SECTION_LABELS = {
      hero: '首屏轮播 Banner',
      intro: '1. 开场三段宣言',
      systems: '2. 活态动态系统视频卡片',
      prototype: '3. 原型实验板块（主打新作区）',
      projects: '4. 项目方向展示卡片',
      exhibitions: '5. 转场语与展览板块',
      partners: '6. 合作伙伴标签'
    };
    const visSwitchHtml = (key) => {
      const shown = vis[key] !== false;
      return `
        <label class="section-vis-toggle ${shown ? 'is-visible' : 'is-hidden'}" data-home-vis-wrap="${key}" title="${shown ? '当前在前台首页显示，关闭后将在首页隐藏该板块' : '当前已在前台首页隐藏，开启后恢复显示'}">
          <span class="section-vis-toggle__label">${shown ? '前台显示' : '已隐藏'}</span>
          <span class="pt-switch pt-switch--sm">
            <input type="checkbox" data-home-vis="${key}" ${shown ? 'checked' : ''} />
            <span class="pt-switch__track"></span>
          </span>
        </label>`;
    };
    const hiddenNoteHtml = (key, canExpand = true) => `
      <div class="section-hidden-note">
        <span>该板块当前已在前台首页隐藏（所有已填写内容均已保留，开启右上角开关可随时恢复）</span>
        ${canExpand ? `<button type="button" class="btn btn--ghost btn--sm" data-toggle-hidden-body="${key}">展开编辑</button>` : ''}
      </div>`;
    const games = state.data.games || [];
    const films = state.data.films || [];
    const heroGames = games.filter((g) => g.featuredInHero);
    const heroFilms = films.filter((f) => f.featuredInHero);
    const heroTotal = heroGames.length + heroFilms.length;
    const featuredGame = games.find((g) => g.featuredOnHome) || games[0];

    const buildWorkOptionsHtml = (selectedVal, placeholder) => {
      const gameOpts = games.map((g) => {
        const v = `game:${g.id}`;
        return `<option value="${esc(v)}" ${selectedVal === v ? 'selected' : ''}>[游戏] ${esc(g.displayTitle || g.title)}</option>`;
      }).join('');
      const filmOpts = films.map((f) => {
        const v = `film:${f.id}`;
        return `<option value="${esc(v)}" ${selectedVal === v ? 'selected' : ''}>[影片] ${esc(f.title)}</option>`;
      }).join('');
      return `
        <option value="">${esc(placeholder)}</option>
        ${gameOpts ? `<optgroup label="游戏作品（${games.length}）">${gameOpts}</optgroup>` : ''}
        ${filmOpts ? `<optgroup label="影片作品（${films.length}）">${filmOpts}</optgroup>` : ''}`;
    };

    const resolveWorkSnapshot = (srcVal) => {
      if (!srcVal) return null;
      const idx = srcVal.indexOf(':');
      if (idx < 0) return null;
      const kind = srcVal.slice(0, idx);
      const id = srcVal.slice(idx + 1);
      if (kind === 'game') {
        const g = games.find((x) => x.id === id);
        if (!g) return null;
        return {
          sourceType: 'game',
          sourceId: g.id,
          title: g.displayTitle || g.title || '',
          desc: g.tagline || g.homeSubtitle || g.heroDesc || '',
          video: g.video || '',
          poster: g.poster || g.heroImg || ''
        };
      }
      if (kind === 'film') {
        const f = films.find((x) => x.id === id);
        if (!f) return null;
        return {
          sourceType: 'film',
          sourceId: f.id,
          title: f.title || '',
          desc: f.desc || '',
          video: f.video || '',
          poster: f.poster || ''
        };
      }
      return null;
    };

    panel.innerHTML = `
      <form id="home-editor-form" class="page-editor-stack">
        <div class="callout-bar ${vis.hero ? '' : 'is-section-hidden'}" data-home-sec-card="hero">
          <div class="callout-bar__text">
            <strong>首屏轮播 Banner（共 ${heroTotal} 项：游戏 ${heroGames.length} · 影片 ${heroFilms.length}）与首页主打新作</strong>
            <p class="muted">游戏与影片均可在各自编辑面板勾选「加入首页首屏轮播 Banner」，点击下方任意作品可直接弹出编辑：</p>
            <div class="callout-bar__links">
              ${heroGames.map((g) => `<button type="button" class="btn btn--secondary btn--sm" data-edit="game" data-id="${esc(g.id)}">轮播[游戏]：${esc(g.title)} ✎</button>`).join('')}
              ${heroFilms.map((f) => `<button type="button" class="btn btn--secondary btn--sm" data-edit="film" data-id="${esc(f.id)}">轮播[影片]：${esc(f.title)} ✎</button>`).join('')}
              ${featuredGame ? `<button type="button" class="btn btn--secondary btn--sm" data-edit="game" data-id="${esc(featuredGame.id)}">主打新作：${esc(featuredGame.title)} ✎</button>` : ''}
            </div>
          </div>
          <div class="form-section__actions">
            <button type="button" class="btn btn--ghost btn--sm" data-jump-tab="games">游戏管理 →</button>
            <button type="button" class="btn btn--ghost btn--sm" data-jump-tab="films">影片管理 →</button>
            ${visSwitchHtml('hero')}
          </div>
          ${hiddenNoteHtml('hero', false)}
        </div>

        <div class="form-section ${vis.intro ? '' : 'is-section-hidden'}" data-home-sec-card="intro">
          <h3 class="form-section__title" style="flex-wrap:wrap;gap:8px;">
            <span>1. 开场三段宣言（首屏轮播下方）</span>
            <div class="form-section__actions">
              ${visSwitchHtml('intro')}
            </div>
          </h3>
          ${hiddenNoteHtml('intro')}
          <div class="form-section__body">
            <div class="stack-form" style="margin-top:0;">
              <label class="field"><span>第一段宣言（左上主标题）</span><input type="text" name="intro_line1" value="${esc(h.intro.line1)}" /></label>
              <label class="field"><span>第二段宣言（中列错位标题）</span><input type="text" name="intro_line2" value="${esc(h.intro.line2)}" /></label>
              <label class="field"><span>第三段宣言（吸顶引导标题）</span><input type="text" name="intro_line3" value="${esc(h.intro.line3)}" /></label>
            </div>
          </div>
        </div>

        <div class="form-section ${vis.systems ? '' : 'is-section-hidden'}" data-home-sec-card="systems">
          <h3 class="form-section__title" style="flex-wrap:wrap;gap:8px;">
            <span>2. 活态动态系统视频卡片（共 ${h.systems.length} 张）</span>
            <div class="form-section__actions">
              <select id="quick-add-sys-source" class="btn btn--secondary btn--sm" style="padding:5px 10px;max-width:240px;">
                ${buildWorkOptionsHtml('', '+ 从游戏 / 影片直接添加卡片…')}
              </select>
              <button type="button" id="btn-add-home-sys" class="btn btn--secondary btn--sm">+ 添加自定义卡片</button>
              ${visSwitchHtml('systems')}
            </div>
          </h3>
          ${hiddenNoteHtml('systems')}
          <div class="form-section__body">
            <div class="repeater-list" id="home-systems-repeater">
              ${h.systems.length ? h.systems.map((s, i) => {
                const curSrc = (s.sourceType && s.sourceId) ? `${s.sourceType}:${s.sourceId}` : '';
                const badgeHtml = s.sourceType === 'game'
                  ? '<span class="tag-pill tag-pill--blue" style="margin-left:6px;">关联游戏</span>'
                  : (s.sourceType === 'film' ? '<span class="tag-pill tag-pill--blue" style="margin-left:6px;">关联影片</span>' : '');
                return `
                <div class="repeater-item" data-sys-idx="${i}">
                  <div class="repeater-item__head">
                    <span class="repeater-item__title">${DRAG_GRIP_SVG}<span>系统卡片 #${i + 1}${s.title ? ' · ' + esc(s.title) : ''}${badgeHtml}</span></span>
                    <div class="repeater-ops">
                      ${curSrc ? `<button type="button" class="btn btn--ghost btn--sm" data-sys-resync="${i}" title="从关联的游戏/影片重新拉取最新标题、简介和视频">同步最新 ↻</button>` : ''}
                      <button type="button" class="btn btn--ghost btn--sm" data-home-move="systems" data-idx="${i}" data-dir="-1" ${i === 0 ? 'disabled' : ''}>↑</button>
                      <button type="button" class="btn btn--ghost btn--sm" data-home-move="systems" data-idx="${i}" data-dir="1" ${i === h.systems.length - 1 ? 'disabled' : ''}>↓</button>
                      <button type="button" class="btn btn--danger btn--sm" data-home-del="systems" data-idx="${i}">删除</button>
                    </div>
                  </div>
                  <label class="field" style="margin-bottom:10px;">
                    <span>内容来源（从已有游戏 / 影片一键引入，选后自动填充且首页卡片可直接点击跳转）</span>
                    <select data-sys-source data-idx="${i}">
                      ${buildWorkOptionsHtml(curSrc, '自定义手动填写（不关联具体作品）')}
                    </select>
                  </label>
                  <div class="grid-2">
                    <label class="field"><span>卡片标题</span><input type="text" data-sys-title value="${esc(s.title)}" placeholder="例如：数字生命体" /></label>
                    <label class="field"><span>副标题说明</span><input type="text" data-sys-desc value="${esc(s.desc)}" placeholder="例如：以新技术创造全新的生命形态" /></label>
                  </div>
                  <div class="grid-2">
                    ${mediaFieldHtml({ name: `sys_video_${i}`, label: '卡片背景视频（.mp4 / .webm）', value: s.video, category: 'videos' })}
                    ${mediaFieldHtml({ name: `sys_poster_${i}`, label: '视频封面图（可选，支持 GIF 动图）', value: s.poster, category: 'images' })}
                  </div>
                </div>`;
              }).join('') : '<p class="muted">暂无卡片，可直接从上方「从游戏 / 影片直接添加卡片」选择或点击「+ 添加自定义卡片」。</p>'}
            </div>
          </div>
        </div>

        <div class="form-section ${vis.prototype ? '' : 'is-section-hidden'}" data-home-sec-card="prototype">
          <h3 class="form-section__title" style="flex-wrap:wrap;gap:8px;">
            <span>3. 原型实验板块（主打新作区）</span>
            <div class="form-section__actions">
              ${visSwitchHtml('prototype')}
            </div>
          </h3>
          ${hiddenNoteHtml('prototype')}
          <div class="form-section__body">
            <div class="grid-2">
              <label class="field"><span>左侧吸顶主标题</span><input type="text" name="proto_heading" value="${esc(h.prototypeSection.heading)}" /></label>
              ${mediaFieldHtml({ name: 'proto_extraVideo', label: '板块底部补充展示视频（留空则隐藏）', value: h.prototypeSection.extraVideo, category: 'videos' })}
            </div>
          </div>
        </div>

        <div class="form-section ${vis.projects ? '' : 'is-section-hidden'}" data-home-sec-card="projects">
          <h3 class="form-section__title" style="flex-wrap:wrap;gap:8px;">
            <span>4. 项目方向展示卡片（共 ${h.projectsSection.items.length} 张）</span>
            <div class="form-section__actions">
              <select id="quick-add-proj-source" class="btn btn--secondary btn--sm" style="padding:5px 10px;max-width:240px;">
                ${buildWorkOptionsHtml('', '+ 从游戏 / 影片直接添加卡片…')}
              </select>
              <button type="button" id="btn-add-home-proj" class="btn btn--secondary btn--sm">+ 添加自定义卡片</button>
              ${visSwitchHtml('projects')}
            </div>
          </h3>
          ${hiddenNoteHtml('projects')}
          <div class="form-section__body">
            <label class="field" style="margin-bottom:12px;">
              <span>左侧吸顶主标题</span>
              <input type="text" name="proj_heading" value="${esc(h.projectsSection.heading)}" />
            </label>
            <div class="repeater-list" id="home-projects-repeater">
              ${h.projectsSection.items.map((it, i) => {
                const curSrc = (it.sourceType && it.sourceId) ? `${it.sourceType}:${it.sourceId}` : '';
                return `
                <div class="repeater-item" data-proj-idx="${i}">
                  <div class="repeater-item__head">
                    <span class="repeater-item__title">${DRAG_GRIP_SVG}<span>项目卡片 #${i + 1}${it.title ? ' · ' + esc(it.title) : ''}</span></span>
                    <div class="repeater-ops">
                      <button type="button" class="btn btn--ghost btn--sm" data-home-move="projects" data-idx="${i}" data-dir="-1" ${i === 0 ? 'disabled' : ''}>↑</button>
                      <button type="button" class="btn btn--ghost btn--sm" data-home-move="projects" data-idx="${i}" data-dir="1" ${i === h.projectsSection.items.length - 1 ? 'disabled' : ''}>↓</button>
                      <button type="button" class="btn btn--danger btn--sm" data-home-del="projects" data-idx="${i}">删除</button>
                    </div>
                  </div>
                  <label class="field" style="margin-bottom:10px;">
                    <span>内容来源（可选：从已有游戏 / 影片一键填充并自动跳转）</span>
                    <select data-proj-source data-idx="${i}">
                      ${buildWorkOptionsHtml(curSrc, '自定义手动填写（不关联具体作品）')}
                    </select>
                  </label>
                  <div class="grid-2">
                    <label class="field"><span>卡片标题</span><input type="text" data-proj-title value="${esc(it.title)}" placeholder="例如：视频、交互与实体媒体艺术" /></label>
                    <label class="field"><span>锚点 ID（例如 art / films / research）</span><input type="text" data-proj-id value="${esc(it.id)}" /></label>
                  </div>
                  ${mediaFieldHtml({ name: `proj_video_${i}`, label: '卡片背景视频（留空则渲染为纯文字卡片）', value: it.video, category: 'videos' })}
                </div>`;
              }).join('')}
            </div>
          </div>
        </div>

        <div class="form-section ${vis.exhibitions ? '' : 'is-section-hidden'}" data-home-sec-card="exhibitions">
          <h3 class="form-section__title" style="flex-wrap:wrap;gap:8px;">
            <span>5. 转场语与展览板块</span>
            <div class="form-section__actions">
              ${visSwitchHtml('exhibitions')}
            </div>
          </h3>
          ${hiddenNoteHtml('exhibitions')}
          <div class="form-section__body">
            <label class="field" style="margin-bottom:10px;">
              <span>全宽大字转场语</span>
              <input type="text" name="transitionHeading" value="${esc(h.transitionHeading)}" placeholder="例如：并最终成就……" />
            </label>
            <div class="grid-2" style="margin-bottom:10px;">
              <label class="field"><span>展览主标题</span><input type="text" name="exh_heading" value="${esc(h.exhibitions.heading)}" /></label>
              <label class="field"><span>展览副标题</span><input type="text" name="exh_subheading" value="${esc(h.exhibitions.subheading)}" /></label>
            </div>
            ${mediaFieldHtml({ name: 'exh_video', label: '展览展示视频（.mp4 / .webm）', value: h.exhibitions.video, category: 'videos' })}
          </div>
        </div>

        <div class="form-section ${vis.partners ? '' : 'is-section-hidden'}" data-home-sec-card="partners">
          <h3 class="form-section__title" style="flex-wrap:wrap;gap:8px;">
            <span>6. 合作伙伴标签（共 ${h.partners.items.length} 个）</span>
            <div class="form-section__actions">
              <button type="button" id="btn-add-home-partner" class="btn btn--secondary btn--sm">+ 添加合作伙伴</button>
              ${visSwitchHtml('partners')}
            </div>
          </h3>
          ${hiddenNoteHtml('partners')}
          <div class="form-section__body">
            <label class="field" style="margin-bottom:12px;">
              <span>板块主标题</span>
              <input type="text" name="partners_heading" value="${esc(h.partners.heading)}" />
            </label>
            <div class="repeater-list" id="home-partners-repeater">
              ${h.partners.items.map((pt, i) => `
                <div class="repeater-item" data-partner-idx="${i}">
                  <div class="repeater-item__head">
                    <span class="repeater-item__title">${DRAG_GRIP_SVG}<span>合作伙伴 #${i + 1}</span></span>
                    <div class="repeater-ops">
                      <button type="button" class="btn btn--ghost btn--sm" data-home-move="partners" data-idx="${i}" data-dir="-1" ${i === 0 ? 'disabled' : ''}>↑</button>
                      <button type="button" class="btn btn--ghost btn--sm" data-home-move="partners" data-idx="${i}" data-dir="1" ${i === h.partners.items.length - 1 ? 'disabled' : ''}>↓</button>
                      <button type="button" class="btn btn--danger btn--sm" data-home-del="partners" data-idx="${i}">删除</button>
                    </div>
                  </div>
                  <div class="grid-2">
                    <label class="field"><span>合作伙伴名称</span><input type="text" data-partner-name value="${esc(pt.name)}" placeholder="例如：中国联通" /></label>
                    <label class="field"><span>点击跳转链接（锚点或完整网址）</span><input type="text" data-partner-href value="${esc(pt.href)}" placeholder="#research 或 https://..." /></label>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <div id="bar-home" class="panel-action-bar">${renderSectionBarHtml('home')}</div>
      </form>`;

    bindMediaUploadInputs(panel);
    const homeFormEl = $('#home-editor-form', panel);
    if (homeFormEl) {
      homeFormEl.addEventListener('input', () => markSectionDirty('home'));
      homeFormEl.addEventListener('change', () => markSectionDirty('home'));
    }

    $$('[data-home-vis]', panel).forEach((cb) => {
      cb.addEventListener('change', () => {
        const key = cb.dataset.homeVis;
        const shown = Boolean(cb.checked);
        state.homeDraft.visibility[key] = shown;
        const wrap = $(`[data-home-vis-wrap="${key}"]`, panel);
        if (wrap) {
          wrap.classList.toggle('is-visible', shown);
          wrap.classList.toggle('is-hidden', !shown);
          wrap.title = shown ? '当前在前台首页显示，关闭后将在首页隐藏该板块' : '当前已在前台首页隐藏，开启后恢复显示';
          const lbl = $('.section-vis-toggle__label', wrap);
          if (lbl) lbl.textContent = shown ? '前台显示' : '已隐藏';
        }
        const card = $(`[data-home-sec-card="${key}"]`, panel);
        if (card) {
          card.classList.toggle('is-section-hidden', !shown);
          if (shown) {
            card.classList.remove('is-body-expanded');
          } else {
            card.classList.remove('is-body-expanded');
            const expBtn = $(`[data-toggle-hidden-body="${key}"]`, card);
            if (expBtn) expBtn.textContent = '展开编辑';
          }
        }
        markSectionDirty('home');
        const name = HOME_SECTION_LABELS[key] || key;
        toast(shown ? `已恢复「${name}」在前台显示，记得点击底部「保存」→「上传」` : `已将「${name}」设为隐藏，记得点击底部「保存」→「上传」`);
      });
    });

    $$('[data-toggle-hidden-body]', panel).forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.toggleHiddenBody;
        const card = $(`[data-home-sec-card="${key}"]`, panel);
        if (!card) return;
        const expanded = card.classList.toggle('is-body-expanded');
        btn.textContent = expanded ? '收起内容' : '展开编辑';
      });
    });

    $('#btn-add-home-sys', panel).addEventListener('click', () => {
      syncHomeFormToDraft();
      state.homeDraft.systems.push({ sourceType: '', sourceId: '', title: '', desc: '', video: '', poster: '' });
      renderHomeEditor();
    });
    const quickSysSel = $('#quick-add-sys-source', panel);
    if (quickSysSel) {
      quickSysSel.addEventListener('change', () => {
        const snap = resolveWorkSnapshot(quickSysSel.value);
        if (!snap) return;
        syncHomeFormToDraft();
        state.homeDraft.systems.push(snap);
        renderHomeEditor();
        toast(`已一键添加卡片「${snap.title}」，记得点击保存生效`);
      });
    }
    $$('[data-sys-source]', panel).forEach((sel) => {
      sel.addEventListener('change', () => {
        const idx = Number(sel.dataset.idx);
        const val = sel.value;
        syncHomeFormToDraft();
        if (!val) {
          state.homeDraft.systems[idx].sourceType = '';
          state.homeDraft.systems[idx].sourceId = '';
          renderHomeEditor();
          return;
        }
        const snap = resolveWorkSnapshot(val);
        if (snap) {
          state.homeDraft.systems[idx] = snap;
          renderHomeEditor();
          toast(`已自动填充「${snap.title}」的标题、简介与视频`);
        }
      });
    });
    $$('[data-sys-resync]', panel).forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.sysResync);
        syncHomeFormToDraft();
        const cur = state.homeDraft.systems[idx];
        if (!cur || !cur.sourceType || !cur.sourceId) return;
        const snap = resolveWorkSnapshot(`${cur.sourceType}:${cur.sourceId}`);
        if (snap) {
          state.homeDraft.systems[idx] = snap;
          renderHomeEditor();
          toast(`已同步「${snap.title}」的最新内容`);
        }
      });
    });
    $('#btn-add-home-proj', panel).addEventListener('click', () => {
      syncHomeFormToDraft();
      state.homeDraft.projectsSection.items.push({ id: 'project-' + (state.homeDraft.projectsSection.items.length + 1), sourceType: '', sourceId: '', title: '', video: '' });
      renderHomeEditor();
    });
    const quickProjSel = $('#quick-add-proj-source', panel);
    if (quickProjSel) {
      quickProjSel.addEventListener('change', () => {
        const snap = resolveWorkSnapshot(quickProjSel.value);
        if (!snap) return;
        syncHomeFormToDraft();
        state.homeDraft.projectsSection.items.push({
          id: snap.sourceId || ('project-' + (state.homeDraft.projectsSection.items.length + 1)),
          sourceType: snap.sourceType,
          sourceId: snap.sourceId,
          title: snap.title,
          video: snap.video
        });
        renderHomeEditor();
        toast(`已一键添加项目卡片「${snap.title}」，记得点击保存生效`);
      });
    }
    $$('[data-proj-source]', panel).forEach((sel) => {
      sel.addEventListener('change', () => {
        const idx = Number(sel.dataset.idx);
        const val = sel.value;
        syncHomeFormToDraft();
        if (!val) {
          state.homeDraft.projectsSection.items[idx].sourceType = '';
          state.homeDraft.projectsSection.items[idx].sourceId = '';
          renderHomeEditor();
          return;
        }
        const snap = resolveWorkSnapshot(val);
        if (snap) {
          const curId = state.homeDraft.projectsSection.items[idx].id || snap.sourceId;
          state.homeDraft.projectsSection.items[idx] = {
            id: curId,
            sourceType: snap.sourceType,
            sourceId: snap.sourceId,
            title: snap.title,
            video: snap.video
          };
          renderHomeEditor();
          toast(`已自动填充「${snap.title}」的标题与视频`);
        }
      });
    });
    $('#btn-add-home-partner', panel).addEventListener('click', () => {
      syncHomeFormToDraft();
      state.homeDraft.partners.items.push({ name: '', href: '#' });
      markSectionDirty('home');
      renderHomeEditor();
    });
    $$('[data-home-move]', panel).forEach((btn) => {
      btn.addEventListener('click', () => {
        syncHomeFormToDraft();
        const key = btn.dataset.homeMove;
        const idx = Number(btn.dataset.idx);
        const dir = Number(btn.dataset.dir);
        const arr = key === 'systems' ? state.homeDraft.systems : key === 'projects' ? state.homeDraft.projectsSection.items : state.homeDraft.partners.items;
        const target = idx + dir;
        if (target < 0 || target >= arr.length) return;
        const tmp = arr[idx]; arr[idx] = arr[target]; arr[target] = tmp;
        markSectionDirty('home');
        renderHomeEditor();
      });
    });
    $$('[data-home-del]', panel).forEach((btn) => {
      btn.addEventListener('click', () => {
        syncHomeFormToDraft();
        const key = btn.dataset.homeDel;
        const idx = Number(btn.dataset.idx);
        const arr = key === 'systems' ? state.homeDraft.systems : key === 'projects' ? state.homeDraft.projectsSection.items : state.homeDraft.partners.items;
        arr.splice(idx, 1);
        markSectionDirty('home');
        renderHomeEditor();
      });
    });
    bindDragSort($('#home-systems-repeater', panel), {
      itemSelector: '.repeater-item',
      handleOnly: true,
      onReorder: (from, to) => {
        syncHomeFormToDraft();
        const [m] = state.homeDraft.systems.splice(from, 1);
        state.homeDraft.systems.splice(to, 0, m);
        markSectionDirty('home');
        renderHomeEditor();
        toast('卡片顺序已调整，请点击底部「保存」→「上传」');
      }
    });
    bindDragSort($('#home-projects-repeater', panel), {
      itemSelector: '.repeater-item',
      handleOnly: true,
      onReorder: (from, to) => {
        syncHomeFormToDraft();
        const [m] = state.homeDraft.projectsSection.items.splice(from, 1);
        state.homeDraft.projectsSection.items.splice(to, 0, m);
        markSectionDirty('home');
        renderHomeEditor();
        toast('项目卡片顺序已调整，请点击底部「保存」→「上传」');
      }
    });
    bindDragSort($('#home-partners-repeater', panel), {
      itemSelector: '.repeater-item',
      handleOnly: true,
      onReorder: (from, to) => {
        syncHomeFormToDraft();
        const [m] = state.homeDraft.partners.items.splice(from, 1);
        state.homeDraft.partners.items.splice(to, 0, m);
        markSectionDirty('home');
        renderHomeEditor();
        toast('合作伙伴顺序已调整，请点击底部「保存」→「上传」');
      }
    });
  }

  async function saveHomeContent() {
    syncHomeFormToDraft();
    const topBtn = $('#btn-primary-add');
    const botBtn = $('#btn-save-home-bottom');
    [topBtn, botBtn].forEach((b) => { if (b) { b.disabled = true; b.textContent = '保存中...'; } });
    try {
      const res = await api('/api/site-content', { method: 'PUT', body: { home: state.homeDraft } });
      if (res && res.siteContent) {
        state.data.siteContent = res.siteContent;
        state.homeDraft = JSON.parse(JSON.stringify(res.siteContent.home));
      }
      toast('主页内容已保存并同步到官网首页！');
      await refreshAllData();
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      [topBtn, botBtn].forEach((b) => { if (b) { b.disabled = false; b.textContent = '保存主页更改'; } });
    }
  }

  /* ---------------- 0.5 工作室简介页编辑（profile.html 积木块编辑器） ---------------- */
  function syncProfileFormToDraft() {
    const form = $('#profile-editor-form');
    if (!form || !state.profileDraft) return;
    state.profileDraft.title = ($('[name="profile_title"]', form)?.value ?? '').trim() || '工作室简介';
    state.profileDraft.blocks = $$('[data-pblock-idx]', form).map((el, i) => {
      const type = $('[data-pblock-type]', el).value;
      const span = $('[data-pblock-span]', el).value;
      const text = ($('[data-pblock-text]', el)?.value ?? '').trim();
      const src = ($(`input[name="pblock_src_${i}"]`, el)?.value ?? '').trim();
      const alt = ($('[data-pblock-alt]', el)?.value ?? '').trim();
      return { type, span, text, src, alt };
    });
  }

  function renderProfileEditor() {
    const panel = $('#panel-profile');
    if (!panel) return;
    if (!state.profileDraft) state.profileDraft = JSON.parse(JSON.stringify(getSiteContent().profile));
    const pr = state.profileDraft;

    panel.innerHTML = `
      <form id="profile-editor-form" class="page-editor-stack">
        <div class="form-section">
          <h3 class="form-section__title">页面主标题</h3>
          <label class="field">
            <span>工作室简介页大标题（profile.html）</span>
            <input type="text" name="profile_title" value="${esc(pr.title)}" placeholder="工作室简介" />
          </label>
        </div>

        <div class="form-section">
          <h3 class="form-section__title">
            <span>页面图文与视频积木块（共 ${pr.blocks.length} 块）</span>
            <span class="muted">支持任意增删与调整顺序；文字段内换行自动分成多个段落</span>
          </h3>
          <div class="repeater-list" id="profile-blocks-repeater">
            ${pr.blocks.length ? pr.blocks.map((b, i) => {
              const typeLabel = (PROFILE_BLOCK_TYPES.find((t) => t.value === b.type) || {}).label || b.type;
              let bodyHtml = '';
              if (b.type === 'text' || b.type === 'jumbo') {
                bodyHtml = `
                  <label class="field">
                    <span>${b.type === 'jumbo' ? '巨幅强调引语内容' : '段落文字（换行自动分段）'}</span>
                    <textarea data-pblock-text style="min-height:${b.type === 'jumbo' ? '72px' : '92px'};" placeholder="输入内容...">${esc(b.text)}</textarea>
                  </label>`;
              } else if (b.type === 'image') {
                bodyHtml = `
                  <div class="grid-2">
                    ${mediaFieldHtml({ name: `pblock_src_${i}`, label: '图片路径（支持 JPG / PNG / GIF 动图 / WebP / SVG）', value: b.src, category: 'images' })}
                    <label class="field"><span>图片说明（Alt）</span><input type="text" data-pblock-alt value="${esc(b.alt)}" placeholder="例如：PlayTAFA 工作室大合照" /></label>
                  </div>`;
              } else {
                bodyHtml = mediaFieldHtml({ name: `pblock_src_${i}`, label: '展示视频（.mp4 / .webm）', value: b.src, category: 'videos' });
              }
              return `
                <div class="repeater-item" data-pblock-idx="${i}">
                  <div class="repeater-item__head">
                    <span class="repeater-item__title">${DRAG_GRIP_SVG}<span>模块 #${i + 1} · ${esc(typeLabel)}</span></span>
                    <div class="repeater-ops">
                      <button type="button" class="btn btn--ghost btn--sm" data-pblock-move="${i}" data-dir="-1" ${i === 0 ? 'disabled' : ''}>↑</button>
                      <button type="button" class="btn btn--ghost btn--sm" data-pblock-move="${i}" data-dir="1" ${i === pr.blocks.length - 1 ? 'disabled' : ''}>↓</button>
                      <button type="button" class="btn btn--danger btn--sm" data-pblock-del="${i}">删除</button>
                    </div>
                  </div>
                  <div class="grid-2">
                    <label class="field">
                      <span>模块类型</span>
                      <select data-pblock-type>
                        ${PROFILE_BLOCK_TYPES.map((t) => `<option value="${t.value}" ${b.type === t.value ? 'selected' : ''}>${t.label}</option>`).join('')}
                      </select>
                    </label>
                    <label class="field">
                      <span>栅格排版位置</span>
                      <select data-pblock-span>
                        ${PROFILE_SPANS.map((sp) => `<option value="${sp.value}" ${b.span === sp.value ? 'selected' : ''}>${sp.label}</option>`).join('')}
                      </select>
                    </label>
                  </div>
                  ${bodyHtml}
                </div>`;
            }).join('') : '<p class="muted">暂无内容模块，点击下方按钮添加。</p>'}
          </div>

          <div class="block-add-bar" style="margin-top:12px;">
            <button type="button" class="btn btn--secondary btn--sm" data-pblock-add="text">+ 添加文字段落</button>
            <button type="button" class="btn btn--secondary btn--sm" data-pblock-add="jumbo">+ 添加巨幅引语</button>
            <button type="button" class="btn btn--secondary btn--sm" data-pblock-add="image">+ 添加图片模块</button>
            <button type="button" class="btn btn--secondary btn--sm" data-pblock-add="video">+ 添加视频模块</button>
          </div>
        </div>

        <div id="bar-profile" class="panel-action-bar">${renderSectionBarHtml('profile')}</div>
      </form>`;

    bindMediaUploadInputs(panel);
    const profFormEl = $('#profile-editor-form', panel);
    if (profFormEl) {
      profFormEl.addEventListener('input', () => markSectionDirty('profile'));
      profFormEl.addEventListener('change', () => markSectionDirty('profile'));
    }

    $$('[data-pblock-type]', panel).forEach((sel) => {
      sel.addEventListener('change', () => {
        syncProfileFormToDraft();
        markSectionDirty('profile');
        renderProfileEditor();
      });
    });
    $$('[data-pblock-add]', panel).forEach((btn) => {
      btn.addEventListener('click', () => {
        syncProfileFormToDraft();
        const type = btn.dataset.pblockAdd;
        const defaultSpan = type === 'image' ? 'cb-span-12' : type === 'video' ? 'cb-span-10-c2' : 'cb-span-8-c3';
        state.profileDraft.blocks.push({ type, span: defaultSpan, text: '', src: '', alt: '' });
        markSectionDirty('profile');
        renderProfileEditor();
      });
    });
    $$('[data-pblock-move]', panel).forEach((btn) => {
      btn.addEventListener('click', () => {
        syncProfileFormToDraft();
        const idx = Number(btn.dataset.pblockMove);
        const dir = Number(btn.dataset.dir);
        const arr = state.profileDraft.blocks;
        const target = idx + dir;
        if (target < 0 || target >= arr.length) return;
        const tmp = arr[idx]; arr[idx] = arr[target]; arr[target] = tmp;
        markSectionDirty('profile');
        renderProfileEditor();
      });
    });
    $$('[data-pblock-del]', panel).forEach((btn) => {
      btn.addEventListener('click', () => {
        syncProfileFormToDraft();
        state.profileDraft.blocks.splice(Number(btn.dataset.pblockDel), 1);
        markSectionDirty('profile');
        renderProfileEditor();
      });
    });
    bindDragSort($('#profile-blocks-repeater', panel), {
      itemSelector: '.repeater-item',
      handleOnly: true,
      onReorder: (from, to) => {
        syncProfileFormToDraft();
        const [m] = state.profileDraft.blocks.splice(from, 1);
        state.profileDraft.blocks.splice(to, 0, m);
        markSectionDirty('profile');
        renderProfileEditor();
        toast('简介模块顺序已调整，请点击底部「保存」→「上传」');
      }
    });
  }

  async function saveProfileContent() {
    syncProfileFormToDraft();
    const topBtn = $('#btn-primary-add');
    const botBtn = $('#btn-save-profile-bottom');
    [topBtn, botBtn].forEach((b) => { if (b) { b.disabled = true; b.textContent = '保存中...'; } });
    try {
      const res = await api('/api/site-content', { method: 'PUT', body: { profile: state.profileDraft } });
      if (res && res.siteContent) {
        state.data.siteContent = res.siteContent;
        state.profileDraft = JSON.parse(JSON.stringify(res.siteContent.profile));
      }
      toast('工作室简介页已保存并同步！');
      await refreshAllData();
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      [topBtn, botBtn].forEach((b) => { if (b) { b.disabled = false; b.textContent = '保存工作室简介'; } });
    }
  }

  /* ---------------- 0.6 全局导航、开场动画与页脚设置 ---------------- */
  function syncGlobalFormToDraft() {
    const form = $('#global-editor-form');
    if (!form || !state.globalDraft) return;
    const val = (name) => ($('[name="' + name + '"]', form)?.value ?? '').trim();
    state.globalDraft = {
      brandName: val('brandName') || 'PlayTAFA',
      nav: {
        home: val('nav_home'),
        games: val('nav_games'),
        films: val('nav_films'),
        news: val('nav_news'),
        studio: val('nav_studio'),
        profile: val('nav_profile'),
        people: val('nav_people'),
        contact: val('nav_contact')
      },
      loader: {
        phrase: val('loader_phrase'),
        sub: val('loader_sub'),
        logoText: val('loader_logoText')
      },
      pageHeaders: {
        homeTitle: val('hdr_homeTitle'),
        gamesSubtitle: val('hdr_gamesSubtitle'),
        filmsSubtitle: val('hdr_filmsSubtitle'),
        newsSubtitle: val('hdr_newsSubtitle'),
        peopleTitle: val('hdr_peopleTitle'),
        profileTitle: val('hdr_profileTitle')
      },
      footer: {
        contactHeading: val('ft_contactHeading'),
        email: val('ft_email'),
        newsletterHeading: val('ft_newsletterHeading'),
        newsletterPlaceholder: val('ft_newsletterPlaceholder'),
        newsletterBtn: val('ft_newsletterBtn'),
        socialHeading: val('ft_socialHeading'),
        xiaohongshuUrl: val('ft_xiaohongshuUrl'),
        douyinUrl: val('ft_douyinUrl'),
        weixinUrl: val('ft_weixinUrl'),
        legalText: val('ft_legalText'),
        icpNumber: val('ft_icpNumber'),
        icpUrl: val('ft_icpUrl') || 'https://beian.miit.gov.cn/',
        psbNumber: val('ft_psbNumber'),
        psbUrl: val('ft_psbUrl') || 'https://beian.mps.gov.cn/',
        privacyTitle: val('ft_privacyTitle') || '隐私政策',
        privacyUpdatedAt: val('ft_privacyUpdatedAt'),
        privacyContent: ($('[name="ft_privacyContent"]', form)?.value ?? '').trim(),
        legalTitle: val('ft_legalTitle') || '法律声明',
        legalUpdatedAt: val('ft_legalUpdatedAt'),
        legalContent: ($('[name="ft_legalContent"]', form)?.value ?? '').trim()
      }
    };
  }

  function renderGlobalEditor() {
    const panel = $('#panel-global');
    if (!panel) return;
    if (!state.globalDraft) state.globalDraft = JSON.parse(JSON.stringify(getSiteContent().global));
    const g = state.globalDraft;

    panel.innerHTML = `
      <form id="global-editor-form" class="page-editor-stack">
        <div class="form-section">
          <h3 class="form-section__title">1. 品牌标识与全站顶部导航菜单</h3>
          <div class="grid-2" style="margin-bottom:10px;">
            <label class="field"><span>左上角 LOGO 品牌名（同时同步至页脚巨字）</span><input type="text" name="brandName" value="${esc(g.brandName)}" /></label>
            <label class="field"><span>首页浏览器标题（document.title）</span><input type="text" name="hdr_homeTitle" value="${esc(g.pageHeaders.homeTitle)}" /></label>
          </div>
          <div class="grid-3">
            <label class="field"><span>导航：首页</span><input type="text" name="nav_home" value="${esc(g.nav.home)}" /></label>
            <label class="field"><span>导航：游戏</span><input type="text" name="nav_games" value="${esc(g.nav.games)}" /></label>
            <label class="field"><span>导航：影片</span><input type="text" name="nav_films" value="${esc(g.nav.films)}" /></label>
            <label class="field"><span>导航：动态/新闻（可改名）</span><input type="text" name="nav_news" value="${esc(g.nav.news || '动态')}" /></label>
            <label class="field"><span>导航：工作室下拉</span><input type="text" name="nav_studio" value="${esc(g.nav.studio)}" /></label>
            <label class="field"><span>下拉项：简介</span><input type="text" name="nav_profile" value="${esc(g.nav.profile)}" /></label>
            <label class="field"><span>下拉项：团队成员</span><input type="text" name="nav_people" value="${esc(g.nav.people)}" /></label>
          </div>
          <div class="grid-3" style="margin-top:10px;">
            <label class="field"><span>右上角按钮：联系我们</span><input type="text" name="nav_contact" value="${esc(g.nav.contact)}" /></label>
          </div>
        </div>

        <div class="form-section">
          <h3 class="form-section__title">2. 首页开场加载动画文案</h3>
          <div class="grid-3">
            <label class="field"><span>加载中主文案（默认 Play With Us）</span><input type="text" name="loader_phrase" value="${esc(g.loader.phrase)}" /></label>
            <label class="field"><span>下方副文案（默认 Games · Videos · News）</span><input type="text" name="loader_sub" value="${esc(g.loader.sub)}" /></label>
            <label class="field"><span>变形飞入左上角的文字（默认 PlayTAFA）</span><input type="text" name="loader_logoText" value="${esc(g.loader.logoText)}" /></label>
          </div>
        </div>

        <div class="form-section">
          <h3 class="form-section__title">3. 各子页面顶部标题与副标题</h3>
          <div class="grid-2">
            <label class="field"><span>游戏列表页副标题（games.html）</span><input type="text" name="hdr_gamesSubtitle" value="${esc(g.pageHeaders.gamesSubtitle)}" /></label>
            <label class="field"><span>影片作品页副标题（films.html）</span><input type="text" name="hdr_filmsSubtitle" value="${esc(g.pageHeaders.filmsSubtitle)}" /></label>
            <label class="field"><span>动态页大标题宣言（news.html）</span><input type="text" name="hdr_newsSubtitle" value="${esc(g.pageHeaders.newsSubtitle || '')}" /></label>
            <label class="field"><span>团队成员页主标题（people.html）</span><input type="text" name="hdr_peopleTitle" value="${esc(g.pageHeaders.peopleTitle)}" /></label>
            <label class="field"><span>简介页默认标题（profile.html）</span><input type="text" name="hdr_profileTitle" value="${esc(g.pageHeaders.profileTitle)}" /></label>
          </div>
        </div>

        <div class="form-section">
          <h3 class="form-section__title">4. 全站页脚（所有页面共用）</h3>
          <div class="grid-2">
            <label class="field"><span>联系模块标题</span><input type="text" name="ft_contactHeading" value="${esc(g.footer.contactHeading)}" /></label>
            <label class="field"><span>联系邮箱（点击自动唤起邮件）</span><input type="text" name="ft_email" value="${esc(g.footer.email)}" /></label>
          </div>
          <div class="grid-3" style="margin-top:10px;">
            <label class="field"><span>订阅模块标题</span><input type="text" name="ft_newsletterHeading" value="${esc(g.footer.newsletterHeading)}" /></label>
            <label class="field"><span>邮箱输入框占位符</span><input type="text" name="ft_newsletterPlaceholder" value="${esc(g.footer.newsletterPlaceholder)}" /></label>
            <label class="field"><span>提交按钮文案</span><input type="text" name="ft_newsletterBtn" value="${esc(g.footer.newsletterBtn)}" /></label>
          </div>
          <div class="grid-2" style="margin-top:10px;">
            <label class="field"><span>社媒模块标题</span><input type="text" name="ft_socialHeading" value="${esc(g.footer.socialHeading)}" /></label>
            <label class="field"><span>底部法律声明文案</span><input type="text" name="ft_legalText" value="${esc(g.footer.legalText)}" /></label>
          </div>
          <div class="stack-form" style="margin-top:10px;">
            <label class="field"><span>小红书主页链接</span><input type="url" name="ft_xiaohongshuUrl" value="${esc(g.footer.xiaohongshuUrl)}" /></label>
            <label class="field"><span>抖音主页链接</span><input type="url" name="ft_douyinUrl" value="${esc(g.footer.douyinUrl)}" /></label>
            <label class="field"><span>微信视频号链接</span><input type="url" name="ft_weixinUrl" value="${esc(g.footer.weixinUrl)}" /></label>
          </div>
          <div class="grid-2" style="margin-top:12px;">
            <label class="field"><span>ICP 备案号（显示在全站页脚）</span><input type="text" name="ft_icpNumber" value="${esc(g.footer.icpNumber || '')}" placeholder="例如：津ICP备2026021512号" /></label>
            <label class="field"><span>ICP 备案跳转链接</span><input type="url" name="ft_icpUrl" value="${esc(g.footer.icpUrl || 'https://beian.miit.gov.cn/')}" /></label>
          </div>
          <div class="grid-2" style="margin-top:10px;">
            <label class="field"><span>公安联网备案号（可选，通过后填入）</span><input type="text" name="ft_psbNumber" value="${esc(g.footer.psbNumber || '')}" placeholder="例如：津公网安备 1201XXXXXXXXXX号" /></label>
            <label class="field"><span>公安备案查询链接</span><input type="url" name="ft_psbUrl" value="${esc(g.footer.psbUrl || 'https://beian.mps.gov.cn/')}" /></label>
          </div>
        </div>

        <div class="form-section">
          <h3 class="form-section__title">5. 隐私政策与法律声明（全站页脚点击弹窗阅读）</h3>
          <p class="muted" style="margin:0 0 12px;font-size:12px;">支持纯文本分段排版：以「1. 」「2. 」开头的行自动显示为条款小标题，以「- 」开头的行自动显示为条目列表，邮箱地址会自动转为可点击链接。</p>
          <div class="grid-2" style="margin-bottom:10px;">
            <label class="field"><span>隐私政策标题</span><input type="text" name="ft_privacyTitle" value="${esc(g.footer.privacyTitle || '隐私政策')}" /></label>
            <label class="field"><span>隐私政策更新日期</span><input type="text" name="ft_privacyUpdatedAt" value="${esc(g.footer.privacyUpdatedAt || '2026 年 12 月')}" placeholder="例如：2026 年 12 月" /></label>
          </div>
          <label class="field" style="margin-bottom:16px;">
            <span>隐私政策正文</span>
            <textarea name="ft_privacyContent" style="min-height:220px;line-height:1.65;">${esc(g.footer.privacyContent || '')}</textarea>
          </label>
          <div class="grid-2" style="margin-bottom:10px;">
            <label class="field"><span>法律声明标题</span><input type="text" name="ft_legalTitle" value="${esc(g.footer.legalTitle || '法律声明')}" /></label>
            <label class="field"><span>法律声明更新日期</span><input type="text" name="ft_legalUpdatedAt" value="${esc(g.footer.legalUpdatedAt || '2026 年 12 月')}" placeholder="例如：2026 年 12 月" /></label>
          </div>
          <label class="field">
            <span>法律声明正文</span>
            <textarea name="ft_legalContent" style="min-height:220px;line-height:1.65;">${esc(g.footer.legalContent || '')}</textarea>
          </label>
        </div>

        <div id="bar-global" class="panel-action-bar">${renderSectionBarHtml('global')}</div>
      </form>`;

    const globFormEl = $('#global-editor-form', panel);
    if (globFormEl) {
      globFormEl.addEventListener('input', () => markSectionDirty('global'));
      globFormEl.addEventListener('change', () => markSectionDirty('global'));
    }
  }

  async function saveGlobalContent() {
    syncGlobalFormToDraft();
    const topBtn = $('#btn-primary-add');
    const botBtn = $('#btn-save-global-bottom');
    [topBtn, botBtn].forEach((b) => { if (b) { b.disabled = true; b.textContent = '保存中...'; } });
    try {
      const res = await api('/api/site-content', { method: 'PUT', body: { global: state.globalDraft } });
      if (res && res.siteContent) {
        state.data.siteContent = res.siteContent;
        state.globalDraft = JSON.parse(JSON.stringify(res.siteContent.global));
      }
      toast('全局导航、开场动画与页脚设置已保存！');
      await refreshAllData();
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      [topBtn, botBtn].forEach((b) => { if (b) { b.disabled = false; b.textContent = '保存全局设置'; } });
    }
  }

  /* ---------------- 3.65 季节与节日彩蛋编辑面板 ---------------- */
  function syncFestivalsFormToDraft() {
    const form = $('#festivals-editor-form');
    if (!form) return;
    if (!state.festivalsDraft) state.festivalsDraft = JSON.parse(JSON.stringify(getSiteContent().festivals));
    const f = state.festivalsDraft;
    const checked = (n) => {
      const el = form.querySelector(`[name="${n}"]`);
      return el ? Boolean(el.checked) : null;
    };
    const val = (n) => {
      const el = form.querySelector(`[name="${n}"]`);
      return el ? el.value.trim() : null;
    };

    if (form.querySelector('[name="winter_snowEnabled"]')) {
      const w = f.winter || (f.winter = {});
      w.snowEnabled = Boolean(checked('winter_snowEnabled'));
      const intensity = val('winter_snowIntensity');
      w.snowIntensity = (intensity === 'medium') ? 'medium' : 'light';
      w.footerSnowEnabled = Boolean(checked('winter_footerSnowEnabled'));
      w.easterEggsEnabled = Boolean(checked('winter_easterEggsEnabled'));
    }

    if (form.querySelector('[name="spring_ambientEnabled"]')) {
      const sp = f.spring || (f.spring = {});
      sp.ambientEnabled = Boolean(checked('spring_ambientEnabled'));
      const spIntensity = val('spring_intensity');
      sp.intensity = (spIntensity === 'medium') ? 'medium' : 'light';
      sp.footerDecorEnabled = Boolean(checked('spring_footerDecorEnabled'));
      sp.easterEggsEnabled = Boolean(checked('spring_easterEggsEnabled'));
    }
  }

  function renderFestivalsEditor() {
    const panel = $('#panel-festivals');
    if (!panel) return;
    if (!state.festivalsDraft) state.festivalsDraft = JSON.parse(JSON.stringify(getSiteContent().festivals));
    const f = state.festivalsDraft;
    const defFest = getSiteContent().festivals;
    const w = f.winter || (f.winter = Object.assign({}, defFest.winter));
    const sp = f.spring || (f.spring = Object.assign({}, defFest.spring));
    const rawActive = f.activeFestival || 'none';
    const active = (rawActive === 'christmas') ? 'winter'
      : ((rawActive === 'newyear' || rawActive === 'cny') ? 'spring' : rawActive);

    const winterSectionHtml = `
        <div class="form-section" style="${active !== 'winter' ? 'opacity:.58;' : ''}">
          <h3 class="form-section__title">2. 冬日初雪分项开关（可独立控制飘雪、积雪与微互动）</h3>
          <div class="festival-switch-list">
            <div class="festival-switch-row">
              <div class="festival-switch-row__info">
                <span class="festival-switch-row__title">❄️ 全站轻盈微雪</span>
                <span class="festival-switch-row__desc">低密度细雪粒 + 极简像素十字雪花，深浅底色自适应，自动避让首页 3D 开场动画，绝不遮挡阅读。</span>
              </div>
              <label class="pt-switch">
                <input type="checkbox" name="winter_snowEnabled" ${w.snowEnabled ? 'checked' : ''} />
                <span class="pt-switch__track"></span>
              </label>
            </div>

            <div class="festival-switch-row">
              <div class="festival-switch-row__info">
                <span class="festival-switch-row__title">飘雪密度档位</span>
                <span class="festival-switch-row__desc">推荐使用「微雪」，更符合美术馆与设计工作室的克制调性。</span>
              </div>
              <select name="winter_snowIntensity" style="width:170px;">
                <option value="light" ${w.snowIntensity !== 'medium' ? 'selected' : ''}>微雪（克制推荐）</option>
                <option value="medium" ${w.snowIntensity === 'medium' ? 'selected' : ''}>适中（冬夜氛围）</option>
              </select>
            </div>

            <div class="festival-switch-row">
              <div class="festival-switch-row__info">
                <span class="festival-switch-row__title">☃️ 底部 PlayTAFA 字母真实积雪</span>
                <span class="festival-switch-row__desc">严格对齐 8 个字母顶面与横杠（含 P/a/A/F 内部台面），鼠标轻拂与 4 枚手柄键帽跳跃碰撞都会实时踩雪并溅起细雪尘。</span>
              </div>
              <label class="pt-switch">
                <input type="checkbox" name="winter_footerSnowEnabled" ${w.footerSnowEnabled ? 'checked' : ''} />
                <span class="pt-switch__track"></span>
              </label>
            </div>

            <div class="festival-switch-row">
              <div class="festival-switch-row__info">
                <span class="festival-switch-row__title">✨ 冬日彩蛋微互动</span>
                <span class="festival-switch-row__desc">纯粹物理雪花交互，无弹窗、无祝福语文案打扰：点击页脚字母蹦出像素雪花，点击右下角「❄ 冬日拂雪」或键入 <code>snow</code> 吹起一阵轻盈微风落雪。</span>
              </div>
              <label class="pt-switch">
                <input type="checkbox" name="winter_easterEggsEnabled" ${w.easterEggsEnabled ? 'checked' : ''} />
                <span class="pt-switch__track"></span>
              </label>
            </div>
          </div>
        </div>`;

    const springSectionHtml = `
        <div class="form-section">
          <h3 class="form-section__title">2. 新年春节分项开关（瑞雪烟花 · 可独立控制飘雪、建筑灯笼积雪与点击烟花）</h3>
          <div class="festival-switch-list">
            <div class="festival-switch-row">
              <div class="festival-switch-row__info">
                <span class="festival-switch-row__title">❄️ 全站瑞雪与偶发升空烟花</span>
                <span class="festival-switch-row__desc">冷暖碰撞的春节雪夜氛围：低密度像素细雪缓缓飘落，同时屏幕左右两侧偶尔升空绽放一朵垂丝烟花，自动避让首页 3D 开场动画与阅读中心。</span>
              </div>
              <label class="pt-switch">
                <input type="checkbox" name="spring_ambientEnabled" ${sp.ambientEnabled ? 'checked' : ''} />
                <span class="pt-switch__track"></span>
              </label>
            </div>

            <div class="festival-switch-row">
              <div class="festival-switch-row__info">
                <span class="festival-switch-row__title">新春氛围档位</span>
                <span class="festival-switch-row__desc">「克制微雪」低密度细雪 + 每隔约 9–14 秒偶发一朵惊喜烟花；「新春雪夜」提高飘雪密度与偶发烟花频率（约 5–8 秒）。</span>
              </div>
              <select name="spring_intensity" style="width:190px;">
                <option value="light" ${sp.intensity !== 'medium' ? 'selected' : ''}>克制微雪（推荐）</option>
                <option value="medium" ${sp.intensity === 'medium' ? 'selected' : ''}>新春雪夜（礼花更密）</option>
              </select>
            </div>

            <div class="festival-switch-row">
              <div class="festival-switch-row__info">
                <span class="festival-switch-row__title">🏮 页脚 PlayTAFA 覆雪红灯与键帽火花联动</span>
                <span class="festival-switch-row__desc">页脚 PlayTAFA 字母「檐上覆白雪、檐下挂红灯」：顶面与横杠覆着 0px 精准积雪，横杠下方挂着 4 枚带真实阻尼摆动的红金微灯笼，4 枚手柄键帽跳跃碰撞会同时踩雪并迸出金红火花。</span>
              </div>
              <label class="pt-switch">
                <input type="checkbox" name="spring_footerDecorEnabled" ${sp.footerDecorEnabled ? 'checked' : ''} />
                <span class="pt-switch__track"></span>
              </label>
            </div>

            <div class="festival-switch-row">
              <div class="festival-switch-row__info">
                <span class="festival-switch-row__title">🎆 点击即绽烟花与五连礼花微互动</span>
                <span class="festival-switch-row__desc">无弹窗打扰：全站鼠标点击 0ms 原地直接绽放垂丝烟花（替代默认手柄四键），点击右下角「新春焰火」或键入 <code>newyear</code> / <code>spring</code> / <code>2026</code> / <code>2027</code> 绽放五连升空礼花并拂雪摇灯。</span>
              </div>
              <label class="pt-switch">
                <input type="checkbox" name="spring_easterEggsEnabled" ${sp.easterEggsEnabled ? 'checked' : ''} />
                <span class="pt-switch__track"></span>
              </label>
            </div>
          </div>
        </div>`;

    const subSectionHtml = active === 'spring' ? springSectionHtml : winterSectionHtml;

    panel.innerHTML = `
      <form id="festivals-editor-form" class="page-editor-stack">
        <div class="form-section">
          <h3 class="form-section__title">1. 当前启用的季节 / 节日主题（全站总开关）</h3>
          <p class="muted" style="margin:0 0 12px;font-size:12.5px;">选择一个主题生效，或切换到「全部关闭」恢复平日纯净模式（关闭后前台不加载任何氛围脚本，零性能负担）。</p>
          <div class="festival-theme-grid">
            <button type="button" class="festival-theme-card ${active === 'none' ? 'is-selected' : ''}" data-select-festival="none">
              <span class="festival-theme-card__title">全部关闭 <span class="festival-pill-tag">${active === 'none' ? '当前' : '平日'}</span></span>
              <span class="festival-theme-card__sub">关闭全部季节与节日动效，保持官网日常极简状态。</span>
            </button>
            <button type="button" class="festival-theme-card ${active === 'winter' ? 'is-selected' : ''}" data-select-festival="winter">
              <span class="festival-theme-card__title">❄ 冬日初雪 <span class="festival-pill-tag">${active === 'winter' ? '已启用' : '可用'}</span></span>
              <span class="festival-theme-card__sub">克制像素微雪、页脚 PlayTAFA 实时积雪与物理互动（无圣诞符号）。</span>
            </button>
            <button type="button" class="festival-theme-card ${active === 'spring' ? 'is-selected is-spring' : ''}" data-select-festival="spring">
              <span class="festival-theme-card__title">🏮 新年春节 <span class="festival-pill-tag">${active === 'spring' ? '已启用' : '可用'}</span></span>
              <span class="festival-theme-card__sub">瑞雪飘落、点击即绽垂丝烟花、两侧偶发礼花与页脚覆雪红灯联动。</span>
            </button>
            <button type="button" class="festival-theme-card" disabled>
              <span class="festival-theme-card__title">毕业季 / 其他节日 <span class="festival-pill-tag">预留位</span></span>
              <span class="festival-theme-card__sub">支持随时按同一框架扩展毕业季、周年庆等季节性彩蛋。</span>
            </button>
          </div>
        </div>

        ${subSectionHtml}

        <div id="bar-festivals" class="panel-action-bar">${renderSectionBarHtml('festivals')}</div>
      </form>`;

    $$('[data-select-festival]', panel).forEach((btn) => {
      btn.addEventListener('click', () => {
        syncFestivalsFormToDraft();
        state.festivalsDraft.activeFestival = btn.dataset.selectFestival;
        markSectionDirty('festivals');
        syncSidebarCounts();
        renderFestivalsEditor();
      });
    });

    const formEl = $('#festivals-editor-form', panel);
    if (formEl) {
      formEl.addEventListener('input', () => {
        syncFestivalsFormToDraft();
        markSectionDirty('festivals');
      });
      formEl.addEventListener('change', () => {
        syncFestivalsFormToDraft();
        markSectionDirty('festivals');
      });
    }
  }

  /* ---------------- 1. 渲染游戏列表 ---------------- */
  function renderGamesList() {
    const wrap = $('#games-list');
    const games = state.data.games || [];
    if (!games.length) {
      wrap.innerHTML = '<div class="empty-state">还没有游戏作品，点击右上角「+ 发布新游戏」开始创建。</div>';
      updateSectionBarDOM('games');
      return;
    }
    wrap.innerHTML = games.map((g, idx) => {
      const thumb = g.heroImg || g.poster || g.coverImg || '';
      const hasDownload = (Array.isArray(g.downloads) && g.downloads.some((d) => d && d.href)) || Boolean(g.download && g.download.href);
      const hasWebPlay = Boolean(g.webPlay && g.webPlay.enabled);
      const dlInfo = g.download ? `${g.download.file || '安装包'} ${g.download.size ? '(' + g.download.size + ')' : ''}` : '';
      const gTotals = state.analytics && state.analytics.meta && state.analytics.meta.perGameTotals
        ? state.analytics.meta.perGameTotals[g.id]
        : null;
      const showStatsPill = Boolean(gTotals && (hasWebPlay || hasDownload || gTotals.webplays > 0 || gTotals.downloads > 0));
      return `
        <article class="item-row">
          ${DRAG_GRIP_SVG}
          <div class="item-thumb">
            ${thumb ? `<img src="${esc(thumb)}" alt="${esc(g.title)}" />` : ''}
          </div>
          <div class="item-info">
            <div class="item-title-line">
              <span class="item-title">${esc(g.title)}</span>
              ${g.en ? `<span class="muted">${esc(g.en)}</span>` : ''}
              <code class="item-id">${esc(g.id)}</code>
            </div>
            <p class="item-desc">${esc(g.tagline || g.meta || '暂无简介')}</p>
            <div class="pill-row">
              ${g.featuredInHero ? '<span class="tag-pill tag-pill--blue">首页轮播 Banner</span>' : ''}
              ${g.featuredOnHome ? '<span class="tag-pill tag-pill--amber">首页主打新作</span>' : ''}
              ${hasWebPlay ? `<span class="tag-pill tag-pill--green">网页即玩${g.webPlay.version ? ' · v' + esc(g.webPlay.version) : ''}</span>` : ''}
              ${hasDownload ? `<span class="tag-pill tag-pill--green">可下载 · ${esc(dlInfo)}</span>` : (g.download ? `<span class="tag-pill">待填直链 · ${esc(dlInfo)}</span>` : '')}
              ${showStatsPill ? `<button type="button" class="tag-pill tag-pill--stats" data-jump-tab="analytics" title="点击进入「访问统计」查看详细趋势与明细">累计试玩 ${formatInt(gTotals.webplays)} · 下载 ${formatInt(gTotals.downloads)}</button>` : ''}
              <span class="tag-pill">${esc(g.year || '')}</span>
              <span class="tag-pill">${esc(g.genre || g.listMeta || '')}</span>
            </div>
          </div>
          <div class="item-actions">
            <button type="button" class="btn btn--ghost btn--sm" data-move="games" data-idx="${idx}" data-dir="-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
            <button type="button" class="btn btn--ghost btn--sm" data-move="games" data-idx="${idx}" data-dir="1" ${idx === games.length - 1 ? 'disabled' : ''}>↓</button>
            <a class="btn btn--ghost btn--sm" href="game.html?id=${encodeURIComponent(g.id)}" target="_blank" rel="noopener">预览 ↗</a>
            <button type="button" class="btn btn--secondary btn--sm" data-edit="game" data-id="${esc(g.id)}">编辑</button>
            <button type="button" class="btn btn--danger btn--sm" data-delete="games" data-id="${esc(g.id)}" data-name="${esc(g.title)}">删除</button>
          </div>
        </article>`;
    }).join('');
    bindDragSort(wrap, {
      itemSelector: '.item-row',
      onReorder: (from, to) => reorderCollectionByDrag('games', from, to)
    });
    updateSectionBarDOM('games');
  }

  /* ---------------- 2. 渲染影片列表 ---------------- */
  function renderFilmsList() {
    const wrap = $('#films-list');
    const films = state.data.films || [];
    if (!films.length) {
      wrap.innerHTML = '<div class="empty-state">还没有影片作品，点击右上角「+ 新增影片」创建。</div>';
      updateSectionBarDOM('films');
      return;
    }
    wrap.innerHTML = films.map((f, idx) => `
      <article class="item-row">
        ${DRAG_GRIP_SVG}
        <div class="item-thumb">
          ${f.video ? `<video src="${esc(f.video)}" muted playsinline preload="metadata"></video>` : ''}
        </div>
        <div class="item-info">
          <div class="item-title-line">
            <span class="item-title">${esc(f.title)}</span>
            <code class="item-id">${esc(f.id)}</code>
          </div>
          <p class="item-desc">${esc(f.desc || '暂无简介')}</p>
          <div class="pill-row">
            ${f.featuredInHero ? '<span class="tag-pill tag-pill--blue">首页轮播 Banner</span>' : ''}
            <span class="tag-pill tag-pill--blue">${esc(f.span)}</span>
            ${(f.tags || []).map((t) => `<span class="tag-pill">${esc(t)}</span>`).join('')}
          </div>
        </div>
        <div class="item-actions">
          <button type="button" class="btn btn--ghost btn--sm" data-move="films" data-idx="${idx}" data-dir="-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" class="btn btn--ghost btn--sm" data-move="films" data-idx="${idx}" data-dir="1" ${idx === films.length - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" class="btn btn--secondary btn--sm" data-edit="film" data-id="${esc(f.id)}">编辑</button>
          <button type="button" class="btn btn--danger btn--sm" data-delete="films" data-id="${esc(f.id)}" data-name="${esc(f.title)}">删除</button>
        </div>
      </article>`).join('');
    bindDragSort(wrap, {
      itemSelector: '.item-row',
      onReorder: (from, to) => reorderCollectionByDrag('films', from, to)
    });
    updateSectionBarDOM('films');
  }

  /* ---------------- 2.5 渲染动态 / 新闻列表 ---------------- */
  function renderNewsList() {
    const wrap = $('#news-list');
    if (!wrap) return;
    const list = state.data.news || [];
    if (!list.length) {
      wrap.innerHTML = '<div class="empty-state">还没有动态或新闻，点击右上角「+ 发布新动态」创建。</div>';
      updateSectionBarDOM('news');
      return;
    }
    wrap.innerHTML = list.map((n, idx) => `
      <article class="item-row">
        ${DRAG_GRIP_SVG}
        <div class="item-thumb">
          ${n.image ? `<img src="${esc(n.image)}" alt="${esc(n.title)}" />` : (n.video ? `<video src="${esc(n.video)}" muted playsinline preload="metadata"></video>` : '')}
        </div>
        <div class="item-info">
          <div class="item-title-line">
            <span class="item-title">${esc(n.title)}</span>
            <code class="item-id">${esc(n.id)}</code>
          </div>
          <p class="item-desc">${esc(n.summary || '暂无摘要')}</p>
          <div class="pill-row">
            ${n.featured ? '<span class="tag-pill tag-pill--amber">置顶头条</span>' : ''}
            <span class="tag-pill tag-pill--blue">${esc(n.categoryLabel || n.category || '动态')}</span>
            <span class="tag-pill">${esc(n.date || '')}</span>
            ${n.location ? `<span class="tag-pill">${esc(n.location)}</span>` : ''}
          </div>
        </div>
        <div class="item-actions">
          <button type="button" class="btn btn--ghost btn--sm" data-move="news" data-idx="${idx}" data-dir="-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" class="btn btn--ghost btn--sm" data-move="news" data-idx="${idx}" data-dir="1" ${idx === list.length - 1 ? 'disabled' : ''}>↓</button>
          <a class="btn btn--ghost btn--sm" href="article.html?id=${encodeURIComponent(n.id)}" target="_blank" rel="noopener">预览 ↗</a>
          <button type="button" class="btn btn--secondary btn--sm" data-edit="news" data-id="${esc(n.id)}">编辑</button>
          <button type="button" class="btn btn--danger btn--sm" data-delete="news" data-id="${esc(n.id)}" data-name="${esc(n.title)}">删除</button>
        </div>
      </article>`).join('');
    bindDragSort(wrap, {
      itemSelector: '.item-row',
      onReorder: (from, to) => reorderCollectionByDrag('news', from, to)
    });
    updateSectionBarDOM('news');
  }

  /* ---------------- 3. 渲染团队成员列表（支持一键首字母 A → Z 排序 + 自主调整排序） ---------------- */
  const PEOPLE_PINYIN_COLL = new Intl.Collator('zh-CN-u-co-pinyin', { numeric: true, sensitivity: 'base' });
  const PEOPLE_PINYIN_LETTERS = 'ABCDEFGHJKLMNOPQRSTWXYZ'.split('');
  const PEOPLE_PINYIN_ANCHORS = '阿八擦搭鹅发旮哈讥咔垃妈拿哦啪七然撒他挖夕压匝'.split('');
  let peopleInitialFilter = 'ALL';
  let peopleManualSortMode = false;

  function getPersonInitial(name) {
    const s = String(name || '').trim();
    if (!s) return '#';
    const ch = s[0];
    if (/[A-Za-z]/.test(ch)) return ch.toUpperCase();
    if (!/[\u4e00-\u9fff]/.test(ch)) return '#';
    for (let i = PEOPLE_PINYIN_ANCHORS.length - 1; i >= 0; i--) {
      if (PEOPLE_PINYIN_COLL.compare(ch, PEOPLE_PINYIN_ANCHORS[i]) >= 0) return PEOPLE_PINYIN_LETTERS[i];
    }
    return 'A';
  }

  function sortPeopleAlpha(list) {
    return (Array.isArray(list) ? list.slice() : []).sort((a, b) => {
      const na = String((a && a.name) || '').trim();
      const nb = String((b && b.name) || '').trim();
      const ia = getPersonInitial(na);
      const ib = getPersonInitial(nb);
      if (ia !== ib) {
        if (ia === '#') return 1;
        if (ib === '#') return -1;
        return ia.localeCompare(ib);
      }
      return PEOPLE_PINYIN_COLL.compare(na, nb);
    });
  }

  function renderPeopleList() {
    const wrap = $('#people-list');
    const alphaBar = $('#people-alpha-bar');
    const people = state.data.people || [];
    if (!people.length) {
      if (alphaBar) alphaBar.innerHTML = '';
      wrap.innerHTML = '<div class="empty-state">还没有团队成员，点击右上角「+ 新增成员」添加。</div>';
      updateSectionBarDOM('people');
      return;
    }

    const initials = [];
    sortPeopleAlpha(people).forEach((p) => {
      const ch = getPersonInitial(p.name);
      if (!initials.includes(ch)) initials.push(ch);
    });
    if (peopleManualSortMode) {
      peopleInitialFilter = 'ALL';
    } else if (peopleInitialFilter !== 'ALL' && !initials.includes(peopleInitialFilter)) {
      peopleInitialFilter = 'ALL';
    }

    if (alphaBar) {
      alphaBar.innerHTML = `
        <div class="alpha-bar__left">
          <span class="alpha-bar__label">首字母筛选：</span>
          <div class="alpha-bar__pills">
            <button type="button" class="alpha-pill ${peopleInitialFilter === 'ALL' ? 'is-active' : ''}" data-alpha="ALL">全部 (${people.length})</button>
            ${initials.map((ch) => `<button type="button" class="alpha-pill ${peopleInitialFilter === ch ? 'is-active' : ''}" data-alpha="${ch}">${ch}</button>`).join('')}
          </div>
        </div>
        <div class="alpha-bar__ops">
          <button type="button" id="btn-people-sort-alpha" class="btn btn--secondary btn--sm">按首字母 A→Z 排序</button>
          <button type="button" id="btn-people-manual-sort" class="btn ${peopleManualSortMode ? 'btn--primary' : 'btn--ghost'} btn--sm">${peopleManualSortMode ? '✓ 完成自主排序' : '⇅ 自主调整排序'}</button>
        </div>`;

      $$('[data-alpha]', alphaBar).forEach((btn) => {
        btn.addEventListener('click', () => {
          peopleManualSortMode = false;
          peopleInitialFilter = btn.dataset.alpha || 'ALL';
          renderPeopleList();
        });
      });

      const sortAlphaBtn = $('#btn-people-sort-alpha', alphaBar);
      if (sortAlphaBtn) {
        sortAlphaBtn.addEventListener('click', () => {
          state.data.people = sortPeopleAlpha(state.data.people || []);
          peopleManualSortMode = false;
          markSectionDirty('people');
          renderPeopleList();
          toast('已按姓名拼音首字母（A → Z）重排，请点击底部「保存」→「上传」发布到官网！');
        });
      }

      const manualBtn = $('#btn-people-manual-sort', alphaBar);
      if (manualBtn) {
        manualBtn.addEventListener('click', () => {
          peopleManualSortMode = !peopleManualSortMode;
          if (peopleManualSortMode) peopleInitialFilter = 'ALL';
          renderPeopleList();
        });
      }
    }

    const visible = peopleInitialFilter === 'ALL'
      ? people.map((p, idx) => ({ p, idx }))
      : people.map((p, idx) => ({ p, idx })).filter((row) => getPersonInitial(row.p.name) === peopleInitialFilter);

    wrap.innerHTML = visible.map(({ p, idx }) => {
      const initial = getPersonInitial(p.name);
      const sortBtns = peopleManualSortMode ? `
          <button type="button" class="btn btn--ghost btn--sm" data-people-top="${idx}" ${idx === 0 ? 'disabled' : ''} title="移到第一位">置顶</button>
          <button type="button" class="btn btn--ghost btn--sm" data-move="people" data-idx="${idx}" data-dir="-1" ${idx === 0 ? 'disabled' : ''} title="前移一位">←</button>
          <button type="button" class="btn btn--ghost btn--sm" data-move="people" data-idx="${idx}" data-dir="1" ${idx === people.length - 1 ? 'disabled' : ''} title="后移一位">→</button>` : '';
      return `
      <article class="person-admin-card${peopleManualSortMode ? ' is-sorting' : ''}">
        <div class="person-admin-top">
          ${peopleInitialFilter === 'ALL' ? DRAG_GRIP_SVG : ''}
          <img class="person-admin-avatar" src="${esc(p.avatar)}" alt="${esc(p.name)}" />
          <div style="min-width:0;flex:1;">
            <div class="person-admin-name">
              <span>${esc(p.name)}</span>
              <span class="person-initial-badge" title="首字母：${initial}">${initial}</span>
              ${peopleManualSortMode ? `<span class="muted" style="font-size:11px;margin-left:auto;">#${idx + 1}</span>` : ''}
            </div>
            <div class="person-admin-role">${esc(p.role || '团队成员')}</div>
            <div class="muted" style="font-size:11px;margin-top:2px;">参与 ${(p.projects || []).length} 个项目</div>
          </div>
        </div>
        <div class="person-admin-actions">
          ${sortBtns}
          <a class="btn btn--ghost btn--sm" href="person.html?id=${encodeURIComponent(p.id)}" target="_blank" rel="noopener">预览 ↗</a>
          <button type="button" class="btn btn--secondary btn--sm" data-edit="person" data-id="${esc(p.id)}">编辑</button>
          <button type="button" class="btn btn--danger btn--sm" data-delete="people" data-id="${esc(p.id)}" data-name="${esc(p.name)}">删除</button>
        </div>
      </article>`;
    }).join('');

    if (peopleInitialFilter === 'ALL') {
      bindDragSort(wrap, {
        itemSelector: '.person-admin-card',
        axis: 'x',
        onReorder: (from, to) => reorderCollectionByDrag('people', from, to)
      });
    }

    $$('[data-people-top]', wrap).forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.peopleTop);
        const list = state.data.people || [];
        if (idx <= 0 || idx >= list.length) return;
        const [item] = list.splice(idx, 1);
        list.unshift(item);
        markSectionDirty('people');
        renderPeopleList();
        toast(`已将「${item.name}」移到第一位，请点击底部「保存」→「上传」发布`);
      });
    });
    updateSectionBarDOM('people');
  }

  /* ---------------- 3.7 订阅用户与 SMTP 邮件提醒面板 ---------------- */
  /* ---------------- 3.68 网站访问量监测与统计看板 ---------------- */
  function formatInt(n) {
    return (Number(n) || 0).toLocaleString('zh-CN');
  }

  function formatDwellSec(sec) {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    if (!s) return '—';
    if (s < 60) return `${s} 秒`;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return rem ? `${m} 分 ${rem} 秒` : `${m} 分钟`;
  }

  function formatDeltaBadge(delta) {
    if (delta === null || delta === undefined || Number.isNaN(Number(delta))) return '';
    const v = Number(delta);
    if (v > 0) return `<span class="kpi-delta kpi-delta--up" title="较上一周期环比增长">↑ +${v}%</span>`;
    if (v < 0) return `<span class="kpi-delta kpi-delta--down" title="较上一周期环比变化">↓ ${v}%</span>`;
    return `<span class="kpi-delta kpi-delta--flat" title="与上一周期持平">持平 0%</span>`;
  }

  function formatDeviceLabel(dev) {
    if (dev === 'desktop') return '桌面端';
    if (dev === 'mobile') return '手机端';
    if (dev === 'tablet') return '平板端';
    return dev || '其他';
  }

  function formatRelativeTs(ts) {
    const diffSec = Math.max(0, Math.floor((Date.now() - Number(ts || 0)) / 1000));
    if (diffSec < 15) return '刚刚';
    if (diffSec < 60) return `${diffSec} 秒前`;
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)} 分钟前`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} 小时前`;
    const d = new Date(ts);
    return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function renderAnalyticsChart(container, series, mode) {
    if (!container) return;
    const list = Array.isArray(series) ? series : [];
    if (!list.length) {
      container.innerHTML = '<div class="analytics-empty-inline">暂无趋势数据</div>';
      return;
    }

    const W = 880;
    const H = 260;
    const padL = 44;
    const padR = 18;
    const padT = 18;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const rawMax = Math.max(
      0,
      ...list.map((d) => Math.max(d.pv || 0, d.uv || 0, (d.webplays || 0) + (d.downloads || 0)))
    );
    const niceMax = rawMax <= 4 ? 4 : Math.ceil(rawMax / 4) * 4;
    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(niceMax * r));

    const n = list.length;
    const xAt = (i) => {
      if (n === 1) return padL + plotW / 2;
      if (mode === 'bar') return padL + ((i + 0.5) / n) * plotW;
      return padL + (i / (n - 1)) * plotW;
    };
    const yAt = (v) => padT + plotH - (Math.max(0, v) / niceMax) * plotH;

    // 稀疏 X 轴刻度避免重叠
    const maxLabels = n <= 10 ? n : 9;
    const step = Math.max(1, Math.ceil((n - 1) / Math.max(1, maxLabels - 1)));
    const xLabelIndices = new Set([0, n - 1]);
    for (let i = 0; i < n; i += step) xLabelIndices.add(i);

    let gridSvg = '';
    yTicks.forEach((tv) => {
      const y = yAt(tv);
      gridSvg += `<line class="chart-grid-line" x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" />`;
      gridSvg += `<text class="chart-axis-text" x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end">${tv}</text>`;
    });

    let xAxisSvg = '';
    list.forEach((d, i) => {
      if (!xLabelIndices.has(i)) return;
      const x = xAt(i);
      const anchor = i === 0 ? 'start' : (i === n - 1 ? 'end' : 'middle');
      xAxisSvg += `<text class="chart-axis-text" x="${x.toFixed(1)}" y="${H - 10}" text-anchor="${anchor}">${esc(d.label)}</text>`;
    });

    let dataSvg = '';
    if (mode === 'bar') {
      const slotW = plotW / Math.max(1, n);
      const barW = Math.max(3, Math.min(18, slotW * 0.34));
      const gap = Math.max(1, Math.min(4, slotW * 0.08));
      list.forEach((d, i) => {
        const cx = xAt(i);
        const pvH = (Math.max(0, d.pv || 0) / niceMax) * plotH;
        const uvH = (Math.max(0, d.uv || 0) / niceMax) * plotH;
        const op = d.isFuture ? '0.28' : '0.92';
        if (pvH > 0) {
          dataSvg += `<rect x="${(cx - barW - gap / 2).toFixed(1)}" y="${(padT + plotH - pvH).toFixed(1)}" width="${barW.toFixed(1)}" height="${pvH.toFixed(1)}" rx="3" fill="var(--accent)" opacity="${op}" />`;
        }
        if (uvH > 0) {
          dataSvg += `<rect x="${(cx + gap / 2).toFixed(1)}" y="${(padT + plotH - uvH).toFixed(1)}" width="${barW.toFixed(1)}" height="${uvH.toFixed(1)}" rx="3" fill="#10b981" opacity="${op}" />`;
        }
      });
    } else {
      const pvPts = list.map((d, i) => `${xAt(i).toFixed(1)},${yAt(d.pv || 0).toFixed(1)}`);
      const uvPts = list.map((d, i) => `${xAt(i).toFixed(1)},${yAt(d.uv || 0).toFixed(1)}`);
      const baselineY = (padT + plotH).toFixed(1);
      const areaD = `M ${xAt(0).toFixed(1)},${baselineY} L ${pvPts.join(' L ')} L ${xAt(n - 1).toFixed(1)},${baselineY} Z`;
      const uvAreaD = `M ${xAt(0).toFixed(1)},${baselineY} L ${uvPts.join(' L ')} L ${xAt(n - 1).toFixed(1)},${baselineY} Z`;

      dataSvg += `<path d="${areaD}" fill="url(#ptPvGrad)" />`;
      dataSvg += `<path d="${uvAreaD}" fill="url(#ptUvGrad)" />`;
      dataSvg += `<polyline fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" points="${pvPts.join(' ')}" />`;
      dataSvg += `<polyline fill="none" stroke="#10b981" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="0" points="${uvPts.join(' ')}" />`;

      // 数据点与互动标记（数据稀疏时显示常驻点）
      list.forEach((d, i) => {
        const cx = xAt(i).toFixed(1);
        const eng = (d.webplays || 0) + (d.downloads || 0);
        if (n <= 31 && (d.pv > 0 || n <= 10)) {
          dataSvg += `<circle cx="${cx}" cy="${yAt(d.pv || 0).toFixed(1)}" r="3" fill="var(--surface)" stroke="var(--accent)" stroke-width="2" />`;
        }
        if (eng > 0) {
          dataSvg += `<circle cx="${cx}" cy="${yAt(eng).toFixed(1)}" r="3.4" fill="#f59e0b" stroke="var(--surface)" stroke-width="1.5" />`;
        }
      });
    }

    // 交互透明命中柱
    const hitW = plotW / Math.max(1, n);
    let hitsSvg = '';
    list.forEach((d, i) => {
      const cx = xAt(i);
      const rx = mode === 'bar' ? (padL + i * hitW) : Math.max(padL, cx - hitW / 2);
      const rw = Math.min(W - padR - rx, hitW);
      hitsSvg += `<rect data-chart-idx="${i}" x="${rx.toFixed(1)}" y="${padT}" width="${Math.max(4, rw).toFixed(1)}" height="${plotH}" fill="transparent" style="cursor:crosshair;" />`;
    });

    container.innerHTML = `
      <svg class="analytics-chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="网站访问量趋势图">
        <defs>
          <linearGradient id="ptPvGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.22" />
            <stop offset="100%" stop-color="var(--accent)" stop-opacity="0.01" />
          </linearGradient>
          <linearGradient id="ptUvGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#10b981" stop-opacity="0.14" />
            <stop offset="100%" stop-color="#10b981" stop-opacity="0.01" />
          </linearGradient>
        </defs>
        ${gridSvg}
        ${dataSvg}
        <line class="chart-hover-line" id="pt-chart-vline" x1="0" y1="${padT}" x2="0" y2="${padT + plotH}" />
        <circle id="pt-chart-dot-pv" cx="0" cy="0" r="5" fill="var(--accent)" stroke="var(--surface)" stroke-width="2.5" style="opacity:0;pointer-events:none;" />
        <circle id="pt-chart-dot-uv" cx="0" cy="0" r="4.5" fill="#10b981" stroke="var(--surface)" stroke-width="2" style="opacity:0;pointer-events:none;" />
        ${xAxisSvg}
        ${hitsSvg}
      </svg>
      <div class="chart-tooltip" id="pt-chart-tooltip"></div>
      ${rawMax === 0 ? '<p class="muted" style="text-align:center;margin-top:6px;">当前周期尚无访问趋势记录，打开前台官网任意页面即可实时采集并显示。</p>' : ''}`;

    const tooltip = $('#pt-chart-tooltip', container);
    const vline = $('#pt-chart-vline', container);
    const dotPv = $('#pt-chart-dot-pv', container);
    const dotUv = $('#pt-chart-dot-uv', container);

    function showTip(idx) {
      const d = list[idx];
      if (!d || !tooltip) return;
      const cx = xAt(idx);
      const pvY = yAt(d.pv || 0);
      const uvY = yAt(d.uv || 0);
      if (vline) {
        vline.setAttribute('x1', cx.toFixed(1));
        vline.setAttribute('x2', cx.toFixed(1));
        vline.style.opacity = '1';
      }
      if (dotPv) {
        dotPv.setAttribute('cx', cx.toFixed(1));
        dotPv.setAttribute('cy', pvY.toFixed(1));
        dotPv.style.opacity = '1';
      }
      if (dotUv) {
        dotUv.setAttribute('cx', cx.toFixed(1));
        dotUv.setAttribute('cy', uvY.toFixed(1));
        dotUv.style.opacity = '1';
      }
      tooltip.innerHTML = `
        <div class="chart-tooltip__time">${esc(d.key)}${d.isFuture ? '（未到时段）' : ''}</div>
        <div class="chart-tooltip__row"><span>页面浏览 (PV)</span><strong>${formatInt(d.pv)}</strong></div>
        <div class="chart-tooltip__row"><span>独立访客 (UV)</span><strong>${formatInt(d.uv)}</strong></div>
        <div class="chart-tooltip__row"><span>网页即玩启动</span><strong>${formatInt(d.webplays)}</strong></div>
        <div class="chart-tooltip__row"><span>安装包下载</span><strong>${formatInt(d.downloads)}</strong></div>`;
      const pctX = cx / W;
      const wrapW = container.clientWidth || 700;
      const pxX = pctX * wrapW;
      const leftPx = pctX > 0.62 ? Math.max(8, pxX - 196) : Math.min(wrapW - 196, pxX + 16);
      tooltip.style.left = `${Math.round(leftPx)}px`;
      tooltip.classList.add('is-visible');
    }

    function hideTip() {
      if (vline) vline.style.opacity = '0';
      if (dotPv) dotPv.style.opacity = '0';
      if (dotUv) dotUv.style.opacity = '0';
      if (tooltip) tooltip.classList.remove('is-visible');
    }

    $$('[data-chart-idx]', container).forEach((rect) => {
      rect.addEventListener('mouseenter', () => showTip(Number(rect.dataset.chartIdx)));
      rect.addEventListener('click', () => showTip(Number(rect.dataset.chartIdx)));
    });
    container.addEventListener('mouseleave', hideTip);
  }

  function renderRankBars(items, barClass, emptyText) {
    if (!items || !items.length) {
      return `<div class="analytics-empty-inline">${esc(emptyText || '暂无数据')}</div>`;
    }
    const maxCount = Math.max(1, ...items.map((x) => x.count || 0));
    return `
      <div class="rank-list">
        ${items.map((item) => {
          const widthPct = Math.max(2, Math.round(((item.count || 0) / maxCount) * 100));
          return `
            <div class="rank-item">
              <div class="rank-item__top">
                <span class="rank-item__name" title="${esc(item.name)}">${esc(item.name)}</span>
                <span class="rank-item__val"><strong>${formatInt(item.count)}</strong> · ${item.pct}%</span>
              </div>
              <div class="rank-bar-track">
                <div class="rank-bar-fill ${barClass || ''}" style="width:${widthPct}%"></div>
              </div>
            </div>`;
        }).join('')}
      </div>`;
  }

  function renderAnalyticsPanel() {
    const panel = $('#panel-analytics');
    if (!panel) return;
    const data = state.analytics;
    if (!data) {
      panel.innerHTML = '<div class="empty-state">正在加载网站访问量数据...</div>';
      return;
    }

    const k = data.kpis || {};
    const rt = data.realtime || { count: 0, desktop: 0, mobile: 0, activePages: [] };
    const meta = data.meta || {};
    const deltas = k.deltas || {};
    const range = data.range || state.analyticsRange || '7d';

    const rawGames = Array.isArray(data.gameEngagement) ? data.gameEngagement.slice() : [];
    const gameSort = state.analyticsGameSort || 'heat';
    const sortedGames = rawGames
      .filter((g) => gameSort !== 'playable' || g.hasWebPlay || g.hasDownloads || g.webplays > 0 || g.downloads > 0)
      .sort((a, b) => {
        if (gameSort === 'play') return (b.webplays - a.webplays) || (b.allTimeWebplays - a.allTimeWebplays);
        if (gameSort === 'download') return (b.downloads - a.downloads) || (b.allTimeDownloads - a.allTimeDownloads);
        return (b.webplays * 4 + b.downloads * 4 + b.detailViews + b.allTimeWebplays * 0.2 + b.allTimeDownloads * 0.2)
          - (a.webplays * 4 + a.downloads * 4 + a.detailViews + a.allTimeWebplays * 0.2 + a.allTimeDownloads * 0.2);
      });
    const maxGamePlays = Math.max(1, ...sortedGames.map((g) => g.webplays || 0));
    const maxGameDownloads = Math.max(1, ...sortedGames.map((g) => g.downloads || 0));
    const activeGameDownloadCount = rawGames.filter((g) => g.downloads > 0).length;
    const formatPlatformBadge = (plat) => {
      if (plat === 'windows') return 'Windows';
      if (plat === 'android') return 'Android';
      if (plat === 'mac') return 'macOS';
      return '安装包';
    };

    const RANGES = [
      { key: 'today', label: '今日' },
      { key: 'yesterday', label: '昨日' },
      { key: '7d', label: '近 7 天' },
      { key: '30d', label: '近 30 天' },
      { key: '90d', label: '近 90 天' },
      { key: 'all', label: '全部' }
    ];

    const devMap = {};
    (data.devices || []).forEach((d) => { devMap[d.name] = d; });
    const devDesktop = devMap.desktop || { count: 0, pct: 0 };
    const devMobile = devMap.mobile || { count: 0, pct: 0 };
    const devTablet = devMap.tablet || { count: 0, pct: 0 };
    const hasDevices = (devDesktop.count + devMobile.count + devTablet.count) > 0;

    const allRecent = Array.isArray(data.recent) ? data.recent : [];
    const filteredRecent = state.analyticsRecentFilter === 'all'
      ? allRecent
      : allRecent.filter((ev) => ev.type === state.analyticsRecentFilter);

    const caddy = data.caddyLogs || { available: false, files: 0, sizeFormatted: '0 B' };
    const excludeAdmin = Boolean(data.settings && data.settings.excludeAdmin);

    panel.innerHTML = `
      <div class="analytics-stack">
        <!-- 顶部筛选与实时控制栏 -->
        <div class="analytics-toolbar">
          <div class="segmented" id="analytics-range-bar" role="tablist" aria-label="统计周期">
            ${RANGES.map((r) => `<button type="button" data-analytics-range="${r.key}" class="${range === r.key ? 'is-active' : ''}">${r.label}</button>`).join('')}
          </div>
          <div class="analytics-toolbar__right">
            <button type="button" id="btn-analytics-autorefresh" class="btn btn--ghost btn--sm">
              ${state.analyticsAutoRefresh ? '自动刷新：开 (30s)' : '自动刷新：关'}
            </button>
            <button type="button" id="btn-analytics-refresh" class="btn btn--secondary btn--sm">刷新数据 ↻</button>
          </div>
        </div>

        <!-- 实时在线与健康状态条 -->
        <div class="analytics-live-bar">
          <div class="analytics-live-main">
            <span class="live-pulse-badge">
              <span class="live-pulse-dot" aria-hidden="true"></span>
              <span>实时在线 ${formatInt(rt.count)} 人</span>
            </span>
            <div class="analytics-live-pages">
              ${rt.count > 0
                ? `<span class="muted">桌面 ${rt.desktop} · 移动 ${rt.mobile}</span>` +
                  rt.activePages.map((ap) => `<span class="tag-pill tag-pill--blue">${esc(ap.title)} · ${ap.count}</span>`).join('')
                : '<span class="muted">近 5 分钟暂无活跃访客（打开前台官网页面后会实时亮起）</span>'}
            </div>
          </div>
          <div class="analytics-live-meta">
            <span>今日累计 <strong>${formatInt(meta.todayPv)}</strong> PV / <strong>${formatInt(meta.todayUv)}</strong> UV</span>
            <span>周期拦截爬虫 <strong>${formatInt(k.botTotal)}</strong> 次</span>
            <span>数据占用 <strong>${esc(meta.storageFormatted || '0 B')}</strong></span>
          </div>
        </div>

        <!-- 5 张核心 KPI 卡片 -->
        <div class="analytics-kpi-grid">
          <div class="kpi-card">
            <div class="kpi-card__head">
              <span class="kpi-card__label">页面浏览量 (PV)</span>
              ${formatDeltaBadge(deltas.pv)}
            </div>
            <div class="kpi-card__value">${formatInt(k.pv)}</div>
            <div class="kpi-card__sub">人均 <strong>${k.pvPerUv || 0}</strong> 页 · 会话 <strong>${formatInt(k.sessions)}</strong> 次</div>
          </div>

          <div class="kpi-card">
            <div class="kpi-card__head">
              <span class="kpi-card__label">独立访客 (UV)</span>
              ${formatDeltaBadge(deltas.uv)}
            </div>
            <div class="kpi-card__value">${formatInt(k.uv)}</div>
            <div class="kpi-card__sub">新访客 <strong>${formatInt(k.newUv)}</strong> · 回访 <strong>${formatInt(k.returningUv)}</strong></div>
          </div>

          <div class="kpi-card">
            <div class="kpi-card__head">
              <span class="kpi-card__label">游戏总试玩量</span>
              ${formatDeltaBadge(deltas.webplays)}
            </div>
            <div class="kpi-card__value" style="color:var(--ok);">${formatInt(k.webplays)}</div>
            <div class="kpi-card__sub">桌面 <strong>${formatInt((k.webplayByDevice && k.webplayByDevice.desktop) || 0)}</strong> · 手机 <strong>${formatInt((k.webplayByDevice && k.webplayByDevice.mobile) || 0)}</strong> · 累计 <strong>${formatInt(meta.allTimeWebplays)}</strong></div>
          </div>

          <div class="kpi-card">
            <div class="kpi-card__head">
              <span class="kpi-card__label">安装包总下载量</span>
              ${formatDeltaBadge(deltas.downloads)}
            </div>
            <div class="kpi-card__value" style="color:var(--accent);">${formatInt(k.downloads)}</div>
            <div class="kpi-card__sub">${activeGameDownloadCount > 0 ? `涉及 <strong>${activeGameDownloadCount}</strong> 款游戏` : '周期暂无下载'} · 累计 <strong>${formatInt(meta.allTimeDownloads)}</strong></div>
          </div>

          <div class="kpi-card">
            <div class="kpi-card__head">
              <span class="kpi-card__label">平均停留与跳出率</span>
            </div>
            <div class="kpi-card__value">${formatDwellSec(k.avgDwellSec)}</div>
            <div class="kpi-card__sub">跳出率 <strong>${k.bounceRate || 0}%</strong> · 累计 <strong>${formatInt(meta.allTimePv)}</strong> PV</div>
          </div>
        </div>

        <!-- 访问趋势交互图表 -->
        <div class="analytics-card">
          <div class="analytics-card__head">
            <h3 class="analytics-card__title">
              <span>访问量趋势</span>
              <span class="analytics-card__sub">${esc(data.dateSpan ? `${data.dateSpan.start}${data.dateSpan.start === data.dateSpan.end ? '' : ' 至 ' + data.dateSpan.end}` : '')} · ${data.granularity === 'hour' ? '按小时分布' : '按天分布'}</span>
            </h3>
            <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
              <div class="chart-legend">
                <span class="chart-legend__item"><span class="chart-legend__dot chart-legend__dot--pv"></span>PV 浏览量</span>
                <span class="chart-legend__item"><span class="chart-legend__dot chart-legend__dot--uv"></span>UV 独立访客</span>
                <span class="chart-legend__item"><span class="chart-legend__dot chart-legend__dot--eng"></span>试玩 / 下载</span>
              </div>
              <div class="analytics-mini-tabs" id="analytics-chart-mode">
                <button type="button" data-chart-mode="area" class="${state.analyticsChartMode === 'area' ? 'is-active' : ''}">面积折线</button>
                <button type="button" data-chart-mode="bar" class="${state.analyticsChartMode === 'bar' ? 'is-active' : ''}">柱状对比</button>
              </div>
            </div>
          </div>
          <div id="analytics-trend-chart" class="analytics-chart-wrap"></div>
        </div>

        <!-- 专项板块：每款游戏的试玩量与下载量 -->
        <div class="analytics-card">
          <div class="analytics-card__head">
            <h3 class="analytics-card__title">
              <span>每款游戏试玩量与下载量</span>
              <span class="analytics-card__sub">共 ${rawGames.length} 款作品 · 历史累计试玩 ${formatInt(meta.allTimeWebplays)} 次 / 下载 ${formatInt(meta.allTimeDownloads)} 次</span>
            </h3>
            <div class="analytics-mini-tabs" id="analytics-game-sort">
              <button type="button" data-game-sort="heat" class="${gameSort === 'heat' ? 'is-active' : ''}">综合热度</button>
              <button type="button" data-game-sort="play" class="${gameSort === 'play' ? 'is-active' : ''}">按试玩量</button>
              <button type="button" data-game-sort="download" class="${gameSort === 'download' ? 'is-active' : ''}">按下载量</button>
              <button type="button" data-game-sort="playable" class="${gameSort === 'playable' ? 'is-active' : ''}">仅可试玩/下载</button>
            </div>
          </div>
          ${sortedGames.length ? `
            <div class="uploads-table-wrap">
              <table class="analytics-compact-table">
                <thead>
                  <tr>
                    <th>游戏作品</th>
                    <th>网页试玩量（周期 / 累计）</th>
                    <th>安装包下载量（周期 / 累计）</th>
                    <th class="num">详情浏览与转化</th>
                  </tr>
                </thead>
                <tbody>
                  ${sortedGames.map((g) => {
                    const playPct = g.webplays > 0 ? Math.max(4, Math.round((g.webplays / maxGamePlays) * 100)) : 0;
                    const dlPct = g.downloads > 0 ? Math.max(4, Math.round((g.downloads / maxGameDownloads) * 100)) : 0;
                    const plat = g.downloadsByPlatform || {};
                    const platChips = [];
                    if (plat.windows > 0) platChips.push(`<span class="plat-mini-chip">Windows ${formatInt(plat.windows)}</span>`);
                    if (plat.android > 0) platChips.push(`<span class="plat-mini-chip">Android ${formatInt(plat.android)}</span>`);
                    if (plat.mac > 0) platChips.push(`<span class="plat-mini-chip">macOS ${formatInt(plat.mac)}</span>`);
                    if (plat.other > 0) platChips.push(`<span class="plat-mini-chip">其他 ${formatInt(plat.other)}</span>`);
                    return `
                      <tr>
                        <td>
                          <div class="game-stat-cell">
                            ${g.coverImg
                              ? `<img class="game-stat-thumb" src="${esc(g.coverImg)}" alt="${esc(g.title)}" />`
                              : '<div class="game-stat-thumb game-stat-thumb--empty">游戏</div>'}
                            <div style="min-width:0;">
                              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                                <a href="game.html?id=${encodeURIComponent(g.id)}" target="_blank" rel="noopener" style="font-weight:700;color:var(--text);">${esc(g.title)}</a>
                                ${g.en ? `<span class="muted" style="font-size:11.5px;">${esc(g.en)}</span>` : ''}
                              </div>
                              <div class="game-stat-plat-row" style="margin-top:4px;">
                                ${g.hasWebPlay ? `<span class="tag-pill tag-pill--green" style="font-size:11px;padding:1px 7px;">网页即玩${g.webPlayVersion ? ' v' + esc(g.webPlayVersion) : ''}</span>` : ''}
                                ${g.hasDownloads ? `<span class="tag-pill tag-pill--blue" style="font-size:11px;padding:1px 7px;">安装包 ×${g.configuredPackages || 1}</span>` : ''}
                                ${(!g.hasWebPlay && !g.hasDownloads) ? '<span class="tag-pill" style="font-size:11px;padding:1px 7px;">仅展示作品</span>' : ''}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div class="game-stat-metric">
                            <div class="game-stat-metric__top">
                              <span class="game-stat-metric__num game-stat-metric__num--play">${formatInt(g.webplays)} 次</span>
                              <span class="game-stat-metric__meta">独立 ${formatInt(g.webplayUv)} 人</span>
                            </div>
                            <div class="rank-bar-track" style="height:6px;">
                              <div class="rank-bar-fill rank-bar-fill--green" style="width:${playPct}%;min-width:${g.webplays > 0 ? '4px' : '0'};"></div>
                            </div>
                            <div class="game-stat-metric__meta">
                              ${g.webplays > 0
                                ? `桌面 ${formatInt(g.webplayDesktop)} · 手机 ${formatInt(g.webplayMobile)}${g.avgPlayDwellSec ? ` · 均玩 ${formatDwellSec(g.avgPlayDwellSec)}` : ''}`
                                : (g.hasWebPlay ? '本周期暂无试玩' : '未配置网页版')}
                              · 累计 <strong>${formatInt(g.allTimeWebplays)}</strong>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div class="game-stat-metric">
                            <div class="game-stat-metric__top">
                              <span class="game-stat-metric__num game-stat-metric__num--dl">${formatInt(g.downloads)} 次</span>
                              <span class="game-stat-metric__meta">独立 ${formatInt(g.downloadUv)} 人</span>
                            </div>
                            <div class="rank-bar-track" style="height:6px;">
                              <div class="rank-bar-fill" style="width:${dlPct}%;min-width:${g.downloads > 0 ? '4px' : '0'};"></div>
                            </div>
                            <div class="game-stat-plat-row">
                              ${platChips.length ? platChips.join('') : `<span class="game-stat-metric__meta">${g.hasDownloads ? '本周期暂无下载' : '未上传安装包'}</span>`}
                              <span class="game-stat-metric__meta" style="margin-left:auto;">累计 <strong>${formatInt(g.allTimeDownloads)}</strong></span>
                            </div>
                          </div>
                        </td>
                        <td class="num" style="white-space:nowrap;">
                          <div><strong>${formatInt(g.detailViews)}</strong> <span class="muted">PV / ${formatInt(g.detailUv)} UV</span></div>
                          <div class="game-stat-metric__meta">
                            试玩转化 ${g.playRatePct || 0}% · 下载转化 ${g.downloadRatePct || 0}%
                          </div>
                          <div class="game-stat-metric__meta">历史浏览 ${formatInt(g.allTimeDetailViews)}</div>
                        </td>
                      </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
          ` : '<div class="analytics-empty-inline">暂无符合条件的游戏作品数据</div>'}
        </div>

        <!-- 热门页面排行 + 安装包文件下载明细 -->
        <div class="analytics-split-2">
          <div class="analytics-card">
            <div class="analytics-card__head">
              <h3 class="analytics-card__title">
                <span>热门页面排行</span>
                <span class="analytics-card__sub">Top ${(data.topPages || []).length}</span>
              </h3>
            </div>
            ${(data.topPages && data.topPages.length) ? `
              <div style="overflow-x:auto;">
                <table class="analytics-compact-table">
                  <thead>
                    <tr>
                      <th>页面</th>
                      <th class="num">PV</th>
                      <th class="num">UV</th>
                      <th class="num">占比</th>
                      <th class="num">平均停留</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${data.topPages.map((p) => `
                      <tr>
                        <td>
                          <div style="display:flex;flex-direction:column;gap:4px;min-width:160px;">
                            <div style="display:flex;align-items:center;gap:6px;">
                              <a href="${esc(p.path.replace(/^\/+/, ''))}" target="_blank" rel="noopener" style="font-weight:600;color:var(--text);">${esc(p.title)}</a>
                            </div>
                            <div class="rank-bar-track" style="height:5px;">
                              <div class="rank-bar-fill" style="width:${Math.max(3, Math.round(p.pct))}%"></div>
                            </div>
                            <span class="muted" style="font-size:11.5px;font-family:ui-monospace,monospace;">${esc(p.path)}</span>
                          </div>
                        </td>
                        <td class="num"><strong>${formatInt(p.pv)}</strong></td>
                        <td class="num">${formatInt(p.uv)}</td>
                        <td class="num">${p.pct}%</td>
                        <td class="num muted">${formatDwellSec(p.avgDwellSec)}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            ` : '<div class="analytics-empty-inline">该周期内暂无页面访问记录</div>'}
          </div>

          <div class="analytics-card">
            <div class="analytics-card__head">
              <h3 class="analytics-card__title">
                <span>安装包文件下载明细</span>
                <span class="analytics-card__sub">按文件 / 平台细分</span>
              </h3>
            </div>
            ${(data.downloadFiles && data.downloadFiles.length) ? `
              <div style="overflow-x:auto;">
                <table class="analytics-compact-table">
                  <thead>
                    <tr>
                      <th>所属游戏 / 安装包文件</th>
                      <th>平台</th>
                      <th class="num">下载次数</th>
                      <th class="num">独立人数</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${data.downloadFiles.map((f) => `
                      <tr>
                        <td>
                          <div style="font-weight:600;color:var(--text);">${esc(f.gameTitle)}</div>
                          <div class="muted" style="font-size:11.5px;font-family:ui-monospace,monospace;word-break:break-all;">${esc(f.name)}</div>
                        </td>
                        <td style="white-space:nowrap;"><span class="plat-mini-chip">${esc(formatPlatformBadge(f.platform))}</span></td>
                        <td class="num"><strong style="color:var(--accent);">${formatInt(f.count)}</strong></td>
                        <td class="num muted">${formatInt(f.uv)}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            ` : '<div class="analytics-empty-inline">当前统计周期内暂无安装包下载记录（访客在游戏详情页点击下载 .exe / .apk 后会自动统计到这里）</div>'}
          </div>
        </div>

        <!-- 三栏分析：流量来源 / 设备与系统 / 浏览器与爬虫 -->
        <div class="analytics-split-3">
          <div class="analytics-card">
            <div class="analytics-card__head">
              <h3 class="analytics-card__title"><span>流量来源渠道</span></h3>
            </div>
            ${renderRankBars(data.referrers, '', '暂无来源渠道数据')}
          </div>

          <div class="analytics-card">
            <div class="analytics-card__head">
              <h3 class="analytics-card__title"><span>设备与操作系统</span></h3>
            </div>
            ${hasDevices ? `
              <div class="device-stacked-bar" aria-label="设备占比">
                <div class="device-stacked-seg device-stacked-seg--desktop" style="width:${devDesktop.pct}%" title="桌面端 ${devDesktop.pct}%"></div>
                <div class="device-stacked-seg device-stacked-seg--mobile" style="width:${devMobile.pct}%" title="手机端 ${devMobile.pct}%"></div>
                <div class="device-stacked-seg device-stacked-seg--tablet" style="width:${devTablet.pct}%" title="平板端 ${devTablet.pct}%"></div>
              </div>
              <div class="device-pills-row">
                <div class="device-stat-chip">
                  <span class="device-stat-chip__lbl"><span class="chart-legend__dot chart-legend__dot--pv"></span>桌面端</span>
                  <span class="device-stat-chip__num">${devDesktop.pct}% <span class="muted" style="font-weight:400;">(${formatInt(devDesktop.count)})</span></span>
                </div>
                <div class="device-stat-chip">
                  <span class="device-stat-chip__lbl"><span class="chart-legend__dot chart-legend__dot--uv"></span>手机端</span>
                  <span class="device-stat-chip__num">${devMobile.pct}% <span class="muted" style="font-weight:400;">(${formatInt(devMobile.count)})</span></span>
                </div>
                <div class="device-stat-chip">
                  <span class="device-stat-chip__lbl"><span class="chart-legend__dot chart-legend__dot--eng"></span>平板</span>
                  <span class="device-stat-chip__num">${devTablet.pct}% <span class="muted" style="font-weight:400;">(${formatInt(devTablet.count)})</span></span>
                </div>
              </div>
            ` : ''}
            ${renderRankBars(data.os, 'rank-bar-fill--green', '暂无操作系统数据')}
          </div>

          <div class="analytics-card">
            <div class="analytics-card__head">
              <h3 class="analytics-card__title">
                <span>${state.analyticsBrowserTab === 'bots' ? '搜索引擎爬虫' : '浏览器 / 客户端'}</span>
              </h3>
              <div class="analytics-mini-tabs" id="analytics-browser-tab">
                <button type="button" data-browser-tab="browsers" class="${state.analyticsBrowserTab === 'browsers' ? 'is-active' : ''}">浏览器</button>
                <button type="button" data-browser-tab="bots" class="${state.analyticsBrowserTab === 'bots' ? 'is-active' : ''}">爬虫 (${formatInt(k.botTotal)})</button>
              </div>
            </div>
            ${state.analyticsBrowserTab === 'bots'
              ? renderRankBars(data.bots, 'rank-bar-fill--amber', '该周期未检测到搜索引擎或脚本爬虫')
              : renderRankBars(data.browsers, 'rank-bar-fill--violet', '暂无浏览器数据')}
          </div>
        </div>

        <!-- 实时访问日志流 -->
        <div class="analytics-card">
          <div class="analytics-card__head">
            <h3 class="analytics-card__title">
              <span>最近访问明细</span>
              <span class="analytics-card__sub">最近 ${filteredRecent.length} 条记录</span>
            </h3>
            <div class="analytics-mini-tabs" id="analytics-recent-filter">
              <button type="button" data-recent-filter="all" class="${state.analyticsRecentFilter === 'all' ? 'is-active' : ''}">全部</button>
              <button type="button" data-recent-filter="pageview" class="${state.analyticsRecentFilter === 'pageview' ? 'is-active' : ''}">页面浏览</button>
              <button type="button" data-recent-filter="webplay" class="${state.analyticsRecentFilter === 'webplay' ? 'is-active' : ''}">网页即玩</button>
              <button type="button" data-recent-filter="download" class="${state.analyticsRecentFilter === 'download' ? 'is-active' : ''}">安装包下载</button>
            </div>
          </div>
          ${filteredRecent.length ? `
            <div class="uploads-table-wrap">
              <table class="analytics-compact-table">
                <thead>
                  <tr>
                    <th>时间</th>
                    <th>行为</th>
                    <th>访问页面 / 资源</th>
                    <th>来源</th>
                    <th>设备与客户端</th>
                    <th class="num">停留</th>
                    <th>匿名访客</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredRecent.slice(0, 50).map((ev) => {
                    const typeBadge = ev.type === 'webplay'
                      ? '<span class="tag-pill tag-pill--green">网页即玩</span>'
                      : (ev.type === 'download'
                        ? '<span class="tag-pill tag-pill--amber">下载安装包</span>'
                        : '<span class="tag-pill tag-pill--blue">页面浏览</span>');
                    return `
                      <tr>
                        <td style="white-space:nowrap;" title="${esc(ev.timeLabel)}">
                          <div>${esc(formatRelativeTs(ev.ts))}</div>
                          <div class="muted" style="font-size:11px;">${esc((ev.timeLabel || '').slice(5, 19))}</div>
                        </td>
                        <td style="white-space:nowrap;">${typeBadge}</td>
                        <td>
                          <div style="font-weight:600;color:var(--text);">${esc(ev.title)}</div>
                          <div class="muted" style="font-size:11.5px;font-family:ui-monospace,monospace;">${esc(ev.path)}</div>
                        </td>
                        <td style="white-space:nowrap;">${esc(ev.referrer || '直接访问')}</td>
                        <td style="white-space:nowrap;">
                          <span>${esc(formatDeviceLabel(ev.device))}</span>
                          <span class="muted"> · ${esc(ev.os)} · ${esc(ev.browser)}</span>
                        </td>
                        <td class="num muted" style="white-space:nowrap;">${ev.dwellSec ? formatDwellSec(ev.dwellSec) : '—'}</td>
                        <td style="white-space:nowrap;">
                          <code>#${esc(ev.visitorShort)}</code>
                          ${ev.isNew ? '<span class="tag-pill tag-pill--green" style="margin-left:4px;font-size:11px;padding:1px 6px;">新</span>' : ''}
                          <div class="muted" style="font-size:11px;">${esc(ev.ipMask || '')}</div>
                        </td>
                      </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
          ` : '<div class="analytics-empty-inline">暂无符合条件的访问记录</div>'}
        </div>

        <!-- 采集配置、Caddy 历史回溯与数据管理 -->
        <div class="analytics-card">
          <div class="analytics-card__head">
            <h3 class="analytics-card__title"><span>采集规则与数据管理</span></h3>
            <span class="tag-pill tag-pill--green">无 Cookie · 隐私脱敏 · 零外部依赖</span>
          </div>
          <div class="analytics-tools-row">
            <label class="toggle-row" style="margin-bottom:0;flex:1;min-width:260px;">
              <input type="checkbox" id="chk-analytics-exclude-admin" ${excludeAdmin ? 'checked' : ''} />
              <span><strong>排除已登录管理员的访问</strong>（开启后，你本人在当前浏览器查看官网前台不会计入 PV / UV）</span>
            </label>
            <div class="analytics-tools-actions">
              <button type="button" id="btn-analytics-import-caddy" class="btn btn--secondary btn--sm" title="扫描服务器 logs/caddy-access*.log 自动去重回溯历史访客">
                ${caddy.available ? `回溯导入 Caddy 日志 (${caddy.files} 个 · ${esc(caddy.sizeFormatted)})` : '导入 Caddy 历史日志'}
              </button>
              <a class="btn btn--secondary btn--sm" href="/api/analytics/export.csv?range=${encodeURIComponent(range)}">导出当前 CSV</a>
              <button type="button" id="btn-analytics-reset" class="btn btn--danger btn--sm">清空统计数据</button>
            </div>
          </div>
          <p class="muted" style="margin-top:12px;">
            统计方式：由后端自动采集所有公开页面浏览、网页即玩启动与安装包下载（自动过滤 <code>/admin</code>、<code>/api</code>、静态资源与常见搜索引擎爬虫），并通过轻量级无 Cookie 信标补充页面停留时长与在线心跳；访客 IP 经服务端随机盐不可逆哈希后去重，硬盘永不保存原始 IP，数据按北京时间（UTC+8）落盘至 <code>server/analytics/traffic.json</code>（已加入 <code>.gitignore</code> 并在离线更新时自动受保护）。
          </p>
        </div>
      </div>`;

    // 绘制交互式趋势图表
    renderAnalyticsChart($('#analytics-trend-chart', panel), data.series || [], state.analyticsChartMode);

    // 绑定事件
    $$('[data-analytics-range]', panel).forEach((btn) => {
      btn.addEventListener('click', () => {
        state.analyticsRange = btn.dataset.analyticsRange;
        refreshAnalytics(true);
      });
    });

    $$('[data-chart-mode]', panel).forEach((btn) => {
      btn.addEventListener('click', () => {
        state.analyticsChartMode = btn.dataset.chartMode;
        $$('[data-chart-mode]', panel).forEach((b) => b.classList.toggle('is-active', b === btn));
        renderAnalyticsChart($('#analytics-trend-chart', panel), data.series || [], state.analyticsChartMode);
      });
    });

    $$('[data-game-sort]', panel).forEach((btn) => {
      btn.addEventListener('click', () => {
        state.analyticsGameSort = btn.dataset.gameSort;
        renderAnalyticsPanel();
      });
    });

    $$('[data-browser-tab]', panel).forEach((btn) => {
      btn.addEventListener('click', () => {
        state.analyticsBrowserTab = btn.dataset.browserTab;
        renderAnalyticsPanel();
      });
    });

    $$('[data-recent-filter]', panel).forEach((btn) => {
      btn.addEventListener('click', () => {
        state.analyticsRecentFilter = btn.dataset.recentFilter;
        renderAnalyticsPanel();
      });
    });

    const refreshBtn = $('#btn-analytics-refresh', panel);
    if (refreshBtn) refreshBtn.addEventListener('click', () => refreshAnalytics(false));

    const autoBtn = $('#btn-analytics-autorefresh', panel);
    if (autoBtn) {
      autoBtn.addEventListener('click', () => {
        state.analyticsAutoRefresh = !state.analyticsAutoRefresh;
        syncAnalyticsTimer();
        renderAnalyticsPanel();
        toast(state.analyticsAutoRefresh ? '已开启 30 秒自动刷新' : '已暂停自动刷新');
      });
    }

    const exAdminChk = $('#chk-analytics-exclude-admin', panel);
    if (exAdminChk) {
      exAdminChk.addEventListener('change', async () => {
        try {
          const res = await api('/api/analytics/settings', {
            method: 'PUT',
            body: { excludeAdmin: exAdminChk.checked }
          });
          if (state.analytics && res.settings) state.analytics.settings = res.settings;
          toast(exAdminChk.checked ? '已开启：管理员自身访问将不再计入统计' : '已关闭：当前浏览器的前台访问也会计入统计');
        } catch (err) {
          exAdminChk.checked = !exAdminChk.checked;
          toast(err.message, 'err');
        }
      });
    }

    const caddyBtn = $('#btn-analytics-import-caddy', panel);
    if (caddyBtn) {
      caddyBtn.addEventListener('click', async () => {
        caddyBtn.disabled = true;
        const oldTxt = caddyBtn.textContent;
        caddyBtn.textContent = '正在扫描导入...';
        try {
          const res = await api('/api/analytics/import-caddy', { method: 'POST', body: {} });
          toast(res.message || `已导入 ${res.imported || 0} 条记录`);
          await refreshAnalytics(true);
        } catch (err) {
          toast(err.message, 'err');
          caddyBtn.disabled = false;
          caddyBtn.textContent = oldTxt;
        }
      });
    }

    const resetBtn = $('#btn-analytics-reset', panel);
    if (resetBtn) {
      resetBtn.addEventListener('click', async () => {
        if (!window.confirm('确定清空全部历史网站访问量数据吗？此操作不可撤销（建议先点击「导出当前 CSV」备份）。')) return;
        try {
          await api('/api/analytics/reset', { method: 'POST', body: { confirm: 'RESET' } });
          toast('访问量统计数据已清空归零');
          await refreshAnalytics(true);
        } catch (err) {
          toast(err.message, 'err');
        }
      });
    }
  }

  function renderSubscribersPanel() {
    const panel = $('#panel-subscribers');
    if (!panel) return;
    const list = (state.subscribers && state.subscribers.items) || [];
    const cfg = state.mailConfig || {};

    panel.innerHTML = `
      <div class="page-editor-stack">
        <div class="form-section">
          <h3 class="form-section__title">
            <span>1. 已收集的订阅邮箱（共 ${list.length} 人）</span>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" id="btn-copy-all-subs" class="btn btn--secondary btn--sm" ${list.length ? '' : 'disabled'}>一键复制全部邮箱</button>
              <a class="btn btn--primary btn--sm" href="/api/subscribers/export.csv">导出 CSV 表格</a>
            </div>
          </h3>
          ${list.length ? `
            <div class="uploads-table-wrap">
              <table class="uploads-table">
                <thead>
                  <tr><th>订阅邮箱</th><th>订阅时间</th><th>来源页面</th><th>操作</th></tr>
                </thead>
                <tbody>
                  ${list.map((s) => `
                    <tr>
                      <td><strong>${esc(s.email)}</strong></td>
                      <td class="muted">${new Date(s.createdAt).toLocaleString('zh-CN', { hour12: false })}</td>
                      <td><code>${esc(s.page || '/')}</code></td>
                      <td>
                        <div style="display:flex;gap:6px;">
                          <button type="button" class="btn btn--ghost btn--sm" data-copy-url="${esc(s.email)}">复制</button>
                          <button type="button" class="btn btn--danger btn--sm" data-del-sub="${esc(s.id)}" data-sub-email="${esc(s.email)}">删除</button>
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : '<div class="empty-state">还没有访客订阅。访客在官网任意页面底部填写邮箱并点击「提交」后，会自动出现在这里。</div>'}
        </div>

        <form id="smtp-config-form" class="form-section">
          <h3 class="form-section__title">
            <span>2. 新订阅实时邮件提醒（内置零依赖 SMTP 发信）</span>
            <span class="tag-pill ${cfg.enabled ? 'tag-pill--green' : ''}">${cfg.enabled ? '已开启实时提醒' : '未开启'}</span>
          </h3>
          <p class="muted" style="margin-bottom:12px;">
            国内云服务器（如联通云天津）直连 Gmail SMTP 可能超时，推荐用 <strong>QQ 邮箱</strong> 或 <strong>网易 163 邮箱</strong>（在邮箱设置中开启 POP3/SMTP 获取 16 位授权码）作为发信通道，接收提醒的邮箱照常填你的 <code>wanzhuantianmei@gmail.com</code> 或任意常用邮箱即可。
          </p>

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
            <span class="muted" style="align-self:center;">快捷填入服务器：</span>
            <button type="button" class="btn btn--ghost btn--sm" data-smtp-preset="qq">QQ 邮箱 (465)</button>
            <button type="button" class="btn btn--ghost btn--sm" data-smtp-preset="163">网易 163 (465)</button>
            <button type="button" class="btn btn--ghost btn--sm" data-smtp-preset="exmail">腾讯企业邮 (465)</button>
            <button type="button" class="btn btn--ghost btn--sm" data-smtp-preset="gmail">Gmail (465)</button>
          </div>

          <label class="toggle-row">
            <input type="checkbox" name="smtp_enabled" ${cfg.enabled ? 'checked' : ''} />
            <span><strong>开启新订阅邮件提醒</strong>（每有新访客订阅，立即发一封邮件到下方「接收提醒邮箱」）</span>
          </label>

          <div class="grid-3">
            <label class="field"><span>SMTP 服务器地址</span><input type="text" name="smtp_host" value="${esc(cfg.host || 'smtp.qq.com')}" placeholder="smtp.qq.com" /></label>
            <label class="field"><span>端口（推荐 465 SSL）</span><input type="text" name="smtp_port" value="${esc(cfg.port || 465)}" placeholder="465" /></label>
            <label class="field">
              <span>加密方式</span>
              <select name="smtp_secure">
                <option value="true" ${cfg.secure !== false ? 'selected' : ''}>SSL / TLS（465 端口）</option>
                <option value="false" ${cfg.secure === false ? 'selected' : ''}>STARTTLS（587 端口）</option>
              </select>
            </label>
          </div>

          <div class="grid-3" style="margin-top:10px;">
            <label class="field"><span>发信邮箱账号</span><input type="text" name="smtp_user" value="${esc(cfg.user || '')}" placeholder="例如：123456@qq.com" /></label>
            <label class="field"><span>SMTP 授权码（非登录密码）</span><input type="password" name="smtp_pass" value="" placeholder="${cfg.hasPass ? '已保存授权码（留空则保持不变）' : '粘贴邮箱生成的 SMTP 授权码'}" autocomplete="new-password" /></label>
            <label class="field"><span>接收提醒邮箱（你的收件箱）</span><input type="text" name="smtp_toEmail" value="${esc(cfg.toEmail || 'wanzhuantianmei@gmail.com')}" placeholder="wanzhuantianmei@gmail.com" /></label>
          </div>

          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;">
            <button type="submit" class="btn btn--primary">保存邮箱提醒配置</button>
            <button type="button" id="btn-test-smtp" class="btn btn--secondary">发送一封测试邮件</button>
          </div>
        </form>
      </div>`;

    const copyAllBtn = $('#btn-copy-all-subs', panel);
    if (copyAllBtn) {
      copyAllBtn.addEventListener('click', () => {
        const allEmails = list.map((x) => x.email).join(', ');
        if (!allEmails) return;
        if (navigator.clipboard) {
          navigator.clipboard.writeText(allEmails).then(() => toast(`已复制全部 ${list.length} 个订阅邮箱`)).catch(() => toast(allEmails));
        } else {
          toast(allEmails);
        }
      });
    }

    $$('[data-del-sub]', panel).forEach((btn) => {
      btn.addEventListener('click', async () => {
        const email = btn.dataset.subEmail;
        if (!window.confirm(`确认从订阅名单移除 ${email} 吗？`)) return;
        try {
          await api(`/api/subscribers/${encodeURIComponent(btn.dataset.delSub)}`, { method: 'DELETE' });
          toast(`已移除 ${email}`);
          await refreshAllData();
        } catch (err) {
          toast(err.message, 'err');
        }
      });
    });

    const smtpForm = $('#smtp-config-form', panel);
    const PRESETS = {
      qq: { host: 'smtp.qq.com', port: 465, secure: 'true' },
      163: { host: 'smtp.163.com', port: 465, secure: 'true' },
      exmail: { host: 'smtp.exmail.qq.com', port: 465, secure: 'true' },
      gmail: { host: 'smtp.gmail.com', port: 465, secure: 'true' }
    };
    $$('[data-smtp-preset]', panel).forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = PRESETS[btn.dataset.smtpPreset];
        if (!p) return;
        $('[name="smtp_host"]', smtpForm).value = p.host;
        $('[name="smtp_port"]', smtpForm).value = p.port;
        $('[name="smtp_secure"]', smtpForm).value = p.secure;
        toast(`已填入 ${btn.textContent} 参数`);
      });
    });

    function readSmtpPayload() {
      return {
        enabled: $('[name="smtp_enabled"]', smtpForm).checked,
        host: $('[name="smtp_host"]', smtpForm).value.trim(),
        port: parseInt($('[name="smtp_port"]', smtpForm).value.trim() || '465', 10) || 465,
        secure: $('[name="smtp_secure"]', smtpForm).value === 'true',
        user: $('[name="smtp_user"]', smtpForm).value.trim(),
        pass: $('[name="smtp_pass"]', smtpForm).value.trim(),
        toEmail: $('[name="smtp_toEmail"]', smtpForm).value.trim()
      };
    }

    smtpForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await api('/api/mail/config', { method: 'PUT', body: readSmtpPayload() });
        if (res && res.config) state.mailConfig = res.config;
        toast('SMTP 邮件提醒配置已保存到 server/config.json');
        renderSubscribersPanel();
      } catch (err) {
        toast(err.message, 'err');
      }
    });

    $('#btn-test-smtp', panel).addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = '发送中...';
      try {
        const res = await api('/api/mail/test', { method: 'POST', body: readSmtpPayload() });
        toast(res.message || '测试邮件发送成功！请检查收件箱');
      } catch (err) {
        toast(err.message, 'err');
      } finally {
        btn.disabled = false;
        btn.textContent = '发送一封测试邮件';
      }
    });
  }

  /* ---------------- 4. 渲染上传资源库 ---------------- */
  function renderUploadsList() {
    const wrap = $('#uploads-list');
    const all = state.uploads.items || [];
    $('#uploads-total').textContent = `共 ${all.length} 个文件 · 总占用 ${state.uploads.totalFormatted || '0 B'}`;
    const filtered = state.uploadFilter === 'all' ? all : all.filter((x) => x.category === state.uploadFilter);
    if (!filtered.length) {
      wrap.innerHTML = '<div class="empty-state">暂无上传文件。在编辑游戏/影片/成员时上传的素材，或点击右上角按钮上传的文件都会出现在这里。</div>';
      return;
    }
    const catLabel = { images: '图片', videos: '视频', packages: '安装包' };
    wrap.innerHTML = `
      <table class="uploads-table">
        <thead>
          <tr><th>文件名 / 路径</th><th>分类</th><th>大小</th><th>上传时间</th><th>操作</th></tr>
        </thead>
        <tbody>
          ${filtered.map((it) => {
            const isGif = /\.gif(\?.*)?$/i.test(it.filename || it.url || '');
            const thumbHtml = it.category === 'images'
              ? `<img class="upload-thumb" src="${esc(it.url)}" alt="${esc(it.filename)}" loading="lazy" />`
              : '';
            return `
            <tr>
              <td>
                <div class="upload-file-cell">
                  ${thumbHtml}
                  <div class="upload-file-meta">
                    <div><strong>${esc(it.filename)}</strong>${isGif ? ' <span class="tag-pill tag-pill--gif">GIF 动图</span>' : ''}</div>
                    <div class="muted"><code>${esc(it.url)}</code></div>
                  </div>
                </div>
              </td>
              <td><span class="tag-pill">${catLabel[it.category] || it.category}</span></td>
              <td>${esc(it.sizeFormatted)}</td>
              <td class="muted">${new Date(it.mtime).toLocaleString('zh-CN', { hour12: false })}</td>
              <td>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="btn btn--ghost btn--sm" data-copy-url="${esc(it.url)}">复制路径</button>
                  <a class="btn btn--ghost btn--sm" href="${esc(it.url)}" target="_blank" rel="noopener">打开</a>
                  <button type="button" class="btn btn--danger btn--sm" data-del-upload="${esc(it.url)}">删除</button>
                </div>
              </td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>`;
  }

  /* ---------------- 排序与删除 ---------------- */
  async function moveItem(col, idx, dir) {
    const list = state.data[col] || [];
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const tmp = list[idx];
    list[idx] = list[target];
    list[target] = tmp;
    markSectionDirty(col);
    renderCurrentTab();
    toast('顺序已调整，请点击底部「保存」→「上传」发布到官网');
  }

  async function deleteItem(col, id, name) {
    if (!window.confirm(`确认删除「${name}」吗？删除后需点击底部「保存」→「上传」才会同步到官网。`)) return;
    state.data[col] = (state.data[col] || []).filter((x) => x.id !== id);
    syncSidebarCounts();
    markSectionDirty(col);
    renderCurrentTab();
    toast(`已从列表中移除「${name}」，请点击底部「保存」→「上传」发布`);
  }

  /* ---------------- 抽屉编辑器 ---------------- */
  function openDrawer(type, item) {
    const isNew = !item;
    let draft;
    if (type === 'game') {
      draft = item ? JSON.parse(JSON.stringify(item)) : {
        id: '',
        title: '',
        en: '',
        displayTitle: '',
        tagline: '',
        year: String(new Date().getFullYear()),
        platform: 'WINDOWS PC',
        genre: '独立游戏',
        listMeta: '',
        meta: `PlayTAFA 原创研发 · ${new Date().getFullYear()}`,
        themes: ['lifeforms'],
        formats: ['interactive'],
        featuredInHero: true,
        heroTag: '新作发布',
        heroDesc: '',
        heroCtaText: '进入游戏详情',
        heroGhostText: '全部游戏',
        heroGhostHref: 'games.html',
        featuredOnHome: false,
        homeNote: '',
        homeSubtitle: '',
        homeStills: [],
        heroImg: '',
        wordmarkImg: '',
        coverImg: '',
        mediaBg: '',
        video: '',
        poster: '',
        download: { label: '下载游戏 · Windows', file: '', size: '', version: 'v1.0', href: '' },
        downloads: [],
        webPlay: null,
        packageDesc: '',
        features: [
          { heading: '', body: '' },
          { heading: '', body: '' }
        ],
        screenshots: []
      };
      if (!Array.isArray(draft.downloads) || !draft.downloads.length) {
        if (draft.download && (draft.download.href || draft.download.file)) {
          draft.downloads = [Object.assign({ label: '下载游戏 · Windows', file: '', size: '', version: 'v1.0', href: '' }, draft.download)];
        } else {
          draft.downloads = [];
        }
      }
      if (!draft.download) {
        draft.download = draft.downloads[0]
          ? Object.assign({}, draft.downloads[0])
          : { label: '下载游戏 · Windows', file: '', size: '', version: 'v1.0', href: '' };
      }
      if (!Array.isArray(draft.features)) draft.features = [];
      if (!Array.isArray(draft.screenshots)) draft.screenshots = [];
      if (!Array.isArray(draft.homeStills)) draft.homeStills = [];
    } else if (type === 'film') {
      draft = item ? JSON.parse(JSON.stringify(item)) : {
        id: '', title: '', en: '', desc: '', video: '', poster: '',
        span: 'tile-span-3', themes: ['art'], formats: ['short'], tags: ['艺术短片'],
        featuredInHero: false, heroTag: '', heroDesc: '',
        heroCtaText: '观看影片', heroGhostText: '全部影片', heroGhostHref: 'films.html'
      };
    } else if (type === 'news') {
      draft = item ? JSON.parse(JSON.stringify(item)) : {
        id: '',
        title: '',
        category: 'release',
        categoryLabel: '新作发布',
        date: new Date().toISOString().slice(0, 7).replace('-', '.'),
        location: '天津 · PlayTAFA 实验室',
        featured: false,
        summary: '',
        video: '',
        image: '',
        body: [''],
        linkText: '',
        linkHref: ''
      };
    } else {
      draft = item ? JSON.parse(JSON.stringify(item)) : {
        id: '', name: '', role: '', city: '',
        avatar: 'resources/images/team/huluwa-1.svg', bio: [''], projects: []
      };
    }

    state.editor = { type, isNew, originalId: item ? item.id : '', draft };
    const titleMap = {
      game: isNew ? '发布新游戏作品' : `编辑游戏：${draft.title}`,
      film: isNew ? '新增影片作品' : `编辑影片：${draft.title}`,
      news: isNew ? '发布新动态 / 新闻' : `编辑动态：${draft.title}`,
      person: isNew ? '新增团队成员' : `编辑成员：${draft.name}`
    };
    $('#drawer-title').textContent = titleMap[type];
    $('#drawer-subtitle').textContent = isNew
      ? '填写完成后点击右下角「保存并立即生效」，前台所有对应页面自动同步。'
      : `记录 ID：${draft.id}`;

    if (type === 'game') renderGameForm(draft);
    if (type === 'film') renderFilmForm(draft);
    if (type === 'news') renderNewsForm(draft);
    if (type === 'person') renderPersonForm(draft);

    buildDrawerJumpBar();
    const drawerBody = $('#drawer-body');
    if (drawerBody) drawerBody.scrollTop = 0;

    $('#editor-drawer').classList.add('is-open');
    $('#editor-drawer').setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function buildDrawerJumpBar() {
    const bar = $('#drawer-jump-bar');
    const body = $('#drawer-body');
    if (!bar || !body) return;
    const sections = $$('.form-section', body).filter((sec) => sec.querySelector('.form-section__title'));
    if (sections.length < 2) {
      bar.innerHTML = '';
      bar.hidden = true;
      return;
    }
    bar.innerHTML = '';
    sections.forEach((sec, idx) => {
      const titleEl = sec.querySelector('.form-section__title');
      const clone = titleEl.cloneNode(true);
      clone.querySelectorAll('button, .btn, .form-section__actions').forEach((n) => n.remove());
      const rawText = (clone.textContent || '').replace(/\s+/g, ' ').trim();
      const shortLabel = rawText.replace(/（[^）]*）|\([^)]*\)/g, '').trim() || `分区 ${idx + 1}`;
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'drawer-jump-pill' + (idx === 0 ? ' is-active' : '');
      pill.textContent = shortLabel;
      pill.addEventListener('click', () => {
        $$('.drawer-jump-pill', bar).forEach((p) => p.classList.toggle('is-active', p === pill));
        const offsetTop = sec.offsetTop - 14;
        body.scrollTo({ top: Math.max(0, offsetTop), behavior: 'smooth' });
      });
      bar.appendChild(pill);
    });
    bar.hidden = false;
  }

  function closeDrawer() {
    $('#editor-drawer').classList.remove('is-open');
    $('#editor-drawer').setAttribute('aria-hidden', 'true');
    const bar = $('#drawer-jump-bar');
    if (bar) { bar.innerHTML = ''; bar.hidden = true; }
    document.body.style.overflow = '';
    state.editor = null;
  }

  /* ---- 辅助组件：带上传按钮的媒体输入框 ---- */
  const IMAGE_FILE_ACCEPT = 'image/gif,.gif,image/png,.png,image/jpeg,.jpg,.jpeg,image/webp,.webp,image/svg+xml,.svg,image/avif,.avif,image/*';

  function mediaFieldHtml(opts) {
    const accept = opts.category === 'videos' ? 'video/*' : opts.category === 'images' ? IMAGE_FILE_ACCEPT : '*/*';
    let preview = '';
    if (opts.category === 'images' && opts.value) {
      preview = `<img class="preview-thumb" src="${esc(opts.value)}" alt="预览" />`;
    } else if (opts.category === 'videos' && opts.value) {
      preview = `<video class="preview-video" src="${esc(opts.value)}" muted playsinline preload="metadata" controls></video>`;
    }
    return `
      <div class="field" data-media-field="${esc(opts.name)}">
        <span>${esc(opts.label)}</span>
        <div class="media-input-row">
          <input type="text" name="${esc(opts.name)}" value="${esc(opts.value || '')}" placeholder="${esc(opts.placeholder || '粘贴链接或点击右侧上传')}" />
          <label class="btn btn--secondary btn--sm">
            <span>上传</span>
            <input type="file" accept="${accept}" data-upload-target="${esc(opts.name)}" data-upload-cat="${esc(opts.category)}" hidden />
          </label>
        </div>
        <div class="progress-box" data-progress-for="${esc(opts.name)}" hidden></div>
        <div data-preview-for="${esc(opts.name)}">${preview}</div>
      </div>`;
  }

  /* ---- 游戏编辑表单 ---- */
  function renderGameForm(g) {
    const body = $('#drawer-body');
    body.innerHTML = `
      <form id="entity-form">
        <div class="form-section">
          <h3 class="form-section__title">1. 基础信息</h3>
          <div class="grid-2">
            <label class="field"><span>中文标题 *</span><input type="text" name="title" value="${esc(g.title)}" required placeholder="例如：天美对决" /></label>
            <label class="field"><span>英文标题</span><input type="text" name="en" value="${esc(g.en)}" placeholder="例如：Tianmei Duel" /></label>
          </div>
          <div class="grid-3" style="margin-top:10px;">
            <label class="field"><span>URL 标识 ID（留空自动生成）</span><input type="text" name="id" value="${esc(g.id)}" placeholder="例如：tianmei-duel" /></label>
            <label class="field"><span>年份</span><input type="text" name="year" value="${esc(g.year)}" placeholder="2026" /></label>
            <label class="field"><span>类型标签</span><input type="text" name="genre" value="${esc(g.genre)}" placeholder="2D 像素格斗" /></label>
          </div>
          <div class="grid-2" style="margin-top:10px;">
            <label class="field"><span>列表页副标签</span><input type="text" name="listMeta" value="${esc(g.listMeta)}" placeholder="例如：2D 像素格斗 · 交互游戏" /></label>
            <label class="field"><span>详情页元信息</span><input type="text" name="meta" value="${esc(g.meta)}" placeholder="PlayTAFA 原创研发 · 2026" /></label>
          </div>
          <label class="field" style="margin-top:10px;">
            <span>一句话标语（Tagline）</span>
            <input type="text" name="tagline" value="${esc(g.tagline)}" placeholder="显示在详情页主标题下方" />
          </label>
          <div class="grid-2" style="margin-top:12px;">
            <div class="field">
              <span>筛选主题（games.html 筛选器 · 可新增/编辑）</span>
              <div id="tax-game-themes"></div>
            </div>
            <div class="field">
              <span>筛选形式（games.html 筛选器 · 可新增/编辑）</span>
              <div id="tax-game-formats"></div>
            </div>
          </div>
        </div>

        <div class="form-section">
          <h3 class="form-section__title">2. 首页首屏轮播 &amp; 主打曝光</h3>
          <label class="toggle-row">
            <input type="checkbox" name="featuredInHero" ${g.featuredInHero ? 'checked' : ''} />
            <span><strong>加入首页首屏全宽轮播 Banner</strong>（自动同步到 index.html 顶部）</span>
          </label>
          <div class="grid-2">
            <label class="field"><span>轮播顶标签</span><input type="text" name="heroTag" value="${esc(g.heroTag)}" placeholder="主打新作 · 2D 像素格斗" /></label>
            <label class="field"><span>主按钮文案</span><input type="text" name="heroCtaText" value="${esc(g.heroCtaText)}" placeholder="进入游戏详情" /></label>
          </div>
          <div class="grid-2" style="margin-top:10px;">
            <label class="field"><span>次按钮文案</span><input type="text" name="heroGhostText" value="${esc(g.heroGhostText)}" placeholder="全部游戏" /></label>
            <label class="field"><span>次按钮跳转链接</span><input type="text" name="heroGhostHref" value="${esc(g.heroGhostHref)}" placeholder="games.html" /></label>
          </div>
          <label class="field" style="margin-top:10px;">
            <span>轮播简介文案</span>
            <textarea name="heroDesc" placeholder="首页首屏轮播上展示的 1-2 句简介">${esc(g.heroDesc)}</textarea>
          </label>

          <label class="toggle-row" style="margin-top:12px;">
            <input type="checkbox" name="featuredOnHome" ${g.featuredOnHome ? 'checked' : ''} />
            <span><strong>设为首页正文「原型实验」主打新作</strong>（同时间仅 1 款，勾选会自动替换旧主打）</span>
          </label>
          <div class="grid-2">
            <label class="field"><span>首页左侧引导语</span><input type="text" name="homeNote" value="${esc(g.homeNote)}" placeholder="最新自研作品现已上线展示..." /></label>
            <label class="field"><span>首页视频卡片副标题</span><input type="text" name="homeSubtitle" value="${esc(g.homeSubtitle)}" placeholder="像素风 2D 校园格斗新作..." /></label>
          </div>
          <div style="margin-top:12px;">
            <div class="form-section__title" style="margin-bottom:8px;">
              <span>首页主打双静帧图（显示在首页主打视频下方）</span>
              <button type="button" id="btn-add-home-still" class="btn btn--secondary btn--sm">+ 添加首页静帧图</button>
            </div>
            <div id="home-stills-repeater" class="repeater-list"></div>
          </div>
        </div>

        <div class="form-section">
          <h3 class="form-section__title">
            <span>3. 游戏安装包上传（支持 Windows / Android 多平台与 2GB+ 流式直传）</span>
            <button type="button" id="btn-add-download" class="btn btn--secondary btn--sm">+ 添加下载平台</button>
          </h3>
          <div id="pkg-dropzone" class="upload-dropzone">
            <p style="margin:0 0 8px;">拖拽 <code>.exe</code> / <code>.msi</code> / <code>.apk</code> / <code>.zip</code> / <code>.dmg</code> 到此处，或点击上传（同平台自动替换更新，新平台自动追加）</p>
            <label class="btn btn--primary btn--sm">
              <span>选择游戏安装包上传</span>
              <input id="pkg-file-input" type="file" hidden />
            </label>
            <p class="muted" style="margin-top:8px;">大文件采用流式写盘，实时显示进度；也可以在下方各平台卡片里单独点「替换上传」或粘贴 OSS / GitHub Releases 外链。</p>
            <div id="pkg-progress" class="progress-box" hidden></div>
          </div>
          <div id="downloads-repeater" class="repeater-list" style="margin-top:12px;"></div>
        </div>

        <div class="form-section">
          <h3 class="form-section__title">
            <span>3.5 网页即玩与热更新（免下载 · 自动识别 Windows 与手机端）</span>
            ${!state.editor.isNew ? `<a class="btn btn--secondary btn--sm" href="play.html?id=${encodeURIComponent(g.id)}" target="_blank" rel="noopener">打开试玩页 ↗</a>` : ''}
          </h3>
          ${(() => {
            const wp = (g.webPlay && typeof g.webPlay === 'object') ? g.webPlay : {};
            const suggestNextVer = (v) => {
              const s = String(v || '').trim().replace(/^v/i, '');
              const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(s);
              if (m) return `${m[1]}.${m[2]}.${Number(m[3]) + 1}`;
              return s ? `${s}.1` : '1.0.0';
            };
            const nextVer = suggestNextVer(wp.version);
            return `
              <label class="toggle-row">
                <input type="checkbox" name="wp_enabled" ${wp.enabled ? 'checked' : ''} />
                <span><strong>启用「网页直接开玩（免下载）」</strong>（开启后在游戏列表与详情页首屏自动展示「在线直接开玩」按钮）</span>
              </label>

              <div id="webplay-dropzone" class="upload-dropzone" style="margin-top:10px;">
                <p style="margin:0 0 8px;"><strong>一键发布网页版热更新：</strong>拖入或选择 <code>.zip</code>（HTML5 / Godot Web / Unity WebGL）、单文件 <code>.html</code>，或含 HTML5 的 <code>.apk</code></p>
                <div class="grid-3" style="margin:10px 0;">
                  <label class="field"><span>本次发布版本号</span><input type="text" id="wp-rel-version" value="${esc(nextVer)}" placeholder="1.0.1" /></label>
                  <label class="field"><span>目标适配端</span>
                    <select id="wp-rel-target">
                      <option value="all">通用响应式（Windows + 手机端）</option>
                      <option value="desktop">仅更新 Windows / 桌面端入口</option>
                      <option value="mobile">仅更新手机触控端专用入口</option>
                    </select>
                  </label>
                  <label class="field"><span>本次热更新说明</span><input type="text" id="wp-rel-changelog" value="" placeholder="例如：优化手机触控与关卡数值" /></label>
                </div>
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                  <label class="btn btn--primary btn--sm">
                    <span>上传并立即热更新上线</span>
                    <input id="webplay-file-input" type="file" accept=".zip,.html,.htm,.apk" hidden />
                  </label>
                  <span id="wp-live-badge" class="muted">${wp.entryUrl ? `当前线上版本：${esc(wp.version || '1.0.0')}（${esc(wp.entryUrl)}）` : '尚未上传网页版游戏包'}</span>
                </div>
                <p class="muted" style="margin-top:8px;">服务端会自动按版本号隔离解压并原子切换指针，彻底无浏览器缓存残留；在线玩家无需重新下载安装包，1 秒即可热更新到最新版。</p>
                <div id="webplay-progress" class="progress-box" hidden></div>
              </div>

              <div class="grid-2" style="margin-top:12px;">
                <label class="field"><span>当前线上版本号</span><input type="text" name="wp_version" value="${esc(wp.version || '1.0.0')}" placeholder="1.0.0" /></label>
                <label class="field"><span>最近更新说明</span><input type="text" name="wp_changelog" value="${esc(wp.changelog || '')}" placeholder="网页即玩版本" /></label>
              </div>
              <div class="grid-2" style="margin-top:10px;">
                <label class="field"><span>桌面/通用网页入口路径</span><input type="text" name="wp_entryUrl" value="${esc(wp.entryUrl || '')}" placeholder="uploads/webgames/xxx/v1.0.0/index.html" /></label>
                <label class="field"><span>手机端专用入口路径（可选，留空自动共用通用版）</span><input type="text" name="wp_mobileEntryUrl" value="${esc(wp.mobileEntryUrl || '')}" placeholder="留空表示桌面与手机共用同一响应版" /></label>
              </div>
              <div class="grid-2" style="margin-top:10px;">
                <label class="field"><span>推荐屏幕方向</span>
                  <select name="wp_orientation">
                    <option value="auto" ${(wp.orientation || 'auto') === 'auto' ? 'selected' : ''}>自动适配（横竖屏皆可）</option>
                    <option value="landscape" ${wp.orientation === 'landscape' ? 'selected' : ''}>推荐横屏（手机端自动提示全屏横屏）</option>
                    <option value="portrait" ${wp.orientation === 'portrait' ? 'selected' : ''}>推荐竖屏</option>
                  </select>
                </label>
                <label class="field"><span>游戏引擎类型</span>
                  <select name="wp_engine">
                    <option value="html5" ${(wp.engine || 'html5') === 'html5' ? 'selected' : ''}>HTML5 / Canvas / WebView</option>
                    <option value="godot" ${wp.engine === 'godot' ? 'selected' : ''}>Godot 4 Web (WebAssembly)</option>
                    <option value="unity" ${wp.engine === 'unity' ? 'selected' : ''}>Unity WebGL</option>
                    <option value="cocos" ${wp.engine === 'cocos' ? 'selected' : ''}>Cocos Creator Web</option>
                  </select>
                </label>
              </div>
              <div class="grid-2" style="margin-top:10px;">
                <label class="field"><span>Windows / 桌面端键鼠操作提示</span><input type="text" name="wp_controlsDesktop" value="${esc(wp.controlsDesktop || '')}" placeholder="例如：WASD 移动 · 鼠标瞄准 · 1-4 技能 · F 闪现" /></label>
                <label class="field"><span>手机端触控操作提示</span><input type="text" name="wp_controlsMobile" value="${esc(wp.controlsMobile || '')}" placeholder="例如：左下虚拟摇杆 · 右侧技能键 · 支持全屏横屏" /></label>
              </div>
              <div style="margin-top:12px;">
                <div class="form-section__title" style="margin-bottom:6px;">
                  <span>热更新历史版本（支持一键秒级回滚）</span>
                </div>
                <div id="webplay-history" class="repeater-list"></div>
              </div>
            `;
          })()}
        </div>

        <div class="form-section">
          <h3 class="form-section__title">4. 视觉主图与实机视频</h3>
          <div class="grid-2">
            ${mediaFieldHtml({ name: 'heroImg', label: '宣传主视觉（列表页 & 详情页首屏 · 支持 GIF 动图）', value: g.heroImg, category: 'images' })}
            ${mediaFieldHtml({ name: 'wordmarkImg', label: '透明标题艺术字（支持 PNG / GIF / SVG，可选）', value: g.wordmarkImg, category: 'images' })}
          </div>
          <div class="grid-2" style="margin-top:10px;">
            ${mediaFieldHtml({ name: 'video', label: '实机演示视频（.mp4 / .webm）', value: g.video, category: 'videos' })}
            ${mediaFieldHtml({ name: 'poster', label: '视频封面图（支持 JPG / PNG / GIF / WebP）', value: g.poster, category: 'images' })}
          </div>
          <div class="grid-2" style="margin-top:10px;">
            ${mediaFieldHtml({ name: 'mediaBg', label: '详情页底部背景图（留空同主视觉，支持 GIF）', value: g.mediaBg, category: 'images' })}
            <label class="field"><span>作品档案说明（MEDIA PACKAGE）</span><input type="text" name="packageDesc" value="${esc(g.packageDesc)}" placeholder="收录实机对战录屏与官方宣传视觉..." /></label>
          </div>
        </div>

        <div class="form-section">
          <h3 class="form-section__title">
            <span>5. 核心玩法特色（详情页纯黑居中展示区）</span>
            <button type="button" id="btn-add-feature" class="btn btn--secondary btn--sm">+ 添加一段特色</button>
          </h3>
          <div id="features-repeater" class="repeater-list"></div>
        </div>

        <div class="form-section">
          <h3 class="form-section__title">
            <span>6. 实机截图画廊（支持 JPG / PNG / GIF 动图）</span>
            <label class="btn btn--secondary btn--sm">
              <span>+ 批量上传截图 / GIF</span>
              <input id="batch-shots-input" type="file" accept="${IMAGE_FILE_ACCEPT}" multiple hidden />
            </label>
          </h3>
          <div id="batch-shots-progress" class="progress-box" hidden></div>
          <div id="shots-repeater" class="repeater-list" style="margin-top:10px;"></div>
        </div>
      </form>`;

    mountEditableTaxonomy($('#tax-game-themes', body), 'gameThemes', 'themes', g.themes);
    mountEditableTaxonomy($('#tax-game-formats', body), 'gameFormats', 'formats', g.formats);
    bindMediaUploadInputs(body);
    bindPackageUpload(body);
    bindWebPlayHotUpdate(body);
    renderDownloadsRepeater(g.downloads || []);
    renderWebPlayHistory((g.webPlay && g.webPlay.history) || []);
    renderFeaturesRepeater(g.features);
    renderShotsRepeater(g.screenshots);
    renderHomeStillsRepeater(g.homeStills || []);

    $('#btn-add-download', body).addEventListener('click', () => {
      syncRepeatersToDraft();
      const hasWin = (state.editor.draft.downloads || []).some((d) => /windows|\.exe|\.msi/i.test(`${d.label} ${d.file}`));
      state.editor.draft.downloads.push({
        label: hasWin ? '下载游戏 · Android (APK)' : '下载游戏 · Windows',
        file: '',
        size: '',
        version: 'v1.0',
        href: ''
      });
      renderDownloadsRepeater(state.editor.draft.downloads);
    });

    $('#btn-add-home-still', body).addEventListener('click', () => {
      syncRepeatersToDraft();
      state.editor.draft.homeStills.push({ src: '', alt: g.title || '', cap: '' });
      renderHomeStillsRepeater(state.editor.draft.homeStills);
    });

    $('#btn-add-feature', body).addEventListener('click', () => {
      syncRepeatersToDraft();
      state.editor.draft.features.push({ heading: '', body: '' });
      renderFeaturesRepeater(state.editor.draft.features);
    });

    $('#batch-shots-input', body).addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      syncRepeatersToDraft();
      const prog = $('#batch-shots-progress', body);
      for (let i = 0; i < files.length; i++) {
        try {
          const saved = await uploadFileStream(files[i], 'images', (info) => renderProgress(prog, info, `[${i + 1}/${files.length}] ${files[i].name}`));
          const cap = files[i].name.replace(/\.[^.]+$/, '');
          state.editor.draft.screenshots.push({ src: saved.url, cap });
        } catch (err) {
          toast(err.message, 'err');
        }
      }
      prog.hidden = true;
      e.target.value = '';
      renderShotsRepeater(state.editor.draft.screenshots);
      toast(`已上传 ${files.length} 张截图`);
    });
  }

  function inferPlatformFromFile(filename) {
    const lower = String(filename || '').toLowerCase();
    if (/\.apk$/.test(lower)) return { key: 'android', label: '下载游戏 · Android (APK)' };
    if (/\.dmg$/.test(lower)) return { key: 'mac', label: '下载游戏 · macOS' };
    if (/\.(exe|msi)$/.test(lower)) return { key: 'windows', label: '下载游戏 · Windows' };
    return { key: 'other', label: '下载游戏' };
  }

  function renderDownloadsRepeater(downloads) {
    const wrap = $('#downloads-repeater');
    if (!wrap) return;
    if (!downloads.length) {
      wrap.innerHTML = '<p class="muted">暂无下载包，可直接拖拽安装包到上方区域上传，或点击右上角「+ 添加下载平台」填写外链。</p>';
      return;
    }
    wrap.innerHTML = downloads.map((d, i) => `
      <div class="repeater-item" data-dl-idx="${i}">
        <div class="repeater-item__head">
          <span class="repeater-item__title">${DRAG_GRIP_SVG}<span>下载包 #${i + 1}${d.label ? ' · ' + esc(d.label) : ''}</span></span>
          <div class="repeater-ops">
            <label class="btn btn--secondary btn--sm" style="margin:0;">
              <span>替换上传</span>
              <input type="file" data-dl-upload="${i}" hidden />
            </label>
            <button type="button" class="btn btn--danger btn--sm" data-rm-dl="${i}">删除</button>
          </div>
        </div>
        <div class="progress-box" data-dl-progress="${i}" hidden></div>
        <div class="grid-2">
          <label class="field"><span>下载直链（上传自动填充，也可填外链）</span><input type="text" data-dl-href value="${esc(d.href)}" placeholder="uploads/packages/... 或 https://..." /></label>
          <label class="field"><span>下载按钮文案</span><input type="text" data-dl-label value="${esc(d.label)}" placeholder="下载游戏 · Windows" /></label>
        </div>
        <div class="grid-3" style="margin-top:8px;">
          <label class="field"><span>文件名</span><input type="text" data-dl-file value="${esc(d.file)}" placeholder="TianmeiDuel-Windows-x64-Setup.exe" /></label>
          <label class="field"><span>文件大小</span><input type="text" data-dl-size value="${esc(d.size)}" placeholder="205.9 MB" /></label>
          <label class="field"><span>版本号</span><input type="text" data-dl-version value="${esc(d.version)}" placeholder="v1.0" /></label>
        </div>
      </div>`).join('');

    $$('[data-dl-upload]', wrap).forEach((inp) => {
      inp.addEventListener('change', async () => {
        const file = inp.files && inp.files[0];
        if (!file) return;
        const idx = Number(inp.dataset.dlUpload);
        const prog = $(`[data-dl-progress="${idx}"]`, wrap);
        syncRepeatersToDraft();
        try {
          const saved = await uploadFileStream(file, 'packages', (info) => renderProgress(prog, info, file.name));
          const target = state.editor.draft.downloads[idx];
          if (target) {
            target.href = saved.url;
            target.file = saved.originalName;
            target.size = saved.sizeFormatted;
            if (!target.label) target.label = inferPlatformFromFile(saved.originalName).label;
          }
          renderDownloadsRepeater(state.editor.draft.downloads);
          toast(`已替换安装包：${saved.originalName}（${saved.sizeFormatted}），点击保存后生效`);
        } catch (err) {
          toast(err.message, 'err');
        } finally {
          if (prog) prog.hidden = true;
          inp.value = '';
        }
      });
    });

    $$('[data-rm-dl]', wrap).forEach((btn) => {
      btn.addEventListener('click', () => {
        syncRepeatersToDraft();
        state.editor.draft.downloads.splice(Number(btn.dataset.rmDl), 1);
        renderDownloadsRepeater(state.editor.draft.downloads);
      });
    });

    bindDragSort(wrap, {
      itemSelector: '.repeater-item',
      handleOnly: true,
      onReorder: (from, to) => {
        syncRepeatersToDraft();
        const [m] = state.editor.draft.downloads.splice(from, 1);
        state.editor.draft.downloads.splice(to, 0, m);
        renderDownloadsRepeater(state.editor.draft.downloads);
      }
    });
  }

  function renderFeaturesRepeater(features) {
    const wrap = $('#features-repeater');
    if (!wrap) return;
    if (!features.length) {
      wrap.innerHTML = '<p class="muted">暂无特色段落，点击右上角「+ 添加一段特色」。</p>';
      return;
    }
    wrap.innerHTML = features.map((f, i) => `
      <div class="repeater-item" data-feat-idx="${i}">
        <div class="repeater-item__head">
          <span class="repeater-item__title">${DRAG_GRIP_SVG}<span>特色 #${i + 1}</span></span>
          <button type="button" class="btn btn--danger btn--sm" data-rm-feat="${i}">删除</button>
        </div>
        <label class="field"><span>标题</span><input type="text" data-feat-heading value="${esc(f.heading)}" placeholder="例如：硬核连段与精准攻防博弈" /></label>
        <label class="field"><span>正文</span><textarea data-feat-body placeholder="详细描述玩法亮点">${esc(f.body)}</textarea></label>
      </div>`).join('');
    $$('[data-rm-feat]', wrap).forEach((btn) => {
      btn.addEventListener('click', () => {
        syncRepeatersToDraft();
        state.editor.draft.features.splice(Number(btn.dataset.rmFeat), 1);
        renderFeaturesRepeater(state.editor.draft.features);
      });
    });
    bindDragSort(wrap, {
      itemSelector: '.repeater-item',
      handleOnly: true,
      onReorder: (from, to) => {
        syncRepeatersToDraft();
        const [m] = state.editor.draft.features.splice(from, 1);
        state.editor.draft.features.splice(to, 0, m);
        renderFeaturesRepeater(state.editor.draft.features);
      }
    });
  }

  function renderShotsRepeater(shots) {
    const wrap = $('#shots-repeater');
    if (!wrap) return;
    if (!shots.length) {
      wrap.innerHTML = '<p class="muted">暂无实机截图，可点击右上角「+ 批量上传截图」。</p>';
      return;
    }
    wrap.innerHTML = shots.map((s, i) => `
      <div class="repeater-item" data-shot-idx="${i}">
        <div class="repeater-item__head">
          <span class="repeater-item__title">${DRAG_GRIP_SVG}<span>截图 #${i + 1}</span></span>
          <button type="button" class="btn btn--danger btn--sm" data-rm-shot="${i}">删除</button>
        </div>
        <div style="display:grid;grid-template-columns:96px 1fr;gap:10px;align-items:center;">
          <img src="${esc(s.src)}" alt="" style="width:96px;height:56px;object-fit:cover;border-radius:6px;border:1px solid var(--border);" />
          <div style="display:flex;flex-direction:column;gap:6px;">
            <input type="text" data-shot-src value="${esc(s.src)}" placeholder="图片路径" style="background:var(--bg);border:1px solid var(--border);border-radius:6px;padding:6px 8px;color:var(--text);" />
            <input type="text" data-shot-cap value="${esc(s.cap)}" placeholder="截图说明文字" style="background:var(--bg);border:1px solid var(--border);border-radius:6px;padding:6px 8px;color:var(--text);" />
          </div>
        </div>
      </div>`).join('');
    $$('[data-rm-shot]', wrap).forEach((btn) => {
      btn.addEventListener('click', () => {
        syncRepeatersToDraft();
        state.editor.draft.screenshots.splice(Number(btn.dataset.rmShot), 1);
        renderShotsRepeater(state.editor.draft.screenshots);
      });
    });
    bindDragSort(wrap, {
      itemSelector: '.repeater-item',
      handleOnly: true,
      onReorder: (from, to) => {
        syncRepeatersToDraft();
        const [m] = state.editor.draft.screenshots.splice(from, 1);
        state.editor.draft.screenshots.splice(to, 0, m);
        renderShotsRepeater(state.editor.draft.screenshots);
      }
    });
  }

  function renderHomeStillsRepeater(stills) {
    const wrap = $('#home-stills-repeater');
    if (!wrap) return;
    if (!stills.length) {
      wrap.innerHTML = '<p class="muted">留空时会自动取下方前 2 张实机截图；如需自定义首页双图，可点击右上角「+ 添加首页静帧图」。</p>';
      return;
    }
    wrap.innerHTML = stills.map((st, i) => `
      <div class="repeater-item" data-still-idx="${i}">
        <div class="repeater-item__head">
          <span class="repeater-item__title">${DRAG_GRIP_SVG}<span>首页静帧图 #${i + 1}</span></span>
          <button type="button" class="btn btn--danger btn--sm" data-rm-still="${i}">删除</button>
        </div>
        ${mediaFieldHtml({ name: `homeStill_src_${i}`, label: '静帧图片路径', value: st.src, category: 'images' })}
        <div class="grid-2">
          <label class="field"><span>右下角标注文字</span><input type="text" data-still-cap value="${esc(st.cap)}" placeholder="例如：主视觉 · 火焰校门" /></label>
          <label class="field"><span>图片说明（Alt）</span><input type="text" data-still-alt value="${esc(st.alt)}" placeholder="例如：天美对决主视觉" /></label>
        </div>
      </div>`).join('');
    bindMediaUploadInputs(wrap);
    $$('[data-rm-still]', wrap).forEach((btn) => {
      btn.addEventListener('click', () => {
        syncRepeatersToDraft();
        state.editor.draft.homeStills.splice(Number(btn.dataset.rmStill), 1);
        renderHomeStillsRepeater(state.editor.draft.homeStills);
      });
    });
    bindDragSort(wrap, {
      itemSelector: '.repeater-item',
      handleOnly: true,
      onReorder: (from, to) => {
        syncRepeatersToDraft();
        const [m] = state.editor.draft.homeStills.splice(from, 1);
        state.editor.draft.homeStills.splice(to, 0, m);
        renderHomeStillsRepeater(state.editor.draft.homeStills);
      }
    });
  }

  function syncRepeatersToDraft() {
    if (!state.editor || state.editor.type !== 'game') return;
    const dlWrap = $('#downloads-repeater');
    if (dlWrap) {
      const dlEls = $$('.repeater-item', dlWrap);
      state.editor.draft.downloads = dlEls.map((el) => ({
        label: ($('[data-dl-label]', el)?.value || '').trim() || '下载游戏',
        file: ($('[data-dl-file]', el)?.value || '').trim(),
        size: ($('[data-dl-size]', el)?.value || '').trim(),
        version: ($('[data-dl-version]', el)?.value || '').trim() || 'v1.0',
        href: ($('[data-dl-href]', el)?.value || '').trim()
      }));
    }
    const stillEls = $$('#home-stills-repeater .repeater-item');
    if (stillEls.length) {
      state.editor.draft.homeStills = stillEls.map((el, i) => ({
        src: ($(`input[name="homeStill_src_${i}"]`, el)?.value || '').trim(),
        cap: ($('[data-still-cap]', el)?.value || '').trim(),
        alt: ($('[data-still-alt]', el)?.value || '').trim()
      }));
    }
    const featEls = $$('#features-repeater .repeater-item');
    if (featEls.length) {
      state.editor.draft.features = featEls.map((el) => ({
        heading: $('[data-feat-heading]', el).value.trim(),
        body: $('[data-feat-body]', el).value.trim()
      }));
    }
    const shotEls = $$('#shots-repeater .repeater-item');
    if (shotEls.length) {
      state.editor.draft.screenshots = shotEls.map((el) => ({
        src: $('[data-shot-src]', el).value.trim(),
        cap: $('[data-shot-cap]', el).value.trim()
      }));
    }
  }

  /* ---- 影片编辑表单 ---- */
  function renderFilmForm(f) {
    const body = $('#drawer-body');
    body.innerHTML = `
      <form id="entity-form">
        <div class="form-section">
          <h3 class="form-section__title">影片基本信息</h3>
          <div class="grid-2">
            <label class="field"><span>影片标题 *</span><input type="text" name="title" value="${esc(f.title)}" required placeholder="例如：蜕变 · Transfiguration" /></label>
            <label class="field"><span>URL 标识 ID（留空自动生成）</span><input type="text" name="id" value="${esc(f.id)}" placeholder="例如：transfiguration" /></label>
          </div>
          <label class="field" style="margin-top:10px;">
            <span>影片简介</span>
            <textarea name="desc" placeholder="一句话介绍影片概念与视觉语言">${esc(f.desc)}</textarea>
          </label>
          <div class="grid-2" style="margin-top:10px;">
            <label class="field">
              <span>页面排版宽度</span>
              <select name="span">
                ${FILM_SPANS.map((s) => `<option value="${s.value}" ${f.span === s.value ? 'selected' : ''}>${s.label}</option>`).join('')}
              </select>
            </label>
            <label class="field"><span>展示标签（逗号分隔）</span><input type="text" name="tags" value="${esc((f.tags || []).join(', '))}" placeholder="艺术短片, 影像艺术" /></label>
          </div>
        </div>

        <div class="form-section">
          <h3 class="form-section__title">视频文件与筛选分类</h3>
          <div class="grid-2">
            ${mediaFieldHtml({ name: 'video', label: '影片视频（.mp4 / .webm）', value: f.video, category: 'videos' })}
            ${mediaFieldHtml({ name: 'poster', label: '影片封面图（可选，支持 GIF 动图）', value: f.poster, category: 'images' })}
          </div>
          <div class="grid-2" style="margin-top:12px;">
            <div class="field">
              <span>主题筛选（films.html 筛选器 · 可新增/编辑）</span>
              <div id="tax-film-themes"></div>
            </div>
            <div class="field">
              <span>形式筛选（films.html 筛选器 · 可新增/编辑）</span>
              <div id="tax-film-formats"></div>
            </div>
          </div>
        </div>

        <div class="form-section">
          <h3 class="form-section__title">首页首屏轮播 Banner 设置</h3>
          <label class="check-card" style="margin-bottom:12px;">
            <input type="checkbox" name="featuredInHero" ${f.featuredInHero ? 'checked' : ''} />
            <span>加入首页首屏轮播 Banner（勾选后本影片将与主打游戏共同出现在首页顶部大轮播中）</span>
          </label>
          <div class="grid-2">
            <label class="field"><span>Banner 左上角标签（留空自动取首个标签）</span><input type="text" name="heroTag" value="${esc(f.heroTag || '')}" placeholder="例如：动态影像 · 艺术短片" /></label>
            <label class="field"><span>Banner 英文副标题（可选）</span><input type="text" name="en" value="${esc(f.en || '')}" placeholder="例如：Transfiguration" /></label>
            <label class="field"><span>Banner 主按钮文案（点击跳转至影片页对应位置）</span><input type="text" name="heroCtaText" value="${esc(f.heroCtaText || '观看影片')}" placeholder="观看影片" /></label>
            <label class="field"><span>Banner 次按钮文案</span><input type="text" name="heroGhostText" value="${esc(f.heroGhostText || '全部影片')}" placeholder="全部影片" /></label>
          </div>
          <label class="field" style="margin-top:10px;">
            <span>Banner 次按钮链接</span>
            <input type="text" name="heroGhostHref" value="${esc(f.heroGhostHref || 'films.html')}" placeholder="films.html" />
          </label>
          <label class="field" style="margin-top:10px;">
            <span>Banner 简介文案（留空默认使用上方影片简介）</span>
            <textarea name="heroDesc" placeholder="首页轮播上展示的简短推荐语">${esc(f.heroDesc || '')}</textarea>
          </label>
        </div>
      </form>`;
    mountEditableTaxonomy($('#tax-film-themes', body), 'filmThemes', 'themes', f.themes);
    mountEditableTaxonomy($('#tax-film-formats', body), 'filmFormats', 'formats', f.formats);
    bindMediaUploadInputs(body);
  }

  /* ---- 动态 / 新闻编辑表单 ---- */
  function renderNewsForm(n) {
    const body = $('#drawer-body');
    const NEWS_CATS = [
      { value: 'release', label: '新作发布' },
      { value: 'exhibition', label: '展览现场' },
      { value: 'talk', label: '对谈研究' },
      { value: 'award', label: '合作与荣誉' }
    ];
    body.innerHTML = `
      <form id="entity-form">
        <div class="form-section">
          <h3 class="form-section__title">1. 动态基本信息</h3>
          <label class="field">
            <span>主标题 *</span>
            <input type="text" name="title" value="${esc(n.title)}" required placeholder="例如：自研像素格斗新作《天美对决》实机演示公开" />
          </label>
          <div class="grid-3" style="margin-top:10px;">
            <label class="field">
              <span>分类</span>
              <select name="category">
                ${NEWS_CATS.map((c) => `<option value="${c.value}" ${n.category === c.value ? 'selected' : ''}>${c.label}</option>`).join('')}
              </select>
            </label>
            <label class="field"><span>时间标注（如 2026.12）</span><input type="text" name="date" value="${esc(n.date)}" placeholder="2026.12" /></label>
            <label class="field"><span>URL 标识 ID（留空自动生成）</span><input type="text" name="id" value="${esc(n.id)}" placeholder="例如：tianmei-duel-launch" /></label>
          </div>
          <div class="grid-2" style="margin-top:10px;">
            <label class="field"><span>现场地点 / 机构</span><input type="text" name="location" value="${esc(n.location)}" placeholder="例如：上海 · 西岸艺术中心" /></label>
            <label class="field"><span>自定义分类显示名（留空按上方分类）</span><input type="text" name="categoryLabel" value="${esc(n.categoryLabel)}" placeholder="新作发布" /></label>
          </div>
          <label class="toggle-row" style="margin-top:12px;">
            <input type="checkbox" name="featured" ${n.featured ? 'checked' : ''} />
            <span><strong>设为动态页置顶头条</strong>（展示在页面最上方 4:2 大图/视频聚焦位）</span>
          </label>
        </div>

        <div class="form-section">
          <h3 class="form-section__title">2. 配图与视频素材</h3>
          <div class="grid-2">
            ${mediaFieldHtml({ name: 'image', label: '封面配图（列表缩略图 & 视频海报，支持 GIF 动图）', value: n.image, category: 'images' })}
            ${mediaFieldHtml({ name: 'video', label: '动态展示视频（可选，头条与阅读抽屉自动循环播放）', value: n.video, category: 'videos' })}
          </div>
        </div>

        <div class="form-section">
          <h3 class="form-section__title">3. 摘要、正文与跳转链接</h3>
          <label class="field">
            <span>导语摘要（显示在卡片与编年列表）</span>
            <textarea name="summary" placeholder="2 句精炼介绍...">${esc(n.summary)}</textarea>
          </label>
          <label class="field" style="margin-top:10px;">
            <span>全文正文（支持用 <code>## 小标题</code> 插入章节标题，每换行自动分为独立段落）</span>
            <textarea name="body" style="min-height:150px;" placeholder="输入完整报道、展览介绍或开发日志...">${esc((n.body || []).join('\n\n'))}</textarea>
          </label>
          <div class="grid-2" style="margin-top:10px;">
            <label class="field"><span>底部跳转按钮文案（可选）</span><input type="text" name="linkText" value="${esc(n.linkText)}" placeholder="例如：进入《天美对决》专题页" /></label>
            <label class="field"><span>跳转链接（站内路径或外链）</span><input type="text" name="linkHref" value="${esc(n.linkHref)}" placeholder="game.html?id=tianmei-duel 或 https://..." /></label>
          </div>
        </div>
      </form>`;

    const catSel = $('select[name="category"]', body);
    const catLbl = $('input[name="categoryLabel"]', body);
    catSel.addEventListener('change', () => {
      const found = NEWS_CATS.find((c) => c.value === catSel.value);
      if (found) catLbl.value = found.label;
    });
    bindMediaUploadInputs(body);
  }

  /* ---- 团队成员编辑表单 ---- */
  function renderPersonForm(p) {
    const body = $('#drawer-body');
    const allProjects = [
      ...(state.data.games || []).map((g) => ({ id: g.id, label: `[游戏] ${g.displayTitle || g.title}` })),
      ...(state.data.films || []).map((f) => ({ id: f.id, label: `[影片] ${f.title}` }))
    ];
    body.innerHTML = `
      <form id="entity-form">
        <div class="form-section">
          <h3 class="form-section__title">成员资料</h3>
          <div class="grid-2">
            <label class="field"><span>姓名 *</span><input type="text" name="name" value="${esc(p.name)}" required placeholder="成员姓名" /></label>
            <label class="field"><span>URL 标识 ID（留空自动生成）</span><input type="text" name="id" value="${esc(p.id)}" placeholder="例如：zhang-san" /></label>
          </div>
          <div style="margin-top:10px;">
            <label class="field"><span>职位 / 角色</span><input type="text" name="role" value="${esc(p.role)}" placeholder="例如：视觉设计师 / 主程序 / 美术指导" /></label>
          </div>
          <div style="margin-top:10px;">
            ${mediaFieldHtml({ name: 'avatar', label: '头像图片（支持 JPG / PNG / GIF 动图 / WebP / SVG）', value: p.avatar, category: 'images' })}
          </div>
          <label class="field" style="margin-top:10px;">
            <span>个人简介（每换行一次自动分为独立段落）</span>
            <textarea name="bio" style="min-height:130px;" placeholder="输入成员经历与研究方向...">${esc((p.bio || []).join('\n\n'))}</textarea>
          </label>
        </div>

        <div class="form-section">
          <h3 class="form-section__title">参与的精选项目（显示在成员详情页底部）</h3>
          <div class="check-group">
            ${allProjects.map((pr) => `
              <label class="check-chip">
                <input type="checkbox" name="projects" value="${esc(pr.id)}" ${(p.projects || []).includes(pr.id) ? 'checked' : ''} />
                ${esc(pr.label)}
              </label>`).join('')}
          </div>
        </div>
      </form>`;
    bindMediaUploadInputs(body);
  }

  function bindMediaUploadInputs(root) {
    $$('input[data-upload-target]', root).forEach((fileInput) => {
      const targetName = fileInput.dataset.uploadTarget;
      const cat = fileInput.dataset.uploadCat;
      const textInput = $(`input[name="${targetName}"]`, root);
      const prog = $(`[data-progress-for="${targetName}"]`, root);
      const prev = $(`[data-preview-for="${targetName}"]`, root);

      function updatePreview(url) {
        if (!prev) return;
        const clean = String(url || '').trim();
        if (!clean) {
          prev.innerHTML = '';
          return;
        }
        if (cat === 'images') {
          prev.innerHTML = `<img class="preview-thumb" src="${esc(clean)}" alt="预览" />`;
        } else if (cat === 'videos') {
          prev.innerHTML = `<video class="preview-video" src="${esc(clean)}" muted playsinline preload="metadata" controls></video>`;
        }
      }

      if (textInput && !textInput._previewBound) {
        textInput._previewBound = true;
        textInput.addEventListener('change', () => updatePreview(textInput.value));
      }

      fileInput.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          const saved = await uploadFileStream(file, cat, (info) => renderProgress(prog, info, file.name));
          if (textInput) textInput.value = saved.url;
          updatePreview(saved.url);
          toast(`上传成功：${saved.originalName} (${saved.sizeFormatted})`);
        } catch (err) {
          toast(err.message, 'err');
        } finally {
          if (prog) prog.hidden = true;
          e.target.value = '';
        }
      });
    });
  }

  function bindPackageUpload(root) {
    const dropzone = $('#pkg-dropzone', root);
    const input = $('#pkg-file-input', root);
    const prog = $('#pkg-progress', root);
    if (!dropzone || !input) return;

    async function handlePkgFile(file) {
      if (!file) return;
      try {
        syncRepeatersToDraft();
        const saved = await uploadFileStream(file, 'packages', (info) => renderProgress(prog, info, file.name));
        const inferred = inferPlatformFromFile(saved.originalName);
        if (!Array.isArray(state.editor.draft.downloads)) state.editor.draft.downloads = [];
        const list = state.editor.draft.downloads;
        const matchIdx = list.findIndex((d) => {
          const sig = `${d.label || ''} ${d.file || ''} ${d.href || ''}`.toLowerCase();
          if (inferred.key === 'android') return /android|\.apk/.test(sig);
          if (inferred.key === 'mac') return /mac|\.dmg/.test(sig);
          if (inferred.key === 'windows') return /windows|\.exe|\.msi/.test(sig);
          return false;
        });
        if (matchIdx >= 0) {
          list[matchIdx].href = saved.url;
          list[matchIdx].file = saved.originalName;
          list[matchIdx].size = saved.sizeFormatted;
          if (!list[matchIdx].label) list[matchIdx].label = inferred.label;
          toast(`已自动替换「${list[matchIdx].label}」为最新安装包（${saved.sizeFormatted}）`);
        } else {
          list.push({
            label: inferred.label,
            file: saved.originalName,
            size: saved.sizeFormatted,
            version: 'v1.0',
            href: saved.url
          });
          toast(`已新增安装包「${inferred.label}」：${saved.originalName}（${saved.sizeFormatted}）`);
        }
        renderDownloadsRepeater(list);
      } catch (err) {
        toast(err.message, 'err');
      } finally {
        prog.hidden = true;
      }
    }

    input.addEventListener('change', () => {
      if (input.files && input.files[0]) handlePkgFile(input.files[0]);
      input.value = '';
    });

    dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('is-drag'); });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-drag'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('is-drag');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        handlePkgFile(e.dataTransfer.files[0]);
      }
    });
  }

  function uploadWebGameReleaseStream(gameId, file, meta, onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const startTime = Date.now();
      xhr.open('POST', `/api/webgames/${encodeURIComponent(gameId)}/release`);
      xhr.withCredentials = true;
      xhr.setRequestHeader('Content-Type', 'application/octet-stream');
      xhr.setRequestHeader('X-Filename', encodeURIComponent(file.name));
      if (meta.version) xhr.setRequestHeader('X-Version', encodeURIComponent(meta.version));
      if (meta.target) xhr.setRequestHeader('X-Target', meta.target);
      if (meta.changelog) xhr.setRequestHeader('X-Changelog', encodeURIComponent(meta.changelog));
      if (meta.orientation) xhr.setRequestHeader('X-Orientation', meta.orientation);
      if (meta.engine) xhr.setRequestHeader('X-Engine', meta.engine);

      xhr.upload.onprogress = (ev) => {
        if (!ev.lengthComputable || !onProgress) return;
        const elapsed = Math.max(0.1, (Date.now() - startTime) / 1000);
        const speed = ev.loaded / elapsed;
        onProgress({
          loaded: ev.loaded,
          total: ev.total,
          pct: Math.min(100, Math.round((ev.loaded / ev.total) * 100)),
          speed
        });
      };
      xhr.onerror = () => reject(new Error('网络错误：热更新包上传中断'));
      xhr.onload = () => {
        let parsed = {};
        try { parsed = JSON.parse(xhr.responseText || '{}'); } catch (_) {}
        if (xhr.status >= 200 && xhr.status < 300 && parsed.ok) {
          resolve(parsed);
        } else {
          reject(new Error(parsed.error || `热更新发布失败 (HTTP ${xhr.status})`));
        }
      };
      xhr.send(file);
    });
  }

  function renderWebPlayHistory(history) {
    const wrap = $('#webplay-history');
    if (!wrap) return;
    const list = Array.isArray(history) ? history : [];
    const curUrl = ($('#entity-form [name="wp_entryUrl"]')?.value || '').trim();
    if (!list.length) {
      wrap.innerHTML = '<p class="muted">暂无热更新发布记录。上传 .zip / .html 后将自动记录版本并支持一键回滚。</p>';
      return;
    }
    wrap.innerHTML = list.map((h, idx) => {
      const isActive = curUrl && h.entryUrl === curUrl;
      const targetTxt = h.target === 'mobile' ? '手机端' : (h.target === 'desktop' ? 'Windows/桌面端' : '双端通用');
      const timeTxt = h.releasedAt ? new Date(h.releasedAt).toLocaleString('zh-CN', { hour12: false }) : '';
      return `
        <div class="repeater-item" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div style="min-width:0;flex:1;">
            <div>
              <strong>${esc(h.version || 'v1.0.0')}</strong>
              ${isActive ? '<span class="tag-pill tag-pill--green" style="margin-left:6px;">当前线上</span>' : ''}
              <span class="muted" style="margin-left:8px;">${esc(targetTxt)}${h.sizeFormatted ? ` · ${esc(h.sizeFormatted)}` : ''}${h.fileCount ? ` · ${h.fileCount} 个文件` : ''}</span>
            </div>
            <div class="muted" style="font-size:12px;margin-top:3px;">${esc(h.changelog || '网页即玩版本')}${timeTxt ? ` · ${esc(timeTxt)}` : ''}</div>
          </div>
          ${!isActive ? `<button type="button" class="btn btn--secondary btn--sm" data-wp-rollback="${idx}">回滚到此版本</button>` : ''}
        </div>`;
    }).join('');

    $$('[data-wp-rollback]', wrap).forEach((btn) => {
      btn.addEventListener('click', async () => {
        const i = Number(btn.dataset.wpRollback);
        const target = list[i];
        if (!target || !state.editor) return;
        const gameId = state.editor.originalId || ($('#entity-form [name="id"]')?.value || '').trim();
        if (!gameId || state.editor.isNew) {
          toast('请先保存新建的游戏后再执行回滚', 'err');
          return;
        }
        try {
          const res = await api(`/api/webgames/${encodeURIComponent(gameId)}/rollback`, {
            method: 'POST',
            body: JSON.stringify({ version: target.version, entryUrl: target.entryUrl })
          });
          applyWebPlayToForm(res.webPlay);
          await refreshStudioDataSilently();
          toast(`已瞬间回滚至 ${target.version}，线上玩家立即生效`);
        } catch (err) {
          toast(err.message, 'err');
        }
      });
    });
  }

  function applyWebPlayToForm(wp) {
    const form = $('#entity-form');
    if (!form || !wp) return;
    if (state.editor && state.editor.draft) state.editor.draft.webPlay = wp;
    const setV = (n, v) => { const el = $(`[name="${n}"]`, form); if (el) el.value = v || ''; };
    const chk = $('[name="wp_enabled"]', form);
    if (chk) chk.checked = Boolean(wp.enabled);
    setV('wp_version', wp.version || '1.0.0');
    setV('wp_changelog', wp.changelog || '');
    setV('wp_entryUrl', wp.entryUrl || '');
    setV('wp_mobileEntryUrl', wp.mobileEntryUrl || '');
    setV('wp_orientation', wp.orientation || 'auto');
    setV('wp_engine', wp.engine || 'html5');
    const badge = $('#wp-live-badge', form);
    if (badge) badge.textContent = `当前线上版本：${wp.version || '1.0.0'}（${wp.entryUrl || ''}）`;
    const nextInput = $('#wp-rel-version', form);
    if (nextInput && wp.version) {
      const m = /^v?(\d+)\.(\d+)\.(\d+)$/i.exec(String(wp.version).trim());
      if (m) nextInput.value = `${m[1]}.${m[2]}.${Number(m[3]) + 1}`;
    }
    renderWebPlayHistory(wp.history || []);
  }

  async function refreshStudioDataSilently() {
    try {
      const latest = await api('/api/studio');
      if (latest && Array.isArray(latest.games)) {
        state.data = latest;
        renderGamesList();
      }
    } catch (_) {}
  }

  function bindWebPlayHotUpdate(root) {
    const dropzone = $('#webplay-dropzone', root);
    const input = $('#webplay-file-input', root);
    const prog = $('#webplay-progress', root);
    if (!dropzone || !input) return;

    async function handleWebFile(file) {
      if (!file || !state.editor) return;
      if (state.editor.isNew) {
        toast('请先点击右下角「确认写入列表」保存新游戏后，再上传热更新网页包', 'err');
        return;
      }
      const gameId = state.editor.originalId || ($('#entity-form [name="id"]')?.value || '').trim();
      const form = $('#entity-form');
      const meta = {
        version: ($('#wp-rel-version', root)?.value || '').trim(),
        target: ($('#wp-rel-target', root)?.value || 'all').trim(),
        changelog: ($('#wp-rel-changelog', root)?.value || '').trim(),
        orientation: ($('[name="wp_orientation"]', form)?.value || 'auto').trim(),
        engine: ($('[name="wp_engine"]', form)?.value || 'html5').trim()
      };
      try {
        const res = await uploadWebGameReleaseStream(gameId, file, meta, (info) => renderProgress(prog, info, `热更新上传解压中：${file.name}`));
        applyWebPlayToForm(res.webPlay);
        if ($('#wp-rel-changelog', root)) $('#wp-rel-changelog', root).value = '';
        await refreshStudioDataSilently();
        toast(`热更新 ${res.release.version} 已上线（${res.release.fileCount} 个文件，${res.release.sizeFormatted}）`);
      } catch (err) {
        toast(err.message, 'err');
      } finally {
        prog.hidden = true;
      }
    }

    input.addEventListener('change', () => {
      if (input.files && input.files[0]) handleWebFile(input.files[0]);
      input.value = '';
    });
    dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('is-drag'); });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-drag'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('is-drag');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleWebFile(e.dataTransfer.files[0]);
      }
    });
  }

  /* ---------------- 保存抽屉表单 ---------------- */
  async function saveDrawer() {
    if (!state.editor) return;
    const form = $('#entity-form');
    if (!form.reportValidity()) return;

    const btn = $('#drawer-save-btn');
    btn.disabled = true;
    btn.textContent = '保存中...';

    try {
      const { type, isNew, originalId, draft } = state.editor;
      let col = type === 'game' ? 'games' : type === 'film' ? 'films' : type === 'news' ? 'news' : 'people';
      let payload;

      if (type === 'game') {
        syncRepeatersToDraft();
        const getVal = (n) => ($('[name="' + n + '"]', form)?.value || '').trim();
        const getChecks = (n) => $$(`input[name="${n}"]:checked`, form).map((x) => x.value);
        const cleanDownloads = (draft.downloads || []).filter((d) => d && (d.href || d.file));
        const titleVal = getVal('title');
        const enVal = getVal('en');
        payload = Object.assign({}, draft, {
          id: getVal('id'),
          title: titleVal,
          en: enVal,
          displayTitle: enVal ? `${titleVal} · ${enVal}` : titleVal,
          year: getVal('year'),
          genre: getVal('genre'),
          listMeta: getVal('listMeta') || getVal('genre'),
          meta: getVal('meta'),
          tagline: getVal('tagline'),
          themes: getChecks('themes'),
          formats: getChecks('formats'),
          featuredInHero: $('[name="featuredInHero"]', form).checked,
          heroTag: getVal('heroTag'),
          heroCtaText: getVal('heroCtaText'),
          heroGhostText: getVal('heroGhostText'),
          heroGhostHref: getVal('heroGhostHref'),
          heroDesc: getVal('heroDesc'),
          featuredOnHome: $('[name="featuredOnHome"]', form).checked,
          homeNote: getVal('homeNote'),
          homeSubtitle: getVal('homeSubtitle'),
          homeStills: (draft.homeStills || []).filter((st) => st.src),
          heroImg: getVal('heroImg'),
          wordmarkImg: getVal('wordmarkImg'),
          video: getVal('video'),
          poster: getVal('poster'),
          mediaBg: getVal('mediaBg') || getVal('heroImg'),
          coverImg: draft.coverImg || getVal('heroImg'),
          packageDesc: getVal('packageDesc'),
          download: cleanDownloads[0] ? Object.assign({}, cleanDownloads[0]) : null,
          downloads: cleanDownloads,
          webPlay: (() => {
            const entryUrl = getVal('wp_entryUrl');
            const mobileEntryUrl = getVal('wp_mobileEntryUrl');
            const prevWp = (draft.webPlay && typeof draft.webPlay === 'object') ? draft.webPlay : {};
            const history = Array.isArray(prevWp.history) ? prevWp.history : [];
            const enabled = Boolean($('[name="wp_enabled"]', form)?.checked) && Boolean(entryUrl || mobileEntryUrl);
            if (!enabled && !entryUrl && !mobileEntryUrl && !history.length) return null;
            return {
              enabled,
              version: getVal('wp_version') || prevWp.version || '1.0.0',
              entryUrl,
              mobileEntryUrl,
              orientation: getVal('wp_orientation') || 'auto',
              engine: getVal('wp_engine') || 'html5',
              controlsDesktop: getVal('wp_controlsDesktop'),
              controlsMobile: getVal('wp_controlsMobile'),
              changelog: getVal('wp_changelog'),
              updatedAt: prevWp.updatedAt || new Date().toISOString(),
              history
            };
          })(),
          features: draft.features.filter((f) => f.heading || f.body),
          screenshots: draft.screenshots.filter((s) => s.src)
        });
      } else if (type === 'film') {
        const getVal = (n) => ($('[name="' + n + '"]', form)?.value || '').trim();
        const getChecks = (n) => $$(`input[name="${n}"]:checked`, form).map((x) => x.value);
        payload = {
          id: getVal('id'),
          title: getVal('title'),
          en: getVal('en'),
          desc: getVal('desc'),
          video: getVal('video'),
          poster: getVal('poster'),
          span: getVal('span'),
          tags: getVal('tags').split(/[,，]/).map((s) => s.trim()).filter(Boolean),
          themes: getChecks('themes'),
          formats: getChecks('formats'),
          featuredInHero: $('[name="featuredInHero"]', form).checked,
          heroTag: getVal('heroTag'),
          heroDesc: getVal('heroDesc'),
          heroCtaText: getVal('heroCtaText'),
          heroGhostText: getVal('heroGhostText'),
          heroGhostHref: getVal('heroGhostHref')
        };
      } else if (type === 'news') {
        const getVal = (n) => ($('[name="' + n + '"]', form)?.value || '').trim();
        payload = {
          id: getVal('id'),
          title: getVal('title'),
          category: getVal('category'),
          categoryLabel: getVal('categoryLabel'),
          date: getVal('date'),
          location: getVal('location'),
          featured: $('[name="featured"]', form).checked,
          summary: getVal('summary'),
          image: getVal('image'),
          video: getVal('video'),
          body: getVal('body').split(/\r?\n+/).map((s) => s.trim()).filter(Boolean),
          linkText: getVal('linkText'),
          linkHref: getVal('linkHref')
        };
      } else {
        const getVal = (n) => ($('[name="' + n + '"]', form)?.value || '').trim();
        const getChecks = (n) => $$(`input[name="${n}"]:checked`, form).map((x) => x.value);
        payload = {
          id: getVal('id'),
          name: getVal('name'),
          role: getVal('role'),
          city: '',
          avatar: getVal('avatar'),
          bio: getVal('bio').split(/\r?\n+/).map((s) => s.trim()).filter(Boolean),
          projects: getChecks('projects')
        };
      }

      const list = state.data[col] || [];
      const fallbackPrefix = type === 'game' ? 'game' : type === 'film' ? 'film' : type === 'news' ? 'news' : 'member';
      const nextId = payload.id
        ? slugifyClientId(payload.id, fallbackPrefix)
        : (isNew ? slugifyClientId(payload.en || payload.title || payload.name, fallbackPrefix) : originalId);
      payload.id = nextId;

      if (isNew) {
        if (list.some((x) => x.id === nextId)) {
          throw new Error(`标识 ID "${nextId}" 已存在，请换一个 ID`);
        }
        if (col === 'games' && payload.featuredOnHome) list.forEach((g) => { g.featuredOnHome = false; });
        if (col === 'news' && payload.featured) list.forEach((n) => { n.featured = false; });
        list.unshift(payload);
      } else {
        const idx = list.findIndex((x) => x.id === originalId);
        if (idx === -1) throw new Error(`未找到记录 "${originalId}"`);
        if (nextId !== originalId && list.some((x) => x.id === nextId)) {
          throw new Error(`新 ID "${nextId}" 已被占用`);
        }
        if (col === 'games' && payload.featuredOnHome) list.forEach((g) => { g.featuredOnHome = false; });
        if (col === 'news' && payload.featured) list.forEach((n) => { n.featured = false; });
        list[idx] = payload;
      }
      state.data[col] = list;
      syncSidebarCounts();
      markSectionDirty(col);
      closeDrawer();
      renderCurrentTab();
      toast(isNew ? '已写入列表，请点击底部「保存」→「上传」发布到官网！' : '修改已暂存到列表，请点击底部「保存」→「上传」发布到官网！');
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      btn.disabled = false;
      btn.textContent = '确认写入列表';
    }
  }

  /* ---------------- 全局事件绑定 ---------------- */
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = $('#login-error');
    errEl.hidden = true;
    try {
      await api('/api/auth/login', { method: 'POST', body: { password: $('#login-password').value } });
      $('#login-password').value = '';
      showApp();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    }
  });

  const themeToggleBtn = $('#btn-theme-toggle');
  function syncThemeButton() {
    if (!themeToggleBtn) return;
    const isDark = document.documentElement.dataset.theme === 'dark';
    themeToggleBtn.textContent = isDark ? '切换浅色外观' : '切换深色外观';
  }
  if (themeToggleBtn) {
    syncThemeButton();
    themeToggleBtn.addEventListener('click', () => {
      const nextDark = document.documentElement.dataset.theme !== 'dark';
      if (nextDark) document.documentElement.dataset.theme = 'dark';
      else delete document.documentElement.dataset.theme;
      try { localStorage.setItem('playtafa_admin_theme', nextDark ? 'dark' : 'light'); } catch (_) {}
      syncThemeButton();
    });
  }

  $('#btn-logout').addEventListener('click', async () => {
    stopAnalyticsTimer();
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    $('#app-view').hidden = true;
    $('#login-view').hidden = false;
  });

  $$('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  $('#btn-primary-add').addEventListener('click', () => {
    if (state.tab === 'home') saveHomeContent();
    if (state.tab === 'profile') saveProfileContent();
    if (state.tab === 'global') saveGlobalContent();
    if (state.tab === 'analytics') { window.location.href = '/api/analytics/export.csv?range=' + encodeURIComponent(state.analyticsRange || '7d'); }
    if (state.tab === 'subscribers') { window.location.href = '/api/subscribers/export.csv'; }
    if (state.tab === 'games') openDrawer('game', null);
    if (state.tab === 'films') openDrawer('film', null);
    if (state.tab === 'news') openDrawer('news', null);
    if (state.tab === 'people') openDrawer('person', null);
  });

  $('#drawer-save-btn').addEventListener('click', saveDrawer);
  $$('[data-close-drawer]').forEach((el) => el.addEventListener('click', closeDrawer));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('#editor-drawer').classList.contains('is-open')) closeDrawer();
  });

  ['btn-export-json', 'btn-export-json-2'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', () => { window.location.href = '/api/export'; });
  });

  $('#upload-filter-bar').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-cat]');
    if (!btn) return;
    state.uploadFilter = btn.dataset.cat;
    $$('button', $('#upload-filter-bar')).forEach((b) => b.classList.toggle('is-active', b === btn));
    renderUploadsList();
  });

  $('#quick-upload-input').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const prog = $('#quick-upload-progress');
    try {
      const saved = await uploadFileStream(file, '', (info) => renderProgress(prog, info, file.name));
      toast(`已上传到资源库：${saved.url}`);
      await refreshAllData();
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      prog.hidden = true;
      e.target.value = '';
    }
  });

  $('#password-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const currentPassword = form.currentPassword.value;
    const newPassword = form.newPassword.value;
    const confirmPassword = form.confirmPassword.value;
    if (newPassword !== confirmPassword) {
      return toast('两次输入的新密码不一致', 'err');
    }
    try {
      await api('/api/auth/password', { method: 'POST', body: { currentPassword, newPassword } });
      form.reset();
      toast('后台登录密码已更新');
    } catch (err) {
      toast(err.message, 'err');
    }
  });

  document.addEventListener('click', async (e) => {
    const savePanelBtn = e.target.closest('[data-panel-save]');
    if (savePanelBtn) {
      handlePanelSave(savePanelBtn.dataset.panelSave);
      return;
    }

    const uploadPanelBtn = e.target.closest('[data-panel-upload]');
    if (uploadPanelBtn) {
      handlePanelUpload(uploadPanelBtn.dataset.panelUpload);
      return;
    }

    const jumpBtn = e.target.closest('[data-jump-tab]');
    if (jumpBtn) {
      switchTab(jumpBtn.dataset.jumpTab);
      return;
    }

    const editBtn = e.target.closest('[data-edit]');
    if (editBtn) {
      const type = editBtn.dataset.edit;
      const id = editBtn.dataset.id;
      const col = type === 'game' ? 'games' : type === 'film' ? 'films' : type === 'news' ? 'news' : 'people';
      const item = (state.data[col] || []).find((x) => x.id === id);
      if (item) openDrawer(type, item);
      return;
    }

    const delBtn = e.target.closest('[data-delete]');
    if (delBtn) {
      deleteItem(delBtn.dataset.delete, delBtn.dataset.id, delBtn.dataset.name).catch((err) => toast(err.message, 'err'));
      return;
    }

    const moveBtn = e.target.closest('[data-move]');
    if (moveBtn) {
      moveItem(moveBtn.dataset.move, Number(moveBtn.dataset.idx), Number(moveBtn.dataset.dir)).catch((err) => toast(err.message, 'err'));
      return;
    }

    const copyBtn = e.target.closest('[data-copy-url]');
    if (copyBtn) {
      const url = copyBtn.dataset.copyUrl;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(() => toast('已复制路径：' + url)).catch(() => toast(url));
      } else {
        toast(url);
      }
      return;
    }

    const delUpBtn = e.target.closest('[data-del-upload]');
    if (delUpBtn) {
      const url = delUpBtn.dataset.delUpload;
      if (!window.confirm(`确定永久删除文件 ${url} 吗？删除前请确认没有游戏或影片正在引用它。`)) return;
      try {
        await api('/api/uploads/delete', { method: 'POST', body: { url } });
        toast('文件已删除');
        await refreshAllData();
      } catch (err) {
        toast(err.message, 'err');
      }
    }
  });

  boot();
})();
