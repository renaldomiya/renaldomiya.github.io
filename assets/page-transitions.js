/* ============================================================
   PAGE TRANSITIONS (see the same heading in style.css)
   Moving between pages, the old page fades out over the new one, leaving
   only the header and footer, and the new page then draws itself in.
   This script holds the new page's entrance until the old page has gone,
   and replays it on a page that Back brings out of the browser's memory
   (which would otherwise come back already drawn). The home page replays
   its own intro.

   Load it with a plain <script> in the <head>: the pagereveal handler has
   to be in place before the page is first drawn. Browsers without
   cross-document view transitions never report one here and just play
   the entrance.
   ============================================================ */
(function () {
  'use strict';

  var html = document.documentElement;

  function release() {
    html.classList.remove('vt-hold');
  }

  // The sheet turns away from the point the reader clicked: remember
  // where a link to another page was clicked (as a fraction of the
  // window), and on the next page set the hinge on the opposite edge.
  var KEY = 'sheet-grab';
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.origin !== location.origin ||
        a.pathname === location.pathname || !/\.html?$|\/$/.test(a.pathname)) return;
    try {
      sessionStorage.setItem(KEY, JSON.stringify({
        x: e.clientX / innerWidth, y: e.clientY / innerHeight, t: Date.now()
      }));
    } catch (err) {}
  }, true);

  function grabFrom() {
    var g = null;
    try { g = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); } catch (err) {}
    if (!g || Date.now() - g.t > 4000) return;   // keyboard, or an old click: default flip
    var dx = (g.x - 0.5) * 2, dy = (g.y - 0.5) * 2;   // -1..1 from the centre
    var s = html.style, side = Math.abs(dx) > Math.abs(dy) * 1.35;
    if (side) {
      // Grabbed near a side: hinge on the far side, the near edge turns over
      s.setProperty('--vt-ox', dx > 0 ? '0%' : '100%');
      s.setProperty('--vt-oy', '50%');
      s.setProperty('--vt-rx', (dy * -6).toFixed(1) + 'deg');
      s.setProperty('--vt-ry', (dx > 0 ? -96 : 96) + 'deg');
    } else {
      // Grabbed above or below the middle: hinge on the far edge
      s.setProperty('--vt-ox', '50%');
      s.setProperty('--vt-oy', dy >= 0 ? 'var(--nav-height)' : '100%');
      s.setProperty('--vt-rx', (dy >= 0 ? -96 : 96) + 'deg');
      s.setProperty('--vt-ry', (dx * (dy >= 0 ? -12 : 12)).toFixed(1) + 'deg');
    }
    var clear = function () { ['--vt-ox', '--vt-oy', '--vt-rx', '--vt-ry'].forEach(function (k) { s.removeProperty(k); }); };
    setTimeout(clear, 1500);
  }

  // Arriving by a transition: hold everything at its start until the old
  // page has faded out (the transition then ends)
  window.addEventListener('pagereveal', function (e) {
    if (!e.viewTransition) return;
    // Arrived by a sheet turn (assets/sheet-turn.js): it already played
    try {
      var turned = Number(sessionStorage.getItem('sheet-turned'));
      sessionStorage.removeItem('sheet-turned');
      if (turned && Date.now() - turned < 4000) {
        e.viewTransition.ready.catch(function () {});
        e.viewTransition.skipTransition();
        return;
      }
    } catch (err) {}
    // Going back through history: the previous sheet drops back down
    // instead of the current one lifting away (style.css, Page flip)
    try {
      var act = window.navigation && navigation.activation;
      if (act && act.navigationType === 'traverse' && act.from &&
          act.entry.index < act.from.index && e.viewTransition.types) {
        e.viewTransition.types.add('back');
      }
    } catch (err) {}
    grabFrom();
    html.classList.add('vt-hold');
    e.viewTransition.finished.then(release, release);
  });

  // Back to a page the browser kept: start its entrance again
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted || html.classList.contains('hero-anim')) return;
    html.classList.add('vt-reset');
    void html.offsetWidth;
    html.classList.remove('vt-reset');
  });
})();
