'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

/**
 * PlayTAFA 轻量级全站访问统计与行为分析引擎（零外部依赖、无 Cookie、隐私脱敏）
 * ---------------------------------------------------------------------------
 * 1. 纯服务端一跳采集 HTML 页面浏览、网页即玩启动、客户端安装包下载与搜索引擎爬虫；
 * 2. 可选轻量级前端信标补充平均停留时长与实时在线心跳（不重复计 PV）；
 * 3. 访客标识采用服务端随机盐 HMAC-SHA256 不可逆哈希，硬盘永不落盘原始 IP；
 * 4. 内存实时聚合 + 4 秒防抖原子写盘，对前台访问零阻塞；
 * 5. 支持从 Caddy 访问日志（logs/caddy-access.log*）一键去重回溯历史访问数据。
 */

const ANALYTICS_DIR = path.join(__dirname, 'analytics');
const STORE_FILE = path.join(ANALYTICS_DIR, 'traffic.json');
const LOGS_DIR = path.resolve(__dirname, '..', 'logs');

// 统一按北京时间（UTC+8，支持环境变量覆盖）切分「今日 / 昨日 / 小时」
const TZ_OFFSET_MIN = parseInt(process.env.PLAYTAFA_TZ_OFFSET_MIN || '480', 10);
const TZ_OFFSET_MS = (Number.isFinite(TZ_OFFSET_MIN) ? TZ_OFFSET_MIN : 480) * 60 * 1000;

const ONLINE_WINDOW_MS = 5 * 60 * 1000;       // 5 分钟内视为实时在线
const SESSION_WINDOW_MS = 30 * 60 * 1000;     // 30 分钟内视为同一会话
const FLUSH_DELAY_MS = 4000;                  // 4 秒防抖异步写盘
const MAX_DAYS_RETAINED = 365;                // 最多保留 365 天日级汇总
const MAX_HOURS_RETAINED = 72;                // 最多保留 72 小时小时级汇总
const MAX_RECENT_EVENTS = 150;                // 最近实时日志环状缓存上限
const MAX_UV_PER_DAY = 20000;                 // 单日 UV 去重集合安全上限
const MAX_PAGE_UV_PER_DAY = 5000;             // 单页日 UV 集合安全上限
const MAX_FIRST_SEEN = 100000;                // 历史访客首次访问索引上限
const MAX_CADDY_IMPORT_HASHES = 50000;        // Caddy 日志导入去重记录上限

const TRACKED_HTML_PAGES = new Set([
  'index.html',
  'games.html',
  'game.html',
  'films.html',
  'news.html',
  'article.html',
  'profile.html',
  'people.html',
  'person.html',
  'play.html'
]);

const DETAIL_ID_PAGES = new Set([
  'game.html',
  'play.html',
  'article.html',
  'person.html'
]);

const STATIC_PAGE_LABELS = {
  '/index.html': '官网首页',
  '/games.html': '游戏作品列表',
  '/films.html': '影片作品列表',
  '/news.html': '动态 / 新闻列表',
  '/profile.html': '工作室简介',
  '/people.html': '团队成员列表',
  '/game.html': '游戏详情页',
  '/play.html': '网页即玩舞台',
  '/article.html': '动态文章详情',
  '/person.html': '成员档案详情'
};

const BOT_RULES = [
  { re: /Baiduspider/i, name: '百度爬虫 (Baiduspider)' },
  { re: /Googlebot|Google-InspectionTool|AdsBot-Google/i, name: 'Google 爬虫' },
  { re: /bingbot|msnbot|BingPreview/i, name: 'Bing 爬虫' },
  { re: /Bytespider/i, name: '字节跳动爬虫 (Bytespider)' },
  { re: /Sogou/i, name: '搜狗爬虫' },
  { re: /360Spider|HaosouSpider/i, name: '360 爬虫' },
  { re: /YisouSpider/i, name: '神马爬虫' },
  { re: /PetalBot/i, name: '华为 PetalBot' },
  { re: /YandexBot/i, name: 'Yandex 爬虫' },
  { re: /DuckDuckBot/i, name: 'DuckDuckGo 爬虫' },
  { re: /Applebot/i, name: 'Applebot' },
  { re: /GPTBot|OAI-SearchBot|ChatGPT-User/i, name: 'OpenAI 爬虫' },
  { re: /ClaudeBot|anthropic-ai/i, name: 'Anthropic 爬虫' },
  { re: /AhrefsBot|SemrushBot|MJ12bot|DotBot/i, name: 'SEO 分析爬虫' },
  { re: /facebookexternalhit|Twitterbot|LinkedInBot|TelegramBot|Discordbot|Slackbot/i, name: '社交卡片抓取' },
  { re: /^(curl|wget|python-requests|python-urllib|Go-http-client|Java|Scrapy|axios|node-fetch|Undici|PostmanRuntime|Insomnia)\b/i, name: '脚本 / 探测客户端' },
  { re: /\b(bot|spider|crawler|slurp|scraper|archiver|lighthouse|pagespeed|pingdom|uptimerobot|zabbix)\b/i, name: '其他爬虫 / 监测' }
];

const REFERRER_RULES = [
  { re: /(^|\.)(xiaohongshu\.com|xhslink\.com)$/i, label: '小红书' },
  { re: /(^|\.)(douyin\.com|iesdouyin\.com|snssdk\.com)$/i, label: '抖音' },
  { re: /(^|\.)(weixin\.qq\.com|mp\.weixin\.qq\.com|wx\.qq\.com|wechat\.com)$/i, label: '微信' },
  { re: /(^|\.)(bilibili\.com|b23\.tv)$/i, label: '哔哩哔哩' },
  { re: /(^|\.)(weibo\.com|weibo\.cn|t\.cn)$/i, label: '微博' },
  { re: /(^|\.)baidu\.com$/i, label: '百度搜索' },
  { re: /(^|\.)bing\.com$/i, label: 'Bing 搜索' },
  { re: /(^|\.)google\.[a-z.]+$/i, label: 'Google 搜索' },
  { re: /(^|\.)sogou\.com$/i, label: '搜狗搜索' },
  { re: /(^|\.)so\.com$/i, label: '360 搜索' },
  { re: /(^|\.)(quark\.cn|sm\.cn)$/i, label: '夸克 / 神马搜索' },
  { re: /(^|\.)zhihu\.com$/i, label: '知乎' },
  { re: /(^|\.)github\.com$/i, label: 'GitHub' },
  { re: /(^|\.)taptap\.(cn|com)$/i, label: 'TapTap' },
  { re: /(^|\.)itch\.io$/i, label: 'itch.io' },
  { re: /(^|\.)steampowered\.com$/i, label: 'Steam' },
  { re: /(^|\.)(qq\.com|qzone\.qq\.com)$/i, label: 'QQ / 空间' }
];

/* ---------------- 时间与格式化工具 ---------------- */
function toLocalParts(tsMs) {
  const d = new Date(tsMs + TZ_OFFSET_MS);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  const ss = String(d.getUTCSeconds()).padStart(2, '0');
  return {
    dateKey: `${y}-${m}-${day}`,
    hourKey: `${y}-${m}-${day} ${hh}`,
    hour: d.getUTCHours(),
    timeStr: `${hh}:${mm}:${ss}`,
    isoLocal: `${y}-${m}-${day} ${hh}:${mm}:${ss}`
  };
}

function shiftDateKey(dateKey, deltaDays) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const ms = Date.UTC(y, m - 1, d) + deltaDays * 86400000;
  const nd = new Date(ms);
  return `${nd.getUTCFullYear()}-${String(nd.getUTCMonth() + 1).padStart(2, '0')}-${String(nd.getUTCDate()).padStart(2, '0')}`;
}

function listDateKeysBetween(startKey, endKey) {
  const out = [];
  if (!startKey || !endKey || startKey > endKey) return out;
  let cur = startKey;
  let guard = 0;
  while (cur <= endKey && guard < 400) {
    out.push(cur);
    cur = shiftDateKey(cur, 1);
    guard++;
  }
  return out;
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return bytes + ' B';
  const units = ['KB', 'MB', 'GB', 'TB'];
  let val = bytes / 1024;
  let u = 0;
  while (val >= 1024 && u < units.length - 1) {
    val /= 1024;
    u++;
  }
  return (val >= 100 ? val.toFixed(0) : val.toFixed(1)) + ' ' + units[u];
}

/* ---------------- 存储结构初始化与原子读写 ---------------- */
function createEmptyStore() {
  const nowIso = new Date().toISOString();
  return {
    version: 1,
    salt: crypto.randomBytes(32).toString('hex'),
    createdAt: nowIso,
    updatedAt: nowIso,
    settings: {
      excludeAdmin: false
    },
    importedCaddyHashes: [],
    firstSeenVisitors: {},
    fileToGame: {},
    daily: {},
    hourly: {},
    recent: []
  };
}

function createEmptyDay() {
  return {
    pv: 0,
    uvList: [],
    newUvCount: 0,
    sessions: 0,
    bounces: 0,
    dwellSumMs: 0,
    dwellCount: 0,
    webplays: 0,
    webplaysByGame: {},
    webplayUvByGame: {},
    webplayDeviceByGame: {},
    webplaysByDevice: { desktop: 0, mobile: 0 },
    downloads: 0,
    downloadsByFile: {},
    downloadUvByFile: {},
    pages: {},
    pageUv: {},
    pageDwell: {},
    referrers: {},
    devices: {},
    os: {},
    browsers: {},
    bots: {},
    botTotal: 0
  };
}

function createEmptyHour() {
  return {
    pv: 0,
    uvList: [],
    webplays: 0,
    downloads: 0
  };
}

let store = null;
let flushTimer = null;
let dirty = false;

// 纯内存实时会话与在线状态（不需要落盘）
const activeSessions = new Map();  // visitorId -> { lastSeenMs, pageCount, sessionDateKey, lastPath }
const onlineVisitors = new Map();  // visitorId -> { lastSeenMs, path, device }
const dayUvSets = new Map();       // dateKey -> Set(visitorId)
const hourUvSets = new Map();      // hourKey -> Set(visitorId)
const pageUvSets = new Map();      // `${dateKey}|${pageKey}` -> Set(visitorId)
const webplayUvSets = new Map();   // `${dateKey}|${gameId}` -> Set(visitorId)
const downloadUvSets = new Map();  // `${dateKey}|${fileKey}` -> Set(visitorId)
const caddyImportSet = new Set();

function ensureAnalyticsDir() {
  fs.mkdirSync(ANALYTICS_DIR, { recursive: true });
}

function rebuildRuntimeSets() {
  dayUvSets.clear();
  hourUvSets.clear();
  pageUvSets.clear();
  webplayUvSets.clear();
  downloadUvSets.clear();
  caddyImportSet.clear();

  if (store && store.daily) {
    for (const [dk, day] of Object.entries(store.daily)) {
      if (day && Array.isArray(day.uvList)) {
        dayUvSets.set(dk, new Set(day.uvList));
      }
      if (day && day.pageUv && typeof day.pageUv === 'object') {
        for (const [pk, arr] of Object.entries(day.pageUv)) {
          if (Array.isArray(arr)) pageUvSets.set(`${dk}|${pk}`, new Set(arr));
        }
      }
      if (day && day.webplayUvByGame && typeof day.webplayUvByGame === 'object') {
        for (const [gid, arr] of Object.entries(day.webplayUvByGame)) {
          if (Array.isArray(arr)) webplayUvSets.set(`${dk}|${gid}`, new Set(arr));
        }
      }
      if (day && day.downloadUvByFile && typeof day.downloadUvByFile === 'object') {
        for (const [fk, arr] of Object.entries(day.downloadUvByFile)) {
          if (Array.isArray(arr)) downloadUvSets.set(`${dk}|${fk}`, new Set(arr));
        }
      }
    }
  }
  if (store && store.hourly) {
    for (const [hk, hr] of Object.entries(store.hourly)) {
      if (hr && Array.isArray(hr.uvList)) {
        hourUvSets.set(hk, new Set(hr.uvList));
      }
    }
  }
  if (store && Array.isArray(store.importedCaddyHashes)) {
    for (const h of store.importedCaddyHashes) caddyImportSet.add(h);
  }
}

function loadStore() {
  if (store) return store;
  ensureAnalyticsDir();
  if (fs.existsSync(STORE_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        const base = createEmptyStore();
        store = Object.assign(base, parsed);
        store.settings = Object.assign({ excludeAdmin: false }, parsed.settings || {});
        if (!store.salt || typeof store.salt !== 'string') store.salt = base.salt;
        if (!store.daily || typeof store.daily !== 'object') store.daily = {};
        if (!store.hourly || typeof store.hourly !== 'object') store.hourly = {};
        if (!store.firstSeenVisitors || typeof store.firstSeenVisitors !== 'object') store.firstSeenVisitors = {};
        if (!store.fileToGame || typeof store.fileToGame !== 'object') store.fileToGame = {};
        if (!Array.isArray(store.recent)) store.recent = [];
        if (!Array.isArray(store.importedCaddyHashes)) store.importedCaddyHashes = [];
        rebuildRuntimeSets();
        return store;
      }
    } catch (err) {
      console.error('[PlayTAFA Analytics] 读取统计文件失败，将重建空白状态:', err.message);
    }
  }
  store = createEmptyStore();
  rebuildRuntimeSets();
  flushSync();
  return store;
}

function pruneStore() {
  if (!store) return;
  const nowParts = toLocalParts(Date.now());
  const minDateKey = shiftDateKey(nowParts.dateKey, -MAX_DAYS_RETAINED);
  for (const dk of Object.keys(store.daily)) {
    if (dk < minDateKey) {
      delete store.daily[dk];
      dayUvSets.delete(dk);
      const prefix = dk + '|';
      for (const k of pageUvSets.keys()) { if (k.startsWith(prefix)) pageUvSets.delete(k); }
      for (const k of webplayUvSets.keys()) { if (k.startsWith(prefix)) webplayUvSets.delete(k); }
      for (const k of downloadUvSets.keys()) { if (k.startsWith(prefix)) downloadUvSets.delete(k); }
    }
  }
  const hourKeys = Object.keys(store.hourly).sort();
  if (hourKeys.length > MAX_HOURS_RETAINED) {
    const removeCount = hourKeys.length - MAX_HOURS_RETAINED;
    for (let i = 0; i < removeCount; i++) {
      const hk = hourKeys[i];
      delete store.hourly[hk];
      hourUvSets.delete(hk);
    }
  }
  if (store.recent.length > MAX_RECENT_EVENTS) {
    store.recent.length = MAX_RECENT_EVENTS;
  }
  const firstSeenKeys = Object.keys(store.firstSeenVisitors);
  if (firstSeenKeys.length > MAX_FIRST_SEEN) {
    firstSeenKeys.sort((a, b) => (store.firstSeenVisitors[a] > store.firstSeenVisitors[b] ? 1 : -1));
    const toDrop = firstSeenKeys.length - MAX_FIRST_SEEN;
    for (let i = 0; i < toDrop; i++) {
      delete store.firstSeenVisitors[firstSeenKeys[i]];
    }
  }
  if (store.importedCaddyHashes.length > MAX_CADDY_IMPORT_HASHES) {
    store.importedCaddyHashes = store.importedCaddyHashes.slice(-MAX_CADDY_IMPORT_HASHES);
    caddyImportSet.clear();
    for (const h of store.importedCaddyHashes) caddyImportSet.add(h);
  }
}

function flushSync() {
  if (!store) return;
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  try {
    ensureAnalyticsDir();
    pruneStore();
    store.updatedAt = new Date().toISOString();
    const tmp = STORE_FILE + '.' + process.pid + '.' + Date.now() + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(store), 'utf8');
    fs.renameSync(tmp, STORE_FILE);
    dirty = false;
  } catch (err) {
    console.error('[PlayTAFA Analytics] 写入统计文件失败:', err.message);
  }
}

function scheduleFlush() {
  dirty = true;
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    if (dirty) flushSync();
  }, FLUSH_DELAY_MS);
  if (typeof flushTimer.unref === 'function') {
    flushTimer.unref();
  }
}

// 进程退出前确保刷新最后几秒内存数据
process.on('beforeExit', () => { if (dirty) flushSync(); });
process.on('SIGINT', () => { if (dirty) flushSync(); process.exit(0); });
process.on('SIGTERM', () => { if (dirty) flushSync(); process.exit(0); });

/* ---------------- 请求解析与分类 ---------------- */
function extractClientIp(req, rawIpOverride) {
  let ip = rawIpOverride || '';
  if (!ip && req && req.headers) {
    const xff = req.headers['x-forwarded-for'];
    if (xff) {
      ip = String(xff).split(',')[0].trim();
    } else if (req.headers['cf-connecting-ip']) {
      ip = String(req.headers['cf-connecting-ip']).trim();
    } else if (req.headers['x-real-ip']) {
      ip = String(req.headers['x-real-ip']).trim();
    }
  }
  if (!ip && req && req.socket) {
    ip = String(req.socket.remoteAddress || '');
  }
  ip = ip.trim();
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  return ip || 'unknown';
}

function maskIp(ip) {
  if (!ip || ip === 'unknown') return '未知';
  if (ip === '127.0.0.1' || ip === '::1' || ip === 'localhost') return '本机 (127.0.*.*)';
  if (ip.includes('.')) {
    const parts = ip.split('.');
    if (parts.length === 4) return `${parts[0]}.${parts[1]}.*.*`;
  }
  if (ip.includes(':')) {
    const parts = ip.split(':').filter(Boolean);
    return `${parts.slice(0, 2).join(':') || '::'}:*:*`;
  }
  return '匿名';
}

function detectBot(ua) {
  const s = String(ua || '').trim();
  if (!s) return '空 UA / 探测请求';
  for (const rule of BOT_RULES) {
    if (rule.re.test(s)) return rule.name;
  }
  return null;
}

function parseUserAgent(ua) {
  const s = String(ua || '');
  const isDesktopWechat = /WindowsWechat|MacWechat/i.test(s);
  const isHarmony = /OpenHarmony|ArkWeb|HarmonyOS/i.test(s);
  const isIOS = /iPhone|iPad|iPod/i.test(s);
  const isAndroid = !(/OpenHarmony|ArkWeb/i.test(s) && !/Android/i.test(s)) && /Android/i.test(s);

  let device = 'desktop';
  if (/iPad|Tablet|PlayBook|Silk/i.test(s) || (isAndroid && !/Mobile/i.test(s))) {
    device = 'tablet';
  } else if (!isDesktopWechat && (isIOS || isAndroid || isHarmony || /Mobile|Windows Phone|MicroMessenger/i.test(s))) {
    device = 'mobile';
  }

  let os = '其他系统';
  if (isHarmony) os = 'HarmonyOS';
  else if (isIOS) os = 'iOS';
  else if (isAndroid) os = 'Android';
  else if (/Windows/i.test(s)) os = 'Windows';
  else if (/Macintosh|Mac OS X/i.test(s)) os = 'macOS';
  else if (/Linux|CrOS/i.test(s)) os = 'Linux';

  let browser = '其他浏览器';
  if (/MicroMessenger/i.test(s)) browser = '微信内置';
  else if (/discover\/|xhs/i.test(s)) browser = '小红书内嵌';
  else if (/aweme|BytedanceWebview/i.test(s)) browser = '抖音内嵌';
  else if (/Quark/i.test(s)) browser = '夸克浏览器';
  else if (/MQQBrowser|QQ\//i.test(s)) browser = 'QQ 浏览器';
  else if (/UCBrowser/i.test(s)) browser = 'UC 浏览器';
  else if (/Edg\/|EdgA|EdgiOS/i.test(s)) browser = 'Edge';
  else if (/Firefox|FxiOS/i.test(s)) browser = 'Firefox';
  else if (/OPR\/|Opera/i.test(s)) browser = 'Opera';
  else if (/Chrome\/|CriOS/i.test(s)) browser = 'Chrome';
  else if (/Safari\//i.test(s)) browser = 'Safari';

  return { device, os, browser };
}

function classifyReferrer(refererRaw, hostRaw, ua, utmSource) {
  const ref = String(refererRaw || '').trim();
  const curHost = String(hostRaw || '').split(':')[0].toLowerCase().replace(/^www\./, '');
  let isSelfRef = false;

  if (ref) {
    try {
      const u = new URL(ref);
      const refHost = u.hostname.toLowerCase();
      const refClean = refHost.replace(/^www\./, '');
      const isSelf =
        refClean === curHost ||
        refClean === 'playtafa.com' ||
        refHost === 'localhost' ||
        refHost === '127.0.0.1';
      if (!isSelf) {
        for (const rule of REFERRER_RULES) {
          if (rule.re.test(refHost)) return { label: rule.label, isInternal: false };
        }
        return { label: refClean || '外部链接', isInternal: false };
      }
      isSelfRef = true;
    } catch (_) {}
  }

  if (utmSource) {
    const cleanUtm = String(utmSource).trim().slice(0, 32);
    if (cleanUtm) return { label: `推广 · ${cleanUtm}`, isInternal: false };
  }

  if (isSelfRef) {
    return { label: '站内跳转', isInternal: true };
  }

  const uaStr = String(ua || '');
  if (!ref) {
    if (/MicroMessenger/i.test(uaStr)) return { label: '微信内访问', isInternal: false };
    if (/discover\/|xhs/i.test(uaStr)) return { label: '小红书内嵌', isInternal: false };
    if (/aweme|BytedanceWebview/i.test(uaStr)) return { label: '抖音内嵌', isInternal: false };
  }
  return { label: '直接访问', isInternal: false };
}

function normalizePageKey(relLower, searchParams) {
  if (!TRACKED_HTML_PAGES.has(relLower)) return null;
  if (DETAIL_ID_PAGES.has(relLower)) {
    const id = searchParams ? String(searchParams.get('id') || '').trim().slice(0, 80) : '';
    if (id) return `/${relLower}?id=${encodeURIComponent(id)}`;
  }
  return `/${relLower}`;
}

function hashVisitor(ip, uaParsed) {
  const s = loadStore();
  const sig = `${ip}|${uaParsed.device}|${uaParsed.os}|${uaParsed.browser}`;
  return crypto.createHmac('sha256', s.salt).update(sig).digest('hex').slice(0, 16);
}

function getOrCreateDay(dateKey) {
  const s = loadStore();
  if (!s.daily[dateKey]) {
    s.daily[dateKey] = createEmptyDay();
    dayUvSets.set(dateKey, new Set());
  }
  if (!dayUvSets.has(dateKey)) {
    dayUvSets.set(dateKey, new Set(s.daily[dateKey].uvList || []));
  }
  return s.daily[dateKey];
}

function getOrCreateHour(hourKey) {
  const s = loadStore();
  if (!s.hourly[hourKey]) {
    s.hourly[hourKey] = createEmptyHour();
    hourUvSets.set(hourKey, new Set());
  }
  if (!hourUvSets.has(hourKey)) {
    hourUvSets.set(hourKey, new Set(s.hourly[hourKey].uvList || []));
  }
  return s.hourly[hourKey];
}

function incMap(obj, key, delta) {
  const k = String(key || '').trim();
  if (!k) return;
  obj[k] = (obj[k] || 0) + (delta || 1);
}

function addDayUv(dateKey, day, vid) {
  const set = dayUvSets.get(dateKey);
  if (!set || set.has(vid)) return false;
  if (set.size >= MAX_UV_PER_DAY) return false;
  set.add(vid);
  day.uvList.push(vid);
  return true;
}

function addHourUv(hourKey, hr, vid) {
  const set = hourUvSets.get(hourKey);
  if (!set || set.has(vid)) return;
  if (set.size >= MAX_UV_PER_DAY) return;
  set.add(vid);
  hr.uvList.push(vid);
}

function addPageUv(dateKey, day, pageKey, vid) {
  const key = `${dateKey}|${pageKey}`;
  let set = pageUvSets.get(key);
  if (!set) {
    if (!day.pageUv[pageKey]) day.pageUv[pageKey] = [];
    set = new Set(day.pageUv[pageKey]);
    pageUvSets.set(key, set);
  }
  if (set.has(vid) || set.size >= MAX_PAGE_UV_PER_DAY) return;
  set.add(vid);
  if (!Array.isArray(day.pageUv[pageKey])) day.pageUv[pageKey] = [];
  day.pageUv[pageKey].push(vid);
}

function addScopedUv(cacheMap, containerObj, dateKey, scopeKey, vid) {
  if (!scopeKey) return;
  const k = `${dateKey}|${scopeKey}`;
  let set = cacheMap.get(k);
  if (!set) {
    if (!Array.isArray(containerObj[scopeKey])) containerObj[scopeKey] = [];
    set = new Set(containerObj[scopeKey]);
    cacheMap.set(k, set);
  }
  if (set.has(vid) || set.size >= MAX_PAGE_UV_PER_DAY) return;
  set.add(vid);
  if (!Array.isArray(containerObj[scopeKey])) containerObj[scopeKey] = [];
  containerObj[scopeKey].push(vid);
}

function inferDownloadPlatform(text) {
  const lower = String(text || '').toLowerCase();
  if (/\.exe\b|\.msi\b|windows|win64|win32|\bwin\b/.test(lower)) return 'windows';
  if (/\.apk\b|android|安卓/.test(lower)) return 'android';
  if (/\.dmg\b|\.pkg\b|macos|mac\b|osx/.test(lower)) return 'mac';
  return 'other';
}

function isPrefetchRequest(req) {
  if (!req || !req.headers) return false;
  const purpose = String(req.headers['purpose'] || req.headers['sec-purpose'] || req.headers['x-purpose'] || '').toLowerCase();
  return purpose.includes('prefetch') || purpose.includes('prerender');
}

/* ---------------- 核心记录方法（供 server.js 调用） ---------------- */

/**
 * 记录公开页面访问或网页即玩启动
 */
function recordPageVisit(req, parsedUrl, relLower, opts) {
  const options = opts || {};
  const s = loadStore();
  if (req && req.method && req.method.toUpperCase() !== 'GET') return;
  if (req && isPrefetchRequest(req)) return;
  if (options.isAdmin && s.settings && s.settings.excludeAdmin) return;

  const pageKey = normalizePageKey(relLower, parsedUrl ? parsedUrl.searchParams : null);
  if (!pageKey) return;

  const tsMs = options.tsMs || Date.now();
  const parts = toLocalParts(tsMs);
  const ua = options.ua != null ? options.ua : (req && req.headers ? req.headers['user-agent'] : '');
  const botName = detectBot(ua);
  const day = getOrCreateDay(parts.dateKey);

  if (botName) {
    day.botTotal = (day.botTotal || 0) + 1;
    incMap(day.bots, botName, 1);
    scheduleFlush();
    return;
  }

  const ip = extractClientIp(req, options.ip);
  const uaParsed = parseUserAgent(ua);
  const vid = hashVisitor(ip, uaParsed);
  const utmSource = parsedUrl && parsedUrl.searchParams ? parsedUrl.searchParams.get('utm_source') : '';
  const refererRaw = options.referer != null ? options.referer : (req && req.headers ? (req.headers.referer || req.headers.referrer) : '');
  const hostRaw = options.host != null ? options.host : (req && req.headers ? (req.headers['x-forwarded-host'] || req.headers.host) : '');
  const refInfo = classifyReferrer(refererRaw, hostRaw, ua, utmSource);
  const referrer = refInfo.label;

  const hr = getOrCreateHour(parts.hourKey);
  const isWebPlay = relLower === 'play.html';
  const playGameId = isWebPlay && parsedUrl && parsedUrl.searchParams
    ? String(parsedUrl.searchParams.get('id') || '').trim().slice(0, 80)
    : '';

  // PV / UV
  day.pv += 1;
  hr.pv += 1;
  addDayUv(parts.dateKey, day, vid);
  addHourUv(parts.hourKey, hr, vid);
  incMap(day.pages, pageKey, 1);
  addPageUv(parts.dateKey, day, pageKey, vid);

  // 新访客判定
  let isNew = false;
  if (!s.firstSeenVisitors[vid]) {
    s.firstSeenVisitors[vid] = parts.dateKey;
    day.newUvCount = (day.newUvCount || 0) + 1;
    isNew = true;
  }

  // 会话与跳出率（仅对实时或按时间顺序流入的访问计算）
  if (!options.skipRealtime) {
    const prevSess = activeSessions.get(vid);
    if (!prevSess || (tsMs - prevSess.lastSeenMs) > SESSION_WINDOW_MS) {
      day.sessions = (day.sessions || 0) + 1;
      day.bounces = (day.bounces || 0) + 1;
      activeSessions.set(vid, {
        lastSeenMs: tsMs,
        pageCount: 1,
        sessionDateKey: parts.dateKey,
        lastPath: pageKey
      });
    } else {
      if (prevSess.pageCount === 1) {
        const startDay = s.daily[prevSess.sessionDateKey];
        if (startDay && startDay.bounces > 0) startDay.bounces -= 1;
      }
      prevSess.pageCount += 1;
      prevSess.lastSeenMs = tsMs;
      prevSess.lastPath = pageKey;
    }

    // 实时在线刷新
    onlineVisitors.set(vid, {
      lastSeenMs: tsMs,
      path: pageKey,
      device: uaParsed.device
    });
  } else {
    // 历史日志导入简单估算会话
    day.sessions = (day.sessions || 0) + 1;
  }

  // 来源（站内页面间跳转不计入外部/直接来源排行，避免稀释真实引流渠道）/ 设备 / 系统 / 浏览器
  if (!refInfo.isInternal) {
    incMap(day.referrers, referrer, 1);
  }
  incMap(day.devices, uaParsed.device, 1);
  incMap(day.os, uaParsed.os, 1);
  incMap(day.browsers, uaParsed.browser, 1);

  // 网页即玩专项统计
  if (isWebPlay) {
    day.webplays = (day.webplays || 0) + 1;
    hr.webplays = (hr.webplays || 0) + 1;
    const devBucket = uaParsed.device === 'desktop' ? 'desktop' : 'mobile';
    if (!day.webplaysByDevice) day.webplaysByDevice = { desktop: 0, mobile: 0 };
    day.webplaysByDevice[devBucket] = (day.webplaysByDevice[devBucket] || 0) + 1;
    if (playGameId) {
      incMap(day.webplaysByGame, playGameId, 1);
      if (!day.webplayUvByGame) day.webplayUvByGame = {};
      addScopedUv(webplayUvSets, day.webplayUvByGame, parts.dateKey, playGameId, vid);
      if (!day.webplayDeviceByGame) day.webplayDeviceByGame = {};
      if (!day.webplayDeviceByGame[playGameId]) {
        day.webplayDeviceByGame[playGameId] = { desktop: 0, mobile: 0 };
      }
      day.webplayDeviceByGame[playGameId][devBucket] = (day.webplayDeviceByGame[playGameId][devBucket] || 0) + 1;
    }
  }

  // 实时日志（历史导入时避免打乱顶部实时顺序，统一按 ts 倒序插入）
  if (!options.skipRecent) {
    s.recent.unshift({
      ts: tsMs,
      type: isWebPlay ? 'webplay' : 'pageview',
      path: pageKey,
      resource: playGameId || '',
      referrer,
      device: uaParsed.device,
      os: uaParsed.os,
      browser: uaParsed.browser,
      visitorShort: vid.slice(0, 6),
      ipMask: maskIp(ip),
      isNew,
      dwellMs: 0
    });
    if (s.recent.length > MAX_RECENT_EVENTS) {
      s.recent.length = MAX_RECENT_EVENTS;
    }
  }

  scheduleFlush();
}

/**
 * 记录客户端安装包或附件下载（仅统计完整下载或 Range start===0，避免多线程分片重复计数）
 */
function recordDownload(req, parsedUrl, relPath, opts) {
  const options = opts || {};
  const s = loadStore();
  // 本地直链下载仅统计 GET（排除 HEAD 等探活）；外链下载通过 POST /api/analytics/beacon 上报，由 options.fromBeacon 显式放行
  if (!options.fromBeacon && req && req.method && req.method.toUpperCase() !== 'GET') return;
  if (options.isAdmin && s.settings && s.settings.excludeAdmin) return;

  const ua = options.ua != null ? options.ua : (req && req.headers ? req.headers['user-agent'] : '');
  const botName = detectBot(ua);
  const tsMs = options.tsMs || Date.now();
  const parts = toLocalParts(tsMs);
  const day = getOrCreateDay(parts.dateKey);

  if (botName) {
    day.botTotal = (day.botTotal || 0) + 1;
    incMap(day.bots, botName, 1);
    scheduleFlush();
    return;
  }

  const ip = extractClientIp(req, options.ip);
  const uaParsed = parseUserAgent(ua);
  const vid = hashVisitor(ip, uaParsed);
  const hr = getOrCreateHour(parts.hourKey);

  const cleanRel = String(relPath || '').replace(/^\/+/, '');
  const displayFile = (parsedUrl && parsedUrl.searchParams && parsedUrl.searchParams.get('name'))
    ? String(parsedUrl.searchParams.get('name')).trim()
    : path.basename(cleanRel);
  const explicitGameId = (parsedUrl && parsedUrl.searchParams && parsedUrl.searchParams.get('game'))
    ? String(parsedUrl.searchParams.get('game')).trim().slice(0, 80)
    : String(options.gameId || '').trim().slice(0, 80);
  const fileKey = cleanRel || displayFile || 'unknown-package';

  if (explicitGameId) {
    if (!s.fileToGame) s.fileToGame = {};
    s.fileToGame[fileKey] = explicitGameId;
  }

  day.downloads = (day.downloads || 0) + 1;
  hr.downloads = (hr.downloads || 0) + 1;
  incMap(day.downloadsByFile, fileKey, 1);
  if (!day.downloadUvByFile) day.downloadUvByFile = {};
  addScopedUv(downloadUvSets, day.downloadUvByFile, parts.dateKey, fileKey, vid);
  addDayUv(parts.dateKey, day, vid);
  addHourUv(parts.hourKey, hr, vid);

  if (!options.skipRealtime) {
    onlineVisitors.set(vid, {
      lastSeenMs: tsMs,
      path: '/' + cleanRel,
      device: uaParsed.device
    });
  }

  if (!options.skipRecent) {
    const refererRaw = options.referer != null ? options.referer : (req && req.headers ? (req.headers.referer || req.headers.referrer) : '');
    const hostRaw = options.host != null ? options.host : (req && req.headers ? (req.headers['x-forwarded-host'] || req.headers.host) : '');
    s.recent.unshift({
      ts: tsMs,
      type: 'download',
      path: '/' + cleanRel,
      resource: displayFile,
      referrer: classifyReferrer(refererRaw, hostRaw, ua, '').label,
      device: uaParsed.device,
      os: uaParsed.os,
      browser: uaParsed.browser,
      visitorShort: vid.slice(0, 6),
      ipMask: maskIp(ip),
      isNew: false,
      dwellMs: 0
    });
    if (s.recent.length > MAX_RECENT_EVENTS) {
      s.recent.length = MAX_RECENT_EVENTS;
    }
  }

  scheduleFlush();
}

/**
 * 接收轻量级前端信标：补充页面停留时长与在线心跳（不重复增加 PV）
 */
function recordBeacon(req, body, opts) {
  const options = opts || {};
  const s = loadStore();
  if (options.isAdmin && s.settings && s.settings.excludeAdmin) return;
  if (!body || typeof body !== 'object') return;

  const ua = (req && req.headers && req.headers['user-agent']) || '';
  if (detectBot(ua)) return;

  // 支持记录外链安装包下载点击（本地 uploads/ 链接已由服务端直采，前端不会重复上报）
  if (body.event === 'external_download') {
    const gid = String(body.gameId || '').trim().slice(0, 80);
    const label = String(body.label || body.file || '外链安装包').trim().slice(0, 120);
    const fileHint = String(body.file || '').trim().slice(0, 120);
    const platform = inferDownloadPlatform(`${label} ${fileHint} ${body.href || ''}`);
    const safeName = (fileHint || label).replace(/[\\/]+/g, '-').slice(0, 120) || '外链安装包';
    const pseudoRel = `external/${gid || 'site'}/${platform}/${safeName}`;
    recordDownload(req, null, pseudoRel, {
      isAdmin: options.isAdmin,
      gameId: gid,
      fromBeacon: true
    });
    return;
  }

  const rawPath = String(body.path || '/index.html').trim();
  let pageKey = null;
  try {
    const fakeUrl = new URL(rawPath, 'http://local.playtafa');
    let rel = decodeURIComponent(fakeUrl.pathname).replace(/^\/+/, '').toLowerCase();
    if (!rel) rel = 'index.html';
    pageKey = normalizePageKey(rel, fakeUrl.searchParams);
  } catch (_) {
    pageKey = null;
  }
  if (!pageKey) return;

  const nowMs = Date.now();
  const ip = extractClientIp(req);
  const uaParsed = parseUserAgent(ua);
  const vid = hashVisitor(ip, uaParsed);

  onlineVisitors.set(vid, {
    lastSeenMs: nowMs,
    path: pageKey,
    device: uaParsed.device
  });
  const sess = activeSessions.get(vid);
  if (sess) sess.lastSeenMs = nowMs;

  const durationMs = Math.round(Number(body.durationMs || 0));
  if (durationMs >= 1000 && durationMs <= 3600 * 1000) {
    const parts = toLocalParts(nowMs);
    const day = getOrCreateDay(parts.dateKey);
    day.dwellSumMs = (day.dwellSumMs || 0) + durationMs;
    day.dwellCount = (day.dwellCount || 0) + 1;
    if (!day.pageDwell) day.pageDwell = {};
    if (!day.pageDwell[pageKey]) day.pageDwell[pageKey] = { sum: 0, count: 0 };
    day.pageDwell[pageKey].sum += durationMs;
    day.pageDwell[pageKey].count += 1;

    // 同步回填到最近一条对应访客日志上，便于在实时流里直观看到停留时间
    const shortVid = vid.slice(0, 6);
    for (let i = 0; i < Math.min(s.recent.length, 40); i++) {
      const ev = s.recent[i];
      if (ev && ev.visitorShort === shortVid && ev.path === pageKey && ev.type !== 'download') {
        ev.dwellMs = Math.min(3600000, (ev.dwellMs || 0) + durationMs);
        break;
      }
    }
    scheduleFlush();
  }
}

/* ---------------- 页面标题动态解析（结合 studio.json） ---------------- */
function buildStudioLookups(studioData) {
  const gamesMap = new Map();
  const newsMap = new Map();
  const peopleMap = new Map();
  const packageToGame = new Map();

  if (studioData && Array.isArray(studioData.games)) {
    for (const g of studioData.games) {
      if (!g || !g.id) continue;
      gamesMap.set(g.id, g);
      const dls = Array.isArray(g.downloads) && g.downloads.length
        ? g.downloads
        : (g.download ? [g.download] : []);
      for (const d of dls) {
        if (d && d.href) {
          const clean = String(d.href).replace(/^\/+/, '').split('?')[0];
          packageToGame.set(clean, { gameId: g.id, gameTitle: g.title || g.id, label: d.label || d.file || path.basename(clean) });
        }
      }
    }
  }
  if (studioData && Array.isArray(studioData.news)) {
    for (const n of studioData.news) {
      if (n && n.id) newsMap.set(n.id, n);
    }
  }
  if (studioData && Array.isArray(studioData.people)) {
    for (const p of studioData.people) {
      if (p && p.id) peopleMap.set(p.id, p);
    }
  }
  return { gamesMap, newsMap, peopleMap, packageToGame };
}

function resolvePageTitle(pageKey, lookups) {
  if (!pageKey) return '未知页面';
  if (STATIC_PAGE_LABELS[pageKey]) return STATIC_PAGE_LABELS[pageKey];
  const qIdx = pageKey.indexOf('?');
  const base = qIdx === -1 ? pageKey : pageKey.slice(0, qIdx);
  const query = qIdx === -1 ? '' : pageKey.slice(qIdx + 1);
  const params = new URLSearchParams(query);
  const id = params.get('id') || '';

  if (base === '/game.html' && id) {
    const g = lookups.gamesMap.get(id);
    return g ? `游戏 · ${g.title}` : `游戏 · ${id}`;
  }
  if (base === '/play.html' && id) {
    const g = lookups.gamesMap.get(id);
    return g ? `网页即玩 · ${g.title}` : `网页即玩 · ${id}`;
  }
  if (base === '/article.html' && id) {
    const n = lookups.newsMap.get(id);
    return n ? `动态 · ${n.title}` : `动态 · ${id}`;
  }
  if (base === '/person.html' && id) {
    const p = lookups.peopleMap.get(id);
    return p ? `成员 · ${p.name}` : `成员 · ${id}`;
  }
  if (pageKey.startsWith('/uploads/')) {
    const clean = pageKey.slice(1);
    const info = lookups.packageToGame.get(clean);
    return info ? `下载 · ${info.gameTitle}（${info.label}）` : `下载 · ${path.basename(clean)}`;
  }
  if (pageKey.startsWith('/external/')) {
    const parts = pageKey.slice(1).split('/');
    const gid = parts[1] && parts[1] !== 'site' ? parts[1] : '';
    const g = gid ? lookups.gamesMap.get(gid) : null;
    const fname = parts.slice(3).join('/') || path.basename(pageKey);
    return g ? `外链下载 · ${g.title}（${fname}）` : `外链下载 · ${fname}`;
  }
  return STATIC_PAGE_LABELS[base] || pageKey;
}

/* ---------------- 区间聚合与看板查询 ---------------- */
function aggregateDateRange(dateKeys) {
  const s = loadStore();
  const uvUnion = new Set();
  const pageMap = new Map();
  const refMap = new Map();
  const devMap = new Map();
  const osMap = new Map();
  const browserMap = new Map();
  const botMap = new Map();
  const webplayByGame = new Map();
  const webplayUvByGame = new Map();       // gameId -> Set(vid)
  const webplayDeviceByGame = new Map();   // gameId -> { desktop, mobile }
  const webplayByDevice = { desktop: 0, mobile: 0 };
  const downloadByFile = new Map();
  const downloadUvByFile = new Map();      // fileKey -> Set(vid)

  let pv = 0;
  let newUv = 0;
  let sessions = 0;
  let bounces = 0;
  let dwellSumMs = 0;
  let dwellCount = 0;
  let webplays = 0;
  let downloads = 0;
  let botTotal = 0;

  for (const dk of dateKeys) {
    const day = s.daily[dk];
    if (!day) continue;
    pv += day.pv || 0;
    newUv += day.newUvCount || 0;
    sessions += day.sessions || 0;
    bounces += day.bounces || 0;
    dwellSumMs += day.dwellSumMs || 0;
    dwellCount += day.dwellCount || 0;
    webplays += day.webplays || 0;
    downloads += day.downloads || 0;
    botTotal += day.botTotal || 0;

    if (Array.isArray(day.uvList)) {
      for (const v of day.uvList) uvUnion.add(v);
    }

    if (day.pages) {
      for (const [pk, cnt] of Object.entries(day.pages)) {
        let entry = pageMap.get(pk);
        if (!entry) {
          entry = { path: pk, pv: 0, uvSet: new Set(), dwellSumMs: 0, dwellCount: 0 };
          pageMap.set(pk, entry);
        }
        entry.pv += cnt;
      }
    }
    if (day.pageUv) {
      for (const [pk, arr] of Object.entries(day.pageUv)) {
        const entry = pageMap.get(pk);
        if (entry && Array.isArray(arr)) {
          for (const v of arr) entry.uvSet.add(v);
        }
      }
    }
    if (day.pageDwell) {
      for (const [pk, dw] of Object.entries(day.pageDwell)) {
        const entry = pageMap.get(pk);
        if (entry && dw) {
          entry.dwellSumMs += dw.sum || 0;
          entry.dwellCount += dw.count || 0;
        }
      }
    }

    const mergeObj = (src, target) => {
      if (!src) return;
      for (const [k, v] of Object.entries(src)) {
        target.set(k, (target.get(k) || 0) + v);
      }
    };
    mergeObj(day.referrers, refMap);
    mergeObj(day.devices, devMap);
    mergeObj(day.os, osMap);
    mergeObj(day.browsers, browserMap);
    mergeObj(day.bots, botMap);
    mergeObj(day.webplaysByGame, webplayByGame);
    mergeObj(day.downloadsByFile, downloadByFile);

    if (day.webplayUvByGame) {
      for (const [gid, arr] of Object.entries(day.webplayUvByGame)) {
        if (!Array.isArray(arr)) continue;
        let set = webplayUvByGame.get(gid);
        if (!set) { set = new Set(); webplayUvByGame.set(gid, set); }
        for (const v of arr) set.add(v);
      }
    }
    if (day.webplayDeviceByGame) {
      for (const [gid, dv] of Object.entries(day.webplayDeviceByGame)) {
        if (!dv) continue;
        let entry = webplayDeviceByGame.get(gid);
        if (!entry) { entry = { desktop: 0, mobile: 0 }; webplayDeviceByGame.set(gid, entry); }
        entry.desktop += dv.desktop || 0;
        entry.mobile += dv.mobile || 0;
      }
    }
    if (day.downloadUvByFile) {
      for (const [fk, arr] of Object.entries(day.downloadUvByFile)) {
        if (!Array.isArray(arr)) continue;
        let set = downloadUvByFile.get(fk);
        if (!set) { set = new Set(); downloadUvByFile.set(fk, set); }
        for (const v of arr) set.add(v);
      }
    }

    if (day.webplaysByDevice) {
      webplayByDevice.desktop += day.webplaysByDevice.desktop || 0;
      webplayByDevice.mobile += day.webplaysByDevice.mobile || 0;
    }
  }

  const uv = uvUnion.size;
  const clampedNewUv = Math.min(newUv, uv);
  const returningUv = Math.max(0, uv - clampedNewUv);
  const pvPerUv = uv > 0 ? Number((pv / uv).toFixed(2)) : 0;
  const bounceRate = sessions > 0 ? Number(((Math.min(bounces, sessions) / sessions) * 100).toFixed(1)) : 0;
  const avgDwellSec = dwellCount > 0 ? Math.round(dwellSumMs / dwellCount / 1000) : 0;

  return {
    pv,
    uv,
    newUv: clampedNewUv,
    returningUv,
    pvPerUv,
    sessions,
    bounceRate,
    avgDwellSec,
    webplays,
    webplayByDevice,
    downloads,
    botTotal,
    pageMap,
    refMap,
    devMap,
    osMap,
    browserMap,
    botMap,
    webplayByGame,
    webplayUvByGame,
    webplayDeviceByGame,
    downloadByFile,
    downloadUvByFile
  };
}

function calcDeltaPct(current, previous) {
  if (previous === null || previous === undefined) return null;
  if (previous === 0) return current > 0 ? 100 : 0;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

function mapToRankedList(map, limit) {
  const total = Array.from(map.values()).reduce((a, b) => a + b, 0);
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit || 12)
    .map(([name, count]) => ({
      name,
      count,
      pct: total > 0 ? Number(((count / total) * 100).toFixed(1)) : 0
    }));
}

function getOnlineSnapshot(lookups) {
  const now = Date.now();
  const pageCount = new Map();
  let desktop = 0;
  let mobile = 0;

  for (const [vid, info] of onlineVisitors.entries()) {
    if (!info || (now - info.lastSeenMs) > ONLINE_WINDOW_MS) {
      onlineVisitors.delete(vid);
      continue;
    }
    pageCount.set(info.path, (pageCount.get(info.path) || 0) + 1);
    if (info.device === 'desktop') desktop += 1;
    else mobile += 1;
  }

  // 同步清理过期会话
  for (const [vid, sess] of activeSessions.entries()) {
    if (!sess || (now - sess.lastSeenMs) > SESSION_WINDOW_MS) {
      activeSessions.delete(vid);
    }
  }

  const activePages = Array.from(pageCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([p, count]) => ({
      path: p,
      title: resolvePageTitle(p, lookups),
      count
    }));

  return {
    count: onlineVisitors.size,
    desktop,
    mobile,
    activePages
  };
}

function getCaddyLogStatus() {
  try {
    if (!fs.existsSync(LOGS_DIR)) return { available: false, files: 0, sizeBytes: 0, sizeFormatted: '0 B' };
    const entries = fs.readdirSync(LOGS_DIR, { withFileTypes: true });
    let files = 0;
    let sizeBytes = 0;
    for (const ent of entries) {
      if (ent.isFile() && /^caddy-access.*\.log$/i.test(ent.name)) {
        const st = fs.statSync(path.join(LOGS_DIR, ent.name));
        if (st.size > 0) {
          files += 1;
          sizeBytes += st.size;
        }
      }
    }
    return {
      available: files > 0 && sizeBytes > 0,
      files,
      sizeBytes,
      sizeFormatted: formatBytes(sizeBytes)
    };
  } catch (_) {
    return { available: false, files: 0, sizeBytes: 0, sizeFormatted: '0 B' };
  }
}

function getSummary(rangeRaw, studioData) {
  const s = loadStore();
  const range = ['today', 'yesterday', '7d', '30d', '90d', 'all'].includes(rangeRaw) ? rangeRaw : '7d';
  const nowParts = toLocalParts(Date.now());
  const todayKey = nowParts.dateKey;
  const yesterdayKey = shiftDateKey(todayKey, -1);
  const lookups = buildStudioLookups(studioData);

  let currentDates = [];
  let prevDates = null;
  let granularity = 'day';

  if (range === 'today') {
    currentDates = [todayKey];
    prevDates = [yesterdayKey];
    granularity = 'hour';
  } else if (range === 'yesterday') {
    currentDates = [yesterdayKey];
    prevDates = [shiftDateKey(yesterdayKey, -1)];
    granularity = 'hour';
  } else if (range === '7d') {
    currentDates = listDateKeysBetween(shiftDateKey(todayKey, -6), todayKey);
    prevDates = listDateKeysBetween(shiftDateKey(todayKey, -13), shiftDateKey(todayKey, -7));
  } else if (range === '30d') {
    currentDates = listDateKeysBetween(shiftDateKey(todayKey, -29), todayKey);
    prevDates = listDateKeysBetween(shiftDateKey(todayKey, -59), shiftDateKey(todayKey, -30));
  } else if (range === '90d') {
    currentDates = listDateKeysBetween(shiftDateKey(todayKey, -89), todayKey);
    prevDates = listDateKeysBetween(shiftDateKey(todayKey, -179), shiftDateKey(todayKey, -90));
  } else {
    const recorded = Object.keys(s.daily).sort();
    const earliest = recorded.length ? recorded[0] : shiftDateKey(todayKey, -6);
    const startKey = earliest < shiftDateKey(todayKey, -6) ? earliest : shiftDateKey(todayKey, -6);
    currentDates = listDateKeysBetween(startKey, todayKey);
    prevDates = null;
  }

  const cur = aggregateDateRange(currentDates);
  const prev = prevDates ? aggregateDateRange(prevDates) : null;

  // 构建图表时间序列
  const series = [];
  if (granularity === 'hour') {
    const targetDay = currentDates[0];
    const maxHour = targetDay === todayKey ? nowParts.hour : 23;
    for (let h = 0; h <= 23; h++) {
      const hh = String(h).padStart(2, '0');
      const hk = `${targetDay} ${hh}`;
      const bucket = s.hourly[hk];
      series.push({
        key: hk,
        label: `${hh}:00`,
        pv: bucket ? (bucket.pv || 0) : 0,
        uv: bucket && Array.isArray(bucket.uvList) ? bucket.uvList.length : 0,
        webplays: bucket ? (bucket.webplays || 0) : 0,
        downloads: bucket ? (bucket.downloads || 0) : 0,
        isFuture: targetDay === todayKey && h > maxHour
      });
    }
  } else {
    for (const dk of currentDates) {
      const bucket = s.daily[dk];
      series.push({
        key: dk,
        label: dk.slice(5), // MM-DD
        pv: bucket ? (bucket.pv || 0) : 0,
        uv: bucket && Array.isArray(bucket.uvList) ? bucket.uvList.length : 0,
        webplays: bucket ? (bucket.webplays || 0) : 0,
        downloads: bucket ? (bucket.downloads || 0) : 0,
        isFuture: false
      });
    }
  }

  // 热门页面排行
  const totalPagePv = cur.pv || 0;
  const topPages = Array.from(cur.pageMap.values())
    .sort((a, b) => b.pv - a.pv)
    .slice(0, 20)
    .map((p) => ({
      path: p.path,
      title: resolvePageTitle(p.path, lookups),
      pv: p.pv,
      uv: p.uvSet.size,
      pct: totalPagePv > 0 ? Number(((p.pv / totalPagePv) * 100).toFixed(1)) : 0,
      avgDwellSec: p.dwellCount > 0 ? Math.round(p.dwellSumMs / p.dwellCount / 1000) : 0
    }));

  // 匹配下载文件归属的游戏（优先级：studio.json 精确匹配 -> fileToGame 历史映射 -> 文件名模糊归属）
  function resolveFileGameMatch(fileKey) {
    const exact = lookups.packageToGame.get(fileKey);
    if (exact) return exact;
    const mappedId = s.fileToGame && s.fileToGame[fileKey];
    if (mappedId) {
      const g = lookups.gamesMap.get(mappedId);
      return {
        gameId: mappedId,
        gameTitle: g ? (g.title || mappedId) : mappedId,
        label: path.basename(fileKey)
      };
    }
    if (String(fileKey || '').startsWith('external/')) {
      const segs = String(fileKey).split('/');
      const extGid = segs[1] && segs[1] !== 'site' ? segs[1] : '';
      if (extGid) {
        const g = lookups.gamesMap.get(extGid);
        return {
          gameId: extGid,
          gameTitle: g ? (g.title || extGid) : extGid,
          label: segs.slice(3).join('/') || path.basename(fileKey)
        };
      }
    }
    const lowerKey = String(fileKey || '').toLowerCase();
    for (const [gid, g] of lookups.gamesMap.entries()) {
      const slugNorm = gid.toLowerCase().replace(/[^a-z0-9]/g, '');
      const fileNorm = lowerKey.replace(/[^a-z0-9\u4e00-\u9fa5]/g, '');
      if ((slugNorm.length >= 4 && fileNorm.includes(slugNorm)) || (g.title && lowerKey.includes(g.title.toLowerCase()))) {
        return {
          gameId: gid,
          gameTitle: g.title || gid,
          label: path.basename(fileKey)
        };
      }
    }
    return null;
  }

  // 全周期历史累计数据（确保无论顶部筛选「今日」还是「近 7 天」，都能一眼对比每款游戏累计试玩量与下载量）
  const allTimePerGame = new Map();
  let allTimePv = 0;
  let allTimeWebplays = 0;
  let allTimeDownloads = 0;
  const ensureAllTimeGame = (gid) => {
    let it = allTimePerGame.get(gid);
    if (!it) {
      it = { detailViews: 0, webplays: 0, downloads: 0 };
      allTimePerGame.set(gid, it);
    }
    return it;
  };
  for (const d of Object.values(s.daily)) {
    if (!d) continue;
    allTimePv += d.pv || 0;
    allTimeWebplays += d.webplays || 0;
    allTimeDownloads += d.downloads || 0;
    if (d.pages) {
      for (const [pk, cnt] of Object.entries(d.pages)) {
        if (pk.startsWith('/game.html?id=')) {
          const gid = decodeURIComponent(pk.slice('/game.html?id='.length));
          ensureAllTimeGame(gid).detailViews += cnt;
        }
      }
    }
    if (d.webplaysByGame) {
      for (const [gid, cnt] of Object.entries(d.webplaysByGame)) {
        ensureAllTimeGame(gid).webplays += cnt;
      }
    }
    if (d.downloadsByFile) {
      for (const [fk, cnt] of Object.entries(d.downloadsByFile)) {
        const matched = resolveFileGameMatch(fk);
        if (matched && matched.gameId) {
          ensureAllTimeGame(matched.gameId).downloads += cnt;
        }
      }
    }
  }

  // 每款游戏试玩量与下载量完整清单（先纳入 studio.json 全部游戏，再补充历史已产生数据的游戏 ID）
  const gameStatsMap = new Map();
  const ensureGameStat = (gid) => {
    let item = gameStatsMap.get(gid);
    if (!item) {
      const g = lookups.gamesMap.get(gid);
      const dls = g
        ? (Array.isArray(g.downloads) && g.downloads.length ? g.downloads : (g.download ? [g.download] : []))
        : [];
      const at = allTimePerGame.get(gid) || { detailViews: 0, webplays: 0, downloads: 0 };
      item = {
        id: gid,
        title: g ? (g.title || gid) : gid,
        en: g ? (g.en || '') : '',
        coverImg: g ? (g.heroImg || g.poster || g.coverImg || '') : '',
        hasWebPlay: Boolean(g && g.webPlay && g.webPlay.enabled),
        webPlayVersion: (g && g.webPlay && g.webPlay.version) ? g.webPlay.version : '',
        hasDownloads: dls.some((x) => x && x.href),
        configuredPackages: dls.filter((x) => x && x.href).length,
        detailViews: 0,
        detailUv: 0,
        webplays: 0,
        webplayUv: 0,
        webplayDesktop: 0,
        webplayMobile: 0,
        avgPlayDwellSec: 0,
        downloads: 0,
        downloadUvSet: new Set(),
        downloadsByPlatform: { windows: 0, android: 0, mac: 0, other: 0 },
        files: [],
        allTimeDetailViews: at.detailViews,
        allTimeWebplays: at.webplays,
        allTimeDownloads: at.downloads
      };
      gameStatsMap.set(gid, item);
    }
    return item;
  };

  // 先预填全部线上游戏，保证「每款游戏」都能清晰展示（含 0 试玩/0 下载作品）
  if (studioData && Array.isArray(studioData.games)) {
    for (const g of studioData.games) {
      if (g && g.id) ensureGameStat(g.id);
    }
  }

  for (const [pk, pInfo] of cur.pageMap.entries()) {
    if (pk.startsWith('/game.html?id=')) {
      const gid = decodeURIComponent(pk.slice('/game.html?id='.length));
      const gs = ensureGameStat(gid);
      gs.detailViews += pInfo.pv;
      gs.detailUv = pInfo.uvSet.size;
    } else if (pk.startsWith('/play.html?id=')) {
      const gid = decodeURIComponent(pk.slice('/play.html?id='.length));
      const gs = ensureGameStat(gid);
      if (pInfo.dwellCount > 0) {
        gs.avgPlayDwellSec = Math.round(pInfo.dwellSumMs / pInfo.dwellCount / 1000);
      }
    }
  }
  for (const [gid, cnt] of cur.webplayByGame.entries()) {
    const gs = ensureGameStat(gid);
    gs.webplays += cnt;
  }
  for (const [gid, set] of cur.webplayUvByGame.entries()) {
    ensureGameStat(gid).webplayUv = set.size;
  }
  for (const [gid, dv] of cur.webplayDeviceByGame.entries()) {
    const gs = ensureGameStat(gid);
    gs.webplayDesktop += dv.desktop || 0;
    gs.webplayMobile += dv.mobile || 0;
  }

  const downloadFiles = [];
  for (const [fileKey, cnt] of cur.downloadByFile.entries()) {
    const matched = resolveFileGameMatch(fileKey);
    const plat = inferDownloadPlatform(`${fileKey} ${matched ? matched.label : ''}`);
    const uvSet = cur.downloadUvByFile.get(fileKey);
    const fileEntry = {
      file: fileKey,
      name: path.basename(fileKey),
      gameId: matched ? matched.gameId : '',
      gameTitle: matched ? matched.gameTitle : '其他文件',
      label: matched ? matched.label : path.basename(fileKey),
      platform: plat,
      count: cnt,
      uv: uvSet ? uvSet.size : 0
    };
    downloadFiles.push(fileEntry);
    if (matched && matched.gameId) {
      const gs = ensureGameStat(matched.gameId);
      gs.downloads += cnt;
      gs.downloadsByPlatform[plat] = (gs.downloadsByPlatform[plat] || 0) + cnt;
      gs.files.push(fileEntry);
      if (uvSet) {
        for (const v of uvSet) gs.downloadUvSet.add(v);
      }
    }
  }
  downloadFiles.sort((a, b) => b.count - a.count);

  const gameEngagement = Array.from(gameStatsMap.values()).map((gs) => {
    const downloadUv = gs.downloadUvSet.size;
    const playRatePct = gs.detailViews > 0 ? Number(Math.min(100, (gs.webplays / gs.detailViews) * 100).toFixed(1)) : 0;
    const downloadRatePct = gs.detailViews > 0 ? Number(Math.min(100, (gs.downloads / gs.detailViews) * 100).toFixed(1)) : 0;
    gs.files.sort((a, b) => b.count - a.count);
    return {
      id: gs.id,
      title: gs.title,
      en: gs.en,
      coverImg: gs.coverImg,
      hasWebPlay: gs.hasWebPlay,
      webPlayVersion: gs.webPlayVersion,
      hasDownloads: gs.hasDownloads,
      configuredPackages: gs.configuredPackages,
      detailViews: gs.detailViews,
      detailUv: gs.detailUv,
      webplays: gs.webplays,
      webplayUv: gs.webplayUv,
      webplayDesktop: gs.webplayDesktop,
      webplayMobile: gs.webplayMobile,
      avgPlayDwellSec: gs.avgPlayDwellSec,
      downloads: gs.downloads,
      downloadUv,
      downloadsByPlatform: gs.downloadsByPlatform,
      files: gs.files,
      playRatePct,
      downloadRatePct,
      allTimeDetailViews: gs.allTimeDetailViews,
      allTimeWebplays: gs.allTimeWebplays,
      allTimeDownloads: gs.allTimeDownloads
    };
  }).sort((a, b) => {
    const scoreA = a.webplays * 4 + a.downloads * 4 + a.detailViews + a.allTimeWebplays * 0.2 + a.allTimeDownloads * 0.2;
    const scoreB = b.webplays * 4 + b.downloads * 4 + b.detailViews + b.allTimeWebplays * 0.2 + b.allTimeDownloads * 0.2;
    if (scoreB !== scoreA) return scoreB - scoreA;
    return (Number(b.hasWebPlay) + Number(b.hasDownloads)) - (Number(a.hasWebPlay) + Number(a.hasDownloads));
  });

  const perGameTotals = {};
  for (const gs of gameEngagement) {
    perGameTotals[gs.id] = {
      webplays: gs.allTimeWebplays,
      downloads: gs.allTimeDownloads,
      detailViews: gs.allTimeDetailViews
    };
  }

  // 今日快报 & 全周期总览（用于侧边栏徽章与顶部概览）
  const todayDay = s.daily[todayKey];
  const todayPv = todayDay ? (todayDay.pv || 0) : 0;
  const todayUv = todayDay && Array.isArray(todayDay.uvList) ? todayDay.uvList.length : 0;

  let storageBytes = 0;
  try {
    if (fs.existsSync(STORE_FILE)) storageBytes = fs.statSync(STORE_FILE).size;
  } catch (_) {}

  const recentEvents = (s.recent || []).slice(0, 80).map((ev) => ({
    ts: ev.ts,
    timeLabel: toLocalParts(ev.ts).isoLocal,
    type: ev.type,
    path: ev.path,
    title: ev.type === 'download'
      ? `下载 · ${ev.resource || path.basename(ev.path)}`
      : resolvePageTitle(ev.path, lookups),
    resource: ev.resource || '',
    referrer: ev.referrer || '直接访问',
    device: ev.device || 'desktop',
    os: ev.os || '其他系统',
    browser: ev.browser || '其他浏览器',
    visitorShort: ev.visitorShort || '',
    ipMask: ev.ipMask || '',
    isNew: Boolean(ev.isNew),
    dwellSec: ev.dwellMs ? Math.round(ev.dwellMs / 1000) : 0
  }));

  return {
    range,
    granularity,
    dateSpan: {
      start: currentDates[0] || todayKey,
      end: currentDates[currentDates.length - 1] || todayKey
    },
    realtime: getOnlineSnapshot(lookups),
    kpis: {
      pv: cur.pv,
      uv: cur.uv,
      newUv: cur.newUv,
      returningUv: cur.returningUv,
      pvPerUv: cur.pvPerUv,
      sessions: cur.sessions,
      bounceRate: cur.bounceRate,
      avgDwellSec: cur.avgDwellSec,
      webplays: cur.webplays,
      webplayByDevice: cur.webplayByDevice,
      downloads: cur.downloads,
      botTotal: cur.botTotal,
      deltas: {
        pv: prev ? calcDeltaPct(cur.pv, prev.pv) : null,
        uv: prev ? calcDeltaPct(cur.uv, prev.uv) : null,
        webplays: prev ? calcDeltaPct(cur.webplays, prev.webplays) : null,
        downloads: prev ? calcDeltaPct(cur.downloads, prev.downloads) : null
      }
    },
    series,
    topPages,
    gameEngagement,
    downloadFiles: downloadFiles.slice(0, 15),
    referrers: mapToRankedList(cur.refMap, 12),
    devices: mapToRankedList(cur.devMap, 5),
    os: mapToRankedList(cur.osMap, 8),
    browsers: mapToRankedList(cur.browserMap, 8),
    bots: mapToRankedList(cur.botMap, 8),
    recent: recentEvents,
    settings: Object.assign({ excludeAdmin: false }, s.settings || {}),
    caddyLogs: getCaddyLogStatus(),
    meta: {
      todayKey,
      todayPv,
      todayUv,
      allTimePv,
      allTimeWebplays,
      allTimeDownloads,
      perGameTotals,
      trackingSince: s.createdAt,
      updatedAt: s.updatedAt,
      storageFormatted: formatBytes(storageBytes)
    }
  };
}

/* ---------------- 配置更新、重置、导出与 Caddy 历史日志回溯 ---------------- */
function updateSettings(patch) {
  const s = loadStore();
  if (patch && typeof patch.excludeAdmin === 'boolean') {
    s.settings.excludeAdmin = patch.excludeAdmin;
  }
  flushSync();
  return Object.assign({}, s.settings);
}

function resetAnalytics() {
  const prevSettings = store && store.settings ? Object.assign({}, store.settings) : { excludeAdmin: false };
  store = createEmptyStore();
  store.settings = prevSettings;
  activeSessions.clear();
  onlineVisitors.clear();
  rebuildRuntimeSets();
  flushSync();
  return { ok: true };
}

function exportCsv(rangeRaw, studioData) {
  const summary = getSummary(rangeRaw, studioData);
  const escCsv = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  const lines = [];

  lines.push('\uFEFF# PlayTAFA 网站访问量统计报表');
  lines.push(`# 统计周期,${escCsv(`${summary.dateSpan.start} 至 ${summary.dateSpan.end} (${summary.range})`)}`);
  lines.push(`# 导出时间,${escCsv(toLocalParts(Date.now()).isoLocal)}`);
  lines.push('');

  lines.push('【一、时间趋势明细】');
  lines.push(['时间段', '页面浏览量 (PV)', '独立访客 (UV)', '网页即玩次数', '安装包下载次数'].join(','));
  for (const row of summary.series) {
    lines.push([escCsv(row.key), row.pv, row.uv, row.webplays, row.downloads].join(','));
  }

  lines.push('');
  lines.push('【二、热门页面排行】');
  lines.push(['页面名称', '路径', 'PV', 'UV', '占比(%)', '平均停留(秒)'].join(','));
  for (const p of summary.topPages) {
    lines.push([escCsv(p.title), escCsv(p.path), p.pv, p.uv, p.pct, p.avgDwellSec].join(','));
  }

  lines.push('');
  lines.push('【三、每款游戏试玩量与下载量明细】');
  lines.push([
    '游戏名称', '游戏 ID', '周期详情浏览(PV)', '周期试玩量', '周期独立试玩人数(UV)',
    '桌面端试玩', '手机端试玩', '平均试玩时长(秒)',
    '周期下载量', '周期独立下载人数(UV)', 'Windows下载', 'Android下载', 'macOS下载',
    '历史累计试玩量', '历史累计下载量'
  ].join(','));
  for (const g of summary.gameEngagement) {
    const plat = g.downloadsByPlatform || {};
    lines.push([
      escCsv(g.title), escCsv(g.id), g.detailViews, g.webplays, g.webplayUv,
      g.webplayDesktop, g.webplayMobile, g.avgPlayDwellSec,
      g.downloads, g.downloadUv, plat.windows || 0, plat.android || 0, plat.mac || 0,
      g.allTimeWebplays, g.allTimeDownloads
    ].join(','));
  }

  lines.push('');
  lines.push('【四、流量来源分布】');
  lines.push(['来源渠道', '访问次数', '占比(%)'].join(','));
  for (const r of summary.referrers) {
    lines.push([escCsv(r.name), r.count, r.pct].join(','));
  }

  return lines.join('\r\n');
}

/**
 * 解析 logs/caddy-access*.log（Caddy 默认 JSON 日志格式），去重导入历史访问数据
 */
function importCaddyLogs() {
  const s = loadStore();
  if (!fs.existsSync(LOGS_DIR)) {
    return { imported: 0, skipped: 0, filesScanned: 0, message: '未找到 logs/ 目录' };
  }
  const files = fs.readdirSync(LOGS_DIR)
    .filter((name) => /^caddy-access.*\.log$/i.test(name))
    .map((name) => path.join(LOGS_DIR, name))
    .sort();

  let filesScanned = 0;
  let imported = 0;
  let skipped = 0;

  for (const filePath of files) {
    const st = fs.statSync(filePath);
    if (!st.isFile() || st.size === 0) continue;
    filesScanned += 1;

    const raw = fs.readFileSync(filePath, 'utf8');
    const lines = raw.split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed[0] !== '{') continue;
      let rec;
      try { rec = JSON.parse(trimmed); } catch (_) { continue; }
      const reqObj = rec.request;
      if (!reqObj || reqObj.method !== 'GET') continue;
      const status = Number(rec.status || 0);
      if (status < 200 || status >= 300) continue;

      const tsSec = Number(rec.ts || 0);
      if (!tsSec) continue;
      const tsMs = tsSec > 1e12 ? Math.round(tsSec) : Math.round(tsSec * 1000);

      let parsedUrl;
      try {
        parsedUrl = new URL(reqObj.uri || '/', 'https://www.playtafa.com');
      } catch (_) {
        continue;
      }

      let pathname = parsedUrl.pathname || '/';
      if (pathname === '/') pathname = '/index.html';
      const rel = pathname.replace(/^\/+/, '');
      const relLower = rel.toLowerCase();

      const isHtml = TRACKED_HTML_PAGES.has(relLower);
      const isPkgDownload = relLower.startsWith('uploads/packages/') || parsedUrl.searchParams.get('download') === '1';
      if (!isHtml && !isPkgDownload) continue;

      const headers = reqObj.headers || {};
      const firstHeader = (key) => {
        const v = headers[key] || headers[key.toLowerCase()];
        return Array.isArray(v) ? String(v[0] || '') : String(v || '');
      };

      // 跳过 Range 中断续传分片
      const rangeHdr = firstHeader('Range');
      if (isPkgDownload && rangeHdr && !/^bytes=0-/i.test(rangeHdr)) continue;

      let ip = String(reqObj.client_ip || reqObj.remote_ip || '').trim();
      if (ip.startsWith('[')) {
        const end = ip.indexOf(']');
        if (end !== -1) ip = ip.slice(1, end);
      } else if (ip.includes('.') && ip.includes(':')) {
        ip = ip.split(':')[0];
      }
      ip = ip || 'unknown';
      const ua = firstHeader('User-Agent');
      const referer = firstHeader('Referer');
      const host = String(reqObj.host || 'www.playtafa.com');

      const dedupHash = crypto
        .createHash('sha1')
        .update(`${Math.floor(tsMs / 1000)}|${ip}|${reqObj.uri}|${ua.slice(0, 48)}`)
        .digest('hex')
        .slice(0, 14);

      if (caddyImportSet.has(dedupHash)) {
        skipped += 1;
        continue;
      }
      caddyImportSet.add(dedupHash);
      s.importedCaddyHashes.push(dedupHash);

      if (isHtml) {
        recordPageVisit(null, parsedUrl, relLower, {
          tsMs, ip, ua, referer, host, skipRealtime: true, skipRecent: true
        });
      } else {
        recordDownload(null, parsedUrl, rel, {
          tsMs, ip, ua, referer, host, skipRealtime: true, skipRecent: true
        });
      }
      imported += 1;
    }
  }

  flushSync();
  return {
    imported,
    skipped,
    filesScanned,
    message: imported > 0
      ? `已从 ${filesScanned} 个 Caddy 日志文件成功回溯导入 ${imported} 条历史访问记录（跳过重复 ${skipped} 条）`
      : `扫描了 ${filesScanned} 个日志文件，暂无新的历史访问记录可导入（已跳过重复 ${skipped} 条）`
  };
}

module.exports = {
  STORE_FILE,
  TRACKED_HTML_PAGES,
  recordPageVisit,
  recordDownload,
  recordBeacon,
  getSummary,
  updateSettings,
  resetAnalytics,
  exportCsv,
  importCaddyLogs,
  flushSync
};
