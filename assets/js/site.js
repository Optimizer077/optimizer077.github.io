/* Shared site behaviour: mobile nav,
   news "show all", live GitHub stars, figure lightbox and BibTeX copy. Nothing here animates. */
(function () {
  'use strict';

  /* ---------- Mobile nav ---------- */
  var navBtn = document.getElementById('nav-toggle');
  if (navBtn) {
    var setNav = function (open) {
      document.body.classList.toggle('nav-open', open);
      navBtn.setAttribute('aria-expanded', String(open));
      navBtn.innerHTML = open ? '&#10005;' : '&#9776;';
    };
    navBtn.addEventListener('click', function () {
      setNav(!document.body.classList.contains('nav-open'));
    });
    document.querySelectorAll('.site-header nav a').forEach(function (a) {
      a.addEventListener('click', function () { setNav(false); });
    });
  }


  /* ---------- Bio "more about me" (phones only; CSS hides the button elsewhere) ---------- */
  var bioBtn = document.getElementById('bio-toggle');
  if (bioBtn) {
    bioBtn.addEventListener('click', function () {
      var open = bioBtn.parentElement.classList.toggle('is-open');
      bioBtn.setAttribute('aria-expanded', String(open));
      bioBtn.textContent = open ? 'Show less ↑' : 'More about me ↓';
    });
  }

  /* ---------- Header nav follows the section on screen (homepage) ---------- */
  var navLinks = {};
  document.querySelectorAll('.site-header nav a').forEach(function (a) {
    var h = a.getAttribute('href') || '';
    if (h.charAt(0) === '#') navLinks[h.slice(1)] = a;
    else if (h === 'index.html') navLinks.about = a;
  });
  if (Object.keys(navLinks).length > 1 && 'IntersectionObserver' in window) {
    var setActive = function (id) {
      var link = navLinks[id];
      if (!link) return;
      Object.keys(navLinks).forEach(function (k) { navLinks[k].classList.toggle('active', navLinks[k] === link); });
    };
    var clearActive = function () {
      Object.keys(navLinks).forEach(function (k) { navLinks[k].classList.remove('active'); });
    };
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        if (navLinks[entry.target.id]) setActive(entry.target.id);
        else clearActive();                       // a section that has no menu entry
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    // watch every section, so ones without a menu entry clear the highlight
    document.querySelectorAll('#about, main section.block').forEach(function (sec) { if (sec.id) spy.observe(sec); });
  }

  /* ---------- Mobile section tabs: show after the hero, highlight current section ---------- */
  var tabs = document.getElementById('section-tabs');
  if (tabs && 'IntersectionObserver' in window) {
    var hero = document.querySelector('.hero');
    if (hero) {
      new IntersectionObserver(function (entries) {
        tabs.classList.toggle('is-visible', !entries[0].isIntersecting);
      }, { rootMargin: '-120px 0px 0px 0px' }).observe(hero);
    }
    var links = {};
    tabs.querySelectorAll('a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var current = null;
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var a = links[entry.target.id];
        if (!a || a === current) return;
        if (current) current.classList.remove('is-active');
        a.classList.add('is-active');
        current = a;
        // keep the active tab in view without moving the page
        tabs.scrollTo({ left: a.offsetLeft - tabs.clientWidth / 2 + a.clientWidth / 2 });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(links).forEach(function (id) {
      var sec = document.getElementById(id);
      if (sec) sectionObserver.observe(sec);
    });
  }

  /* ---------- On-device Gemma chat: scripts loaded on first click (facts, retrieval, chat; fingerprinted in data-scripts) ---------- */
  var gemmaBtn = document.getElementById('gemma-fab');
  if (gemmaBtn) {
    var gemmaLabel = gemmaBtn.querySelector('.ai-fab-label'), gemmaText = gemmaLabel.textContent, gemmaBusy = false, gemmaDone = {};
    gemmaBtn.setAttribute('aria-haspopup', 'dialog');
    gemmaBtn.setAttribute('aria-expanded', 'false');
    gemmaBtn.addEventListener('click', function () {
      var chat = window.GemmaChat;
      if (chat) { (chat.toggle || chat.open)(); return; }
      if (gemmaBusy) return;                    // aria-busy, not disabled: a disabled button would drop the keyboard focus
      gemmaBusy = true;
      gemmaBtn.setAttribute('aria-busy', 'true');
      gemmaLabel.textContent = 'Loading…';
      var files = (gemmaBtn.getAttribute('data-scripts') || 'assets/js/gemma-chat.js').split(/\s+/);
      var finish = function () {
        gemmaBusy = false;
        gemmaBtn.removeAttribute('aria-busy');
        if (window.GemmaChat) { gemmaLabel.textContent = gemmaText; window.GemmaChat.open(); return; }
        gemmaLabel.textContent = 'Unavailable';
        setTimeout(function () { gemmaLabel.textContent = gemmaText; }, 2500);
      };
      (function next(i) {                       // the chat is the last file; the facts and retrieval before it are optional
        if (i === files.length) { finish(); return; }
        if (gemmaDone[files[i]]) { next(i + 1); return; }
        var sc = document.createElement('script'), timer = 0;
        var settle = function (ok) {
          clearTimeout(timer);
          sc.onload = sc.onerror = null;
          if (ok) gemmaDone[files[i]] = true; else sc.remove();
          next(i + 1);
        };
        sc.src = files[i];
        sc.onload = function () { settle(true); };
        sc.onerror = function () { settle(false); };
        timer = setTimeout(function () { settle(false); }, 15000);      // a stalled request must not leave the tab saying "Loading…"
        document.head.appendChild(sc);
      })(0);
    });
  }

  /* ---------- News and side projects: show all ---------- */
  var foldList = function (listId, buttonId, noun) {
    var list = document.getElementById(listId), more = document.getElementById(buttonId);
    if (!list || !more) return;
    var label = 'Show all ' + list.children.length + ' ' + noun + ' ↓';
    more.textContent = label;
    more.addEventListener('click', function () {
      var collapsed = list.classList.toggle('is-collapsed');
      more.setAttribute('aria-expanded', String(!collapsed));
      more.textContent = collapsed ? label : 'Show fewer ↑';
    });
  };
  foldList('news-list', 'news-more', 'updates');
  foldList('repo-list', 'repo-more', 'side projects');

  /* ---------- Live GitHub star counts (progressive enhancement) ---------- */
  // The API response is ~190 KB, so fetch it only when the section is close
  // and keep just the star counts in localStorage for 12 hours.
  var repoCards = document.querySelectorAll('[data-repo]');
  var STAR_KEY = 'gh-stars-v1', STAR_TTL = 12 * 3600 * 1000;
  var showStars = function (stars) {
    repoCards.forEach(function (card) {
      var n = stars[card.getAttribute('data-repo')];
      var slot = card.querySelector('.repo-stars');
      if (slot && n > 0) {
        slot.textContent = '★ ' + n;
        slot.hidden = false;
      }
    });
  };
  var loadStars = function () {
    try {
      var cached = JSON.parse(localStorage.getItem(STAR_KEY) || 'null');
      if (cached && Date.now() - cached.t < STAR_TTL) { showStars(cached.stars); return; }
    } catch (e) {}
    fetch('https://api.github.com/users/Optimizer077/repos?per_page=100')
      .then(function (res) { return res.ok ? res.json() : []; })
      .then(function (repos) {
        if (!Array.isArray(repos)) return;
        var stars = {};
        repos.forEach(function (r) { stars[r.name] = r.stargazers_count; });
        try { localStorage.setItem(STAR_KEY, JSON.stringify({ t: Date.now(), stars: stars })); } catch (e) {}
        showStars(stars);
      })
      .catch(function () { /* offline or rate-limited: cards stay as they are */ });
  };
  if (repoCards.length && window.fetch) {
    var repoSection = repoCards[0].closest('section');
    if (repoSection && 'IntersectionObserver' in window) {
      var starObs = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        starObs.disconnect();
        loadStars();
      }, { rootMargin: '600px 0px' });
      starObs.observe(repoSection);
    } else {
      loadStars();
    }
  }

  /* ---------- Figure lightbox: click a publication figure to see it large ---------- */
  var figButtons = document.querySelectorAll('.pub-thumb[data-full]');
  if (figButtons.length) {
    var lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Figure');
    lb.hidden = true;
    lb.innerHTML = '<figure><img alt="" /><figcaption></figcaption></figure>' +
                   '<button type="button" class="lightbox-close" aria-label="Close figure">Close</button>';
    document.body.appendChild(lb);
    var lbImg = lb.querySelector('img'), lbCap = lb.querySelector('figcaption'), lastFocus = null;
    var closeLb = function () {
      lb.classList.remove('is-open');
      lb.hidden = true;
      lbImg.removeAttribute('src');
      if (lastFocus) lastFocus.focus();
    };
    figButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var fig = btn.closest('figure');
        var cap = fig && fig.querySelector('figcaption');
        lastFocus = btn;
        lbImg.src = btn.getAttribute('data-full');
        lbCap.textContent = cap ? cap.textContent : '';
        lb.hidden = false;
        lb.classList.add('is-open');
        lb.querySelector('.lightbox-close').focus();
      });
    });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('lightbox-close')) closeLb(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !lb.hidden) closeLb(); });
  }

  /* ---------- Citations: copy a publication's BibTeX ---------- */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('.cite-copy') : null;
    var pre = btn && btn.parentNode.querySelector('.bibtex');
    if (!pre) return;
    var label = btn.getAttribute('data-label') || btn.textContent;
    btn.setAttribute('data-label', label);
    var selectAll = function () {
      var r = document.createRange();
      r.selectNodeContents(pre);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
    };
    var done = function (ok) {
      btn.textContent = ok ? 'Copied' : 'Selected: press Ctrl+C';
      window.setTimeout(function () { btn.textContent = label; }, 1800);
    };
    var legacy = function () {
      selectAll();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (err) {}
      done(ok);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(pre.textContent).then(function () { done(true); }, legacy);
    } else {
      legacy();
    }
  });
})();
