/* =========================================================
   PlayTAFA 动态详情页（article.html · 参考 Riot Games 文章页三栏架构）
   包含：左侧斜角填充圆形社媒栏（小红书/抖音/视频号/展开胶囊）
         中间主阅读列（角标、主标题、日期、16:9 视听主图、正文）
         右侧「最新动态」侧边栏（手绘笔刷下划线 + 纵向卡片流）
   ========================================================= */
(function () {
  'use strict';

  var FALLBACK_NEWS = [
    {
      id: 'tianmei-duel-launch',
      title: '自研像素格斗新作《天美对决》实机演示公开，开放 Windows 测试版下载',
      category: 'release',
      categoryLabel: '新作发布',
      date: '2026.12',
      location: '天津 · PlayTAFA 实验室',
      featured: true,
      summary: '以天纬路 A 楼夜景与东方墨韵为舞台，融合精准格挡、替身反打与满屏粒子剑气，完整实机对战录屏与试玩安装包现已同步上线官网。',
      video: 'resources/videos/games/tianmei-duel.mp4',
      image: 'resources/images/games/tianmei-duel/tianmei-duel-combat.jpg',
      body: [
        '历经数月原型打磨与帧级打击感调校，PlayTAFA 首款原创 2D 像素校园格斗游戏《天美对决 · Tianmei Duel》正式释出完整实机对战影像。',
        '作品将学院地标夜景重构为高对比度像素光影舞台，并围绕「瞬步招架」「替身破招」「蓄力剑气」设计出节奏明快的攻防博弈系统，兼顾入门爽感与深度连段研究空间。',
        '目前测试版安装包已通过官网游戏详情页开放获取，欢迎体验并向工作室反馈手感与角色平衡性建议。'
      ],
      linkText: '进入《天美对决》专题页',
      linkHref: 'game.html?id=tianmei-duel'
    },
    {
      id: 'living-motion-biennale',
      title: '《活态动态系统》大型沉浸式群展登陆西岸，五组实时模拟装置同场首演',
      category: 'exhibition',
      categoryLabel: '展览现场',
      date: '2026.10',
      location: '上海 · 西岸艺术中心',
      featured: false,
      summary: '展览集结「数字生命体」「沉浸式生态」与「响应式声音」系列，观众的每一次移动都将实时改写 18 米建筑巨幕上的光影形态。',
      video: 'resources/videos/demos/1196388988.mp4',
      image: 'resources/images/games/showcase/banner-living-arch.jpg',
      body: [
        '本次群展以「当数字形态获得生命律动」为策展线索，完整呈现工作室近两年围绕实时物理模拟与建筑尺度视觉语言展开的阶段性成果。',
        '现场部署的多路空间深度传感器将观众的步伐速度、停驻位置与群体聚集密度转化为连续能量场，让整面 18 米宽屏幕成为会呼吸的数字生态。'
      ],
      linkText: '观看展览动态影像',
      linkHref: 'films.html'
    },
    {
      id: 'forma-fluida-talk',
      title: '技术开放日：从 GPU 粒子流到空间音频，如何让数字画面拥有「呼吸感」',
      category: 'talk',
      categoryLabel: '对谈研究',
      date: '2026.08',
      location: '天津美术学院 · 公共论坛',
      featured: false,
      summary: 'PlayTAFA 核心主创分享《流形演化》与《声景共生》的实时着色器管线与物理模拟实验，并现场开放原型机交互体验。',
      video: 'resources/videos/demos/1196388970.mp4',
      image: 'resources/images/games/showcase/banner-forma-fluida.jpg',
      body: [
        '在面向青年设计师与开发者的开放日对谈中，团队拆解了工作室从概念草图、实时着色器原型到大型展陈落地的完整工作流。',
        '我们始终相信，技术本身并不是作品的终点——唯有当算法产生出接近自然生物的微妙犹豫、张力与温度时，观众才会真正与之产生情感共振。'
      ],
      linkText: '了解《流形演化》',
      linkHref: 'game.html?id=forma-fluida'
    },
    {
      id: 'unicom-daming-collab',
      title: '携手中国联通与大明眼镜启动「未来感知空间」联合实验计划',
      category: 'award',
      categoryLabel: '合作与荣誉',
      date: '2026.05',
      location: '北京 · 跨界共创实验室',
      featured: false,
      summary: '围绕低时延云端渲染、光学视觉交互与品牌动态识别系统展开深度共创，探索下一代线下零售与公共空间媒介语言。',
      video: 'resources/videos/demos/1196388987.mp4',
      image: 'resources/images/games/showcase/banner-future-you.jpg',
      body: [
        'PlayTAFA 联合中国联通与大明眼镜，围绕「鲜活品牌」与云端实时交互技术开展跨领域研究合作。',
        '项目将动态视觉识别、轻量化端侧交互与高带宽云渲染结合，为未来实体商业空间提供更具生命力的视觉与声音体验样本。'
      ],
      linkText: '了解工作室实践',
      linkHref: 'profile.html'
    },
    {
      id: 'playground-ar-tour',
      title: '《超自然游乐场》AR 弹性生物交互体验开启春季巡展',
      category: 'exhibition',
      categoryLabel: '展览现场',
      date: '2026.02',
      location: '深圳 · 海上世界文化艺术中心',
      featured: false,
      summary: '把真实美术馆中庭转化为可触碰、可追逐的软体生物游乐场，观众在行走间即可触发数百种随机群集行为。',
      video: 'resources/videos/demos/1196388870.mp4',
      image: 'resources/images/games/showcase/banner-playground.jpg',
      body: [
        '《超自然游乐场》以轻盈幽默的方式消解数字屏幕与现实空间之间的边界。观众举起终端或步入互动光区，即可与色彩鲜明的弹性数字生物并肩奔跑、碰撞、重组。'
      ],
      linkText: '探索《超自然游乐场》',
      linkHref: 'game.html?id=playground'
    },
    {
      id: 'polyfauna-sound-award',
      title: '《声景共生 · PolyFauna》入选年度新媒体交互设计精选单元',
      category: 'award',
      categoryLabel: '合作与荣誉',
      date: '2025.11',
      location: '首尔 · 亚洲新媒体艺术节',
      featured: false,
      summary: '凭借将空间方位音频与生成式生态系统无缝耦合的探索，作品获评委会「最具感官沉浸力数字作品」提名。',
      video: 'resources/videos/demos/1196389088.mp4',
      image: 'resources/images/games/showcase/banner-polyfauna.jpg',
      body: [
        '《声景共生》拒绝传统的线性通关逻辑，而是让玩家的每一次视线转动与停顿都成为谱写环境音景的乐器，在无边界的生成世界里漫游。'
      ],
      linkText: '进入《声景共生》',
      linkHref: 'game.html?id=polyfauna'
    }
  ];

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function categoryBadgeSvg(cat) {
    if (cat === 'release') {
      return '<span class="logo-mark" style="width:16px;height:16px;transform:none;" aria-hidden="true"></span>';
    }
    if (cat === 'exhibition') {
      return '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="3.5" y="4.5" width="13" height="11" rx="2" stroke="currentColor" stroke-width="1.8"/><circle cx="8" cy="9" r="1.4" fill="currentColor"/><path d="M5 14l3.5-3.2 2.4 2.2 2.2-2 2.4 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    }
    if (cat === 'talk') {
      return '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h7A2.5 2.5 0 0 1 16 5.5v5A2.5 2.5 0 0 1 13.5 13H9l-3.5 3v-3A2.5 2.5 0 0 1 4 10.5v-5z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
    }
    return '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 3l2.1 4.3 4.7.7-3.4 3.3.8 4.7L10 13.8 5.8 16l.8-4.7L3.2 8l4.7-.7L10 3z" fill="currentColor"/></svg>';
  }

  function syncSocialUrls(data) {
    var ft = data && data.siteContent && data.siteContent.global && data.siteContent.global.footer;
    if (!ft) return;
    var xhs = document.getElementById('art-social-xhs');
    var dy = document.getElementById('art-social-dy');
    var wx = document.getElementById('art-social-wx');
    if (xhs && ft.xiaohongshuUrl) xhs.setAttribute('href', ft.xiaohongshuUrl);
    if (dy && ft.douyinUrl) dy.setAttribute('href', ft.douyinUrl);
    if (wx && ft.weixinUrl) wx.setAttribute('href', ft.weixinUrl);
  }

  function renderArticle(list) {
    var mainEl = document.getElementById('art-main');
    var sideEl = document.getElementById('art-sidebar-list');
    if (!mainEl || !sideEl) return;

    var params = new URLSearchParams(window.location.search);
    var reqId = params.get('id');
    var current = (reqId && list.find(function (x) { return x.id === reqId; })) || list.find(function (x) { return x.featured; }) || list[0];
    if (!current) return;

    var artPageTitle = current.title + ' · 动态 · PlayTAFA';
    document.title = artPageTitle;
    var toAbsUrl = function (u) {
      if (!u) return '';
      if (/^https?:\/\//i.test(u)) return u;
      var base = /^https?:\/\/(127\.0\.0\.1|localhost)/i.test(window.location.origin)
        ? 'https://www.playtafa.com/'
        : (window.location.origin + '/');
      return base + String(u).replace(/^\/+/, '');
    };
    var canonicalUrl = 'https://www.playtafa.com/article.html?id=' + encodeURIComponent(current.id || id);
    var canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) canonicalEl.setAttribute('href', canonicalUrl);
    var setMeta = function (sel, val) {
      if (!val) return;
      var m = document.querySelector(sel);
      if (m) m.setAttribute('content', val);
    };
    setMeta('meta[name="description"]', current.summary || '');
    setMeta('meta[property="og:url"]', canonicalUrl);
    setMeta('meta[property="og:title"]', artPageTitle);
    setMeta('meta[property="og:description"]', current.summary || '');
    setMeta('meta[property="og:image"]', toAbsUrl(current.image || ''));

    // 更新邮件分享链接
    var mailShare = document.getElementById('art-share-mail');
    if (mailShare) {
      mailShare.href = 'mailto:?subject=' + encodeURIComponent(current.title + ' · PlayTAFA') + '&body=' + encodeURIComponent(current.title + '\n' + window.location.href);
    }

    // 主媒体（视频优先，带控制栏与封面图；否则展示高清图片）
    var mediaHtml = '';
    if (current.video) {
      var posterAttr = current.image ? ' poster="' + esc(current.image) + '"' : '';
      mediaHtml =
        '<div class="art-media">' +
          '<video src="' + esc(current.video) + '"' + posterAttr + ' autoplay muted loop playsinline controls></video>' +
        '</div>';
    } else if (current.image) {
      mediaHtml =
        '<div class="art-media">' +
          '<img class="fade-img" src="' + esc(current.image) + '" alt="' + esc(current.title) + '" />' +
        '</div>';
    }

    // 正文（支持以 ## 开头的段落渲染为小标题，其余渲染为段落）
    var bodyParas = Array.isArray(current.body) && current.body.length
      ? current.body
      : (current.summary ? [current.summary] : []);
    var bodyHtml = bodyParas.map(function (p) {
      var trimmed = String(p || '').trim();
      if (!trimmed) return '';
      if (trimmed.indexOf('## ') === 0) {
        return '<h2>' + esc(trimmed.slice(3).trim()) + '</h2>';
      }
      return '<p>' + esc(trimmed) + '</p>';
    }).join('');

    var ctaHtml = '';
    if (current.linkHref) {
      var extAttr = /^https?:\/\//i.test(current.linkHref) ? ' target="_blank" rel="noopener noreferrer"' : '';
      ctaHtml =
        '<div class="art-cta-wrap">' +
          '<a class="news-read-btn" href="' + esc(current.linkHref) + '"' + extAttr + '>' +
            '<span>' + esc(current.linkText || '查看相关作品') + '</span>' +
            '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '</a>' +
        '</div>';
    }

    mainEl.innerHTML =
      '<header class="art-header">' +
        '<a class="art-back" href="news.html"><span aria-hidden="true">◂</span><span>返回全部动态</span></a>' +
        '<span class="art-eyebrow">' + esc(current.categoryLabel || current.category || '动态') + '</span>' +
        '<h1 class="art-title">' + esc(current.title) + '</h1>' +
        '<div class="art-meta">' +
          '<svg class="art-meta__icon" width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">' +
            '<path d="M4.5 3.5h8.2L16 6.8v9.7a1 1 0 0 1-1 1H4.5a1 1 0 0 1-1-1v-12a1 1 0 0 1 1-1z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' +
            '<path d="M7 9.5h6M7 12.8h4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' +
          '</svg>' +
          '<time class="art-meta__date">' + esc(current.date || '') + '</time>' +
          (current.location ? '<span class="art-meta__sep" aria-hidden="true">·</span><span class="art-meta__loc">' + esc(current.location) + '</span>' : '') +
        '</div>' +
      '</header>' +
      mediaHtml +
      '<div class="art-prose">' +
        (current.summary ? '<p class="art-lead"><strong>导读：</strong>' + esc(current.summary) + '</p>' : '') +
        bodyHtml +
        ctaHtml +
      '</div>';

    // 右侧「最新动态」侧边推荐栏（最多 5 条其他动态）
    var related = list.filter(function (x) { return x.id !== current.id; }).slice(0, 5);
    sideEl.innerHTML = related.map(function (it) {
      var loc = it.location ? it.location.split('·')[0].trim() : 'PlayTAFA';
      var catLabel = it.categoryLabel || it.category || '动态';
      var thumbHtml = it.image
        ? '<img class="fade-img" src="' + esc(it.image) + '" alt="' + esc(it.title) + '" loading="lazy" />'
        : (it.video ? '<video data-src="' + esc(it.video) + '" playsinline muted loop preload="none"></video>' : '');
      return (
        '<a class="art-side-card" href="article.html?id=' + encodeURIComponent(it.id) + '">' +
          '<div class="art-side-card__media">' + thumbHtml + '</div>' +
          '<div class="art-side-card__body">' +
            '<div class="nf-meta">' +
              '<span class="nf-badge nf-badge--sm">' + categoryBadgeSvg(it.category) + '</span>' +
              '<span class="nf-meta__text"><span>' + esc(loc) + '</span><span aria-hidden="true">•</span><span class="nf-meta__cat">' + esc(catLabel) + '</span></span>' +
            '</div>' +
            '<h3 class="art-side-card__title"><span class="nf-card__title-text">' + esc(it.title) + '</span></h3>' +
            (it.summary ? '<p class="art-side-card__excerpt">' + esc(it.summary) + '</p>' : '') +
            '<time class="nf-date">' + esc(it.date || '') + '</time>' +
          '</div>' +
        '</a>'
      );
    }).join('');

    if (window.PlayTAFA && typeof window.PlayTAFA.refreshDynamic === 'function') {
      window.PlayTAFA.refreshDynamic();
    }
  }

  function bindSocialRail() {
    var toggleBtn = document.getElementById('art-social-toggle');
    var capsule = document.getElementById('art-social-drawer');
    var copyBtn = document.getElementById('art-copy-link');
    var toastEl = document.getElementById('art-copy-toast');
    var toastTimer = null;

    if (toggleBtn && capsule) {
      toggleBtn.addEventListener('click', function () {
        var open = !toggleBtn.classList.contains('is-active');
        toggleBtn.classList.toggle('is-active', open);
        toggleBtn.setAttribute('aria-expanded', String(open));
        capsule.classList.toggle('is-open', open);
        capsule.setAttribute('aria-hidden', String(!open));
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var url = window.location.href;
        var done = function () {
          if (!toastEl) return;
          toastEl.classList.add('is-show');
          clearTimeout(toastTimer);
          toastTimer = setTimeout(function () {
            toastEl.classList.remove('is-show');
          }, 2200);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(done).catch(done);
        } else {
          done();
        }
      });
    }
  }

  function init() {
    bindSocialRail();
    var syncData = window.PlayTAFAStore && typeof window.PlayTAFAStore.getSync === 'function'
      ? window.PlayTAFAStore.getSync()
      : null;
    if (syncData) {
      syncSocialUrls(syncData);
      renderArticle(Array.isArray(syncData.news) && syncData.news.length ? syncData.news : FALLBACK_NEWS);
      return;
    }
    if (window.PlayTAFAStore && typeof window.PlayTAFAStore.load === 'function') {
      window.PlayTAFAStore.load().then(function (data) {
        if (data) {
          syncSocialUrls(data);
          renderArticle(Array.isArray(data.news) && data.news.length ? data.news : FALLBACK_NEWS);
        } else {
          renderArticle(FALLBACK_NEWS);
        }
      });
    } else {
      renderArticle(FALLBACK_NEWS);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
