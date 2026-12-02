/* CAD crosshair: thin sight lines and an X / Y readout that follow the mouse
   across the home page's drawing sheet. Mouse only; nothing for touch. */
(function () {
  'use strict';
  var sheet = document.querySelector('.sheet-page');
  if (!sheet || !window.matchMedia || !window.matchMedia('(pointer: fine)').matches) return;

  var INSET = 22;
  var root = document.createElement('div');
  root.className = 'xh';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = '<div class="xh__v"></div><div class="xh__h"></div><div class="xh__box"></div><div class="xh__tag"></div>';
  sheet.appendChild(root);
  var v = root.children[0], hz = root.children[1], box = root.children[2], tag = root.children[3];

  var raf = 0, mx = 0, my = 0;
  function paint() {
    raf = 0;
    var w = root.clientWidth, h = root.clientHeight;
    v.style.transform = 'translateX(' + mx + 'px)';
    hz.style.transform = 'translateY(' + my + 'px)';
    box.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
    tag.textContent = 'X ' + mx.toFixed(1) + '   Y ' + my.toFixed(1);
    var tw = tag.offsetWidth, th = tag.offsetHeight;
    var tx = mx + 16, ty = my + 16;
    if (tx + tw > w - 4) tx = mx - 16 - tw;      // flip near the right / bottom edge
    if (ty + th > h - 4) ty = my - 16 - th;
    tag.style.transform = 'translate(' + tx + 'px,' + ty + 'px)';
  }

  sheet.addEventListener('pointermove', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    var r = root.getBoundingClientRect();
    mx = Math.min(Math.max(e.clientX - r.left, 0), r.width);
    my = Math.min(Math.max(e.clientY - r.top, 0), r.height);
    root.classList.add('is-on');
    if (!raf) raf = requestAnimationFrame(paint);
  }, { passive: true });
  sheet.addEventListener('pointerleave', function () { root.classList.remove('is-on'); });
})();
