/* Exploded view that comes apart on screen.
   Markup: <div data-xv> holding .xv__part images, one per part, each
   rendered from the CAD assembly at its assembled position on a shared
   transparent stage. data-k lists the part's moves as [time 0..1, x, y],
   with x and y in cqw (percent of the stage width); data-win="a,b" shows
   a part only between those times (a part that changes its stacking
   order mid-move is two images, one above and one below its neighbour).

   Without JavaScript, or with reduced motion, the CSS draws the finished
   exploded view with its labels. Otherwise this script shows the assembly,
   takes it apart once the figure scrolls into view (pulling back from a
   close view of the assembly, set by --zoom on the stage), then brings in
   the labels. "Replay" runs it again.

   Load it with a plain <script> in the <head>, so the assembled view is
   what is first drawn. */
(function () {
  'use strict';

  var motionOK = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!motionOK || !Element.prototype.animate) return;
  document.documentElement.classList.add('xv-js');

  var EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';

  function shift(p) { return 'translate(' + p[1] + 'cqw, ' + p[2] + 'cqw)'; }

  function moveFrames(k) {
    var f = [];
    if (k[0][0] > 0) f.push({ offset: 0, transform: shift(k[0]) });
    k.forEach(function (p) { f.push({ offset: p[0], transform: shift(p), easing: EASE }); });
    if (k[k.length - 1][0] < 1) f.push({ offset: 1, transform: shift(k[k.length - 1]) });
    return f;
  }

  function showFrames(a, b) {
    var f = [];
    if (a > 0) f.push({ offset: 0, opacity: 0 }, { offset: a, opacity: 0 });
    f.push({ offset: a, opacity: 1 });
    if (b < 1) f.push({ offset: b, opacity: 1 }, { offset: b, opacity: 0 }, { offset: 1, opacity: 0 });
    else f.push({ offset: 1, opacity: 1 });
    return f;
  }

  function setup(root) {
    var duration = Number(root.getAttribute('data-duration')) || 3600;
    var replay = root.querySelector('[data-xv-replay]');
    var anims = [];

    Array.prototype.forEach.call(root.querySelectorAll('.xv__part'), function (img) {
      var k = JSON.parse(img.getAttribute('data-k'));
      var opts = { duration: duration, fill: 'both' };
      anims.push(img.animate(moveFrames(k), opts));
      var win = img.getAttribute('data-win');
      if (win) {
        var w = win.split(',').map(Number);
        anims.push(img.animate(showFrames(w[0], w[1]), opts));
      }
    });
    // Start close in on the assembly, then pull back as it comes apart
    var stage = root.querySelector('.xv__stage');
    var zoom = getComputedStyle(stage).getPropertyValue('--zoom').trim();
    if (zoom) {
      anims.push(stage.animate([
        { offset: 0, transform: zoom },
        { offset: 0.1, transform: zoom, easing: EASE },
        { offset: 0.8, transform: 'none' },
        { offset: 1, transform: 'none' }
      ], { duration: duration, fill: 'both' }));
    }
    anims.forEach(function (a) { a.pause(); });

    var running = false;
    function play() {
      root.classList.remove('is-done');
      running = true;
      anims.forEach(function (a) { a.currentTime = 0; a.play(); });
      anims[0].finished.then(function () {
        running = false;
        root.classList.add('is-done');
      }, function () {});
    }

    if (replay) {
      replay.hidden = false;
      replay.addEventListener('click', function () { if (!running) play(); });
    }

    if (!('IntersectionObserver' in window)) { play(); return; }
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      setTimeout(play, 250);
    }, { threshold: 0.45 });
    // Watch the figure's frame: the stage itself is drawn larger than it
    // shows (zoomed in, and cropped on narrow screens)
    io.observe(root);
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-xv]'), setup);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
