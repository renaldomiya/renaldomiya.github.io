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

  // Arriving by a transition: hold everything at its start until the old
  // page has faded out (the transition then ends)
  window.addEventListener('pagereveal', function (e) {
    if (!e.viewTransition) return;
    // Going back through history: the previous sheet drops back down
    // instead of the current one lifting away (style.css, Page flip)
    try {
      var act = window.navigation && navigation.activation;
      if (act && act.navigationType === 'traverse' && act.from &&
          act.entry.index < act.from.index && e.viewTransition.types) {
        e.viewTransition.types.add('back');
      }
    } catch (err) {}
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
