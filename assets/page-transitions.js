/* ============================================================
   PAGE TRANSITIONS (see the same heading in style.css)
   Moving between pages cross-fades under a header and drawing grid that
   stay put. This script picks the one picture that travels with the
   visitor: a project card's picture grows into the picture at the top of
   that project's page (and shrinks back into its card on the way back),
   and Detail B on the home page grows into the gripper's picture. The two
   ends of a trip get the same view-transition-name, only for that trip,
   so nothing else moves. It also marks a page that arrived by transition
   (html.vt-arrive): the grid then stays as it was instead of fading in.

   Load it with a plain <script> in the <head>: the pagereveal handler has
   to be in place before the page is first drawn. Browsers without
   cross-document view transitions never report one here and just load
   the page as before.
   ============================================================ */
(function () {
  'use strict';

  var html = document.documentElement;
  var named = [];          // elements named for a trip, cleared afterwards
  var clickedHref = null;  // where the last plain click was going
  var clickedView = null;  // home page: the Detail B view that was clicked

  // 'home', 'projects', 'project-gripper', ... for a URL on this site
  function pageOf(url) {
    if (!url) return null;
    try {
      var u = new URL(url, location.href);
      if (u.origin !== location.origin) return null;
      var name = u.pathname.split('/').pop().replace(/\.html$/, '');
      return name === '' || name === 'index' ? 'home' : name;
    } catch (e) {
      return null;
    }
  }

  function isProject(page) {
    return !!page && page.indexOf('project-') === 0;
  }

  var here = pageOf(location.href);

  // The picture on this page that pairs with one on page `other`: the
  // project it shows, and the element whose entrance animation must wait
  // (it can't rise into place while its picture travels). `other` is null
  // when the browser can't say where the visitor is going.
  function shotFor(other) {
    if (here === 'projects') {
      var cards = document.querySelectorAll('.project-card');
      for (var i = 0; i < cards.length; i++) {
        if (pageOf(cards[i].href) === other) {
          return { el: cards[i].querySelector('.project-card__img-wrap'), project: other, hold: cards[i] };
        }
      }
    } else if (isProject(here)) {
      if (other === null || other === 'projects' || (other === 'home' && here === 'project-gripper')) {
        var media = document.querySelector('.cs-fig--hero .cs-fig__media');
        return { el: media, project: here, hold: media };
      }
    } else if (here === 'home') {
      if (other === null || other === 'project-gripper') {
        return { el: clickedView || document.querySelector('.detail-view--front'), project: 'project-gripper', hold: null };
      }
    }
    return null;
  }

  // Only a picture that is on screen travels; one scrolled out of view
  // would fly in from (or off to) nowhere
  function name(shot) {
    if (!shot || !shot.el) return false;
    var r = shot.el.getBoundingClientRect();
    if (!r.width || r.bottom <= 0 || r.top >= innerHeight) return false;
    shot.el.style.setProperty('view-transition-name', 'shot-' + shot.project);
    named.push(shot.el);
    return true;
  }

  function clearNames() {
    named.forEach(function (el) {
      el.style.removeProperty('view-transition-name');
      el.style.removeProperty('view-transition-class');
    });
    named = [];
  }

  // Remember where a plain click is going, for browsers that don't say in
  // pageswap. Clicks that open a new tab, download or show the lightbox
  // don't leave the page.
  document.addEventListener('click', function (e) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var link = e.target.closest ? e.target.closest('a[href]') : null;
    var stays = !link || (link.target && link.target !== '_self') ||
      link.hasAttribute('download') || link.hasAttribute('data-lightbox');
    clickedHref = stays ? null : link.href;
    clickedView = !stays && link.classList.contains('detail-view') ? link : null;
  });

  // Leaving: name this page's end of the trip just before it is captured.
  // Nothing lands on the home page (see pagereveal), so going there names
  // nothing and the whole page fades as one.
  window.addEventListener('pageswap', function (e) {
    if (!e.viewTransition) return;
    var to = pageOf(e.activation && e.activation.entry ? e.activation.entry.url : clickedHref);
    if (to !== 'home') name(shotFor(to));
    try { sessionStorage.setItem('vt-from', location.href); } catch (err) { /* private mode */ }
  });

  // Back from the back/forward cache: the names from leaving are stale
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    clearNames();
    clickedHref = clickedView = null;
  });

  // Arriving: name the matching picture here, before the first frame
  window.addEventListener('pagereveal', function (e) {
    if (!e.viewTransition) return;
    html.classList.add('vt-arrive');

    var from = null;
    if (window.navigation && navigation.activation) {
      from = navigation.activation.from ? navigation.activation.from.url : null;
    } else {
      try { from = sessionStorage.getItem('vt-from'); } catch (err) { /* private mode */ }
    }
    from = pageOf(from);

    // The home page's own intro brings Detail B in, so nothing lands there
    if (!from || here === 'home') return;

    var shot = shotFor(from);
    if (!name(shot)) return;
    if (shot.hold) shot.hold.classList.add('vt-still');
    // Detail B is a line drawing: it's shown whole as it grows (style.css)
    if (from === 'home') shot.el.style.setProperty('view-transition-class', 'shot drawing');
    e.viewTransition.finished.then(clearNames, clearNames);
  });
})();
