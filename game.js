/* =========================================================
   PlayTAFA 游戏详情页数据与交互（参考 housemarque.com/games/matterfall）
   ========================================================= */
(function () {
  var DEFAULT_GAMES = [
    {
      id: 'tianmei-duel',
      title: '天美对决',
      en: 'TIANMEI DUEL',
      tagline: '以天纬路校园与东方墨韵为舞台的像素风 2D 格斗对决',
      year: '2026',
      platform: 'WINDOWS PC · ANDROID',
      genre: '2D 像素格斗',
      meta: 'PlayTAFA 原创研发 · 单人闯关 / 双人对战 · 2026',
      heroImg: 'resources/images/games/tianmei-duel/pv-cover.jpg',
      wordmarkImg: '',
      download: {
        label: '下载游戏 · Windows',
        file: 'TianmeiDuel-Windows-x64-Setup.exe',
        size: '205.9 MB',
        version: 'v1.0',
        href: 'uploads/packages/TianmeiDuel-Windows-x64-Setup-20261231033051-a93481.exe'
      },
      downloads: [
        {
          label: '下载游戏 · Windows',
          file: 'TianmeiDuel-Windows-x64-Setup.exe',
          size: '205.9 MB',
          version: 'v1.0',
          href: 'uploads/packages/TianmeiDuel-Windows-x64-Setup-20261231033051-a93481.exe'
        },
        {
          label: '下载游戏 · Android (APK)',
          file: 'TianmeiDuel-Android.apk',
          size: '204.6 MB',
          version: 'v1.0',
          href: 'uploads/packages/TianmeiDuel-Android-20261231033038-c0155f.apk'
        }
      ],
      coverImg: 'resources/images/games/tianmei-duel/pv-cover.jpg',
      mediaBg: 'resources/images/games/tianmei-duel/tianmei-duel-arch.jpg',
      video: 'resources/videos/games/tianmei-duel.mp4',
      poster: 'resources/images/games/tianmei-duel/tianmei-duel-poster.jpg',
      packageDesc: '收录《天美对决》实机对战录屏、天纬路 A 楼夜景舞台截图与火焰校门官方主视觉。',
      features: [
        {
          heading: '校园地标与东方墨韵交汇',
          body: '以天津美术学院天纬路 A 楼夜景为标志性对战舞台，将紫花映灯的学院建筑、观战人群与高燃像素格斗美学融为一体。'
        },
        {
          heading: '硬核连段与精准攻防博弈',
          body: '围绕多段派生连击、防御格管理（O 防御）与受击反制（P 替身）构建紧凑节奏，在瞬息之间逆转战局。'
        },
        {
          heading: '个性鲜明的原创斗士阵容',
          body: '手执青锋剑气的青岚、挥舞巨笔山河卷的邱校、疾影凌厉的赤影……每位角色均拥有专属招式模组与全屏像素特效演出。'
        },
        {
          heading: '四重难度固定路线闯关',
          body: '涵盖简单、普通、困难与通关解锁的地狱模式，地狱人机战下防御恢复减半且限次替身，带来极具挑战性的街机通关体验。'
        }
      ],
      screenshots: [
        { src: 'resources/images/games/tianmei-duel/tianmei-duel-poster.jpg', cap: '实机交锋 · 青岚 vs 邱校（天纬路 A 楼夜景）' },
        { src: 'resources/images/games/tianmei-duel/tianmei-duel-combat.jpg', cap: '必杀演出 · 满屏青岚剑气破空' },
        { src: 'resources/images/games/tianmei-duel/tianmei-duel-qinglan.jpg', cap: '角色必杀特写 · 青岚' },
        { src: 'resources/images/games/tianmei-duel/tianmei-duel-chiying.jpg', cap: '角色必杀特写 · 赤影' },
        { src: 'resources/images/games/tianmei-duel/tianmei-duel-logo.jpg', cap: '官方主视觉 · 火焰校门' },
        { src: 'resources/images/games/tianmei-duel/banner-tianmei-duel.jpg?v=2', cap: '官方宣传主视觉 · 双雄对峙' }
      ]
    },
    {
      id: 'forma-fluida',
      title: '流形演化',
      en: 'FORMA FLUIDA',
      tagline: '由实时物理模拟驱动的巨型数字生命游行',
      year: '2026',
      platform: 'PC · 实时交互装置',
      genre: '实时物理模拟',
      meta: 'PlayTAFA 数字生命体系列 · 交互体验 · 2026',
      heroImg: 'resources/images/games/showcase/banner-forma-fluida.jpg',
      coverImg: 'resources/images/games/showcase/banner-forma-fluida.jpg',
      mediaBg: 'resources/images/games/showcase/banner-forma-fluida.jpg',
      video: 'resources/videos/demos/1196388970.mp4',
      poster: 'resources/images/games/showcase/banner-forma-fluida.jpg',
      packageDesc: '包含《流形演化》实时渲染演示影像与高分辨率动态雕塑概念主视觉。',
      features: [
        {
          heading: '实时物理群集演化',
          body: '成百上千个程序化柔性生命体在空间中连续行进，以真实力学算法实时响应玩家的节奏、方向与触控力度。'
        },
        {
          heading: '流动的材质雕塑感',
          body: '融合液态金属、半透明钴蓝玻璃与发光丝带质感，在暗场空间中塑造兼具触觉温度与未来感的动态雕塑。'
        },
        {
          heading: '无脚本的即兴共舞',
          body: '每一次操作都会改变群体的运动轨迹与姿态形态，让同一套系统持续涌现出独一无二的视听编舞。'
        },
        {
          heading: '跨屏幕与展馆级适配',
          body: '既可在个人桌面端沉浸体验，也能无缝扩展至巨幅 LED 墙面，成为多人共同触发的活态媒体艺术现场。'
        }
      ],
      screenshots: []
    },
    {
      id: 'playground',
      title: '超自然游乐场',
      en: 'SUPERNATURAL PLAYGROUND',
      tagline: '用日常空间唤醒会呼吸、可追逐的弹性数字生物',
      year: '2025',
      platform: 'AR · 移动端 / 空间计算',
      genre: '增强现实体验',
      meta: 'PlayTAFA 空间实验原型 · AR 交互 · 2025',
      heroImg: 'resources/images/games/showcase/banner-playground.jpg',
      coverImg: 'resources/images/games/showcase/banner-playground.jpg',
      mediaBg: 'resources/images/games/showcase/banner-playground.jpg',
      video: 'resources/videos/demos/1196388870.mp4',
      poster: 'resources/images/games/showcase/banner-playground.jpg',
      packageDesc: '包含《超自然游乐场》AR 空间测试影像与暮色广场概念宣传主视觉。',
      features: [
        {
          heading: '把真实广场变成游乐场',
          body: '通过实时空间感知将街道、庭院与展厅转化为开放式互动舞台，让数字生物在真实地面与墙面之间自由弹跳。'
        },
        {
          heading: '蓬松柔软的物理反馈',
          body: '充气材质、毛绒质地与弹性形变算法相结合，每一次轻推、追逐与碰撞都呈现出充满生命力的可爱反馈。'
        },
        {
          heading: '光影与环境的自然共生',
          body: '动态估算环境光照并在地面投射柔和彩色反射，使奇异生物仿佛真实存在于眼前的暮色空气之中。'
        },
        {
          heading: '零门槛的开放式探索',
          body: '没有繁复规则束缚，鼓励玩家以好奇心与身体移动去发现隐藏的群体互动与惊喜彩蛋。'
        }
      ],
      screenshots: []
    },
    {
      id: 'polyfauna',
      title: '声景共生',
      en: 'POLYFAUNA',
      tagline: '在由空间音频编织的奇异生态中自由漫游',
      year: '2025',
      platform: 'PC · 空间音频探索',
      genre: '响应式声音冒险',
      meta: 'PlayTAFA 视听生态实验 · 空间音频 · 2025',
      heroImg: 'resources/images/games/showcase/banner-polyfauna.jpg',
      coverImg: 'resources/images/games/showcase/banner-polyfauna.jpg',
      mediaBg: 'resources/images/games/showcase/banner-polyfauna.jpg',
      video: 'resources/videos/demos/1196389088.mp4',
      poster: 'resources/images/games/showcase/banner-polyfauna.jpg',
      packageDesc: '包含《声景共生》实时音画漫游片段与夜幕声波地貌概念主视觉。',
      features: [
        {
          heading: '视线即旋律的交互方式',
          body: '无需传统按键操作，跟随光点移动视线与脚步，每一次驻足都会唤醒全新的和声层与脉冲节拍。'
        },
        {
          heading: '实时生成的异星地貌',
          body: '起伏的声波沙丘、悬浮的几何光环与发光植物随频谱实时呼吸，构成不断重组的梦境世界。'
        },
        {
          heading: '三维空间音频包裹感',
          body: '声音随距离与方位动态漂移，佩戴耳机即可感受来自四面八方的细微共鸣与远方生命呼应。'
        },
        {
          heading: '冥想式的探索节奏',
          body: '摒弃胜负与倒计时压力，在柔和的夜色蓝调与漂浮粒子间沉浸于纯粹的感官漫游。'
        }
      ],
      screenshots: []
    },
    {
      id: 'living-arch',
      title: '活态建筑生态',
      en: 'LIVING ARCHITECTURE',
      tagline: '多人共玩的建筑级传感生态，以步履重塑自然景观',
      year: '2024',
      platform: '大型交互装置 · 建筑空间',
      genre: '沉浸式生态装置',
      meta: 'PlayTAFA 建筑媒体合作 · 空间传感 · 2024',
      heroImg: 'resources/images/games/showcase/banner-living-arch.jpg',
      coverImg: 'resources/images/games/showcase/banner-living-arch.jpg',
      mediaBg: 'resources/images/games/showcase/banner-living-arch.jpg',
      video: 'resources/videos/demos/1196388988.mp4',
      poster: 'resources/images/games/showcase/banner-living-arch.jpg',
      packageDesc: '包含《活态建筑生态》展陈运行实录影像与中庭光粒森林概念宣传图。',
      features: [
        {
          heading: '建筑尺度的生成生态',
          body: '让数字植物、光粒瀑布与发光菌群沿着数十米高的粗犷石质柱廊自由攀援生长，赋予冰冷建筑以有机呼吸。'
        },
        {
          heading: '多人协同的实时传感',
          body: '观众的行走轨迹、聚集密度与手势波动共同驱动生态演化，人群本身即成为景观的一部分。'
        },
        {
          heading: '昼夜循环的生命节律',
          body: '系统内置缓慢演进的时间气候模型，在不同时段呈现萌芽、繁盛、微光沉静等迥异氛围。'
        },
        {
          heading: '公共空间的诗意连接',
          body: '将美术馆中庭与城市公共大厅转化为可停留、可对话的当代数字花园。'
        }
      ],
      screenshots: []
    },
    {
      id: 'future-you',
      title: '未来你我',
      en: 'FUTURE YOU',
      tagline: '动作捕捉驱动的交互镜像体验，与数字化身共舞',
      year: '2024',
      platform: '动作捕捉 · 大型交互装置',
      genre: '数字镜像体验',
      meta: 'PlayTAFA 积极未来系列 · 实时动捕 · 2024',
      heroImg: 'resources/images/games/showcase/banner-future-you.jpg',
      coverImg: 'resources/images/games/showcase/banner-future-you.jpg',
      mediaBg: 'resources/images/games/showcase/banner-future-you.jpg',
      video: 'resources/videos/demos/1196389002.mp4',
      poster: 'resources/images/games/showcase/banner-future-you.jpg',
      packageDesc: '包含《未来你我》动捕镜像演示影片与全息纤维化身宣传主视觉。',
      features: [
        {
          heading: '毫秒级实时动作映射',
          body: '无需穿戴任何传感设备，走近镜面屏幕即可实时唤醒由光纤丝缕与液态花瓣构成的未来数字化身。'
        },
        {
          heading: '千人千面的生成人格',
          body: '每位体验者都会触发独特的材质组合、色彩光晕与运动惯性，让镜中化身既有你的姿态又带有一丝超现实想象。'
        },
        {
          heading: '温暖克制的科技表达',
          body: '用富有节奏与幽默感的动态回应替代冰冷科幻刻板印象，呈现人与技术亲密共生的积极未来图景。'
        },
        {
          heading: '从独舞到双人互动',
          body: '支持多位观众同时入镜，不同化身之间会产生能量牵引与光影交织，激发自然而然的现场欢笑。'
        }
      ],
      screenshots: []
    }
  ];

  var lightbox = document.getElementById('gd-lightbox');
  var lbImg = document.getElementById('gd-lightbox-img');
  var lbCap = document.getElementById('gd-lightbox-cap');

  function openLightbox(src, cap) {
    if (!lightbox || !lbImg) return;
    lbImg.src = src;
    lbImg.alt = cap || '';
    if (lbCap) lbCap.textContent = cap || '';
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeLightbox() {
    if (!lightbox || !lightbox.classList.contains('is-open')) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  if (lightbox) {
    lightbox.addEventListener('click', function (e) {
      if (e.target.closest('[data-lb-close]')) closeLightbox();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeLightbox();
    });
  }

  var videoObserver = null;
  var dlClickHandler = null;
  var playBtnClickHandler = null;
  var playStageBound = false;
  var playStageHistoryPushed = false;
  var suspendedDetailVideoSrc = '';

  function getDocFullscreenEl() {
    return document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement || null;
  }

  function requestElFullscreen(el, preferLandscape) {
    if (!el) return;
    var req = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
    if (req) {
      try {
        var res = req.call(el);
        var onEntered = function () {
          if (preferLandscape && screen.orientation && typeof screen.orientation.lock === 'function') {
            screen.orientation.lock('landscape').catch(function () {});
          }
        };
        if (res && typeof res.then === 'function') {
          res.then(onEntered).catch(function () {});
        } else {
          setTimeout(onEntered, 120);
        }
      } catch (_) {}
    }
  }

  function exitDocFullscreen() {
    if (getDocFullscreenEl()) {
      var exit = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
      if (exit) {
        try { exit.call(document); } catch (_) {}
      }
    }
    try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (_) {}
  }

  function openFullscreenPlayStage(playUrl, preferLandscape) {
    var stage = document.getElementById('gd-play-stage');
    var iframe = document.getElementById('gd-play-iframe');
    if (!stage || !iframe) {
      window.location.href = playUrl;
      return;
    }
    // 暂停并临时释放详情页宣传视频解码器内存，避免安卓/鸿蒙手机运行全屏网页游戏时占用额外显存
    var detailVideo = document.getElementById('gd-video');
    if (detailVideo) {
      try { detailVideo.pause(); } catch (_) {}
      var isMobileAgent = /Android|OpenHarmony|HarmonyOS|ArkWeb|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
      if (isMobileAgent && detailVideo.getAttribute('src')) {
        suspendedDetailVideoSrc = detailVideo.getAttribute('src');
        detailVideo.removeAttribute('src');
        try { detailVideo.load(); } catch (_) {}
      }
    }
    stage.hidden = false;
    document.body.classList.add('is-play-stage-open');
    document.body.style.overflow = 'hidden';

    // 为安卓/鸿蒙系统侧滑返回手势压入历史记录，返回时平滑关闭游戏舞台而不跳出详情页
    if (!playStageHistoryPushed && window.history && typeof window.history.pushState === 'function') {
      try {
        window.history.pushState({ playtafaPlayStage: true }, '', window.location.href);
        playStageHistoryPushed = true;
      } catch (_) {}
    }

    // 必须在当前用户点击事件同步触发 requestFullscreen，浏览器才会立刻弹成真正全屏
    requestElFullscreen(stage, preferLandscape);

    var sep = playUrl.indexOf('?') === -1 ? '?' : '&';
    iframe.src = playUrl + sep + 'embed=1';
    try { iframe.focus(); } catch (_) {}
  }

  function closeFullscreenPlayStage(fromPopstate) {
    var stage = document.getElementById('gd-play-stage');
    var iframe = document.getElementById('gd-play-iframe');
    if (!stage || stage.hidden) return;
    exitDocFullscreen();
    if (iframe) iframe.src = 'about:blank';
    stage.hidden = true;
    document.body.classList.remove('is-play-stage-open');
    document.body.style.overflow = '';
    if (suspendedDetailVideoSrc) {
      var detailVideo = document.getElementById('gd-video');
      if (detailVideo) {
        detailVideo.src = suspendedDetailVideoSrc;
      }
      suspendedDetailVideoSrc = '';
    }
    if (playStageHistoryPushed) {
      playStageHistoryPushed = false;
      if (!fromPopstate && window.history && window.history.state && window.history.state.playtafaPlayStage) {
        try { window.history.back(); } catch (_) {}
      }
    }
  }

  function bindPlayStageMessagesOnce() {
    if (playStageBound) return;
    playStageBound = true;
    window.addEventListener('popstate', function () {
      var stage = document.getElementById('gd-play-stage');
      if (stage && !stage.hidden) {
        closeFullscreenPlayStage(true);
      }
    });
    window.addEventListener('message', function (ev) {
      if (ev.origin !== window.location.origin) return;
      var msg = ev.data || {};
      if (msg.type === 'playtafa:exit-play') {
        closeFullscreenPlayStage(false);
      } else if (msg.type === 'playtafa:toggle-fullscreen') {
        var stage = document.getElementById('gd-play-stage');
        if (getDocFullscreenEl()) exitDocFullscreen();
        else requestElFullscreen(stage, Boolean(msg.preferLandscape));
      } else if (msg.type === 'playtafa:request-landscape') {
        var stageEl = document.getElementById('gd-play-stage');
        if (stageEl && !getDocFullscreenEl()) {
          requestElFullscreen(stageEl, true);
        } else if (screen.orientation && typeof screen.orientation.lock === 'function') {
          screen.orientation.lock('landscape').catch(function () {
            screen.orientation.lock('landscape-primary').catch(function () {});
          });
        }
      } else if (msg.type === 'playtafa:unlock-orientation') {
        try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (_) {}
      }
    });
  }

  function setText(id, val) {
    var el = document.getElementById(id);
    if (el) el.textContent = val || '';
  }

  function renderGameList(GAMES) {
    if (!GAMES || !GAMES.length) GAMES = DEFAULT_GAMES;
    var params = new URLSearchParams(window.location.search);
    var reqId = params.get('id') || GAMES[0].id;
    var curIndex = 0;
    for (var i = 0; i < GAMES.length; i++) {
      if (GAMES[i].id === reqId) { curIndex = i; break; }
    }
    var game = GAMES[curIndex];
    var nextGame = GAMES[(curIndex + 1) % GAMES.length];

    var pageTitle = game.title + (game.en ? ' · ' + game.en : '') + ' · PlayTAFA';
    document.title = pageTitle;
    var toAbsUrl = function (u) {
      if (!u) return '';
      if (/^https?:\/\//i.test(u)) return u;
      var base = /^https?:\/\/(127\.0\.0\.1|localhost)/i.test(window.location.origin)
        ? 'https://www.playtafa.com/'
        : (window.location.origin + '/');
      return base + String(u).replace(/^\/+/, '');
    };
    var canonicalUrl = 'https://www.playtafa.com/game.html?id=' + encodeURIComponent(game.id || id);
    var canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) canonicalEl.setAttribute('href', canonicalUrl);
    var setMeta = function (sel, val) {
      if (!val) return;
      var m = document.querySelector(sel);
      if (m) m.setAttribute('content', val);
    };
    setMeta('meta[name="description"]', game.tagline || game.heroDesc || '');
    setMeta('meta[property="og:url"]', canonicalUrl);
    setMeta('meta[property="og:title"]', pageTitle);
    setMeta('meta[property="og:description"]', game.tagline || game.heroDesc || '');
    setMeta('meta[property="og:image"]', toAbsUrl(game.heroImg || game.coverImg || ''));

    var heroEn = document.getElementById('gd-hero-en');
    var heroTitle = document.getElementById('gd-hero-title');
    var heroWordmark = document.getElementById('gd-hero-wordmark');
    if (game.wordmarkImg && heroWordmark) {
      heroWordmark.src = game.wordmarkImg;
      heroWordmark.alt = game.title + (game.en ? ' · ' + game.en : '');
      heroWordmark.hidden = false;
      if (heroEn) heroEn.hidden = true;
      if (heroTitle) {
        heroTitle.textContent = game.title + (game.en ? ' · ' + game.en : '');
        heroTitle.classList.add('sr-only');
      }
    } else {
      if (heroEn) { heroEn.hidden = false; heroEn.textContent = (game.en || '').toUpperCase(); }
      if (heroTitle) { heroTitle.classList.remove('sr-only'); heroTitle.textContent = game.title; }
      if (heroWordmark) heroWordmark.hidden = true;
    }

    setText('gd-hero-tagline', game.tagline);
    setText('gd-hero-meta', game.meta);
    setText('gd-package-desc', game.packageDesc);

    var playBtn = document.getElementById('gd-play-btn');
    var playLabelEl = document.getElementById('gd-play-label');
    var dlGroup = document.getElementById('gd-dl-group');
    var dlBtn = document.getElementById('gd-download-btn');
    var dlLabel = document.getElementById('gd-download-label');
    var dlToggle = document.getElementById('gd-dl-toggle');
    var dlToggleLabel = document.getElementById('gd-dl-toggle-label');
    var dlPopover = document.getElementById('gd-dl-popover');
    var dlHint = document.getElementById('gd-download-hint');
    var subSepStatus = document.getElementById('gd-subsep-status');
    var watchBtn = document.getElementById('gd-watch-btn');
    if (dlBtn && dlClickHandler) {
      dlBtn.removeEventListener('click', dlClickHandler);
      dlClickHandler = null;
    }
    if (playBtn && playBtnClickHandler) {
      playBtn.removeEventListener('click', playBtnClickHandler);
      playBtnClickHandler = null;
    }
    if (dlHint) dlHint.hidden = true;
    if (subSepStatus) subSepStatus.hidden = true;
    if (dlPopover) dlPopover.hidden = true;
    if (dlToggle) dlToggle.setAttribute('aria-expanded', 'false');

    function detectClientPlatform(overrideMode) {
      var ua = navigator.userAgent || '';
      var uad = navigator.userAgentData || null;
      var isHarmonyNext = /OpenHarmony|ArkWeb/i.test(ua) && !/Android/i.test(ua);
      var isHarmony = isHarmonyNext || /HarmonyOS/i.test(ua);
      var isAndroid = !isHarmonyNext && /Android/i.test(ua);
      var isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      var isWeChat = /MicroMessenger/i.test(ua);
      var isWindows = /Windows/i.test(ua) || (uad && /Windows/i.test(uad.platform || ''));
      var isMac = !isIOS && /Macintosh|Mac OS X/i.test(ua);
      var coarse = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      var narrow = Math.min(window.innerWidth, window.innerHeight) <= 1024;
      var isTouchMobile = Boolean(isHarmony || isAndroid || isIOS || (uad && uad.mobile) || (coarse && narrow));
      var mode = (overrideMode === 'desktop' || overrideMode === 'mobile')
        ? overrideMode
        : (isTouchMobile ? 'mobile' : 'desktop');
      var shortLabel = mode === 'mobile'
        ? (isHarmony ? '鸿蒙触控' : (isAndroid ? 'Android 触控' : (isIOS ? 'iPhone / iPad 触控' : '手机触控')))
        : (isWindows ? 'Windows 键鼠' : (isMac ? 'macOS 键鼠' : '桌面键鼠'));
      return {
        mode: mode,
        isMobile: mode === 'mobile',
        isWindows: isWindows,
        isHarmony: isHarmony,
        isHarmonyNext: isHarmonyNext,
        isAndroid: isAndroid,
        isIOS: isIOS,
        isWeChat: isWeChat,
        isMac: isMac,
        shortLabel: shortLabel
      };
    }

    var clientPlat = detectClientPlatform('');
    var wp = game.webPlay && typeof game.webPlay === 'object' ? game.webPlay : null;
    var canWebPlay = Boolean(wp && wp.enabled && (wp.entryUrl || wp.mobileEntryUrl));

    function formatVer(v) {
      var s = String(v || '1.0').trim();
      return s.charAt(0).toLowerCase() === 'v' ? s : ('v' + s);
    }

    function buildDownloadUrl(dl) {
      var u = String(dl.href || '').trim();
      if (!u) return '';
      if (/^\/?uploads\//i.test(u) && u.indexOf('download=1') === -1) {
        u += (u.indexOf('?') === -1 ? '?' : '&') + 'download=1' +
          (game && game.id ? '&game=' + encodeURIComponent(game.id) : '') +
          (dl.file ? '&name=' + encodeURIComponent(dl.file) : '');
      }
      return u;
    }

    function reportExternalDownload(dl, href) {
      if (!href || /^\/?uploads\//i.test(href) || window.location.protocol === 'file:') return;
      try {
        var json = JSON.stringify({
          event: 'external_download',
          gameId: (game && game.id) || id || '',
          label: (dl && (dl.label || dl.file)) || '外链下载',
          file: (dl && dl.file) || '',
          href: href
        });
        if (navigator.sendBeacon && navigator.sendBeacon('/api/analytics/beacon', new Blob([json], { type: 'application/json' }))) {
          return;
        }
        fetch('/api/analytics/beacon', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: json, keepalive: true }).catch(function () {});
      } catch (_) {}
    }

    function prettyPlatformName(dl) {
      var raw = String(dl.label || dl.file || '').trim();
      var lower = (raw + ' ' + String(dl.file || '')).toLowerCase();
      if (/win|\.exe|\.msi/.test(lower)) return 'Windows 安装包';
      if (/android|安卓|\.apk/.test(lower)) return 'Android 客户端 (APK)';
      if (/mac|\.dmg/.test(lower)) return 'macOS 客户端';
      return raw.replace(/^下载游戏\s*[·\-]?\s*/, '') || '客户端安装包';
    }

    var dlList = (Array.isArray(game.downloads) && game.downloads.length)
      ? game.downloads.filter(function (d) { return d && (d.href || d.file); })
      : ((game.download && (game.download.href || game.download.file)) ? [game.download] : []);

    // 按当前设备（Windows / Android）智能把匹配的安装包排到最前面
    if (dlList.length > 1) {
      dlList = dlList.slice().sort(function (a, b) {
        var score = function (d) {
          var txt = ((d.label || '') + ' ' + (d.file || '')).toLowerCase();
          if (clientPlat.isWindows && /win|\.exe|\.msi/.test(txt)) return 2;
          if ((clientPlat.isAndroid || (clientPlat.isHarmony && !clientPlat.isHarmonyNext)) && /android|安卓|\.apk/.test(txt)) return 2;
          return 0;
        };
        return score(b) - score(a);
      });
    }

    /* 1. 主按钮：网页在线试玩（点击在当前用户手势内直接弹出全屏沉浸游玩舞台） */
    bindPlayStageMessagesOnce();
    if (playBtn) {
      playBtn.hidden = !canWebPlay;
      if (canWebPlay) {
        var playHref = 'play.html?id=' + encodeURIComponent(game.id || id);
        playBtn.href = playHref;
        playBtnClickHandler = function (e) {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          // iPhone / iPad Safari 与微信内置浏览器不支持网页全屏 API，且单标签内存严格受限（如 iPhone 13 Pro 6GB 内存）：
          // 直接跳转到独立 play.html 卸载详情页视频与大图，彻底释放内存并避免双层 iframe 导致崩溃或黑屏
          if (clientPlat.isIOS || clientPlat.isWeChat) {
            return;
          }
          e.preventDefault();
          var preferLand = Boolean(wp && wp.orientation === 'landscape' && clientPlat.isMobile);
          openFullscreenPlayStage(playHref, preferLand);
        };
        playBtn.addEventListener('click', playBtnClickHandler);
      }
      if (playLabelEl) {
        playLabelEl.textContent = clientPlat.isMobile ? '手机在线试玩' : '在线试玩';
      }
    }

    /* 2. 下载按钮：多平台或与在线试玩并存时收拢为一个精致磨砂下拉菜单，单平台且无试玩时直接单按钮 */
    if (dlGroup) {
      if (dlList.length) {
        dlGroup.hidden = false;
        var useDropdown = canWebPlay || dlList.length > 1;
        if (useDropdown && dlToggle && dlPopover) {
          if (dlBtn) dlBtn.hidden = true;
          dlToggle.hidden = false;
          dlToggle.classList.toggle('gd-btn--glass', canWebPlay);
          dlToggle.classList.toggle('gd-btn--download', !canWebPlay);
          if (dlToggleLabel) dlToggleLabel.textContent = '下载客户端';
          dlPopover.innerHTML = '';
          dlList.forEach(function (d, idx) {
            var item = document.createElement('a');
            item.className = 'gd-dl-item';
            item.setAttribute('role', 'menuitem');
            var href = buildDownloadUrl(d);
            if (href) {
              item.href = href;
              item.setAttribute('download', d.file || '');
              if (/^(https?:)?\/\//i.test(href)) {
                item.addEventListener('click', function () { reportExternalDownload(d, href); });
              }
            } else {
              item.href = '#download';
            }
            var isMatch = (idx === 0) && (
              (clientPlat.isWindows && /win|\.exe|\.msi/i.test((d.label || '') + ' ' + (d.file || ''))) ||
              ((clientPlat.isAndroid || (clientPlat.isHarmony && !clientPlat.isHarmonyNext)) && /android|安卓|\.apk/i.test((d.label || '') + ' ' + (d.file || '')))
            );
            var subMeta = [d.version, d.size].filter(Boolean).join(' · ') || (d.file || '');
            item.innerHTML =
              '<span class="gd-dl-item__main">' +
                '<strong class="gd-dl-item__name"></strong>' +
                (isMatch ? '<em class="gd-dl-item__tag">本机推荐</em>' : '') +
              '</span>' +
              '<span class="gd-dl-item__meta"></span>';
            item.querySelector('.gd-dl-item__name').textContent = prettyPlatformName(d);
            item.querySelector('.gd-dl-item__meta').textContent = subMeta;
            dlPopover.appendChild(item);
          });
        } else if (dlBtn) {
          if (dlToggle) dlToggle.hidden = true;
          dlBtn.hidden = false;
          var primaryDl = dlList[0];
          if (dlLabel) dlLabel.textContent = primaryDl.label || '下载客户端';
          if (primaryDl.href) {
            var primaryHref = buildDownloadUrl(primaryDl);
            dlBtn.href = primaryHref;
            dlBtn.setAttribute('download', primaryDl.file || '');
            if (/^(https?:)?\/\//i.test(primaryHref)) {
              dlClickHandler = function () { reportExternalDownload(primaryDl, primaryHref); };
              dlBtn.addEventListener('click', dlClickHandler);
            }
          } else {
            dlBtn.href = '#download';
            dlBtn.removeAttribute('download');
            dlClickHandler = function (e) {
              e.preventDefault();
              if (dlHint) {
                dlHint.textContent = '敬请期待安装包上传';
                dlHint.hidden = false;
                if (subSepStatus) subSepStatus.hidden = false;
              }
            };
            dlBtn.addEventListener('click', dlClickHandler);
          }
        }
      } else {
        dlGroup.hidden = true;
      }
    }

    if (watchBtn) {
      watchBtn.hidden = canWebPlay || dlList.length > 0;
    }

    /* 3. 轻量底部说明行（替代笨重的大框） */
    if (dlHint) {
      var statusText = '';
      if (canWebPlay) {
        statusText = '免下载直玩 · 已适配 ' + clientPlat.shortLabel + ' · ' + formatVer(wp.version);
      } else if (dlList.length) {
        var firstMeta = dlList[0];
        statusText = prettyPlatformName(firstMeta) + (firstMeta.size ? ' · ' + firstMeta.size : '');
      }
      if (statusText) {
        dlHint.textContent = statusText;
        dlHint.hidden = false;
        if (subSepStatus) subSepStatus.hidden = false;
      }
    }

    /* 4. 绑定下载下拉浮层交互 */
    bindDownloadPopoverOnce();

    var heroImg = document.getElementById('gd-hero-img');
    if (heroImg) { heroImg.src = game.heroImg || game.coverImg || ''; heroImg.alt = game.title + ' 宣传主视觉'; }

    var mediaBg = document.getElementById('gd-media-bg');
    if (mediaBg) { mediaBg.src = game.mediaBg || game.heroImg || ''; mediaBg.alt = ''; }

    var videoEl = document.getElementById('gd-video');
    if (videoEl) {
      videoEl.poster = game.poster || game.heroImg || '';
      if (game.video) {
        videoEl.src = game.video;
        videoEl.parentElement.hidden = false;
      } else {
        videoEl.removeAttribute('src');
        videoEl.parentElement.hidden = true;
      }
      if ('IntersectionObserver' in window && !videoObserver) {
        videoObserver = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              var p = videoEl.play();
              if (p && p.catch) p.catch(function () {});
            } else {
              videoEl.pause();
            }
          });
        }, { threshold: 0.25 });
        videoObserver.observe(videoEl);
      }
    }

    var featWrap = document.getElementById('gd-features-list');
    if (featWrap) {
      featWrap.innerHTML = '';
      (game.features || []).forEach(function (f) {
        var block = document.createElement('div');
        block.className = 'gd-feature-item';
        var h = document.createElement('h2');
        h.textContent = f.heading;
        var p = document.createElement('p');
        p.textContent = f.body;
        block.appendChild(h);
        block.appendChild(p);
        featWrap.appendChild(block);
      });
    }

    var galWrap = document.getElementById('gd-gallery-wrap');
    var galGrid = document.getElementById('gd-gallery');
    if (galWrap && galGrid) {
      galGrid.innerHTML = '';
      if (game.screenshots && game.screenshots.length) {
        game.screenshots.forEach(function (shot) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'gd-shot';
          var im = document.createElement('img');
          im.src = shot.src;
          im.alt = shot.cap || game.title;
          var cap = document.createElement('span');
          cap.className = 'gd-shot__cap';
          cap.textContent = shot.cap || '';
          btn.appendChild(im);
          btn.appendChild(cap);
          btn.addEventListener('click', function () {
            openLightbox(shot.src, shot.cap);
          });
          galGrid.appendChild(btn);
        });
        galWrap.hidden = false;
      } else {
        galWrap.hidden = true;
      }
    }

    var nextLink = document.getElementById('gd-next-link');
    if (nextLink && nextGame) {
      nextLink.href = 'game.html?id=' + encodeURIComponent(nextGame.id);
      nextLink.textContent = '下一款：' + nextGame.title + ' →';
    }
  }

  /* 客户端下载浮层菜单交互（点击展开，点击外部或 ESC 关闭） */
  var dlPopoverBound = false;
  function bindDownloadPopoverOnce() {
    if (dlPopoverBound) return;
    dlPopoverBound = true;
    var toggle = document.getElementById('gd-dl-toggle');
    var pop = document.getElementById('gd-dl-popover');
    if (!toggle || !pop) return;
    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      var willOpen = pop.hidden;
      pop.hidden = !willOpen;
      toggle.setAttribute('aria-expanded', String(willOpen));
    });
    document.addEventListener('click', function (e) {
      if (!pop.hidden && !pop.contains(e.target) && e.target !== toggle) {
        pop.hidden = true;
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !pop.hidden) {
        pop.hidden = true;
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* 优先同步读取服务端首帧注入数据，零闪烁；静态/离线自动降级 */
  var syncGamesData = window.PlayTAFAStore && typeof window.PlayTAFAStore.getSync === 'function'
    ? window.PlayTAFAStore.getSync()
    : null;
  if (syncGamesData && Array.isArray(syncGamesData.games) && syncGamesData.games.length) {
    renderGameList(syncGamesData.games);
  } else if (window.PlayTAFAStore && typeof window.PlayTAFAStore.load === 'function') {
    window.PlayTAFAStore.load().then(function (data) {
      if (data && Array.isArray(data.games) && data.games.length) {
        renderGameList(data.games);
      } else {
        renderGameList(DEFAULT_GAMES);
      }
    });
  } else {
    renderGameList(DEFAULT_GAMES);
  }

  /* Hero 与底部宣传画区平滑视差（复用 Housemarque 视窗视差手感） */
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var parallaxLayers = Array.prototype.slice.call(document.querySelectorAll('.gd-parallax'));
  if (parallaxLayers.length && !reduceMotion) {
    var gdTicking = false;
    function updateGdParallax() {
      gdTicking = false;
      var vh = window.innerHeight || 900;
      parallaxLayers.forEach(function (layer) {
        var host = layer.parentElement;
        if (!host) return;
        var rect = host.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > vh + 120) return;
        var hostH = rect.height;
        var halfSpan = (vh + hostH) / 2;
        var centerOffset = (rect.top + hostH / 2) - (vh / 2);
        var progress = halfSpan > 0 ? centerOffset / halfSpan : 0;
        if (progress < -1) progress = -1;
        if (progress > 1) progress = 1;
        var maxTravel = Math.max(0, (layer.offsetHeight - hostH) * 0.45);
        layer.style.transform = 'translate3d(0, ' + (-progress * maxTravel).toFixed(2) + 'px, 0)';
      });
    }
    function requestGdParallax() {
      if (gdTicking) return;
      gdTicking = true;
      requestAnimationFrame(updateGdParallax);
    }
    updateGdParallax();
    window.addEventListener('scroll', requestGdParallax, { passive: true });
    window.addEventListener('resize', requestGdParallax);
  }
})();
