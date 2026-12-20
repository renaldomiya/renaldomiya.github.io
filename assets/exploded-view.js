/* Exploded view that comes apart on screen.
   Markup: <div data-xv> holding .xv__part images, one per part, each
   rendered from the CAD assembly at its assembled position on a shared
   transparent stage. data-k lists the part's moves as [time 0..1, x, y],
   with x and y in cqw (percent of the stage width); data-win="a,b" shows
   a part only between those times (a part that changes its stacking
   order mid-move is two images, one above and one below its neighbour).

   Without JavaScript, or with reduced motion, the CSS draws the finished
   exploded view with its labels. Otherwise the view starts close in on the
   assembled gripper and:
   - on wide screens, the figure holds still while the page scrolls past
     it, and the scroll takes the gripper apart (scroll back to put it
     together again);
   - on narrow screens, it comes apart once it scrolls into view.
   A slider under it scrubs the same motion either way. Once apart, the
   labels come in; pointing at (or focusing) a label picks out its part.

   Load it with a plain <script> in the <head>, so the assembled view is
   what is first drawn. */
(function () {
  'use strict';

  var motionOK = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!motionOK || !Element.prototype.animate) return;
  document.documentElement.classList.add('xv-js');

  var EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';
  var WIDE = window.matchMedia('(min-width: 900px) and (min-height: 620px)');

  // Which images belong to each numbered label (by file name)
  var GROUPS = {
    1: /\/fsr-/, 2: /\/jaw-/, 3: /\/rod-/, 4: /\/rack-/, 5: /\/housing-/,
    6: /\/servo/, 7: /screws-/, 8: /\/cover-/, 9: /\/pad-/, 10: /\/pinion/,
    11: /\/back-housing-/
  };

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
    var figure = root.closest('figure') || root.parentNode;
    var replay = root.querySelector('[data-xv-replay]');
    var stage = root.querySelector('.xv__stage');
    var parts = Array.prototype.slice.call(root.querySelectorAll('.xv__part'));
    var anims = [];

    parts.forEach(function (img) {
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
    var zoom = getComputedStyle(stage).getPropertyValue('--zoom').trim();
    if (zoom) {
      anims.push(stage.animate([
        { offset: 0, transform: zoom },
        { offset: 0.1, transform: zoom, easing: EASE },
        { offset: 0.8, transform: 'none' },
        { offset: 1, transform: 'none' }
      ], { duration: duration, fill: 'both' }));
    }
    anims.forEach(function (a) { a.pause(); a.currentTime = 0; });

    /* ---- Controls: a hint and a slider under the stage ---- */
    var bar = document.createElement('div');
    bar.className = 'xv__bar';
    bar.innerHTML =
      '<span class="xv__end" aria-hidden="true">Assembled</span>' +
      '<input class="xv__slider" type="range" min="0" max="1000" step="1" value="0" aria-label="Take the gripper apart: assembled to exploded" />' +
      '<span class="xv__end" aria-hidden="true">Exploded</span>';
    var key = root.querySelector('.xv__labels');
    if (key) key.parentNode.insertBefore(bar, key); else root.appendChild(bar);
    var slider = bar.querySelector('input');
    var hint = document.createElement('p');
    hint.className = 'xv__hint';
    hint.setAttribute('aria-hidden', 'true');
    root.appendChild(hint);

    var progress = 0;
    function render(p) {
      progress = Math.max(0, Math.min(1, p));
      var t = progress * duration;
      anims.forEach(function (a) { a.currentTime = t; });
      var v = Math.round(progress * 1000);
      if (Number(slider.value) !== v) slider.value = v;
      var done = progress >= 0.985, started = progress > 0.02;
      if (done !== root.classList.contains('is-done')) root.classList.toggle('is-done', done);
      if (started !== root.classList.contains('is-started')) root.classList.toggle('is-started', started);
    }

    /* ---- Pick out a part from its label ---- */
    var labels = root.querySelectorAll('.xv__label');
    Array.prototype.forEach.call(labels, function (li) {
      var i = Number(getComputedStyle(li).getPropertyValue('--i'));
      var re = GROUPS[i];
      if (!re) return;
      var mine = parts.filter(function (img) { return re.test(img.getAttribute('src')); });
      li.tabIndex = 0;
      function on() {
        if (!root.classList.contains('is-done')) return;
        mine.forEach(function (img) { img.classList.add('is-hl'); });
        li.classList.add('is-hl');
        root.classList.add('is-focus');
      }
      function off() {
        mine.forEach(function (img) { img.classList.remove('is-hl'); });
        li.classList.remove('is-hl');
        root.classList.remove('is-focus');
      }
      li.addEventListener('pointerenter', on);
      li.addEventListener('pointerleave', off);
      li.addEventListener('focus', on);
      li.addEventListener('blur', off);
    });

    /* ---- Wide screens: the scroll drives it ---- */
    var raf = 0;
    // While the figure is pinned, the page scrolls through this spacer.
    // The track holds both, so the figure lets go when the spacer ends.
    var track = document.createElement('div');
    track.className = 'xv-track';
    var spacer = document.createElement('div');
    spacer.className = 'xv-spacer';
    spacer.setAttribute('aria-hidden', 'true');
    var DWELL = 0.82;   // the last stretch of scroll holds the finished view
    function scrubRange() {
      var top = parseFloat(getComputedStyle(root).top) || 0;
      var r = track.getBoundingClientRect();
      return { start: window.scrollY + r.top - top, travel: Math.max(1, spacer.offsetHeight * DWELL) };
    }
    // The scroll sets a target; each frame the parts glide part of the way
    // to it (about 100 ms to settle), so a mouse wheel's coarse steps turn
    // into one smooth motion instead of jumps.
    var target = 0, last = 0;
    function follow(now) {
      var dt = Math.min(64, now - (last || now));
      last = now;
      var d = target - progress;
      if (Math.abs(d) < 0.0008) { render(target); raf = 0; last = 0; return; }
      render(progress + d * (1 - Math.exp(-dt / 100)));
      raf = requestAnimationFrame(follow);
    }
    function onScroll() {
      var s = scrubRange();
      target = Math.max(0, Math.min(1, (window.scrollY - s.start) / s.travel));
      if (!raf) raf = requestAnimationFrame(follow);
    }

    /* ---- Narrow screens: it plays once in view ---- */
    var playing = null;
    function play(from) {
      if (playing) cancelAnimationFrame(playing);
      var t0 = performance.now();
      var p0 = from || 0;
      var len = duration * (1 - p0);
      (function step(now) {
        render(p0 + (1 - p0) * Math.min(1, (now - t0) / len));
        playing = progress < 1 ? requestAnimationFrame(step) : null;
      })(t0);
    }
    var io = null;

    function mode() {
      if (playing) { cancelAnimationFrame(playing); playing = null; }
      if (io) { io.disconnect(); io = null; }
      if (raf) { cancelAnimationFrame(raf); raf = 0; last = 0; }
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      // data-xv-play: always play once in view, never hold the page to scrub
      if (WIDE.matches && !root.hasAttribute('data-xv-play')) {
        figure.classList.add('xv-scrub');
        root.parentNode.insertBefore(track, root);
        track.appendChild(root);
        track.appendChild(spacer);
        hint.textContent = 'Scroll to take it apart';
        if (replay) replay.hidden = true;
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        var s0 = scrubRange();
        render((window.scrollY - s0.start) / s0.travel);
        target = progress;
      } else {
        figure.classList.remove('xv-scrub');
        if (track.parentNode) {
          track.parentNode.insertBefore(root, track);
          track.parentNode.removeChild(track);
        }
        hint.textContent = '';
        if (replay) replay.hidden = false;
        render(progress);
        if (progress === 0 && 'IntersectionObserver' in window) {
          io = new IntersectionObserver(function (entries) {
            if (!entries[0].isIntersecting) return;
            io.disconnect(); io = null;
            setTimeout(play, 300);
          }, { threshold: 0.45 });
          io.observe(root);
        } else if (progress === 0) play();
      }
    }

    slider.addEventListener('input', function () {
      var p = slider.value / 1000;
      if (playing) { cancelAnimationFrame(playing); playing = null; }
      if (figure.classList.contains('xv-scrub')) {
        var s = scrubRange();
        window.scrollTo(0, s.start + p * s.travel);
      }
      if (raf) { cancelAnimationFrame(raf); raf = 0; last = 0; }
      target = p;
      render(p);
    });
    if (replay) replay.addEventListener('click', function () { render(0); play(0); });

    if (WIDE.addEventListener) WIDE.addEventListener('change', mode);
    else if (WIDE.addListener) WIDE.addListener(mode);
    mode();
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-xv]'), setup);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
