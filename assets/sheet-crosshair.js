/* ============================================================
   CAD CROSSHAIR (home page): as the mouse moves over the drawing sheet,
   faint guide lines run through it to the border, the zone marks they
   cross light up and the bottom-left corner reads out the position in
   mm (1 px = 1 mm, origin at the bottom-left corner of the border, as on
   a drawing). Mouse only: touch and pen leave the sheet as it is.
   ============================================================ */
(function () {
  'use strict';

  var page = document.querySelector('.sheet-page');
  var box = document.querySelector('.xhair');
  if (!page || !box || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  var h = box.querySelector('.xhair__h'), v = box.querySelector('.xhair__v'), read = box.querySelector('.xhair__read');
  // Zone marks, in order along each band: 8..1 across, D..A down
  function marks(sel) { var b = document.querySelector(sel); return b ? Array.prototype.slice.call(b.querySelectorAll('text')) : []; }
  var cols = [marks('.sheet__band--top'), marks('.sheet__band--bottom')];
  var rows = [marks('.sheet__band--left'), marks('.sheet__band--right')];
  var lit = [], px = 0, py = 0, raf = 0, on = false;

  function light(groups, i) {
    groups.forEach(function (g) { if (g[i]) { g[i].classList.add('is-zone'); lit.push(g[i]); } });
  }

  function draw() {
    raf = 0;
    var r = box.getBoundingClientRect();
    var x = px - r.left, y = py - r.top;
    var inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height;
    if (inside !== on) { on = inside; box.classList.toggle('is-on', on); }
    lit.forEach(function (t) { t.classList.remove('is-zone'); });
    lit = [];
    if (!on) return;
    h.style.transform = 'translateY(' + Math.round(y) + 'px)';
    v.style.transform = 'translateX(' + Math.round(x) + 'px)';
    // The bands span the outer border, 14px wider each side than this box
    light(cols, Math.min(7, Math.floor((x + 14) / (r.width + 28) * 8)));
    light(rows, Math.min(3, Math.floor((y + 14) / (r.height + 28) * 4)));
    read.textContent = 'X ' + pad(x) + '   Y ' + pad(r.height - y) + '   MM';
  }
  function pad(n) { return ('000' + Math.round(n)).slice(-4); }

  function move(e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    px = e.clientX; py = e.clientY;
    if (!raf) raf = requestAnimationFrame(draw);
  }
  page.addEventListener('pointermove', move, { passive: true });
  page.addEventListener('pointerleave', function () { px = py = -1e4; if (!raf) raf = requestAnimationFrame(draw); });
  window.addEventListener('scroll', function () { if (on && !raf) raf = requestAnimationFrame(draw); }, { passive: true });
})();
