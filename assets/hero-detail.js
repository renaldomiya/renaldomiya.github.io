/* ============================================================
   DETAIL B (home page): animated two-view drawing of the
   force-feedback gripper, top view with the cover off and front view.

   The jaws open, close on an object, stop at contact and hold a grip
   force (the arrows, longer for a firmer grip), then let go. The pinion
   and both racks move with them: jaw travel = pitch radius x rotation.

   Everything is in millimetres.
   - Design changes: edit G.
   - What it picks up: edit OBJECTS (width across the jaws, grip force
     in newtons, and a small line drawing centred on 0,0).
   - The caption, link and status text are in index.html.
   ============================================================ */
(function () {
  'use strict';

  var fig = document.querySelector('.hero-detail');
  if (!fig) return;
  var svg = fig.querySelector('.hero-detail__svg');
  var btn = fig.querySelector('.motion-toggle');

  /* ---- The design ---- */
  var G = {
    teeth: 48,           // pinion teeth
    dp: 24,              // diametral pitch of the pinion and racks
    maxOpening: 80,      // pad to pad, fully open (the rod covers are the stop)
    rodSpacing: 34,      // guide rods, centre to centre
    rodDia: 5,
    rodLength: 150,
    housingLength: 190,
    housingWidth: 80,
    housingHeight: 62,   // front view: housing plus back housing
    housingSplit: 20,    // height of the upper housing
    channelWidth: 66,    // open top of the housing, across the gripper
    fingerHeight: 70,    // above the housing
    pad: 5,              // TPU pad thickness
    finger: 11,          // finger thickness behind the pad
    base: 13,            // jaw base thickness, where it rides on the rods
    jawDepth: 62,        // top view, across the gripper
    padDepth: 54
  };

  /* ---- What it picks up: width across the jaws (mm), grip force (N) ---- */
  var OBJECTS = [
    { name: 'egg',         w: 44,   force: 0.5, draw: egg },
    { name: 'hex nut',     w: 30,   force: 2.0, draw: nut },
    { name: 'tennis ball', w: 67,   force: 1.0, draw: tennisBall },
    { name: 'strawberry',  w: 32,   force: 0.5, draw: strawberry },
    { name: 'puzzle cube', w: 57,   force: 1.5, draw: puzzleCube },
    { name: 'rock',        w: 38,   force: 2.0, draw: rock },
    { name: 'clementine',  w: 56,   force: 0.8, draw: clementine },
    { name: 'AA battery',  w: 14.5, force: 1.5, draw: battery },
    { name: 'toy brick',   w: 31.8, force: 1.0, draw: toyBrick }
  ];

  /* ---- Derived geometry ---- */
  var RP = G.teeth / G.dp * 25.4 / 2;          // pitch radius (25.4 mm)
  var ADD = 25.4 / G.dp, DED = 1.25 * ADD;     // addendum, dedendum
  var RO = RP + ADD, RR = RP - DED;
  var PITCH = Math.PI * 25.4 / G.dp;           // circular pitch
  var HL = G.housingLength / 2, HW = G.housingWidth / 2;
  var END = HL - HW;                           // where the rounded ends start
  var SMAX = G.maxOpening / 2;                 // jaw travel when fully open
  var CL = SMAX + G.base + G.pad;              // rod covers start where the open jaws stop
  var CW = G.channelWidth / 2;
  var RODY = G.rodSpacing / 2, RODR = G.rodDia / 2, RODL = G.rodLength / 2;
  var JAWX = G.pad + G.base;                   // pad face to the back of the jaw base
  var FINX = G.pad + G.finger;                 // pad face to the back of the finger
  var FY = HW + 18 + G.fingerHeight;           // front view sits under the top view
  var PADTOP = -(G.fingerHeight - 4), PADBOT = -6;
  var CY = (PADTOP + PADBOT) / 2;              // object centre, front view
  var X0 = -(HL + 5), VW = 2 * (HL + 5);
  var VB_FULL = [X0, -(HW + 4), VW, FY + G.housingHeight + 8 + HW + 4].join(' ');
  var VB_FRONT = [X0, FY - G.fingerHeight - 10, VW, G.fingerHeight + G.housingHeight + 18].join(' ');

  /* ---- Small SVG helpers ---- */
  function n(v) { return Math.round(v * 100) / 100; }
  function pts(p) { return p.map(function (q) { return n(q[0]) + ' ' + n(q[1]); }).join(' L'); }
  function poly(p) { return 'M' + pts(p) + ' Z'; }
  function path(d, cls) { return '<path class="' + cls + '" d="' + d + '"/>'; }
  function rect(x0, y0, x1, y1, cls, r) {
    return '<rect class="' + cls + '" x="' + n(Math.min(x0, x1)) + '" y="' + n(Math.min(y0, y1)) +
      '" width="' + n(Math.abs(x1 - x0)) + '" height="' + n(Math.abs(y1 - y0)) + '"' +
      (r ? ' rx="' + r + '"' : '') + '/>';
  }
  function line(x0, y0, x1, y1, cls) {
    return '<line class="' + cls + '" x1="' + n(x0) + '" y1="' + n(y0) + '" x2="' + n(x1) + '" y2="' + n(y1) + '"/>';
  }
  // TPU pad, hatched (the pattern is referenced here rather than from the stylesheet)
  function pad(x0, y0, x1, y1) {
    return rect(x0, y0, x1, y1, 'd-pad').replace('/>', ' fill="url(#pad-hatch)"/>');
  }
  function circle(cx, cy, r, cls) {
    return '<circle class="' + cls + '" cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(r) + '"/>';
  }
  // Closed smooth curve through the points (Catmull-Rom as cubic Beziers)
  function smooth(p) {
    var d = 'M' + n(p[0][0]) + ' ' + n(p[0][1]), k = p.length;
    for (var i = 0; i < k; i++) {
      var a = p[(i - 1 + k) % k], b = p[i], c = p[(i + 1) % k], e = p[(i + 2) % k];
      d += ' C' + n(b[0] + (c[0] - a[0]) / 6) + ' ' + n(b[1] + (c[1] - a[1]) / 6) + ' ' +
        n(c[0] - (e[0] - b[0]) / 6) + ' ' + n(c[1] - (e[1] - b[1]) / 6) + ' ' + n(c[0]) + ' ' + n(c[1]);
    }
    return d + ' Z';
  }

  /* ---- Parts ---- */
  function pinionPath() {
    var p = [], da = 2 * Math.PI / G.teeth;
    for (var i = 0; i < G.teeth; i++) {
      var a = i * da - Math.PI / 2;               // a tooth at the top at zero rotation
      [[RR, -0.5], [RR, -0.34], [RO, -0.14], [RO, 0.14], [RR, 0.34]].forEach(function (t) {
        p.push([t[0] * Math.cos(a + t[1] * da), t[0] * Math.sin(a + t[1] * da)]);
      });
    }
    return poly(p);
  }

  // Rack from x0 to x1 at zero travel, teeth facing the pinion, a tooth gap at x = 0
  function rackPath(x0, x1, upper) {
    var sg = upper ? 1 : -1, yp = upper ? -RP : RP;
    var ytip = yp + sg * ADD, yroot = yp - sg * DED, yback = yp - sg * (DED + 4.5);
    var hr = 0.36 * PITCH, ht = 0.14 * PITCH, p = [[x0, yback], [x0, yroot]];
    for (var k = Math.floor(x0 / PITCH) - 1; ; k++) {
      var c = PITCH / 2 + k * PITCH;
      if (c - hr > x1) break;
      if (c - hr >= x0 && c + hr <= x1) p.push([c - hr, yroot], [c - ht, ytip], [c + ht, ytip], [c + hr, yroot]);
    }
    p.push([x1, yroot], [x1, yback]);
    return poly(p);
  }

  function cover(sg) {
    var x = CL * sg, yh = Math.sqrt(HW * HW - Math.pow(CL - END, 2));
    var out = path('M' + n(x) + ' ' + n(-yh) + ' A' + HW + ' ' + HW + ' 0 0 ' + (sg > 0 ? 1 : 0) + ' ' + n(x) + ' ' + n(yh) + ' Z', 'd-part');
    [-RODY, RODY].forEach(function (y) {           // rods continue under the cover (hidden)
      out += line(x, y - RODR, RODL * sg, y - RODR, 'd-hid') + line(x, y + RODR, RODL * sg, y + RODR, 'd-hid');
    });
    [[CL + 8, -26], [CL + 8, 26], [HL - 11, 0]].forEach(function (s) { out += circle(s[0] * sg, s[1], 1.6, 'd-thin'); });
    return out;
  }

  function topJaw(sg) {                            // at zero travel, pad face on the centre line
    return rect(G.pad * sg, -G.jawDepth / 2, JAWX * sg, G.jawDepth / 2, 'd-part') +
      line(FINX * sg, -G.jawDepth / 2, FINX * sg, G.jawDepth / 2, 'd-thin') +
      pad(0, -G.padDepth / 2, G.pad * sg, G.padDepth / 2);
  }

  function frontFinger(sg) {
    return rect(G.pad * sg, 0, JAWX * sg, 11, 'd-hid-r') +                    // base, inside the housing
      rect(G.pad * sg, -G.fingerHeight, FINX * sg, 0, 'd-part') +
      pad(0, PADTOP, G.pad * sg, PADBOT);
  }

  function build() {
    var stad = 'M' + (-END) + ' ' + (-HW) + ' L' + END + ' ' + (-HW) + ' A' + HW + ' ' + HW + ' 0 0 1 ' + END + ' ' + HW +
      ' L' + (-END) + ' ' + HW + ' A' + HW + ' ' + HW + ' 0 0 1 ' + (-END) + ' ' + (-HW) + ' Z';
    var s = '<defs><pattern id="pad-hatch" width="1.8" height="1.8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<rect width="1.8" height="1.8" class="d-hatch-bg"/><line x1="0" y1="0" x2="0" y2="1.8" class="d-hatch"/></pattern></defs>';

    // Top view, cover removed
    s += '<g class="d-top">' + path(stad, 'd-part') + rect(-CL, -CW, CL, CW, 'd-edge');
    s += '<g data-el="pinion">' + path(pinionPath(), 'd-gear') + circle(0, 0, 3.5, 'd-thin') + '</g>';
    s += '<g data-el="rackU">' + path(rackPath(-(SMAX + 6), JAWX - 2, true), 'd-gear') + '</g>';
    s += '<g data-el="rackL">' + path(rackPath(-(JAWX - 2), SMAX + 6, false), 'd-gear') + '</g>';
    [-RODY, RODY].forEach(function (y) { s += rect(-CL, y - RODR, CL, y + RODR, 'd-part'); });
    s += '<g data-el="jawR">' + topJaw(1) + '</g><g data-el="jawL">' + topJaw(-1) + '</g>';
    s += cover(1) + cover(-1) + line(X0 + 1, 0, -X0 - 1, 0, 'd-ctr') + line(0, -(HW + 6), 0, HW + 6, 'd-ctr') + '</g>';

    // Projection lines tying the views together
    s += line(-HL, HW + 3, -HL, FY - 11, 'd-proj') + line(HL, HW + 3, HL, FY - 11, 'd-proj');

    // Front view
    s += '<g class="d-front" transform="translate(0 ' + FY + ')">';
    s += rect(-HL, 0, HL, G.housingHeight, 'd-part') + line(-HL, G.housingSplit, HL, G.housingSplit, 'd-edge');
    s += line(-END, 0, -END, G.housingHeight, 'd-thin') + line(END, 0, END, G.housingHeight, 'd-thin');
    s += circle(-40, 36, 1.6, 'd-thin') + circle(40, 36, 1.6, 'd-thin');
    s += rect(CL, -8, HL, 0, 'd-part') + rect(-CL, -8, -HL, 0, 'd-part');
    [4.5, 9.5].forEach(function (y) { s += line(-RODL, y, RODL, y, 'd-hid'); });   // rods, hidden
    s += rect(-RO, 12.5, RO, 16.5, 'd-hid-r');                                       // pinion, edge on
    s += line(0, PADTOP - 10, 0, G.housingHeight + 6, 'd-ctr');
    s += '<g data-el="finR">' + frontFinger(1) + '</g><g data-el="finL">' + frontFinger(-1) + '</g>';
    s += '<g data-el="obj" transform="translate(0 ' + n(CY) + ')"></g>';
    s += '<g data-el="force" opacity="0">' +
      '<path data-el="shaftR" class="d-force"/><path data-el="headR" class="d-force-head"/>' +
      '<path data-el="shaftL" class="d-force"/><path data-el="headL" class="d-force-head"/>' +
      '<text data-el="fR" class="d-label" y="' + n(CY - 4.5) + '" text-anchor="middle">F</text>' +
      '<text data-el="fL" class="d-label" y="' + n(CY - 4.5) + '" text-anchor="middle">F</text></g>';
    s += '</g>';
    svg.innerHTML = s;
  }

  /* ---- The objects, centred on 0,0; outlines touch x = +-w/2 ---- */
  function egg(o) {
    var p = [], m = 0, i, t;
    for (i = 0; i < 40; i++) {
      t = i / 40 * 2 * Math.PI;
      p.push([Math.sin(t) * (1 - 0.13 * Math.cos(t)), -Math.cos(t)]);
      m = Math.max(m, Math.abs(p[i][0]));
    }
    p = p.map(function (q) { return [q[0] / m * o.w / 2, q[1] * 28.5]; });
    var hl = [];
    for (i = 0; i <= 6; i++) { t = 4.95 + i * 0.12; hl.push([Math.sin(t) * (1 - 0.13 * Math.cos(t)) / m * o.w / 2 * 0.74, -Math.cos(t) * 28.5 * 0.74]); }
    return path(smooth(p), 'o-body') + path('M' + pts(hl), 'o-line');
  }

  function tennisBall(o) {
    var r = o.w / 2;
    return circle(0, 0, r, 'o-body') +
      path('M' + n(-0.56 * r) + ' ' + n(-0.83 * r) + ' Q' + n(-0.02 * r) + ' 0 ' + n(-0.56 * r) + ' ' + n(0.83 * r), 'o-line') +
      path('M' + n(0.56 * r) + ' ' + n(-0.83 * r) + ' Q' + n(0.02 * r) + ' 0 ' + n(0.56 * r) + ' ' + n(0.83 * r), 'o-line');
  }

  function clementine(o) {
    var rx = o.w / 2, ry = rx * 0.89;
    var dots = [[-12, -8], [8, -13], [14, 6], [-6, 10], [-17, 7], [3, 2]].map(function (d) { return circle(d[0], d[1], 0.45, 'o-dot'); }).join('');
    return '<ellipse class="o-body" cx="0" cy="0" rx="' + n(rx) + '" ry="' + n(ry) + '"/>' + dots +
      path('M1 ' + n(-ry - 0.6) + ' Q6 ' + n(-ry - 8.5) + ' 14 ' + n(-ry - 5.8) + ' Q7.5 ' + n(-ry - 1.2) + ' 1 ' + n(-ry - 0.6) + ' Z', 'o-body') +
      path('M1.5 ' + n(-ry - 0.8) + ' Q7 ' + n(-ry - 4.5) + ' 13 ' + n(-ry - 5.6), 'o-line') +
      circle(0, -ry, 1.4, 'o-body');
  }

  function rock(o) {
    var s = o.w / 38;
    var p = [[-19, 2], [-16, -9], [-7, -14.5], [5, -15], [14, -10], [19, -1], [17, 9], [8, 14.5], [-6, 15], [-15, 11]]
      .map(function (q) { return [q[0] * s, q[1] * s]; });
    return path(smooth(p), 'o-body') + path('M-7 -14.5 Q-4 -4 3 -2 L14 -10', 'o-line') + path('M8 3 L11 7 L10 10', 'o-line');
  }

  function strawberry(o) {
    var s = o.w / 32;
    var p = [[0, -15], [8, -17], [15, -12], [16, -4], [12, 8], [5, 17], [0, 19.5], [-5, 17], [-12, 8], [-16, -4], [-15, -12], [-8, -17]]
      .map(function (q) { return [q[0] * s, q[1] * s]; });
    var seeds = [[-8, -7], [0, -9], [8, -7], [-11, 0], [-4, -1], [4, -1], [11, 0], [-6, 7], [1, 7], [7, 6], [-2, 13], [3, 13]]
      .map(function (d) { return circle(d[0] * s, d[1] * s, 0.5, 'o-dot'); }).join('');
    return path(smooth(p), 'o-body') + seeds +
      path('M-12 -14.5 Q-9 -19 -5 -18.5 Q-4 -22.5 0 -23.5 Q4 -22.5 5 -18.5 Q9 -19 12 -14.5 Q6 -16.5 0 -15.5 Q-6 -16.5 -12 -14.5 Z', 'o-body') +
      path('M0 -23.5 L1.2 -27.5', 'o-line');
  }

  function puzzleCube(o) {
    var h = o.w / 2, t = (o.w - 6) / 3, out = rect(-h, -h, h, h, 'o-body', 2.5);
    for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) {
      var cx = i * (t + 1.2), cy = j * (t + 1.2);
      out += rect(cx - t / 2, cy - t / 2, cx + t / 2, cy + t / 2, 'o-line', 1.6);
    }
    return out;
  }

  function battery(o) {
    var h = o.w / 2, l = 25.25;
    return rect(-2.75, -l - 1.5, 2.75, -l + 0.5, 'o-body') + rect(-h, -l, h, l, 'o-body', 1.4) +
      line(-h, -l + 10, h, -l + 10, 'o-line') + line(-1.8, -l + 5, 1.8, -l + 5, 'o-line') +
      line(0, -l + 3.2, 0, -l + 6.8, 'o-line') + line(-h + 0.6, l - 1.6, h - 0.6, l - 1.6, 'o-line');
  }

  function nut(o) {
    var f = o.w / 2, c = f / Math.cos(Math.PI / 6);          // across flats, across corners
    return path(poly([[0, -c], [f, -c / 2], [f, c / 2], [0, c], [-f, c / 2], [-f, -c / 2]]), 'o-body') +
      circle(0, 0, f * 0.95, 'o-line') + circle(0, 0, 8.65, 'o-line') +
      path('M10 0 A10 10 0 1 1 0 -10', 'o-line');                      // thread, three-quarter circle
  }

  function toyBrick(o) {
    var h = o.w / 2, out = '';
    [-12, -4, 4, 12].forEach(function (x) { out += rect(x - 2.4, -6.5, x + 2.4, -4.5, 'o-body', 0.4); });
    return out + rect(-h, -4.8, h, 4.8, 'o-body', 0.6) + line(-h + 0.8, 3.6, h - 0.8, 3.6, 'o-line');
  }

  OBJECTS.forEach(function (o) { o.svg = o.draw(o); });

  /* ---- Motion ---- */
  function ss(k) { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }
  // Grip force settling on its target like a tuned control loop (a little overshoot)
  function stepResponse(t) {
    var z = 0.6, w = 9, wd = w * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + z / Math.sqrt(1 - z * z) * Math.sin(wd * t));
  }
  function plan(o) {
    var travel = SMAX - o.w / 2;
    return [['appear', 600], ['wait', 400], ['close', 400 + travel * 45], ['grip', 900],
            ['hold', 2000], ['release', 300], ['open', 400 + travel * 35], ['vanish', 500]];
  }
  function total(ph) { return ph.reduce(function (a, p) { return a + p[1]; }, 0); }

  function stateAt(o, ph, t) {
    var g = o.w / 2;
    if (t < 0) return [SMAX, 0, 0];
    for (var i = 0; i < ph.length; i++) {
      var d = ph[i][1];
      if (t > d && i < ph.length - 1) { t -= d; continue; }
      var k = Math.min(1, t / d);
      switch (ph[i][0]) {
        case 'appear':  return [SMAX, 0, ss(k)];
        case 'wait':    return [SMAX, 0, 1];
        case 'close':   return [SMAX + (g - SMAX) * ss(k), 0, 1];
        case 'grip':    return [g, stepResponse(t / 1000), 1];
        case 'hold':    return [g, 1, 1];
        case 'release': return [g, 1 - k * k, 1];
        case 'open':    return [g + (SMAX - g) * ss(k), 0, 1];
        default:        return [SMAX, 0, 1 - ss(k)];
      }
    }
  }

  var el = {}, cur, phases, idx;

  function setObject(i) {
    idx = i % OBJECTS.length;
    cur = OBJECTS[idx];
    phases = plan(cur);
    el.obj.innerHTML = cur.svg;
  }

  function render(s, f, a) {
    var tr = function (x) { return 'translate(' + n(x) + ' 0)'; };
    el.pinion.setAttribute('transform', 'rotate(' + n(s / RP * 180 / Math.PI) + ')');
    el.rackU.setAttribute('transform', tr(s));
    el.rackL.setAttribute('transform', tr(-s));
    el.jawR.setAttribute('transform', tr(s));
    el.jawL.setAttribute('transform', tr(-s));
    el.finR.setAttribute('transform', tr(s));
    el.finL.setAttribute('transform', tr(-s));
    el.obj.setAttribute('opacity', n(a));
    if (f < 0.005) { el.force.setAttribute('opacity', '0'); return; }
    var L = (6 + 10 * cur.force) * f, xh = s + FINX + 1.2;
    el.force.setAttribute('opacity', n(Math.min(1, f * 4)));
    [[1, el.shaftR, el.headR, el.fR], [-1, el.shaftL, el.headL, el.fL]].forEach(function (q) {
      var sg = q[0], x = xh * sg;
      q[1].setAttribute('d', 'M' + n(x + 3.5 * sg) + ' ' + n(CY) + ' L' + n(x + Math.max(4.2, L) * sg) + ' ' + n(CY));
      q[2].setAttribute('d', poly([[x, CY], [x + 4.2 * sg, CY - 1.6], [x + 4.2 * sg, CY + 1.6]]));
      q[3].setAttribute('x', n(x + (L / 2 + 1.5) * sg));
    });
  }

  build();
  svg.querySelectorAll('[data-el]').forEach(function (e) { el[e.getAttribute('data-el')] = e; });

  // Full two-view drawing beside the text on wide screens, front view only below it
  var wide = window.matchMedia('(min-width: 1180px)');
  function applyView() {
    svg.setAttribute('viewBox', wide.matches ? VB_FULL : VB_FRONT);
    svg.classList.toggle('is-front', !wide.matches);
  }
  applyView();
  if (wide.addEventListener) wide.addEventListener('change', applyView); else wide.addListener(applyView);

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var paused = false;
  try { paused = localStorage.getItem('heroMotion') === 'paused'; } catch (e) {}

  setObject(Math.floor(Math.random() * OBJECTS.length));

  // Still picture: the current object held at its grip force
  if (reduced || paused) render(cur.w / 2, 1, 1); else render(SMAX, 0, 0);
  if (reduced) { if (btn) btn.hidden = true; return; }

  // Wait for the intro to finish on a first visit; after a remembered pause,
  // carry on from the still picture (the object being held)
  var clock = document.documentElement.classList.contains('hero-anim') ? -1700 : -300;
  if (paused) {
    clock = 0;
    for (var i = 0; phases[i][0] !== 'hold'; i++) clock += phases[i][1];
  }
  var raf = 0, last = 0, lastDraw = 0, visible = true;

  function frame(now) {
    raf = requestAnimationFrame(frame);
    clock += last ? Math.min(100, now - last) : 0;
    last = now;
    if (now - lastDraw < 33) return;              // about 30 frames a second is plenty here
    lastDraw = now;
    var len = total(phases);
    while (clock >= len) { clock -= len; setObject(idx + 1); len = total(phases); }
    var st = stateAt(cur, phases, clock);
    render(st[0], st[1], st[2]);
  }
  function start() { if (!raf && !paused && visible) { last = 0; raf = requestAnimationFrame(frame); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; visible ? start() : stop(); }).observe(fig);
  }

  function setButton() {
    btn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    btn.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
    btn.title = paused ? 'Play animation' : 'Pause animation';
  }
  if (btn) {
    setButton();
    btn.addEventListener('click', function () {
      paused = !paused;
      try { localStorage.setItem('heroMotion', paused ? 'paused' : 'playing'); } catch (e) {}
      setButton();
      if (paused) stop(); else start();
    });
  }
  start();
})();
