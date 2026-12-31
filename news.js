/* =========================================================
   PlayTAFA 动态页（news.html · 统一抬头 + 6 列对齐头条与 3 列无框卡片）
   支持：后台实时数据 + 离线兜底 + 统一胶囊筛选（分类/年份）+ 跳转独立详情页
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

  var items = FALLBACK_NEWS.slice();
  var activeCategory = '';
  var activeYear = '';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function extractYear(dateStr) {
    var m = /\d{4}/.exec(String(dateStr || ''));
    return m ? m[0] : '';
  }

  function categoryBadgeSvg(cat) {
    if (cat === 'release') {
      return '<span class="logo-mark" style="width:17px;height:17px;transform:none;" aria-hidden="true"></span>';
    }
    if (cat === 'exhibition') {
      return '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="3.5" y="4.5" width="13" height="11" rx="2" stroke="currentColor" stroke-width="1.8"/><circle cx="8" cy="9" r="1.4" fill="currentColor"/><path d="M5 14l3.5-3.2 2.4 2.2 2.2-2 2.4 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    }
    if (cat === 'talk') {
      return '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h7A2.5 2.5 0 0 1 16 5.5v5A2.5 2.5 0 0 1 13.5 13H9l-3.5 3v-3A2.5 2.5 0 0 1 4 10.5v-5z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
    }
    return '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 3l2.1 4.3 4.7.7-3.4 3.3.8 4.7L10 13.8 5.8 16l.8-4.7L3.2 8l4.7-.7L10 3z" fill="currentColor"/></svg>';
  }

  function mediaMarkup(item, preferVideo) {
    if (preferVideo && item.video) {
      var posterAttr = item.image ? ' poster="' + esc(item.image) + '"' : '';
      return '<video data-src="' + esc(item.video) + '"' + posterAttr + ' playsinline muted loop preload="none"></video>';
    }
    if (item.image) {
      return '<img class="fade-img" src="' + esc(item.image) + '" alt="' + esc(item.title) + '" loading="lazy" />';
    }
    if (item.video) {
      return '<video data-src="' + esc(item.video) + '" playsinline muted loop preload="none"></video>';
    }
    return '';
  }

  function renderMetaMarkup(it) {
    var catLabel = it.categoryLabel || it.category || '动态';
    var loc = it.location ? it.location.split('·')[0].trim() : 'PlayTAFA';
    return (
      '<div class="nf-meta">' +
        '<span class="nf-badge">' + categoryBadgeSvg(it.category) + '</span>' +
        '<span class="nf-meta__text">' +
          '<span>' + esc(loc) + '</span>' +
          '<span aria-hidden="true">•</span>' +
          '<span class="nf-meta__cat">' + esc(catLabel) + '</span>' +
        '</span>' +
      '</div>'
    );
  }

  function syncFilterOptions() {
    var catList = document.getElementById('news-filter-cat');
    if (catList) {
      var seenCat = {};
      var cats = [];
      items.forEach(function (it) {
        if (it.category && !seenCat[it.category]) {
          seenCat[it.category] = true;
          cats.push({ value: it.category, label: it.categoryLabel || it.category });
        }
      });
      if (cats.length) {
        catList.innerHTML = cats.map(function (c) {
          var cls = activeCategory === c.value ? ' class="is-active"' : '';
          return '<li><button type="button"' + cls + ' data-value="' + esc(c.value) + '">' + esc(c.label) + '</button></li>';
        }).join('');
      }
    }

    var yearList = document.getElementById('news-filter-year');
    if (yearList) {
      var seenYr = {};
      var years = [];
      items.forEach(function (it) {
        var yr = extractYear(it.date);
        if (yr && !seenYr[yr]) {
          seenYr[yr] = true;
          years.push(yr);
        }
      });
      years.sort(function (a, b) { return b.localeCompare(a); });
      if (years.length) {
        yearList.innerHTML = years.map(function (y) {
          var cls = activeYear === y ? ' class="is-active"' : '';
          return '<li><button type="button"' + cls + ' data-value="' + esc(y) + '">' + esc(y) + '</button></li>';
        }).join('');
      }
    }
  }

  function getFilteredItems() {
    return items.filter(function (it) {
      if (activeCategory && it.category !== activeCategory) return false;
      if (activeYear && extractYear(it.date) !== activeYear) return false;
      return true;
    });
  }

  function renderFeed() {
    var heroWrap = document.getElementById('nf-hero-wrap');
    var gridWrap = document.getElementById('nf-grid-wrap');
    if (!heroWrap || !gridWrap) return;

    var filtered = getFilteredItems();

    if (!filtered.length) {
      heroWrap.innerHTML = '';
      gridWrap.innerHTML = '<div class="nf-empty">当前筛选条件下暂无动态，请切换其他分类或年份。</div>';
      return;
    }

    var leadItem = filtered.find(function (it) { return it.featured; }) || filtered[0];
    var gridItems = filtered.filter(function (it) { return it.id !== leadItem.id; });

    heroWrap.innerHTML =
      '<a class="nf-hero" href="article.html?id=' + encodeURIComponent(leadItem.id) + '">' +
        '<div class="nf-hero__media">' +
          mediaMarkup(leadItem, true) +
        '</div>' +
        '<div class="nf-hero__copy">' +
          renderMetaMarkup(leadItem) +
          '<h2 class="nf-hero__title"><span class="nf-hero__title-text">' + esc(leadItem.title) + '</span></h2>' +
          (leadItem.summary ? '<p class="nf-hero__excerpt">' + esc(leadItem.summary) + '</p>' : '') +
          '<time class="nf-date">' + esc(leadItem.date || '') + (leadItem.location ? ' · ' + esc(leadItem.location) : '') + '</time>' +
        '</div>' +
      '</a>';

    if (gridItems.length) {
      gridWrap.innerHTML =
        '<div class="nf-grid">' +
          gridItems.map(function (it, idx) {
            var delay = Math.min(idx, 8) * 55;
            return (
              '<a class="nf-card" style="--card-delay:' + delay + 'ms" href="article.html?id=' + encodeURIComponent(it.id) + '">' +
                '<div class="nf-card__media">' +
                  mediaMarkup(it, false) +
                '</div>' +
                '<div class="nf-card__content">' +
                  renderMetaMarkup(it) +
                  '<h3 class="nf-card__title"><span class="nf-card__title-text">' + esc(it.title) + '</span></h3>' +
                  (it.summary ? '<p class="nf-card__excerpt">' + esc(it.summary) + '</p>' : '') +
                  '<time class="nf-date">' + esc(it.date || '') + '</time>' +
                '</div>' +
              '</a>'
            );
          }).join('') +
        '</div>';
    } else {
      gridWrap.innerHTML = '';
    }

    if (window.PlayTAFA && typeof window.PlayTAFA.refreshDynamic === 'function') {
      window.PlayTAFA.refreshDynamic();
    }
  }

  function hydrate(nextItems) {
    if (Array.isArray(nextItems) && nextItems.length) {
      items = nextItems.slice();
    }
    syncFilterOptions();
    renderFeed();

    var params = new URLSearchParams(window.location.search);
    var openId = params.get('id');
    if (openId) {
      window.location.href = 'article.html?id=' + encodeURIComponent(openId);
    }
  }

  window.PlayTAFANews = { hydrate: hydrate };

  function init() {
    window.addEventListener('playtafa:filter-change', function (e) {
      var detail = (e && e.detail) || {};
      var nextCat = detail.category || '';
      var nextYr = detail.year || '';
      if (nextCat !== activeCategory || nextYr !== activeYear) {
        activeCategory = nextCat;
        activeYear = nextYr;
        renderFeed();
      }
    });

    var syncData = window.PlayTAFAStore && typeof window.PlayTAFAStore.getSync === 'function'
      ? window.PlayTAFAStore.getSync()
      : null;
    if (syncData && Array.isArray(syncData.news)) {
      hydrate(syncData.news);
      return;
    }
    if (window.PlayTAFAStore && typeof window.PlayTAFAStore.load === 'function') {
      window.PlayTAFAStore.load().then(function (data) {
        if (data && Array.isArray(data.news)) {
          hydrate(data.news);
        } else {
          syncFilterOptions();
          renderFeed();
        }
      });
    } else {
      syncFilterOptions();
      renderFeed();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
