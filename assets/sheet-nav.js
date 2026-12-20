/* ============================================================
   SHEET NAV
   Notes which sheet a link was followed from, for the page transition
   on the next page (assets/page-transitions.js). Opening a project from
   its card on the Projects sheet first draws a detail callout round the
   click, a circle with a leader and "DETAIL A" as on a drawing, then
   the next page zooms in through that circle.
   ============================================================ */
(function () {
  'use strict';

  var SET = ['index.html', 'projects.html', 'project-gripper.html',
    'project-hybrid-connector.html', 'project-manifold.html',
    'project-pdu.html', 'experience.html', 'about.html', 'contact.html'];
  function sheetOf(path) { return SET.indexOf(path.split('/').pop() || 'index.html'); }
  var here = sheetOf(location.pathname);
  var motion = window.matchMedia && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  var busy = false;

  function remember(a, zoom) {
    try {
      sessionStorage.setItem('sheet-nav', JSON.stringify({
        from: here, to: sheetOf(a.pathname), zoom: zoom || null, t: Date.now()
      }));
    } catch (err) {}
  }

  function callout(x, y, r, label) {
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'zoom-callout');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', innerWidth);
    svg.setAttribute('height', innerHeight);
    var c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', r);
    c.style.setProperty('--len', Math.ceil(2 * Math.PI * r));
    // Leader up and out to the side with more room, then the label
    var dir = x < innerWidth / 2 ? 1 : -1;
    var lx = x + dir * r * 0.72, ly = y - r * 0.72;
    var ex = lx + dir * 34, ey = ly - 34;
    var path = document.createElementNS(NS, 'path');
    path.setAttribute('d', 'M' + lx + ' ' + ly + ' L' + ex + ' ' + ey + ' H' + (ex + dir * 22));
    var t = document.createElementNS(NS, 'text');
    t.setAttribute('x', ex + dir * 28); t.setAttribute('y', ey + 4);
    t.setAttribute('text-anchor', dir > 0 ? 'start' : 'end');
    t.textContent = label;
    svg.appendChild(c); svg.appendChild(path); svg.appendChild(t);
    document.body.appendChild(svg);
    return svg;
  }

  document.addEventListener('click', function (e) {
    if (busy || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.origin !== location.origin) return;
    if (sheetOf(a.pathname) < 0 || a.pathname === location.pathname) return;

    var card = a.classList.contains('pg-view') ? a : null;
    if (!card || !motion || !document.startViewTransition && !('onpagereveal' in window)) {
      remember(a);
      return;   // the browser navigates; the next page slides
    }
    // A project card: draw the detail callout, then go
    e.preventDefault();
    busy = true;
    var img = card.querySelector('.pg-view__img') || card;
    var b = img.getBoundingClientRect();
    var x = e.clientX || b.left + b.width / 2, y = e.clientY || b.top + b.height / 2;
    // Centre the circle on the picture, near the click
    x = Math.max(b.left + 40, Math.min(b.right - 40, x));
    y = Math.max(b.top + 40, Math.min(b.bottom - 40, y));
    var r = Math.round(Math.min(b.width, b.height) * 0.34);
    var tag = card.querySelector('.pg-view__tag');
    var letter = tag ? (tag.textContent.match(/View\s+([A-Z])/i) || [])[1] : '';
    var svg = callout(x, y, r, 'DETAIL ' + (letter || 'A').toUpperCase());
    remember(a, { x: Math.round(x), y: Math.round(y), r: r });
    setTimeout(function () { location.href = a.href; }, 430);
    window.addEventListener('pageshow', function (ev) {
      if (ev.persisted) { svg.remove(); busy = false; }
    }, { once: true });
  });
})();
