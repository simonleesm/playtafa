/* =========================================================
   PlayTAFA 网页即玩运行时容器（Windows / 手机端识别 + 实时热更新）
   ========================================================= */
(function () {
  'use strict';

  var params = new URLSearchParams(window.location.search);
  var gameId = String(params.get('id') || '').trim();
  var forcedMode = String(params.get('mode') || '').trim().toLowerCase();
  var isEmbedded = params.get('embed') === '1' && window.parent && window.parent !== window;

  var state = {
    game: null,
    webPlay: null,
    activeVersion: '',
    activeEntryUrl: '',
    pendingUpdate: null,
    device: null,
    modeOverride: (forcedMode === 'desktop' || forcedMode === 'mobile') ? forcedMode : '',
    toastTimer: null,
    orientDismissed: false,
    cssLandscape: false,
    nativeOrientLocked: false,
    rotateFallbackTimer: null
  };

  function $(id) { return document.getElementById(id); }

  function detectDevice() {
    var ua = navigator.userAgent || '';
    var uad = navigator.userAgentData || null;
    var isHarmonyNext = /OpenHarmony|ArkWeb/i.test(ua) && !/Android/i.test(ua);
    var isHarmony = isHarmonyNext || /HarmonyOS/i.test(ua);
    var isAndroid = !isHarmonyNext && /Android/i.test(ua);
    var isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var isWeChat = /MicroMessenger/i.test(ua);
    var isWindows = /Windows/i.test(ua) || (uad && /Windows/i.test(uad.platform || ''));
    var isMac = !isIOS && /Macintosh|Mac OS X/i.test(ua);
    var isStandalone = Boolean(
      window.navigator.standalone === true ||
      (window.matchMedia && (
        window.matchMedia('(display-mode: fullscreen)').matches ||
        window.matchMedia('(display-mode: standalone)').matches
      ))
    );
    var coarse = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    var narrow = Math.min(window.innerWidth, window.innerHeight) <= 1024;
    var isTouchMobile = Boolean(isHarmony || isAndroid || isIOS || (uad && uad.mobile) || (coarse && narrow));

    var mode = state.modeOverride || (isTouchMobile ? 'mobile' : 'desktop');
    var osLabel = isWindows ? 'Windows' : (isHarmony ? 'HarmonyOS' : (isAndroid ? 'Android' : (isIOS ? 'iOS' : (isMac ? 'macOS' : 'Web'))));
    var displayLabel = mode === 'mobile'
      ? ('手机触控端' + (isHarmony ? ' · 鸿蒙 HarmonyOS' : (isAndroid ? ' · Android' : (isIOS ? ' · iOS' : ''))))
      : ((isWindows ? 'Windows 桌面端' : (isMac ? 'macOS 桌面端' : '桌面端')) + ' · 键鼠模式');

    return {
      mode: mode,
      os: isWindows ? 'windows' : (isHarmony ? 'harmony' : (isAndroid ? 'android' : (isIOS ? 'ios' : (isMac ? 'mac' : 'other')))),
      osLabel: osLabel,
      isWindows: isWindows,
      isHarmony: isHarmony,
      isHarmonyNext: isHarmonyNext,
      isAndroid: isAndroid,
      isIOS: isIOS,
      isWeChat: isWeChat,
      isStandalone: isStandalone,
      isTouch: isTouchMobile,
      displayLabel: displayLabel
    };
  }

  function showToast(msg) {
    var el = $('play-toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      el.hidden = true;
    }, 2800);
  }

  function fetchManifest() {
    if (!gameId) return Promise.reject(new Error('缺少游戏参数 ?id=...'));
    return fetch('/api/webgames/' + encodeURIComponent(gameId) + '/manifest?_t=' + Date.now(), { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .catch(function () {
        return fetch('data/studio.json?_t=' + Date.now(), { cache: 'no-store' })
          .then(function (res) {
            if (!res.ok) throw new Error('无法读取作品清单');
            return res.json();
          })
          .then(function (data) {
            var g = (data.games || []).find(function (x) { return x && x.id === gameId; });
            if (!g) throw new Error('未找到对应的游戏作品');
            return {
              ok: true,
              id: g.id,
              title: g.title,
              en: g.en || '',
              displayTitle: g.displayTitle || g.title,
              poster: g.poster || g.heroImg || '',
              heroImg: g.heroImg || g.poster || '',
              webPlay: g.webPlay || null,
              downloads: Array.isArray(g.downloads) ? g.downloads : (g.download ? [g.download] : [])
            };
          });
      });
  }

  function pickEntryUrl(wp, dev) {
    if (!wp) return '';
    if (dev.mode === 'mobile' && wp.mobileEntryUrl) return wp.mobileEntryUrl;
    return wp.entryUrl || wp.mobileEntryUrl || '';
  }

  function buildFrameUrl(entryUrl, wp, dev) {
    if (!entryUrl) return '';
    var sep = entryUrl.indexOf('?') === -1 ? '?' : '&';
    var plat = dev.mode === 'mobile' ? 'mobile' : (dev.isWindows ? 'windows' : 'desktop');
    return entryUrl + sep + 'pt_platform=' + encodeURIComponent(plat) + '&pt_v=' + encodeURIComponent((wp && wp.version) || '1.0.0');
  }

  function getFullscreenEl() {
    return document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement || null;
  }

  function notifyFrameResize() {
    var frame = $('play-frame');
    if (!frame || frame.hidden) return;
    var fire = function () {
      try {
        if (frame.contentWindow) {
          frame.contentWindow.dispatchEvent(new Event('resize'));
        }
      } catch (_) {}
    };
    requestAnimationFrame(fire);
    setTimeout(fire, 140);
  }

  function applyCssLandscape(enable) {
    var next = Boolean(enable);
    state.cssLandscape = next;
    document.body.classList.toggle('is-css-landscape', next);
    if (next) {
      state.orientDismissed = true;
      var tip = $('play-orient-tip');
      if (tip) tip.hidden = true;
    }
    notifyFrameResize();
    syncRotateButtonUI();
    syncOrientationHint();
    focusGameFrame();
  }

  function syncRotateButtonUI() {
    var btn = $('play-rotate-btn');
    var lbl = $('play-rotate-label');
    var menuItem = $('play-float-rotate-item');
    var dev = state.device || detectDevice();
    var isMobile = dev.mode === 'mobile' || dev.isTouch;
    var isPortrait = window.innerHeight >= window.innerWidth;
    var isActive = Boolean(state.cssLandscape || state.nativeOrientLocked);

    if (btn) {
      // 手机竖屏或已手动进入横屏态时展示一键按钮；物理自动横屏时自动隐藏避免遮挡画面
      btn.hidden = !isMobile || (!isPortrait && !isActive);
      btn.setAttribute('aria-pressed', String(isActive));
      btn.title = isActive ? '退出横屏，恢复竖屏' : '一键切换横屏游玩';
    }
    if (lbl) {
      lbl.textContent = isActive ? '竖屏' : '横屏';
    }
    if (menuItem) {
      menuItem.hidden = !isMobile;
      menuItem.textContent = isActive ? '退出横屏（恢复竖屏）' : '一键强制横屏';
    }
  }

  function enterLandscapeMode() {
    var dev = state.device || detectDevice();
    state.orientDismissed = true;
    if ($('play-orient-tip')) $('play-orient-tip').hidden = true;
    if (state.rotateFallbackTimer) {
      clearTimeout(state.rotateFallbackTimer);
      state.rotateFallbackTimer = null;
    }

    // 已经处于物理横屏，直接确认
    if (window.innerWidth > window.innerHeight) {
      applyCssLandscape(false);
      showToast('当前已是横屏模式');
      return;
    }

    // iOS Safari 与微信内置浏览器不支持 screen.orientation.lock，直接秒切 90° 强制横屏
    var canTryNativeLock = !dev.isIOS && !dev.isWeChat;
    if (!canTryNativeLock) {
      applyCssLandscape(true);
      showToast('已切换横屏模式（点击右上角「竖屏」可还原）');
      return;
    }

    var fallbackTriggered = false;
    function fallbackToCssLandscape() {
      if (fallbackTriggered) return;
      fallbackTriggered = true;
      if (state.rotateFallbackTimer) {
        clearTimeout(state.rotateFallbackTimer);
        state.rotateFallbackTimer = null;
      }
      if (window.innerWidth > window.innerHeight) {
        state.nativeOrientLocked = true;
        applyCssLandscape(false);
        showToast('已切换原生全屏横屏');
      } else {
        state.nativeOrientLocked = false;
        applyCssLandscape(true);
        showToast('已开启强制横屏（点击右上角「竖屏」可还原）');
      }
    }

    // 第一阶段：优先尝试原生全屏 + screen.orientation.lock('landscape')（安卓/鸿蒙支持时体验最佳）
    if (isEmbedded) {
      try {
        window.parent.postMessage({ type: 'playtafa:request-landscape' }, window.location.origin);
      } catch (_) {}
    } else {
      var root = document.documentElement;
      var reqFs = !getFullscreenEl() && (root.requestFullscreen || root.webkitRequestFullscreen || root.mozRequestFullScreen || root.msRequestFullscreen);
      var lockNative = function () {
        if (screen.orientation && typeof screen.orientation.lock === 'function') {
          screen.orientation.lock('landscape').then(function () {
            state.nativeOrientLocked = true;
            setTimeout(fallbackToCssLandscape, 160);
          }).catch(function () {
            screen.orientation.lock('landscape-primary').then(function () {
              state.nativeOrientLocked = true;
              setTimeout(fallbackToCssLandscape, 160);
            }).catch(fallbackToCssLandscape);
          });
        } else {
          fallbackToCssLandscape();
        }
      };
      if (reqFs) {
        try {
          Promise.resolve(reqFs.call(root)).then(lockNative).catch(lockNative);
        } catch (_) {
          lockNative();
        }
      } else {
        lockNative();
      }
    }

    // 第二阶段：380ms 后若仍为竖屏（锁屏方向锁定 / 鸿蒙或安卓浏览器拒绝 lock），自动切换 90° 虚拟横屏兜底
    state.rotateFallbackTimer = setTimeout(fallbackToCssLandscape, 380);
  }

  function exitLandscapeMode() {
    if (state.rotateFallbackTimer) {
      clearTimeout(state.rotateFallbackTimer);
      state.rotateFallbackTimer = null;
    }
    var wasCss = state.cssLandscape;
    state.nativeOrientLocked = false;
    applyCssLandscape(false);
    if (isEmbedded) {
      try {
        window.parent.postMessage({ type: 'playtafa:unlock-orientation' }, window.location.origin);
      } catch (_) {}
    }
    try {
      if (screen.orientation && typeof screen.orientation.unlock === 'function') {
        screen.orientation.unlock();
      }
    } catch (_) {}
    if (wasCss || window.innerWidth > window.innerHeight) {
      showToast('已退出强制横屏');
    }
  }

  function toggleLandscapeMode() {
    if (state.cssLandscape || state.nativeOrientLocked) {
      exitLandscapeMode();
    } else {
      enterLandscapeMode();
    }
  }

  function syncHudForDevice() {
    var dev = detectDevice();
    state.device = dev;

    // 若用户物理旋转手机变成了真正的原生横屏，自动关闭虚拟 CSS 旋转，防止二次旋转
    if (state.cssLandscape && window.innerWidth > window.innerHeight) {
      state.cssLandscape = false;
      document.body.classList.remove('is-css-landscape');
      notifyFrameResize();
    }
    if (state.nativeOrientLocked && window.innerHeight > window.innerWidth && !getFullscreenEl()) {
      state.nativeOrientLocked = false;
    }

    var isFs = Boolean(getFullscreenEl());
    var useMobileHud = dev.mode === 'mobile';
    document.body.classList.toggle('is-mobile-hud', useMobileHud);
    document.body.classList.toggle('is-fullscreen', isFs);
    document.body.classList.toggle('is-embedded', isEmbedded);

    var floatWrap = $('play-float-wrap');
    if (floatWrap) floatWrap.hidden = !(useMobileHud || isFs || isEmbedded);

    var platLabel = $('play-platform-label');
    if (platLabel) platLabel.textContent = dev.displayLabel;
    var floatDev = $('play-float-device');
    if (floatDev) floatDev.textContent = dev.displayLabel;

    var modalDev = $('play-modal-device');
    if (modalDev) modalDev.textContent = dev.displayLabel;
    var boxDesk = $('play-box-desktop');
    var boxMob = $('play-box-mobile');
    if (boxDesk) boxDesk.classList.toggle('is-active', dev.mode !== 'mobile');
    if (boxMob) boxMob.classList.toggle('is-active', dev.mode === 'mobile');

    var fsLabel = $('play-fullscreen-label');
    if (fsLabel) fsLabel.textContent = isFs ? '退出全屏' : '全屏';

    syncRotateButtonUI();
    syncOrientationHint();
  }

  function syncOrientationHint() {
    var tip = $('play-orient-tip');
    if (!tip) return;
    var wp = state.webPlay;
    var dev = state.device;
    var isPortrait = window.innerHeight > window.innerWidth;
    var shouldShow = Boolean(
      wp && wp.enabled && wp.orientation === 'landscape' &&
      dev && dev.mode === 'mobile' && isPortrait && !state.cssLandscape && !state.orientDismissed
    );
    tip.hidden = !shouldShow;
  }

  function openFsGuideModal(dev) {
    var modal = $('play-fs-guide-modal');
    var sub = $('play-fs-guide-sub');
    var body = $('play-fs-guide-body');
    if (!modal || !body) return;
    if (dev.isWeChat) {
      if (sub) sub.textContent = '微信内置浏览器限制自动全屏';
      body.innerHTML =
        '<div class="play-fs-step play-fs-step--hi">' +
          '<h3>在系统浏览器中打开（推荐）</h3>' +
          '<p>点击微信右上角 <strong>「···」</strong> → 选择 <strong>「在默认浏览器中打开」</strong>（安卓 / 鸿蒙会自动进入真全屏横屏；iPhone 打开 Safari 后可隐藏顶栏或添加到主屏幕无边框全屏）。</p>' +
        '</div>';
    } else if (dev.isIOS) {
      if (sub) sub.textContent = 'iPhone / iPad Safari 受苹果系统限制，无法由网页自动隐藏地址栏';
      body.innerHTML =
        '<div class="play-fs-step play-fs-step--hi">' +
          '<h3>方式一：立刻收起顶部栏（2 秒生效）</h3>' +
          '<p>点击 Safari 地址栏左侧菜单图标 → 选择 <strong>「隐藏工具栏」</strong>，即可马上收起地址栏与标签栏。也可在 iPhone「设置 → App → Safari」中关闭横屏标签页栏。</p>' +
        '</div>' +
        '<div class="play-fs-step">' +
          '<h3>方式二：100% 无边框原生全屏（推荐常玩）</h3>' +
          '<p>点击 Safari 分享按钮（<strong>↑ 图标</strong>）→ 向下滑选 <strong>「添加到主屏幕」</strong>，之后从手机桌面 <strong>「PlayTAFA」</strong> 图标启动，即可彻底隐藏所有浏览器栏，像原生 App 一样全屏畅玩。</p>' +
        '</div>';
    } else {
      if (sub) sub.textContent = dev.isHarmony ? '鸿蒙浏览器 / 华为浏览器全屏指引' : '安卓手机浏览器全屏指引';
      body.innerHTML =
        '<div class="play-fs-step play-fs-step--hi">' +
          '<h3>推荐：添加到主屏幕 / 桌面快捷方式</h3>' +
          '<p>在浏览器菜单中选择 <strong>「添加到主屏幕」</strong>（或「安装应用」），从桌面 PlayTAFA 图标进入可始终以无地址栏真全屏运行；也可使用 Chrome、Edge 或华为浏览器直接触发一键全屏横屏。</p>' +
        '</div>';
    }
    modal.hidden = false;
  }

  function closeFsGuideModal() {
    var modal = $('play-fs-guide-modal');
    if (modal) modal.hidden = true;
    focusGameFrame();
  }

  function toggleFullscreen(preferLandscape) {
    var dev = state.device || detectDevice();
    if (dev.isStandalone) {
      showToast('当前已处于主屏幕无边框全屏模式');
      return;
    }
    if (dev.isIOS && !(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen)) {
      openFsGuideModal(dev);
      return;
    }
    if (dev.isWeChat && !(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen)) {
      openFsGuideModal(dev);
      return;
    }
    if (isEmbedded) {
      var parentCanFs = false;
      try {
        var pDoc = window.parent.document;
        var pEl = pDoc && pDoc.documentElement;
        parentCanFs = Boolean(pEl && (pEl.requestFullscreen || pEl.webkitRequestFullscreen || pEl.mozRequestFullScreen || pEl.msRequestFullscreen));
      } catch (_) {}
      if (!parentCanFs && (dev.isIOS || dev.isWeChat)) {
        openFsGuideModal(dev);
        return;
      }
      try {
        window.parent.postMessage({ type: 'playtafa:toggle-fullscreen', preferLandscape: Boolean(preferLandscape) }, window.location.origin);
        return;
      } catch (_) {}
    }
    var root = document.documentElement;
    var isFs = Boolean(getFullscreenEl());
    if (isFs) {
      var exit = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
      if (exit) exit.call(document);
      try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (_) {}
      return;
    }
    var req = root.requestFullscreen || root.webkitRequestFullscreen || root.mozRequestFullScreen || root.msRequestFullscreen;
    if (req) {
      try {
        var res = req.call(root);
        Promise.resolve(res).then(function () {
          if (preferLandscape && screen.orientation && typeof screen.orientation.lock === 'function') {
            screen.orientation.lock('landscape').catch(function () {});
          }
        }).catch(function () {
          openFsGuideModal(dev);
        });
      } catch (_) {
        openFsGuideModal(dev);
      }
    } else {
      openFsGuideModal(dev);
    }
  }

  function focusGameFrame() {
    var frame = $('play-frame');
    if (!frame || frame.hidden) return;
    try {
      frame.focus();
      if (frame.contentWindow) frame.contentWindow.focus();
    } catch (_) {}
  }

  function formatTime(iso) {
    if (!iso) return '刚刚';
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return iso;
      return d.toLocaleString('zh-CN', { hour12: false });
    } catch (_) {
      return iso;
    }
  }

  function updateMetadataUI(manifest) {
    var title = manifest.displayTitle || manifest.title || 'PlayTAFA 游戏';
    var wp = manifest.webPlay;
    document.title = title + ' · 在线游玩 · PlayTAFA';

    var backHref = 'game.html?id=' + encodeURIComponent(manifest.id || gameId);
    if ($('play-back-btn')) $('play-back-btn').href = backHref;
    if ($('play-float-back')) $('play-float-back').href = backHref;
    if ($('play-fallback-back')) $('play-fallback-back').href = backHref;

    if ($('play-title')) $('play-title').textContent = title;
    if ($('play-float-title')) $('play-float-title').textContent = title;
    if ($('play-loading-title')) $('play-loading-title').textContent = '正在启动《' + (manifest.title || title) + '》…';

    var verText = wp && wp.version ? (wp.version.charAt(0) === 'v' ? wp.version : 'v' + wp.version) : '';
    if ($('play-version')) {
      $('play-version').textContent = verText;
      $('play-version').hidden = !verText;
    }
    if ($('play-float-ver')) {
      $('play-float-ver').textContent = verText || '菜单';
    }
    if ($('play-modal-sub')) $('play-modal-sub').textContent = title;
    if ($('play-modal-version')) $('play-modal-version').textContent = verText || '未发布';
    if ($('play-modal-updated')) $('play-modal-updated').textContent = formatTime(wp && wp.updatedAt);
    if ($('play-modal-changelog')) $('play-modal-changelog').textContent = (wp && wp.changelog) || '网页即玩在线版本';
    if ($('play-ctrl-desktop')) {
      $('play-ctrl-desktop').textContent = (wp && wp.controlsDesktop) || '使用键盘与鼠标操作（点击画面自动获得焦点，可按右上角「全屏」进入沉浸模式）';
    }
    if ($('play-ctrl-mobile')) {
      $('play-ctrl-mobile').textContent = (wp && wp.controlsMobile) || '使用屏幕触控点击或虚拟摇杆操作，点击右上角悬浮胶囊可切全屏横屏';
    }
  }

  function renderFallback(manifest) {
    var loading = $('play-loading');
    var frame = $('play-frame');
    var fb = $('play-fallback');
    if (loading) loading.hidden = true;
    if (frame) frame.hidden = true;
    if (!fb) return;

    var dev = state.device || detectDevice();
    $('play-fallback-device').textContent = '已自动识别：' + dev.displayLabel;
    $('play-fallback-title').textContent = '《' + (manifest.title || '该作品') + '》暂未发布网页即玩版';
    $('play-fallback-desc').textContent =
      '管理员在后台上传该作品的 Web 网页包（HTML5 / Godot Web / Unity WebGL 的 .zip 或 .html）后即可在此直接免下载开玩。当前已为你匹配适合本设备的安装包：';

    var actions = $('play-fallback-actions');
    actions.innerHTML = '';
    var dls = Array.isArray(manifest.downloads) ? manifest.downloads.filter(function (d) { return d && d.href; }) : [];
    if (dls.length) {
      // 按当前设备（Windows / Android）把匹配的安装包排到第一位高亮
      var ranked = dls.slice().sort(function (a, b) {
        var score = function (d) {
          var txt = ((d.label || '') + ' ' + (d.file || '')).toLowerCase();
          if (dev.isWindows && (/win|\.exe|\.msi/.test(txt))) return 2;
          if (dev.isAndroid && (/android|安卓|\.apk/.test(txt))) return 2;
          return 0;
        };
        return score(b) - score(a);
      });
      ranked.forEach(function (d, idx) {
        var a = document.createElement('a');
        var u = String(d.href || '').trim();
        if (/^\/?uploads\//i.test(u) && u.indexOf('download=1') === -1) {
          u += (u.indexOf('?') === -1 ? '?' : '&') + 'download=1' +
            (manifest && manifest.id ? '&game=' + encodeURIComponent(manifest.id) : '') +
            (d.file ? '&name=' + encodeURIComponent(d.file) : '');
        }
        a.href = u;
        a.setAttribute('download', d.file || '');
        if (/^(https?:)?\/\//i.test(u) && window.location.protocol !== 'file:') {
          a.addEventListener('click', function () {
            try {
              var json = JSON.stringify({
                event: 'external_download',
                gameId: (manifest && manifest.id) || gameId || '',
                label: d.label || d.file || '外链下载',
                file: d.file || '',
                href: u
              });
              if (navigator.sendBeacon && navigator.sendBeacon('/api/analytics/beacon', new Blob([json], { type: 'application/json' }))) {
                return;
              }
              fetch('/api/analytics/beacon', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: json, keepalive: true }).catch(function () {});
            } catch (_) {}
          });
        }
        a.className = idx === 0 ? 'play-pill play-pill--primary' : 'play-pill play-pill--ghost';
        a.textContent = (idx === 0 ? '推荐下载：' : '') + (d.label || '下载客户端') + (d.size ? ' (' + d.size + ')' : '');
        actions.appendChild(a);
      });
    } else {
      var p = document.createElement('p');
      p.className = 'play-fallback-desc';
      p.textContent = '该作品目前处于展示阶段，敬请期待后续网页即玩版上线。';
      actions.appendChild(p);
    }
    fb.hidden = false;
  }

  function launchGame(manifest, isHotUpdate) {
    state.game = manifest;
    state.webPlay = manifest.webPlay;
    updateMetadataUI(manifest);
    syncHudForDevice();

    var wp = manifest.webPlay;
    var dev = state.device || detectDevice();
    var rawEntry = pickEntryUrl(wp, dev);
    if (!wp || !wp.enabled || !rawEntry) {
      renderFallback(manifest);
      return;
    }

    state.activeVersion = wp.version || '1.0.0';
    state.activeEntryUrl = rawEntry;
    state.pendingUpdate = null;
    if ($('play-update-banner')) $('play-update-banner').hidden = true;
    if ($('play-fallback')) $('play-fallback').hidden = true;

    var loading = $('play-loading');
    var frame = $('play-frame');
    if (loading) {
      $('play-loading-sub').textContent = (isHotUpdate ? '正在应用热更新 ' : '已识别 ') + dev.displayLabel + ' · 版本 ' + state.activeVersion;
      loading.hidden = false;
    }

    var finalUrl = buildFrameUrl(rawEntry, wp, dev);
    frame.hidden = false;
    frame.onload = function () {
      if (loading) loading.hidden = true;
      focusGameFrame();
      if (isHotUpdate) {
        showToast('已完成热更新：' + state.activeVersion);
      }
    };
    frame.src = finalUrl;
  }

  function checkForHotUpdate(manual) {
    if (!gameId) return;
    fetchManifest().then(function (manifest) {
      var wp = manifest.webPlay;
      if (!wp || !wp.enabled) {
        if (manual) showToast('当前未发布新的网页版本');
        return;
      }
      var dev = state.device || detectDevice();
      var nextEntry = pickEntryUrl(wp, dev);
      var changed = (wp.version && wp.version !== state.activeVersion) || (nextEntry && nextEntry !== state.activeEntryUrl);
      if (changed && state.activeEntryUrl) {
        state.pendingUpdate = manifest;
        var verTxt = wp.version && wp.version.charAt(0) === 'v' ? wp.version : ('v' + (wp.version || '新版本'));
        $('play-update-text').textContent = '发现热更新 ' + verTxt + (wp.changelog ? ' · ' + wp.changelog : '');
        $('play-update-banner').hidden = false;
        if (manual) showToast('检测到新版本 ' + verTxt + '，点击上方按钮立即热更');
      } else if (manual) {
        showToast('当前已是最新版本（' + (state.activeVersion || 'latest') + '）');
      }
    }).catch(function () {
      if (manual) showToast('检查更新失败，请稍后重试');
    });
  }

  function toggleModeOverride() {
    var cur = (state.device && state.device.mode) || 'desktop';
    state.modeOverride = cur === 'mobile' ? 'desktop' : 'mobile';
    syncHudForDevice();
    showToast('已切换为：' + state.device.displayLabel);
    if (state.game && state.webPlay && state.webPlay.enabled) {
      launchGame(state.game, false);
    }
  }

  function openControlsModal() {
    var m = $('play-controls-modal');
    if (m) m.hidden = false;
  }
  function closeControlsModal() {
    var m = $('play-controls-modal');
    if (m) m.hidden = true;
    focusGameFrame();
  }

  /* 绑定全部交互事件 */
  if ($('play-platform-btn')) {
    $('play-platform-btn').addEventListener('click', toggleModeOverride);
  }
  if ($('play-controls-btn')) {
    $('play-controls-btn').addEventListener('click', openControlsModal);
  }
  if ($('play-check-update-btn')) {
    $('play-check-update-btn').addEventListener('click', function () { checkForHotUpdate(true); });
  }
  if ($('play-reload-btn')) {
    $('play-reload-btn').addEventListener('click', function () {
      if (state.game) launchGame(state.game, false);
    });
  }
  if ($('play-fullscreen-btn')) {
    $('play-fullscreen-btn').addEventListener('click', function () {
      var preferLand = Boolean(state.webPlay && state.webPlay.orientation === 'landscape' && state.device && state.device.mode === 'mobile');
      toggleFullscreen(preferLand);
    });
  }
  if ($('play-apply-update-btn')) {
    $('play-apply-update-btn').addEventListener('click', function () {
      if (state.pendingUpdate) launchGame(state.pendingUpdate, true);
    });
  }
  if ($('play-dismiss-update-btn')) {
    $('play-dismiss-update-btn').addEventListener('click', function () {
      $('play-update-banner').hidden = true;
    });
  }
  if ($('play-rotate-btn')) {
    $('play-rotate-btn').addEventListener('click', function (e) {
      e.stopPropagation();
      toggleLandscapeMode();
    });
  }
  if ($('play-orient-lock-btn')) {
    $('play-orient-lock-btn').addEventListener('click', function () {
      enterLandscapeMode();
    });
  }
  if ($('play-orient-close-btn')) {
    $('play-orient-close-btn').addEventListener('click', function () {
      state.orientDismissed = true;
      $('play-orient-tip').hidden = true;
    });
  }

  /* 嵌入式全屏舞台中点击「返回/退出」时直接关闭父层全屏舞台 */
  if (isEmbedded) {
    ['play-back-btn', 'play-float-back', 'play-fallback-back'].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.addEventListener('click', function (e) {
        e.preventDefault();
        try {
          window.parent.postMessage({ type: 'playtafa:exit-play' }, window.location.origin);
        } catch (_) {
          window.location.href = el.href;
        }
      });
    });
  }

  /* 手机端/全屏悬浮胶囊菜单 */
  var floatToggle = $('play-float-toggle');
  var floatMenu = $('play-float-menu');
  if (floatToggle && floatMenu) {
    floatToggle.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = floatMenu.hidden;
      floatMenu.hidden = !open;
      floatToggle.setAttribute('aria-expanded', String(open));
    });
    floatMenu.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-float-action]');
      if (!btn) return;
      floatMenu.hidden = true;
      floatToggle.setAttribute('aria-expanded', 'false');
      var act = btn.getAttribute('data-float-action');
      if (act === 'rotate') toggleLandscapeMode();
      else if (act === 'fullscreen') toggleFullscreen(Boolean(state.webPlay && state.webPlay.orientation === 'landscape'));
      else if (act === 'controls') openControlsModal();
      else if (act === 'update') checkForHotUpdate(true);
      else if (act === 'reload' && state.game) launchGame(state.game, false);
      else if (act === 'toggle-mode') toggleModeOverride();
    });
    document.addEventListener('click', function () {
      if (!floatMenu.hidden) {
        floatMenu.hidden = true;
        floatToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  Array.prototype.slice.call(document.querySelectorAll('[data-modal-close]')).forEach(function (el) {
    el.addEventListener('click', closeControlsModal);
  });
  Array.prototype.slice.call(document.querySelectorAll('[data-fs-guide-close]')).forEach(function (el) {
    el.addEventListener('click', closeFsGuideModal);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && $('play-controls-modal') && !$('play-controls-modal').hidden) {
      closeControlsModal();
    }
    if (e.key === 'Escape' && $('play-fs-guide-modal') && !$('play-fs-guide-modal').hidden) {
      closeFsGuideModal();
    }
  });
  document.addEventListener('fullscreenchange', syncHudForDevice);
  document.addEventListener('webkitfullscreenchange', syncHudForDevice);
  document.addEventListener('mozfullscreenchange', syncHudForDevice);
  document.addEventListener('MSFullscreenChange', syncHudForDevice);
  window.addEventListener('resize', syncHudForDevice);
  window.addEventListener('orientationchange', syncHudForDevice);

  /* 每 45 秒 & 切回标签页时自动静默检查后台热更新 */
  setInterval(function () {
    if (!document.hidden && state.activeEntryUrl) checkForHotUpdate(false);
  }, 45000);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && state.activeEntryUrl) checkForHotUpdate(false);
  });

  /* 轻量级游玩停留时长与在线心跳信标（无 Cookie，不重复计 PV） */
  (function initPlayBeacon() {
    if (window.location.protocol === 'file:' || window.__PT_BEACON_INIT__) return;
    window.__PT_BEACON_INIT__ = 1;
    var activeSince = document.hidden ? 0 : Date.now();
    var pagePath = (window.location.pathname || '/play.html') + (window.location.search || '');

    function send(payload) {
      try {
        var json = JSON.stringify(payload);
        if (navigator.sendBeacon) {
          var blob = new Blob([json], { type: 'application/json' });
          if (navigator.sendBeacon('/api/analytics/beacon', blob)) return;
        }
        fetch('/api/analytics/beacon', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: json,
          keepalive: true
        }).catch(function () {});
      } catch (_) {}
    }

    function flushDwell() {
      if (!activeSince) return;
      var elapsed = Date.now() - activeSince;
      activeSince = 0;
      if (elapsed >= 1000) {
        send({ path: pagePath, durationMs: elapsed });
      }
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        flushDwell();
      } else {
        activeSince = Date.now();
        send({ path: pagePath, heartbeat: true });
      }
    });
    window.addEventListener('pagehide', flushDwell);

    setInterval(function () {
      if (!document.hidden) {
        send({ path: pagePath, heartbeat: true });
      }
    }, 90000);
  })();

  /* 启动入口 */
  syncHudForDevice();
  fetchManifest()
    .then(function (manifest) {
      launchGame(manifest, false);
    })
    .catch(function (err) {
      if ($('play-loading')) $('play-loading').hidden = true;
      $('play-fallback-device').textContent = '加载失败';
      $('play-fallback-title').textContent = '无法启动游戏';
      $('play-fallback-desc').textContent = (err && err.message) || '请返回游戏列表重新选择作品。';
      $('play-fallback').hidden = false;
    });
})();
