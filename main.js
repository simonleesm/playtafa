/* PlayTAFA —— 交互脚本 */
(function () {
  'use strict';

  /* 保证全站 6 列辅助栅格线在任意 Windows/Retina 缩放倍率下都严格为 1 物理像素且左右双线等粗 */
  function syncGuideHairline() {
    var dpr = window.devicePixelRatio || 1;
    document.documentElement.style.setProperty('--guide-w', (1 / dpr).toFixed(4) + 'px');
  }
  syncGuideHairline();
  window.addEventListener('resize', syncGuideHairline);
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 逐字显现（Teletype） ---------- */
  function play(el) {
    if (el._played) return;
    el._played = true;
    var chars = el.querySelectorAll('.ch');
    if (reduced) { chars.forEach(function (c) { c.classList.add('on'); }); return; }
    var speed = parseFloat(el.getAttribute('data-speed') || '1');
    var i = 0;
    (function step() {
      if (i >= chars.length) return;
      var c = chars[i++];
      c.classList.add('on');
      // 中文字符更“重”，节奏放慢一些；拉丁字符沿用原站 ~16ms
      var delay = (/[\u3000-\u9fff\uff00-\uffef]/.test(c.textContent) ? 45 : 17) / speed;
      setTimeout(step, delay);
    })();
  }
  var ttIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { play(e.target); ttIO.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -5% 0px' });

  function initTeletype() {
    var ttEls = Array.prototype.slice.call(document.querySelectorAll('.tt'));
    ttEls.forEach(function (el) {
      if (el._ttReady) return;
      el._ttReady = true;
      var text = el.getAttribute('data-text') || '';
      el.setAttribute('aria-label', text);
      var wrap = document.createElement('span');
      wrap.setAttribute('aria-hidden', 'true');
      Array.from(text).forEach(function (c) {
        var s = document.createElement('span');
        s.className = 'ch';
        s.textContent = c;
        wrap.appendChild(s);
      });
      el.textContent = '';
      el.appendChild(wrap);
      ttIO.observe(el);
    });
  }
  initTeletype();

  /* ---------- 视频：懒加载 + 进入视口播放（杜绝 preload="none" 与 load/play 竞态） ---------- */
  function markVideoLoaded(v) {
    if (v && !v.classList.contains('is-loaded')) v.classList.add('is-loaded');
  }
  function ensureVideoLoaded(v) {
    if (!v) return;
    if (v.readyState >= 2) markVideoLoaded(v);
    if (!v._loadEvtBound) {
      v._loadEvtBound = true;
      var onReady = function () {
        markVideoLoaded(v);
        if (v._wantPlay && v.paused) {
          var rp = v.play();
          if (rp && rp.catch) rp.catch(function () {});
        }
      };
      v.addEventListener('loadeddata', onReady);
      v.addEventListener('canplay', onReady);
      v.addEventListener('playing', function () { markVideoLoaded(v); });
    }
    var ds = v.getAttribute('data-src');
    if (!v.getAttribute('src') && ds) {
      v.preload = 'auto';
      v.muted = true;
      v.playsInline = true;
      v.setAttribute('src', ds);
      v.load();
    }
  }
  var loadIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      ensureVideoLoaded(e.target);
      loadIO.unobserve(e.target);
    });
  }, { rootMargin: '600px 0px' });
  var playIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting) {
        v._wantPlay = true;
        ensureVideoLoaded(v);
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      } else {
        v._wantPlay = false;
        v.pause();
      }
    });
  }, { threshold: 0.05 });

  function initLazyVideos() {
    var videos = Array.prototype.slice.call(document.querySelectorAll('video[data-src]'));
    videos.forEach(function (v) {
      if (v._videoBound) return;
      v._videoBound = true;
      v.muted = true;
      v.playsInline = true;
      loadIO.observe(v);
      playIO.observe(v);
    });
  }
  initLazyVideos();

  /* ---------- 自定义光标（等腰三角形 + 跟随小圆 + 手柄按键点击特效） ---------- */
  var cursor = document.querySelector('.cursor');
  var footer = document.querySelector('.site-footer');
  if (cursor && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    /* 1. 36×36 圆角等边三角形主光标（顶角在 (18,0)，三尖端平滑倒角，逆时针旋转 45° 对准左上角） */
    cursor.innerHTML =
      '<div class="cursor__tri">' +
        '<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">' +
          '<path d="M20.25 3.90 L33.75 27.28 Q36 31.18 31.50 31.18 L4.50 31.18 Q0 31.18 2.25 27.28 L15.75 3.90 Q18 0 20.25 3.90 Z" fill="currentColor"/>' +
        '</svg>' +
      '</div>';

    /* 2. 跟随小球（直径 18px，停住时精准藏于等边三角形内切圆正下方） */
    var trail = document.createElement('div');
    trail.className = 'cursor-trail';
    trail.setAttribute('aria-hidden', 'true');
    trail.innerHTML = '<div class="cursor-trail__dot"></div>';
    cursor.parentNode.insertBefore(trail, cursor);

    var hoverSel = 'a, button, input, label, [role="menuitem"]';
    var mx = -100, my = -100;
    var tx = -100, ty = -100;
    var active = false;
    /* 等边三角形内心 (0, 20.785) 逆时针旋转 45° 后的偏移：(+14.7, +14.7) */
    var OFFSET = 14.7;

    function tickTrail() {
      if (active) {
        var targetX = mx + OFFSET;
        var targetY = my + OFFSET;
        var dx = targetX - tx;
        var dy = targetY - ty;
        var dist = Math.hypot(dx, dy);
        if (dist < 0.6) {
          tx = targetX;
          ty = targetY;
          trail.classList.add('is-rest');
        } else {
          tx += dx * 0.075;
          ty += dy * 0.075;
          trail.classList.remove('is-rest');
        }
        trail.style.transform = 'translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0)';
      }
      requestAnimationFrame(tickTrail);
    }
    requestAnimationFrame(tickTrail);

    document.addEventListener('mousemove', function (e) {
      mx = e.clientX;
      my = e.clientY;
      if (!active) {
        tx = mx + OFFSET;
        ty = my + OFFSET;
        active = true;
      }
      cursor.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      cursor.classList.add('is-visible');
      trail.classList.add('is-visible');
      var t = e.target;
      var isHover = !!(t && t.closest && t.closest(hoverSel));
      var cursorZone = t && t.closest ? t.closest('[data-cursor]') : null;
      var isLight = !!(cursorZone && cursorZone.getAttribute('data-cursor') === 'light');
      cursor.classList.toggle('is-hover', isHover);
      cursor.classList.toggle('is-light', isLight);
      trail.classList.toggle('is-light', isLight);
    }, { passive: true });

    document.addEventListener('mouseleave', function () {
      cursor.classList.remove('is-visible', 'is-down');
      trail.classList.remove('is-visible');
      active = false;
    });
    document.addEventListener('mousedown', function () { cursor.classList.add('is-down'); });
    document.addEventListener('mouseup', function () { cursor.classList.remove('is-down'); });
  }

  /* 3. 点击特效：蹦出游戏手柄四键（×、○、□、△） */
  var GLYPHS = [
    /* 叉 × */
    '<svg viewBox="0 0 16 16" fill="none"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    /* 圈 ○ */
    '<svg viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="5.5" stroke="currentColor" stroke-width="2"/></svg>',
    /* 方框 □ */
    '<svg viewBox="0 0 16 16" fill="none"><rect x="2.75" y="2.75" width="10.5" height="10.5" rx="1" stroke="currentColor" stroke-width="2"/></svg>',
    /* 三角 △ */
    '<svg viewBox="0 0 16 16" fill="none"><polygon points="8,2.2 14,13.2 2,13.2" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
  ];
  if (!reduced) {
    document.addEventListener('pointerdown', function (e) {
      if (window.PlaytafaSeasonal && typeof window.PlaytafaSeasonal.onPointerClick === 'function') {
        if (window.PlaytafaSeasonal.onPointerClick(e) === true) return;
      }
      var isLight = !!(e.target && e.target.closest && e.target.closest('[data-cursor="light"]'));
      /* 随机打乱四个符号的初始象限顺序，让每次点击都生动不呆板 */
      var baseAngle = Math.random() * Math.PI * 2;
      GLYPHS.forEach(function (svg, idx) {
        var el = document.createElement('span');
        el.className = 'click-glyph' + (isLight ? ' is-light' : '');
        el.setAttribute('aria-hidden', 'true');
        el.style.left = e.clientX + 'px';
        el.style.top = e.clientY + 'px';
        var angle = baseAngle + idx * (Math.PI / 2) + (Math.random() - 0.5) * 0.55;
        var dist = 30 + Math.random() * 24;
        var dx = Math.cos(angle) * dist;
        var dy = Math.sin(angle) * dist - 10;
        var rot = (Math.random() > 0.5 ? 1 : -1) * (35 + Math.random() * 55);
        el.style.setProperty('--dx', dx.toFixed(1) + 'px');
        el.style.setProperty('--dy', dy.toFixed(1) + 'px');
        el.style.setProperty('--rot', rot.toFixed(0) + 'deg');
        el.innerHTML = svg;
        document.body.appendChild(el);
        el.addEventListener('animationend', function () { el.remove(); }, { once: true });
      });
    }, { passive: true });
  }

  /* ---------- 工作室下拉 ---------- */
  var studioBtn = document.querySelector('.studio__toggle');
  var studioMenu = document.getElementById('studio-menu');
  function setStudio(open) {
    studioBtn.setAttribute('aria-expanded', String(open));
    studioMenu.classList.toggle('is-open', open);
  }
  studioBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    setStudio(studioBtn.getAttribute('aria-expanded') !== 'true');
  });
  studioMenu.addEventListener('click', function () { setStudio(false); });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.studio')) setStudio(false);
  });

  /* ---------- 页脚高度（全端统一 PC 式全宽滚动揭示；离开页脚区立即 display:none 并触发 Safari 底栏重置） ---------- */
  var cachedFooterH = 0;
  var lastMeasuredWinW = window.innerWidth;
  var wasFooterRevealed = false;
  var lastDesiredTheme = '';
  var safariResetTimer = 0;
  function nudgeSafariBottomBar(hex) {
    if (!hex) return;
    document.documentElement.style.backgroundColor = hex;
    document.body.style.backgroundColor = hex;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      // iOS 15-18 / Android / 鸿蒙：微调一次 theme-color 强制刷新系统栏
      var tmp = hex.toLowerCase() === '#ffffff' ? '#fefeff' : '#05071b';
      meta.setAttribute('content', tmp);
      requestAnimationFrame(function () {
        meta.setAttribute('content', hex);
      });
    }
    // iOS 26 Safari（Liquid Glass 忽略 theme-color，仅采样底边 position:fixed 元素）：
    // 在页脚彻底 display:none 后，短暂挂载 2px 页面底色重置条 2 帧并移除，强制清除残余蓝条并恢复原生悬浮毛玻璃
    if (window.innerWidth < 1024) {
      if (safariResetTimer) {
        clearTimeout(safariResetTimer);
        safariResetTimer = 0;
      }
      var shim = document.getElementById('pt-safari-edge-reset');
      if (!shim) {
        shim = document.createElement('div');
        shim.id = 'pt-safari-edge-reset';
        shim.setAttribute('aria-hidden', 'true');
        shim.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:2px;pointer-events:none;z-index:9998;';
        document.body.appendChild(shim);
      }
      shim.style.backgroundColor = hex;
      shim.style.display = 'block';
      safariResetTimer = setTimeout(function () {
        if (shim && shim.parentNode) shim.parentNode.removeChild(shim);
        safariResetTimer = 0;
      }, 90);
    }
  }
  function getCurrentPageThemeColor() {
    if (lastDesiredTheme) return lastDesiredTheme;
    if (document.body.classList.contains('theme-game-detail')) return '#000000';
    if (document.body.classList.contains('theme-films')) return '#b3b3b3';
    if (document.body.classList.contains('theme-news')) return '#ffefe8';
    var hdr = document.querySelector('.site-header');
    if (hdr && hdr.classList.contains('is-over-hero')) {
      return document.body.classList.contains('theme-games') ? '#050814' : '#04061a';
    }
    return '#ffffff';
  }
  function syncFooterRevealVisibility() {
    if (!footer) return;
    if (footerOpen) {
      document.body.classList.remove('is-footer-hidden');
      wasFooterRevealed = true;
      return;
    }
    var fh = cachedFooterH || footer.offsetHeight || 360;
    var distToBottom = Math.max(0, document.documentElement.scrollHeight - (window.scrollY + window.innerHeight));
    var isNearBottom = distToBottom <= (fh + 12);
    document.body.classList.toggle('is-footer-hidden', !isNearBottom);
    if (wasFooterRevealed && !isNearBottom) {
      nudgeSafariBottomBar(getCurrentPageThemeColor());
    }
    wasFooterRevealed = isNearBottom;
  }
  function measure(forceMeasure) {
    if (!footer) return;
    var wasHidden = document.body.classList.contains('is-footer-hidden');
    if (forceMeasure && wasHidden && !footerOpen) {
      document.body.classList.remove('is-footer-hidden');
    }
    var h = footer.offsetHeight;
    if (h > 0) {
      cachedFooterH = h;
      document.documentElement.style.setProperty('--footer-height', h + 'px');
    }
    syncFooterRevealVisibility();
  }
  measure(true);
  if ('ResizeObserver' in window) {
    new ResizeObserver(function () {
      if (footer.offsetHeight > 0) measure(false);
    }).observe(footer);
  }
  window.addEventListener('resize', function () {
    if (Math.abs(window.innerWidth - lastMeasuredWinW) > 1) {
      lastMeasuredWinW = window.innerWidth;
      measure(true);
    } else {
      syncFooterRevealVisibility();
    }
  });
  window.addEventListener('scroll', syncFooterRevealVisibility, { passive: true });

  /* ---------- 联系我们：页脚上滑覆盖（含滚动/外部点击自动收起） ---------- */
  var contactBtn = document.querySelector('.contact-btn');
  var footerOpen = false;
  var legalModalOpen = false;
  var closeLegalModal = function () {};
  var lastScrollY = window.scrollY;
  function setFooter(open) {
    if (open === footerOpen) return;
    footerOpen = open;
    if (contactBtn) contactBtn.setAttribute('aria-pressed', String(open));
    footer.classList.remove('is-opening', 'is-closing');
    void footer.offsetWidth;
    if (open) {
      lastScrollY = window.scrollY;
      document.body.classList.remove('is-footer-hidden');
      footer.classList.add('is-raised', 'is-opening');
    } else {
      footer.classList.add('is-closing');
      if (burger && !mnav.classList.contains('is-open')) {
        burger.setAttribute('aria-expanded', 'false');
        burger.setAttribute('aria-label', '打开导航菜单');
      }
      var finishFooterClose = function () {
        if (!footerOpen) {
          footer.classList.remove('is-raised', 'is-closing');
          syncFooterRevealVisibility();
          nudgeSafariBottomBar(getCurrentPageThemeColor());
        }
      };
      footer.addEventListener('animationend', function done() {
        footer.removeEventListener('animationend', done);
        finishFooterClose();
      });
      setTimeout(finishFooterClose, 320);
    }
  }
  if (contactBtn) {
    contactBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      setStudio(false);
      setFooter(!footerOpen);
    });
  }
  /* 往上滚动或点击页脚以外区域时自动收起覆盖层 */
  window.addEventListener('scroll', function () {
    var y = window.scrollY;
    if (footerOpen && !legalModalOpen && y < lastScrollY - 2) {
      setFooter(false);
    }
    lastScrollY = y;
  }, { passive: true });
  window.addEventListener('wheel', function (e) {
    if (footerOpen && !legalModalOpen && e.deltaY < 0) {
      setFooter(false);
    }
  }, { passive: true });
  var touchStartY = 0;
  window.addEventListener('touchstart', function (e) {
    if (e.touches && e.touches.length) touchStartY = e.touches[0].clientY;
  }, { passive: true });
  window.addEventListener('touchmove', function (e) {
    if (footerOpen && !legalModalOpen && e.touches && e.touches.length && e.touches[0].clientY - touchStartY > 12) {
      setFooter(false);
      if (burger) burger.setAttribute('aria-expanded', 'false');
    }
  }, { passive: true });
  document.addEventListener('click', function (e) {
    if (footerOpen && !legalModalOpen && !e.target.closest('.site-footer') && !e.target.closest('.contact-btn') && !e.target.closest('.mobile-contact') && !e.target.closest('.burger') && !e.target.closest('.legal-modal')) {
      setFooter(false);
    }
  });

  /* ---------- 移动端半屏磨砂玻璃侧边抽屉菜单 ---------- */
  var burger = document.querySelector('.burger');
  var mnav = document.getElementById('mobile-nav');
  var mnavBackdrop = null;
  if (mnav && mnav.parentNode) {
    mnavBackdrop = document.createElement('div');
    mnavBackdrop.className = 'mobile-nav-backdrop';
    mnavBackdrop.setAttribute('aria-hidden', 'true');
    mnav.parentNode.insertBefore(mnavBackdrop, mnav);

    // 抽屉内置右上角关闭按钮（任意滚动位置都清晰可点）
    if (!mnav.querySelector('.mobile-nav__top')) {
      var topRow = document.createElement('div');
      topRow.className = 'mobile-nav__top';
      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'mobile-nav__close';
      closeBtn.setAttribute('aria-label', '关闭导航菜单');
      closeBtn.textContent = '✕';
      closeBtn.addEventListener('click', function () { setMenu(false); });
      topRow.appendChild(closeBtn);
      mnav.insertBefore(topRow, mnav.firstChild);
    }

    // 自动高亮当前页面对应的导航项
    var curFile = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
    Array.prototype.slice.call(mnav.querySelectorAll('a[href]')).forEach(function (a) {
      var hrefFile = String(a.getAttribute('href') || '').split('?')[0].split('#')[0].toLowerCase();
      var isCur = hrefFile === curFile ||
        (curFile === '' && hrefFile === 'index.html') ||
        (curFile === 'game.html' && hrefFile === 'games.html') ||
        (curFile === 'article.html' && hrefFile === 'news.html') ||
        (curFile === 'person.html' && hrefFile === 'people.html');
      if (isCur) a.classList.add('is-active');
    });
  }
  function syncMobileNavGlassTone() {
    if (!mnav) return;
    var hdr = document.querySelector('.site-header');
    var useDarkGlass = document.body.classList.contains('theme-game-detail') ||
      Boolean(hdr && hdr.classList.contains('is-over-hero'));
    mnav.classList.toggle('is-dark-glass', useDarkGlass);
  }
  var mnavCloseTimer = 0;
  function setMenu(open) {
    if (!burger || !mnav) return;
    if (mnavCloseTimer) {
      clearTimeout(mnavCloseTimer);
      mnavCloseTimer = 0;
    }
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
    mnav.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('is-mobile-nav-open', open);
    if (open) {
      syncMobileNavGlassTone();
      mnav.classList.add('is-mounted');
      if (mnavBackdrop) mnavBackdrop.classList.add('is-mounted');
      void mnav.offsetWidth;
      mnav.classList.add('is-open');
      if (mnavBackdrop) mnavBackdrop.classList.add('is-open');
    } else {
      mnav.classList.remove('is-open');
      if (mnavBackdrop) mnavBackdrop.classList.remove('is-open');
      // 动画结束后切回 display:none，彻底避免 iOS 26 Safari 采样已关闭的固定遮罩层
      mnavCloseTimer = setTimeout(function () {
        if (!mnav.classList.contains('is-open')) {
          mnav.classList.remove('is-mounted');
          if (mnavBackdrop) mnavBackdrop.classList.remove('is-mounted');
        }
        mnavCloseTimer = 0;
      }, 340);
    }
  }
  if (burger) {
    burger.addEventListener('click', function () {
      if (footerOpen) { setFooter(false); burger.setAttribute('aria-expanded', 'false'); return; }
      setMenu(burger.getAttribute('aria-expanded') !== 'true');
    });
  }
  if (mnavBackdrop) {
    mnavBackdrop.addEventListener('click', function () { setMenu(false); });
  }
  if (mnav) {
    mnav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  }
  var mobileContactBtn = document.querySelector('.mobile-contact');
  if (mobileContactBtn) {
    mobileContactBtn.addEventListener('click', function () {
      setMenu(false);
      setFooter(true);
      if (burger) burger.setAttribute('aria-expanded', 'true');
    });
  }

  /* 动态同步 html/body 背景色与 theme-color，彻底消除 iOS/Android/鸿蒙 顶栏与底栏色块 */
  function syncThemeColor(hex) {
    if (!hex) return;
    lastDesiredTheme = hex;
    document.documentElement.style.backgroundColor = hex;
    document.body.style.backgroundColor = hex;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta && meta.getAttribute('content') !== hex) {
      meta.setAttribute('content', hex);
    }
  }
  syncThemeColor(getCurrentPageThemeColor());

  /* 为全站所有无控制条的装饰背景视频统一注入防劫持属性（防止微信 X5 / 夸克 / UC / 华为 / 小米等浏览器弹出原生播放器或视频浮条） */
  function hardenAmbientVideos(root) {
    var scope = root || document;
    Array.prototype.slice.call(scope.querySelectorAll('video:not([controls])')).forEach(function (v) {
      v.muted = true;
      v.playsInline = true;
      v.setAttribute('playsinline', '');
      v.setAttribute('webkit-playsinline', '');
      v.setAttribute('x5-playsinline', 'true');
      v.setAttribute('x5-video-player-type', 'h5-page');
      v.setAttribute('disablepictureinpicture', '');
      v.setAttribute('disableremoteplayback', '');
      v.setAttribute('controlslist', 'nodownload nofullscreen noremoteplayback');
    });
  }
  hardenAmbientVideos(document);

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (legalModalOpen) {
      closeLegalModal();
      return;
    }
    setStudio(false); setFooter(false); setMenu(false);
  });

  /* ---------- 页脚字标：手柄四键（× ○ □ △）精准贴合字形引力物理 ---------- */
  var wordmark = document.querySelector('.wordmark');
  var glyphs = Array.prototype.slice.call(document.querySelectorAll('.wm'));
  if (!reduced && wordmark && glyphs.length === 8) {
    /* 四个圆角手柄按键（重心严格居中于 14,14，精确贴合半径消除一切空气缝隙） */
    var PAD_DEFS = [
      {
        /* 叉 ×：圆端交叉，两脚稳稳踩在笔画上（90°对称） */
        svg: '<svg viewBox="0 0 28 28" fill="none" aria-hidden="true"><path d="M7.6 7.6L20.4 20.4M20.4 7.6L7.6 20.4" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg>',
        rRatio: 0.26,
        snapStep: 90,
        roll: false
      },
      {
        /* 圈 ○：真纯滚动 */
        svg: '<svg viewBox="0 0 28 28" fill="none" aria-hidden="true"><circle cx="14" cy="14" r="8.2" stroke="currentColor" stroke-width="3.2"/></svg>',
        rRatio: 0.32,
        snapStep: 0,
        roll: true
      },
      {
        /* 方框 □：圆角倒角，平底贴合笔画（90°对称） */
        svg: '<svg viewBox="0 0 28 28" fill="none" aria-hidden="true"><rect x="5.8" y="5.8" width="16.4" height="16.4" rx="4" stroke="currentColor" stroke-width="3.2"/></svg>',
        rRatio: 0.32,
        snapStep: 90,
        roll: false
      },
      {
        /* 三角 △：三尖端圆角倒角，重心在 (14,14)，平底稳稳贴合（120°对称） */
        svg: '<svg viewBox="0 0 28 28" fill="none" aria-hidden="true"><path d="M16.1 8.4 L22.1 18.8 Q23.5 21.2 20.7 21.2 L7.3 21.2 Q4.5 21.2 5.9 18.8 L11.9 8.4 Q14 4.8 16.1 8.4 Z" stroke="currentColor" stroke-width="3.1" stroke-linejoin="round"/></svg>',
        rRatio: 0.275,
        snapStep: 120,
        roll: false
      }
    ];

    var stage = document.createElement('div');
    stage.className = 'wm-stage';
    stage.setAttribute('aria-hidden', 'true');
    wordmark.appendChild(stage);

    /* 每个字母的独立弹簧微反馈 */
    var springs = glyphs.map(function () {
      return { y: 0, vy: 0, r: 0, vr: 0 };
    });

    /* 离屏像素轮廓采样表：每个水平像素 x 对应真实的字母顶面 y、中层台面 y、表面倾角与所属字母索引 */
    var W = 1200, H = 280, BASE_Y = 240, ICON_SIZE = 32;
    var SAMPLE_STEP = 2;
    var cols = 0;
    var topSurf = null;
    var midSurf = null;
    var surfSlope = null;
    var surfOwner = null;
    var letterTargets = [];

    var offCanvas = document.createElement('canvas');
    var offCtx = offCanvas.getContext('2d', { willReadFrequently: true });

    var bodies = PAD_DEFS.map(function (def, i) {
      var el = document.createElement('div');
      el.className = 'wm-btn';
      el.innerHTML = def.svg;
      stage.appendChild(el);
      return {
        el: el,
        def: def,
        r: 10,
        x: 0, y: 0,
        vx: 0, vy: 0,
        angle: 0,
        omega: 0,
        restTimer: 0.25 + i * 0.65,
        sq: 1,
        resting: false,
        owner: i * 2
      };
    });

    function measureWordmark() {
      var wr = wordmark.getBoundingClientRect();
      if (!wr.width || !wr.height) return;
      W = Math.round(wr.width);
      H = Math.round(wr.height);

      var cs = window.getComputedStyle(wordmark);
      var fontSize = parseFloat(cs.fontSize) || 180;
      ICON_SIZE = Math.max(18, Math.min(40, fontSize * 0.145));

      var fontSpec = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      offCtx.font = fontSpec;
      var mP = offCtx.measureText('P');
      var er0 = glyphs[0].getBoundingClientRect();
      /* 通过 CSS 行盒半行距公式，精确推算 DOM 中 0px 误差的真实 alphabetic baseline */
      if (typeof mP.fontBoundingBoxAscent === 'number' && typeof mP.fontBoundingBoxDescent === 'number') {
        var contentH = mP.fontBoundingBoxAscent + mP.fontBoundingBoxDescent;
        BASE_Y = (er0.top - wr.top) + (er0.height - contentH) * 0.5 + mP.fontBoundingBoxAscent;
      } else {
        BASE_Y = (er0.top - wr.top) + er0.height * 0.84;
      }

      /* 将 8 个真实字母按 DOM 水平中心精确绘制到离屏 Canvas 上，像素级扫描笔画表面 */
      var cw = Math.max(1, Math.ceil(W / SAMPLE_STEP));
      var ch = Math.max(1, Math.ceil(H / SAMPLE_STEP));
      offCanvas.width = cw;
      offCanvas.height = ch;
      offCtx.clearRect(0, 0, cw, ch);
      offCtx.save();
      offCtx.scale(1 / SAMPLE_STEP, 1 / SAMPLE_STEP);
      offCtx.fillStyle = '#ffffff';
      offCtx.font = fontSpec;
      offCtx.textBaseline = 'alphabetic';
      offCtx.textAlign = 'center';

      var rects = glyphs.map(function (el) {
        var r = el.getBoundingClientRect();
        return {
          left: r.left - wr.left,
          right: r.right - wr.left,
          cx: (r.left + r.right) * 0.5 - wr.left,
          ch: el.textContent
        };
      });

      rects.forEach(function (g) {
        offCtx.fillText(g.ch, g.cx, BASE_Y);
      });
      offCtx.restore();

      var data = offCtx.getImageData(0, 0, cw, ch).data;
      cols = cw;
      topSurf = new Float32Array(cw);
      midSurf = new Float32Array(cw);
      surfSlope = new Float32Array(cw);
      surfOwner = new Int8Array(cw);

      for (var c = 0; c < cw; c++) {
        topSurf[c] = -1;
        midSurf[c] = -1;
        surfOwner[c] = -1;
        var wx = c * SAMPLE_STEP;
        for (var li = 0; li < rects.length; li++) {
          if (wx >= rects[li].left - 4 && wx <= rects[li].right + 4) {
            surfOwner[c] = li;
            break;
          }
        }
        var state = 0;
        var gapRows = 0;
        for (var row = 0; row < ch; row++) {
          var alpha = data[(row * cw + c) * 4 + 3];
          var solid = alpha > 128;
          if (state === 0) {
            if (solid) {
              topSurf[c] = row * SAMPLE_STEP;
              state = 1;
            }
          } else if (state === 1) {
            if (!solid) { state = 2; gapRows = 1; }
          } else if (state === 2) {
            if (!solid) {
              gapRows++;
            } else if (gapRows * SAMPLE_STEP >= ICON_SIZE * 0.85) {
              midSurf[c] = row * SAMPLE_STEP;
              state = 3;
              break;
            } else {
              state = 1;
            }
          }
        }
      }

      /* 计算每列的真实局部斜率 dy/dx */
      for (var c2 = 0; c2 < cw; c2++) {
        if (topSurf[c2] < 0) { surfSlope[c2] = 0; continue; }
        var lIdx = Math.max(0, c2 - 3);
        var rIdx = Math.min(cw - 1, c2 + 3);
        while (lIdx < c2 && topSurf[lIdx] < 0) lIdx++;
        while (rIdx > c2 && topSurf[rIdx] < 0) rIdx--;
        if (rIdx > lIdx) {
          var sl = (topSurf[rIdx] - topSurf[lIdx]) / ((rIdx - lIdx) * SAMPLE_STEP);
          surfSlope[c2] = Math.max(-1.6, Math.min(1.6, sl));
        } else {
          surfSlope[c2] = 0;
        }
      }

      /* 为每个字母提取稳稳能坐落的真实接触点 */
      letterTargets = [];
      for (var gi = 0; gi < rects.length; gi++) {
        var pts = [];
        var cStart = Math.max(0, Math.floor(rects[gi].left / SAMPLE_STEP));
        var cEnd = Math.min(cw - 1, Math.ceil(rects[gi].right / SAMPLE_STEP));
        for (var cc = cStart + 2; cc <= cEnd - 2; cc++) {
          if (topSurf[cc] > 0 && topSurf[cc - 1] > 0 && topSurf[cc + 1] > 0) {
            pts.push({ x: cc * SAMPLE_STEP, y: topSurf[cc], slope: surfSlope[cc], owner: gi });
          }
        }
        if (pts.length) {
          if (gi === 0) {
            /* P 顶部平直圆肩 */
            letterTargets.push(pts[Math.floor(pts.length * 0.35)]);
          } else if (gi === 4) {
            /* T 宽横梁：左中右三个极稳的平顶落点 */
            letterTargets.push(pts[Math.floor(pts.length * 0.25)]);
            letterTargets.push(pts[Math.floor(pts.length * 0.5)]);
            letterTargets.push(pts[Math.floor(pts.length * 0.75)]);
          } else if (gi === 5 || gi === 7) {
            /* A：挑山坡上偏顶处，落下后会沿着 A 的真实斜边顺滑滚下！ */
            letterTargets.push(pts[Math.floor(pts.length * 0.42)]);
            letterTargets.push(pts[Math.floor(pts.length * 0.58)]);
          } else if (gi === 6) {
            /* F 顶横梁 */
            letterTargets.push(pts[Math.floor(pts.length * 0.48)]);
          } else {
            letterTargets.push(pts[Math.floor(pts.length * 0.5)]);
          }
        }
      }

      bodies.forEach(function (b) {
        b.r = ICON_SIZE * b.def.rRatio;
        b.el.style.width = ICON_SIZE + 'px';
        b.el.style.height = ICON_SIZE + 'px';
      });
    }

    function querySurface(x, prevY, currY, r) {
      if (!topSurf || !cols) return null;
      var c = Math.round(x / SAMPLE_STEP);
      if (c < 0 || c >= cols) return null;

      /* 取按键底边中心极窄窗口内的真实支撑点，避免被相邻更高像素提前抬高 */
      var span = Math.max(1, Math.round((r * 0.28) / SAMPLE_STEP));
      var bestTop = -1;
      var bestCol = c;
      for (var dc = -span; dc <= span; dc++) {
        var ci = c + dc;
        if (ci < 0 || ci >= cols) continue;
        var ty = topSurf[ci];
        if (ty > 0 && (bestTop < 0 || ty < bestTop)) {
          bestTop = ty;
          bestCol = ci;
        }
      }

      if (bestTop > 0 && prevY + r <= bestTop + 14 && currY + r >= bestTop - 0.5) {
        return { y: bestTop, slope: surfSlope[bestCol], owner: surfOwner[bestCol] };
      }

      var my = midSurf[c];
      if (my > 0 && prevY + r <= my + 10 && currY + r >= my - 0.5) {
        return { y: my, slope: 0, owner: surfOwner[c] };
      }

      return null;
    }

    function nudgeLetter(idx, impactVy, hitX) {
      if (idx < 0 || idx >= springs.length) return;
      var sp = springs[idx];
      var el = glyphs[idx];
      var wr = wordmark.getBoundingClientRect();
      var er = el.getBoundingClientRect();
      var cx = (er.left + er.right) * 0.5 - wr.left;
      var hw = Math.max(er.width * 0.5, 1);
      var strength = Math.min(1, Math.abs(impactVy) / 520);
      sp.vy += 42 * strength;
      var off = Math.max(-1, Math.min(1, (hitX - cx) / hw));
      sp.vr += off * (idx === 1 ? 34 : 13) * strength;
    }

    function placeOnLetters() {
      measureWordmark();
      if (!letterTargets.length) return;
      /* 按字母顺序挑 P(0)、a(2)、T(4)、F(6) 四个稳妥的字母顶面，开场严丝合缝贴合！ */
      var byOwner = function (o) {
        for (var i = 0; i < letterTargets.length; i++) {
          if (letterTargets[i].owner === o) return letterTargets[i];
        }
        return letterTargets[0];
      };
      var picks = [byOwner(0), byOwner(2), byOwner(4), byOwner(6)];
      bodies.forEach(function (b, i) {
        var pt = picks[i] || letterTargets[0];
        b.x = pt.x;
        b.y = pt.y - b.r + 1.2;
        b.vx = 0;
        b.vy = 0;
        b.angle = Math.atan(pt.slope) * (180 / Math.PI);
        b.omega = 0;
        b.resting = true;
        b.restTimer = 0.25 + i * 0.65;
      });
    }

    placeOnLetters();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        placeOnLetters();
      });
    }
    if ('ResizeObserver' in window) {
      new ResizeObserver(measureWordmark).observe(wordmark);
    }
    window.addEventListener('resize', measureWordmark);

    /* 鼠标移入字标区：轻拨互动 */
    var ptr = { x: -999, y: -999, vx: 0, vy: 0, inside: false };
    wordmark.addEventListener('mousemove', function (e) {
      var wr = wordmark.getBoundingClientRect();
      var nx = e.clientX - wr.left;
      var ny = e.clientY - wr.top;
      ptr.vx = (nx - ptr.x) * 18;
      ptr.vy = (ny - ptr.y) * 18;
      ptr.x = nx;
      ptr.y = ny;
      ptr.inside = true;
    }, { passive: true });
    wordmark.addEventListener('mouseleave', function () { ptr.inside = false; });

    function isFooterVisible() {
      if (footerOpen) return true;
      var docH = document.documentElement.scrollHeight;
      var winH = window.innerHeight;
      return window.scrollY + winH >= docH - footer.offsetHeight - 80;
    }

    function snapAngle(angle, step, surfaceDeg, dt) {
      if (!step) return angle;
      var nearest = Math.round((angle - surfaceDeg) / step) * step + surfaceDeg;
      return angle + (nearest - angle) * Math.min(1, dt * 18);
    }

    var prevTime = performance.now();
    function stepPhysics(now) {
      var dt = Math.min(0.032, (now - prevTime) / 1000);
      prevTime = now;

      if (isFooterVisible() && topSurf && letterTargets.length) {
        var gravity = Math.max(660, H * 3.2);

        for (var i = 0; i < bodies.length; i++) {
          var b = bodies[i];
          var prevY = b.y;

          /* 鼠标轻拨 */
          if (ptr.inside) {
            var mdx = b.x - ptr.x;
            var mdy = b.y - ptr.y;
            var mdist = Math.hypot(mdx, mdy);
            var reach = ICON_SIZE * 2.3;
            if (mdist > 1 && mdist < reach) {
              var force = (1 - mdist / reach) * 680 * dt;
              b.vx += (mdx / mdist) * force + ptr.vx * 0.05 * dt;
              b.vy += (mdy / mdist) * force - 260 * dt;
              b.omega += (mdx > 0 ? 1 : -1) * 240 * dt;
              b.resting = false;
              b.restTimer = 0.8;
            }
          }

          b.vy += gravity * dt;
          b.vx *= Math.pow(0.994, dt * 60);
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.angle += b.omega * dt;
          b.sq += (1 - b.sq) * Math.min(1, dt * 14);

          var supported = false;
          var surfDeg = 0;

          /* 1. 像素级真实字母表面碰撞 */
          var hit = querySurface(b.x, prevY, b.y, b.r);
          if (hit && b.vy >= 0) {
            /* 1.2px 视觉咬合，确保按键底边实打实压在白色字母笔画上，零浮空感 */
            b.y = hit.y - b.r + 1.2;
            surfDeg = Math.atan(hit.slope) * (180 / Math.PI);
            if (b.vy > 85) {
              nudgeLetter(hit.owner, b.vy, b.x);
              if (window.PlaytafaSeasonal && typeof window.PlaytafaSeasonal.onWordmarkImpact === 'function') {
                window.PlaytafaSeasonal.onWordmarkImpact(b.x, hit.y, b.vy, b.vx, b.r, 'land');
              }
              b.sq = 0.85;
              b.vy = -b.vy * 0.5;
              b.vx += hit.slope * 175;
              b.vx *= 0.86;
              b.omega = b.def.roll ? (b.vx / b.r) * (180 / Math.PI) : (b.vx * 1.4);
            } else {
              b.vy = 0;
              if (Math.abs(b.vx) > 26 && window.PlaytafaSeasonal && typeof window.PlaytafaSeasonal.onWordmarkImpact === 'function') {
                window.PlaytafaSeasonal.onWordmarkImpact(b.x, hit.y, 45, b.vx, b.r, 'slide');
              }
              if (Math.abs(hit.slope) > 0.14) {
                b.vx += hit.slope * gravity * 0.58 * dt;
                b.vx *= Math.pow(0.96, dt * 60);
              } else {
                b.vx *= Math.pow(0.84, dt * 60);
                if (Math.abs(b.vx) < 8) b.vx = 0;
              }
              if (b.def.roll) {
                b.omega = (b.vx / Math.max(b.r, 1)) * (180 / Math.PI);
              } else {
                b.omega *= Math.pow(0.74, dt * 60);
                b.angle = snapAngle(b.angle, b.def.snapStep, surfDeg, dt);
              }
              supported = true;
            }
          }

          /* 2. 底部基线（字母站立的同一条水平线） */
          if (!supported && b.y + b.r >= BASE_Y) {
            b.y = BASE_Y - b.r + 1.0;
            if (b.vy > 85) {
              b.sq = 0.84;
              b.vy = -b.vy * 0.52;
              b.vx *= 0.88;
              b.omega = b.def.roll ? (b.vx / b.r) * (180 / Math.PI) : (b.vx * 1.4);
            } else {
              b.vy = 0;
              b.vx *= Math.pow(0.86, dt * 60);
              if (Math.abs(b.vx) < 8) b.vx = 0;
              if (b.def.roll) {
                b.omega = (b.vx / Math.max(b.r, 1)) * (180 / Math.PI);
              } else {
                b.omega *= Math.pow(0.74, dt * 60);
                b.angle = snapAngle(b.angle, b.def.snapStep, 0, dt);
              }
              supported = true;
            }
          }

          /* 边界约束 */
          if (b.y - b.r < 2) {
            b.y = b.r + 2;
            if (b.vy < 0) b.vy = -b.vy * 0.4;
          }
          if (b.x - b.r < 0) {
            b.x = b.r;
            b.vx = Math.abs(b.vx) * 0.7;
          } else if (b.x + b.r > W) {
            b.x = W - b.r;
            b.vx = -Math.abs(b.vx) * 0.7;
          }

          b.resting = supported && Math.abs(b.vx) < 16;

          /* 停稳在字母上小憩后，精确反算抛物线，优雅跃向另一个字母的真实表面！ */
          if (b.resting) {
            b.restTimer -= dt;
            if (b.restTimer <= 0.16 && b.restTimer > 0) {
              b.sq = 0.85;
            }
            if (b.restTimer <= 0) {
              var candidates = letterTargets.filter(function (pt) {
                return Math.abs(pt.x - b.x) > ICON_SIZE * 2.5;
              });
              var tgt = (candidates.length ? candidates : letterTargets)[Math.floor(Math.random() * (candidates.length || letterTargets.length))];

              var y0 = b.y;
              var y1 = tgt.y - b.r + 1.2;
              var apexY = Math.max(b.r + 6, Math.min(y0, y1) - H * (0.2 + Math.random() * 0.16));
              var hUp = Math.max(18, y0 - apexY);
              var hDown = Math.max(12, y1 - apexY);
              var vUp = Math.sqrt(2 * gravity * hUp);
              var tUp = vUp / gravity;
              var tDown = Math.sqrt(2 * hDown / gravity);
              var totalT = Math.max(0.32, tUp + tDown);

              b.vx = (tgt.x - b.x) / totalT;
              b.vy = -vUp;
              if (window.PlaytafaSeasonal && typeof window.PlaytafaSeasonal.onWordmarkImpact === 'function') {
                window.PlaytafaSeasonal.onWordmarkImpact(b.x, b.y + b.r, vUp * 0.5, b.vx, b.r, 'jump');
              }
              var spinDir = b.vx >= 0 ? 1 : -1;
              b.omega = spinDir * (b.def.snapStep ? (b.def.snapStep * 2 / totalT) : (260 + Math.random() * 140));
              b.sq = 1.14;
              b.resting = false;
              b.restTimer = 1.1 + Math.random() * 1.7;
            }
          }
        }

        /* 按键间轻柔弹性碰撞 */
        for (var a = 0; a < bodies.length; a++) {
          for (var c = a + 1; c < bodies.length; c++) {
            var b1 = bodies[a], b2 = bodies[c];
            var minD = (b1.r + b2.r) * 1.05;
            var dx = b2.x - b1.x;
            var dy = b2.y - b1.y;
            var dist = Math.hypot(dx, dy);
            if (dist > 0.01 && dist < minD) {
              var nx = dx / dist, ny = dy / dist;
              var ov = (minD - dist) * 0.5;
              b1.x -= nx * ov; b1.y -= ny * ov;
              b2.x += nx * ov; b2.y += ny * ov;
              var vn = (b2.vx - b1.vx) * nx + (b2.vy - b1.vy) * ny;
              if (vn < 0) {
                var imp = -0.75 * vn;
                b1.vx -= imp * nx; b1.vy -= imp * ny;
                b2.vx += imp * nx; b2.vy += imp * ny;
              }
            }
          }
        }

        /* 渲染四个手柄按键 */
        var halfEl = ICON_SIZE * 0.5;
        for (var k = 0; k < bodies.length; k++) {
          var bd = bodies[k];
          var sx = 2 - bd.sq;
          bd.el.style.transform =
            'translate3d(' + (bd.x - halfEl).toFixed(1) + 'px,' + (bd.y - halfEl).toFixed(1) + 'px,0) ' +
            'rotate(' + bd.angle.toFixed(1) + 'deg) ' +
            'scale(' + sx.toFixed(3) + ',' + bd.sq.toFixed(3) + ')';
        }

        /* 渲染 8 个字母弹簧回弹 */
        for (var s = 0; s < springs.length; s++) {
          var sp = springs[s];
          sp.vy += (-180 * sp.y - 15 * sp.vy) * dt;
          sp.y += sp.vy * dt;
          sp.vr += (-150 * sp.r - 12 * sp.vr) * dt;
          sp.r += sp.vr * dt;
          if (Math.abs(sp.y) > 0.05 || Math.abs(sp.r) > 0.05) {
            glyphs[s].style.transform =
              'translate3d(0,' + sp.y.toFixed(2) + 'px,0) rotate(' + sp.r.toFixed(2) + 'deg)';
          } else if (glyphs[s].style.transform) {
            glyphs[s].style.transform = '';
          }
        }
      }

      requestAnimationFrame(stepPhysics);
    }
    requestAnimationFrame(stepPhysics);
  }

  /* ---------- 订阅表单（接入 /api/subscribe 持久化与可选邮件提醒） ---------- */
  var form = document.querySelector('.newsletter');
  var status = document.querySelector('.status');
  if (form && status) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = form.querySelector('input[type="email"]');
      var submitBtn = form.querySelector('button[type="submit"]');
      var email = input ? input.value.trim() : '';
      if (!email) return;

      if (window.location.protocol === 'file:') {
        status.textContent = '感谢订阅！本地离线预览模式下暂不提交服务器。';
        form.reset();
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      status.textContent = '正在提交...';

      fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email,
          page: window.location.pathname || '/'
        })
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (json) {
            if (!res.ok) throw new Error(json.error || '提交失败，请稍后重试');
            return json;
          });
        })
        .then(function (json) {
          status.textContent = json.message || '感谢订阅！我们已记录你的邮箱。';
          form.reset();
        })
        .catch(function (err) {
          status.textContent = err.message || '网络异常，请稍后再试。';
        })
        .finally(function () {
          if (submitBtn) submitBtn.disabled = false;
        });
    });
  }

  /* 年份 */
  var y = document.querySelector('.year');
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- 首页主打游戏轮播 Banner & 导航通透切换 ---------- */
  var heroBanner = document.querySelector('.hero-banner');
  var siteHeader = document.querySelector('.site-header');
  var refreshHeroBanner = function () {};
  if (heroBanner) {
    var slides = [];
    var dots = [];
    var counter = heroBanner.querySelector('.hero-counter');
    var prevBtn = heroBanner.querySelector('.hero-prev');
    var nextBtn = heroBanner.querySelector('.hero-next');
    var cur = 0;
    var timer = null;
    var DURATION = 6000;

    var isOverHero = null;
    function isHeroHidden() {
      return heroBanner.hidden || heroBanner.classList.contains('is-home-hidden');
    }
    function updateHeaderTone() {
      if (!siteHeader) return;
      if (isHeroHidden()) {
        if (isOverHero !== false) {
          isOverHero = false;
          siteHeader.classList.remove('is-over-hero');
          syncThemeColor('#ffffff');
        }
        return;
      }
      var rect = heroBanner.getBoundingClientRect();
      var next = isOverHero === null
        ? rect.bottom > 56
        : (isOverHero ? rect.bottom > 50 : rect.bottom >= 64);
      if (next !== isOverHero) {
        isOverHero = next;
        siteHeader.classList.toggle('is-over-hero', next);
        syncThemeColor(next ? '#04061a' : '#ffffff');
      }
    }
    updateHeaderTone();
    if (siteHeader) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          siteHeader.classList.add('has-tone-transition');
        });
      });
    }
    window.addEventListener('scroll', updateHeaderTone, { passive: true });
    window.addEventListener('resize', updateHeaderTone);

    function isPreloading() {
      return document.body.classList.contains('is-preloading');
    }

    /* 将首页轮播背景视频渲染至 Canvas，避免移动端浏览器（夸克/UC/华为/Safari等）将其识别劫持为视频播放器 */
    var heroRaf = 0;
    var heroInView = true;
    if ('IntersectionObserver' in window) {
      var heroVisIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (ent) {
          heroInView = ent.isIntersecting;
          if (heroInView) startHeroCanvasLoop();
        });
      }, { threshold: 0.02 });
      heroVisIO.observe(heroBanner);
    }

    function drawHeroCanvasFrame() {
      heroRaf = 0;
      if (document.hidden || !heroInView || isHeroHidden() || isPreloading()) return;
      var activeSlide = slides[cur];
      if (!activeSlide) return;
      var v = activeSlide.querySelector('video.hero-video-src');
      var cvs = activeSlide.querySelector('canvas.hero-canvas');
      if (v && cvs) {
        if (v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0 && !v.paused) {
          var rect = cvs.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            var tw = Math.round(rect.width * dpr);
            var th = Math.round(rect.height * dpr);
            if (cvs.width !== tw || cvs.height !== th) {
              cvs.width = tw;
              cvs.height = th;
            }
            var ctx = cvs.getContext('2d');
            if (ctx) {
              var vw = v.videoWidth;
              var vh = v.videoHeight;
              var scale = Math.max(tw / vw, th / vh);
              var dw = vw * scale;
              var dh = vh * scale;
              var dx = (tw - dw) * 0.5;
              var dy = (th - dh) * 0.5;
              try {
                ctx.drawImage(v, dx, dy, dw, dh);
                if (!cvs.classList.contains('is-playing')) {
                  cvs.classList.add('is-playing');
                }
              } catch (_) {}
            }
          }
        }
        heroRaf = requestAnimationFrame(drawHeroCanvasFrame);
      }
    }

    function startHeroCanvasLoop() {
      if (heroRaf) return;
      if (document.hidden || !heroInView || isHeroHidden() || isPreloading()) return;
      heroRaf = requestAnimationFrame(drawHeroCanvasFrame);
    }

    function stopHeroCanvasLoop() {
      if (heroRaf) {
        cancelAnimationFrame(heroRaf);
        heroRaf = 0;
      }
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopHeroCanvasLoop();
      else startHeroCanvasLoop();
    });

    function goSlide(idx) {
      if (!slides.length) return;
      cur = (idx + slides.length) % slides.length;
      var holdForLoader = isPreloading();
      slides.forEach(function (sl, i) {
        var active = i === cur;
        sl.classList.toggle('is-active', active);
        var v = sl.querySelector('video');
        if (v) {
          v.muted = true;
          v.playsInline = true;
          if (active) {
            if (!v.src && v.getAttribute('data-src')) {
              v.src = v.getAttribute('data-src');
              v.load();
            }
            if (holdForLoader) {
              v.pause();
              try { v.currentTime = 0; } catch (_) {}
            } else {
              var p = v.play();
              if (p && p.catch) p.catch(function () {});
            }
          } else {
            v.pause();
          }
        }
      });
      if (!holdForLoader) startHeroCanvasLoop();
      dots.forEach(function (d, i) {
        d.classList.remove('is-active');
        void d.offsetWidth;
        var active = i === cur;
        d.classList.toggle('is-active', active);
        d.setAttribute('aria-selected', String(active));
      });
      if (counter) {
        var curStr = (cur + 1) < 10 ? '0' + (cur + 1) : String(cur + 1);
        var totStr = slides.length < 10 ? '0' + slides.length : String(slides.length);
        counter.textContent = curStr + ' / ' + totStr;
      }
      resetTimer();
    }

    function resetTimer() {
      if (timer) clearTimeout(timer);
      if (reduced || slides.length <= 1 || isPreloading()) return;
      timer = setTimeout(function () { goSlide(cur + 1); }, DURATION);
    }

    if (prevBtn) prevBtn.addEventListener('click', function () { goSlide(cur - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goSlide(cur + 1); });

    refreshHeroBanner = function () {
      if (isHeroHidden()) {
        if (timer) clearTimeout(timer);
        Array.prototype.slice.call(heroBanner.querySelectorAll('video')).forEach(function (v) {
          try { v.pause(); } catch (_) {}
        });
        updateHeaderTone();
        return;
      }
      slides = Array.prototype.slice.call(heroBanner.querySelectorAll('.hero-slide'));
      dots = Array.prototype.slice.call(heroBanner.querySelectorAll('.hero-dot'));
      counter = heroBanner.querySelector('.hero-counter');
      cur = 0;
      dots.forEach(function (d, i) {
        d.addEventListener('click', function () { goSlide(i); });
      });
      if (slides.length) goSlide(0);
      updateHeaderTone();
    };
    refreshHeroBanner();

    /* 开场加载动画结束后，从第 1 个 Banner 的 0 秒重新开始播放视频与 6 秒进度条 */
    window.addEventListener('playtafa:loader-done', function () {
      if (isHeroHidden()) return;
      heroBanner.classList.remove('is-paused');
      if (slides.length) {
        var firstVideo = slides[0].querySelector('video');
        if (firstVideo) {
          try { firstVideo.currentTime = 0; } catch (_) {}
        }
        goSlide(0);
      }
    });

    /* 仅鼠标悬停在控制栏或 CTA 按钮上时暂停，避免鼠标停在画面上就卡住轮播 */
    heroBanner.addEventListener('mouseover', function (e) {
      if (e.target && e.target.closest && e.target.closest('.hero-controls, .hero-actions')) {
        heroBanner.classList.add('is-paused');
        if (timer) clearTimeout(timer);
      }
    });
    heroBanner.addEventListener('mouseout', function (e) {
      var from = e.target && e.target.closest && e.target.closest('.hero-controls, .hero-actions');
      var to = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.hero-controls, .hero-actions');
      if (from && !to) {
        heroBanner.classList.remove('is-paused');
        resetTimer();
      }
    });
  }

  /* ---------- 子页面图片淡入 ---------- */
  function initFadeImages() {
    Array.prototype.slice.call(document.querySelectorAll('img.fade-img')).forEach(function (img) {
      if (img._fadeBound || img.closest('.person-avatar')) return;
      img._fadeBound = true;
      if (img.complete && img.naturalWidth > 0) {
        img.classList.add('is-loaded');
      } else {
        img.addEventListener('load', function () { img.classList.add('is-loaded'); }, { once: true });
        img.addEventListener('error', function () { img.classList.add('is-loaded'); }, { once: true });
      }
    });
  }
  initFadeImages();

  /* ---------- 团队成员页：蓝底随机延迟头像显现（最慢不超过 2 秒） ---------- */
  var peopleAvatarImgs = Array.prototype.slice.call(document.querySelectorAll('.people-grid .person-avatar img'));
  var refreshPeopleAvatars = function () {};
  if (document.querySelector('.people-grid')) {
    var avatarTimers = [];
    var prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function clearAvatarTimers() {
      avatarTimers.forEach(function (id) { clearTimeout(id); });
      avatarTimers = [];
    }

    function runPeopleAvatarReveal(resetFirst) {
      peopleAvatarImgs = Array.prototype.slice.call(document.querySelectorAll('.people-grid .person-avatar img'));
      if (!peopleAvatarImgs.length) return;
      clearAvatarTimers();
      if (prefersReducedMotion) {
        peopleAvatarImgs.forEach(function (img) {
          img.classList.add('is-loaded', 'is-settled');
        });
        return;
      }

      if (resetFirst) {
        peopleAvatarImgs.forEach(function (img) {
          img.classList.add('is-resetting');
          img.classList.remove('is-loaded', 'is-settled');
        });
        void document.body.offsetWidth;
        peopleAvatarImgs.forEach(function (img) {
          img.classList.remove('is-resetting');
        });
      }

      var count = peopleAvatarImgs.length;
      var MIN_BLUE_HOLD_MS = 140;
      var MIN_FINISH_MS = 450;
      var MAX_FINISH_MS = 1950;
      var finishSlots = [];
      var i;

      for (i = 0; i < count; i++) {
        var base = count > 1
          ? MIN_FINISH_MS + (i / (count - 1)) * (MAX_FINISH_MS - MIN_FINISH_MS)
          : 900;
        var jitter = (Math.random() * 2 - 1) * 160;
        var slot = Math.max(MIN_FINISH_MS, Math.min(MAX_FINISH_MS, Math.round(base + jitter)));
        finishSlots.push(slot);
      }

      /* Fisher-Yates 洗牌，确保每次打开顺序完全随机 */
      for (i = finishSlots.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = finishSlots[i];
        finishSlots[i] = finishSlots[j];
        finishSlots[j] = tmp;
      }

      var startTime = window.performance ? performance.now() : Date.now();

      peopleAvatarImgs.forEach(function (img, idx) {
        var finishMs = finishSlots[idx];
        var maxFade = Math.min(620, finishMs - MIN_BLUE_HOLD_MS);
        var minFade = Math.min(280, maxFade);
        var fadeMs = Math.round(minFade + Math.random() * Math.max(0, maxFade - minFade));
        var delayMs = Math.max(MIN_BLUE_HOLD_MS, finishMs - fadeMs);

        img.style.setProperty('--avatar-fade', fadeMs + 'ms');

        function scheduleReveal() {
          var now = window.performance ? performance.now() : Date.now();
          var remaining = Math.max(0, delayMs - (now - startTime));
          var showTimer = setTimeout(function () {
            img.classList.add('is-loaded');
            var settleTimer = setTimeout(function () {
              img.classList.add('is-settled');
            }, fadeMs + 40);
            avatarTimers.push(settleTimer);
          }, remaining);
          avatarTimers.push(showTimer);
        }

        if (img.complete && img.naturalWidth > 0) {
          scheduleReveal();
        } else {
          img.addEventListener('load', scheduleReveal, { once: true });
          img.addEventListener('error', scheduleReveal, { once: true });
        }
      });
    }

    runPeopleAvatarReveal(false);
    refreshPeopleAvatars = function () { runPeopleAvatarReveal(false); };

    /* 从成员详情页返回（bfcache 恢复）时，重新随机播放一次 */
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) {
        runPeopleAvatarReveal(true);
      }
    });
  }

  /* ---------- 游戏页：Housemarque 式全宽视窗视差滚动 & 预览弹窗 ---------- */
  var gamesShowcase = document.querySelector('.games-showcase');
  var gameBands = gamesShowcase ? Array.prototype.slice.call(gamesShowcase.querySelectorAll('.game-band')) : [];
  var updateGameParallax = function () {};
  var updateGamesHeaderTone = function () {};
  var refreshGamesShowcase = function () {};
  if (gamesShowcase) {
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var parallaxTicking = false;

    function computeGameParallax() {
      parallaxTicking = false;
      if (reduceMotion) return;
      var vh = window.innerHeight || 900;
      gameBands.forEach(function (band) {
        if (band.classList.contains('is-hidden')) return;
        var media = band.querySelector('.game-band__media');
        if (!media) return;
        var rect = band.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > vh + 120) return;
        var bandH = rect.height;
        var halfSpan = (vh + bandH) / 2;
        var centerOffset = (rect.top + bandH / 2) - (vh / 2);
        var progress = halfSpan > 0 ? centerOffset / halfSpan : 0;
        if (progress < -1) progress = -1;
        if (progress > 1) progress = 1;
        var maxTravel = Math.max(0, (media.offsetHeight - bandH) * 0.49);
        var y = -progress * maxTravel;
        media.style.transform = 'translate3d(0, ' + y.toFixed(2) + 'px, 0)';
        var content = band.querySelector('.game-band__content');
        if (content) {
          var contentY = progress * 8;
          content.style.transform = 'translate3d(0, ' + contentY.toFixed(2) + 'px, 0)';
        }
      });
    }

    updateGameParallax = function () {
      if (parallaxTicking) return;
      parallaxTicking = true;
      requestAnimationFrame(computeGameParallax);
    };

    var gamesOverDark = null;
    updateGamesHeaderTone = function () {
      if (!siteHeader) return;
      var rect = gamesShowcase.getBoundingClientRect();
      var hasVisible = gameBands.some(function (b) { return !b.classList.contains('is-hidden'); });
      var next = false;
      if (hasVisible) {
        next = gamesOverDark === null
          ? (rect.top <= 56 && rect.bottom > 56)
          : (gamesOverDark ? (rect.top <= 64 && rect.bottom > 50) : (rect.top <= 48 && rect.bottom > 64));
      }
      if (next !== gamesOverDark) {
        gamesOverDark = next;
        siteHeader.classList.toggle('is-over-hero', next);
        syncThemeColor(next ? '#050814' : '#ffffff');
      }
    };

    refreshGamesShowcase = function () {
      gameBands = Array.prototype.slice.call(gamesShowcase.querySelectorAll('.game-band'));
      computeGameParallax();
      updateGamesHeaderTone();
    };

    computeGameParallax();
    updateGamesHeaderTone();
    if (siteHeader) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          siteHeader.classList.add('has-tone-transition');
        });
      });
    }

    window.addEventListener('scroll', function () {
      updateGameParallax();
      updateGamesHeaderTone();
    }, { passive: true });
    window.addEventListener('resize', function () {
      updateGameParallax();
      updateGamesHeaderTone();
    });

    /* 点击居中线框标题按钮打开视频预览弹窗（支持多图截图切换） */
    var gameModal = document.getElementById('game-modal');
    if (gameModal) {
      var modalVideo = gameModal.querySelector('.game-modal__video');
      var modalImg = gameModal.querySelector('.game-modal__img');
      var modalThumbs = gameModal.querySelector('.game-modal__thumbs');
      var modalTitle = gameModal.querySelector('.game-modal__title');
      var modalMeta = gameModal.querySelector('.game-modal__meta');
      var modalDesc = gameModal.querySelector('.game-modal__desc');
      var lastModalTrigger = null;

      function showModalVideo(src, poster) {
        if (modalImg) modalImg.hidden = true;
        if (modalVideo) {
          modalVideo.hidden = false;
          if (poster) modalVideo.poster = poster;
          else modalVideo.removeAttribute('poster');
          if (modalVideo.getAttribute('data-cur-src') !== src) {
            modalVideo.src = src;
            modalVideo.setAttribute('data-cur-src', src);
            modalVideo.currentTime = 0;
          }
          var p = modalVideo.play();
          if (p && p.catch) p.catch(function () {});
        }
      }

      function showModalImage(src, alt) {
        if (modalVideo) {
          modalVideo.pause();
          modalVideo.hidden = true;
        }
        if (modalImg) {
          modalImg.src = src;
          modalImg.alt = alt || '';
          modalImg.hidden = false;
        }
      }

      function openGameModal(btn) {
        lastModalTrigger = btn;
        var title = btn.getAttribute('data-modal-title') || '';
        var videoSrc = btn.getAttribute('data-modal-video') || '';
        var posterSrc = btn.getAttribute('data-modal-poster') || '';
        var shotsRaw = btn.getAttribute('data-modal-shots') || '';
        if (modalTitle) modalTitle.textContent = title;
        if (modalMeta) modalMeta.textContent = btn.getAttribute('data-modal-meta') || '';
        if (modalDesc) modalDesc.textContent = btn.getAttribute('data-modal-desc') || '';

        showModalVideo(videoSrc, posterSrc);

        if (modalThumbs) {
          modalThumbs.innerHTML = '';
          if (shotsRaw) {
            var items = [{ type: 'video', src: videoSrc, thumb: posterSrc, label: '实机视频' }];
            shotsRaw.split(',').forEach(function (entry) {
              var parts = entry.split('|');
              if (parts[0]) {
                items.push({ type: 'image', src: parts[0].trim(), thumb: parts[0].trim(), label: (parts[1] || '实机截图').trim() });
              }
            });
            items.forEach(function (it, idx) {
              var tb = document.createElement('button');
              tb.type = 'button';
              tb.className = 'game-modal__thumb' + (idx === 0 ? ' is-active' : '');
              if (it.thumb) {
                var thImg = document.createElement('img');
                thImg.src = it.thumb;
                thImg.alt = it.label;
                tb.appendChild(thImg);
              }
              var sp = document.createElement('span');
              sp.textContent = it.label;
              tb.appendChild(sp);
              tb.addEventListener('click', function () {
                modalThumbs.querySelectorAll('.game-modal__thumb').forEach(function (el) { el.classList.remove('is-active'); });
                tb.classList.add('is-active');
                if (it.type === 'video') showModalVideo(videoSrc, posterSrc);
                else showModalImage(it.src, title + ' - ' + it.label);
              });
              modalThumbs.appendChild(tb);
            });
            modalThumbs.hidden = false;
          } else {
            modalThumbs.hidden = true;
          }
        }

        gameModal.classList.add('is-open');
        gameModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
      }

      function closeGameModal() {
        if (!gameModal.classList.contains('is-open')) return;
        gameModal.classList.remove('is-open');
        gameModal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        if (modalVideo) {
          modalVideo.pause();
          modalVideo.removeAttribute('src');
          modalVideo.removeAttribute('data-cur-src');
          modalVideo.load();
          modalVideo.hidden = false;
        }
        if (modalImg) {
          modalImg.hidden = true;
          modalImg.removeAttribute('src');
        }
        if (lastModalTrigger && lastModalTrigger.focus) lastModalTrigger.focus();
      }

      gamesShowcase.addEventListener('click', function (e) {
        var cta = e.target.closest('.game-band__cta');
        if (cta) openGameModal(cta);
      });
      gameModal.addEventListener('click', function (e) {
        if (e.target.closest('[data-modal-close]')) closeGameModal();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeGameModal();
      });
    }
  }

  /* ---------- 筛选器（游戏 / 影片页） ---------- */
  var filterGroups = Array.prototype.slice.call(document.querySelectorAll('.filter-group'));
  var gamesEmpty = document.querySelector('.games-empty');
  var activeFilters = {};
  var applyFilters = function () {};
  if (filterGroups.length) {
    function closeAllFilters(except) {
      filterGroups.forEach(function (g) {
        if (g === except) return;
        var b = g.querySelector('.filter-lozenge');
        var l = g.querySelector('.filter-list');
        if (b) b.setAttribute('aria-expanded', 'false');
        if (l) l.classList.remove('is-open');
      });
    }
    applyFilters = function () {
      var tiles = Array.prototype.slice.call(document.querySelectorAll('[data-tile]'));
      var visibleCount = 0;
      tiles.forEach(function (tile) {
        var visible = Object.keys(activeFilters).every(function (key) {
          var val = activeFilters[key];
          if (!val) return true;
          var attr = (tile.getAttribute('data-' + key) || '').split(',');
          return attr.indexOf(val) !== -1;
        });
        tile.classList.toggle('is-hidden', !visible);
        if (visible) visibleCount++;
      });
      if (gamesEmpty) gamesEmpty.hidden = visibleCount > 0;
      updateGameParallax();
      updateGamesHeaderTone();
      window.dispatchEvent(new CustomEvent('playtafa:filter-change', { detail: Object.assign({}, activeFilters) }));
    };
    if (gamesEmpty) {
      var resetBtn = gamesEmpty.querySelector('.games-empty__reset');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          activeFilters = {};
          filterGroups.forEach(function (g) {
            var b = g.querySelector('.filter-lozenge');
            var l = g.querySelector('.filter-label');
            if (b) b.classList.remove('is-selected');
            if (l && l.getAttribute('data-default')) l.textContent = l.getAttribute('data-default');
            g.querySelectorAll('.filter-list button').forEach(function (btn) { btn.classList.remove('is-active'); });
          });
          applyFilters();
        });
      }
    }
    filterGroups.forEach(function (group) {
      var key = group.getAttribute('data-filter');
      var btn = group.querySelector('.filter-lozenge');
      var labelEl = btn.querySelector('.filter-label');
      var defaultLabel = labelEl.textContent;
      labelEl.setAttribute('data-default', defaultLabel);
      var list = group.querySelector('.filter-list');
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var opening = btn.getAttribute('aria-expanded') !== 'true';
        closeAllFilters(opening ? group : null);
        btn.setAttribute('aria-expanded', String(opening));
        list.classList.toggle('is-open', opening);
      });
      list.addEventListener('click', function (e) {
        var item = e.target.closest('button[data-value]');
        if (!item) return;
        var val = item.getAttribute('data-value');
        if (activeFilters[key] === val) {
          delete activeFilters[key];
          labelEl.textContent = defaultLabel;
          btn.classList.remove('is-selected');
        } else {
          activeFilters[key] = val;
          labelEl.textContent = item.textContent;
          btn.classList.add('is-selected');
        }
        list.querySelectorAll('button').forEach(function (b) {
          b.classList.toggle('is-active', activeFilters[key] === b.getAttribute('data-value'));
        });
        applyFilters();
        closeAllFilters();
      });
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.filter-group')) closeAllFilters();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeAllFilters();
    });
  }

  /* ---------- 影片页：卡片声音开关 + 沉浸影院 / 一键全屏有声播放器 ---------- */
  var filmLightbox = null;
  function ensureFilmLightbox() {
    if (filmLightbox) return filmLightbox;
    var el = document.createElement('div');
    el.className = 'film-lightbox';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '影片全屏播放器');
    el.innerHTML =
      '<div class="film-lightbox__dialog">' +
        '<div class="film-lightbox__head">' +
          '<h3 class="film-lightbox__title"></h3>' +
          '<div class="film-lightbox__actions">' +
            '<button type="button" class="film-lightbox__btn film-lightbox__fs">' +
              '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>' +
              '<span>全屏观看</span>' +
            '</button>' +
            '<button type="button" class="film-lightbox__btn film-lightbox__close" aria-label="关闭播放器">' +
              '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
              '<span>关闭</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="film-lightbox__stage">' +
          '<video class="film-lightbox__video" controls playsinline preload="auto"></video>' +
        '</div>' +
        '<p class="film-lightbox__desc"></p>' +
      '</div>';
    document.body.appendChild(el);

    var video = el.querySelector('.film-lightbox__video');
    var titleEl = el.querySelector('.film-lightbox__title');
    var descEl = el.querySelector('.film-lightbox__desc');
    var fsBtn = el.querySelector('.film-lightbox__fs');
    var closeBtn = el.querySelector('.film-lightbox__close');

    function requestVideoFullscreen() {
      void el.offsetWidth;
      if (video.requestFullscreen) {
        video.requestFullscreen().catch(function () {});
      } else if (video.webkitRequestFullscreen) {
        video.webkitRequestFullscreen();
      } else if (video.webkitEnterFullscreen) {
        try { video.webkitEnterFullscreen(); } catch (_) {}
      }
    }

    function exitAnyFullscreen() {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      } else if (document.webkitFullscreenElement && document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    }

    function closeLightbox() {
      if (!el.classList.contains('is-open')) return;
      exitAnyFullscreen();
      video.pause();
      video.removeAttribute('src');
      video.load();
      el.classList.remove('is-open');
      document.body.classList.remove('is-film-lightbox-open');
      /* 恢复视口内卡片静默预览播放 */
      document.querySelectorAll('body.theme-films .tile-media video').forEach(function (gv) {
        gv.muted = true;
        var rect = gv.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight && gv.src) {
          var p = gv.play();
          if (p && p.catch) p.catch(function () {});
        }
      });
      document.querySelectorAll('.film-ctrl-btn--sound').forEach(function (b) {
        b.classList.remove('is-unmuted');
        b.setAttribute('aria-pressed', 'false');
        updateSoundBtnView(b, false);
      });
    }

    fsBtn.addEventListener('click', function () {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        exitAnyFullscreen();
      } else {
        requestVideoFullscreen();
      }
    });
    closeBtn.addEventListener('click', closeLightbox);
    el.addEventListener('click', function (e) {
      if (e.target === el) closeLightbox();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && el.classList.contains('is-open') && !document.fullscreenElement && !document.webkitFullscreenElement) {
        closeLightbox();
      }
    });
    function syncFsLabel() {
      var isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      var sp = fsBtn.querySelector('span');
      if (sp) sp.textContent = isFs ? '退出全屏' : '全屏观看';
    }
    document.addEventListener('fullscreenchange', syncFsLabel);
    document.addEventListener('webkitfullscreenchange', syncFsLabel);

    filmLightbox = {
      open: function (opts) {
        /* 暂停背景网格预览视频，防止抢占带宽或串音 */
        document.querySelectorAll('body.theme-films .tile-media video').forEach(function (gv) {
          gv.muted = true;
          gv.pause();
        });
        document.querySelectorAll('.film-ctrl-btn--sound').forEach(function (b) {
          b.classList.remove('is-unmuted');
          b.setAttribute('aria-pressed', 'false');
          updateSoundBtnView(b, false);
        });

        titleEl.textContent = opts.title || '影片播放';
        descEl.textContent = opts.desc || '';
        descEl.style.display = opts.desc ? '' : 'none';
        if (opts.poster) video.setAttribute('poster', opts.poster);
        else video.removeAttribute('poster');
        video.src = opts.src;
        video.muted = false;
        video.volume = 1;
        video.currentTime = opts.startTime || 0;

        el.classList.add('is-open');
        document.body.classList.add('is-film-lightbox-open');

        var playPromise = video.play();
        if (playPromise && playPromise.catch) playPromise.catch(function () {});

        if (opts.enterFullscreen) {
          requestVideoFullscreen();
        }
      }
    };
    return filmLightbox;
  }

  function updateSoundBtnView(btn, unmuted) {
    btn.innerHTML = unmuted
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg><span>已开声</span>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg><span>开启声音</span>';
  }

  var filmTouchDocBound = false;
  function initFilmPlayers() {
    if (!document.body.classList.contains('theme-films')) return;
    if (!filmTouchDocBound) {
      filmTouchDocBound = true;
      document.addEventListener('click', function (e) {
        if (e.target.closest && e.target.closest('.theme-films .tile-media')) return;
        document.querySelectorAll('.theme-films .tile-media.is-controls-open').forEach(function (m) {
          m.classList.remove('is-controls-open');
          if (m._ctrlTimer) { clearTimeout(m._ctrlTimer); m._ctrlTimer = null; }
        });
      });
    }
    var tiles = Array.prototype.slice.call(document.querySelectorAll('.theme-films .tile'));
    tiles.forEach(function (tile) {
      var media = tile.querySelector('.tile-media');
      var vid = media && media.querySelector('video');
      if (!media || !vid || media._filmPlayerBound) return;
      media._filmPlayerBound = true;

      var bar = document.createElement('div');
      bar.className = 'film-controls';
      bar.innerHTML =
        '<button type="button" class="film-ctrl-btn film-ctrl-btn--sound" aria-pressed="false" title="开启或关闭声音"></button>' +
        '<button type="button" class="film-ctrl-btn film-ctrl-btn--fs" title="全屏有声播放">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>' +
          '<span>全屏播放</span>' +
        '</button>';
      media.appendChild(bar);

      var soundBtn = bar.querySelector('.film-ctrl-btn--sound');
      var fsBtn = bar.querySelector('.film-ctrl-btn--fs');
      updateSoundBtnView(soundBtn, false);

      function showTouchControls() {
        document.querySelectorAll('.theme-films .tile-media.is-controls-open').forEach(function (other) {
          if (other !== media) {
            other.classList.remove('is-controls-open');
            if (other._ctrlTimer) { clearTimeout(other._ctrlTimer); other._ctrlTimer = null; }
          }
        });
        media.classList.add('is-controls-open');
        if (media._ctrlTimer) clearTimeout(media._ctrlTimer);
        media._ctrlTimer = setTimeout(function () {
          media.classList.remove('is-controls-open');
          media._ctrlTimer = null;
        }, 4500);
      }

      function getFilmMeta() {
        var titleNode = tile.querySelector('.tile-title .tt') || tile.querySelector('.tile-title');
        var descNode = tile.querySelector('.tile-desc .tt') || tile.querySelector('.tile-desc');
        return {
          src: vid.getAttribute('src') || vid.getAttribute('data-src') || '',
          poster: vid.getAttribute('poster') || '',
          title: (titleNode && (titleNode.getAttribute('data-text') || titleNode.textContent)) || '影片播放',
          desc: (descNode && (descNode.getAttribute('data-text') || descNode.textContent)) || ''
        };
      }

      soundBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var turningOn = vid.muted;
        /* 先静音其它所有影片，避免多片串音 */
        document.querySelectorAll('body.theme-films .tile-media video').forEach(function (other) {
          if (other !== vid) other.muted = true;
        });
        document.querySelectorAll('.film-ctrl-btn--sound').forEach(function (b) {
          if (b !== soundBtn) {
            b.classList.remove('is-unmuted');
            b.setAttribute('aria-pressed', 'false');
            updateSoundBtnView(b, false);
          }
        });

        if (!vid.src && vid.getAttribute('data-src')) {
          vid.src = vid.getAttribute('data-src');
          vid.classList.add('is-loaded');
        }
        vid.muted = !turningOn;
        vid.volume = 1;
        if (turningOn) {
          var p = vid.play();
          if (p && p.catch) p.catch(function () {});
        }
        soundBtn.classList.toggle('is-unmuted', turningOn);
        soundBtn.setAttribute('aria-pressed', String(turningOn));
        updateSoundBtnView(soundBtn, turningOn);
        if (window.matchMedia && window.matchMedia('(hover: none)').matches) {
          showTouchControls();
        }
      });

      fsBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        media.classList.remove('is-controls-open');
        var meta = getFilmMeta();
        if (!meta.src) return;
        var resumeFrom = (!vid.muted && vid.currentTime > 0.5) ? vid.currentTime : 0;
        ensureFilmLightbox().open({
          src: meta.src,
          poster: meta.poster,
          title: meta.title,
          desc: meta.desc,
          startTime: resumeFrom,
          enterFullscreen: true
        });
      });

      /* 桌面端点击画幅进影院大屏；手机/平板首次点击浮现按钮，再次点击进影院大屏 */
      media.addEventListener('click', function (e) {
        if (e.target.closest('.film-controls')) return;
        var isTouchDevice = window.matchMedia && window.matchMedia('(hover: none)').matches;
        if (isTouchDevice && !media.classList.contains('is-controls-open')) {
          showTouchControls();
          return;
        }
        media.classList.remove('is-controls-open');
        var meta = getFilmMeta();
        if (!meta.src) return;
        var resumeFrom = (!vid.muted && vid.currentTime > 0.5) ? vid.currentTime : 0;
        ensureFilmLightbox().open({
          src: meta.src,
          poster: meta.poster,
          title: meta.title,
          desc: meta.desc,
          startTime: resumeFrom,
          enterFullscreen: false
        });
      });
    });
  }
  initFilmPlayers();

  /* ---------- 全站页脚：隐私政策与法律声明阅读弹窗 ---------- */
  (function initLegalModal() {
    var DEFAULT_LEGAL_DOCS = {
      email: 'wanzhuantianmei@gmail.com',
      privacy: {
        title: '隐私政策',
        updatedAt: '2026 年 12 月',
        content: [
          '欢迎访问 PlayTAFA（玩转天美）官方网站（以下简称「本站」），本站由 PlayTAFA 独立创意团队运营维护。我们重视你的个人隐私，本政策说明你在浏览本站及使用订阅功能时，我们如何收集、使用和保护相关信息。',
          '',
          '1. 我们收集的信息',
          '- 主动浏览：仅浏览本站作品展示、视频、图文或下载自研试玩包时，我们不要求注册账号，也不会主动收集你的姓名、手机号等个人身份信息。',
          '- 通讯订阅：当你自愿在页脚填写邮箱并点击「提交」时，我们会收集你的电子邮箱地址、订阅时间及提交时的来源页面路径，用于向你发送 PlayTAFA 的新作发布、展览活动与动态更新。',
          '- 邮件联系：当你通过本站公布的联系邮箱（wanzhuantianmei@gmail.com）主动与我们沟通时，我们仅在回复咨询、项目或合作沟通的必要范围内使用你的来信信息。',
          '',
          '2. Cookie 与本地存储说明',
          '- 本站前台不使用第三方广告追踪 Cookie 或跨站行为统计分析工具。',
          '- 仅会在你的浏览器 sessionStorage 中记录本次访问是否已播放过开场加载动画，以优化浏览体验；该记录不含任何个人身份信息，关闭标签页后自动清除。',
          '- 管理后台使用的身份认证 Cookie 仅面向站点管理员，不影响普通访客。',
          '',
          '3. 信息存储、共享与保护',
          '- 你的订阅邮箱仅保存于本站自建服务端，不会出售、出租或用于与本站无关的商业推广。',
          '- 除法律法规要求或经你明确同意外，我们不会向任何无关第三方共享你的邮箱信息。',
          '',
          '4. 外部平台链接',
          '- 本站包含指向小红书、抖音、微信视频号及合作伙伴等第三方平台的链接。点击跳转后，你的访问将受对应第三方平台的隐私政策约束，建议你自行查阅其相关条款。',
          '',
          '5. 取消订阅与你的权利',
          '- 你可以随时发送邮件至 wanzhuantianmei@gmail.com（主题注明「取消订阅」或「删除订阅信息」），要求查询、更正或彻底删除你的订阅邮箱，我们将在核实后尽快处理。',
          '',
          '6. 政策更新与联系我们',
          '- 如本站后续新增功能涉及信息处理方式变更，我们会在此更新本政策。如有任何隐私相关疑问，请联系：wanzhuantianmei@gmail.com。'
        ].join('\n')
      },
      legal: {
        title: '法律声明',
        updatedAt: '2026 年 12 月',
        content: [
          '1. 站点性质与主体说明',
          '本站为 PlayTAFA（玩转天美）的官方作品展示与动态发布平台，实际归属为 PlayTAFA 独立创意团队，主要用于展示团队原创游戏、实验影像、AIGC 与数字艺术项目及相关资讯。',
          '',
          '2. 知识产权声明',
          '- 除另有标注外，本站展示的原创游戏作品、试玩安装包、影片、实机画面、美术设定、文字内容、网页代码及「PlayTAFA / 玩转天美」品牌视觉标识，其著作权及其他知识产权均归 PlayTAFA 独立创意团队及相应创作者所有。',
          '- 未经书面许可，任何单位或个人不得以商业目的复制、转载、镜像、二次分发、反编译本站作品，或将其用于商业模型训练。非商业性的媒体报道与学术引用请注明出处为「PlayTAFA（玩转天美）」并保留原始链接。',
          '',
          '3. AIGC 实验内容与第三方权利说明',
          '- 本站部分动态影像与艺术实验项目结合了人工智能辅助生成（AIGC）技术，或基于公有领域艺术文献进行当代数字化再创作；涉及合作方名称、商标或参考艺术品的既有权利仍归原权利人所有。',
          '- 若任何权利人认为本站展示的内容、署名或链接可能侵犯你的合法权益，请携带权属说明联系 wanzhuantianmei@gmail.com，我们核实后将第一时间更正、补充署名或删除处理。',
          '',
          '4. 游戏与文件下载免责声明',
          '- 本站提供的游戏客户端、试玩版及项目原型多为团队阶段性创作或实验成果，均按「现状」提供。请通过本站官方页面下载，并在常规系统环境下运行；对于因第三方篡改分发、设备软硬件兼容性或不可抗力导致的任何间接损失，本站不承担超出法律规定范围的责任。',
          '',
          '5. 外部链接与服务变更',
          '- 本站不对跳转后的第三方网站或社交平台（如小红书、抖音、微信视频号及外部合作站点）的内容合法性、准确性与安全性承担责任。',
          '- 我们保留在不提前通知的情况下调整、更新或下线部分展示内容的权利。',
          '',
          '6. 适用法律',
          '本声明的解释与适用均遵循中华人民共和国法律（不含冲突法规则）。'
        ].join('\n')
      }
    };

    var modalEl = null;
    var activeTab = 'privacy';
    var prevFocusEl = null;
    var prevOverflow = '';

    function escHtml(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function linkifyEmails(escapedText) {
      return escapedText.replace(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, '<a href="mailto:$1">$1</a>');
    }

    function renderDocBodyHtml(rawText) {
      var lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n');
      var out = [];
      var listBuf = [];
      var flushList = function () {
        if (!listBuf.length) return;
        out.push('<ul>' + listBuf.join('') + '</ul>');
        listBuf = [];
      };
      lines.forEach(function (line) {
        var trimmed = line.trim();
        if (!trimmed) {
          flushList();
          return;
        }
        if (/^[-•]\s+/.test(trimmed)) {
          var itemText = trimmed.replace(/^[-•]\s+/, '');
          var colonIdx = itemText.indexOf('：');
          if (colonIdx > 0 && colonIdx <= 18) {
            var lead = escHtml(itemText.slice(0, colonIdx + 1));
            var rest = linkifyEmails(escHtml(itemText.slice(colonIdx + 1)));
            listBuf.push('<li><strong>' + lead + '</strong>' + rest + '</li>');
          } else {
            listBuf.push('<li>' + linkifyEmails(escHtml(itemText)) + '</li>');
          }
          return;
        }
        flushList();
        if (/^(?:\d+[.、]|[一二三四五六七八九十]+、|##\s+)/.test(trimmed)) {
          var headingText = trimmed.replace(/^##\s+/, '');
          out.push('<h4>' + escHtml(headingText) + '</h4>');
        } else {
          out.push('<p>' + linkifyEmails(escHtml(trimmed)) + '</p>');
        }
      });
      flushList();
      return out.join('');
    }

    function getDocs() {
      var live = window.__PLAYTAFA_LEGAL_DOCS__;
      return {
        email: (live && live.email) || DEFAULT_LEGAL_DOCS.email,
        privacy: {
          title: (live && live.privacy && live.privacy.title) || DEFAULT_LEGAL_DOCS.privacy.title,
          updatedAt: (live && live.privacy && live.privacy.updatedAt) || DEFAULT_LEGAL_DOCS.privacy.updatedAt,
          content: (live && live.privacy && live.privacy.content) || DEFAULT_LEGAL_DOCS.privacy.content
        },
        legal: {
          title: (live && live.legal && live.legal.title) || DEFAULT_LEGAL_DOCS.legal.title,
          updatedAt: (live && live.legal && live.legal.updatedAt) || DEFAULT_LEGAL_DOCS.legal.updatedAt,
          content: (live && live.legal && live.legal.content) || DEFAULT_LEGAL_DOCS.legal.content
        }
      };
    }

    function ensureModal() {
      if (modalEl) return modalEl;
      modalEl = document.createElement('div');
      modalEl.className = 'legal-modal';
      modalEl.setAttribute('data-cursor', 'light');
      modalEl.setAttribute('role', 'dialog');
      modalEl.setAttribute('aria-modal', 'true');
      modalEl.setAttribute('aria-labelledby', 'legal-modal-title');
      modalEl.hidden = true;
      modalEl.innerHTML =
        '<div class="legal-modal__backdrop" data-legal-close></div>' +
        '<div class="legal-modal__dialog" data-cursor="dark">' +
          '<div class="legal-modal__head">' +
            '<div class="legal-modal__tabs" role="tablist" aria-label="法律与隐私条款">' +
              '<button type="button" class="legal-modal__tab" role="tab" data-legal-tab="privacy" aria-selected="false">隐私政策</button>' +
              '<button type="button" class="legal-modal__tab" role="tab" data-legal-tab="legal" aria-selected="false">法律声明</button>' +
            '</div>' +
            '<button type="button" class="legal-modal__close" data-legal-close aria-label="关闭窗口">' +
              '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
                '<path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
              '</svg>' +
            '</button>' +
          '</div>' +
          '<div class="legal-modal__body">' +
            '<div class="legal-modal__meta">' +
              '<h2 id="legal-modal-title" class="legal-modal__title"></h2>' +
              '<span class="legal-modal__date"></span>' +
            '</div>' +
            '<div class="legal-modal__content"></div>' +
          '</div>' +
          '<div class="legal-modal__foot">' +
            '<span>PlayTAFA（玩转天美）· PlayTAFA 独立创意团队</span>' +
            '<a class="legal-modal__mail" href="mailto:wanzhuantianmei@gmail.com">wanzhuantianmei@gmail.com</a>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modalEl);

      modalEl.addEventListener('click', function (e) {
        if (e.target.closest('[data-legal-close]')) {
          closeLegalModal();
          return;
        }
        var tabBtn = e.target.closest('[data-legal-tab]');
        if (tabBtn) {
          var nextTab = tabBtn.getAttribute('data-legal-tab');
          if (nextTab === 'privacy' || nextTab === 'legal') {
            activeTab = nextTab;
            renderLegalModalContent();
            var bodyEl = modalEl.querySelector('.legal-modal__body');
            if (bodyEl) bodyEl.scrollTop = 0;
          }
        }
      });

      return modalEl;
    }

    function renderLegalModalContent() {
      if (!modalEl) return;
      var docs = getDocs();
      var doc = activeTab === 'legal' ? docs.legal : docs.privacy;
      var tabs = modalEl.querySelectorAll('[data-legal-tab]');
      Array.prototype.slice.call(tabs).forEach(function (btn) {
        var key = btn.getAttribute('data-legal-tab');
        var isActive = key === activeTab;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
        if (key === 'privacy') btn.textContent = docs.privacy.title;
        if (key === 'legal') btn.textContent = docs.legal.title;
      });
      var titleEl = modalEl.querySelector('.legal-modal__title');
      var dateEl = modalEl.querySelector('.legal-modal__date');
      var contentEl = modalEl.querySelector('.legal-modal__content');
      var mailEl = modalEl.querySelector('.legal-modal__mail');
      if (titleEl) titleEl.textContent = 'PlayTAFA ' + doc.title;
      if (dateEl) {
        dateEl.textContent = doc.updatedAt ? ('更新日期：' + doc.updatedAt) : '';
        dateEl.hidden = !doc.updatedAt;
      }
      if (contentEl) contentEl.innerHTML = renderDocBodyHtml(doc.content);
      if (mailEl && docs.email) {
        mailEl.href = 'mailto:' + docs.email;
        mailEl.textContent = docs.email;
      }
    }

    function openLegalModal(tab) {
      activeTab = tab === 'legal' ? 'legal' : 'privacy';
      var el = ensureModal();
      renderLegalModalContent();
      if (!legalModalOpen) {
        prevFocusEl = document.activeElement;
        prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
      }
      legalModalOpen = true;
      el.hidden = false;
      var bodyEl = el.querySelector('.legal-modal__body');
      if (bodyEl) bodyEl.scrollTop = 0;
      requestAnimationFrame(function () {
        el.classList.add('is-open');
      });
      var closeBtn = el.querySelector('.legal-modal__close');
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    }

    closeLegalModal = function () {
      if (!modalEl || !legalModalOpen) return;
      legalModalOpen = false;
      modalEl.classList.remove('is-open');
      document.body.style.overflow = prevOverflow || '';
      if (window.location.hash === '#privacy' || window.location.hash === '#legal') {
        try {
          history.replaceState(null, '', window.location.pathname + window.location.search);
        } catch (_) {}
      }
      setTimeout(function () {
        if (!legalModalOpen && modalEl) modalEl.hidden = true;
      }, 220);
      if (prevFocusEl && typeof prevFocusEl.focus === 'function') {
        try { prevFocusEl.focus({ preventScroll: true }); } catch (_) {}
      }
      prevFocusEl = null;
    };

    document.addEventListener('click', function (e) {
      var link = e.target && e.target.closest ? e.target.closest('a[href="#privacy"], a[href="#legal"]') : null;
      if (!link) return;
      e.preventDefault();
      var href = link.getAttribute('href');
      openLegalModal(href === '#legal' ? 'legal' : 'privacy');
    });

    function checkHash() {
      if (window.location.hash === '#privacy') openLegalModal('privacy');
      else if (window.location.hash === '#legal') openLegalModal('legal');
    }
    window.addEventListener('hashchange', checkHash);
    if (window.location.hash === '#privacy' || window.location.hash === '#legal') {
      setTimeout(checkHash, 120);
    }

    window.PlayTAFA = window.PlayTAFA || {};
    window.PlayTAFA.openLegalModal = openLegalModal;
    window.PlayTAFA.closeLegalModal = closeLegalModal;
    window.PlayTAFA.refreshLegalModal = function () {
      if (modalEl && legalModalOpen) renderLegalModalContent();
    };
  })();

  /* ---------- 对外暴露动态刷新钩子（供 site-data.js / game.js / person.js 调用） ---------- */
  window.PlayTAFA = window.PlayTAFA || {};
  window.PlayTAFA.refreshDynamic = function () {
    hardenAmbientVideos(document);
    initTeletype();
    initLazyVideos();
    initFadeImages();
    refreshHeroBanner();
    refreshPeopleAvatars();
    refreshGamesShowcase();
    initFilmPlayers();
    applyFilters();
  };

})();
