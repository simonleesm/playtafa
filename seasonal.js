/* PlayTAFA · 可扩展季节与节日氛围引擎（纯粹极简美学）
 * 支持后台热开关与未来主题插件扩展（当前内置：winter 冬日初雪）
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

      /* 页脚巨幅 PlayTAFA 字母顶面与横杠实时积雪层 */
      '.wm-snow-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;overflow:visible;}',
      '.wordmark.is-seasonal-interactive .wm{cursor:pointer;}',

      /* 页脚右下角极简冬日拂雪按钮（无弹窗、纯物理飘雪微互动） */
      '.pt-footer-egg{display:inline-flex;align-items:center;gap:6px;margin-left:16px;padding:3px 11px;border-radius:999px;border:1px solid currentColor;background:transparent;color:inherit;font:inherit;font-size:12px;letter-spacing:.05em;opacity:.58;cursor:pointer;transition:opacity .25s ease,transform .25s ease,background .25s ease,box-shadow .25s ease;vertical-align:middle;}',
      '.pt-footer-egg:hover{opacity:.96;transform:translateY(-1px);background:rgba(255,255,255,.10);}',
      '.pt-footer-egg.is-gust{opacity:1;background:rgba(255,255,255,.14);box-shadow:0 0 14px rgba(200,224,255,.28);}',
      '.pt-footer-egg.is-gust svg{animation:ptSnowSpin 1.1s cubic-bezier(.22,1,.36,1);}',
      '@keyframes ptSnowSpin{from{transform:rotate(0deg);}to{transform:rotate(360deg);}}',
      '.pt-footer-egg svg{width:12px;height:12px;display:block;flex:0 0 auto;}',

      '@media (prefers-reduced-motion: reduce){#pt-snow-canvas{display:none !important;}}'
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
   * ========================================================================= */
  function mountFooterWordmarkSnow(isSnowFalling, enableClickSparkle) {
    var wordmark = document.querySelector('.site-footer .wordmark');
    var glyphs = wordmark ? Array.prototype.slice.call(wordmark.querySelectorAll('.wm')) : [];
    var footer = document.querySelector('.site-footer');
    if (!wordmark || !glyphs.length || !footer) return null;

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
      if (Math.abs(mx - prevPtrX) < 3) return;
      var dir = mx >= prevPtrX ? 1 : -1;
      prevPtrX = mx;

      var centerCol = Math.round(mx / STEP);
      var radius = Math.round(28 / STEP);
      brushLayer(topY, topPile, centerCol, radius, my, dir);
      brushLayer(midY, midPile, centerCol, radius, my, dir);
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
          pixel: true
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
        if (p.pixel) {
          var px = Math.round(p.x), py = Math.round(p.y);
          ctx.fillStyle = 'rgba(255, 255, 255, ' + p.alpha.toFixed(3) + ')';
          ctx.fillRect(px - 2, py, 5, 1);
          ctx.fillRect(px, py - 2, 1, 5);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(240, 246, 255, ' + p.alpha.toFixed(3) + ')';
          ctx.fill();
        }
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

      if (shedAmount < (kind === 'slide' ? 0.8 : 1.0)) return;
      var puffCount = kind === 'slide'
        ? (Math.random() < 0.45 ? 1 : 0)
        : (kind === 'jump' ? (3 + Math.round(strength * 2)) : (4 + Math.round(strength * 6)));

      for (var p = 0; p < puffCount; p++) {
        if (dust.length >= 110) break;
        var spread = (Math.random() - 0.5) * 2.1;
        var speedX = (vx || 0) * (kind === 'jump' ? -0.18 : 0.22) + spread * (34 + 46 * strength);
        var speedY = -(24 + Math.random() * (44 + 54 * strength));
        dust.push({
          x: hitX + (Math.random() - 0.5) * (radiusPx || 14) * 1.1,
          y: surfArr[col] - Math.min(3, pileArr[col]),
          vx: speedX,
          vy: speedY,
          r: 1.0 + Math.random() * 1.7,
          alpha: 0.72 + Math.random() * 0.24,
          pixel: Math.random() < 0.38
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
   * 季节 / 节日主题插件注册表（未来新增春节/毕业季等只需在此注册新函数）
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

  var FESTIVAL_ENGINES = {
    winter: runWinterTheme,
    christmas: runWinterTheme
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
    var themeCfg = festivalsCfg[active] || festivalsCfg.winter || festivalsCfg.christmas || {};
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
