/* ============================================================
   PAGE TRANSITIONS (see the same heading in style.css)
   Moving between pages, the old page fades out over the new one, leaving
   only the header and footer, and the new page then draws itself in.
   This script holds the new page's entrance until the old page has gone,
   and replays it on a page that Back brings out of the browser's memory
   (which would otherwise come back already drawn). The home page replays
   its own intro.

   Further down a page, each part (a card, a picture, a section) waits at
   the start of its entrance until it's scrolled to, and draws in then.
   The parts on the first screen draw in with the page, as before.

   Load it with a plain <script> in the <head>: the pagereveal handler has
   to be in place before the page is first drawn, and so does the class
   that keeps the lower parts waiting. Browsers without cross-document view
   transitions never report one here and just play the entrance; without
   IntersectionObserver, every part plays it with the page.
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
    html.classList.add('vt-hold');
    e.viewTransition.finished.then(release, release);
  });

  // ---- Drawing in as the page is scrolled ----
  // The parts, as listed for .rv in style.css. A part comes into view when
  // its top is 60px up the window. Parts that come into view together
  // follow each other down the page, STEP apart; before the page has been
  // scrolled, they keep the page's own order and timing instead.
  var PARTS = '.project-card, .exp-card, .contact-item, .about-block + .about-block, ' +
    '.about-photo--wide, .about-feature-text, .result-stat, .cs-metrics-note, ' +
    '.cs-sec, .cs-fig, .calc-list > li, .cs-role > div, .cs-key, .cs-bars, ' +
    '.table-scroll, .detail-bottom-nav';
  var STEP = 70;
  var watch = null;

  if ('IntersectionObserver' in window && window.matchMedia &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    html.classList.add('rv');

    var moved = false;
    window.addEventListener('scroll', function () { moved = true; }, { passive: true });

    var seen = new IntersectionObserver(function (entries) {
      var parts = [];
      entries.forEach(function (e) { if (e.isIntersecting) parts.push(e.target); });
      parts.sort(function (a, b) {
        return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
      });
      parts.forEach(function (el, i) {
        if (moved) el.style.setProperty('--in', Math.min(i, 4) * STEP + 'ms');
        el.setAttribute('data-seen', '');
        seen.unobserve(el);
      });
    }, { rootMargin: '0px 0px -60px 0px' });

    // Every part waits again, and those in view are released as the
    // observer first reports them
    watch = function () {
      moved = false;
      seen.disconnect();
      document.querySelectorAll(PARTS).forEach(function (el) {
        el.removeAttribute('data-seen');
        el.style.removeProperty('--in');
        seen.observe(el);
      });
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
    else watch();
  }

  // Back to a page the browser kept: start its entrance again, the parts
  // out of view waiting to be scrolled to once more
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted || html.classList.contains('hero-anim')) return;
    if (watch) watch();
    html.classList.add('vt-reset');
    void html.offsetWidth;
    html.classList.remove('vt-reset');
  });
})();
