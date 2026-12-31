'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

/**
 * PlayTAFA 本地存储适配器（Storage Adapter）
 * ---------------------------------------------------------
 * 后续迁移至云端（Cloudflare R2 / D1 或 阿里云 OSS / 腾讯云 COS）时，
 * 只需替换本文件的读写与上传实现，前台页面与 admin.html 无需改动。
 */

const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const DATA_FILE = path.join(DATA_DIR, 'studio.json');
const SUBSCRIBERS_FILE = path.join(__dirname, 'subscribers.json');
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');
const WEBGAMES_DIR = path.join(UPLOADS_DIR, 'webgames');

const ALLOWED_CATEGORIES = new Set(['images', 'videos', 'packages']);

const DEFAULT_TAXONOMIES = {
  gameThemes: [
    { value: 'fighting', label: '格斗对战' },
    { value: 'lifeforms', label: '数字生命体' },
    { value: 'ecosystems', label: '沉浸式生态' },
    { value: 'sound', label: '响应式声音' },
    { value: 'futures', label: '积极未来' }
  ],
  gameFormats: [
    { value: 'interactive', label: '实时交互游戏' },
    { value: 'ar', label: '增强现实体验' },
    { value: 'installation', label: '大型交互装置' },
    { value: 'prototype', label: '实验原型' }
  ],
  filmThemes: [
    { value: 'brand', label: '鲜活品牌' },
    { value: 'art', label: '影像艺术' },
    { value: 'exhibition', label: '展览纪录' },
    { value: 'futures', label: '积极未来' }
  ],
  filmFormats: [
    { value: 'short', label: '艺术短片' },
    { value: 'commercial', label: '品牌影片' },
    { value: 'wall', label: '建筑巨幕' }
  ]
};

const DEFAULT_SITE_CONTENT = {
  global: {
    brandName: 'PlayTAFA',
    nav: {
      home: '首页',
      games: '游戏',
      films: '影片',
      news: '动态',
      studio: '工作室',
      profile: '简介',
      people: '团队成员',
      contact: '联系我们'
    },
    loader: {
      phrase: 'Play With Us',
      sub: 'Games · Videos · News',
      logoText: 'PlayTAFA'
    },
    pageHeaders: {
      homeTitle: 'PlayTAFA · 媒体艺术与体验设计工作室',
      gamesSubtitle: '以实时模拟、生成算法与空间交互构建鲜活的游戏世界',
      filmsSubtitle: '为银幕、巨型建筑屏幕与远见品牌打造的影片导演与动态影像',
      newsSubtitle: '记录 PlayTAFA 的每一次发布、展览现场、技术对谈与跨界实验',
      peopleTitle: '团队成员',
      profileTitle: '工作室简介'
    },
    footer: {
      contactHeading: '联系我们：',
      email: 'wanzhuantianmei@gmail.com',
      newsletterHeading: '订阅通讯：',
      newsletterPlaceholder: '邮箱地址',
      newsletterBtn: '提交',
      socialHeading: '关注我们：',
      xiaohongshuUrl: 'https://www.xiaohongshu.com/user/profile/5bfaa8eb45cc4e0001355829?xsec_token=ABC4q7cEP_GyvowgZ8u77eKGWBPF20DQGhn-0klpCJkQk%3D&xsec_source=pc_search',
      douyinUrl: 'https://www.douyin.com/user/MS4wLjABAAAA3hbirwEM8NOYO4p87GeJYP-Pa4oSOlwrjDagZQFL-UStniYENAgaC_cTo0xQMaPS?from_tab_name=main',
      weixinUrl: 'https://weixin.qq.com/sph/ARX86YnRXr',
      legalText: '法律声明',
      icpNumber: '津ICP备2026021512号',
      icpUrl: 'https://beian.miit.gov.cn/',
      psbNumber: '',
      psbUrl: 'https://beian.mps.gov.cn/',
      privacyTitle: '隐私政策',
      privacyUpdatedAt: '2026 年 12 月',
      privacyContent: [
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
      ].join('\n'),
      legalTitle: '法律声明',
      legalUpdatedAt: '2026 年 12 月',
      legalContent: [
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
  },
  home: {
    visibility: {
      hero: true,
      intro: true,
      systems: true,
      prototype: true,
      projects: true,
      exhibitions: true,
      partners: true
    },
    intro: {
      line1: '我们是媒体艺术家与体验设计师',
      line2: '我们为未来体验创造鲜活的动态',
      line3: '我们的活态动态系统贯穿所做的一切……'
    },
    systems: [
      { title: '数字生命体', desc: '以新技术创造全新的生命形态', video: 'resources/videos/demos/1196388970.mp4', poster: '' },
      { title: '鲜活品牌', desc: '让品牌形象焕发生命', video: 'resources/videos/demos/1196388987.mp4', poster: '' },
      { title: '沉浸式生态', desc: '与建筑师携手，让空间活起来', video: 'resources/videos/demos/1196388988.mp4', poster: '' },
      { title: '响应式声音', desc: '以空间音频放大感官体验', video: 'resources/videos/demos/1196389088.mp4', poster: '' },
      { title: '积极未来', desc: '将有益的未来图景可视化', video: 'resources/videos/demos/1196389002.mp4', poster: '' }
    ],
    prototypeSection: {
      heading: '原型实验是我们实践的核心……',
      extraVideo: 'resources/videos/demos/1196388870.mp4'
    },
    projectsSection: {
      heading: '这些原型孕育了我们的项目……',
      items: [
        { id: 'art', title: '视频、交互与实体媒体艺术', video: 'resources/videos/demos/1196388869.mp4' },
        { id: 'films', title: '为远见品牌打造体验设计与影片导演', video: 'resources/videos/demos/1196388871.mp4' },
        { id: 'research', title: '塑造未来的研究合作', video: '' }
      ]
    },
    transitionHeading: '并最终成就……',
    exhibitions: {
      heading: '展览',
      subheading: '国际个展与群展',
      video: 'resources/videos/demos/1196388868.mp4'
    },
    partners: {
      heading: '合作伙伴',
      items: [
        { name: '中国联通', href: '#research' },
        { name: '大明眼镜', href: '#films' }
      ]
    }
  },
    profile: {
    title: '工作室简介',
    blocks: [
      { type: 'text', span: 'cb-span-8-c3', text: '我们是一个由媒体艺术家、游戏创作者与体验设计师组成的全球化创意团体，在谢菲尔德、伦敦、纽约与首尔设有工作室。' },
      { type: 'image', span: 'cb-span-12', src: 'resources/images/team/huluwa-group.svg', alt: 'PlayTAFA 葫芦娃工作室大合照' },
      { type: 'text', span: 'cb-span-8-c1', text: '我们创造「活态动态系统」（Living Motion Systems）——让数字形态在建筑尺度上生长、运动与蜕变的环境。这些系统是我们所有创作的基石：定制的生成式视觉语言，随着观众、空间与语境不断演化，支撑起我们的交互游戏、动态影片与前沿研究合作。' },
      { type: 'video', span: 'cb-span-10-c2', src: 'resources/videos/demos/1196388970.mp4' },
      { type: 'jumbo', span: 'cb-span-8-c3', text: '我们的创作由一个核心问题驱动：有哪些体验，唯有借助新技术才能成为可能？' },
      { type: 'video', span: 'cb-span-10-c2', src: 'resources/videos/demos/1196388870.mp4' },
      { type: 'text', span: 'cb-span-8-c5', text: '通过不断试探、玩转甚至打破技术边界——从物理模拟到人工智能，从动作捕捉到空间计算——我们发明前所未见的生命形态。植根于科技与自然世界的交汇处，我们的作品游走于抽象与具象、原始本能与数字脉动之间的张力之中。' },
      { type: 'video', span: 'cb-span-10-c2', src: 'resources/videos/demos/1196388988.mp4' },
      { type: 'text', span: 'cb-span-8-c3', text: '温暖是工作室最鲜明的印记。我们的作品鲜活、充满好奇与灵魂——关切运动、蜕变与感知的本质。' },
      { type: 'video', span: 'cb-span-10-c2', src: 'resources/videos/demos/1196388868.mp4' },
      { type: 'text', span: 'cb-span-8-c1', text: '我们既是独立艺术实践者，也是先锋品牌的创意伙伴。\n我们的作品被世界各地的美术馆与机构永久收藏，并曾在伦敦、巴黎、伊斯坦布尔、北京与墨尔本举办个展。' },
      { type: 'text', span: 'cb-span-8-c3', text: '针对每一个项目，我们都会从全球 60 余位跨领域专家网络中组建专属团队——从建筑师到作曲家，从动画师到程序开发者。' }
    ]
  },
  festivals: {
    activeFestival: 'winter',
    winter: {
      snowEnabled: true,
      snowIntensity: 'light',
      footerSnowEnabled: true,
      easterEggsEnabled: true
    },
    spring: {
      ambientEnabled: true,
      intensity: 'light',
      footerDecorEnabled: true,
      easterEggsEnabled: true
    }
  }
};

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function normalizeSiteContent(raw) {
  const def = deepClone(DEFAULT_SITE_CONTENT);
  if (!raw || typeof raw !== 'object') return def;

  if (raw.global && typeof raw.global === 'object') {
    const g = raw.global;
    if (g.brandName != null) def.global.brandName = String(g.brandName).trim() || 'PlayTAFA';
    if (g.nav && typeof g.nav === 'object') Object.assign(def.global.nav, g.nav);
    if (g.loader && typeof g.loader === 'object') Object.assign(def.global.loader, g.loader);
    if (g.pageHeaders && typeof g.pageHeaders === 'object') Object.assign(def.global.pageHeaders, g.pageHeaders);
    if (g.footer && typeof g.footer === 'object') {
      Object.keys(g.footer).forEach((k) => {
        if (g.footer[k] !== undefined && g.footer[k] !== null) {
          def.global.footer[k] = String(g.footer[k]);
        }
      });
    }
  }

  if (raw.home && typeof raw.home === 'object') {
    const h = raw.home;
    if (h.visibility && typeof h.visibility === 'object') {
      ['hero', 'intro', 'systems', 'prototype', 'projects', 'exhibitions', 'partners'].forEach((k) => {
        if (typeof h.visibility[k] === 'boolean') {
          def.home.visibility[k] = h.visibility[k];
        }
      });
    }
    if (h.intro && typeof h.intro === 'object') Object.assign(def.home.intro, h.intro);
    if (Array.isArray(h.systems)) {
      def.home.systems = h.systems.map((s) => {
        const srcType = s && (s.sourceType === 'game' || s.sourceType === 'film') ? s.sourceType : '';
        return {
          sourceType: srcType,
          sourceId: srcType ? String((s && s.sourceId) || '').trim() : '',
          title: String((s && s.title) || '').trim(),
          desc: String((s && s.desc) || '').trim(),
          video: String((s && s.video) || '').trim(),
          poster: String((s && s.poster) || '').trim()
        };
      });
    }
    if (h.prototypeSection && typeof h.prototypeSection === 'object') {
      Object.assign(def.home.prototypeSection, h.prototypeSection);
    }
    if (h.projectsSection && typeof h.projectsSection === 'object') {
      if (h.projectsSection.heading != null) def.home.projectsSection.heading = String(h.projectsSection.heading);
      if (Array.isArray(h.projectsSection.items)) {
        def.home.projectsSection.items = h.projectsSection.items.map((it, idx) => {
          const srcType = it && (it.sourceType === 'game' || it.sourceType === 'film') ? it.sourceType : '';
          return {
            id: String((it && it.id) || ('proj-' + idx)).trim(),
            sourceType: srcType,
            sourceId: srcType ? String((it && it.sourceId) || '').trim() : '',
            title: String((it && it.title) || '').trim(),
            video: String((it && it.video) || '').trim(),
            poster: String((it && it.poster) || '').trim()
          };
        });
      }
    }
    if (h.transitionHeading != null) def.home.transitionHeading = String(h.transitionHeading);
    if (h.exhibitions && typeof h.exhibitions === 'object') Object.assign(def.home.exhibitions, h.exhibitions);
    if (h.partners && typeof h.partners === 'object') {
      if (h.partners.heading != null) def.home.partners.heading = String(h.partners.heading);
      if (Array.isArray(h.partners.items)) {
        def.home.partners.items = h.partners.items
          .filter((p) => p && String(p.name || '').trim())
          .map((p) => ({
            name: String(p.name).trim(),
            href: String(p.href || '#').trim() || '#'
          }));
      }
    }
  }

  if (raw.profile && typeof raw.profile === 'object') {
    if (raw.profile.title != null) def.profile.title = String(raw.profile.title).trim();
    if (Array.isArray(raw.profile.blocks)) {
      const validTypes = new Set(['text', 'jumbo', 'image', 'video']);
      def.profile.blocks = raw.profile.blocks
        .filter((b) => b && validTypes.has(b.type))
        .map((b) => ({
          type: b.type,
          span: String(b.span || (b.type === 'image' ? 'cb-span-12' : (b.type === 'video' ? 'cb-span-10-c2' : 'cb-span-8-c3'))).trim(),
          text: String(b.text || '').trim(),
          src: String(b.src || '').trim(),
          alt: String(b.alt || '').trim()
        }));
    }
  }

  if (raw.festivals && typeof raw.festivals === 'object') {
    const f = raw.festivals;
    const rawActive = String(f.activeFestival || '');
    if (rawActive === 'none') def.festivals.activeFestival = 'none';
    else if (rawActive === 'winter' || rawActive === 'christmas') def.festivals.activeFestival = 'winter';
    else if (rawActive === 'spring' || rawActive === 'newyear' || rawActive === 'cny') def.festivals.activeFestival = 'spring';

    const srcWinter = (f.winter && typeof f.winter === 'object') ? f.winter
      : (f.christmas && typeof f.christmas === 'object') ? f.christmas : null;
    if (srcWinter) {
      if (srcWinter.snowEnabled != null) def.festivals.winter.snowEnabled = Boolean(srcWinter.snowEnabled);
      if (srcWinter.snowIntensity === 'light' || srcWinter.snowIntensity === 'medium') {
        def.festivals.winter.snowIntensity = srcWinter.snowIntensity;
      }
      if (srcWinter.footerSnowEnabled != null) def.festivals.winter.footerSnowEnabled = Boolean(srcWinter.footerSnowEnabled);
      if (srcWinter.easterEggsEnabled != null) def.festivals.winter.easterEggsEnabled = Boolean(srcWinter.easterEggsEnabled);
    }

    const srcSpring = (f.spring && typeof f.spring === 'object') ? f.spring
      : (f.newyear && typeof f.newyear === 'object') ? f.newyear : null;
    if (srcSpring) {
      if (srcSpring.ambientEnabled != null) def.festivals.spring.ambientEnabled = Boolean(srcSpring.ambientEnabled);
      if (srcSpring.intensity === 'light' || srcSpring.intensity === 'medium') {
        def.festivals.spring.intensity = srcSpring.intensity;
      }
      if (srcSpring.footerDecorEnabled != null) def.festivals.spring.footerDecorEnabled = Boolean(srcSpring.footerDecorEnabled);
      if (srcSpring.easterEggsEnabled != null) def.festivals.spring.easterEggsEnabled = Boolean(srcSpring.easterEggsEnabled);
    }
  }

  return def;
}

function normalizeTaxonomies(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const out = {};
  for (const key of Object.keys(DEFAULT_TAXONOMIES)) {
    if (Array.isArray(src[key])) {
      const seen = new Set();
      out[key] = src[key]
        .filter((it) => it && String(it.label || '').trim())
        .map((it) => {
          const label = String(it.label).trim();
          let value = String(it.value || '').trim().toLowerCase()
            .replace(/[^a-z0-9\u4e00-\u9fa5_-]+/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, '');
          if (!value) value = 'tag-' + crypto.randomBytes(3).toString('hex');
          return { value, label };
        })
        .filter((it) => {
          if (seen.has(it.value)) return false;
          seen.add(it.value);
          return true;
        });
    } else {
      out[key] = DEFAULT_TAXONOMIES[key].map((x) => Object.assign({}, x));
    }
  }
  return out;
}

function ensureDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  for (const cat of ALLOWED_CATEGORIES) {
    fs.mkdirSync(path.join(UPLOADS_DIR, cat), { recursive: true });
  }
  fs.mkdirSync(WEBGAMES_DIR, { recursive: true });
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

const MIME_TO_EXT = {
  'image/gif': '.gif',
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
  'image/avif': '.avif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov'
};

function sanitizeFilename(rawName, contentType) {
  const base = path.basename(String(rawName || 'file').replace(/\\/g, '/'));
  let ext = path.extname(base).toLowerCase().replace(/[^a-z0-9.]/g, '');
  if (!ext && contentType) {
    const cleanMime = String(contentType).split(';')[0].trim().toLowerCase();
    if (MIME_TO_EXT[cleanMime]) ext = MIME_TO_EXT[cleanMime];
  }
  const stem = path
    .basename(base, path.extname(base))
    .replace(/[^\u4e00-\u9fa5a-zA-Z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64) || 'asset';
  return { stem, ext };
}

function inferCategory(filename, explicitCategory, contentType) {
  if (explicitCategory && ALLOWED_CATEGORIES.has(explicitCategory)) {
    return explicitCategory;
  }
  const ext = path.extname(String(filename || '')).toLowerCase();
  if (['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg', '.avif'].includes(ext)) return 'images';
  if (['.mp4', '.webm', '.mov', '.m4v'].includes(ext)) return 'videos';
  const cleanMime = String(contentType || '').split(';')[0].trim().toLowerCase();
  if (cleanMime.startsWith('image/')) return 'images';
  if (cleanMime.startsWith('video/')) return 'videos';
  return 'packages';
}

const DEFAULT_NEWS = [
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

function loadStudioData() {
  ensureDirs();
  if (!fs.existsSync(DATA_FILE)) {
    const empty = {
      version: 1,
      updatedAt: new Date().toISOString(),
      taxonomies: normalizeTaxonomies(null),
      siteContent: normalizeSiteContent(null),
      games: [],
      films: [],
      news: deepClone(DEFAULT_NEWS),
      people: []
    };
    saveStudioData(empty);
    return empty;
  }
  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  const parsed = JSON.parse(raw);
  parsed.taxonomies = normalizeTaxonomies(parsed.taxonomies);
  parsed.siteContent = normalizeSiteContent(parsed.siteContent);
  if (!Array.isArray(parsed.games)) parsed.games = [];
  if (!Array.isArray(parsed.films)) parsed.films = [];
  if (!Array.isArray(parsed.news)) parsed.news = deepClone(DEFAULT_NEWS);
  if (!Array.isArray(parsed.people)) parsed.people = [];
  return parsed;
}

function saveStudioData(data) {
  ensureDirs();
  const payload = {
    version: data.version || 1,
    updatedAt: new Date().toISOString(),
    taxonomies: normalizeTaxonomies(data.taxonomies),
    siteContent: normalizeSiteContent(data.siteContent),
    games: Array.isArray(data.games) ? data.games : [],
    films: Array.isArray(data.films) ? data.films : [],
    news: Array.isArray(data.news) ? data.news : deepClone(DEFAULT_NEWS),
    people: Array.isArray(data.people) ? data.people : []
  };
  const tmpFile = DATA_FILE + '.' + process.pid + '.' + Date.now() + '.tmp';
  fs.writeFileSync(tmpFile, JSON.stringify(payload, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
  return payload;
}

/**
 * 流式写入上传文件（直接落盘，不占用大内存，支持 2GB+ 游戏安装包）
 */
function saveStreamUpload(req, originalName, explicitCategory) {
  ensureDirs();
  const contentType = (req && req.headers && req.headers['content-type']) || '';
  const { stem, ext } = sanitizeFilename(originalName, contentType);
  const category = inferCategory(originalName || ('asset' + ext), explicitCategory, contentType);
  const stamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
  const rand = crypto.randomBytes(3).toString('hex');
  const storedName = `${stem}-${stamp}-${rand}${ext}`;
  const targetDir = path.join(UPLOADS_DIR, category);
  const absPath = path.join(targetDir, storedName);
  const tmpPath = absPath + '.part';
  const publicUrl = `uploads/${category}/${storedName}`;

  return new Promise((resolve, reject) => {
    const ws = fs.createWriteStream(tmpPath);
    let bytes = 0;
    let settled = false;

    function fail(err) {
      if (settled) return;
      settled = true;
      ws.destroy();
      fs.unlink(tmpPath, () => {});
      reject(err);
    }

    req.on('data', (chunk) => {
      bytes += chunk.length;
    });
    req.on('aborted', () => fail(new Error('上传被客户端中断')));
    req.on('error', fail);
    ws.on('error', fail);

    ws.on('finish', () => {
      if (settled) return;
      fs.rename(tmpPath, absPath, (err) => {
        if (err) return fail(err);
        settled = true;
        resolve({
          url: publicUrl,
          category,
          filename: storedName,
          originalName: path.basename(String(originalName || storedName)),
          size: bytes,
          sizeFormatted: formatBytes(bytes)
        });
      });
    });

    req.pipe(ws);
  });
}

function listUploads() {
  ensureDirs();
  const items = [];
  for (const category of ALLOWED_CATEGORIES) {
    const dir = path.join(UPLOADS_DIR, category);
    if (!fs.existsSync(dir)) continue;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const ent of entries) {
      if (!ent.isFile() || ent.name.endsWith('.part')) continue;
      const full = path.join(dir, ent.name);
      const st = fs.statSync(full);
      items.push({
        url: `uploads/${category}/${ent.name}`,
        category,
        filename: ent.name,
        size: st.size,
        sizeFormatted: formatBytes(st.size),
        mtime: st.mtime.toISOString()
      });
    }
  }
  items.sort((a, b) => (b.mtime > a.mtime ? 1 : -1));
  const totalBytes = items.reduce((acc, it) => acc + it.size, 0);
  return { items, totalBytes, totalFormatted: formatBytes(totalBytes) };
}

function deleteUpload(relUrl) {
  const normalized = String(relUrl || '').replace(/^\/+/, '').replace(/\\/g, '/');
  if (!normalized.startsWith('uploads/')) {
    throw new Error('仅允许删除 uploads/ 目录下的上传文件');
  }
  const abs = path.resolve(ROOT_DIR, normalized);
  if (!abs.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('非法文件路径');
  }
  if (!fs.existsSync(abs)) {
    return false;
  }
  fs.unlinkSync(abs);
  return true;
}

function loadSubscribers() {
  if (!fs.existsSync(SUBSCRIBERS_FILE)) return [];
  try {
    const list = JSON.parse(fs.readFileSync(SUBSCRIBERS_FILE, 'utf8'));
    return Array.isArray(list) ? list : [];
  } catch (_) {
    return [];
  }
}

function saveSubscribers(list) {
  const safe = Array.isArray(list) ? list : [];
  const tmpFile = SUBSCRIBERS_FILE + '.' + process.pid + '.' + Date.now() + '.tmp';
  fs.writeFileSync(tmpFile, JSON.stringify(safe, null, 2), 'utf8');
  fs.renameSync(tmpFile, SUBSCRIBERS_FILE);
  return safe;
}

function addSubscriber(email, page) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const list = loadSubscribers();
  const existing = list.find((it) => it.email === cleanEmail);
  if (existing) {
    return { alreadySubscribed: true, item: existing, total: list.length };
  }
  const item = {
    id: 'sub-' + Date.now().toString(36) + '-' + crypto.randomBytes(2).toString('hex'),
    email: cleanEmail,
    page: String(page || '/').slice(0, 120),
    createdAt: new Date().toISOString()
  };
  list.unshift(item);
  saveSubscribers(list);
  return { alreadySubscribed: false, item, total: list.length };
}

function deleteSubscriber(id) {
  const list = loadSubscribers();
  const next = list.filter((it) => it.id !== id);
  if (next.length === list.length) return false;
  saveSubscribers(next);
  return true;
}

function calcDirStats(dir) {
  let bytes = 0;
  let files = 0;
  const stack = [dir];
  while (stack.length) {
    const cur = stack.pop();
    const entries = fs.readdirSync(cur, { withFileTypes: true });
    for (const ent of entries) {
      const full = path.join(cur, ent.name);
      const lst = fs.lstatSync(full);
      if (lst.isSymbolicLink()) {
        throw new Error('安全校验失败：压缩包内禁止包含符号链接');
      }
      if (lst.isDirectory()) {
        stack.push(full);
      } else if (lst.isFile()) {
        files += 1;
        bytes += lst.size;
      }
    }
  }
  return { bytes, files };
}

function findEntryHtml(stageDir) {
  if (fs.existsSync(path.join(stageDir, 'index.html'))) {
    return { sourceDir: stageDir, entryRel: 'index.html' };
  }
  if (fs.existsSync(path.join(stageDir, 'assets', 'index.html'))) {
    return { sourceDir: path.join(stageDir, 'assets'), entryRel: 'index.html' };
  }
  const top = fs.readdirSync(stageDir, { withFileTypes: true }).filter((e) => e.name !== '__MACOSX');
  if (top.length === 1 && top[0].isDirectory()) {
    const inner = path.join(stageDir, top[0].name);
    if (fs.existsSync(path.join(inner, 'index.html'))) {
      return { sourceDir: inner, entryRel: 'index.html' };
    }
    if (fs.existsSync(path.join(inner, 'assets', 'index.html'))) {
      return { sourceDir: path.join(inner, 'assets'), entryRel: 'index.html' };
    }
  }
  // 广度优先查找最浅层 index.html 或 *.html
  const queue = [{ dir: stageDir, rel: '' }];
  let fallbackHtml = null;
  while (queue.length) {
    const node = queue.shift();
    const entries = fs.readdirSync(node.dir, { withFileTypes: true });
    for (const ent of entries) {
      if (ent.name === '__MACOSX') continue;
      const relPath = node.rel ? `${node.rel}/${ent.name}` : ent.name;
      if (ent.isFile()) {
        const lower = ent.name.toLowerCase();
        if (lower === 'index.html') {
          return { sourceDir: node.dir, entryRel: ent.name };
        }
        if (!fallbackHtml && (lower.endsWith('.html') || lower.endsWith('.htm'))) {
          fallbackHtml = { sourceDir: stageDir, entryRel: relPath };
        }
      } else if (ent.isDirectory()) {
        queue.push({ dir: path.join(node.dir, ent.name), rel: relPath });
      }
    }
  }
  if (fallbackHtml) return fallbackHtml;
  return null;
}

function extractArchiveToDir(archivePath, stageDir) {
  fs.mkdirSync(stageDir, { recursive: true });
  try {
    execFileSync('tar', ['-xf', archivePath, '-C', stageDir], { stdio: 'pipe', timeout: 180000 });
    return;
  } catch (_) {}
  if (process.platform === 'win32') {
    const psScript = `Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::ExtractToDirectory($args[0], $args[1])`;
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', psScript, archivePath, stageDir], {
      stdio: 'pipe',
      timeout: 180000
    });
    return;
  }
  execFileSync('unzip', ['-o', '-q', archivePath, '-d', stageDir], { stdio: 'pipe', timeout: 180000 });
}

/**
 * 流式上传并热更新网页游戏版本包（支持 .zip / 单文件 .html / 含 assets/index.html 的 HTML5 .apk）
 * 采用版本号隔离目录 uploads/webgames/<gameId>/<releaseFolder>/，实现零缓存污染与秒级回滚。
 */
function saveWebGameRelease(req, gameId, options) {
  ensureDirs();
  const opts = options || {};
  const safeGameId = String(gameId || 'game').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-|-$/g, '') || 'game';
  const originalName = String(opts.originalName || 'webgame.zip');
  const ext = path.extname(originalName).toLowerCase();
  if (!['.zip', '.html', '.htm', '.apk'].includes(ext)) {
    return Promise.reject(new Error('仅支持上传 .zip 压缩包、单文件 .html，或内含 HTML5 的 .apk 安装包'));
  }

  const stamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
  const rand = crypto.randomBytes(2).toString('hex');
  const rawVer = String(opts.version || '').trim() || ('v' + stamp.slice(0, 8) + '-' + stamp.slice(8, 12));
  const safeVerSlug = rawVer.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-|-$/g, '').slice(0, 32) || ('v' + stamp);
  const releaseFolder = `${safeVerSlug}-${stamp.slice(8)}-${rand}`;

  const tmpRoot = path.join(WEBGAMES_DIR, '_tmp');
  fs.mkdirSync(tmpRoot, { recursive: true });
  const tmpFile = path.join(tmpRoot, `${safeGameId}-${stamp}-${rand}${ext}.part`);
  const stageDir = path.join(tmpRoot, `stage-${safeGameId}-${stamp}-${rand}`);
  const gameRoot = path.join(WEBGAMES_DIR, safeGameId);
  const releaseDir = path.join(gameRoot, releaseFolder);

  return new Promise((resolve, reject) => {
    const ws = fs.createWriteStream(tmpFile);
    let uploadedBytes = 0;
    let settled = false;

    function cleanupTmp() {
      try { fs.rmSync(tmpFile, { force: true }); } catch (_) {}
      try { fs.rmSync(stageDir, { recursive: true, force: true }); } catch (_) {}
    }

    function fail(err) {
      if (settled) return;
      settled = true;
      ws.destroy();
      cleanupTmp();
      reject(err);
    }

    req.on('data', (chunk) => { uploadedBytes += chunk.length; });
    req.on('aborted', () => fail(new Error('热更新包上传被中断')));
    req.on('error', fail);
    ws.on('error', fail);

    ws.on('finish', () => {
      if (settled) return;
      try {
        if (uploadedBytes <= 0) {
          throw new Error('上传文件为空');
        }
        fs.mkdirSync(gameRoot, { recursive: true });
        let entryRel = 'index.html';

        if (ext === '.html' || ext === '.htm') {
          fs.mkdirSync(releaseDir, { recursive: true });
          fs.renameSync(tmpFile, path.join(releaseDir, 'index.html'));
        } else {
          extractArchiveToDir(tmpFile, stageDir);
          const found = findEntryHtml(stageDir);
          if (!found) {
            throw new Error('未在压缩包内找到 index.html。若为 Godot / Unity 游戏，请先在引擎中导出 Web (HTML5) .zip 包后再上传。');
          }
          entryRel = found.entryRel;
          fs.renameSync(found.sourceDir, releaseDir);
        }

        const stats = calcDirStats(releaseDir);
        cleanupTmp();
        const entryUrl = `uploads/webgames/${safeGameId}/${releaseFolder}/${entryRel.replace(/\\/g, '/')}`;
        settled = true;
        resolve({
          version: rawVer,
          releaseFolder,
          entryUrl,
          fileCount: stats.files,
          sizeBytes: stats.bytes,
          sizeFormatted: formatBytes(stats.bytes),
          releasedAt: new Date().toISOString()
        });
      } catch (err) {
        try { fs.rmSync(releaseDir, { recursive: true, force: true }); } catch (_) {}
        fail(err);
      }
    });

    req.pipe(ws);
  });
}

module.exports = {
  ROOT_DIR,
  DATA_FILE,
  SUBSCRIBERS_FILE,
  UPLOADS_DIR,
  WEBGAMES_DIR,
  DEFAULT_TAXONOMIES,
  DEFAULT_SITE_CONTENT,
  normalizeTaxonomies,
  normalizeSiteContent,
  ensureDirs,
  formatBytes,
  loadStudioData,
  saveStudioData,
  loadSubscribers,
  addSubscriber,
  deleteSubscriber,
  saveStreamUpload,
  saveWebGameRelease,
  listUploads,
  deleteUpload
};
