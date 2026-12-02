/* Cursor mesh: the home page's drafting grid is redrawn on a canvas so it can
   bend away from the pointer and spring back. It only reacts while the mouse
   is moving; once the mouse stops, the grid settles and the animation loop
   stops. Mouse only, and off when the visitor prefers reduced motion. */
(function () {
  'use strict';

  var sheet = document.querySelector('.sheet-page');
  if (!sheet || !window.matchMedia) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.matchMedia('(pointer: fine)').matches) return;

  var INSET = 22;        // same inset as the CSS grid (.sheet-page::before)
  var CELL = 32;         // grid line spacing, as in the CSS
  var STEP = 16;         // node spacing along a line (CELL / 2)
  var RADIUS = 150;      // how far the cursor's influence reaches
  var SPRING = 0.11;     // pull back to rest
  var DAMP = 0.84;       // < 1 so it overshoots a little before settling
  var MAX_V = 8;         // caps how hard a node can be pushed (keeps the bend slight)
  var LINE = 'rgba(29, 78, 216, 0.085)';

  var canvas = document.createElement('canvas');
  canvas.className = 'mesh-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  sheet.insertBefore(canvas, sheet.firstChild);
  var ctx = canvas.getContext('2d');
  if (!ctx) { canvas.remove(); return; }

  var w = 0, h = 0, dpr = 1;
  var cols = 0, rows = 0, x0 = 0;       // node lattice
  var ox, oy, vx, vy;                   // per-node offset and velocity
  var running = false;
  var lastX = null, lastY = null;

  function resize() {
    var r = sheet.getBoundingClientRect();
    w = Math.max(0, Math.round(r.width) - INSET * 2);
    h = Math.max(0, Math.round(r.height) - INSET * 2);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    // CSS grid is centred horizontally (background-position: center top)
    x0 = (((w - CELL) / 2) % CELL + CELL) % CELL;
    cols = Math.ceil((w - x0) / STEP) + 2;
    rows = Math.ceil(h / STEP) + 2;
    var n = cols * rows;
    ox = new Float32Array(n); oy = new Float32Array(n);
    vx = new Float32Array(n); vy = new Float32Array(n);
    draw();
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    var i, j, k;
    // vertical lines: every other column of the lattice
    for (i = 0; i < cols; i += 2) {
      for (j = 0; j < rows; j++) {
        k = j * cols + i;
        var px = x0 + i * STEP + ox[k] + 0.5, py = j * STEP + oy[k] + 0.5;
        if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
    }
    // horizontal lines: every other row
    for (j = 0; j < rows; j += 2) {
      for (i = 0; i < cols; i++) {
        k = j * cols + i;
        var qx = x0 - STEP * 2 + i * STEP + ox[k] + 0.5, qy = j * STEP + oy[k] + 0.5;
        if (i === 0) ctx.moveTo(qx, qy); else ctx.lineTo(qx, qy);
      }
    }
    ctx.stroke();
  }

  function step() {
    var moving = false, n = cols * rows;
    for (var k = 0; k < n; k++) {
      var fx = -SPRING * ox[k], fy = -SPRING * oy[k];
      vx[k] = (vx[k] + fx) * DAMP;
      vy[k] = (vy[k] + fy) * DAMP;
      ox[k] += vx[k];
      oy[k] += vy[k];
      if (Math.abs(ox[k]) < 0.01 && Math.abs(oy[k]) < 0.01 &&
          Math.abs(vx[k]) < 0.01 && Math.abs(vy[k]) < 0.01) {
        ox[k] = oy[k] = vx[k] = vy[k] = 0;
      } else {
        moving = true;
      }
    }
    draw();
    if (moving) requestAnimationFrame(step); else running = false;
  }

  function kick() {
    if (!running) { running = true; requestAnimationFrame(step); }
  }

  // The vertical lines use lattice x = x0 + i*STEP; horizontals start two
  // steps earlier so they run edge to edge. Node positions for pushing use
  // the vertical-line convention, which is close enough for both.
  function push(mx, my, moved) {
    var strength = Math.min(moved, 36) / 36;      // faster mouse, bigger push
    var i0 = Math.max(0, Math.floor((mx - RADIUS - x0) / STEP));
    var i1 = Math.min(cols - 1, Math.ceil((mx + RADIUS - x0) / STEP));
    var j0 = Math.max(0, Math.floor((my - RADIUS) / STEP));
    var j1 = Math.min(rows - 1, Math.ceil((my + RADIUS) / STEP));
    for (var j = j0; j <= j1; j++) {
      for (var i = i0; i <= i1; i++) {
        var dx = x0 + i * STEP - mx, dy = j * STEP - my;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d >= RADIUS || d < 0.001) continue;
        var t = 1 - d / RADIUS;
        var f = t * t * strength * 3.2;           // smooth falloff, outward push
        var k = j * cols + i;
        vx[k] += (dx / d) * f;
        vy[k] += (dy / d) * f;
        var sp = Math.sqrt(vx[k] * vx[k] + vy[k] * vy[k]);
        if (sp > MAX_V) { vx[k] *= MAX_V / sp; vy[k] *= MAX_V / sp; }
      }
    }
    kick();
  }

  sheet.addEventListener('pointermove', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    var r = canvas.getBoundingClientRect();
    var mx = e.clientX - r.left, my = e.clientY - r.top;
    if (lastX !== null) {
      var moved = Math.hypot(mx - lastX, my - lastY);
      if (moved > 0.5) push(mx, my, moved);
    }
    lastX = mx; lastY = my;
  }, { passive: true });

  sheet.addEventListener('pointerleave', function () { lastX = lastY = null; });

  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(resize, 120);
  });

  resize();
  sheet.classList.add('mesh-on');   // hides the static CSS grid
})();
