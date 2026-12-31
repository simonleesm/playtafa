/* PlayTAFA 团队成员详情数据与渲染 */
(function () {
  'use strict';

  var PROJECTS = {
    forma:    { title: '流形演化 · Forma Fluida', video: 'resources/videos/demos/1196388970.mp4', href: 'games.html' },
    brands:   { title: '鲜活品牌视觉识别',        video: 'resources/videos/demos/1196388987.mp4', href: 'films.html' },
    eco:      { title: '活态建筑生态',            video: 'resources/videos/demos/1196388988.mp4', href: 'games.html' },
    sound:    { title: '声景共生 · PolyFauna',    video: 'resources/videos/demos/1196389088.mp4', href: 'games.html' },
    futures:  { title: '未来你我 · Future You',   video: 'resources/videos/demos/1196389002.mp4', href: 'games.html' },
    proto:    { title: '超自然游乐场',            video: 'resources/videos/demos/1196388870.mp4', href: 'games.html' },
    trans:    { title: '蜕变 · Transfiguration',  video: 'resources/videos/demos/1196388869.mp4', href: 'films.html' },
    chanel:   { title: '香奈儿五重密码',          video: 'resources/videos/demos/1196388871.mp4', href: 'films.html' },
    exhibit:  { title: '生命形态 · 全球巡展影像', video: 'resources/videos/demos/1196388868.mp4', href: 'films.html' }
  };

  var PEOPLE = {
    'matt-pyke': {
      name: '大娃',
      role: '创始人兼创意总监',
      city: '天津',
      avatar: 'resources/images/team/huluwa-1.svg',
      bio: [
        '大娃创立了工作室，长期致力于探索数字技术、生成艺术与人类情感之间的交汇点。他主导提出了「活态动态系统」（Living Motion Systems）的创作理念，将原本冰冷的算法转化为充满温度、呼吸感与生命力的视觉体验。',
        '二十余年来，他带领团队横跨独立媒体艺术、交互游戏、建筑巨幕影像与品牌体验设计，作品曾在多地举办大型个展并被多家重要美术馆收藏。',
        '（当前为葫芦娃占位信息，后续可替换为正式团队成员简介。）'
      ],
      projects: ['forma', 'trans', 'exhibit', 'eco', 'futures', 'proto']
    },
    'simon-thompson': {
      name: '二娃',
      role: '工作室经理',
      city: '天津',
      avatar: 'resources/images/team/huluwa-2.svg',
      bio: [
        '二娃负责工作室的整体运营、项目排期与跨领域协作网络管理，确保从早期概念原型到大型展览落地的每一环节顺畅推进。',
        '（当前为葫芦娃占位信息，后续可替换为正式团队成员简介。）'
      ],
      projects: ['exhibit', 'chanel', 'eco', 'brands']
    },
    'sam-renwick': {
      name: '三娃',
      role: '动态创意总监',
      city: '天津',
      avatar: 'resources/images/team/huluwa-3.svg',
      bio: [
        '三娃专注于跨领域的平面、插画、影片、视觉识别与数字体验创作，作品横跨游戏、音乐、科技与新媒体艺术等多个行业。',
        '（当前为葫芦娃占位信息，后续可替换为正式团队成员简介。）'
      ],
      projects: ['brands', 'chanel', 'proto', 'forma', 'trans', 'futures']
    },
    'chris-mullany': {
      name: '四娃',
      role: '首席交互设计师',
      city: '天津',
      avatar: 'resources/images/team/huluwa-4.svg',
      bio: [
        '四娃专注于实时交互系统、游戏机制原型与空间计算体验的设计与研发，擅长将物理模拟、计算机视觉与传感技术融合成极具玩乐感的互动作品。',
        '（当前为葫芦娃占位信息，后续可替换为正式团队成员简介。）'
      ],
      projects: ['proto', 'sound', 'futures', 'forma', 'eco']
    },
    'chris-perry': {
      name: '五娃',
      role: '首席动态设计师',
      city: '天津',
      avatar: 'resources/images/team/huluwa-5.svg',
      bio: [
        '五娃深耕三维动力学、角色动画与程序化视觉系统，尤以细腻的物理质感、流体运动与富有表现力的数字角色见长。',
        '（当前为葫芦娃占位信息，后续可替换为正式团队成员简介。）'
      ],
      projects: ['trans', 'forma', 'chanel', 'exhibit', 'futures']
    },
    'simon-pyke': {
      name: '六娃',
      role: '声音设计师',
      city: '天津',
      avatar: 'resources/images/team/huluwa-6.svg',
      bio: [
        '六娃专注于为动态影像、交互游戏与多声道建筑空间创作响应式声音系统，让每一个数字生命体都拥有独特而富有感染力的听觉性格。',
        '（当前为葫芦娃占位信息，后续可替换为正式团队成员简介。）'
      ],
      projects: ['sound', 'forma', 'trans', 'exhibit', 'eco']
    },
    'kat-hall': {
      name: '七娃',
      role: '社交媒体与公关',
      city: '天津',
      avatar: 'resources/images/team/huluwa-7.svg',
      bio: [
        '七娃负责工作室的传播叙事、媒体关系与展览内容策划，将幕后的原型探索与创作手记传递给更广泛的观众。',
        '（当前为葫芦娃占位信息，后续可替换为正式团队成员简介。）'
      ],
      projects: ['exhibit', 'brands', 'chanel']
    },
    'spike-thompson': {
      name: '八娃',
      role: '工作室技术专员',
      city: '天津',
      avatar: 'resources/images/team/huluwa-8.svg',
      bio: [
        '八娃负责工作室的软硬件基础设施、实时渲染管线与展览现场的技术部署，确保多通道巨幕与交互装置稳定运行。',
        '（当前为葫芦娃占位信息，后续可替换为正式团队成员简介。）'
      ],
      projects: ['exhibit', 'eco', 'futures', 'proto']
    },
    'matt-frodsham': {
      name: '九娃',
      role: '首席动态设计师',
      city: '天津',
      avatar: 'resources/images/team/huluwa-9.svg',
      bio: [
        '九娃专注于程序化造型、数字材质实验与电影级动态影像创作，参与执导与制作了多部工作室代表性艺术短片。',
        '（当前为葫芦娃占位信息，后续可替换为正式团队成员简介。）'
      ],
      projects: ['trans', 'brands', 'chanel', 'forma']
    },
    'joe-street': {
      name: '十娃',
      role: '动态设计师',
      city: '天津',
      avatar: 'resources/images/team/huluwa-10.svg',
      bio: [
        '十娃活跃于视觉原型实验、角色动态研究与影片制作之间，善于通过轻盈富有节奏感的运动语言赋予数字画面生命力。',
        '（当前为葫芦娃占位信息，后续可替换为正式团队成员简介。）'
      ],
      projects: ['proto', 'brands', 'futures', 'sound']
    },
    'chris-mcgrail': {
      name: '十一娃',
      role: '网页开发工程师',
      city: '天津',
      avatar: 'resources/images/team/huluwa-11.svg',
      bio: [
        '十一娃负责工作室数字平台架构、交互式网页体验与前端性能优化，将鲜明的视觉系统精准转译到各类数字终端之上。',
        '（当前为葫芦娃占位信息，后续可替换为正式团队成员简介。）'
      ],
      projects: ['proto', 'sound', 'brands']
    }
  };

  function buildProjectCatalog(siteData) {
    var catalog = Object.assign({}, PROJECTS);
    if (siteData && Array.isArray(siteData.games)) {
      siteData.games.forEach(function (g) {
        catalog[g.id] = {
          title: g.displayTitle || g.title,
          video: g.video || '',
          poster: g.poster || g.heroImg || '',
          href: 'game.html?id=' + encodeURIComponent(g.id)
        };
      });
    }
    if (siteData && Array.isArray(siteData.films)) {
      siteData.films.forEach(function (f) {
        catalog[f.id] = {
          title: f.title,
          video: f.video || '',
          poster: f.poster || '',
          href: 'films.html'
        };
      });
    }
    return catalog;
  }

  function renderPerson(peopleMap, projectCatalog) {
    var params = new URLSearchParams(window.location.search);
    var id = params.get('id') || 'sam-renwick';
    var keys = Object.keys(peopleMap);
    var person = peopleMap[id] || peopleMap['sam-renwick'] || peopleMap[keys[0]];
    if (!person) return;

    document.title = person.name + ' · 团队成员 · PlayTAFA';

    var titleEl = document.getElementById('person-title-name');
    if (titleEl) {
      titleEl.setAttribute('data-text', person.name);
      delete titleEl._ttReady;
      delete titleEl._played;
    }

    var img = document.getElementById('person-avatar-img');
    if (img) { img.src = person.avatar; img.alt = person.name; }

    ['person-role', 'person-role-m'].forEach(function (k) {
      var el = document.getElementById(k);
      if (el) el.textContent = person.role || '';
    });

    var bioEl = document.getElementById('person-bio');
    if (bioEl) {
      bioEl.innerHTML = '';
      (person.bio || []).forEach(function (para) {
        var p = document.createElement('p');
        p.textContent = para;
        bioEl.appendChild(p);
      });
    }

    var projHeading = document.getElementById('person-projects-heading');
    if (projHeading) {
      projHeading.textContent = person.name + ' 参与的精选项目：';
    }

    var projGrid = document.getElementById('person-projects-grid');
    if (projGrid) {
      projGrid.innerHTML = '';
      (person.projects || []).forEach(function (key) {
        var item = projectCatalog[key];
        if (!item) return;
        var a = document.createElement('a');
        a.className = 'person-project-tile';
        a.href = item.href;
        var mediaHtml = item.video
          ? '<video data-src="' + item.video + '"' + (item.poster ? ' poster="' + item.poster + '"' : '') + ' playsinline muted loop preload="none"></video>'
          : (item.poster ? '<img class="fade-img" src="' + item.poster + '" alt="' + item.title + '" />' : '');
        a.innerHTML =
          '<div class="tile-media">' + mediaHtml + '</div>' +
          '<h3 class="person-project-title"><span class="tt" data-text="' + item.title + '"></span></h3>';
        projGrid.appendChild(a);
      });
    }

    if (window.PlayTAFAStore && typeof window.PlayTAFAStore.notifyRefresh === 'function') {
      window.PlayTAFAStore.notifyRefresh();
    }
  }

  function applyPersonData(data) {
    if (data && Array.isArray(data.people) && data.people.length) {
      var map = {};
      data.people.forEach(function (p) { map[p.id] = p; });
      renderPerson(map, buildProjectCatalog(data));
    } else {
      renderPerson(PEOPLE, PROJECTS);
    }
  }

  var syncPersonData = window.PlayTAFAStore && typeof window.PlayTAFAStore.getSync === 'function'
    ? window.PlayTAFAStore.getSync()
    : null;
  if (syncPersonData) {
    applyPersonData(syncPersonData);
  } else if (window.PlayTAFAStore && typeof window.PlayTAFAStore.load === 'function') {
    window.PlayTAFAStore.load().then(applyPersonData);
  } else {
    renderPerson(PEOPLE, PROJECTS);
  }
})();
