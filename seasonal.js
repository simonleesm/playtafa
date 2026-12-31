/* PlayTAFA · 可扩展季节与节日氛围引擎（纯粹极简美学）
 * 支持后台热开关与未来主题插件扩展（当前内置：winter 冬日初雪 / spring 新年春节）
 */
(function () {
  'use strict';

  var STYLE_ID = 'playtafa-seasonal-style';
  var state = {
    activeKey: 'none',
    teardowns: [],
    keyBuffer: ''
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      /* 全站轻盈飘雪画布：位于正文之上、顶栏(80+)与灯箱之下，绝不阻挡点击 */
      '#pt-snow-canvas{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:72;opacity:0;transition:opacity .9s ease;}',
      '#pt-snow-canvas.is-visible{opacity:1;}',
      /* 新春烟花顶层画布：点击原地绽放 + 偶发升空烟花，位于光标(100)之上、绝不阻挡点击 */
      '#pt-spring-click-canvas{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:101;}',

      /* 页脚巨幅 PlayTAFA 字母顶面与横杠实时积雪 / 新春檐下微灯笼层 */
      '.wm-snow-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;overflow:visible;}',
      '.wordmark.is-seasonal-interactive .wm{cursor:pointer;}',

      /* 页脚右下角极简节日互动按钮（无弹窗、纯物理微互动） */
      '.pt-footer-egg{display:inline-flex;align-items:center;gap:6px;margin-left:16px;padding:3px 11px;border-radius:999px;border:1px solid currentColor;background:transparent;color:inherit;font:inherit;font-size:12px;letter-spacing:.05em;opacity:.58;cursor:pointer;transition:opacity .25s ease,transform .25s ease,background .25s ease,box-shadow .25s ease;vertical-align:middle;}',
      '.pt-footer-egg:hover{opacity:.96;transform:translateY(-1px);background:rgba(255,255,255,.10);}',
      '.pt-footer-egg.is-gust{opacity:1;background:rgba(255,255,255,.14);box-shadow:0 0 14px rgba(200,224,255,.28);}',
      '.pt-footer-egg.is-gust svg{animation:ptSnowSpin 1.1s cubic-bezier(.22,1,.36,1);}',
      '.pt-footer-egg--spring:hover{background:rgba(255,214,107,.14);}',
      '.pt-footer-egg--spring.is-spring-burst{opacity:1;background:rgba(255,96,68,.18);box-shadow:0 0 16px rgba(255,204,102,.42);}',
      '.pt-footer-egg--spring.is-spring-burst svg{animation:ptSpringBurst 1.05s cubic-bezier(.22,1,.36,1);}',
      '@keyframes ptSnowSpin{from{transform:rotate(0deg);}to{transform:rotate(360deg);}}',
      '@keyframes ptSpringBurst{0%{transform:scale(.82) rotate(0deg);}35%{transform:scale(1.24) rotate(105deg);}100%{transform:scale(1) rotate(180deg);}}',
      '.pt-footer-egg svg{width:12px;height:12px;display:block;flex:0 0 auto;}',
      '@media (max-width: 767px){.pt-footer-egg{margin-left:0;font-size:11px;padding:4px 10px;}}',

      '@media (prefers-reduced-motion: reduce){#pt-snow-canvas,#pt-spring-click-canvas{display:none !important;}}'
    ].join('\n');

    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  function addTeardown(fn) {
    if (typeof fn === 'function') state.teardowns.push(fn);
  }

  function teardownAll() {
    while (state.teardowns.length) {
      var fn = state.teardowns.pop();
      try { fn(); } catch (_) {}
    }
  }

  /* =========================================================================
   * 1. 全站克制微雪引擎（低密度 + 极简像素十字雪花 + 深浅背景自适应）
   * ========================================================================= */
  function mountAmbientSnow(intensity) {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return { burst: function () {} };

    var canvas = document.createElement('canvas');
    canvas.id = 'pt-snow-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);

    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = window.innerWidth;
    var H = window.innerHeight;
    var baseCount = intensity === 'medium' ? 54 : 32;
    if (W < 768) baseCount = Math.round(baseCount * 0.65);

    var windTarget = 0;
    var windCur = 0;
    var flurryBoost = 0;
    var rafId = 0;
    var alive = true;

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();

    function makeFlake(randomY) {
      var depth = Math.random();
      var isPixelCross = Math.random() < 0.24;
      return {
        x: Math.random() * W,
        y: randomY ? Math.random() * H : -10 - Math.random() * 40,
        r: isPixelCross ? (2.1 + depth * 1.4) : (1.1 + depth * 1.7),
        vy: 16 + depth * 26,
        vx: (Math.random() - 0.5) * 10,
        phase: Math.random() * Math.PI * 2,
        swayAmp: 6 + depth * 12,
        swayFreq: 0.45 + Math.random() * 0.55,
        alpha: 0.32 + depth * 0.46,
        pixel: isPixelCross,
        extra: false
      };
    }

    var flakes = [];
    for (var i = 0; i < baseCount; i++) flakes.push(makeFlake(true));

    function onMouseMove(e) {
      var norm = (e.clientX / Math.max(1, W)) - 0.5;
      windTarget = norm * 22;
    }
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    requestAnimationFrame(function () {
      canvas.classList.add('is-visible');
    });

    var lastTime = performance.now();
    function tick(now) {
      if (!alive) return;
      rafId = requestAnimationFrame(tick);
      if (document.hidden) { lastTime = now; return; }

      var dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      windCur += (windTarget - windCur) * Math.min(1, dt * 2.2);
      if (flurryBoost > 0) flurryBoost = Math.max(0, flurryBoost - dt * 0.36);

      ctx.clearRect(0, 0, W, H);
      var t = now * 0.001;

      for (var i = flakes.length - 1; i >= 0; i--) {
        var f = flakes[i];
        var speedMul = 1 + flurryBoost * 1.35;
        if (f.localBurst) {
          f.vy += 42 * dt;
          f.vx *= Math.pow(0.45, dt);
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          f.alpha -= dt * 0.58;
          if (f.alpha <= 0.02 || f.y > H + 20 || f.x < -20 || f.x > W + 20) {
            flakes.splice(i, 1);
            continue;
          }
        } else {
          f.y += f.vy * speedMul * dt;
          f.x += (f.vx + (windCur + flurryBoost * 92) * (0.45 + f.r * 0.18) + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp) * dt;
        }

        if (f.y > H + 12) {
          if (f.extra) {
            flakes.splice(i, 1);
            continue;
          }
          f.y = -8;
          f.x = Math.random() * W;
        }
        if (f.x < -14) f.x = W + 12;
        if (f.x > W + 14) f.x = -12;

        if (f.pixel) {
          var px = Math.round(f.x);
          var py = Math.round(f.y);
          var s = Math.max(1, Math.round(f.r * 0.62));
          ctx.fillStyle = 'rgba(116, 146, 192, ' + (f.alpha * 0.34).toFixed(3) + ')';
          ctx.fillRect(px - s - 1, py - 1, s * 2 + 3, 3);
          ctx.fillRect(px - 1, py - s - 1, 3, s * 2 + 3);
          ctx.fillStyle = 'rgba(255, 255, 255, ' + f.alpha.toFixed(3) + ')';
          ctx.fillRect(px - s, py, s * 2 + 1, 1);
          ctx.fillRect(px, py - s, 1, s * 2 + 1);
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r + 0.7, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(112, 142, 188, ' + (f.alpha * 0.24).toFixed(3) + ')';
          ctx.fill();

          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (f.alpha * 0.92).toFixed(3) + ')';
          ctx.fill();
        }
      }
    }
    rafId = requestAnimationFrame(tick);

    addTeardown(function () {
      alive = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    });

    return {
      burst: function (originX, originY) {
        flurryBoost = 1;
        /* 立刻从按钮所在位置轻扬起一缕可见像素雪花，0ms 即时反馈 */
        if (typeof originX === 'number' && typeof originY === 'number') {
          for (var b = 0; b < 14; b++) {
            var ang = -Math.PI * (0.28 + Math.random() * 0.55);
            var spd = 48 + Math.random() * 96;
            flakes.push({
              x: originX + (Math.random() - 0.5) * 32,
              y: originY + (Math.random() - 0.5) * 10,
              r: 2.0 + Math.random() * 1.6,
              vx: Math.cos(ang) * spd - 18,
              vy: Math.sin(ang) * spd - 20,
              phase: Math.random() * Math.PI * 2,
              swayAmp: 0,
              swayFreq: 1,
              alpha: 0.92,
              pixel: b % 2 === 0,
              extra: true,
              localBurst: true
            });
          }
        }
        /* 同时在屏幕上方与中上视野注入一阵轻雪，不必傻等 3 秒才飘进画面 */
        for (var k = 0; k < 34; k++) {
          var nf = makeFlake(false);
          nf.x = Math.random() * W;
          nf.y = k < 16 ? (Math.random() * H * 0.55) : (-10 - Math.random() * 90);
          nf.vy *= 1.35;
          nf.alpha = Math.min(0.92, nf.alpha + 0.18);
          nf.extra = true;
          flakes.push(nf);
        }
      }
    };
  }

  /* =========================================================================
   * 2. 页脚巨幅 PlayTAFA 字母真实轮廓积雪（0px 贴合 8 个字母顶面与横杠）
   *    支持鼠标轻拂、点击雪花、以及 4 枚手柄键帽落地/滑行/起跳物理踩雪
   *    开启 opts.springMode 时叠加「檐下挂红灯」+ 键帽踩雪溅金红火花双联动
   * ========================================================================= */
  function mountFooterWordmarkSnow(isSnowFalling, enableClickSparkle, opts) {
    var wordmark = document.querySelector('.site-footer .wordmark');
    var glyphs = wordmark ? Array.prototype.slice.call(wordmark.querySelectorAll('.wm')) : [];
    var footer = document.querySelector('.site-footer');
    if (!wordmark || !glyphs.length || !footer) return null;

    var springMode = Boolean(opts && opts.springMode);
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var canvas = document.createElement('canvas');
    canvas.className = 'wm-snow-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    wordmark.appendChild(canvas);
    if (enableClickSparkle) wordmark.classList.add('is-seasonal-interactive');

    var ctx = canvas.getContext('2d');
    var offCanvas = document.createElement('canvas');
    var offCtx = offCanvas.getContext('2d', { willReadFrequently: true });

    var STEP = 1;
    var W = 1200, H = 260, fontSize = 180, cols = 0;
    var topY = null;
    var midY = null;
    var topMax = null;
    var midMax = null;
    var topPile = null;
    var midPile = null;
    var lanterns = [];
    var dust = [];
    var rafId = 0;
    var alive = true;
    var prevPtrX = -999;

    function measure() {
      var wr = wordmark.getBoundingClientRect();
      if (!wr.width || !wr.height) return;
      W = Math.round(wr.width);
      H = Math.round(wr.height);

      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var cs = window.getComputedStyle(wordmark);
      fontSize = parseFloat(cs.fontSize) || 180;
      var fontSpec = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;

      offCtx.font = fontSpec;
      var mP = offCtx.measureText('P');
      var el0 = glyphs[0];
      var el0Top = el0.offsetTop;
      var el0H = el0.offsetHeight || el0.getBoundingClientRect().height;
      var baseY;
      if (typeof mP.fontBoundingBoxAscent === 'number' && typeof mP.fontBoundingBoxDescent === 'number') {
        var contentH = mP.fontBoundingBoxAscent + mP.fontBoundingBoxDescent;
        baseY = el0Top + (el0H - contentH) * 0.5 + mP.fontBoundingBoxAscent;
      } else {
        baseY = el0Top + el0H * 0.84;
      }

      var cw = Math.max(1, Math.ceil(W / STEP));
      var ch = Math.max(1, Math.ceil(H / STEP));
      offCanvas.width = cw;
      offCanvas.height = ch;
      offCtx.clearRect(0, 0, cw, ch);
      offCtx.save();
      offCtx.scale(1 / STEP, 1 / STEP);
      offCtx.fillStyle = '#ffffff';
      offCtx.font = fontSpec;
      offCtx.textBaseline = 'alphabetic';
      offCtx.textAlign = 'left';
      glyphs.forEach(function (el) {
        offCtx.fillText(el.textContent, el.offsetLeft, baseY);
      });
      offCtx.restore();

      var img = offCtx.getImageData(0, 0, cw, ch).data;
      cols = cw;
      topY = new Float32Array(cw);
      midY = new Float32Array(cw);
      topMax = new Float32Array(cw);
      midMax = new Float32Array(cw);

      var prevTopRatio = topPile && topPile.length ? 0.52 : (isSnowFalling ? 0.36 : 0.78);
      topPile = new Float32Array(cw);
      midPile = new Float32Array(cw);

      var minGap = Math.max(10, fontSize * 0.11);
      for (var c = 0; c < cw; c++) {
        topY[c] = -1;
        midY[c] = -1;
        var st = 0, gap = 0;
        for (var r = 0; r < ch; r++) {
          var solid = img[(r * cw + c) * 4 + 3] > 128;
          if (st === 0) {
            if (solid) { topY[c] = r * STEP; st = 1; }
          } else if (st === 1) {
            if (!solid) { st = 2; gap = 1; }
          } else if (st === 2) {
            if (!solid) gap++;
            else if (gap * STEP >= minGap) { midY[c] = r * STEP; break; }
            else { st = 1; }
          }
        }
      }

      var peakSnow = Math.max(6.0, Math.min(15.0, fontSize * 0.072));
      var midPeak = peakSnow * 0.65;

      function computeCapProfile(surfArr, maxArr, peak) {
        var look = Math.max(2, Math.round(4 / STEP));
        for (var c = 0; c < cw; c++) {
          if (surfArr[c] < 0) { maxArr[c] = 0; continue; }
          var leftY = c >= look && surfArr[c - look] >= 0 ? surfArr[c - look] : surfArr[c];
          var rightY = c < cw - look && surfArr[c + look] >= 0 ? surfArr[c + look] : surfArr[c];
          var slope = Math.abs(rightY - leftY) / (2 * look * STEP);
          if (slope > 1.25) { maxArr[c] = 0; continue; }
          var flatFactor = Math.max(0.22, 1 - slope * 0.55);
          var wx = c * STEP;
          var wave = 0.82 + 0.16 * Math.sin(wx * 0.12) + 0.09 * Math.cos(wx * 0.31);
          maxArr[c] = peak * flatFactor * wave;
        }
        var start = -1;
        for (var i = 0; i <= cw; i++) {
          var active = i < cw && maxArr[i] > 0.3 &&
            (start === -1 || Math.abs(surfArr[i] - surfArr[i - 1]) < 10);
          if (active && start === -1) start = i;
          else if (!active && start !== -1) {
            var len = i - start;
            if (len < Math.round(6 / STEP)) {
              for (var z = start; z < i; z++) maxArr[z] = 0;
            } else {
              var taper = Math.min(Math.round(9 / STEP), Math.floor(len * 0.32));
              for (var k = 0; k < taper; k++) {
                var f = Math.sin(((k + 0.25) / taper) * (Math.PI * 0.5));
                maxArr[start + k] *= f;
                maxArr[i - 1 - k] *= f;
              }
            }
            start = -1;
            if (i < cw && maxArr[i] > 0.3) start = i;
          }
        }
      }

      computeCapProfile(topY, topMax, peakSnow);
      computeCapProfile(midY, midMax, midPeak);

      for (var i = 0; i < cw; i++) {
        topPile[i] = topMax[i] * prevTopRatio;
        midPile[i] = midMax[i] * (prevTopRatio * 0.85);
      }

      /* 新春模式：同时从同一份像素轮廓扫描 P/T/F 横杠下方 0px 精准挂点，实现「檐上覆白雪，檐下挂红灯」 */
      if (springMode) {
        var prevLanterns = lanterns;
        lanterns = [];
        var candidateSpecs = [
          { idx: 0, ratio: 0.72, cordMul: 0.085, sizeMul: 0.94 },
          { idx: 4, ratio: 0.17, cordMul: 0.125, sizeMul: 1.00 },
          { idx: 4, ratio: 0.83, cordMul: 0.080, sizeMul: 0.88 },
          { idx: 6, ratio: 0.80, cordMul: 0.105, sizeMul: 0.96 }
        ];
        var minClearH = Math.max(26, fontSize * 0.24);
        candidateSpecs.forEach(function (spec, sIdx) {
          var gEl = glyphs[spec.idx];
          if (!gEl) return;
          var gx = Math.round(gEl.offsetLeft + gEl.offsetWidth * spec.ratio);
          if (gx < 4 || gx >= cw - 4) return;
          var foundBottom = -1;
          var inSolid = false;
          for (var y = 0; y < ch; y++) {
            var isSolid = img[(y * cw + gx) * 4 + 3] > 128;
            if (!inSolid && isSolid) {
              inSolid = true;
            } else if (inSolid && !isSolid) {
              var freeH = 0;
              for (var y2 = y; y2 < ch; y2++) {
                if (img[(y2 * cw + gx) * 4 + 3] > 128) break;
                freeH++;
              }
              if (freeH >= minClearH) {
                foundBottom = y;
                break;
              }
              inSolid = false;
            }
          }
          if (foundBottom > 0) {
            var oldLn = prevLanterns[lanterns.length];
            var cordLen = Math.max(8, Math.min(26, fontSize * spec.cordMul));
            var bodyW = Math.max(8, Math.min(15, fontSize * 0.068 * spec.sizeMul));
            var bodyH = Math.max(11, Math.min(21, fontSize * 0.095 * spec.sizeMul));
            lanterns.push({
              ax: gx * STEP,
              ay: foundBottom * STEP - 1,
              cord: cordLen,
              bw: bodyW,
              bh: bodyH,
              angle: oldLn ? oldLn.angle : ((sIdx % 2 === 0 ? 1 : -1) * 0.05),
              angVel: oldLn ? oldLn.angVel : 0,
              phase: oldLn ? oldLn.phase : (sIdx * 1.47 + Math.random() * 0.8)
            });
          }
        });
      }
    }

    function nudgeLanterns(px, py, impulse) {
      if (!springMode || !lanterns.length) return;
      for (var i = 0; i < lanterns.length; i++) {
        var ln = lanterns[i];
        var bobX = ln.ax + Math.sin(ln.angle) * (ln.cord + ln.bh * 0.5);
        var bobY = ln.ay + Math.cos(ln.angle) * (ln.cord + ln.bh * 0.5);
        var dist = Math.hypot(px - bobX, py - bobY);
        if (dist < 130) {
          var falloff = 1 - dist / 130;
          ln.angVel = Math.max(-7.2, Math.min(7.2, ln.angVel + impulse * falloff));
        }
      }
    }

    function getSpringSparkColors() {
      var tone = detectSurfaceTone(footer);
      if (tone === 'red') return ['#FFE27A', '#FFFDF2', '#FFD054'];
      if (tone === 'light') return ['#D92222', '#C98A18', '#F04438'];
      return ['#FF4A3D', '#FFD66B', '#FFF5CC'];
    }

    function getFooterLanternPalette() {
      var tone = detectSurfaceTone(footer);
      if (tone === 'red') return { tone: 'red', lanternFill: '#8F0C14', lanternStroke: '#FFE184', lanternCore: '#FFF5C4' };
      if (tone === 'light') return { tone: 'light', lanternFill: '#D92222', lanternStroke: '#C98A18', lanternCore: '#FFE08A' };
      return { tone: 'dark', lanternFill: '#EB2F28', lanternStroke: '#FFD66B', lanternCore: '#FFF3BF' };
    }

    measure();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { if (alive) measure(); });
    }
    var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(wordmark);
    window.addEventListener('resize', measure, { passive: true });

    function brushLayer(surfArr, pileArr, centerCol, radius, my, dir) {
      if (!surfArr || !pileArr) return;
      for (var c = Math.max(0, centerCol - radius); c <= Math.min(cols - 1, centerCol + radius); c++) {
        if (surfArr[c] >= 0 && Math.abs(my - surfArr[c]) < 44 && pileArr[c] > 0.6) {
          var dist = 1 - Math.abs(c - centerCol) / (radius + 1);
          var shed = pileArr[c] * dist * 0.48;
          pileArr[c] = Math.max(0.35, pileArr[c] - shed);
          if (Math.random() < 0.28 && dust.length < 75) {
            dust.push({
              x: c * STEP,
              y: surfArr[c] - pileArr[c],
              vx: dir * (18 + Math.random() * 44) + (Math.random() - 0.5) * 18,
              vy: -16 - Math.random() * 36,
              r: 1 + Math.random() * 1.6,
              alpha: 0.78,
              pixel: Math.random() < 0.35
            });
          }
        }
      }
    }

    function onWordmarkMove(e) {
      if (!topPile || !cols) return;
      var wr = wordmark.getBoundingClientRect();
      var mx = e.clientX - wr.left;
      var my = e.clientY - wr.top;
      var dx = mx - prevPtrX;
      if (Math.abs(dx) < 3) return;
      var dir = dx >= 0 ? 1 : -1;
      prevPtrX = mx;

      var centerCol = Math.round(mx / STEP);
      var radius = Math.round(28 / STEP);
      brushLayer(topY, topPile, centerCol, radius, my, dir);
      brushLayer(midY, midPile, centerCol, radius, my, dir);
      if (springMode) {
        nudgeLanterns(mx, my, Math.max(-3.6, Math.min(3.6, -dx * 0.085)));
      }
    }

    function onWordmarkClick(e) {
      if (!enableClickSparkle) return;
      var wr = wordmark.getBoundingClientRect();
      var mx = e.clientX - wr.left;
      var my = e.clientY - wr.top;
      var col = Math.max(0, Math.min(cols - 1, Math.round(mx / STEP)));
      var hasTop = topY && topY[col] >= 0;
      var hasMid = midY && midY[col] >= 0;
      var useMid = hasMid && (!hasTop || Math.abs(my - midY[col]) < Math.abs(my - topY[col]));
      var baseY = useMid ? midY[col] : (hasTop ? topY[col] : my);
      var rad = Math.round(24 / STEP);
      brushLayer(useMid ? midY : topY, useMid ? midPile : topPile, col, rad, baseY, 1);
      var sparkColors = springMode ? getSpringSparkColors() : null;
      if (springMode) nudgeLanterns(mx, baseY, (Math.random() < 0.5 ? -1 : 1) * 3.8);
      for (var k = 0; k < 10; k++) {
        if (dust.length > 90) break;
        var ang = -Math.PI * (0.15 + Math.random() * 0.7);
        var spd = 34 + Math.random() * 68;
        dust.push({
          x: mx + (Math.random() - 0.5) * 26,
          y: baseY - 2,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 12,
          r: 1.5 + Math.random() * 1.8,
          alpha: 0.95,
          pixel: true,
          color: (sparkColors && k % 2 === 0) ? sparkColors[k % sparkColors.length] : ''
        });
      }
    }

    wordmark.addEventListener('mousemove', onWordmarkMove, { passive: true });
    wordmark.addEventListener('click', onWordmarkClick);

    function isLightFooterBg() {
      var bg = window.getComputedStyle(footer).backgroundColor || '';
      var m = bg.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
      if (!m) return false;
      var lum = 0.299 * (+m[1]) + 0.587 * (+m[2]) + 0.114 * (+m[3]);
      return lum >= 150;
    }

    function drawSnowLayer(surfArr, pileArr) {
      if (!surfArr || !pileArr) return;
      var lightBg = isLightFooterBg();
      var start = -1;
      for (var c = 0; c <= cols; c++) {
        var has = c < cols && surfArr[c] >= 0 && pileArr[c] > 0.45 &&
                  (start === -1 || Math.abs(surfArr[c] - surfArr[c - 1]) < 14);
        if (has && start === -1) {
          start = c;
        } else if (!has && start !== -1) {
          var end = c - 1;
          if (end - start >= 4) {
            var xStart = start + 1;
            var xEnd = end - 1;
            ctx.beginPath();
            for (var i = xStart; i <= xEnd; i++) {
              var sx = i * STEP + 0.5;
              var sy = surfArr[i] + 0.8;
              if (i === xStart) ctx.moveTo(sx, sy);
              else ctx.lineTo(sx, sy);
            }
            ctx.strokeStyle = lightBg ? 'rgba(110, 146, 198, 0.52)' : 'rgba(128, 168, 232, 0.64)';
            ctx.lineWidth = 2.0;
            ctx.lineCap = 'butt';
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(xStart * STEP + 0.5, surfArr[xStart] + 0.6);
            for (var j = xStart; j <= xEnd; j++) {
              var tx = j * STEP + 0.5;
              var ty = surfArr[j] - pileArr[j];
              ctx.lineTo(tx, ty);
            }
            ctx.lineTo(xEnd * STEP + 0.5, surfArr[xEnd] + 0.6);
            for (var k = xEnd; k >= xStart; k--) {
              ctx.lineTo(k * STEP + 0.5, surfArr[k] + 0.8);
            }
            ctx.closePath();

            var minY = 9999, maxY = 0;
            for (var m = xStart; m <= xEnd; m++) {
              var topPt = surfArr[m] - pileArr[m];
              if (topPt < minY) minY = topPt;
              if (surfArr[m] > maxY) maxY = surfArr[m];
            }
            var grad = ctx.createLinearGradient(0, minY, 0, maxY + 2);
            if (lightBg) {
              grad.addColorStop(0, '#f8fbff');
              grad.addColorStop(0.62, '#e6f0fc');
              grad.addColorStop(1, '#c9dcf6');
              ctx.save();
              ctx.shadowColor = 'rgba(92, 124, 172, 0.24)';
              ctx.shadowBlur = 4;
              ctx.shadowOffsetY = 1;
              ctx.fillStyle = grad;
              ctx.fill();
              ctx.restore();
              ctx.strokeStyle = 'rgba(138, 168, 212, 0.52)';
              ctx.lineWidth = 1;
              ctx.stroke();
            } else {
              grad.addColorStop(0, '#ffffff');
              grad.addColorStop(0.68, '#eef5ff');
              grad.addColorStop(1, '#cadcf9');
              ctx.fillStyle = grad;
              ctx.fill();
            }
          }
          start = -1;
          if (c < cols && surfArr[c] >= 0 && pileArr[c] > 0.45) {
            start = c;
          }
        }
      }
    }

    function isFooterVisible() {
      if (footer.classList.contains('is-raised')) return true;
      var docH = document.documentElement.scrollHeight;
      var winH = window.innerHeight;
      return window.scrollY + winH >= docH - footer.offsetHeight - 140;
    }

    var gustWave = { active: false, x: 0 };

    var lastTime = performance.now();
    function tick(now) {
      if (!alive) return;
      rafId = requestAnimationFrame(tick);
      if (document.hidden || !cols || !isFooterVisible()) { lastTime = now; return; }

      var dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      /* 波浪式微风从左至右逐像素平滑横扫 PlayTAFA 全部 8 个字母的顶面与中层横杠 */
      if (gustWave.active) {
        var prevCol = Math.floor(gustWave.x);
        gustWave.x += Math.max(cols * 1.45, 900) * dt;
        var nextCol = Math.min(cols - 1, Math.floor(gustWave.x));
        if (springMode && lanterns.length) {
          for (var li = 0; li < lanterns.length; li++) {
            var lx = lanterns[li].ax / STEP;
            if (lx >= prevCol && lx <= nextCol) {
              lanterns[li].angVel -= 3.2;
            }
          }
        }
        for (var gc = Math.max(0, prevCol); gc <= nextCol; gc++) {
          var softFactor = 0.48 + 0.08 * Math.sin(gc * 0.06);
          if (topY[gc] >= 0 && topPile[gc] > 0.7) {
            topPile[gc] = Math.max(0.35, topPile[gc] * softFactor);
            if (gc % 6 === 0 && Math.random() < 0.65 && dust.length < 180) {
              dust.push({
                x: gc * STEP,
                y: topY[gc] - topPile[gc] - 1,
                vx: 54 + Math.random() * 88,
                vy: -26 - Math.random() * 52,
                r: 1.3 + Math.random() * 1.9,
                alpha: 0.94,
                pixel: Math.random() < 0.45
              });
            }
          }
          if (midY[gc] >= 0 && midPile[gc] > 0.6) {
            midPile[gc] = Math.max(0.3, midPile[gc] * softFactor);
            if (gc % 6 === 0 && Math.random() < 0.6 && dust.length < 180) {
              dust.push({
                x: gc * STEP,
                y: midY[gc] - midPile[gc] - 1,
                vx: 46 + Math.random() * 76,
                vy: -20 - Math.random() * 40,
                r: 1.2 + Math.random() * 1.6,
                alpha: 0.88,
                pixel: Math.random() < 0.45
              });
            }
          }
        }
        if (gustWave.x >= cols) gustWave.active = false;
      }

      if (isSnowFalling) {
        var growRate = 0.24 * dt;
        for (var c = 0; c < cols; c++) {
          if (topMax[c] > 0 && topPile[c] < topMax[c]) {
            topPile[c] = Math.min(topMax[c], topPile[c] + growRate * (0.85 + 0.3 * Math.random()));
          }
          if (midMax[c] > 0 && midPile[c] < midMax[c]) {
            midPile[c] = Math.min(midMax[c], midPile[c] + growRate * 0.6);
          }
        }
      }

      /* 柔和雪面自然松弛平滑（同一连续台面内消除任何锯齿与尖刺，保持蓬松雪坡手感） */
      var relax = Math.min(0.32, dt * 8.0);
      for (var sc = 1; sc < cols - 1; sc++) {
        if (topY[sc] >= 0 && topY[sc - 1] >= 0 && topY[sc + 1] >= 0 &&
            Math.abs(topY[sc] - topY[sc - 1]) < 8 && Math.abs(topY[sc] - topY[sc + 1]) < 8) {
          topPile[sc] += ((topPile[sc - 1] + topPile[sc + 1]) * 0.5 - topPile[sc]) * relax;
        }
        if (midY[sc] >= 0 && midY[sc - 1] >= 0 && midY[sc + 1] >= 0 &&
            Math.abs(midY[sc] - midY[sc - 1]) < 8 && Math.abs(midY[sc] - midY[sc + 1]) < 8) {
          midPile[sc] += ((midPile[sc - 1] + midPile[sc + 1]) * 0.5 - midPile[sc]) * relax;
        }
      }

      ctx.clearRect(0, 0, W, H);
      drawSnowLayer(midY, midPile);
      drawSnowLayer(topY, topPile);

      if (springMode && lanterns.length) {
        var tSec = now * 0.001;
        var lPal = getFooterLanternPalette();
        for (var lnIdx = 0; lnIdx < lanterns.length; lnIdx++) {
          var ln = lanterns[lnIdx];
          if (!reduced) {
            var wind = Math.sin(tSec * 1.15 + ln.phase) * 0.36 + Math.sin(tSec * 2.3 + ln.phase * 1.7) * 0.14;
            var acc = -14.5 * Math.sin(ln.angle) - 2.15 * ln.angVel + wind;
            ln.angVel += acc * dt;
            ln.angle += ln.angVel * dt;
            if (ln.angle > 0.95) { ln.angle = 0.95; ln.angVel *= -0.4; }
            if (ln.angle < -0.95) { ln.angle = -0.95; ln.angVel *= -0.4; }
          } else {
            ln.angle = 0;
          }
          drawSpringMiniLantern(ctx, ln, lPal, tSec, false);
        }
      }

      for (var i = dust.length - 1; i >= 0; i--) {
        var p = dust[i];
        p.vy += 120 * dt;
        p.vx *= Math.pow(0.28, dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.alpha -= dt * 0.82;
        if (p.alpha <= 0.02 || p.y > H + 10) {
          dust.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
        if (p.pixel) {
          var px = Math.round(p.x), py = Math.round(p.y);
          ctx.fillStyle = p.color || '#ffffff';
          ctx.fillRect(px - 2, py, 5, 1);
          ctx.fillRect(px, py - 2, 1, 5);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = p.color || '#f0f6ff';
          ctx.fill();
        }
        ctx.restore();
      }
    }
    rafId = requestAnimationFrame(tick);

    /* 接收 main.js 四个手柄键帽（× ○ △ □）的落地、滑行与起跳物理碰撞 */
    function handlePadImpact(hitX, hitY, impactVy, vx, radiusPx, kind) {
      if (!cols || !topPile) return;
      var col = Math.max(0, Math.min(cols - 1, Math.round(hitX / STEP)));
      var hasTop = topY && topY[col] >= 0;
      var hasMid = midY && midY[col] >= 0;
      var useMid = hasMid && (!hasTop || Math.abs(hitY - midY[col]) < Math.abs(hitY - topY[col]));
      var surfArr = useMid ? midY : topY;
      var pileArr = useMid ? midPile : topPile;
      var maxArr = useMid ? midMax : topMax;
      if (!surfArr || !pileArr || surfArr[col] < 0) return;
      if (Math.abs(hitY - surfArr[col]) > 46) return;

      var rCols = Math.max(4, Math.round((radiusPx || 14) * (kind === 'slide' ? 0.95 : 1.35) / STEP));
      var strength = Math.min(1, Math.abs(impactVy || 160) / 420);
      var shedAmount = 0;

      for (var c = Math.max(0, col - rCols); c <= Math.min(cols - 1, col + rCols); c++) {
        if (surfArr[c] < 0 || Math.abs(surfArr[c] - surfArr[col]) > 14) continue;
        var norm = Math.abs(c - col) / (rCols + 0.5);
        var bell = Math.cos(norm * Math.PI * 0.5);
        if (bell <= 0) continue;
        var ratio = kind === 'slide' ? (0.16 * bell) : (kind === 'jump' ? (0.34 * bell) : ((0.42 + 0.36 * strength) * bell));
        var before = pileArr[c];
        if (before > 0.45) {
          var next = Math.max(0.25, before * (1 - ratio));
          shedAmount += (before - next);
          pileArr[c] = next;
        }
      }

      if (kind === 'land' && maxArr && shedAmount > 1.5) {
        for (var side = -1; side <= 1; side += 2) {
          for (var k = 1; k <= 4; k++) {
            var ec = col + side * (rCols + k);
            if (ec >= 0 && ec < cols && surfArr[ec] >= 0 && maxArr[ec] > 0 && Math.abs(surfArr[ec] - surfArr[col]) < 10) {
              pileArr[ec] = Math.min(maxArr[ec] * 1.18, pileArr[ec] + 0.35 * (1 - k / 5));
            }
          }
        }
      }

      if (springMode && kind !== 'slide') {
        nudgeLanterns(hitX, hitY, ((vx || 0) >= 0 ? -1 : 1) * (1.2 + strength * 2.0));
      }
      if (shedAmount < (kind === 'slide' ? 0.8 : 1.0)) return;
      var puffCount = kind === 'slide'
        ? (Math.random() < 0.45 ? 1 : 0)
        : (kind === 'jump' ? (3 + Math.round(strength * 2)) : (4 + Math.round(strength * 6)));
      var sparkColors = springMode ? getSpringSparkColors() : null;

      for (var p = 0; p < puffCount; p++) {
        if (dust.length >= 120) break;
        var spread = (Math.random() - 0.5) * 2.1;
        var speedX = (vx || 0) * (kind === 'jump' ? -0.18 : 0.22) + spread * (34 + 46 * strength);
        var speedY = -(24 + Math.random() * (44 + 54 * strength));
        var isWarmSpark = Boolean(sparkColors && p % 3 === 0);
        dust.push({
          x: hitX + (Math.random() - 0.5) * (radiusPx || 14) * 1.1,
          y: surfArr[col] - Math.min(3, pileArr[col]),
          vx: speedX,
          vy: speedY,
          r: 1.0 + Math.random() * 1.7,
          alpha: isWarmSpark ? 0.96 : (0.72 + Math.random() * 0.24),
          pixel: isWarmSpark || Math.random() < 0.38,
          color: isWarmSpark ? sparkColors[p % sparkColors.length] : ''
        });
      }
    }

    /* 一阵轻柔微风从左至右波浪式拂过 PlayTAFA 全部字母积雪 */
    function gustWordmark() {
      if (!cols || !topPile) return;
      gustWave.active = true;
      gustWave.x = 0;
    }

    window.PlaytafaSeasonal.onWordmarkImpact = handlePadImpact;

    addTeardown(function () {
      alive = false;
      cancelAnimationFrame(rafId);
      if (window.PlaytafaSeasonal && window.PlaytafaSeasonal.onWordmarkImpact === handlePadImpact) {
        window.PlaytafaSeasonal.onWordmarkImpact = null;
      }
      if (ro) ro.disconnect();
      window.removeEventListener('resize', measure);
      wordmark.removeEventListener('mousemove', onWordmarkMove);
      wordmark.removeEventListener('click', onWordmarkClick);
      wordmark.classList.remove('is-seasonal-interactive');
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    });

    return { gust: gustWordmark };
  }

  /* =========================================================================
   * 3. 纯粹冬日微互动（无圣诞符号、无弹窗祝福语：页脚「❄ 拂雪」+ 密语 snow）
   * ========================================================================= */
  function mountWinterInteractions(snowController, wordmarkController) {
    var gustTimer = null;
    function triggerWinterGust(btnEl) {
      var ox = null, oy = null;
      if (btnEl) {
        var r = btnEl.getBoundingClientRect();
        ox = r.left + r.width * 0.5;
        oy = r.top + r.height * 0.5;
      }
      if (snowController && typeof snowController.burst === 'function') {
        snowController.burst(ox, oy);
      }
      if (wordmarkController && typeof wordmarkController.gust === 'function') {
        wordmarkController.gust();
      }
      if (btnEl) {
        var label = btnEl.querySelector('span');
        if (label) label.textContent = '拂雪中…';
        btnEl.classList.remove('is-gust');
        void btnEl.offsetWidth;
        btnEl.classList.add('is-gust');
        if (gustTimer) clearTimeout(gustTimer);
        gustTimer = setTimeout(function () {
          btnEl.classList.remove('is-gust');
          if (label) label.textContent = '冬日拂雪';
        }, 1800);
      }
    }

    var legalEl = document.querySelector('.site-footer .legal');
    var footEggBtn = null;
    if (legalEl) {
      footEggBtn = document.createElement('button');
      footEggBtn.type = 'button';
      footEggBtn.className = 'pt-footer-egg';
      footEggBtn.setAttribute('aria-label', '拂起一阵冬雪');
      footEggBtn.title = '拂起一阵微雪';
      footEggBtn.innerHTML =
        '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">' +
          '<path d="M8 2v12M2.8 5l10.4 6M13.2 5L2.8 11"/>' +
        '</svg>' +
        '<span>冬日拂雪</span>';
      footEggBtn.addEventListener('click', function (e) {
        e.preventDefault();
        triggerWinterGust(footEggBtn);
      });
      legalEl.appendChild(footEggBtn);
    }

    /* 键盘微互动：任意非输入区键入 "snow" 悄然唤起一阵微风落雪 */
    function onSecretKey(e) {
      var tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
      if (!e.key || e.key.length !== 1) return;
      state.keyBuffer = (state.keyBuffer + e.key.toLowerCase()).slice(-6);
      if (state.keyBuffer.slice(-4) === 'snow') {
        state.keyBuffer = '';
        triggerWinterGust(footEggBtn);
      }
    }
    window.addEventListener('keydown', onSecretKey);

    addTeardown(function () {
      if (gustTimer) clearTimeout(gustTimer);
      window.removeEventListener('keydown', onSecretKey);
      if (footEggBtn && footEggBtn.parentNode) footEggBtn.parentNode.removeChild(footEggBtn);
    });
  }

  /* =========================================================================
   * 4. 新年春节主题（纯粹极简美学：流金朱砂微屑 + 极简像素烟花 + 页脚微灯笼火花联动）
   * ========================================================================= */
  function detectSurfaceTone(el) {
    if (!el) return 'dark';
    var bg = window.getComputedStyle(el).backgroundColor || '';
    var m = bg.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    if (!m) return 'dark';
    var r = +m[1], g = +m[2], b = +m[3];
    if (r > 180 && g < 75 && b < 85) return 'red';
    var lum = 0.299 * r + 0.587 * g + 0.114 * b;
    return lum >= 150 ? 'light' : 'dark';
  }

  function getPageTone() {
    var pageEl = document.querySelector('.page') || document.body;
    return detectSurfaceTone(pageEl);
  }

  /* =========================================================================
   * 6. 新春真实「放烟花」引擎（升空拖尾 → 球形盛放 → 重力垂丝 → 尾星闪烁）
   *    - 鼠标任意点击：呼啸升空并在点击处盛放真实长尾烟花（替代默认 × ○ □ △）
   *    - 页面偶发彩蛋：定时从屏幕两侧低频升空绽放惊喜烟花（避开正文中心与顶栏）
   *    - 页脚礼花互动：驱动「新春焰火」与密语五连礼花
   * ========================================================================= */
  function mountSpringFireworks(intensity, enableAutoFirework, enableClickFirework) {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return { salute: function () {}, launchAt: function () {} };

    var canvas = document.createElement('canvas');
    canvas.id = 'pt-spring-click-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);

    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = window.innerWidth;
    var H = window.innerHeight;
    var rockets = [];
    var strands = [];
    var embers = [];
    var flashes = [];
    var timers = [];
    var autoTimer = null;
    var rafId = 0;
    var running = false;
    var alive = true;
    var lastTime = 0;
    var shellCounter = 0;

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    function detectViewportTone(targetY) {
      var footerEl = document.querySelector('.site-footer');
      var footerOpen = footerEl && (footerEl.classList.contains('is-raised') ||
        (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - footerEl.offsetHeight * 0.55));
      if (footerOpen) return detectSurfaceTone(footerEl);
      var heroEl = document.querySelector('.hero-banner');
      if (heroEl) {
        var hr = heroEl.getBoundingClientRect();
        var checkY = typeof targetY === 'number' ? targetY : (H * 0.28);
        if (hr.bottom > checkY && hr.top < checkY) return 'dark';
      }
      return getPageTone();
    }

    function detectClickTone(target) {
      if (target && target.closest) {
        var footerEl = target.closest('.site-footer');
        if (footerEl) return detectSurfaceTone(footerEl);
        if (target.closest('[data-cursor="light"]')) return 'dark';
      }
      return getPageTone();
    }

    function pickFireworkTheme(tone, styleIdx) {
      if (tone === 'red') {
        var redThemes = [
          { outer: ['#FFE27A', '#FFF6CC', '#FFB833'], inner: ['#FFFDF4', '#FFE999'], tip: '#FFFFFF', glow: 'rgba(255, 232, 138, 0.42)', rocket: '#FFF3B8' },
          { outer: ['#FFD559', '#FFAE2B', '#FFF0B8'], inner: ['#FFFDF2', '#FFE17D'], tip: '#FFFFFF', glow: 'rgba(255, 214, 96, 0.40)', rocket: '#FFE48C' },
          { outer: ['#FFFDF2', '#FFE07D', '#FF9F68'], inner: ['#FFE89E', '#FFFFFF'], tip: '#FFFFFF', glow: 'rgba(255, 240, 180, 0.42)', rocket: '#FFF8DB' }
        ];
        return redThemes[styleIdx % redThemes.length];
      }
      if (tone === 'light') {
        var lightThemes = [
          { outer: ['#D91C16', '#F24423', '#E08800'], inner: ['#F29F05', '#E62E22'], tip: '#FFF2B2', glow: 'rgba(235, 92, 36, 0.24)', rocket: '#D9531E' },
          { outer: ['#D98200', '#F0A500', '#C95B00'], inner: ['#E63922', '#F5B82E'], tip: '#FFF4C2', glow: 'rgba(232, 152, 18, 0.24)', rocket: '#D97B00' },
          { outer: ['#C81D4E', '#E83228', '#E39200'], inner: ['#F2A900', '#FF5A36'], tip: '#FFF3C4', glow: 'rgba(220, 48, 72, 0.22)', rocket: '#D62839' }
        ];
        return lightThemes[styleIdx % lightThemes.length];
      }
      var darkThemes = [
        { outer: ['#FF3B30', '#FF6E40', '#FFD45E'], inner: ['#FFE899', '#FFFDF0'], tip: '#FFFFFF', glow: 'rgba(255, 168, 76, 0.42)', rocket: '#FFE394' },
        { outer: ['#FFD35C', '#FFAE33', '#FFF0B8'], inner: ['#FFF9DF', '#FF7A45'], tip: '#FFFFFF', glow: 'rgba(255, 210, 96, 0.44)', rocket: '#FFF0B3' },
        { outer: ['#FF4668', '#FF6B3D', '#FFD86B'], inner: ['#FFF6D6', '#FF8E6E'], tip: '#FFFFFF', glow: 'rgba(255, 118, 128, 0.40)', rocket: '#FFD980' }
      ];
      return darkThemes[styleIdx % darkThemes.length];
    }

    function ensureLoop() {
      if (!running && alive) {
        running = true;
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    }

    function detonateFirework(cx, cy, tone, scale, forcedStyle) {
      var style = typeof forcedStyle === 'number' ? forcedStyle : (shellCounter++ % 3);
      var theme = pickFireworkTheme(tone, style);
      var s = scale || 1;
      var isWillow = style === 1;
      var isCrackle = style === 2;

      /* 1. 炸开瞬间柔和中心暖光晕 */
      flashes.push({
        x: cx,
        y: cy,
        life: 0,
        maxLife: 0.30,
        maxR: (isWillow ? 92 : 78) * s,
        color: theme.glow,
        tip: theme.tip
      });

      /* 2. 主烟花球面放射流光束（含 3D 球面分布与长拖尾） */
      var outerCount = Math.round((isWillow ? 30 : 36) * Math.min(1.25, Math.max(0.82, s)));
      var baseAngle = Math.random() * Math.PI * 2;
      for (var i = 0; i < outerCount; i++) {
        var ang = baseAngle + (i / outerCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
        var depthFactor = i % 4 === 0 ? (0.58 + Math.random() * 0.28) : (0.86 + Math.random() * 0.22);
        var speed = (isWillow ? 225 : 250) * s * depthFactor;
        var col = theme.outer[i % theme.outer.length];
        strands.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - (isWillow ? 18 : 10),
          life: 0,
          maxLife: (isWillow ? 1.38 : 1.05) + Math.random() * 0.38,
          gravity: isWillow ? 158 : 122,
          drag: isWillow ? 0.26 : 0.20,
          width: (isWillow ? 2.1 : 2.3) * Math.min(1.2, s),
          color: col,
          tipColor: theme.tip,
          trailMax: isWillow ? 13 : 10,
          trail: [{ x: cx, y: cy }],
          twinkle: Math.random() * Math.PI * 2,
          crackle: isCrackle && (i % 2 === 0),
          crackled: false
        });
      }

      /* 3. 内层对比色花芯（双层牡丹/菊花层次） */
      var innerCount = Math.round((isWillow ? 10 : 16) * Math.min(1.2, Math.max(0.8, s)));
      for (var j = 0; j < innerCount; j++) {
        var iAng = baseAngle + ((j + 0.5) / innerCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.18;
        var iSpeed = (108 + Math.random() * 52) * s;
        strands.push({
          x: cx,
          y: cy,
          vx: Math.cos(iAng) * iSpeed,
          vy: Math.sin(iAng) * iSpeed - 8,
          life: 0,
          maxLife: 0.78 + Math.random() * 0.28,
          gravity: 105,
          drag: 0.19,
          width: 1.7 * Math.min(1.15, s),
          color: theme.inner[j % theme.inner.length],
          tipColor: theme.tip,
          trailMax: 8,
          trail: [{ x: cx, y: cy }],
          twinkle: Math.random() * Math.PI * 2,
          crackle: false,
          crackled: false
        });
      }

      if (strands.length > 520) strands.splice(0, strands.length - 520);
      ensureLoop();
    }

    function launchShell(sx, sy, tx, ty, tone, scale, forcedStyle) {
      var dist = Math.hypot(tx - sx, ty - sy);
      var dur = Math.max(0.18, Math.min(0.48, dist / 940));
      var style = typeof forcedStyle === 'number' ? forcedStyle : (shellCounter++ % 3);
      var theme = pickFireworkTheme(tone, style);
      rockets.push({
        sx: sx,
        sy: sy,
        tx: tx,
        ty: ty,
        x: sx,
        y: sy,
        t: 0,
        dur: dur,
        tone: tone,
        scale: scale || 1,
        style: style,
        color: theme.rocket,
        tipColor: theme.tip,
        trail: [{ x: sx, y: sy }]
      });
      ensureLoop();
    }

    function spawnClickFirework(clientX, clientY, target) {
      /* 鼠标点击 0ms 原地直接球形绽放，去掉升空前摇，干脆利落 */
      var tone = detectClickTone(target);
      detonateFirework(clientX, clientY, tone, 0.94 + Math.random() * 0.18);
    }

    function launchAt(clientX, clientY, mini) {
      var tone = detectViewportTone();
      var sx = typeof clientX === 'number' ? clientX : W * (0.25 + Math.random() * 0.5);
      var sy = typeof clientY === 'number' ? clientY : H * 0.88;
      var rise = mini ? Math.min(H * 0.30, 190 + Math.random() * 80) : Math.min(H * 0.50, 280 + Math.random() * 140);
      var tx = Math.max(70, Math.min(W - 70, sx + (Math.random() - 0.5) * 80));
      var ty = Math.max(84, Math.min(H * 0.56, sy - rise));
      launchShell(sx, sy, tx, ty, tone, mini ? 0.92 : 1.15);
    }

    function salute() {
      var tone = detectViewportTone();
      var plan = [
        { delay: 0,   sx: W * 0.25, tx: W * (0.21 + Math.random() * 0.06), ty: H * (0.24 + Math.random() * 0.10), scale: 1.08, style: 0 },
        { delay: 220, sx: W * 0.52, tx: W * (0.47 + Math.random() * 0.06), ty: H * (0.18 + Math.random() * 0.08), scale: 1.24, style: 1 },
        { delay: 440, sx: W * 0.78, tx: W * (0.73 + Math.random() * 0.06), ty: H * (0.24 + Math.random() * 0.10), scale: 1.10, style: 2 },
        { delay: 720, sx: W * 0.38, tx: W * (0.35 + Math.random() * 0.06), ty: H * (0.28 + Math.random() * 0.08), scale: 1.02, style: 1 },
        { delay: 900, sx: W * 0.66, tx: W * (0.62 + Math.random() * 0.06), ty: H * (0.26 + Math.random() * 0.08), scale: 1.06, style: 0 }
      ];
      plan.forEach(function (it) {
        var tid = setTimeout(function () {
          if (!alive) return;
          launchShell(it.sx, H + 10, it.tx, it.ty, tone, it.scale, it.style);
        }, it.delay);
        timers.push(tid);
      });
    }

    /* 页面偶发惊喜烟花彩蛋（避开阅读正中区域与顶部导航，从屏幕左右两侧优雅升空） */
    function scheduleAutoFirework(firstLaunch) {
      if (!alive || !enableAutoFirework) return;
      var delay;
      if (firstLaunch) {
        delay = intensity === 'medium' ? 1800 : 3200;
      } else {
        delay = intensity === 'medium'
          ? (4800 + Math.random() * 3600)
          : (8500 + Math.random() * 5500);
      }
      autoTimer = setTimeout(function () {
        if (!alive) return;
        if (!document.hidden && rockets.length < 2) {
          var leftSide = Math.random() < 0.5;
          var tx = leftSide
            ? W * (0.11 + Math.random() * 0.15)
            : W * (0.74 + Math.random() * 0.15);
          var ty = H * (0.18 + Math.random() * 0.22);
          var sx = tx + (Math.random() - 0.5) * 48;
          var tone = detectViewportTone(ty);
          var scale = intensity === 'medium' ? (0.95 + Math.random() * 0.20) : (0.85 + Math.random() * 0.18);
          launchShell(sx, H + 12, tx, ty, tone, scale);
        }
        scheduleAutoFirework(false);
      }, delay);
    }
    if (enableAutoFirework) {
      scheduleAutoFirework(true);
    }

    function tick(now) {
      if (!alive) return;
      var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      var t = now * 0.001;

      ctx.clearRect(0, 0, W, H);

      /* 1. 发射升空尾迹火箭 */
      for (var r = rockets.length - 1; r >= 0; r--) {
        var rk = rockets[r];
        rk.t += dt;
        var p = Math.min(1, rk.t / rk.dur);
        var ease = 1 - Math.pow(1 - p, 2.15);
        var prevX = rk.x;
        var prevY = rk.y;
        rk.x = rk.sx + (rk.tx - rk.sx) * ease;
        rk.y = rk.sy + (rk.ty - rk.sy) * ease;
        rk.trail.push({ x: rk.x, y: rk.y });
        if (rk.trail.length > 12) rk.trail.shift();

        /* 升空时沿途洒落细碎火星 */
        if (Math.random() < 0.72 && embers.length < 180) {
          embers.push({
            x: rk.x + (Math.random() - 0.5) * 2.5,
            y: rk.y + 2,
            vx: (Math.random() - 0.5) * 32 - (rk.x - prevX) * 0.6,
            vy: 20 + Math.random() * 44,
            life: 0,
            maxLife: 0.28 + Math.random() * 0.22,
            size: 1.2 + Math.random() * 0.9,
            color: rk.color
          });
        }

        if (rk.trail.length > 1) {
          for (var ti = 1; ti < rk.trail.length; ti++) {
            var frac = ti / rk.trail.length;
            ctx.save();
            ctx.globalAlpha = frac * 0.85;
            ctx.strokeStyle = rk.color;
            ctx.lineWidth = 0.8 + frac * 2.1;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(rk.trail[ti - 1].x, rk.trail[ti - 1].y);
            ctx.lineTo(rk.trail[ti].x, rk.trail[ti].y);
            ctx.stroke();
            ctx.restore();
          }
        }
        ctx.save();
        ctx.fillStyle = rk.tipColor;
        ctx.beginPath();
        ctx.arc(rk.x, rk.y, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (p >= 1) {
          detonateFirework(rk.tx, rk.ty, rk.tone, rk.scale, rk.style);
          rockets.splice(r, 1);
        }
      }

      /* 2. 炸开瞬间柔和中心光晕 */
      for (var f = flashes.length - 1; f >= 0; f--) {
        var fl = flashes[f];
        fl.life += dt;
        if (fl.life >= fl.maxLife) {
          flashes.splice(f, 1);
          continue;
        }
        var fp = fl.life / fl.maxLife;
        var radR = fl.maxR * (0.28 + 0.72 * (1 - Math.pow(1 - fp, 2.2)));
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - fp);
        var grad = ctx.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, radR);
        grad.addColorStop(0, fl.color);
        grad.addColorStop(1, 'rgba(255, 220, 120, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(fl.x, fl.y, radR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      /* 3. 烟花弧线长拖尾束 */
      for (var i = strands.length - 1; i >= 0; i--) {
        var sp = strands[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          strands.splice(i, 1);
          continue;
        }
        var prog = sp.life / sp.maxLife;
        var drag = Math.pow(sp.drag, dt);
        sp.vx *= drag;
        sp.vy = sp.vy * drag + sp.gravity * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.trail.push({ x: sp.x, y: sp.y });
        if (sp.trail.length > sp.trailMax) sp.trail.shift();

        if (sp.crackle && !sp.crackled && prog > 0.62) {
          sp.crackled = true;
          for (var ck = 0; ck < 3; ck++) {
            if (embers.length >= 220) break;
            var cAng = Math.random() * Math.PI * 2;
            var cSpd = 28 + Math.random() * 52;
            embers.push({
              x: sp.x,
              y: sp.y,
              vx: Math.cos(cAng) * cSpd,
              vy: Math.sin(cAng) * cSpd,
              life: 0,
              maxLife: 0.26 + Math.random() * 0.22,
              size: 1.5,
              color: sp.tipColor,
              sparkle: true
            });
          }
        }

        var alpha = prog < 0.62 ? (1 - prog * 0.22) : Math.max(0, (1 - prog) / 0.38);
        if (prog > 0.56) {
          alpha *= 0.62 + 0.38 * Math.sin(t * 30 + sp.twinkle);
        }

        var len = sp.trail.length;
        if (len > 1) {
          for (var seg = 1; seg < len; seg++) {
            var segFrac = seg / (len - 1);
            ctx.save();
            ctx.globalAlpha = Math.max(0, alpha * segFrac * 0.92);
            ctx.strokeStyle = sp.color;
            ctx.lineWidth = Math.max(0.65, sp.width * segFrac * (1 - prog * 0.28));
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(sp.trail[seg - 1].x, sp.trail[seg - 1].y);
            ctx.lineTo(sp.trail[seg].x, sp.trail[seg].y);
            ctx.stroke();
            ctx.restore();
          }
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha * 1.05));
        ctx.fillStyle = prog < 0.45 ? sp.tipColor : sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, Math.max(0.8, sp.width * 0.58 * (1 - prog * 0.35)), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      /* 4. 升空火星 & 尾星噼啪闪点 */
      for (var e = embers.length - 1; e >= 0; e--) {
        var em = embers[e];
        em.life += dt;
        if (em.life >= em.maxLife) {
          embers.splice(e, 1);
          continue;
        }
        var ep = em.life / em.maxLife;
        em.vx *= Math.pow(0.35, dt);
        em.vy += 95 * dt;
        em.x += em.vx * dt;
        em.y += em.vy * dt;

        ctx.save();
        ctx.globalAlpha = Math.max(0, (1 - ep) * (em.sparkle ? 0.95 : 0.78));
        ctx.fillStyle = em.color;
        if (em.sparkle) {
          var ex = Math.round(em.x);
          var ey = Math.round(em.y);
          ctx.fillRect(ex - 2, ey, 5, 1);
          ctx.fillRect(ex, ey - 2, 1, 5);
        } else {
          ctx.beginPath();
          ctx.arc(em.x, em.y, em.size * (1 - ep * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (rockets.length || strands.length || embers.length || flashes.length) {
        rafId = requestAnimationFrame(tick);
      } else {
        running = false;
      }
    }

    function handlePointerClick(e) {
      if (!e || typeof e.clientX !== 'number') return false;
      if (e.target && e.target.closest && e.target.closest('.pt-footer-egg--spring')) {
        return true;
      }
      spawnClickFirework(e.clientX, e.clientY, e.target);
      return true;
    }

    if (enableClickFirework) {
      window.PlaytafaSeasonal.onPointerClick = handlePointerClick;
    }

    addTeardown(function () {
      alive = false;
      running = false;
      cancelAnimationFrame(rafId);
      if (autoTimer) clearTimeout(autoTimer);
      while (timers.length) clearTimeout(timers.pop());
      if (window.PlaytafaSeasonal && window.PlaytafaSeasonal.onPointerClick === handlePointerClick) {
        window.PlaytafaSeasonal.onPointerClick = null;
      }
      window.removeEventListener('resize', resize);
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    });

    return {
      salute: salute,
      launchAt: launchAt
    };
  }

  /* =========================================================================
   * 6.5 顶部导航栏 & 首页首屏 Banner 底边极简几何微灯笼（实时钟摆物理 + 鼠标/滚动微风）
   * ========================================================================= */
  function drawSpringMiniLantern(ctx, ln, pal, t, showTopKnot) {
    var glowPulse = 0.65 + 0.35 * Math.sin(t * 2.2 + ln.phase);
    ctx.save();
    ctx.translate(ln.ax, ln.ay);

    if (showTopKnot) {
      ctx.fillStyle = pal.lanternStroke;
      ctx.beginPath();
      ctx.arc(0, 0.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.rotate(ln.angle);

    /* 纤细金线 */
    ctx.strokeStyle = pal.lanternStroke;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, ln.cord);
    ctx.stroke();

    /* 柔和内暖光晕 */
    var cy = ln.cord + ln.bh * 0.5;
    var rad = ctx.createRadialGradient(0, cy, 1, 0, cy, ln.bh * 1.25);
    rad.addColorStop(0, pal.tone === 'light'
      ? 'rgba(230, 56, 38, ' + (0.22 * glowPulse).toFixed(3) + ')'
      : 'rgba(255, 198, 88, ' + (0.34 * glowPulse).toFixed(3) + ')');
    rad.addColorStop(1, 'rgba(255, 198, 88, 0)');
    ctx.fillStyle = rad;
    ctx.beginPath();
    ctx.arc(0, cy, ln.bh * 1.25, 0, Math.PI * 2);
    ctx.fill();

    /* 极简几何圆角灯身 */
    var bx = -ln.bw * 0.5;
    var by = ln.cord;
    var rCorner = Math.min(ln.bw * 0.45, 5.5);
    ctx.beginPath();
    ctx.moveTo(bx + rCorner, by);
    ctx.lineTo(bx + ln.bw - rCorner, by);
    ctx.quadraticCurveTo(bx + ln.bw, by, bx + ln.bw, by + rCorner);
    ctx.lineTo(bx + ln.bw, by + ln.bh - rCorner);
    ctx.quadraticCurveTo(bx + ln.bw, by + ln.bh, bx + ln.bw - rCorner, by + ln.bh);
    ctx.lineTo(bx + rCorner, by + ln.bh);
    ctx.quadraticCurveTo(bx, by + ln.bh, bx, by + ln.bh - rCorner);
    ctx.lineTo(bx, by + rCorner);
    ctx.quadraticCurveTo(bx, by, bx + rCorner, by);
    ctx.closePath();

    if (pal.tone === 'light') {
      ctx.save();
      ctx.shadowColor = 'rgba(180, 32, 24, 0.22)';
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = pal.lanternFill;
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = pal.lanternFill;
      ctx.fill();
    }
    ctx.strokeStyle = pal.lanternStroke;
    ctx.lineWidth = 1.05;
    ctx.stroke();

    /* 中心温暖像素灯芯 */
    ctx.fillStyle = pal.lanternCore;
    ctx.globalAlpha = 0.58 + 0.36 * glowPulse;
    ctx.fillRect(-1, Math.round(cy - ln.bh * 0.16), 2, Math.max(3, Math.round(ln.bh * 0.32)));
    ctx.globalAlpha = 1;

    /* 上下金帽细横杠 */
    var capW = ln.bw * 0.58;
    ctx.fillStyle = pal.lanternStroke;
    ctx.fillRect(-capW * 0.5, by - 1, capW, 1.9);
    ctx.fillRect(-capW * 0.5, by + ln.bh - 0.8, capW, 1.9);

    /* 底部金珠与细短金穗（带次级物理滞后角） */
    ctx.save();
    ctx.translate(0, by + ln.bh + 1.2);
    ctx.rotate(ln.angle * 0.42);
    ctx.fillStyle = pal.lanternStroke;
    ctx.beginPath();
    ctx.arc(0, 1.2, 1.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.lanternStroke;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, 2.2);
    ctx.lineTo(0, Math.max(6, ln.bh * 0.42));
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  /* =========================================================================
   * 7. 纯粹新春微互动（无弹窗祝福语：页脚「新春焰火」+ 密语 newyear/spring/2026/2027）
   * ========================================================================= */
  function mountSpringInteractions(fireworkController, snowController, wordmarkController) {
    var burstTimer = null;
    function triggerSpringSalute(btnEl) {
      var ox = null, oy = null;
      if (btnEl) {
        var r = btnEl.getBoundingClientRect();
        ox = r.left + r.width * 0.5;
        oy = r.top + r.height * 0.5;
      }
      if (fireworkController && typeof fireworkController.salute === 'function') {
        fireworkController.salute(ox, oy);
      }
      if (snowController && typeof snowController.burst === 'function') {
        snowController.burst(ox, oy);
      }
      if (wordmarkController && typeof wordmarkController.gust === 'function') {
        wordmarkController.gust();
      }
      if (btnEl) {
        var label = btnEl.querySelector('span');
        if (label) label.textContent = '焰火绽放…';
        btnEl.classList.remove('is-spring-burst');
        void btnEl.offsetWidth;
        btnEl.classList.add('is-spring-burst');
        if (burstTimer) clearTimeout(burstTimer);
        burstTimer = setTimeout(function () {
          btnEl.classList.remove('is-spring-burst');
          if (label) label.textContent = '新春焰火';
        }, 1800);
      }
    }

    var legalEl = document.querySelector('.site-footer .legal');
    var footEggBtn = null;
    if (legalEl) {
      footEggBtn = document.createElement('button');
      footEggBtn.type = 'button';
      footEggBtn.className = 'pt-footer-egg pt-footer-egg--spring';
      footEggBtn.setAttribute('aria-label', '绽放新春极简焰火');
      footEggBtn.title = '燃放新春焰火';
      footEggBtn.innerHTML =
        '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" aria-hidden="true">' +
          '<path d="M8 1.8v3.1M8 11.1v3.1M1.8 8h3.1M11.1 8h3.1M3.6 3.6l2.2 2.2M10.2 10.2l2.2 2.2M12.4 3.6l-2.2 2.2M5.8 10.2l-2.2 2.2"/>' +
        '</svg>' +
        '<span>新春焰火</span>';
      footEggBtn.addEventListener('click', function (e) {
        e.preventDefault();
        triggerSpringSalute(footEggBtn);
      });
      legalEl.appendChild(footEggBtn);
    }

    var SECRET_WORDS = ['newyear', 'spring', 'firework', '2026', '2027'];
    function onSecretKey(e) {
      var tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
      if (!e.key || e.key.length !== 1) return;
      state.keyBuffer = (state.keyBuffer + e.key.toLowerCase()).slice(-10);
      for (var i = 0; i < SECRET_WORDS.length; i++) {
        var word = SECRET_WORDS[i];
        if (state.keyBuffer.slice(-word.length) === word) {
          state.keyBuffer = '';
          triggerSpringSalute(footEggBtn);
          break;
        }
      }
    }
    window.addEventListener('keydown', onSecretKey);

    addTeardown(function () {
      if (burstTimer) clearTimeout(burstTimer);
      window.removeEventListener('keydown', onSecretKey);
      if (footEggBtn && footEggBtn.parentNode) footEggBtn.parentNode.removeChild(footEggBtn);
    });
  }

  /* =========================================================================
   * 季节 / 节日主题插件注册表（未来新增毕业季等只需在此注册新函数）
   * ========================================================================= */
  function runWinterTheme(cfg) {
    var c = cfg || {};
    var snowCtrl = null;
    var wmCtrl = null;
    if (c.snowEnabled) {
      snowCtrl = mountAmbientSnow(c.snowIntensity || 'light');
    }
    if (c.footerSnowEnabled) {
      wmCtrl = mountFooterWordmarkSnow(Boolean(c.snowEnabled), Boolean(c.easterEggsEnabled));
    }
    if (c.easterEggsEnabled) {
      mountWinterInteractions(snowCtrl, wmCtrl);
    }
  }

  function runSpringTheme(cfg) {
    var c = cfg || {};
    var snowCtrl = null;
    var fwCtrl = null;
    var wmCtrl = null;
    if (c.ambientEnabled) {
      snowCtrl = mountAmbientSnow(c.intensity || 'light');
    }
    if (c.ambientEnabled || c.easterEggsEnabled) {
      fwCtrl = mountSpringFireworks(c.intensity || 'light', Boolean(c.ambientEnabled), Boolean(c.easterEggsEnabled));
    }
    if (c.footerDecorEnabled) {
      wmCtrl = mountFooterWordmarkSnow(Boolean(c.ambientEnabled), Boolean(c.easterEggsEnabled), { springMode: true });
    }
    if (c.easterEggsEnabled) {
      mountSpringInteractions(fwCtrl, snowCtrl, wmCtrl);
    }
  }

  var FESTIVAL_ENGINES = {
    winter: runWinterTheme,
    christmas: runWinterTheme,
    spring: runSpringTheme,
    newyear: runSpringTheme,
    cny: runSpringTheme
  };

  function applyFestivals(festivalsCfg) {
    teardownAll();
    if (!festivalsCfg || typeof festivalsCfg !== 'object') return;
    var active = String(festivalsCfg.activeFestival || 'none');
    state.activeKey = active;
    if (active === 'none') return;

    var engine = FESTIVAL_ENGINES[active];
    if (typeof engine !== 'function') return;

    injectStyles();
    var themeCfg;
    if (active === 'spring' || active === 'newyear' || active === 'cny') {
      themeCfg = festivalsCfg.spring || festivalsCfg.newyear || {};
    } else {
      themeCfg = festivalsCfg[active] || festivalsCfg.winter || festivalsCfg.christmas || {};
    }
    var start = function () {
      engine(themeCfg);
    };

    if (document.body.classList.contains('is-preloading')) {
      var obs = new MutationObserver(function () {
        if (!document.body.classList.contains('is-preloading')) {
          obs.disconnect();
          start();
        }
      });
      obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      addTeardown(function () { obs.disconnect(); });
    } else {
      start();
    }
  }

  window.PlaytafaSeasonal = { apply: applyFestivals };

  if (window.__PLAYTAFA_FESTIVALS__) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        applyFestivals(window.__PLAYTAFA_FESTIVALS__);
      });
    } else {
      applyFestivals(window.__PLAYTAFA_FESTIVALS__);
    }
  }
})();
