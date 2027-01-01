'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { URL } = require('url');
const storage = require('./storage');
const mailer = require('./mailer');
const analytics = require('./analytics');

const HOST = process.env.HOST || '127.0.0.1';
const PORT = parseInt(process.env.PORT || '3000', 10);
const CONFIG_FILE = path.join(__dirname, 'config.json');
const SESSION_COOKIE = 'playtafa_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.pck': 'application/octet-stream',
  '.data': 'application/octet-stream',
  '.unityweb': 'application/octet-stream',
  '.br': 'application/octet-stream',
  '.gz': 'application/gzip',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.m4v': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.zip': 'application/zip',
  '.7z': 'application/x-7z-compressed',
  '.rar': 'application/vnd.rar',
  '.exe': 'application/octet-stream',
  '.dmg': 'application/octet-stream',
  '.apk': 'application/vnd.android.package-archive',
  '.pdf': 'application/pdf',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

/* ---------------- 认证配置与密码哈希 ---------------- */
function hashPassword(password, salt) {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), s, 64).toString('hex');
  return { salt: s, hash };
}

function verifyPassword(password, salt, expectedHash) {
  const derived = crypto.scryptSync(String(password), salt, 64);
  const target = Buffer.from(expectedHash, 'hex');
  if (derived.length !== target.length) return false;
  return crypto.timingSafeEqual(derived, target);
}

function loadConfig() {
  if (fs.existsSync(CONFIG_FILE)) {
    try {
      const cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
      if (cfg && cfg.sessionSecret && cfg.passwordSalt && cfg.passwordHash) {
        return cfg;
      }
    } catch (_) {}
  }
  const initialPassword = process.env.PLAYTAFA_ADMIN_PASSWORD || 'playtafa2026';
  const { salt, hash } = hashPassword(initialPassword);
  const cfg = {
    sessionSecret: crypto.randomBytes(32).toString('hex'),
    passwordSalt: salt,
    passwordHash: hash,
    isDefaultPassword: !process.env.PLAYTAFA_ADMIN_PASSWORD,
    updatedAt: new Date().toISOString()
  };
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2), 'utf8');
  return cfg;
}

let config = loadConfig();

function signToken(payloadObj) {
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', config.sessionSecret)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', config.sessionSecret)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data || !data.exp || Date.now() > data.exp) return null;
    return data;
  } catch (_) {
    return null;
  }
}

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie || '';
  raw.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx === -1) return;
    const k = pair.slice(0, idx).trim();
    const v = pair.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  });
  return out;
}

function isAuthenticated(req) {
  const cookies = parseCookies(req);
  const token = cookies[SESSION_COOKIE] || req.headers['x-admin-token'];
  return Boolean(verifyToken(token));
}

/* ---------------- HTTP 工具函数 ---------------- */
function sendJson(res, status, data, extraHeaders) {
  const body = JSON.stringify(data);
  res.writeHead(status, Object.assign({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body)
  }, extraHeaders || {}));
  res.end(body);
}

function readJsonBody(req, maxBytes) {
  const limit = maxBytes || 2 * 1024 * 1024;
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > limit) {
        reject(new Error('请求体过大'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('error', reject);
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (_) {
        reject(new Error('无效的 JSON 格式'));
      }
    });
  });
}

function slugifyId(input, fallbackPrefix) {
  const raw = String(input || '').trim().toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (raw) return raw.slice(0, 60);
  return (fallbackPrefix || 'item') + '-' + Date.now().toString(36);
}

function normalizeWebPlay(input) {
  if (!input || typeof input !== 'object') return null;
  const entryUrl = String(input.entryUrl || '').trim();
  const mobileEntryUrl = String(input.mobileEntryUrl || '').trim();
  const history = Array.isArray(input.history)
    ? input.history
        .filter((h) => h && typeof h === 'object' && (h.entryUrl || h.mobileEntryUrl))
        .slice(0, 12)
        .map((h) => ({
          version: String(h.version || '1.0.0').trim(),
          target: ['all', 'desktop', 'mobile'].includes(h.target) ? h.target : 'all',
          entryUrl: String(h.entryUrl || '').trim(),
          mobileEntryUrl: String(h.mobileEntryUrl || '').trim(),
          changelog: String(h.changelog || '').trim(),
          fileCount: Number.isFinite(Number(h.fileCount)) ? Number(h.fileCount) : 0,
          sizeBytes: Number.isFinite(Number(h.sizeBytes)) ? Number(h.sizeBytes) : 0,
          sizeFormatted: String(h.sizeFormatted || '').trim(),
          releasedAt: String(h.releasedAt || '').trim()
        }))
    : [];
  const enabled = Boolean(input.enabled) && Boolean(entryUrl || mobileEntryUrl);
  if (!enabled && !entryUrl && !mobileEntryUrl && !history.length) return null;
  return {
    enabled,
    version: String(input.version || '1.0.0').trim(),
    entryUrl,
    mobileEntryUrl,
    orientation: ['auto', 'landscape', 'portrait'].includes(input.orientation) ? input.orientation : 'auto',
    engine: ['html5', 'godot', 'unity', 'cocos'].includes(input.engine) ? input.engine : 'html5',
    controlsDesktop: String(input.controlsDesktop || '').trim(),
    controlsMobile: String(input.controlsMobile || '').trim(),
    changelog: String(input.changelog || '').trim(),
    updatedAt: String(input.updatedAt || '').trim(),
    history
  };
}

function normalizeGame(input, existingId) {
  const id = slugifyId(existingId || input.id || input.en || input.title, 'game');
  const title = String(input.title || '').trim() || '未命名游戏';
  const en = String(input.en || '').trim();
  const displayTitle = String(input.displayTitle || '').trim() || (en ? `${title} · ${en}` : title);
  const downloadIn = input.download && typeof input.download === 'object' ? input.download : null;
  let download = null;
  if (downloadIn && (downloadIn.href || downloadIn.file || downloadIn.label)) {
    download = {
      label: String(downloadIn.label || '下载游戏').trim(),
      file: String(downloadIn.file || '').trim(),
      size: String(downloadIn.size || '').trim(),
      version: String(downloadIn.version || 'v1.0').trim(),
      href: String(downloadIn.href || '').trim()
    };
  }
  const downloads = Array.isArray(input.downloads)
    ? input.downloads
        .filter((d) => d && typeof d === 'object' && (d.href || d.file || d.label))
        .map((d) => ({
          label: String(d.label || '下载游戏').trim(),
          file: String(d.file || '').trim(),
          size: String(d.size || '').trim(),
          version: String(d.version || '').trim(),
          href: String(d.href || '').trim()
        }))
    : [];
  return {
    id,
    title,
    en,
    displayTitle,
    tagline: String(input.tagline || '').trim(),
    year: String(input.year || new Date().getFullYear()).trim(),
    platform: String(input.platform || '').trim(),
    genre: String(input.genre || '').trim(),
    listMeta: String(input.listMeta || input.genre || '').trim(),
    meta: String(input.meta || '').trim(),
    themes: Array.isArray(input.themes) ? input.themes.map(String).filter(Boolean) : [],
    formats: Array.isArray(input.formats) ? input.formats.map(String).filter(Boolean) : [],
    featuredInHero: Boolean(input.featuredInHero),
    heroTag: String(input.heroTag || input.genre || '').trim(),
    heroDesc: String(input.heroDesc || input.tagline || '').trim(),
    heroCtaText: String(input.heroCtaText || '进入游戏详情').trim(),
    heroGhostText: String(input.heroGhostText || '全部游戏').trim(),
    heroGhostHref: String(input.heroGhostHref || 'games.html').trim(),
    featuredOnHome: Boolean(input.featuredOnHome),
    homeNote: String(input.homeNote || '').trim(),
    homeSubtitle: String(input.homeSubtitle || '').trim(),
    homeStills: Array.isArray(input.homeStills)
      ? input.homeStills
          .filter((s) => s && s.src)
          .map((s) => ({
            src: String(s.src).trim(),
            alt: String(s.alt || s.cap || title).trim(),
            cap: String(s.cap || '').trim()
          }))
      : [],
    heroImg: String(input.heroImg || '').trim(),
    wordmarkImg: String(input.wordmarkImg || '').trim(),
    coverImg: String(input.coverImg || input.heroImg || '').trim(),
    mediaBg: String(input.mediaBg || input.heroImg || '').trim(),
    video: String(input.video || '').trim(),
    poster: String(input.poster || input.heroImg || '').trim(),
    download,
    downloads,
    webPlay: normalizeWebPlay(input.webPlay),
    packageDesc: String(input.packageDesc || '').trim(),
    features: Array.isArray(input.features)
      ? input.features
          .filter((f) => f && (f.heading || f.body))
          .map((f) => ({
            heading: String(f.heading || '').trim(),
            body: String(f.body || '').trim()
          }))
      : [],
    screenshots: Array.isArray(input.screenshots)
      ? input.screenshots
          .filter((s) => s && s.src)
          .map((s) => ({
            src: String(s.src).trim(),
            cap: String(s.cap || '').trim()
          }))
      : []
  };
}

function normalizeFilm(input, existingId) {
  const id = slugifyId(existingId || input.id || input.en || input.title, 'film');
  const validSpans = ['tile-span-6', 'tile-span-4-left', 'tile-span-4-right', 'tile-span-3'];
  const span = validSpans.includes(input.span) ? input.span : 'tile-span-3';
  const tags = Array.isArray(input.tags)
    ? input.tags.map((t) => String(t).trim()).filter(Boolean)
    : String(input.tags || '').split(/[,，]/).map((t) => t.trim()).filter(Boolean);
  return {
    id,
    title: String(input.title || '').trim() || '未命名影片',
    en: String(input.en || '').trim(),
    desc: String(input.desc || '').trim(),
    video: String(input.video || '').trim(),
    poster: String(input.poster || '').trim(),
    span,
    themes: Array.isArray(input.themes) ? input.themes.map(String).filter(Boolean) : [],
    formats: Array.isArray(input.formats) ? input.formats.map(String).filter(Boolean) : [],
    tags,
    featuredInHero: Boolean(input.featuredInHero),
    heroTag: String(input.heroTag || '').trim(),
    heroDesc: String(input.heroDesc || '').trim(),
    heroCtaText: String(input.heroCtaText || '观看影片').trim(),
    heroGhostText: String(input.heroGhostText || '全部影片').trim(),
    heroGhostHref: String(input.heroGhostHref || 'films.html').trim()
  };
}

const PINYIN_COLLATOR = new Intl.Collator('zh-CN-u-co-pinyin', { numeric: true, sensitivity: 'base' });
const PINYIN_LETTERS = 'ABCDEFGHJKLMNOPQRSTWXYZ'.split('');
const PINYIN_ANCHORS = '阿八擦搭鹅发旮哈讥咔垃妈拿哦啪七然撒他挖夕压匝'.split('');

function getNameInitial(name) {
  const s = String(name || '').trim();
  if (!s) return '#';
  const ch = s[0];
  if (/[A-Za-z]/.test(ch)) return ch.toUpperCase();
  if (!/[\u4e00-\u9fff]/.test(ch)) return '#';
  for (let i = PINYIN_ANCHORS.length - 1; i >= 0; i--) {
    if (PINYIN_COLLATOR.compare(ch, PINYIN_ANCHORS[i]) >= 0) return PINYIN_LETTERS[i];
  }
  return 'A';
}

function sortPeopleByInitial(list) {
  return (Array.isArray(list) ? list.slice() : []).sort((a, b) => {
    const na = String((a && a.name) || '').trim();
    const nb = String((b && b.name) || '').trim();
    const ia = getNameInitial(na);
    const ib = getNameInitial(nb);
    if (ia !== ib) {
      if (ia === '#') return 1;
      if (ib === '#') return -1;
      return ia.localeCompare(ib);
    }
    return PINYIN_COLLATOR.compare(na, nb);
  });
}

function normalizePerson(input, existingId) {
  const id = slugifyId(existingId || input.id || input.name, 'member');
  let bio = [];
  if (Array.isArray(input.bio)) {
    bio = input.bio.map((p) => String(p).trim()).filter(Boolean);
  } else if (typeof input.bio === 'string') {
    bio = input.bio.split(/\r?\n+/).map((p) => p.trim()).filter(Boolean);
  }
  return {
    id,
    name: String(input.name || '').trim() || '未命名成员',
    role: String(input.role || '').trim(),
    city: '',
    avatar: String(input.avatar || 'resources/images/team/huluwa-1.svg').trim(),
    bio,
    projects: Array.isArray(input.projects) ? input.projects.map(String).filter(Boolean) : []
  };
}

function normalizeNews(input, existingId) {
  const id = slugifyId(existingId || input.id || input.title, 'news');
  const catMap = {
    release: '新作发布',
    exhibition: '展览现场',
    talk: '对谈研究',
    award: '合作与荣誉'
  };
  const category = String(input.category || 'release').trim() || 'release';
  const categoryLabel = String(input.categoryLabel || catMap[category] || category).trim();
  let body = [];
  if (Array.isArray(input.body)) {
    body = input.body.map((p) => String(p).trim()).filter(Boolean);
  } else if (typeof input.body === 'string') {
    body = input.body.split(/\r?\n+/).map((p) => p.trim()).filter(Boolean);
  }
  return {
    id,
    title: String(input.title || '').trim() || '未命名动态',
    category,
    categoryLabel,
    date: String(input.date || new Date().toISOString().slice(0, 7).replace('-', '.')).trim(),
    location: String(input.location || '').trim(),
    featured: Boolean(input.featured),
    summary: String(input.summary || '').trim(),
    video: String(input.video || '').trim(),
    image: String(input.image || '').trim(),
    body,
    linkText: String(input.linkText || '').trim(),
    linkHref: String(input.linkHref || '').trim()
  };
}

/* ---------------- 静态文件服务（含 Range 流式支持 + 首帧直出最新数据防闪烁） ---------------- */
const PUBLIC_HYDRATED_HTML = new Set([
  'index.html',
  'games.html',
  'game.html',
  'films.html',
  'news.html',
  'article.html',
  'people.html',
  'person.html',
  'profile.html'
]);

let cachedBootstrapTag = { sig: '', html: '' };
function getBootstrapScriptTag() {
  try {
    let sig = 'default';
    if (fs.existsSync(storage.DATA_FILE)) {
      const st = fs.statSync(storage.DATA_FILE);
      sig = `${st.mtimeMs}:${st.size}`;
    }
    if (cachedBootstrapTag.sig === sig && cachedBootstrapTag.html) {
      return cachedBootstrapTag.html;
    }
    const data = storage.loadStudioData();
    const safeJson = JSON.stringify(data)
      .replace(/</g, '\\u003c')
      .replace(/>/g, '\\u003e')
      .replace(/&/g, '\\u0026')
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029');
    const html = `<script>document.documentElement.classList.add('pt-hydrating');window.__PLAYTAFA_BOOTSTRAP_DATA__=${safeJson};</script>`;
    cachedBootstrapTag = { sig, html };
    return html;
  } catch (_) {
    return '';
  }
}

function serveStatic(req, res, parsedUrl) {
  let reqPath;
  try {
    reqPath = decodeURIComponent(parsedUrl.pathname);
  } catch (_) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }
  if (reqPath === '/') reqPath = '/index.html';
  if (reqPath === '/admin' || reqPath === '/admin/') reqPath = '/admin.html';

  const rel = reqPath.replace(/^\/+/, '');
  const relLower = rel.toLowerCase();
  // 禁止访问后端配置目录、部署脚本目录、日志、隐藏文件与工程配置文件（Windows 下必须大小写不敏感校验）
  const blockedPrefixes = ['server/', 'deploy/', 'logs/', 'node_modules/'];
  const blockedExact = new Set([
    'server', 'deploy', 'logs', 'node_modules',
    'package.json', 'package-lock.json', 'start-studio.bat', 'readme.md',
    'wrangler.jsonc', 'wrangler.json', 'wrangler.toml'
  ]);
  if (
    blockedExact.has(relLower) ||
    blockedPrefixes.some((p) => relLower.startsWith(p)) ||
    relLower.startsWith('.') ||
    relLower.includes('/.') ||
    relLower.includes('\\') ||
    rel.includes('..')
  ) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  const absPath = path.resolve(storage.ROOT_DIR, rel);
  if (!absPath.startsWith(storage.ROOT_DIR + path.sep) && absPath !== storage.ROOT_DIR) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(absPath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(absPath).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    const headers = {
      'Content-Type': mime,
      'Accept-Ranges': 'bytes',
      'Last-Modified': stat.mtime.toUTCString()
    };

    const isWebGameAsset = relLower.startsWith('uploads/webgames/');
    const isPlayPage = relLower === 'play.html' || relLower === 'game.html';
    if (isPlayPage || isWebGameAsset) {
      // 启用跨源隔离，确保 Godot 4 WebAssembly / Unity WebGL 多线程与 SharedArrayBuffer 正常运行
      headers['Cross-Origin-Opener-Policy'] = 'same-origin';
      headers['Cross-Origin-Embedder-Policy'] = 'credentialless';
      if (isWebGameAsset) {
        headers['Cross-Origin-Resource-Policy'] = 'same-origin';
      }
    }

    const isTrackedPage = req.method === 'GET' && analytics.TRACKED_HTML_PAGES.has(relLower);
    const isDownloadReq = req.method === 'GET' && (relLower.startsWith('uploads/packages/') || parsedUrl.searchParams.get('download') === '1');
    const isPublicHydratedHtml = PUBLIC_HYDRATED_HTML.has(relLower);
    if (isPublicHydratedHtml || relLower === 'play.html' || isDownloadReq) {
      // 公开页面内联实时数据、网页即玩入口与安装包下载均禁缓存，防止浏览器或代理缓存导致统计漏计或拿到旧包
      headers['Cache-Control'] = 'no-store, no-cache, must-revalidate';
    } else if (ext === '.json' || ext === '.html') {
      headers['Cache-Control'] = 'no-cache';
    } else if (isWebGameAsset) {
      // 版本号隔离目录内的静态资源永久强缓存，热更新时自动切换到新版本目录彻底无缓存残留
      headers['Cache-Control'] = 'public, max-age=31536000, immutable';
    } else if (rel.startsWith('resources/') || rel.startsWith('assets/') || rel.startsWith('uploads/')) {
      headers['Cache-Control'] = 'public, max-age=3600';
    }

    if (parsedUrl.searchParams.get('download') === '1') {
      const dlName = parsedUrl.searchParams.get('name') || path.basename(absPath);
      headers['Content-Disposition'] = `attachment; filename*=UTF-8''${encodeURIComponent(dlName)}`;
    }

    const range = req.headers.range;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (match) {
        const start = match[1] ? parseInt(match[1], 10) : 0;
        const end = match[2] ? Math.min(parseInt(match[2], 10), stat.size - 1) : stat.size - 1;
        if (start >= stat.size || start > end) {
          res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
          res.end();
          return;
        }
        // 仅在下载起始分片计数，同时跳过下载器常见的 bytes=0-0 单字节探测请求，避免重复计数
        const isSingleByteProbe = start === 0 && end === 0 && stat.size > 1;
        if (isDownloadReq && start === 0 && !isSingleByteProbe) {
          try { analytics.recordDownload(req, parsedUrl, rel, { isAdmin: isAuthenticated(req) }); } catch (_) {}
        }
        headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;
        headers['Content-Length'] = end - start + 1;
        res.writeHead(206, headers);
        if (req.method === 'HEAD') return res.end();
        fs.createReadStream(absPath, { start, end }).pipe(res);
        return;
      }
    }

    if (isPublicHydratedHtml && !range && stat.size < 2 * 1024 * 1024) {
      fs.readFile(absPath, 'utf8', (readErr, html) => {
        if (readErr) {
          res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Read Error');
          return;
        }
        if (isTrackedPage) {
          try { analytics.recordPageVisit(req, parsedUrl, relLower, { isAdmin: isAuthenticated(req) }); } catch (_) {}
        }
        const bootstrapTag = getBootstrapScriptTag();
        let body = html;
        if (bootstrapTag) {
          if (/<head[^>]*>/i.test(body)) {
            body = body.replace(/<head[^>]*>/i, (m) => m + '\n  ' + bootstrapTag);
          } else {
            body = bootstrapTag + body;
          }
        }
        const buf = Buffer.from(body, 'utf8');
        headers['Content-Length'] = buf.length;
        res.writeHead(200, headers);
        if (req.method === 'HEAD') return res.end();
        res.end(buf);
      });
      return;
    }

    if (isWebGameAsset && ext === '.html' && !range && stat.size < 20 * 1024 * 1024) {
      fs.readFile(absPath, 'utf8', (readErr, html) => {
        if (readErr) {
          res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Read Error');
          return;
        }
        let body = html;
        if (!body.includes('__PT_VRAM_GUARD__')) {
          const guardScript =
            '<script>(function(){if(window.__PT_VRAM_GUARD__)return;window.__PT_VRAM_GUARD__=1;' +
            'var p=new URLSearchParams(location.search),plat=(p.get("pt_platform")||"").toLowerCase(),ua=navigator.userAgent||"";' +
            'var isIOS=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);' +
            'var isMobile=plat==="mobile"||(plat!=="windows"&&plat!=="desktop"&&(/Android|OpenHarmony|HarmonyOS|ArkWeb|iPhone|iPad|iPod|Mobile/i.test(ua)||isIOS||(window.matchMedia&&window.matchMedia("(pointer: coarse)").matches&&Math.min(innerWidth,innerHeight)<=1024)));' +
            'if(!isMobile)return;' +
            'var mem=Number(navigator.deviceMemory||0),isLowRam=mem>0&&mem<=4;' +
            'var isTablet=Math.min(screen.width||innerWidth,screen.height||innerHeight)>=720;' +
            'var isGodot=/tianmei-duel/i.test(location.pathname);' +
            'var cap=isGodot?(isLowRam?1:(isTablet?1.5:1.25)):(isLowRam?1.25:1.5);' +
            'if((window.devicePixelRatio||1)>cap){try{Object.defineProperty(window,"devicePixelRatio",{configurable:true,get:function(){return cap;}});}catch(_){}}' +
            'if(typeof HTMLCanvasElement!=="undefined"&&HTMLCanvasElement.prototype.getContext){' +
            'var og=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,a){' +
            'if(t==="webgl"||t==="webgl2"||t==="experimental-webgl"){var n=Object.assign({},a||{});if(isGodot||isLowRam||isIOS)n.antialias=false;if(!n.powerPreference)n.powerPreference="default";return og.call(this,t,n);}' +
            'return og.call(this,t,a);};}' +
            '})();</script>';
          if (/<head[^>]*>/i.test(body)) {
            body = body.replace(/<head[^>]*>/i, (m) => m + guardScript);
          } else {
            body = guardScript + body;
          }
        }
        const buf = Buffer.from(body, 'utf8');
        headers['Content-Length'] = buf.length;
        res.writeHead(200, headers);
        if (req.method === 'HEAD') return res.end();
        res.end(buf);
      });
      return;
    }

    if (isTrackedPage) {
      try { analytics.recordPageVisit(req, parsedUrl, relLower, { isAdmin: isAuthenticated(req) }); } catch (_) {}
    } else if (isDownloadReq) {
      try { analytics.recordDownload(req, parsedUrl, rel, { isAdmin: isAuthenticated(req) }); } catch (_) {}
    }

    headers['Content-Length'] = stat.size;
    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(absPath).pipe(res);
  });
}

/* ---------------- API 路由处理 ---------------- */
async function handleApi(req, res, parsedUrl) {
  const pathname = parsedUrl.pathname;
  const method = req.method.toUpperCase();

  // 1. 公开健康检查与前台聚合接口
  if (method === 'GET' && pathname === '/api/health') {
    const data = storage.loadStudioData();
    return sendJson(res, 200, {
      ok: true,
      mode: 'local',
      storage: 'local-disk (cloud-adapter-ready)',
      updatedAt: data.updatedAt,
      counts: {
        games: data.games.length,
        films: data.films.length,
        news: data.news.length,
        people: data.people.length
      }
    });
  }

  if (method === 'GET' && pathname === '/api/site-data') {
    return sendJson(res, 200, storage.loadStudioData());
  }

  if (method === 'GET' && pathname === '/api/games') {
    return sendJson(res, 200, { items: storage.loadStudioData().games });
  }
  if (method === 'GET' && pathname === '/api/films') {
    return sendJson(res, 200, { items: storage.loadStudioData().films });
  }
  if (method === 'GET' && pathname === '/api/news') {
    return sendJson(res, 200, { items: storage.loadStudioData().news });
  }
  if (method === 'GET' && pathname === '/api/people') {
    return sendJson(res, 200, { items: storage.loadStudioData().people });
  }

  // 1.4 网页即玩版本清单接口（热更新核心：no-store，前端每次打开或轮询均拿到最新线上版本指针）
  const webManifestMatch = /^\/api\/webgames\/([^/]+)\/manifest$/.exec(pathname);
  if (method === 'GET' && webManifestMatch) {
    const gameId = decodeURIComponent(webManifestMatch[1]);
    const data = storage.loadStudioData();
    const game = (data.games || []).find((g) => g && g.id === gameId);
    if (!game) return sendJson(res, 404, { error: '未找到该游戏作品' });
    return sendJson(res, 200, {
      ok: true,
      id: game.id,
      title: game.title,
      en: game.en || '',
      displayTitle: game.displayTitle || game.title,
      poster: game.poster || game.heroImg || '',
      heroImg: game.heroImg || game.poster || '',
      webPlay: game.webPlay || null,
      downloads: Array.isArray(game.downloads) ? game.downloads : (game.download ? [game.download] : [])
    }, { 'Cache-Control': 'no-store, no-cache, must-revalidate' });
  }

  // 1.5 公开订阅通讯提交接口（访客填写邮箱 -> 私有落盘 + 可选触发 SMTP 邮件通知）
  if (method === 'POST' && pathname === '/api/subscribe') {
    const body = await readJsonBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    const page = String(body.page || '/').trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 160) {
      return sendJson(res, 400, { error: '请输入有效的电子邮箱地址' });
    }
    const result = storage.addSubscriber(email, page);
    let notified = false;
    const smtp = config.smtp;
    if (!result.alreadySubscribed && smtp && smtp.enabled && smtp.host && smtp.user && smtp.pass) {
      const studioData = storage.loadStudioData();
      const fallbackTo = (studioData.siteContent && studioData.siteContent.global && studioData.siteContent.global.footer && studioData.siteContent.global.footer.email) || smtp.user;
      const toEmail = smtp.toEmail || fallbackTo;
      notified = true;
      mailer.sendSmtpMail(smtp, {
        to: toEmail,
        fromName: 'PlayTAFA 官网订阅通知',
        subject: `[PlayTAFA 新订阅] ${email}`,
        text: [
          'PlayTAFA 官网收到一位新的通讯订阅用户：',
          '',
          `订阅邮箱：${email}`,
          `提交时间：${new Date(result.item.createdAt).toLocaleString('zh-CN', { hour12: false })}`,
          `来源页面：${result.item.page}`,
          `当前总订阅数：${result.total}`,
          '',
          '你也可以随时登录 PlayTAFA 管理后台「订阅用户」查看并导出完整名单。'
        ].join('\n')
      }).catch((err) => {
        console.error('[PlayTAFA Mailer Error]', err.message);
      });
    }
    return sendJson(res, result.alreadySubscribed ? 200 : 201, {
      ok: true,
      alreadySubscribed: result.alreadySubscribed,
      notified,
      message: result.alreadySubscribed
        ? '这个邮箱已经订阅过啦，无需重复提交！'
        : '感谢订阅！我们已记录你的邮箱，最新动态发布时会第一时间通知你。'
    });
  }

  // 1.6 轻量级前台停留时长与在线心跳信标（无 Cookie，不重复计 PV）
  if (method === 'POST' && pathname === '/api/analytics/beacon') {
    try {
      const body = await readJsonBody(req, 8 * 1024);
      analytics.recordBeacon(req, body, { isAdmin: isAuthenticated(req) });
    } catch (_) {}
    res.writeHead(204, { 'Cache-Control': 'no-store' });
    res.end();
    return;
  }

  // 2. 认证接口
  if (method === 'GET' && pathname === '/api/auth/me') {
    return sendJson(res, 200, {
      authenticated: isAuthenticated(req),
      isDefaultPassword: Boolean(config.isDefaultPassword)
    });
  }

  if (method === 'POST' && pathname === '/api/auth/login') {
    const body = await readJsonBody(req);
    const pwd = String(body.password || '');
    const envPwd = process.env.PLAYTAFA_ADMIN_PASSWORD;
    const valid = envPwd
      ? pwd === envPwd
      : verifyPassword(pwd, config.passwordSalt, config.passwordHash);
    if (!valid) {
      return sendJson(res, 401, { error: '密码不正确，请重试' });
    }
    const isHttps = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase() === 'https';
    const secureFlag = isHttps ? '; Secure' : '';
    const token = signToken({ role: 'admin', exp: Date.now() + SESSION_TTL_MS });
    const cookie = `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax${secureFlag}; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`;
    return sendJson(res, 200, {
      ok: true,
      isDefaultPassword: Boolean(config.isDefaultPassword)
    }, { 'Set-Cookie': cookie });
  }

  if (method === 'POST' && pathname === '/api/auth/logout') {
    const isHttps = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase() === 'https';
    const secureFlag = isHttps ? '; Secure' : '';
    const cookie = `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax${secureFlag}; Max-Age=0`;
    return sendJson(res, 200, { ok: true }, { 'Set-Cookie': cookie });
  }

  // 以下接口均需登录校验
  if (!isAuthenticated(req)) {
    return sendJson(res, 401, { error: '未登录或会话已过期，请重新登录后台' });
  }

  if (method === 'POST' && pathname === '/api/auth/password') {
    const body = await readJsonBody(req);
    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '').trim();
    if (newPassword.length < 6) {
      return sendJson(res, 400, { error: '新密码长度至少需要 6 位' });
    }
    const valid = verifyPassword(currentPassword, config.passwordSalt, config.passwordHash);
    if (!valid) {
      return sendJson(res, 400, { error: '当前密码错误' });
    }
    const { salt, hash } = hashPassword(newPassword);
    config.passwordSalt = salt;
    config.passwordHash = hash;
    config.isDefaultPassword = false;
    config.updatedAt = new Date().toISOString();
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf8');
    return sendJson(res, 200, { ok: true });
  }

  // 3. 流式文件上传（图片 / 视频 / 游戏大文件安装包）
  if (method === 'POST' && pathname === '/api/upload') {
    const rawNameHeader = req.headers['x-file-name'] || parsedUrl.searchParams.get('filename') || 'upload.bin';
    let originalName = 'upload.bin';
    try {
      originalName = decodeURIComponent(String(rawNameHeader));
    } catch (_) {
      originalName = String(rawNameHeader);
    }
    const category = parsedUrl.searchParams.get('category') || req.headers['x-file-category'] || '';
    const saved = await storage.saveStreamUpload(req, originalName, category);
    return sendJson(res, 201, { ok: true, file: saved });
  }

  if (method === 'GET' && pathname === '/api/uploads') {
    return sendJson(res, 200, storage.listUploads());
  }

  if (method === 'POST' && pathname === '/api/uploads/delete') {
    const body = await readJsonBody(req);
    const removed = storage.deleteUpload(body.url);
    return sendJson(res, 200, { ok: true, removed });
  }

  // 3.4 网页游戏一键热更新发布与版本回滚（流式上传 .zip / .html / HTML5 .apk -> 原子切换版本指针）
  const webReleaseMatch = /^\/api\/webgames\/([^/]+)\/release$/.exec(pathname);
  if (method === 'POST' && webReleaseMatch) {
    const gameId = decodeURIComponent(webReleaseMatch[1]);
    const data = storage.loadStudioData();
    const idx = (data.games || []).findIndex((g) => g && g.id === gameId);
    if (idx === -1) return sendJson(res, 404, { error: `未找到游戏 "${gameId}"` });

    const originalName = decodeURIComponent(req.headers['x-filename'] || parsedUrl.searchParams.get('filename') || 'webgame.zip');
    const version = decodeURIComponent(req.headers['x-version'] || parsedUrl.searchParams.get('version') || '');
    const targetRaw = String(req.headers['x-target'] || parsedUrl.searchParams.get('target') || 'all').trim().toLowerCase();
    const target = ['all', 'desktop', 'mobile'].includes(targetRaw) ? targetRaw : 'all';
    const changelog = decodeURIComponent(req.headers['x-changelog'] || parsedUrl.searchParams.get('changelog') || '');
    const orientationRaw = String(req.headers['x-orientation'] || parsedUrl.searchParams.get('orientation') || '').trim().toLowerCase();
    const engineRaw = String(req.headers['x-engine'] || parsedUrl.searchParams.get('engine') || '').trim().toLowerCase();

    const release = await storage.saveWebGameRelease(req, gameId, { originalName, version, target, changelog });
    const game = data.games[idx];
    const prev = (game.webPlay && typeof game.webPlay === 'object') ? game.webPlay : {};
    const nextEntryUrl = target === 'mobile' ? (prev.entryUrl || release.entryUrl) : release.entryUrl;
    const nextMobileUrl = target === 'mobile'
      ? release.entryUrl
      : (target === 'all' ? '' : (prev.mobileEntryUrl || ''));

    const histEntry = {
      version: release.version,
      target,
      entryUrl: nextEntryUrl,
      mobileEntryUrl: nextMobileUrl,
      changelog: changelog || '网页版热更新发布',
      fileCount: release.fileCount,
      sizeBytes: release.sizeBytes,
      sizeFormatted: release.sizeFormatted,
      releasedAt: release.releasedAt
    };
    const prevHist = Array.isArray(prev.history) ? prev.history : [];
    const nextHist = [histEntry].concat(prevHist.filter((h) => h && h.entryUrl !== histEntry.entryUrl)).slice(0, 10);

    game.webPlay = normalizeWebPlay({
      enabled: true,
      version: release.version,
      entryUrl: nextEntryUrl,
      mobileEntryUrl: nextMobileUrl,
      orientation: ['auto', 'landscape', 'portrait'].includes(orientationRaw) ? orientationRaw : (prev.orientation || 'auto'),
      engine: ['html5', 'godot', 'unity', 'cocos'].includes(engineRaw) ? engineRaw : (prev.engine || 'html5'),
      controlsDesktop: prev.controlsDesktop || '',
      controlsMobile: prev.controlsMobile || '',
      changelog: histEntry.changelog,
      updatedAt: release.releasedAt,
      history: nextHist
    });
    const saved = storage.saveStudioData(data);
    return sendJson(res, 201, { ok: true, release, webPlay: game.webPlay, game: saved.games[idx] });
  }

  const webRollbackMatch = /^\/api\/webgames\/([^/]+)\/rollback$/.exec(pathname);
  if (method === 'POST' && webRollbackMatch) {
    const gameId = decodeURIComponent(webRollbackMatch[1]);
    const body = await readJsonBody(req);
    const targetVersion = String(body.version || '').trim();
    const targetEntryUrl = String(body.entryUrl || '').trim();
    const data = storage.loadStudioData();
    const idx = (data.games || []).findIndex((g) => g && g.id === gameId);
    if (idx === -1) return sendJson(res, 404, { error: `未找到游戏 "${gameId}"` });
    const game = data.games[idx];
    const wp = game.webPlay;
    if (!wp || !Array.isArray(wp.history) || !wp.history.length) {
      return sendJson(res, 400, { error: '该游戏暂无可回滚的历史版本' });
    }
    const found = wp.history.find((h) => (targetEntryUrl && h.entryUrl === targetEntryUrl) || (targetVersion && h.version === targetVersion));
    if (!found) return sendJson(res, 404, { error: '未找到指定历史版本' });

    game.webPlay = normalizeWebPlay(Object.assign({}, wp, {
      enabled: true,
      version: found.version,
      entryUrl: found.entryUrl,
      mobileEntryUrl: found.mobileEntryUrl || '',
      changelog: `已回滚至 ${found.version}` + (found.changelog ? `（${found.changelog}）` : ''),
      updatedAt: new Date().toISOString()
    }));
    const saved = storage.saveStudioData(data);
    return sendJson(res, 200, { ok: true, webPlay: game.webPlay, game: saved.games[idx] });
  }

  if (method === 'GET' && pathname === '/api/export') {
    const data = storage.loadStudioData();
    const json = JSON.stringify(data, null, 2);
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="playtafa-studio-${new Date().toISOString().slice(0, 10)}.json"`,
      'Content-Length': Buffer.byteLength(json)
    });
    res.end(json);
    return;
  }

  // 3.5 动态筛选标签管理（游戏/影片的主题与形式标签）
  if (method === 'PUT' && pathname === '/api/taxonomies') {
    const body = await readJsonBody(req);
    const data = storage.loadStudioData();
    const nextTax = Object.assign({}, data.taxonomies);
    for (const key of ['gameThemes', 'gameFormats', 'filmThemes', 'filmFormats']) {
      if (Array.isArray(body[key])) {
        nextTax[key] = body[key];
      }
    }
    data.taxonomies = storage.normalizeTaxonomies(nextTax);
    // 清理已删除标签在作品上的残留引用
    const validGameThemes = new Set(data.taxonomies.gameThemes.map((t) => t.value));
    const validGameFormats = new Set(data.taxonomies.gameFormats.map((t) => t.value));
    const validFilmThemes = new Set(data.taxonomies.filmThemes.map((t) => t.value));
    const validFilmFormats = new Set(data.taxonomies.filmFormats.map((t) => t.value));
    data.games.forEach((g) => {
      if (Array.isArray(g.themes)) g.themes = g.themes.filter((v) => validGameThemes.has(v));
      if (Array.isArray(g.formats)) g.formats = g.formats.filter((v) => validGameFormats.has(v));
    });
    data.films.forEach((f) => {
      if (Array.isArray(f.themes)) f.themes = f.themes.filter((v) => validFilmThemes.has(v));
      if (Array.isArray(f.formats)) f.formats = f.formats.filter((v) => validFilmFormats.has(v));
    });
    const saved = storage.saveStudioData(data);
    return sendJson(res, 200, { ok: true, taxonomies: saved.taxonomies });
  }

  // 3.6 全站页面内容管理（主页 home / 工作室简介 profile / 全站导航页脚与加载文案 global / 节日彩蛋 festivals）
  if (method === 'PUT' && pathname === '/api/site-content') {
    const body = await readJsonBody(req);
    const data = storage.loadStudioData();
    const merged = Object.assign({}, data.siteContent);
    if (body.home && typeof body.home === 'object') merged.home = body.home;
    if (body.profile && typeof body.profile === 'object') merged.profile = body.profile;
    if (body.global && typeof body.global === 'object') merged.global = body.global;
    if (body.festivals && typeof body.festivals === 'object') merged.festivals = body.festivals;
    data.siteContent = storage.normalizeSiteContent(merged);
    const saved = storage.saveStudioData(data);
    return sendJson(res, 200, { ok: true, siteContent: saved.siteContent });
  }

  // 3.68 网站访问量监测与统计分析接口（需管理员登录）
  if (method === 'GET' && pathname === '/api/analytics/summary') {
    const range = parsedUrl.searchParams.get('range') || '7d';
    const summary = analytics.getSummary(range, storage.loadStudioData());
    return sendJson(res, 200, summary);
  }

  if (method === 'GET' && pathname === '/api/analytics/export.csv') {
    const range = parsedUrl.searchParams.get('range') || '7d';
    const csv = analytics.exportCsv(range, storage.loadStudioData());
    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="playtafa-traffic-${range}-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Content-Length': Buffer.byteLength(csv)
    });
    res.end(csv);
    return;
  }

  if (method === 'PUT' && pathname === '/api/analytics/settings') {
    const body = await readJsonBody(req);
    const settings = analytics.updateSettings(body);
    return sendJson(res, 200, { ok: true, settings });
  }

  if (method === 'POST' && pathname === '/api/analytics/import-caddy') {
    const result = analytics.importCaddyLogs();
    return sendJson(res, 200, Object.assign({ ok: true }, result));
  }

  if (method === 'POST' && pathname === '/api/analytics/reset') {
    const body = await readJsonBody(req);
    if (!body || body.confirm !== 'RESET') {
      return sendJson(res, 400, { error: '请确认清空操作' });
    }
    analytics.resetAnalytics();
    return sendJson(res, 200, { ok: true });
  }

  // 3.7 订阅用户名单管理 & SMTP 邮件提醒配置（需管理员登录）
  if (method === 'GET' && pathname === '/api/subscribers') {
    const items = storage.loadSubscribers();
    return sendJson(res, 200, { items, total: items.length });
  }

  if (method === 'GET' && pathname === '/api/subscribers/export.csv') {
    const items = storage.loadSubscribers();
    const csvEscape = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const lines = ['\uFEFF邮箱地址,订阅时间,来源页面'].concat(
      items.map((it) => [csvEscape(it.email), csvEscape(it.createdAt), csvEscape(it.page)].join(','))
    );
    const csv = lines.join('\r\n');
    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="playtafa-subscribers-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Content-Length': Buffer.byteLength(csv)
    });
    res.end(csv);
    return;
  }

  const subDelMatch = /^\/api\/subscribers\/([^/]+)$/.exec(pathname);
  if (method === 'DELETE' && subDelMatch) {
    const removed = storage.deleteSubscriber(decodeURIComponent(subDelMatch[1]));
    if (!removed) return sendJson(res, 404, { error: '未找到该订阅记录' });
    return sendJson(res, 200, { ok: true });
  }

  if (method === 'GET' && pathname === '/api/mail/config') {
    const smtp = config.smtp || {};
    const studioData = storage.loadStudioData();
    const defaultTo = (studioData.siteContent && studioData.siteContent.global && studioData.siteContent.global.footer && studioData.siteContent.global.footer.email) || 'wanzhuantianmei@gmail.com';
    return sendJson(res, 200, {
      enabled: Boolean(smtp.enabled),
      host: smtp.host || 'smtp.qq.com',
      port: smtp.port || 465,
      secure: smtp.secure !== undefined ? Boolean(smtp.secure) : true,
      user: smtp.user || '',
      hasPass: Boolean(smtp.pass),
      toEmail: smtp.toEmail || defaultTo
    });
  }

  if (method === 'PUT' && pathname === '/api/mail/config') {
    const body = await readJsonBody(req);
    const prev = config.smtp || {};
    const nextPass = (body.pass != null && String(body.pass).trim()) ? String(body.pass).trim() : (prev.pass || '');
    const port = parseInt(body.port || '465', 10) || 465;
    config.smtp = {
      enabled: Boolean(body.enabled),
      host: String(body.host || '').trim(),
      port,
      secure: body.secure !== undefined ? Boolean(body.secure) : (port === 465),
      user: String(body.user || '').trim(),
      pass: nextPass,
      toEmail: String(body.toEmail || '').trim()
    };
    config.updatedAt = new Date().toISOString();
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf8');
    return sendJson(res, 200, {
      ok: true,
      config: {
        enabled: config.smtp.enabled,
        host: config.smtp.host,
        port: config.smtp.port,
        secure: config.smtp.secure,
        user: config.smtp.user,
        hasPass: Boolean(config.smtp.pass),
        toEmail: config.smtp.toEmail
      }
    });
  }

  if (method === 'POST' && pathname === '/api/mail/test') {
    const body = await readJsonBody(req);
    const prev = config.smtp || {};
    const testCfg = {
      host: String(body.host || prev.host || '').trim(),
      port: parseInt(body.port || prev.port || '465', 10) || 465,
      secure: body.secure !== undefined ? Boolean(body.secure) : (prev.secure !== undefined ? Boolean(prev.secure) : true),
      user: String(body.user || prev.user || '').trim(),
      pass: (body.pass != null && String(body.pass).trim()) ? String(body.pass).trim() : (prev.pass || ''),
      toEmail: String(body.toEmail || prev.toEmail || '').trim()
    };
    await mailer.sendSmtpMail(testCfg, {
      to: testCfg.toEmail || testCfg.user,
      fromName: 'PlayTAFA 官网测试',
      subject: '[PlayTAFA] 订阅提醒邮件配置测试成功',
      text: `恭喜！你的 PlayTAFA 官网 SMTP 邮件提醒已配置成功。\n\n发信服务器：${testCfg.host}:${testCfg.port}\n发信邮箱：${testCfg.user}\n接收邮箱：${testCfg.toEmail || testCfg.user}\n测试时间：${new Date().toLocaleString('zh-CN', { hour12: false })}`
    });
    return sendJson(res, 200, { ok: true, message: `测试邮件已成功发送至 ${testCfg.toEmail || testCfg.user}` });
  }

  // 3.9 批量同步整组集合（支持后台「先点保存草稿、再点上传发布」工作流）
  const batchMatch = /^\/api\/collection\/(games|films|news|people)$/.exec(pathname);
  if (batchMatch && method === 'PUT') {
    const col = batchMatch[1];
    const body = await readJsonBody(req);
    if (!body || !Array.isArray(body.items)) {
      return sendJson(res, 400, { error: '请提供合法的 items 数组' });
    }
    const normalizer = col === 'games' ? normalizeGame : col === 'films' ? normalizeFilm : col === 'news' ? normalizeNews : normalizePerson;
    const data = storage.loadStudioData();
    const seen = new Set();
    const nextList = [];
    for (const rawItem of body.items) {
      const normalized = normalizer(rawItem, rawItem && rawItem.id);
      if (seen.has(normalized.id)) continue;
      seen.add(normalized.id);
      nextList.push(normalized);
    }
    data[col] = nextList;
    const saved = storage.saveStudioData(data);
    return sendJson(res, 200, { ok: true, items: saved[col] });
  }

  // 4. 统一集合 CRUD 路由（games / films / news / people）
  const collectionMatch = /^\/api\/(games|films|news|people)(?:\/([^/]+))?$/.exec(pathname);
  if (collectionMatch) {
    const col = collectionMatch[1];
    const sub = collectionMatch[2] ? decodeURIComponent(collectionMatch[2]) : null;
    const normalizer = col === 'games' ? normalizeGame : col === 'films' ? normalizeFilm : col === 'news' ? normalizeNews : normalizePerson;

    if (method === 'POST' && sub === 'reorder') {
      const body = await readJsonBody(req);
      const ids = Array.isArray(body.ids) ? body.ids.map(String) : [];
      const data = storage.loadStudioData();
      const map = new Map(data[col].map((item) => [item.id, item]));
      const ordered = [];
      ids.forEach((id) => {
        if (map.has(id)) {
          ordered.push(map.get(id));
          map.delete(id);
        }
      });
      map.forEach((item) => ordered.push(item));
      data[col] = ordered;
      const saved = storage.saveStudioData(data);
      return sendJson(res, 200, { ok: true, items: saved[col] });
    }

    if (method === 'POST' && !sub) {
      const body = await readJsonBody(req);
      const data = storage.loadStudioData();
      const item = normalizer(body);
      if (data[col].some((x) => x.id === item.id)) {
        return sendJson(res, 409, { error: `标识 ID "${item.id}" 已存在，请换一个 ID` });
      }
      if (col === 'games' && item.featuredOnHome) {
        data.games.forEach((g) => { g.featuredOnHome = false; });
      }
      if (col === 'news' && item.featured) {
        data.news.forEach((n) => { n.featured = false; });
      }
      data[col].unshift(item);
      const saved = storage.saveStudioData(data);
      return sendJson(res, 201, { ok: true, item, items: saved[col] });
    }

    if (method === 'PUT' && sub) {
      const body = await readJsonBody(req);
      const data = storage.loadStudioData();
      const idx = data[col].findIndex((x) => x.id === sub);
      if (idx === -1) {
        return sendJson(res, 404, { error: `未找到记录 "${sub}"` });
      }
      const nextId = body.id ? slugifyId(body.id) : sub;
      if (nextId !== sub && data[col].some((x) => x.id === nextId)) {
        return sendJson(res, 409, { error: `新 ID "${nextId}" 已被占用` });
      }
      const updated = normalizer(body, nextId);
      if (col === 'games' && updated.featuredOnHome) {
        data.games.forEach((g) => { g.featuredOnHome = false; });
      }
      if (col === 'news' && updated.featured) {
        data.news.forEach((n) => { n.featured = false; });
      }
      data[col][idx] = updated;
      const saved = storage.saveStudioData(data);
      return sendJson(res, 200, { ok: true, item: updated, items: saved[col] });
    }

    if (method === 'DELETE' && sub) {
      const data = storage.loadStudioData();
      const before = data[col].length;
      data[col] = data[col].filter((x) => x.id !== sub);
      if (data[col].length === before) {
        return sendJson(res, 404, { error: `未找到记录 "${sub}"` });
      }
      const saved = storage.saveStudioData(data);
      return sendJson(res, 200, { ok: true, items: saved[col] });
    }
  }

  return sendJson(res, 404, { error: `未知接口: ${method} ${pathname}` });
}

/* ---------------- 动态 SEO：robots.txt & sitemap.xml ---------------- */
function resolveSiteOrigin(req) {
  if (process.env.SITE_ORIGIN) {
    return String(process.env.SITE_ORIGIN).replace(/\/+$/, '');
  }
  const rawProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  const proto = (rawProto === 'https' || rawProto === 'http') ? rawProto : 'http';
  const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || `${HOST}:${PORT}`).split(',')[0].trim();
  const safeHost = rawHost.replace(/[^a-zA-Z0-9.\-:\[\]]/g, '') || `${HOST}:${PORT}`;
  return `${proto}://${safeHost}`;
}

function xmlEscape(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function serveRobotsTxt(req, res) {
  const origin = resolveSiteOrigin(req);
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /admin.html',
    'Disallow: /api/',
    'Disallow: /uploads/packages/',
    'Disallow: /uploads/webgames/',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    ''
  ].join('\n');
  res.writeHead(200, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'public, max-age=3600',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(req.method === 'HEAD' ? undefined : body);
}

function serveSitemapXml(req, res) {
  const origin = resolveSiteOrigin(req);
  const data = storage.loadStudioData();
  const lastmod = String(data.updatedAt || new Date().toISOString()).slice(0, 10);
  const entries = [
    { loc: `${origin}/`, changefreq: 'weekly', priority: '1.0' },
    { loc: `${origin}/games.html`, changefreq: 'weekly', priority: '0.9' },
    { loc: `${origin}/films.html`, changefreq: 'weekly', priority: '0.9' },
    { loc: `${origin}/news.html`, changefreq: 'weekly', priority: '0.8' },
    { loc: `${origin}/profile.html`, changefreq: 'monthly', priority: '0.7' },
    { loc: `${origin}/people.html`, changefreq: 'monthly', priority: '0.7' }
  ];
  (Array.isArray(data.games) ? data.games : []).forEach((g) => {
    if (g && g.id) {
      entries.push({ loc: `${origin}/game.html?id=${encodeURIComponent(g.id)}`, changefreq: 'weekly', priority: '0.85' });
    }
  });
  (Array.isArray(data.news) ? data.news : []).forEach((n) => {
    if (n && n.id) {
      entries.push({ loc: `${origin}/article.html?id=${encodeURIComponent(n.id)}`, changefreq: 'monthly', priority: '0.75' });
    }
  });
  (Array.isArray(data.people) ? data.people : []).forEach((p) => {
    if (p && p.id) {
      entries.push({ loc: `${origin}/person.html?id=${encodeURIComponent(p.id)}`, changefreq: 'monthly', priority: '0.65' });
    }
  });

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map((u) =>
      `  <url>\n    <loc>${xmlEscape(u.loc)}</loc>\n    <lastmod>${xmlEscape(lastmod)}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
    ),
    '</urlset>',
    ''
  ].join('\n');

  res.writeHead(200, {
    'Content-Type': 'application/xml; charset=utf-8',
    'Cache-Control': 'no-cache',
    'Content-Length': Buffer.byteLength(xml)
  });
  res.end(req.method === 'HEAD' ? undefined : xml);
}

/* ---------------- 启动 HTTP 服务 ---------------- */
storage.ensureDirs();

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url, `http://${req.headers.host || `${HOST}:${PORT}`}`);
    if (parsedUrl.pathname.startsWith('/api/')) {
      await handleApi(req, res, parsedUrl);
    } else if (parsedUrl.pathname === '/robots.txt' && (req.method === 'GET' || req.method === 'HEAD')) {
      serveRobotsTxt(req, res);
    } else if (parsedUrl.pathname === '/sitemap.xml' && (req.method === 'GET' || req.method === 'HEAD')) {
      serveSitemapXml(req, res);
    } else {
      serveStatic(req, res, parsedUrl);
    }
  } catch (err) {
    console.error('[PlayTAFA Server Error]', err);
    if (!res.headersSent) {
      sendJson(res, 500, { error: err.message || '服务器内部错误' });
    } else {
      res.end();
    }
  }
});

// 支持大文件长时间上传（无默认 5 分钟请求超时中断）
server.requestTimeout = 0;
server.headersTimeout = 60 * 1000;

server.listen(PORT, HOST, () => {
  console.log('');
  console.log('======================================================');
  console.log('  PlayTAFA 工作室官网 + 统一内容管理后台 已启动');
  console.log('======================================================');
  console.log(`  前台官网：  http://${HOST}:${PORT}/`);
  console.log(`  管理后台：  http://${HOST}:${PORT}/admin`);
  console.log(`  数据文件：  ${storage.DATA_FILE}`);
  console.log(`  上传目录：  ${storage.UPLOADS_DIR}`);
  console.log('  默认密码：  playtafa2026（可在后台「设置」中修改）');
  console.log('======================================================');
  console.log('');
});
