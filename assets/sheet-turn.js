/* ============================================================
   SHEET TURN
   Clicking a link to another page of the site turns the current sheet
   over like real paper: it is cut into thin bands, chained so each one
   hinges on the one before, and the bands bend, twist and crease as the
   sheet lifts from the point that was clicked and turns over the far
   edge. The next page is already loading underneath (an iframe), so it
   is uncovered as the sheet goes, then the browser goes to it.

   Skipped (the browser's own navigation, with the page flip in
   style.css): reduced motion, modifier or middle clicks, new tabs,
   links off the site, files, and anything inside the preloaded iframe.
   ============================================================ */
(function () {
  'use strict';

  if (window.top !== window) return;
  if (!window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('transformStyle' in document.documentElement.style)) return;

  var busy = false;
  var DURATION = 1200;

  function pageLink(a) {
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return false;
    if (a.origin !== location.origin) return false;
    if (!/(\.html?|\/)$/.test(a.pathname)) return false;
    if (a.pathname === location.pathname) return false;   // same page (or a #link on it)
    return true;
  }

  // Small seeded random numbers, so each turn crinkles differently
  function rng(seed) {
    return function () {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647 * 2 - 1;   // -1..1
    };
  }

  function smooth(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function turn(a, cx0, cy0) {
    busy = true;
    var W = innerWidth, H = innerHeight;
    var header = document.querySelector('.site-header');
    var top = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
    var phone = W < 700;
    var N = phone ? 16 : 28;

    // Where it was grabbed, -1..1 from the middle of the sheet
    var dx = (cx0 / W - 0.5) * 2;
    var dy = ((cy0 - top) / (H - top) - 0.5) * 2;
    // The hinge is the edge opposite the grab; the sheet is tilted a
    // little so the grabbed corner leads
    var phi;
    if (Math.abs(dx) > Math.abs(dy) * 1.35) {
      phi = dx > 0 ? -90 : 90;                 // hinge left / right
      phi += (dx > 0 ? 1 : -1) * dy * 16;
    } else {
      phi = dy >= 0 ? 0 : 180;                 // hinge top / bottom
      phi += (dy >= 0 ? -1 : 1) * dx * 16;
    }
    var rad = phi * Math.PI / 180, cos = Math.cos(rad), sin = Math.sin(rad);
    var D = Math.ceil(Math.sqrt(W * W + H * H)) + 40;
    var cx = W / 2, cy = H / 2;

    // The paper's corners in the frame's own (rotated) coordinates
    function toFrameY(x, y) { return -(x - cx) * sin + (y - cy) * cos + D / 2; }
    var ys = [toFrameY(0, top), toFrameY(W, top), toFrameY(0, H), toFrameY(W, H)];
    var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var h = (y1 - y0) / N;

    // Next page underneath
    var under = document.createElement('iframe');
    under.className = 'turn-under';
    under.setAttribute('aria-hidden', 'true');
    under.tabIndex = -1;
    under.src = a.href;

    // The sheet: clones of what is on screen now (page and footer)
    var paper = document.createElement('div');
    paper.className = 'turn-paper';
    paper.style.width = W + 'px';
    paper.style.height = H + 'px';
    paper.style.clipPath = 'inset(' + top + 'px 0 0 0)';
    ['main', '.site-footer'].forEach(function (sel) {
      var el = document.querySelector(sel);
      if (!el) return;
      var r = el.getBoundingClientRect();
      if (r.bottom < top || r.top > H) return;
      var c = el.cloneNode(true);
      c.removeAttribute('id');
      c.querySelectorAll('[id]').forEach(function (n) { n.removeAttribute('id'); });
      c.querySelectorAll('video').forEach(function (v) {
        var img = document.createElement('img');
        img.src = v.getAttribute('poster') || '';
        img.style.cssText = 'display:block;width:100%;height:auto';
        v.replaceWith(img);
      });
      c.querySelectorAll('canvas, iframe, dialog').forEach(function (n) { n.remove(); });
      c.style.cssText = 'position:absolute;margin:0;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;min-height:0';
      paper.appendChild(c);
    });

    var stage = document.createElement('div');
    stage.className = 'turn-stage';
    stage.setAttribute('aria-hidden', 'true');
    var frame = document.createElement('div');
    frame.className = 'turn-frame';
    frame.style.cssText = 'width:' + D + 'px;height:' + D + 'px;left:' + (cx - D / 2) + 'px;top:' + (cy - D / 2) + 'px;transform:rotate(' + phi + 'deg)';
    stage.appendChild(frame);

    var rand = rng((Date.now() % 100000) + 7);
    var bands = [], parent = frame;
    // Two creases, somewhere along the sheet, that fold sharper than the rest
    var crease1 = Math.floor(N * (0.35 + 0.2 * Math.abs(rand())));
    var crease2 = Math.floor(N * (0.65 + 0.2 * Math.abs(rand())));
    for (var k = 0; k < N; k++) {
      var band = document.createElement('div');
      band.className = 'turn-band';
      band.style.cssText = 'top:' + (k ? h : y0) + 'px;height:' + (h + 1.5) + 'px;width:' + D + 'px';
      var front = document.createElement('div');
      front.className = 'turn-face';
      var p = paper.cloneNode(k < N - 1);
      if (k === N - 1) p = paper;
      p.style.left = (D / 2 - cx) + 'px';
      p.style.top = (D / 2 - cy - (y0 + k * h)) + 'px';
      p.style.transformOrigin = cx + 'px ' + cy + 'px';
      p.style.transform = 'rotate(' + (-phi) + 'deg)';
      front.appendChild(p);
      var shade = document.createElement('div');
      shade.className = 'turn-shade';
      front.appendChild(shade);
      var back = document.createElement('div');
      back.className = 'turn-face turn-back';
      // The back of the sheet: blank paper, only where the sheet is
      var bp = document.createElement('div');
      bp.className = 'turn-backpaper';
      bp.style.cssText = p.style.cssText;
      bp.style.width = W + 'px';
      bp.style.height = H + 'px';
      bp.style.clipPath = paper.style.clipPath;
      back.appendChild(bp);
      var bshade = document.createElement('div');
      bshade.className = 'turn-shade';
      back.appendChild(bshade);
      band.appendChild(front);
      band.appendChild(back);
      parent.appendChild(band);
      parent = band;
      bands.push({
        el: band, shade: shade, bshade: bshade,
        s: (k + 0.5) / N,                         // 0 at the hinge, 1 at the grabbed edge
        twist: rand(), wob: rand(),
        crease: k === crease1 ? 1 : k === crease2 ? -0.7 : 0
      });
    }

    document.body.appendChild(under);
    document.body.appendChild(stage);
    document.documentElement.classList.add('turning');

    var twistDir = (dx + dy) >= 0 ? 1 : -1;
    var t0 = 0, done = false;
    function frameAt(now) {
      if (!t0) t0 = now;
      var t = Math.min(1, (now - t0) / DURATION);
      var e = smooth(t);
      var bend = Math.sin(Math.PI * Math.min(1, t * 1.15));   // how crumpled, rises then falls
      var total = 182 * e;                                       // degrees turned in all
      var c = 1.05 - 1.25 * e;                                  // where the bend is, grabbed edge to hinge
      var sig = 0.16 + 0.1 * bend;
      var ws = [], sum = 0;
      bands.forEach(function (b) {
        var w = Math.exp(-Math.pow((b.s - c) / sig, 2)) + 0.02;
        ws.push(w); sum += w;
      });
      var acc = 0;
      bands.forEach(function (b, i) {
        var ax = total * ws[i] / sum;
        ax += b.crease * 32 * bend + b.wob * 5 * bend;           // creases and wobble
        var ay = (b.twist * 1.6 + twistDir * 7 * ws[i] / sum * 8) * bend;   // twist towards the grabbed corner
        var az = b.twist * 0.6 * bend;
        b.el.style.transform = 'rotateX(' + (-ax).toFixed(2) + 'deg) rotateY(' + ay.toFixed(2) + 'deg) rotateZ(' + az.toFixed(2) + 'deg)';
        acc += ax;
        // Light from in front, a little above: bands turned away go darker,
        // and the sharp fold of a crease catches a highlight
        var a = acc * Math.PI / 180;
        var dark = Math.max(0, Math.min(0.5, (1 - Math.cos(a)) * 0.22 + Math.abs(ax) / 180 * 0.35));
        var lit = b.crease ? Math.max(0, 0.18 * bend * (b.crease > 0 ? 1 : 0.6)) : 0;
        b.shade.style.background = lit ? 'linear-gradient(to bottom, rgba(255,255,255,' + lit.toFixed(3) + '), rgba(15,23,42,' + dark.toFixed(3) + '))' : 'rgba(15,23,42,' + dark.toFixed(3) + ')';
        b.bshade.style.background = 'rgba(15,23,42,' + Math.max(0, 0.28 + 0.2 * Math.cos(a)).toFixed(3) + ')';
      });
      if (t < 1) requestAnimationFrame(frameAt);
      else finish();
    }
    function finish() {
      if (done) return; done = true;
      stage.style.visibility = 'hidden';
      try { sessionStorage.setItem('sheet-turned', String(Date.now())); } catch (err) {}
      location.href = a.href;
    }
    requestAnimationFrame(frameAt);
    // Come back to this page with Back: put it back as it was
    window.addEventListener('pageshow', function (ev) {
      if (!ev.persisted) return;
      stage.remove(); under.remove();
      document.documentElement.classList.remove('turning');
      busy = false;
    }, { once: true });
  }

  document.addEventListener('click', function (e) {
    if (busy || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!pageLink(a)) return;
    e.preventDefault();
    var x = e.clientX, y = e.clientY;
    if (!x && !y) {   // keyboard: from the middle of the link
      var r = a.getBoundingClientRect();
      x = r.left + r.width / 2; y = r.top + r.height / 2;
    }
    turn(a, x, y);
  });
})();
