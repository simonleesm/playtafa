/* =========================================================
   PlayTAFA 首页开场加载动画引擎（正式版）
   1. 外围流光：单通道零 FBO 极速 WebGL（1,500 柔边短星丝 + 420 聚团青蓝/紫罗兰散景光斑 + 呼吸黑洞视界）
   2. 中心 3D 球体：零闪烁离屏字符纹理 + 3D 切平面仿射投影（HELLO-HELLO 与 PLAY-TAFA）
   3. 进度揭示：0% -> 100% + Play With Us 逐字扫光 + Games · Videos · News
   4. 无缝交接：Play With Us 变形为 PlayTAFA 玻璃胶囊 -> 缩飞至主页左上角 LOGO，释放显存并开播首页 Banner
   ========================================================= */
(function () {
  'use strict';

  var root = document.getElementById('pt-loader');
  if (!root) return;

  var SEEN_KEY = 'playtafa_loader_seen';
  var navEntry = window.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  var isReload = Boolean(navEntry && navEntry.type === 'reload');
  var shouldSkip = Boolean(window.__PT_SKIP_LOADER);
  if (!shouldSkip && !isReload) {
    try { shouldSkip = sessionStorage.getItem(SEEN_KEY) === '1'; } catch (_) {}
  }

  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (shouldSkip || reducedMotion) {
    document.body.classList.remove('is-preloading', 'is-preloader-revealing');
    root.remove();
    window.dispatchEvent(new CustomEvent('playtafa:loader-done'));
    return;
  }

  try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (_) {}

  if (window.scrollY > 0) window.scrollTo(0, 0);

  /* 预加载期间暂停首页 Banner 视频并归零，仅静默预缓冲，待加载结束后正式开播 */
  Array.prototype.slice.call(document.querySelectorAll('.hero-banner video')).forEach(function (v) {
    v.pause();
    try { v.currentTime = 0; } catch (_) {}
  });

  var glCanvas = root.querySelector('.pt-loader__gl');
  var canvas = root.querySelector('.pt-loader__canvas');
  var ctx = canvas ? canvas.getContext('2d') : null;
  var percentEl = root.querySelector('.pt-loader__percent');
  var phraseEl = root.querySelector('.pt-loader__phrase');
  var keepWrap = root.querySelector('.pt-loader__keep');
  var oldTailWrap = root.querySelector('.pt-loader__tail--old');
  var newTailWrap = root.querySelector('.pt-loader__tail--new');

  /* 将 "Play" + " With Us" 与 "TAFA" 拆分为逐字 span，实现逐字扫光亮度渐变 */
  var subEl = root.querySelector('.pt-loader__sub');
  var loaderLogoText = 'PlayTAFA';
  var sweepChars = [];
  function fillChars(container, str, collectForSweep) {
    if (!container) return;
    container.innerHTML = '';
    Array.from(str).forEach(function (ch) {
      var s = document.createElement('span');
      s.className = 'pt-loader__ch';
      s.textContent = ch;
      container.appendChild(s);
      if (collectForSweep) sweepChars.push(s);
    });
  }
  function applyLoaderCopy(phrase, sub, logoText) {
    var p = String(phrase || 'Play With Us');
    var l = String(logoText || 'PlayTAFA');
    loaderLogoText = l;
    var k = 0;
    while (k < p.length && k < l.length && p[k] === l[k]) k++;
    sweepChars = [];
    fillChars(keepWrap, p.slice(0, k), true);
    fillChars(oldTailWrap, p.slice(k), true);
    fillChars(newTailWrap, l.slice(k), false);
    if (phraseEl) phraseEl.setAttribute('aria-label', p);
    if (subEl && sub != null && String(sub).trim()) {
      subEl.textContent = String(sub).trim();
    }
  }
  applyLoaderCopy('Play With Us', null, 'PlayTAFA');

  function updateTitleSweep(progress01) {
    var total = sweepChars.length;
    var front = progress01 * (total + 1.8) - 0.3;
    for (var i = 0; i < total; i++) {
      var dist = front - i;
      var lit = Math.max(0, Math.min(1, dist / 2.2));
      var alpha = 0.18 + lit * 0.80;
      sweepChars[i].style.color = 'rgba(255,255,255,' + alpha.toFixed(3) + ')';
      sweepChars[i].style.textShadow = lit > 0.72
        ? '0 0 18px rgba(175,200,255,' + ((lit - 0.72) * 0.9).toFixed(3) + ')'
        : 'none';
    }
  }

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function smoothstep(a, b, x) {
    var t = clamp01((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  }
  function easeOutCubic(t) { return 1 - Math.pow(1 - clamp01(t), 3); }

  /* =====================================================================
     PART 1: 单通道零 FBO 极速 WebGL 外围流光引擎
     ===================================================================== */
  var gl = glCanvas ? (glCanvas.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance'
  }) || glCanvas.getContext('experimental-webgl')) : null;

  var glRes = null;

  function initWebGL() {
    if (!gl) return null;

    function compileShader(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null;
      return sh;
    }

    function createProgram(vsSrc, fsSrc) {
      var vs = compileShader(gl.VERTEX_SHADER, vsSrc);
      var fs = compileShader(gl.FRAGMENT_SHADER, fsSrc);
      if (!vs || !fs) return null;
      var prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
      return prog;
    }

    var STREAK_VS = [
      'precision mediump float;',
      'attribute vec2 aCorner;',
      'attribute vec4 aSeed;',
      'attribute vec4 aStyle;',
      'uniform float uTime;',
      'uniform float uAspect;',
      'uniform float uPush;    // 镜头向前推进倍率：1.0 -> 3.4（推入黑幕，所有星丝保持全亮甩出屏幕外）',
      'uniform float uWarp;    // 跃迁拉伸因子：0.0 -> 1.0',
      'varying vec2 vUv;',
      'varying vec3 vColor;',
      'varying float vAlpha;',
      'void main() {',
      '  float z = fract(aSeed.z - uTime * aSeed.w);',
      '  float nearF = 1.0 - z;',
      '  float ang = aSeed.x + nearF * 0.04 * sin(aSeed.x * 3.0) * (1.0 - uWarp * 0.7);',
      '  vec2 dir = vec2(cos(ang), sin(ang));',
      '  vec2 perp = vec2(-dir.y, dir.x);',
      '  // 镜头向前推进：所有星丝与黑洞按同一相机透视倍率同步向外扩张甩出四边，绝不淡出',
      '  float baseR = 0.78 + pow(nearF, 1.75) * 1.48 + aSeed.y;',
      '  float centerR = baseR * uPush;',
      '  float halfLen = aStyle.x * (0.45 + pow(nearF, 1.35) * 1.55) * (1.0 + uWarp * 3.2) * (0.65 + 0.35 * uPush);',
      '  float halfWid = aStyle.y * (0.55 + nearF * 1.10) * (0.85 + 0.15 * uPush);',
      '  vec2 worldPos = dir * (centerR + aCorner.x * halfLen) + perp * (aCorner.y * halfWid);',
      '  gl_Position = vec4(worldPos.x / uAspect, worldPos.y, 0.0, 1.0);',
      '  vUv = aCorner;',
      '  float blueW   = smoothstep(-0.22, 0.86, dot(dir, normalize(vec2(-0.80, -0.50))));',
      '  float cyanW   = smoothstep(0.18, 0.94, dot(dir, normalize(vec2(-0.46, -0.88))));',
      '  float purpleW = smoothstep(-0.18, 0.88, dot(dir, normalize(vec2(0.84, 0.34))));',
      '  float tealW   = smoothstep(0.32, 0.96, dot(dir, normalize(vec2(0.30, -0.95))));',
      '  vec3 c = vec3(0.60, 0.63, 0.72);',
      '  c = mix(c, vec3(0.24, 0.50, 0.96), blueW * 0.84);',
      '  c = mix(c, vec3(0.30, 0.76, 0.98), cyanW * 0.45);',
      '  c = mix(c, vec3(0.68, 0.42, 0.90), purpleW * 0.82);',
      '  c = mix(c, vec3(0.30, 0.70, 0.86), tealW * 0.42);',
      '  c = mix(c, vec3(0.94, 0.96, 1.00), clamp(aStyle.w + uWarp * 0.25, 0.0, 1.0));',
      '  vColor = c;',
      '  float rimFade = smoothstep(0.76, 0.96, baseR);',
      '  float zFade = smoothstep(1.0, 0.74, z) * smoothstep(0.0, 0.12, z);',
      '  vAlpha = aStyle.z * rimFade * zFade * (1.0 + uWarp * 0.45);',
      '}'
    ].join('\n');

    var STREAK_FS = [
      'precision mediump float;',
      'varying vec2 vUv;',
      'varying vec3 vColor;',
      'varying float vAlpha;',
      'void main() {',
      '  float u = vUv.x * 0.5 + 0.5;',
      '  float lenProfile = smoothstep(0.0, 0.72, u) * smoothstep(1.0, 0.78, u);',
      '  float crossProfile = exp(-vUv.y * vUv.y * 4.5);',
      '  float mask = lenProfile * crossProfile;',
      '  if (mask < 0.01) discard;',
      '  gl_FragColor = vec4(vColor * mask * vAlpha, mask * vAlpha);',
      '}'
    ].join('\n');

    var BOKEH_VS = [
      'precision mediump float;',
      'attribute vec4 aSeed;',
      'attribute vec4 aStyle;',
      'uniform float uTime;',
      'uniform float uAspect;',
      'uniform float uHeight;',
      'uniform float uPush;',
      'uniform float uWarp;',
      'varying vec3 vColor;',
      'varying float vAlpha;',
      'varying float vSoft;',
      'void main() {',
      '  float z = fract(aSeed.z - uTime * aSeed.w);',
      '  float nearF = 1.0 - z;',
      '  float ang = aSeed.x + nearF * 0.05 * cos(aSeed.x * 2.0) * (1.0 - uWarp * 0.6);',
      '  vec2 dir = vec2(cos(ang), sin(ang));',
      '  float baseR = 0.80 + pow(nearF, 1.72) * 1.42 + aSeed.y;',
      '  float r = baseR * uPush;',
      '  gl_Position = vec4((dir.x * r) / uAspect, dir.y * r, 0.0, 1.0);',
      '  float sz = aStyle.x * (0.48 + pow(nearF, 1.45) * 1.85) * (0.7 + 0.3 * uPush) * (uHeight / 900.0);',
      '  gl_PointSize = clamp(sz, 2.0, 56.0);',
      '  float blueW   = smoothstep(-0.22, 0.86, dot(dir, normalize(vec2(-0.80, -0.48))));',
      '  float cyanW   = smoothstep(0.15, 0.92, dot(dir, normalize(vec2(-0.46, -0.88))));',
      '  float purpleW = smoothstep(-0.18, 0.88, dot(dir, normalize(vec2(0.84, 0.34))));',
      '  float tealW   = smoothstep(0.32, 0.95, dot(dir, normalize(vec2(0.30, -0.95))));',
      '  vec3 c = vec3(0.55, 0.60, 0.72);',
      '  c = mix(c, vec3(0.22, 0.50, 0.98), blueW * 0.90);',
      '  c = mix(c, vec3(0.28, 0.76, 1.00), cyanW * 0.50);',
      '  c = mix(c, vec3(0.70, 0.40, 0.94), purpleW * 0.88);',
      '  c = mix(c, vec3(0.28, 0.70, 0.86), tealW * 0.46);',
      '  c = mix(c, vec3(0.94, 0.96, 1.00), clamp(aStyle.z + uWarp * 0.18, 0.0, 1.0));',
      '  vColor = c;',
      '  float rimFade = smoothstep(0.78, 0.98, baseR);',
      '  float zFade = smoothstep(1.0, 0.72, z) * smoothstep(0.0, 0.12, z);',
      '  vAlpha = aStyle.y * rimFade * zFade * (1.0 + uWarp * 0.30);',
      '  vSoft = aStyle.w;',
      '}'
    ].join('\n');

    var BOKEH_FS = [
      'precision mediump float;',
      'varying vec3 vColor;',
      'varying float vAlpha;',
      'varying float vSoft;',
      'void main() {',
      '  vec2 d = gl_PointCoord - 0.5;',
      '  float r2 = dot(d, d);',
      '  if (r2 > 0.25) discard;',
      '  float mask = exp(-r2 * vSoft);',
      '  gl_FragColor = vec4(vColor * mask * vAlpha, mask * vAlpha);',
      '}'
    ].join('\n');

    var MASK_VS = [
      'attribute vec2 aPos;',
      'varying vec2 vNdc;',
      'void main() {',
      '  vNdc = aPos;',
      '  gl_Position = vec4(aPos, 0.0, 1.0);',
      '}'
    ].join('\n');

    var MASK_FS = [
      'precision mediump float;',
      'varying vec2 vNdc;',
      'uniform float uAspect;',
      'uniform float uTime;',
      'uniform float uPush;',
      'void main() {',
      '  vec2 p = vec2(vNdc.x * uAspect, vNdc.y);',
      '  float r = length(p);',
      '  float ang = atan(p.y, p.x);',
      '  float wobble = sin(ang * 5.0 + uTime * 0.5) * 0.012 + sin(ang * 11.0 - uTime * 0.8) * 0.006;',
      '  float outerHoleR = (0.885 + wobble) * uPush;',
      '  float alpha = 1.0 - smoothstep(outerHoleR - 0.04 * uPush, outerHoleR + 0.13 * uPush, r);',
      '  if (alpha < 0.004) discard;',
      '  gl_FragColor = vec4(0.0, 0.0, 0.0, alpha);',
      '}'
    ].join('\n');

    var streakProg = createProgram(STREAK_VS, STREAK_FS);
    var bokehProg = createProgram(BOKEH_VS, BOKEH_FS);
    var maskProg = createProgram(MASK_VS, MASK_FS);
    if (!streakProg || !bokehProg || !maskProg) return null;

    var CLUSTERS = [];
    for (var ci = 0; ci < 22; ci++) {
      CLUSTERS.push({
        ang: Math.random() * Math.PI * 2,
        z: Math.random(),
        spreadA: 0.14 + Math.random() * 0.34,
        spreadZ: 0.08 + Math.random() * 0.22,
        rOff: (Math.random() - 0.32) * 0.16
      });
    }
    function gaussRand() {
      var u = 0, v = 0;
      while (u === 0) u = Math.random();
      while (v === 0) v = Math.random();
      return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    }

    var STREAK_COUNT = 1500;
    var VERTS_PER_STREAK = 6;
    var sCorner = new Float32Array(STREAK_COUNT * VERTS_PER_STREAK * 2);
    var sSeed = new Float32Array(STREAK_COUNT * VERTS_PER_STREAK * 4);
    var sStyle = new Float32Array(STREAK_COUNT * VERTS_PER_STREAK * 4);
    var QUAD_CORNERS = [-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1];

    for (var i = 0; i < STREAK_COUNT; i++) {
      var cl = CLUSTERS[i % CLUSTERS.length];
      var clustered = (i % 3 !== 0);
      var ang = clustered ? (cl.ang + gaussRand() * cl.spreadA) : (Math.random() * Math.PI * 2);
      var z0 = clustered ? ((cl.z + gaussRand() * cl.spreadZ + 10.0) % 1.0) : Math.random();
      var rOff = clustered ? (cl.rOff + gaussRand() * 0.10) : ((Math.random() - 0.35) * 0.24);
      var speed = 0.085 + Math.random() * 0.12;
      var isBright = (i < 380);
      var len = isBright ? (0.042 + Math.random() * 0.072) : (0.020 + Math.random() * 0.048);
      var wid = isBright ? (0.0046 + Math.random() * 0.0055) : (0.0024 + Math.random() * 0.0038);
      var alpha = isBright ? (0.36 + Math.random() * 0.34) : (0.16 + Math.random() * 0.24);
      var whiteBias = isBright ? (0.35 + Math.random() * 0.48) : (0.18 + Math.random() * 0.42);

      for (var v = 0; v < VERTS_PER_STREAK; v++) {
        var vi = i * VERTS_PER_STREAK + v;
        sCorner[vi * 2 + 0] = QUAD_CORNERS[v * 2 + 0];
        sCorner[vi * 2 + 1] = QUAD_CORNERS[v * 2 + 1];
        sSeed[vi * 4 + 0] = ang;
        sSeed[vi * 4 + 1] = rOff;
        sSeed[vi * 4 + 2] = z0;
        sSeed[vi * 4 + 3] = speed;
        sStyle[vi * 4 + 0] = len;
        sStyle[vi * 4 + 1] = wid;
        sStyle[vi * 4 + 2] = alpha;
        sStyle[vi * 4 + 3] = whiteBias;
      }
    }

    var sCornerBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, sCornerBuf);
    gl.bufferData(gl.ARRAY_BUFFER, sCorner, gl.STATIC_DRAW);

    var sSeedBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, sSeedBuf);
    gl.bufferData(gl.ARRAY_BUFFER, sSeed, gl.STATIC_DRAW);

    var sStyleBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, sStyleBuf);
    gl.bufferData(gl.ARRAY_BUFFER, sStyle, gl.STATIC_DRAW);

    var BOKEH_COUNT = 420;
    var bSeed = new Float32Array(BOKEH_COUNT * 4);
    var bStyle = new Float32Array(BOKEH_COUNT * 4);
    for (var j = 0; j < BOKEH_COUNT; j++) {
      var bcl = CLUSTERS[j % CLUSTERS.length];
      var isBigHalo = j < 72;
      var isCrispDot = j >= 240;
      bSeed[j * 4 + 0] = bcl.ang + gaussRand() * (isBigHalo ? 0.34 : 0.42);
      bSeed[j * 4 + 1] = (Math.random() - 0.30) * 0.26;
      bSeed[j * 4 + 2] = Math.random();
      bSeed[j * 4 + 3] = isBigHalo ? (0.065 + Math.random() * 0.055) : (0.095 + Math.random() * 0.095);

      bStyle[j * 4 + 0] = isBigHalo ? (20 + Math.random() * 22) : (isCrispDot ? (4.0 + Math.random() * 7.5) : (9 + Math.random() * 14));
      bStyle[j * 4 + 1] = isBigHalo ? (0.11 + Math.random() * 0.14) : (isCrispDot ? (0.38 + Math.random() * 0.42) : (0.24 + Math.random() * 0.30));
      bStyle[j * 4 + 2] = isCrispDot ? (0.22 + Math.random() * 0.42) : (Math.random() * 0.14);
      bStyle[j * 4 + 3] = isBigHalo ? 10.0 : (isCrispDot ? 17.5 : 13.0);
    }

    var bSeedBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bSeedBuf);
    gl.bufferData(gl.ARRAY_BUFFER, bSeed, gl.STATIC_DRAW);

    var bStyleBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bStyleBuf);
    gl.bufferData(gl.ARRAY_BUFFER, bStyle, gl.STATIC_DRAW);

    var maskQuadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, maskQuadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

    return {
      streakProg: streakProg,
      bokehProg: bokehProg,
      maskProg: maskProg,
      sCornerBuf: sCornerBuf,
      sSeedBuf: sSeedBuf,
      sStyleBuf: sStyleBuf,
      bSeedBuf: bSeedBuf,
      bStyleBuf: bStyleBuf,
      maskQuadBuf: maskQuadBuf,
      streakVerts: STREAK_COUNT * VERTS_PER_STREAK,
      bokehCount: BOKEH_COUNT,
      loc: {
        sCorner: gl.getAttribLocation(streakProg, 'aCorner'),
        sSeed: gl.getAttribLocation(streakProg, 'aSeed'),
        sStyle: gl.getAttribLocation(streakProg, 'aStyle'),
        sTime: gl.getUniformLocation(streakProg, 'uTime'),
        sAspect: gl.getUniformLocation(streakProg, 'uAspect'),
        sPush: gl.getUniformLocation(streakProg, 'uPush'),
        sWarp: gl.getUniformLocation(streakProg, 'uWarp'),
        bSeed: gl.getAttribLocation(bokehProg, 'aSeed'),
        bStyle: gl.getAttribLocation(bokehProg, 'aStyle'),
        bTime: gl.getUniformLocation(bokehProg, 'uTime'),
        bAspect: gl.getUniformLocation(bokehProg, 'uAspect'),
        bHeight: gl.getUniformLocation(bokehProg, 'uHeight'),
        bPush: gl.getUniformLocation(bokehProg, 'uPush'),
        bWarp: gl.getUniformLocation(bokehProg, 'uWarp'),
        mPos: gl.getAttribLocation(maskProg, 'aPos'),
        mAspect: gl.getUniformLocation(maskProg, 'uAspect'),
        mTime: gl.getUniformLocation(maskProg, 'uTime'),
        mPush: gl.getUniformLocation(maskProg, 'uPush')
      }
    };
  }

  glRes = initWebGL();

  function drawOuterWarpGL(warpTime, tSec, camPush, warpBoost, inPureBlack) {
    if (!gl || !glRes) return;
    var r = glRes;
    var l = r.loc;
    var aspect = W / Math.max(H, 1);

    gl.viewport(0, 0, glCanvas.width, glCanvas.height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    /* 彻底推入纯黑幕后不再绘制外围粒子，保持纯黑叠化溶入主页 */
    if (inPureBlack) return;

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    gl.useProgram(r.streakProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, r.sCornerBuf);
    gl.enableVertexAttribArray(l.sCorner);
    gl.vertexAttribPointer(l.sCorner, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, r.sSeedBuf);
    gl.enableVertexAttribArray(l.sSeed);
    gl.vertexAttribPointer(l.sSeed, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, r.sStyleBuf);
    gl.enableVertexAttribArray(l.sStyle);
    gl.vertexAttribPointer(l.sStyle, 4, gl.FLOAT, false, 0, 0);
    gl.uniform1f(l.sTime, warpTime);
    gl.uniform1f(l.sAspect, aspect);
    gl.uniform1f(l.sPush, camPush);
    gl.uniform1f(l.sWarp, warpBoost);
    gl.drawArrays(gl.TRIANGLES, 0, r.streakVerts);
    gl.disableVertexAttribArray(l.sCorner);
    gl.disableVertexAttribArray(l.sSeed);
    gl.disableVertexAttribArray(l.sStyle);

    gl.useProgram(r.bokehProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, r.bSeedBuf);
    gl.enableVertexAttribArray(l.bSeed);
    gl.vertexAttribPointer(l.bSeed, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, r.bStyleBuf);
    gl.enableVertexAttribArray(l.bStyle);
    gl.vertexAttribPointer(l.bStyle, 4, gl.FLOAT, false, 0, 0);
    gl.uniform1f(l.bTime, warpTime);
    gl.uniform1f(l.bAspect, aspect);
    gl.uniform1f(l.bHeight, H);
    gl.uniform1f(l.bPush, camPush);
    gl.uniform1f(l.bWarp, warpBoost);
    gl.drawArrays(gl.POINTS, 0, r.bokehCount);
    gl.disableVertexAttribArray(l.bSeed);
    gl.disableVertexAttribArray(l.bStyle);

    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(r.maskProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, r.maskQuadBuf);
    gl.enableVertexAttribArray(l.mPos);
    gl.vertexAttribPointer(l.mPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(l.mAspect, aspect);
    gl.uniform1f(l.mTime, tSec);
    gl.uniform1f(l.mPush, camPush);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.disableVertexAttribArray(l.mPos);
  }

  function disposeWebGL() {
    if (gl && glRes) {
      try {
        gl.deleteBuffer(glRes.sCornerBuf);
        gl.deleteBuffer(glRes.sSeedBuf);
        gl.deleteBuffer(glRes.sStyleBuf);
        gl.deleteBuffer(glRes.bSeedBuf);
        gl.deleteBuffer(glRes.bStyleBuf);
        gl.deleteBuffer(glRes.maskQuadBuf);
        gl.deleteProgram(glRes.streakProg);
        gl.deleteProgram(glRes.bokehProg);
        gl.deleteProgram(glRes.maskProg);
      } catch (_) {}
      glRes = null;
    }
    if (logo3D && logo3D.gl) {
      try {
        logo3D.gl.deleteBuffer(logo3D.buf);
        logo3D.gl.deleteProgram(logo3D.prog);
      } catch (_) {}
      logo3D = null;
    }
    logoBloomCanvas = null;
    logoBloomCtx = null;
  }

  /* =====================================================================
     PART 2A: 中心 3D 立体微光 PlayTAFA 像素神庙标志（WebGL 硬件深度缓冲 + 柔和轮廓辉光）
     ===================================================================== */
  var LOGO_SVG_PATHS = [
    [13.79,104.8,13.74,108.22,10.2,108.32,10.23,115.38,34.61,115.38,34.61,108.32,30.86,108.26,30.82,103.05,27.79,102.93,27.8,59.47,30.83,59.46,30.84,54.14,34.37,54.05,34.38,47.12,17.24,47.13,10.22,47.18,10.22,54.12,13.75,54.12,13.79,59.47,16.86,59.53,16.87,102.98,13.83,102.99],
    [115.05,54.14,118.67,54.1,118.64,47.18,94.49,47.21,94.5,54.08,98.07,54.13,98.09,59.44,101.09,59.55,101.09,102.94,98.08,103.02,98.03,108.28,94.42,108.29,94.42,115.39,118.71,115.38,118.71,108.32,115.07,108.24,115,103,111.94,102.95,111.93,59.53,114.99,59.45],
    [60.71,107.64,60.71,112.21,68.19,112.22,68.2,107.62,71.45,107.6,71.49,105.03,73.92,105.02,73.94,102.2,77.42,102.15,77.39,96.18,71.46,96.16,71.4,90.07,57.55,90.07,57.48,96.16,51.5,96.18,51.49,102.15,54.99,102.21,55.05,105.01,57.47,105.03,57.46,107.6],
    [60.61,49.32,60.57,53.89,57.47,53.93,57.39,56.22,55.06,56.29,55,59.3,51.49,59.32,51.52,64.7,57.47,64.75,57.55,71.07,71.43,71.07,71.45,64.74,77.42,64.7,77.41,59.33,73.9,59.32,73.85,56.29,71.5,56.24,71.4,53.92,68.19,53.88,68.2,49.31],
    [39.92,73.69,37.01,73.75,36.98,77.21,32.69,77.23,32.69,84.2,36.98,84.22,37.04,87.39,39.91,87.53,40,89.98,42.97,90.07,43.05,93.36,48.07,93.31,48.13,87.06,54.86,87.01,54.84,73.94,48.13,73.89,48.07,67.94,43,67.91,43.01,71.2,40,71.29],
    [89.09,73.72,89.03,71.29,86.1,71.24,85.96,67.9,80.89,67.94,80.81,73.88,74.12,73.94,74.14,87.02,80.86,87.04,80.92,93.34,86.04,93.35,86.05,90.06,88.99,89.98,89.06,87.49,91.97,87.42,91.97,84.21,96.13,84.2,96.16,77.23,91.97,77.21,91.97,73.73],
    [128.87,117.67,0.01,117.66,0.01,126.73,128.87,126.74],
    [30.33,32.68,38.11,32.67,46.69,32.69,46.74,25.79,54.36,25.76,54.4,19.22,74.38,19.22,74.43,25.77,82.15,25.8,82.19,32.63,87.03,32.68,95.11,32.68,106.37,32.68,112.57,32.65,112.59,24.45,96.18,24.47,96.2,15.96,84.99,15.94,84.97,7.96,73.54,7.97,73.52,0,55.29,0.03,55.27,8,43.84,7.99,43.83,15.93,32.57,15.94,32.56,24.46,16.25,24.47,16.26,32.68],
    [128.86,43.91,128.86,34.94,0,34.94,0,43.91]
  ];

  function buildLogo3DMesh() {
    var cx = 64.435, cy = 63.37, invScale = 1 / 65.0;
    var halfD = 0.21; //  sculptural 3D depth thickness
    var verts = [];   // interleaved: px, py, pz, nx, ny, nz, faceType (0=cap, 1=side)

    function pushV(px, py, pz, nx, ny, nz, ft) {
      verts.push(px, py, pz, nx, ny, nz, ft);
    }

    function pointInTri(px, py, ax, ay, bx, by, cx0, cy0) {
      var v0x = cx0 - ax, v0y = cy0 - ay;
      var v1x = bx - ax, v1y = by - ay;
      var v2x = px - ax, v2y = py - ay;
      var d00 = v0x * v0x + v0y * v0y;
      var d01 = v0x * v1x + v0y * v1y;
      var d02 = v0x * v2x + v0y * v2y;
      var d11 = v1x * v1x + v1y * v1y;
      var d12 = v1x * v2x + v1y * v2y;
      var denom = d00 * d11 - d01 * d01;
      if (Math.abs(denom) < 1e-12) return false;
      var inv = 1 / denom;
      var u = (d11 * d02 - d01 * d12) * inv;
      var v = (d00 * d12 - d01 * d02) * inv;
      return u >= -1e-6 && v >= -1e-6 && (u + v) <= 1 + 1e-6;
    }

    function earClip(pts) {
      var idx = [];
      for (var i = 0; i < pts.length; i++) idx.push(i);
      var tris = [];
      var guard = 0;
      while (idx.length > 3 && guard++ < 500) {
        var clipped = false;
        for (var k = 0; k < idx.length; k++) {
          var i0 = idx[(k - 1 + idx.length) % idx.length];
          var i1 = idx[k];
          var i2 = idx[(k + 1) % idx.length];
          var a = pts[i0], b = pts[i1], c = pts[i2];
          var cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
          if (cross <= 1e-6) continue;
          var inside = false;
          for (var j = 0; j < idx.length; j++) {
            var m = idx[j];
            if (m === i0 || m === i1 || m === i2) continue;
            if (pointInTri(pts[m][0], pts[m][1], a[0], a[1], b[0], b[1], c[0], c[1])) {
              inside = true;
              break;
            }
          }
          if (!inside) {
            tris.push([i0, i1, i2]);
            idx.splice(k, 1);
            clipped = true;
            break;
          }
        }
        if (!clipped) break;
      }
      if (idx.length === 3) tris.push([idx[0], idx[1], idx[2]]);
      return tris;
    }

    for (var pi = 0; pi < LOGO_SVG_PATHS.length; pi++) {
      var raw = LOGO_SVG_PATHS[pi];
      var pts = [];
      for (var i = 0; i < raw.length; i += 2) {
        var x = (raw[i] - cx) * invScale;
        var y = -(raw[i + 1] - cy) * invScale;
        if (pts.length) {
          var prev = pts[pts.length - 1];
          if (Math.hypot(x - prev[0], y - prev[1]) < 0.0008) continue;
        }
        pts.push([x, y]);
      }
      if (pts.length > 1 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 0.0008) {
        pts.pop();
      }
      var area = 0;
      for (var ai = 0; ai < pts.length; ai++) {
        var p0 = pts[ai], p1 = pts[(ai + 1) % pts.length];
        area += p0[0] * p1[1] - p1[0] * p0[1];
      }
      if (area < 0) pts.reverse();

      var tris = earClip(pts);
      for (var ti = 0; ti < tris.length; ti++) {
        var t = tris[ti];
        var A = pts[t[0]], B = pts[t[1]], C = pts[t[2]];
        // Front cap (+Z)
        pushV(A[0], A[1], halfD, 0, 0, 1, 0);
        pushV(B[0], B[1], halfD, 0, 0, 1, 0);
        pushV(C[0], C[1], halfD, 0, 0, 1, 0);
        // Back cap (-Z)
        pushV(A[0], A[1], -halfD, 0, 0, -1, 0);
        pushV(C[0], C[1], -halfD, 0, 0, -1, 0);
        pushV(B[0], B[1], -halfD, 0, 0, -1, 0);
      }
      // Extruded side walls
      for (var ei = 0; ei < pts.length; ei++) {
        var P = pts[ei], Q = pts[(ei + 1) % pts.length];
        var ex = Q[0] - P[0], ey = Q[1] - P[1];
        var elen = Math.hypot(ex, ey);
        if (elen < 1e-6) continue;
        var nx = ey / elen, ny = -ex / elen;
        pushV(P[0], P[1],  halfD, nx, ny, 0, 1);
        pushV(P[0], P[1], -halfD, nx, ny, 0, 1);
        pushV(Q[0], Q[1],  halfD, nx, ny, 0, 1);
        pushV(Q[0], Q[1],  halfD, nx, ny, 0, 1);
        pushV(P[0], P[1], -halfD, nx, ny, 0, 1);
        pushV(Q[0], Q[1], -halfD, nx, ny, 0, 1);
      }
    }

    return new Float32Array(verts);
  }

  var logoBloomCanvas = document.createElement('canvas');
  logoBloomCanvas.width = 72;
  logoBloomCanvas.height = 72;
  var logoBloomCtx = logoBloomCanvas.getContext('2d');

  var logo3D = null;
  function initLogo3D() {
    var c = document.createElement('canvas');
    c.width = 400;
    c.height = 400;
    var lgl = null;
    try {
      lgl = c.getContext('webgl', { alpha: true, antialias: true, depth: true, premultipliedAlpha: true }) ||
            c.getContext('experimental-webgl', { alpha: true, antialias: true, depth: true, premultipliedAlpha: true });
    } catch (_) { lgl = null; }
    if (!lgl) return null;

    var VS = [
      'precision highp float;',
      'attribute vec3 aPos;',
      'attribute vec3 aNormal;',
      'attribute float aFaceType;',
      'uniform vec3 uRot;',
      'varying vec3 vNormal;',
      'varying vec3 vWorldPos;',
      'varying float vFaceType;',
      'vec3 rotEuler(vec3 v, vec3 r) {',
      '  float cx = cos(r.x), sx = sin(r.x);',
      '  vec3 a = vec3(v.x, v.y * cx - v.z * sx, v.y * sx + v.z * cx);',
      '  float cy = cos(r.y), sy = sin(r.y);',
      '  vec3 b = vec3(a.x * cy + a.z * sy, a.y, -a.x * sy + a.z * cy);',
      '  float cz = cos(r.z), sz = sin(r.z);',
      '  return vec3(b.x * cz - b.y * sz, b.x * sz + b.y * cz, b.z);',
      '}',
      'void main() {',
      '  vec3 p = rotEuler(aPos, uRot);',
      '  vec3 n = normalize(rotEuler(aNormal, uRot));',
      '  float persp = 2.65 / (4.6 - p.z);',
      '  gl_Position = vec4(p.x * persp, p.y * persp, -p.z * 0.35, 1.0);',
      '  vNormal = n;',
      '  vWorldPos = p;',
      '  vFaceType = aFaceType;',
      '}'
    ].join('\n');

    var FS = [
      'precision highp float;',
      'uniform float uTime;',
      'varying vec3 vNormal;',
      'varying vec3 vWorldPos;',
      'varying float vFaceType;',
      'void main() {',
      '  vec3 N = normalize(vNormal);',
      '  if (!gl_FrontFacing) N = -N;',
      '  vec3 V = normalize(vec3(0.0, 0.0, 4.6) - vWorldPos);',
      '  vec3 Lkey = normalize(vec3(-0.48, 0.72, 0.96));',
      '  vec3 Lfill = normalize(vec3(0.76, -0.22, 0.55));',
      '  float diffKey = max(dot(N, Lkey), 0.0);',
      '  float diffFill = max(dot(N, Lfill), 0.0);',
      '  vec3 H = normalize(Lkey + V);',
      '  float spec = pow(max(dot(N, H), 0.0), 28.0);',
      '  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.4);',
      '  float pulse = 0.94 + 0.06 * sin(uTime * 2.2);',
      '  float lum;',
      '  if (vFaceType < 0.5) {',
      '    // 正背面：克制柔和的哑光纯白，不刺眼、不发蓝',
      '    lum = 0.52 + 0.28 * diffKey + 0.07 * diffFill + 0.14 * spec + 0.10 * fresnel * pulse;',
      '  } else {',
      '    // 3D 挤压侧壁：中性银灰明暗过渡，保证清晰立体厚度',
      '    float topCatch = smoothstep(0.4, 0.95, N.y) * 0.14;',
      '    lum = 0.24 + 0.36 * diffKey + 0.14 * diffFill + topCatch + 0.16 * spec + 0.11 * fresnel * pulse;',
      '  }',
      '  vec3 col = vec3(clamp(lum, 0.0, 0.92));',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n');

    function compile(type, src) {
      var sh = lgl.createShader(type);
      lgl.shaderSource(sh, src);
      lgl.compileShader(sh);
      if (!lgl.getShaderParameter(sh, lgl.COMPILE_STATUS)) return null;
      return sh;
    }
    var vs = compile(lgl.VERTEX_SHADER, VS);
    var fs = compile(lgl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return null;
    var prog = lgl.createProgram();
    lgl.attachShader(prog, vs);
    lgl.attachShader(prog, fs);
    lgl.linkProgram(prog);
    if (!lgl.getProgramParameter(prog, lgl.LINK_STATUS)) return null;

    var mesh = buildLogo3DMesh();
    var buf = lgl.createBuffer();
    lgl.bindBuffer(lgl.ARRAY_BUFFER, buf);
    lgl.bufferData(lgl.ARRAY_BUFFER, mesh, lgl.STATIC_DRAW);

    return {
      canvas: c,
      gl: lgl,
      prog: prog,
      buf: buf,
      vertCount: mesh.length / 7,
      locPos: lgl.getAttribLocation(prog, 'aPos'),
      locNormal: lgl.getAttribLocation(prog, 'aNormal'),
      locFace: lgl.getAttribLocation(prog, 'aFaceType'),
      locRot: lgl.getUniformLocation(prog, 'uRot'),
      locTime: lgl.getUniformLocation(prog, 'uTime')
    };
  }
  logo3D = initLogo3D();

  function drawCenterLogo3D(tSec, cx, cy, sphereR) {
    if (!logo3D || !ctx) return;
    var inA = smoothstep(0.0, 0.58, tSec);
    var outA = 1 - smoothstep(3.32, 3.84, tSec);
    var alpha = inA * outA;
    if (alpha <= 0.005) return;

    var scale = (0.72 + 0.28 * easeOutCubic(inA)) * (0.86 + 0.14 * outA);
    var rotY = -0.44 + tSec * 0.84;
    var rotX = Math.sin(tSec * 0.92) * 0.22 + 0.12;
    var rotZ = Math.cos(tSec * 0.65) * 0.06;
    var floatY = Math.sin(tSec * 2.0) * 3.5;

    var lgl = logo3D.gl;
    lgl.viewport(0, 0, logo3D.canvas.width, logo3D.canvas.height);
    lgl.clearColor(0, 0, 0, 0);
    lgl.clear(lgl.COLOR_BUFFER_BIT | lgl.DEPTH_BUFFER_BIT);
    lgl.enable(lgl.DEPTH_TEST);
    lgl.depthFunc(lgl.LESS);

    lgl.useProgram(logo3D.prog);
    lgl.bindBuffer(lgl.ARRAY_BUFFER, logo3D.buf);
    var stride = 7 * 4;
    lgl.enableVertexAttribArray(logo3D.locPos);
    lgl.vertexAttribPointer(logo3D.locPos, 3, lgl.FLOAT, false, stride, 0);
    lgl.enableVertexAttribArray(logo3D.locNormal);
    lgl.vertexAttribPointer(logo3D.locNormal, 3, lgl.FLOAT, false, stride, 3 * 4);
    lgl.enableVertexAttribArray(logo3D.locFace);
    lgl.vertexAttribPointer(logo3D.locFace, 1, lgl.FLOAT, false, stride, 6 * 4);
    lgl.uniform3f(logo3D.locRot, rotX, rotY, rotZ);
    lgl.uniform1f(logo3D.locTime, tSec);
    lgl.drawArrays(lgl.TRIANGLES, 0, logo3D.vertCount);

    var drawBox = sphereR * 1.48 * scale;
    var halfBox = drawBox * 0.5;
    var ly = cy + floatY;
    var glowPulse = 0.88 + 0.12 * Math.sin(tSec * 2.4);

    // 1. 极克制的纯白中心微光（淡淡一层，绝不刺眼）
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var auraR = sphereR * 0.66 * scale;
    var aura = ctx.createRadialGradient(cx, ly, 0, cx, ly, auraR);
    aura.addColorStop(0.0, 'rgba(255, 255, 255, ' + (0.068 * alpha * glowPulse).toFixed(4) + ')');
    aura.addColorStop(0.48, 'rgba(255, 255, 255, ' + (0.024 * alpha * glowPulse).toFixed(4) + ')');
    aura.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, ly, auraR, 0, Math.PI * 2);
    ctx.fill();

    // 2. 单层柔和纯白轮廓辉光（贴合 3D 轮廓稍微发光）
    if (logoBloomCtx) {
      var bw = logoBloomCanvas.width, bh = logoBloomCanvas.height;
      logoBloomCtx.clearRect(0, 0, bw, bh);
      logoBloomCtx.imageSmoothingEnabled = true;
      logoBloomCtx.imageSmoothingQuality = 'high';
      logoBloomCtx.drawImage(logo3D.canvas, 0, 0, bw, bh);
      ctx.globalAlpha = 0.30 * alpha * glowPulse;
      ctx.drawImage(logoBloomCanvas, cx - halfBox * 1.07, ly - halfBox * 1.07, drawBox * 1.07, drawBox * 1.07);
    }
    ctx.restore();

    // 3. 高清 3D 立体纯白主体
    ctx.save();
    ctx.globalAlpha = alpha * 0.92;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(logo3D.canvas, cx - halfBox, ly - halfBox, drawBox, drawBox);
    ctx.restore();
  }

  /* =====================================================================
     PART 2: 中心零闪烁高清真 3D 球面文字（HELLO-HELLO 与 PLAY-TAFA）
     ===================================================================== */
  var W = window.innerWidth || 1280;
  var H = window.innerHeight || 720;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    W = window.innerWidth || 1280;
    H = window.innerHeight || 720;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    if (glCanvas) {
      glCanvas.width = W;
      glCanvas.height = H;
    }
    if (canvas && ctx) {
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
  }
  resize();
  window.addEventListener('resize', resize);

  var SPHERE_RINGS = [
    { text: 'HELLO-HELLO-HELLO-HELLO-HELLO-HELLO-HELLO-HELLO-', rx: 0.08, ry: 0.04, rz: -0.02, flowSpeed: 0.92, rBias: 1.000, appearAt: -0.25, vanishAt: 3.55 },
    { text: 'PLAY-TAFA-PLAY-TAFA-PLAY-TAFA-PLAY-TAFA-PLAY-TAFA-', rx: 1.56, ry: 0.14, rz: 0.06, flowSpeed: -0.84, rBias: 1.009, appearAt: 0.34, vanishAt: 3.18 },
    { text: 'HELLO-HELLO-HELLO-HELLO-HELLO-HELLO-HELLO-HELLO-', rx: 0.82, ry: 0.58, rz: 0.52, flowSpeed: 0.80, rBias: 1.018, appearAt: 0.62, vanishAt: 2.94 },
    { text: 'PLAY-TAFA-PLAY-TAFA-PLAY-TAFA-PLAY-TAFA-PLAY-TAFA-', rx: -0.80, ry: -0.56, rz: -0.48, flowSpeed: -0.88, rBias: 1.027, appearAt: 0.88, vanishAt: 2.72 }
  ];

  var GLYPH_SIZE = 64;
  var GLYPH_CACHE = {};
  function getGlyphSprite(ch) {
    if (GLYPH_CACHE[ch]) return GLYPH_CACHE[ch];
    var c = document.createElement('canvas');
    c.width = GLYPH_SIZE;
    c.height = GLYPH_SIZE;
    var g = c.getContext('2d');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '400 44px "Avenir Next", "Helvetica Neue", Arial, sans-serif';
    g.fillStyle = '#ffffff';
    g.fillText(ch, GLYPH_SIZE * 0.5, GLYPH_SIZE * 0.52);
    GLYPH_CACHE[ch] = c;
    return c;
  }

  function rotateEuler(x, y, z, rx, ry, rz) {
    var cx = Math.cos(rx), sx = Math.sin(rx);
    var y1 = y * cx - z * sx, z1 = y * sx + z * cx;
    var cy = Math.cos(ry), sy = Math.sin(ry);
    var x2 = x * cy + z1 * sy, z2 = -x * sy + z1 * cy;
    var cz = Math.cos(rz), sz = Math.sin(rz);
    return { x: x2 * cz - y1 * sz, y: x2 * sz + y1 * cz, z: z2 };
  }

  function drawTypographySphere(tSec, cx, cy) {
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    if (tSec > 3.90) return;

    var sphereR = Math.max(112, Math.min(205, Math.min(W * 0.25, H * 0.202)));
    var fov = sphereR * 4.6;
    var globalRy = tSec * 0.92;
    var globalRx = Math.sin(tSec * 0.72) * 0.32 + 0.15;
    var globalRz = Math.cos(tSec * 0.48) * 0.12;
    var drawItems = [];

    for (var ri = 0; ri < SPHERE_RINGS.length; ri++) {
      var ring = SPHERE_RINGS[ri];
      var inAlpha = smoothstep(ring.appearAt, ring.appearAt + 0.34, tSec);
      var outAlpha = 1 - smoothstep(ring.vanishAt, ring.vanishAt + 0.32, tSec);
      var ringAlpha = inAlpha * outAlpha;
      if (ringAlpha <= 0.005) continue;

      var rScale = (0.82 + 0.18 * easeOutCubic(inAlpha)) * (0.90 + 0.10 * outAlpha);
      var R = sphereR * rScale * ring.rBias;
      var chars = ring.text;
      var count = chars.length;
      var flow = tSec * ring.flowSpeed;
      var spriteDrawSize = (2 * Math.PI * R / count) * 1.34;

      for (var ci = 0; ci < count; ci++) {
        var phi = (ci / count) * Math.PI * 2 + flow;
        var p1 = rotateEuler(Math.cos(phi), Math.sin(phi), 0, ring.rx, ring.ry, ring.rz);
        var p2 = rotateEuler(p1.x, p1.y, p1.z, globalRx, globalRy, globalRz);
        var t1 = rotateEuler(-Math.sin(phi), Math.cos(phi), 0, ring.rx, ring.ry, ring.rz);
        var t2 = rotateEuler(t1.x, t1.y, t1.z, globalRx, globalRy, globalRz);
        var b1 = rotateEuler(0, 0, 1, ring.rx, ring.ry, ring.rz);
        var b2 = rotateEuler(b1.x, b1.y, b1.z, globalRx, globalRy, globalRz);

        var pz = p2.z * R;
        var persp = fov / (fov - pz);
        var mA = t2.x * persp, mB = t2.y * persp;
        var mC = b2.x * persp, mD = b2.y * persp;

        var depthNorm = clamp01((p2.z + 1) * 0.5);
        var det = Math.abs(mA * mD - mB * mC);
        var edgeSmooth = smoothstep(0.03, 0.22, det);
        var charAlpha = ringAlpha * (0.14 + Math.pow(depthNorm, 2.15) * 0.86) * (0.28 + 0.72 * edgeSmooth);

        drawItems.push({
          ch: chars[ci],
          sx: cx + p2.x * R * persp,
          sy: cy + p2.y * R * persp,
          z: pz,
          mA: mA, mB: mB, mC: mC, mD: mD,
          drawSize: spriteDrawSize,
          alpha: charAlpha
        });
      }
    }

    drawItems.sort(function (a, b) { return a.z - b.z; });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    var logoDrawn = false;
    for (var k = 0; k < drawItems.length; k++) {
      var it = drawItems[k];
      if (!logoDrawn && it.z >= 0) {
        drawCenterLogo3D(tSec, cx, cy, sphereR);
        logoDrawn = true;
      }
      if (it.alpha < 0.015) continue;
      var sp = getGlyphSprite(it.ch);
      var half = it.drawSize * 0.5;
      ctx.save();
      ctx.globalAlpha = it.alpha;
      ctx.translate(it.sx, it.sy);
      ctx.transform(it.mA, it.mB, it.mC, it.mD, 0, 0);
      ctx.drawImage(sp, -half, -half, it.drawSize, it.drawSize);
      ctx.restore();
    }
    if (!logoDrawn) {
      drawCenterLogo3D(tSec, cx, cy, sphereR);
    }
  }

  /* =====================================================================
     PART 3: 真实网络/资源加载监测 + 时间轴编排 & PlayTAFA 飞入左上角
     ===================================================================== */
  var rafId = 0;
  var finished = false;
  var doneDispatched = false;
  var textShown = false;
  var morphStarted = false;
  var pillReady = false;
  var flightStarted = false;
  var dissolveStarted = false;
  var startTime = null;
  var lastFrameTime = null;
  var warpTime = 0;

  var T_TEXT_IN = 3.92;
  var MIN_SWEEP_DURATION = 1.73;   // 最低演出扫光时长，确保高速网络下依然从容优雅
  var MAX_NETWORK_WAIT = 7.0;      // 弱网兜底最长等待（自数字出现起算），防止极端断网死等

  /* ---- 真实关键资源进度追踪（DOM/窗口 25% + 字体 20% + 数据接口 20% + 首屏视频 35%） ---- */
  var assetProgress = {
    dom: document.readyState === 'complete' ? 1 : (document.readyState === 'interactive' ? 0.5 : 0.2),
    fonts: (document.fonts && document.fonts.status === 'loaded') ? 1 : 0,
    data: 0,
    video: 0
  };
  var boundVideoEl = null;

  function watchHeroVideo() {
    var vid = document.querySelector('.hero-banner .hero-slide.is-active video') ||
              document.querySelector('.hero-banner video');
    if (!vid) {
      assetProgress.video = 1;
      return;
    }
    if (vid === boundVideoEl) return;
    boundVideoEl = vid;

    /* 保持静默预缓冲，禁止在加载动画结束前自动开播 */
    vid.pause();
    try { vid.currentTime = 0; } catch (_) {}

    function evalVideoState() {
      if (vid.readyState >= 3) {
        assetProgress.video = 1;
      } else if (vid.readyState >= 2) {
        assetProgress.video = Math.max(assetProgress.video, 0.78);
      } else if (vid.readyState >= 1) {
        assetProgress.video = Math.max(assetProgress.video, 0.38);
      }
      if (vid.buffered && vid.buffered.length > 0 && vid.duration > 0) {
        var bufRatio = clamp01(vid.buffered.end(0) / Math.min(vid.duration, 4.0));
        assetProgress.video = Math.max(assetProgress.video, 0.2 + bufRatio * 0.8);
      }
    }

    evalVideoState();
    if (assetProgress.video < 1) {
      vid.addEventListener('loadedmetadata', evalVideoState, { once: true });
      vid.addEventListener('loadeddata', evalVideoState, { once: true });
      vid.addEventListener('progress', evalVideoState);
      vid.addEventListener('canplay', function () { assetProgress.video = 1; }, { once: true });
      vid.addEventListener('canplaythrough', function () { assetProgress.video = 1; }, { once: true });
      vid.addEventListener('error', function () { assetProgress.video = 1; }, { once: true });
    }
  }

  /* 1. 窗口与静态资源 */
  if (document.readyState !== 'complete') {
    window.addEventListener('load', function () { assetProgress.dom = 1; }, { once: true });
  }

  /* 2. 中文字体加载 */
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { assetProgress.fonts = 1; }).catch(function () { assetProgress.fonts = 1; });
  } else {
    assetProgress.fonts = 1;
  }

  /* 3. 首页数据与首屏视频监测（与 site-data.js 共享同一份请求，零重复拉取） */
  function attachDataAndVideoProbes() {
    watchHeroVideo();
    if (window.PlayTAFAStore && typeof window.PlayTAFAStore.load === 'function') {
      window.PlayTAFAStore.load()
        .then(function (data) {
          var lc = data && data.siteContent && data.siteContent.global && data.siteContent.global.loader;
          if (lc && !morphStarted) {
            applyLoaderCopy(lc.phrase, lc.sub, lc.logoText);
          }
          assetProgress.data = 1;
          /* site-data.js 替换 hero DOM 后重新检测新视频节点的就绪状态 */
          setTimeout(watchHeroVideo, 0);
        })
        .catch(function () { assetProgress.data = 1; });
    } else {
      assetProgress.data = 1;
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachDataAndVideoProbes, { once: true });
  } else {
    attachDataAndVideoProbes();
  }

  function getRealAssetProgress() {
    return (
      assetProgress.dom * 0.25 +
      assetProgress.fonts * 0.20 +
      assetProgress.data * 0.20 +
      assetProgress.video * 0.35
    );
  }

  var displayProgress = 0;
  var tLoadedAt = null;
  var tMorph = Infinity;
  var tPill = Infinity;
  var tFly = Infinity;
  var tDissolve = Infinity;

  function launchFlightToHeader() {
    if (flightStarted || finished) return;
    flightStarted = true;
    root.classList.add('is-flying');

    var targetLogo = document.querySelector('.site-header .logo-pill');
    if (!targetLogo || !phraseEl) {
      finishLoader();
      return;
    }

    var fromRect = phraseEl.getBoundingClientRect();
    var toRect = targetLogo.getBoundingClientRect();
    var targetCS = window.getComputedStyle(targetLogo);
    var fromCS = window.getComputedStyle(phraseEl);

    var fly = document.createElement('div');
    fly.className = 'pt-loader__fly';
    fly.textContent = loaderLogoText;
    fly.style.fontSize = fromCS.fontSize;
    fly.style.left = fromRect.left + 'px';
    fly.style.top = fromRect.top + 'px';
    fly.style.width = fromRect.width + 'px';
    fly.style.height = fromRect.height + 'px';
    fly.style.borderRadius = '999px';
    fly.style.borderColor = targetCS.borderTopColor || 'rgba(255, 255, 255, 0.72)';
    document.body.appendChild(fly);

    phraseEl.style.visibility = 'hidden';

    var dx = (toRect.left + toRect.width * 0.5) - (fromRect.left + fromRect.width * 0.5);
    var dy = (toRect.top + toRect.height * 0.5) - (fromRect.top + fromRect.height * 0.5);
    var uniformScale = ((toRect.width / Math.max(fromRect.width, 1)) + (toRect.height / Math.max(fromRect.height, 1))) * 0.5;

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        fly.style.transition = 'transform 1.16s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 1.16s ease';
        fly.style.transform = 'translate3d(' + dx.toFixed(2) + 'px, ' + dy.toFixed(2) + 'px, 0) scale(' + uniformScale.toFixed(4) + ')';
        fly.style.boxShadow = 'none';
      });
    });

    setTimeout(function () {
      document.body.classList.remove('is-preloading');
      if (!doneDispatched) {
        doneDispatched = true;
        window.dispatchEvent(new CustomEvent('playtafa:loader-done'));
      }
      fly.remove();
      finishLoader();
    }, 1180);
  }

  function finishLoader() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    disposeWebGL();
    document.body.classList.remove('is-preloading', 'is-preloader-revealing');
    if (root && root.parentNode) root.remove();
    if (!doneDispatched) {
      doneDispatched = true;
      window.dispatchEvent(new CustomEvent('playtafa:loader-done'));
    }
  }

  function tick(now) {
    if (finished) return;
    if (startTime === null) {
      startTime = now;
      lastFrameTime = now;
    }
    var dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;
    var tSec = (now - startTime) / 1000;

    /* 阶段 3：文字揭示 + 真实网络/资源进度融合（高速网保节奏、弱网真实等待视频缓冲） */
    if (tSec >= T_TEXT_IN && !textShown) {
      textShown = true;
      root.classList.add('is-text-visible');
    }
    if (textShown && tLoadedAt === null) {
      var elapsedSinceText = tSec - T_TEXT_IN;
      var rawChoreo = clamp01(elapsedSinceText / MIN_SWEEP_DURATION);
      var choreoP = 1 - Math.pow(1 - rawChoreo, 1.85);
      var realP = getRealAssetProgress();
      var timedOut = elapsedSinceText >= MAX_NETWORK_WAIT;
      var allReady = realP >= 0.99 || timedOut;

      var targetP = allReady
        ? choreoP
        : Math.min(choreoP, Math.min(0.94, Math.max(0.15, realP * 0.94)));

      if (allReady && rawChoreo >= 1) {
        displayProgress = 1;
      } else {
        /* 仅递增不回退，且平滑跟随真实进度变化 */
        var nextP = displayProgress + (targetP - displayProgress) * Math.min(1, dt * 8.5);
        if (nextP > displayProgress) displayProgress = nextP;
      }

      var pct = Math.min(100, Math.round(displayProgress * 100));
      if (percentEl) percentEl.textContent = pct + '%';
      updateTitleSweep(displayProgress);

      if (displayProgress >= 0.999 && allReady) {
        displayProgress = 1;
        tLoadedAt = tSec;
        tMorph = tLoadedAt + 0.15;
        tPill = tLoadedAt + 0.55;
        tFly = tLoadedAt + 0.87;
        tDissolve = tFly + 0.56;
      }
    }

    /* 阶段 A (tFly -> tDissolve): 镜头加速往前推，流光保持全亮不淡出，随黑洞扩张一起被甩出四边，彻底推入纯黑幕 */
    var pushT = tLoadedAt !== null
      ? clamp01((tSec - (tFly - 0.04)) / (tDissolve - (tFly - 0.04)))
      : 0;
    var pushEase = pushT * pushT * (3 - 2 * pushT);
    var diagRadius = Math.hypot(W / Math.max(H, 1), 1.0) + 0.35;
    var targetPush = Math.max(2.9, (diagRadius / 0.84) + 0.35);
    var camPush = 1.0 + Math.pow(pushEase, 1.45) * (targetPush - 1.0);
    var speedMult = 1.0 + Math.pow(pushEase, 1.5) * 9.0;
    warpTime += dt * speedMult;

    /* 阶段 B (tDissolve 之后): 画面已完全在纯黑幕中，整层柔和叠化溶入主页首屏 */
    var inPureBlack = tLoadedAt !== null && tSec >= tDissolve;
    if (inPureBlack && !dissolveStarted) {
      dissolveStarted = true;
      root.classList.add('is-dissolving');
      document.body.classList.add('is-preloader-revealing');
    }

    drawOuterWarpGL(warpTime, tSec, camPush, pushEase, inPureBlack);
    drawTypographySphere(tSec, W * 0.5, H * 0.5);

    if (tSec >= tMorph && !morphStarted) {
      morphStarted = true;
      if (percentEl) percentEl.textContent = '100%';
      updateTitleSweep(1);
      root.classList.add('is-morphing');
    }

    if (tSec >= tPill && !pillReady) {
      pillReady = true;
      root.classList.add('is-pill-ready');
    }

    if (tSec >= tFly && !flightStarted) {
      launchFlightToHeader();
    }

    rafId = requestAnimationFrame(tick);
  }

  rafId = requestAnimationFrame(tick);
})();
