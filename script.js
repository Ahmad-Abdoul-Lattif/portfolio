/* Portfolio · Ahmad Abdoul Latif SAWADOGO
   Vanilla JS, aucun style ni gestionnaire inline (compatible CSP stricte). */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  /* ---------- Langue ---------- */

  var STORAGE_KEY = 'portfolio-lang';
  var SUPPORTED = ['fr', 'en'];

  function readStoredLang() {
    try {
      var value = window.localStorage.getItem(STORAGE_KEY);
      return SUPPORTED.indexOf(value) !== -1 ? value : null;
    } catch (e) {
      return null;
    }
  }

  function storeLang(lang) {
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch (e) { /* stockage indisponible : on ignore */ }
  }

  function browserLang() {
    var list = (navigator.languages && navigator.languages.length)
      ? navigator.languages
      : [navigator.language || ''];
    for (var i = 0; i < list.length; i++) {
      var code = String(list[i]).slice(0, 2).toLowerCase();
      if (SUPPORTED.indexOf(code) !== -1) return code;
    }
    return 'en';
  }

  // Chaque page se déclare via <body data-page="..."> ("home" pour index.html, "method" pour methode.html).
  var page = document.body ? document.body.getAttribute('data-page') : null;

  function applyLang(lang) {
    root.lang = lang;

    // Titre et description : chaque page porte ses propres traductions (data-fr / data-en dans son <head>).
    // On ne touche à rien sur une page qui ne se déclare pas, pour ne jamais écraser ses métadonnées.
    if (page) {
      var title = document.querySelector('head > title');
      if (title && title.dataset[lang]) document.title = title.dataset[lang];

      document.querySelectorAll('head > meta[data-fr][data-en]').forEach(function (meta) {
        meta.setAttribute('content', meta.dataset[lang]);
      });
    }

    var ogLocale = document.querySelector('meta[property="og:locale"]');
    var ogAlt = document.querySelector('meta[property="og:locale:alternate"]');
    if (ogLocale) ogLocale.setAttribute('content', lang === 'fr' ? 'fr_FR' : 'en_US');
    if (ogAlt) ogAlt.setAttribute('content', lang === 'fr' ? 'en_US' : 'fr_FR');

    document.querySelectorAll('[data-aria-fr][data-aria-en]').forEach(function (el) {
      el.setAttribute('aria-label', el.getAttribute('data-aria-' + lang));
    });
    document.querySelectorAll('img[data-alt-fr][data-alt-en]').forEach(function (img) {
      img.setAttribute('alt', img.getAttribute('data-alt-' + lang));
    });
  }

  var currentLang = readStoredLang() || browserLang();
  applyLang(currentLang);

  var langBtn = document.getElementById('lang-btn');
  if (langBtn) {
    langBtn.addEventListener('click', function () {
      currentLang = currentLang === 'fr' ? 'en' : 'fr';
      applyLang(currentLang);
      storeLang(currentLang);
    });
  }

  /* ---------- Heure de Ouagadougou (GMT, sans heure d'été) ---------- */

  var clock = document.getElementById('clock');
  if (clock) {
    var options = { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' };
    var formatter;
    try {
      options.timeZone = 'Africa/Ouagadougou';
      formatter = new Intl.DateTimeFormat('en-GB', options);
    } catch (e) {
      options.timeZone = 'UTC';
      formatter = new Intl.DateTimeFormat('en-GB', options);
    }

    var tick = function () {
      var now = new Date();
      clock.textContent = formatter.format(now);
      clock.setAttribute('datetime', now.toISOString());
      window.setTimeout(tick, 1000 - now.getMilliseconds() + 5);
    };
    tick();
  }

  /* ---------- Photo absente : on la retire proprement ---------- */

  var portrait = document.getElementById('portrait');
  var hero = document.querySelector('.hero');
  if (portrait) {
    var img = portrait.querySelector('img');
    var hidePortrait = function () {
      portrait.hidden = true;
      if (hero) hero.classList.add('no-photo');
    };
    if (!img || (img.complete && img.naturalWidth === 0)) {
      hidePortrait();
    } else {
      img.addEventListener('error', hidePortrait, { once: true });
    }
  }

  /* ---------- Menu mobile ---------- */

  var nav = document.querySelector('.nav');
  var menuBtn = document.querySelector('.menu-btn');

  function setMenu(open) {
    if (!nav || !menuBtn) return;
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  if (nav && menuBtn) {
    menuBtn.addEventListener('click', function () {
      setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
    });
    nav.querySelectorAll('.nav-list a').forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setMenu(false);
        menuBtn.focus();
      }
    });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('is-open') && !nav.contains(e.target)) setMenu(false);
    });
    window.matchMedia('(min-width: 64rem)').addEventListener('change', function (mq) {
      if (mq.matches) setMenu(false);
    });
  }

  /* ---------- Lien actif (IntersectionObserver), uniquement sur l'accueil ----------
     Sur les autres pages, le lien actif est fixé dans le HTML (aria-current="page"). */

  var links = page === 'home'
    ? Array.prototype.slice.call(document.querySelectorAll('.nav-list a[href^="#"]'))
    : [];

  function setActive(id) {
    links.forEach(function (a) {
      if (id && a.getAttribute('href') === '#' + id) {
        a.setAttribute('aria-current', 'location');
      } else {
        a.removeAttribute('aria-current');
      }
    });
  }

  if ('IntersectionObserver' in window && links.length) {
    var watched = Array.prototype.slice.call(document.querySelectorAll('main > section[id]'));
    var footer = document.getElementById('footer');

    // Une bande fine au tiers haut de l'écran : la section qui la traverse est la section courante.
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        setActive(el.id === 'top' ? null : (el.getAttribute('data-nav') || el.id));
      });
    }, { rootMargin: '-35% 0px -60% 0px', threshold: 0 });

    watched.forEach(function (s) { sectionObserver.observe(s); });

    // En bas de page, la section Contact peut ne jamais atteindre la bande : le pied de page la force.
    if (footer) {
      new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) setActive('contact');
      }, { threshold: 0.6 }).observe(footer);
    }
  }

  /* ---------- Ancre vers un projet fermé : on l'ouvre ---------- */

  function openTargetDetails() {
    var id = window.location.hash.slice(1);
    if (!id) return;
    var target = document.getElementById(id);
    if (target && target.tagName === 'DETAILS') target.open = true;
  }
  window.addEventListener('hashchange', openTargetDetails);
  openTargetDetails();
})();
