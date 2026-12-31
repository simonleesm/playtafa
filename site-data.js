/* =========================================================
   PlayTAFA 前台双轨数据加载与动态渲染器
   读取顺序：1. /api/site-data（本地/云端后端）
             2. data/studio.json（纯静态部署）
             3. 页面内建静态 HTML / JS 兜底（file:// 直接双击也不白屏）
   ========================================================= */
(function () {
  'use strict';

  var cachedPromise = null;

  function getSyncData() {
    var b = window.__PLAYTAFA_BOOTSTRAP_DATA__;
    return (b && typeof b === 'object') ? b : null;
  }

  function loadStudioData() {
    if (cachedPromise) return cachedPromise;
    var boot = getSyncData();
    if (boot) {
      cachedPromise = Promise.resolve(boot);
      return cachedPromise;
    }
    if (window.location.protocol === 'file:') {
      cachedPromise = Promise.resolve(null);
      return cachedPromise;
    }

    function tryJson(url) {
      return fetch(url, { cache: 'no-store' }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        var ct = res.headers.get('content-type') || '';
        if (ct.indexOf('json') === -1 && url.indexOf('.json') === -1) {
          throw new Error('Non-JSON response');
        }
        return res.json();
      });
    }

    cachedPromise = tryJson('/api/site-data')
      .catch(function () {
        return tryJson('data/studio.json');
      })
      .catch(function () {
        return null;
      });

    return cachedPromise;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function notifyRefresh() {
    if (window.PlayTAFA && typeof window.PlayTAFA.refreshDynamic === 'function') {
      window.PlayTAFA.refreshDynamic();
    }
  }

  function setTtText(el, text) {
    if (!el || text == null) return false;
    var val = String(text);
    if (el.getAttribute('data-text') === val) return false;
    el.setAttribute('data-text', val);
    delete el._ttReady;
    delete el._played;
    el.textContent = '';
    return true;
  }

  function setVideoSrc(vid, src, poster) {
    if (!vid) return false;
    var nextSrc = String(src || '').trim();
    var curSrc = vid.getAttribute('data-src') || vid.getAttribute('src') || '';
    var changed = false;
    if (nextSrc && curSrc !== nextSrc) {
      vid.setAttribute('data-src', nextSrc);
      if (vid.hasAttribute('src')) {
        vid.src = nextSrc;
      }
      delete vid._videoBound;
      changed = true;
    }
    if (poster != null && String(poster).trim() && vid.getAttribute('poster') !== String(poster).trim()) {
      vid.setAttribute('poster', String(poster).trim());
      changed = true;
    }
    return changed;
  }

  /* ---------------- 全站通用：导航、品牌名、各页标题副标题、页脚 ---------------- */
  function hydrateGlobal(data) {
    var g = data && data.siteContent && data.siteContent.global;
    if (!g) return false;
    var changed = false;

    if (g.brandName) {
      var logo = document.querySelector('.site-header .logo-pill');
      if (logo) {
        var logoTxt = logo.querySelector('.logo-text');
        if (logoTxt) {
          if (logoTxt.textContent !== g.brandName) logoTxt.textContent = g.brandName;
        } else if (logo.textContent !== g.brandName) {
          logo.textContent = g.brandName;
        }
      }
      var wordmark = document.querySelector('.site-footer .wordmark');
      if (wordmark && wordmark.getAttribute('aria-label') !== g.brandName) {
        wordmark.setAttribute('aria-label', g.brandName);
        wordmark.innerHTML = Array.from(g.brandName).map(function (ch) {
          return '<span class="wm">' + esc(ch) + '</span>';
        }).join('');
      }
      var legal = document.querySelector('.site-footer .legal');
      if (legal) {
        var yearEl = legal.querySelector('.year');
        if (yearEl && yearEl.nextSibling && yearEl.nextSibling.nodeType === 3) {
          yearEl.nextSibling.nodeValue = ' ' + g.brandName + '\n        ';
        }
      }
    }

    if (g.nav) {
      var setAllText = function (sel, txt) {
        if (!txt) return;
        Array.prototype.slice.call(document.querySelectorAll(sel)).forEach(function (el) {
          if (el.textContent !== txt) el.textContent = txt;
        });
      };
      setAllText('.site-header .nav-pill a[href="index.html"], #mobile-nav a[href="index.html"]', g.nav.home);
      setAllText('.site-header .nav-pill a[href="games.html"], #mobile-nav a[href="games.html"]', g.nav.games);
      setAllText('.site-header .nav-pill a[href="films.html"], #mobile-nav a[href="films.html"]', g.nav.films);
      setAllText('.site-header .nav-pill a[href="news.html"], #mobile-nav a[href="news.html"]', g.nav.news);
      setAllText('.site-header .studio__toggle > span', g.nav.studio);
      setAllText('.site-header .studio__menu a[href="profile.html"], #mobile-nav a[href="profile.html"]', g.nav.profile);
      setAllText('.site-header .studio__menu a[href="people.html"], #mobile-nav a[href="people.html"]', g.nav.people);
      setAllText('.site-header .contact-btn, #mobile-nav .mobile-contact', g.nav.contact);
    }

    if (g.pageHeaders) {
      if (document.querySelector('.hero-banner') && !document.body.classList.contains('theme-game-detail')) {
        if (g.pageHeaders.homeTitle) document.title = g.pageHeaders.homeTitle;
      }
      if (document.querySelector('.games-showcase') && g.pageHeaders.gamesSubtitle) {
        if (setTtText(document.querySelector('.page-subtitle .tt'), g.pageHeaders.gamesSubtitle)) changed = true;
      }
      if (document.querySelector('.theme-films .project-grid') && g.pageHeaders.filmsSubtitle) {
        if (setTtText(document.querySelector('.page-subtitle .tt'), g.pageHeaders.filmsSubtitle)) changed = true;
      }
      if (document.body.classList.contains('theme-news') && !document.body.classList.contains('theme-article') && g.pageHeaders.newsSubtitle) {
        if (setTtText(document.querySelector('.page-subtitle .tt'), g.pageHeaders.newsSubtitle)) changed = true;
      }
      if (document.querySelector('.people-grid') && g.pageHeaders.peopleTitle) {
        if (setTtText(document.querySelector('.page-title .tt'), g.pageHeaders.peopleTitle)) changed = true;
      }
    }

    if (g.footer) {
      var ft = g.footer;
      var footerEl = document.querySelector('.site-footer');
      if (footerEl) {
        var headings = footerEl.querySelectorAll('.footer-h');
        if (headings[0] && ft.contactHeading) headings[0].textContent = ft.contactHeading;
        if (headings[1] && ft.newsletterHeading) headings[1].textContent = ft.newsletterHeading;
        if (headings[2] && ft.socialHeading) headings[2].textContent = ft.socialHeading;

        var mailLink = footerEl.querySelector('a[href^="mailto:"]');
        if (mailLink && ft.email) {
          mailLink.setAttribute('href', 'mailto:' + ft.email);
          mailLink.textContent = ft.email;
        }
        var nlInput = footerEl.querySelector('.newsletter input[type="email"]');
        if (nlInput && ft.newsletterPlaceholder) nlInput.setAttribute('placeholder', ft.newsletterPlaceholder);
        var nlBtn = footerEl.querySelector('.newsletter button[type="submit"]');
        if (nlBtn && ft.newsletterBtn) nlBtn.textContent = ft.newsletterBtn;

        var setSocial = function (label, url) {
          if (!url) return;
          var a = footerEl.querySelector('.social a[aria-label="' + label + '"]');
          if (a) a.setAttribute('href', url);
        };
        setSocial('小红书', ft.xiaohongshuUrl);
        setSocial('抖音', ft.douyinUrl);
        setSocial('微信视频号', ft.weixinUrl);

        var legalLink = footerEl.querySelector('.legal a[href="#legal"]');
        if (legalLink && ft.legalText) legalLink.textContent = ft.legalText;

        var linksUl = footerEl.querySelector('.legal__links') || footerEl.querySelector('.legal ul');
        if (linksUl) {
          var syncBeianLink = function (cls, text, url) {
            var existing = linksUl.querySelector('a.' + cls);
            var cleanText = String(text || '').trim();
            if (!cleanText) {
              if (existing && existing.parentElement) existing.parentElement.remove();
              return;
            }
            if (!existing) {
              var li = document.createElement('li');
              existing = document.createElement('a');
              existing.className = cls;
              existing.target = '_blank';
              existing.rel = 'noopener noreferrer';
              li.appendChild(existing);
              linksUl.appendChild(li);
            }
            existing.textContent = cleanText;
            existing.href = String(url || '').trim() || (cls === 'legal__icp' ? 'https://beian.miit.gov.cn/' : 'https://beian.mps.gov.cn/');
          };
          if (ft.icpNumber !== undefined) {
            syncBeianLink('legal__icp', ft.icpNumber, ft.icpUrl || 'https://beian.miit.gov.cn/');
          }
          if (ft.psbNumber !== undefined) {
            syncBeianLink('legal__psb', ft.psbNumber, ft.psbUrl || 'https://beian.mps.gov.cn/');
          }
        }
      }

      window.__PLAYTAFA_LEGAL_DOCS__ = {
        email: ft.email || 'wanzhuantianmei@gmail.com',
        privacy: {
          title: ft.privacyTitle || '隐私政策',
          updatedAt: ft.privacyUpdatedAt || '2026 年 12 月',
          content: ft.privacyContent || ''
        },
        legal: {
          title: ft.legalTitle || ft.legalText || '法律声明',
          updatedAt: ft.legalUpdatedAt || '2026 年 12 月',
          content: ft.legalContent || ''
        }
      };
      if (window.PlayTAFA && typeof window.PlayTAFA.refreshLegalModal === 'function') {
        window.PlayTAFA.refreshLegalModal();
      }
    }

    return changed;
  }

  /* ---------------- 首页：首屏轮播 + 主打游戏区 + 全部图文视频模块 ---------------- */
  function hydrateHome(data) {
    if (!data) return;

    var h = data.siteContent && data.siteContent.home;
    var rawVis = (h && h.visibility && typeof h.visibility === 'object') ? h.visibility : {};
    var vis = {
      hero: rawVis.hero !== false,
      intro: rawVis.intro !== false,
      systems: rawVis.systems !== false,
      prototype: rawVis.prototype !== false,
      projects: rawVis.projects !== false,
      exhibitions: rawVis.exhibitions !== false,
      partners: rawVis.partners !== false
    };

    function setBlockVisible(selector, visible) {
      Array.prototype.slice.call(document.querySelectorAll(selector)).forEach(function (el) {
        el.hidden = !visible;
        el.classList.toggle('is-home-hidden', !visible);
        if (!visible) {
          Array.prototype.slice.call(el.querySelectorAll('video')).forEach(function (v) {
            try { v.pause(); } catch (_) {}
          });
        }
      });
    }

    var heroBanner = document.querySelector('.hero-banner');
    if (heroBanner) {
      setBlockVisible('[data-home-block="hero"]', vis.hero);
      document.body.classList.toggle('has-hero-banner', vis.hero);
      if (!vis.hero) {
        var siteHeader = document.querySelector('.site-header');
        if (siteHeader) siteHeader.classList.remove('is-over-hero');
      }
    }
    if (heroBanner && vis.hero) {
      var heroGames = (Array.isArray(data.games) ? data.games : [])
        .filter(function (g) { return g.featuredInHero; })
        .map(function (g) { return { kind: 'game', item: g }; });
      var heroFilms = (Array.isArray(data.films) ? data.films : [])
        .filter(function (f) { return f.featuredInHero; })
        .map(function (f) { return { kind: 'film', item: f }; });
      var heroEntries = heroGames.concat(heroFilms);
      if (!heroEntries.length) {
        if (Array.isArray(data.games) && data.games.length) {
          heroEntries = data.games.slice(0, 4).map(function (g) { return { kind: 'game', item: g }; });
        } else if (Array.isArray(data.films) && data.films.length) {
          heroEntries = data.films.slice(0, 4).map(function (f) { return { kind: 'film', item: f }; });
        }
      }

      var slidesWrap = heroBanner.querySelector('.hero-slides');
      var dotsWrap = heroBanner.querySelector('.hero-dots');
      var counter = heroBanner.querySelector('.hero-counter');

      if (slidesWrap && dotsWrap && heroEntries.length) {
        slidesWrap.innerHTML = heroEntries.map(function (entry, idx) {
          var isFirst = idx === 0;
          var isFilm = entry.kind === 'film';
          var it = entry.item;
          var titleTag = isFirst ? 'h1' : 'h2';
          var fallbackImg = it.poster || it.heroImg || '';
          var autoAttr = document.body.classList.contains('is-preloading') ? '' : ' autoplay';
          var posterImgHtml = fallbackImg
            ? '<img class="hero-poster" src="' + esc(fallbackImg) + '" alt="" aria-hidden="true" />'
            : '';
          var antiHijackAttrs = ' muted loop playsinline webkit-playsinline x5-playsinline="true" x5-video-player-type="h5-page" disablepictureinpicture disableremoteplayback controlslist="nodownload nofullscreen noremoteplayback" aria-hidden="true" tabindex="-1"';
          var mediaHtml = it.video
            ? (posterImgHtml + '<canvas class="hero-canvas" aria-hidden="true"></canvas>' + (isFirst
                ? '<video class="hero-video-src" src="' + esc(it.video) + '"' + autoAttr + antiHijackAttrs + ' preload="auto"></video>'
                : '<video class="hero-video-src" data-src="' + esc(it.video) + '"' + antiHijackAttrs + ' preload="none"></video>'))
            : (fallbackImg ? '<img class="hero-poster" src="' + esc(fallbackImg) + '" alt="' + esc(it.title) + '" />' : '');
          var enSpan = it.en ? '<span class="hero-sub-en">' + esc(it.en) + '</span>' : '';
          var defaultTag = isFilm
            ? ((Array.isArray(it.tags) && it.tags[0]) ? '动态影像 · ' + it.tags[0] : '动态影像')
            : (it.genre || 'PlayTAFA 作品');
          var descText = it.heroDesc || (isFilm ? it.desc : it.tagline) || '';
          var ctaHref = isFilm
            ? ('films.html#film-' + encodeURIComponent(it.id))
            : ('game.html?id=' + encodeURIComponent(it.id));
          var ctaText = it.heroCtaText || (isFilm ? '观看影片' : '进入游戏详情');
          var ghostHref = it.heroGhostHref || (isFilm ? 'films.html' : 'games.html');
          var ghostText = it.heroGhostText || (isFilm ? '全部影片' : '全部游戏');
          return (
            '<article class="hero-slide' + (isFirst ? ' is-active' : '') + '" data-index="' + idx + '" data-kind="' + entry.kind + '">' +
              mediaHtml +
              '<div class="hero-scrim"></div>' +
              '<div class="hero-inner">' +
                '<span class="hero-tag">' + esc(it.heroTag || defaultTag) + '</span>' +
                '<' + titleTag + ' class="hero-title">' + esc(it.title) + enSpan + '</' + titleTag + '>' +
                '<p class="hero-desc">' + esc(descText) + '</p>' +
                '<div class="hero-actions">' +
                  '<a class="hero-cta" href="' + ctaHref + '">' +
                    '<span class="hero-cta__icon" aria-hidden="true">' +
                      '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
                    '</span>' +
                    '<span>' + esc(ctaText) + '</span>' +
                  '</a>' +
                  '<a class="hero-ghost" href="' + esc(ghostHref) + '">' + esc(ghostText) + '</a>' +
                '</div>' +
              '</div>' +
            '</article>'
          );
        }).join('');

        dotsWrap.innerHTML = heroEntries.map(function (entry, idx) {
          var active = idx === 0;
          var labelKind = entry.kind === 'film' ? '影片' : '游戏';
          return '<button type="button" class="hero-dot' + (active ? ' is-active' : '') + '" role="tab" aria-selected="' + active + '" aria-label="第 ' + (idx + 1) + ' 项' + labelKind + '：' + esc(entry.item.title) + '"><span></span></button>';
        }).join('');

        if (counter) {
          var totalStr = heroEntries.length < 10 ? '0' + heroEntries.length : String(heroEntries.length);
          counter.textContent = '01 / ' + totalStr;
        }
      }
    }

    var homeGamesSection = document.getElementById('games');
    if (homeGamesSection && Array.isArray(data.games) && data.games.length) {
      var featured = data.games.find(function (g) { return g.featuredOnHome; }) || data.games[0];
      if (featured) {
        var noteEl = homeGamesSection.querySelector('.home-game-note');
        var linkEl = homeGamesSection.querySelector('.home-game-link');
        var cardLink = homeGamesSection.querySelector('.card--link');
        var stillsWrap = homeGamesSection.querySelector('.home-game-stills');
        var href = 'game.html?id=' + encodeURIComponent(featured.id);

        if (noteEl && featured.homeNote) noteEl.textContent = featured.homeNote;
        if (linkEl) {
          linkEl.href = href;
          linkEl.textContent = '查看《' + featured.title + '》详情 →';
        }
        if (cardLink) {
          cardLink.href = href;
          var vid = cardLink.querySelector('video');
          if (vid && featured.video) {
            setVideoSrc(vid, featured.video, featured.poster);
          }
          setTtText(cardLink.querySelector('.card__text h3'), featured.displayTitle || featured.title);
          setTtText(cardLink.querySelector('.card__text p'), featured.homeSubtitle || featured.tagline || '');
        }
        if (stillsWrap) {
          var stills = (featured.homeStills && featured.homeStills.length)
            ? featured.homeStills
            : (featured.screenshots || []).slice(0, 2).map(function (s) {
                return { src: s.src, alt: s.cap || featured.title, cap: s.cap || '' };
              });
          if (stills.length) {
            stillsWrap.innerHTML = stills.map(function (st) {
              return (
                '<a class="home-still" href="' + href + '" data-cursor="light">' +
                  '<img class="fade-img" src="' + esc(st.src) + '" alt="' + esc(st.alt || featured.title) + '" />' +
                  '<span class="home-still__cap">' + esc(st.cap || '') + '</span>' +
                '</a>'
              );
            }).join('');
          }
        }
      }
    }

    setBlockVisible('[data-home-block="intro"]', vis.intro);
    setBlockVisible('[data-home-block="systems"]', vis.systems);
    setBlockVisible('[data-home-block="intro-3-col"]', vis.intro || vis.systems);
    setBlockVisible('[data-home-block="intro-3-inner"]', vis.intro);
    setBlockVisible('[data-home-block="prototype"]', vis.prototype);
    setBlockVisible('[data-home-block="projects"]', vis.projects);
    setBlockVisible('[data-home-block="exhibitions"]', vis.exhibitions);
    setBlockVisible('[data-home-block="partners"]', vis.partners);
    var hasTransition = h && h.transitionHeading != null ? Boolean(String(h.transitionHeading).trim()) : true;
    setBlockVisible('[data-home-block="exhibitions-transition"]', vis.exhibitions && hasTransition);
    var anyBodySection = vis.intro || vis.systems || vis.prototype || vis.projects || vis.exhibitions || vis.partners;
    setBlockVisible('.page-content', anyBodySection);

    if (!h) return;

    if (h.intro) {
      Array.prototype.slice.call(document.querySelectorAll('[data-home-section="intro-1"]')).forEach(function (el) {
        setTtText(el, h.intro.line1);
      });
      Array.prototype.slice.call(document.querySelectorAll('[data-home-section="intro-2"]')).forEach(function (el) {
        setTtText(el, h.intro.line2);
      });
      Array.prototype.slice.call(document.querySelectorAll('[data-home-section="intro-3"]')).forEach(function (el) {
        setTtText(el, h.intro.line3);
      });
    }

    function resolveCardSource(item) {
      if (!item || !item.sourceType || !item.sourceId) return null;
      if (item.sourceType === 'game' && Array.isArray(data.games)) {
        var g = data.games.find(function (x) { return x.id === item.sourceId; });
        if (g) {
          return {
            href: 'game.html?id=' + encodeURIComponent(g.id),
            title: g.displayTitle || g.title || '',
            desc: g.tagline || g.homeSubtitle || '',
            video: g.video || '',
            poster: g.poster || g.heroImg || ''
          };
        }
      }
      if (item.sourceType === 'film' && Array.isArray(data.films)) {
        var f = data.films.find(function (x) { return x.id === item.sourceId; });
        if (f) {
          return {
            href: 'films.html#film-' + encodeURIComponent(f.id),
            title: f.title || '',
            desc: f.desc || '',
            video: f.video || '',
            poster: f.poster || ''
          };
        }
      }
      return null;
    }

    var sysWrap = document.querySelector('[data-home-section="systems"]');
    if (sysWrap && Array.isArray(h.systems) && h.systems.length) {
      sysWrap.innerHTML = h.systems.map(function (s) {
        var linked = resolveCardSource(s);
        var title = s.title || (linked ? linked.title : '');
        var desc = s.desc || (linked ? linked.desc : '');
        var video = s.video || (linked ? linked.video : '');
        var poster = s.poster || (linked ? linked.poster : '');
        var posterAttr = poster ? ' poster="' + esc(poster) + '"' : '';
        var mediaHtml = video
          ? '<video data-src="' + esc(video) + '"' + posterAttr + ' playsinline webkit-playsinline x5-playsinline="true" x5-video-player-type="h5-page" disablepictureinpicture disableremoteplayback controlslist="nodownload nofullscreen noremoteplayback" muted loop preload="none" aria-hidden="true" tabindex="-1"></video><div class="card__scrim"></div>'
          : (poster ? '<img class="fade-img" src="' + esc(poster) + '" alt="' + esc(title) + '" style="width:100%;height:100%;object-fit:cover;" /><div class="card__scrim"></div>' : '');
        var innerHtml =
          mediaHtml +
          '<div class="card__text">' +
            '<h3 class="tt" data-text="' + esc(title) + '"></h3>' +
            (desc ? '<p class="tt" data-speed="2" data-text="' + esc(desc) + '"></p>' : '') +
          '</div>';
        if (linked && linked.href) {
          return '<a class="card card--link" href="' + linked.href + '" data-cursor="light">' + innerHtml + '</a>';
        }
        return '<article class="card">' + innerHtml + '</article>';
      }).join('');
    }

    if (h.prototypeSection && homeGamesSection) {
      setTtText(homeGamesSection.querySelector('[data-home-section="proto-heading"]'), h.prototypeSection.heading);
      var extraWrap = homeGamesSection.querySelector('[data-home-section="proto-extra-video"]');
      if (extraWrap) {
        if (h.prototypeSection.extraVideo) {
          extraWrap.hidden = false;
          var extraVid = extraWrap.querySelector('video');
          if (extraVid) setVideoSrc(extraVid, h.prototypeSection.extraVideo);
        } else {
          extraWrap.hidden = true;
        }
      }
    }

    if (h.projectsSection) {
      setTtText(document.querySelector('[data-home-section="projects-heading"]'), h.projectsSection.heading);
      var projWrap = document.querySelector('[data-home-section="projects"]');
      if (projWrap && Array.isArray(h.projectsSection.items) && h.projectsSection.items.length) {
        projWrap.innerHTML = h.projectsSection.items.map(function (it) {
          var linked = resolveCardSource(it);
          var title = it.title || (linked ? linked.title : '');
          var video = it.video || (linked ? linked.video : '');
          var poster = it.poster || (linked ? linked.poster : '');
          var posterAttr = poster ? ' poster="' + esc(poster) + '"' : '';
          var mediaHtml = video
            ? '<video data-src="' + esc(video) + '"' + posterAttr + ' playsinline webkit-playsinline x5-playsinline="true" x5-video-player-type="h5-page" disablepictureinpicture disableremoteplayback controlslist="nodownload nofullscreen noremoteplayback" muted loop preload="none" aria-hidden="true" tabindex="-1"></video><div class="card__scrim"></div>'
            : ((linked && linked.poster) ? '<img class="fade-img" src="' + esc(linked.poster) + '" alt="' + esc(title) + '" style="width:100%;height:100%;object-fit:cover;" /><div class="card__scrim"></div>' : '');
          var innerHtml =
            mediaHtml +
            '<div class="card__text">' +
              '<h3 class="tt" data-text="' + esc(title) + '"></h3>' +
            '</div>';
          if (linked && linked.href) {
            return '<a id="' + esc(it.id || '') + '" class="card card--link" href="' + linked.href + '" data-cursor="light">' + innerHtml + '</a>';
          }
          return '<article id="' + esc(it.id || '') + '" class="card">' + innerHtml + '</article>';
        }).join('');
      }
    }

    if (h.transitionHeading != null) {
      setTtText(document.querySelector('[data-home-section="transition"]'), h.transitionHeading);
    }

    if (h.exhibitions) {
      var exhSec = document.getElementById('exhibitions');
      if (exhSec) {
        setTtText(exhSec.querySelector('.h1.tt'), h.exhibitions.heading);
        setTtText(exhSec.querySelector('.h3.tt'), h.exhibitions.subheading);
        var exhVid = exhSec.querySelector('.media video');
        if (exhVid && h.exhibitions.video) setVideoSrc(exhVid, h.exhibitions.video);
      }
    }

    if (h.partners) {
      var pSec = document.getElementById('people');
      if (pSec) {
        setTtText(pSec.querySelector('.h1.tt'), h.partners.heading);
        var pList = pSec.querySelector('.list');
        if (pList && Array.isArray(h.partners.items) && h.partners.items.length) {
          pList.innerHTML = h.partners.items.map(function (pt) {
            var href = String(pt.href || '').trim();
            var label = '<span class="tt" data-text="' + esc(pt.name || '') + '"></span>';
            if (!href || href === '#') {
              return '<li><span class="tag">' + label + '</span></li>';
            }
            var extAttr = /^https?:\/\//i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '';
            return '<li><a class="tag" href="' + esc(href) + '"' + extAttr + '>' + label + '</a></li>';
          }).join('');
        }
      }
    }
  }

  /* ---------------- 工作室简介页：profile.html ---------------- */
  function hydrateProfile(data) {
    var wrap = document.querySelector('.content-blocks');
    var pr = data && data.siteContent && data.siteContent.profile;
    if (!wrap || !pr) return false;

    var titleText = pr.title || (data.siteContent.global && data.siteContent.global.pageHeaders && data.siteContent.global.pageHeaders.profileTitle);
    if (titleText) {
      setTtText(document.querySelector('.page-title .tt'), titleText);
    }

    if (Array.isArray(pr.blocks)) {
      wrap.innerHTML = pr.blocks.map(function (b) {
        var span = esc(b.span || 'cb-span-8-c3');
        if (b.type === 'text') {
          var paras = String(b.text || '').split(/\r?\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
          return '<div class="cb-text ' + span + '">' + paras.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>';
        }
        if (b.type === 'jumbo') {
          return '<div class="cb-jumbo ' + span + '"><p class="tt" data-text="' + esc(b.text || '') + '"></p></div>';
        }
        if (b.type === 'image') {
          return '<div class="cb-media cb-media--photo ' + span + '"><img class="fade-img" src="' + esc(b.src || '') + '" alt="' + esc(b.alt || '') + '" /></div>';
        }
        if (b.type === 'video') {
          return '<div class="cb-media ' + span + '"><video data-src="' + esc(b.src || '') + '" playsinline muted loop preload="none"></video></div>';
        }
        return '';
      }).join('');
    }
    return true;
  }

  /* ---------------- 同步动态筛选标签到 games.html / films.html ---------------- */
  function hydrateFilterList(listId, options) {
    var ul = document.getElementById(listId);
    if (!ul || !Array.isArray(options) || !options.length) return;
    ul.innerHTML = options.map(function (opt) {
      return '<li><button type="button" data-value="' + esc(opt.value) + '">' + esc(opt.label) + '</button></li>';
    }).join('');
  }

  /* ---------------- 游戏列表页：games.html ---------------- */
  function hydrateGamesList(data) {
    var showcase = document.querySelector('.games-showcase');
    if (!showcase || !data || !Array.isArray(data.games)) return;

    if (data.taxonomies) {
      hydrateFilterList('filter-theme', data.taxonomies.gameThemes);
      hydrateFilterList('filter-format', data.taxonomies.gameFormats);
    }

    var emptyEl = showcase.querySelector('.games-empty');
    var bandsHtml = data.games.map(function (g) {
      var themes = (g.themes || []).join(',');
      var formats = (g.formats || []).join(',');
      var imgSrc = g.heroImg || g.coverImg || g.poster || '';
      var displayTitle = g.en ? (g.title + ' · ' + g.en) : (g.displayTitle || g.title);
      var genreTxt = g.listMeta || g.genre || '';
      var yearTxt = g.year || '';
      return (
        '<article id="' + esc(g.id) + '" class="game-band" data-tile data-theme="' + esc(themes) + '" data-format="' + esc(formats) + '" data-cursor="light">' +
          '<div class="game-band__media" aria-hidden="true">' +
            (imgSrc ? '<img class="fade-img" src="' + esc(imgSrc) + '" alt="' + esc(g.title) + '宣传主视觉" />' : '') +
          '</div>' +
          '<div class="game-band__scrim" aria-hidden="true"></div>' +
          '<a class="game-band__cta" href="game.html?id=' + encodeURIComponent(g.id) + '">' +
            '<div class="game-band__content">' +
              '<span class="game-band__pill">' +
                '<h2 class="game-band__title">' + esc(displayTitle) + '</h2>' +
                '<svg class="game-band__arrow" width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
              '</span>' +
              '<div class="game-band__meta">' +
                (genreTxt ? '<span>' + esc(genreTxt) + '</span>' : '') +
                (genreTxt && yearTxt ? '<span class="game-band__sep" aria-hidden="true">·</span>' : '') +
                (yearTxt ? '<span class="game-band__year">' + esc(yearTxt) + '</span>' : '') +
              '</div>' +
            '</div>' +
          '</a>' +
        '</article>'
      );
    }).join('');

    Array.prototype.slice.call(showcase.querySelectorAll('.game-band')).forEach(function (el) { el.remove(); });
    if (emptyEl) {
      emptyEl.insertAdjacentHTML('beforebegin', bandsHtml);
    } else {
      showcase.innerHTML = bandsHtml;
    }
  }

  /* ---------------- 影片列表页：films.html ---------------- */
  function hydrateFilmsList(data) {
    var grid = document.querySelector('.theme-films .project-grid');
    if (!grid || !data || !Array.isArray(data.films)) return;

    if (data.taxonomies) {
      hydrateFilterList('film-theme', data.taxonomies.filmThemes);
      hydrateFilterList('film-format', data.taxonomies.filmFormats);
    }

    grid.innerHTML = data.films.map(function (f) {
      var themes = (f.themes || []).join(',');
      var formats = (f.formats || []).join(',');
      var spanClass = f.span || 'tile-span-3';
      var tagsHtml = (f.tags || []).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('');
      return (
        '<article id="film-' + esc(f.id) + '" class="tile ' + esc(spanClass) + '" data-tile data-theme="' + esc(themes) + '" data-format="' + esc(formats) + '">' +
          '<div class="tile-media">' +
            '<video data-src="' + esc(f.video) + '"' + (f.poster ? ' poster="' + esc(f.poster) + '"' : '') + ' playsinline muted loop preload="none"></video>' +
          '</div>' +
          '<div class="tile-meta">' +
            '<h2 class="tile-title"><span class="tt" data-text="' + esc(f.title) + '"></span></h2>' +
            '<p class="tile-desc"><span class="tt" data-speed="2" data-text="' + esc(f.desc || '') + '"></span></p>' +
            '<div class="tile-tags">' + tagsHtml + '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    if (window.location.hash && window.location.hash.indexOf('#film-') === 0) {
      var targetId = decodeURIComponent(window.location.hash.slice(1));
      var targetTile = document.getElementById(targetId);
      if (targetTile) {
        setTimeout(function () {
          targetTile.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 120);
      }
    }
  }

  /* ---------------- 团队成员页：people.html（严格同步后台保存的顺序：支持首字母排序与自主调整排序） ---------------- */
  function hydratePeopleList(data) {
    var grid = document.querySelector('.people-grid');
    if (!grid || !data || !Array.isArray(data.people)) return;

    grid.innerHTML = data.people.map(function (p) {
      return (
        '<a class="person-card" href="person.html?id=' + encodeURIComponent(p.id) + '">' +
          '<div class="person-avatar"><img class="fade-img" src="' + esc(p.avatar) + '" alt="' + esc(p.name) + '" /></div>' +
          '<div class="person-name">' + esc(p.name) + '</div>' +
          '<div class="person-meta"><p>' + esc(p.role || '') + '</p></div>' +
        '</a>'
      );
    }).join('');
  }

  /* ---------------- 全站节日氛围与彩蛋（按需加载 seasonal.js，关闭时零负担） ---------------- */
  function hydrateFestivals(data) {
    var fest = data && data.siteContent && data.siteContent.festivals;
    window.__PLAYTAFA_FESTIVALS__ = fest || { activeFestival: 'none' };
    if (window.PlaytafaSeasonal && typeof window.PlaytafaSeasonal.apply === 'function') {
      window.PlaytafaSeasonal.apply(window.__PLAYTAFA_FESTIVALS__);
      return;
    }
    if (!fest || !fest.activeFestival || fest.activeFestival === 'none') return;
    if (document.getElementById('pt-seasonal-script')) return;
    var s = document.createElement('script');
    s.id = 'pt-seasonal-script';
    s.src = 'seasonal.js?v=16';
    s.async = true;
    document.body.appendChild(s);
  }

  function finishHydrationReveal() {
    document.documentElement.classList.remove('pt-hydrating');
  }

  function applyStudioData(data) {
    if (!data) {
      finishHydrationReveal();
      return;
    }
    var changed = hydrateGlobal(data);
    if (document.querySelector('.hero-banner') && !document.body.classList.contains('theme-game-detail')) {
      hydrateHome(data);
      changed = true;
    }
    if (document.querySelector('.games-showcase')) {
      hydrateGamesList(data);
      changed = true;
    }
    if (document.querySelector('.theme-films .project-grid')) {
      hydrateFilmsList(data);
      changed = true;
    }
    if (document.querySelector('.people-grid')) {
      hydratePeopleList(data);
      changed = true;
    }
    if (document.querySelector('.content-blocks')) {
      if (hydrateProfile(data)) changed = true;
    }
    finishHydrationReveal();
    if (changed) notifyRefresh();
    hydrateFestivals(data);
  }

  function autoHydratePage() {
    var sync = getSyncData();
    if (sync) {
      applyStudioData(sync);
      return;
    }
    // 静态部署或无服务端内联数据时异步拉取，同时提供 1.5s 兜底释放避免极端弱网白屏
    var revealTimer = setTimeout(finishHydrationReveal, 1500);
    loadStudioData().then(function (data) {
      clearTimeout(revealTimer);
      applyStudioData(data);
    });
  }

  window.PlayTAFAStore = {
    load: loadStudioData,
    getSync: getSyncData,
    notifyRefresh: notifyRefresh
  };

  // site-data.js 位于 <body> 底部且在 main.js 之前；若有服务端首帧注入数据，立即同步水合零闪烁
  if (getSyncData() && document.body) {
    autoHydratePage();
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoHydratePage);
  } else {
    autoHydratePage();
  }

  /* ---------------- 轻量级无 Cookie 停留时长与在线心跳信标 ---------------- */
  (function initTrafficBeacon() {
    if (window.location.protocol === 'file:' || window.__PT_BEACON_INIT__) return;
    window.__PT_BEACON_INIT__ = 1;
    var activeSince = document.hidden ? 0 : Date.now();
    var pagePath = (window.location.pathname || '/index.html') + (window.location.search || '');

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
})();
