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

  // The drawing set, in sheet order (the title blocks number them)
  var SET = ['index.html', 'projects.html', 'project-gripper.html',
    'project-hybrid-connector.html', 'project-manifold.html',
    'project-pdu.html', 'experience.html', 'about.html', 'contact.html'];
  function sheetOf(url) {
    try {
      var f = new URL(url, location.href).pathname.split('/').pop() || 'index.html';
      return SET.indexOf(f);
    } catch (err) { return -1; }
  }

  // Arriving by a transition: pick how the sheets move (style.css,
  // "Moving through the set"), and hold this page's entrance until the
  // move has finished
  window.addEventListener('pagereveal', function (e) {
    if (!e.viewTransition) return;
    var types = e.viewTransition.types;
    var to = sheetOf(location.href), from = -1, zoom = null;
    try {
      var act = window.navigation && navigation.activation;
      if (act && act.from) from = sheetOf(act.from.url);
    } catch (err) {}
    // Left by assets/sheet-nav.js on the page we came from
    try {
      var n = JSON.parse(sessionStorage.getItem('sheet-nav'));
      sessionStorage.removeItem('sheet-nav');
      if (n && Date.now() - n.t < 5000) {
        if (from < 0) from = n.from;
        if (n.zoom && n.to === to) zoom = n.zoom;
      }
    } catch (err) {}
    if (types) {
      if (zoom) {
        html.style.setProperty('--zx', zoom.x + 'px');
        html.style.setProperty('--zy', zoom.y + 'px');
        html.style.setProperty('--zr', zoom.r + 'px');
        types.add('zoom');
        e.viewTransition.finished.then(function () {
          ['--zx', '--zy', '--zr'].forEach(function (k) { html.style.removeProperty(k); });
        });
      } else if (from >= 0 && to >= 0 && to < from) {
        types.add('prev');
      } else {
        types.add('next');
      }
    }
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
