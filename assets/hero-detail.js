/* ============================================================
   DETAIL B (home page): small animated drawing of the force-feedback
   gripper, in two projected views beside the hero text.
   Section A-A (on top, looking down from the cutting plane, as third-angle
   projection places it) shows the rack-and-pinion drive; the front view
   (below it) shows the jaws closing on an everyday object, holding it and
   letting go. Jaw travel = pitch radius x pinion rotation, so the two
   views move together.

   Everything is in millimetres.
   - Gripper design: edit G.
   - What it picks up: edit OBJECTS (width across the jaws, and a line
     drawing centred on 0,0).
   ============================================================ */
(function () {
  'use strict';

  var sectionSvg = document.querySelector('.drawing--section');
  var frontSvg = document.querySelector('.drawing--front');
  if (!sectionSvg || !frontSvg) return;
  var area = sectionSvg.closest('.detail-b') || sectionSvg;

  /* ---- The gripper ---- */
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
    wall: 3.5,           // housing wall thickness (hatched in the section)
    jawDepth: 62,        // section view, across the gripper
    padDepth: 54
  };

  /* ---- What it picks up: width across the jaws (mm) ---- */
  var OBJECTS = [
    { name: 'egg',         w: 57,   draw: egg },
    { name: 'spur gear',   w: 36,   draw: spurGear },
    { name: 'tennis ball', w: 67,   draw: tennisBall },
    { name: 'strawberry',  w: 32,   draw: strawberry },
    { name: 'puzzle cube', w: 57,   draw: puzzleCube },
    { name: 'rock',        w: 38,   draw: rock },
    { name: 'clementine',  w: 56,   draw: clementine },
    { name: 'AA battery',  w: 14.5, draw: battery },
    { name: 'toy brick',   w: 31.8, draw: toyBrick }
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
  var PADTOP = -(G.fingerHeight - 4), PADBOT = -6;
  var CY = (PADTOP + PADBOT) / 2;              // object centre, front view

  // Each picture's frame (the front view is shifted down a little to centre it)
  var FY = 4;
  // Both views share one horizontal range, so at the same width on the page
  // they are drawn at the same scale and the section projects straight up
  // from the front view (room for the dimensions: overall length on top and
  // width on the right of the section; housing height and the rod note on
  // the left of the front view)
  var VX = -(HL + 35), VW = 2 * HL + 58;
  var VB_SECTION = [VX, -(HW + 18), VW, 2 * HW + 38].join(' ');
  var VB_FRONT = [VX, -72, VW, 144].join(' ');
  var MM = ' mm';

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
  function circle(cx, cy, r, cls) {
    return '<circle class="' + cls + '" cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(r) + '"/>';
  }
  function text(x, y, s, cls) {
    return '<text class="' + cls + '" x="' + n(x) + '" y="' + n(y) + '">' + s + '</text>';
  }
  // TPU pad, hatched (the pattern is referenced here rather than from the stylesheet)
  var padId = 'pad-hatch-s';                    // each picture has its own pattern
  function hatch(id, size, angle) {
    return '<pattern id="' + id + '" width="' + size + '" height="' + size + '" patternUnits="userSpaceOnUse" patternTransform="rotate(' + angle + ')">' +
      '<rect width="' + size + '" height="' + size + '" class="d-hatch-bg"/><line x1="0" y1="0" x2="0" y2="' + size + '" class="d-hatch"/></pattern>';
  }
  function padPattern(id) {
    return '<defs>' + hatch(id, 2.4, 45) + (id === 'pad-hatch-s' ? hatch('wall-hatch', 3, -45) : '') + '</defs>';
  }
  function pad(x0, y0, x1, y1) {
    return rect(x0, y0, x1, y1, 'd-pad').replace('/>', ' fill="url(#' + padId + ')"/>');
  }
  function textAt(x, y, s, cls, rot) {         // text turned about its own anchor
    return '<text class="' + cls + '" transform="translate(' + n(x) + ' ' + n(y) + ') rotate(' + rot + ')">' + s + '</text>';
  }
  // Dimension line between two points, arrowheads pointing out to the extension lines
  function dimLine(x0, y0, x1, y1) {
    return line(x0, y0, x1, y1, 'd-dim') + arrowHead(x0, y0, x0 - x1, y0 - y1) + arrowHead(x1, y1, x1 - x0, y1 - y0);
  }
  function stadium(hw) {                       // housing outline, rounded ends of radius hw
    return 'M' + (-END) + ' ' + (-hw) + ' L' + END + ' ' + (-hw) + ' A' + hw + ' ' + hw + ' 0 0 1 ' + END + ' ' + hw +
      ' L' + (-END) + ' ' + hw + ' A' + hw + ' ' + hw + ' 0 0 1 ' + (-END) + ' ' + (-hw) + ' Z';
  }
  function arrowHead(x, y, dx, dy) {           // filled arrowhead with its tip at x,y
    var l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, k = 4, w = 1.5;
    return path(poly([[x, y], [x - ux * k - uy * w, y - uy * k + ux * w], [x - ux * k + uy * w, y - uy * k - ux * w]]), 'd-arrow');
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

  function sectionJaw(sg) {                        // at zero travel, pad face on the centre line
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
    // Section A-A, cut through the pinion: the housing wall is cut, so it is hatched
    padId = 'pad-hatch-s';
    var s = padPattern(padId) + '<g>' + path(stadium(HW), 'd-part') +
      path(stadium(HW) + ' ' + stadium(HW - G.wall), 'd-wall').replace('/>', ' fill="url(#wall-hatch)" fill-rule="evenodd"/>') +
      path(stadium(HW), 'd-outline') + path(stadium(HW - G.wall), 'd-thin') +
      rect(-CL, -CW, CL, CW, 'd-edge');
    s += '<g data-el="pinion">' + path(pinionPath(), 'd-gear') + circle(0, 0, 3.5, 'd-thin') + '</g>';
    s += '<g data-el="rackU">' + path(rackPath(-(SMAX + 6), JAWX - 2, true), 'd-gear') + '</g>';
    s += '<g data-el="rackL">' + path(rackPath(-(JAWX - 2), SMAX + 6, false), 'd-gear') + '</g>';
    [-RODY, RODY].forEach(function (y) { s += rect(-CL, y - RODR, CL, y + RODR, 'd-part'); });
    s += '<g data-el="jawR">' + sectionJaw(1) + '</g><g data-el="jawL">' + sectionJaw(-1) + '</g>';
    s += cover(1) + cover(-1) + line(-HL - 3, 0, HL + 3, 0, 'd-ctr') + line(0, -(HW + 5), 0, HW + 5, 'd-ctr');
    // Overall length (top) and width (right)
    var dy = -(HW + 9), dx = HL + 6;
    s += line(-HL, -2, -HL, dy - 2.5, 'd-ext') + line(HL, -2, HL, dy - 2.5, 'd-ext') +
      dimLine(-HL, dy, HL, dy) + text(0, dy - 2.2, G.housingLength + MM, 'd-text d-text--dim');
    s += line(END + 8, -HW, dx + 2.5, -HW, 'd-ext') + line(END + 8, HW, dx + 2.5, HW, 'd-ext') +
      dimLine(dx, -HW, dx, HW) + textAt(dx + 8.5, 0, G.housingWidth + MM, 'd-text d-text--dim', -90);
    s += text(0, HW + 16, 'SECTION A–A', 'd-text d-label') + '</g>';
    sectionSvg.innerHTML = s;
    sectionSvg.setAttribute('viewBox', VB_SECTION);

    // Front view, with the cutting plane A-A through the pinion
    padId = 'pad-hatch-f';
    s = padPattern(padId) + '<g transform="translate(0 ' + FY + ')">';
    s += rect(-HL, 0, HL, G.housingHeight, 'd-part') + line(-HL, G.housingSplit, HL, G.housingSplit, 'd-edge');
    s += line(-END, 0, -END, G.housingHeight, 'd-thin') + line(END, 0, END, G.housingHeight, 'd-thin');
    s += circle(-40, 36, 1.6, 'd-thin') + circle(40, 36, 1.6, 'd-thin');
    s += rect(CL, -8, HL, 0, 'd-part') + rect(-CL, -8, -HL, 0, 'd-part');                       // rod covers
    [4.5, 9.5].forEach(function (y) { s += line(-RODL, y, RODL, y, 'd-hid'); });             // rods, hidden
    s += rect(-RO, 12.5, RO, 16.5, 'd-hid-r');                                               // pinion, edge on
    s += line(0, PADTOP - 7, 0, G.housingHeight + 6, 'd-ctr');
    s += '<g data-el="finR">' + frontFinger(1) + '</g><g data-el="finL">' + frontFinger(-1) + '</g>';
    // Housing height (left) and a leader to the guide rods
    var hx = -(HL + 17);
    s += line(-HL - 2, 0, hx - 2.5, 0, 'd-ext') + line(-HL - 2, G.housingHeight, hx - 2.5, G.housingHeight, 'd-ext') +
      dimLine(hx, 0, hx, G.housingHeight) + textAt(hx - 2.2, G.housingHeight / 2, G.housingHeight + MM, 'd-text d-text--dim', -90);
    var lx = -78, ly = 4.5, kx = -92, ky = -22;
    s += circle(lx, ly, 0.9, 'd-dot') + line(lx, ly, kx, ky, 'd-dim') + line(kx, ky, -(HL + 33), ky, 'd-dim') +
      text(-(HL + 32), ky - 2.2, 'Ø' + G.rodDia + MM + ' ROD (2×)', 'd-text d-text--dim d-text--start');
    var cy = 14.5, xe = HL + 4;
    s += line(-xe, cy, xe, cy, 'd-cut');
    [-1, 1].forEach(function (sg) { s += line(xe * sg, cy, xe * sg, cy + 7, 'd-cut-end'); });
    [-1, 1].forEach(function (sg) { s += arrowHead(xe * sg, cy + 11, 0, 1); });
    [-1, 1].forEach(function (sg) { s += text((xe + 6) * sg, cy + 3, 'A', 'd-text d-text--sm'); });
    s += '<g data-el="obj" transform="translate(0 ' + n(CY) + ')"></g>';
    s += '</g>';
    frontSvg.innerHTML = s;
    frontSvg.setAttribute('viewBox', VB_FRONT);
  }

  /* ---- Intro (every load: .hero-anim on <html>) ----
     The views are drawn along with the name and text (from START, after
     the intro starts), the way a drafter works: outlines, then
     centre lines, hatching and dimensions, the leader and the cutting
     plane, and last the section's label and the caption. Each piece gets
     its start (--at) and each line its length (--len); the stylesheet does
     the drawing. Pieces of one kind in a row (a dimension's two extension
     lines, its two arrowheads) start together, except leader lines, which
     follow one another; the pen then moves on by that kind's STEP. */
  var START = 450;                  // as the name's first letters rise
  var INTRO = { outlines: START, spread: 600, hatch: START + 750, notes: START + 650, fade: 250 };
  var STEP = { 'd-ctr': 70, 'd-ext': 45, 'd-dim': 90, 'd-arrow': 15, 'd-dot': 35, 'd-cut': 110, 'd-cut-end': 50, 'd-text': 70 };
  var KINDS = Object.keys(STEP);

  function drawingOrder() {
    var latest = 0;
    function at(e, t) { e.style.setProperty('--at', Math.round(t) + 'ms'); }
    function len(e) {
      try { e.style.setProperty('--len', Math.ceil(e.getTotalLength()) + 1); } catch (x) { /* drawn at once */ }
    }
    function grow(e) {                             // dashed lines grow out from their middle
      e.style.setProperty('--bp-from', e.getAttribute('y1') === e.getAttribute('y2') ? 'scaleX(0)' : 'scaleY(0)');
    }
    [sectionSvg, frontSvg].forEach(function (svg) {
      svg.style.setProperty('--hatch', INTRO.hatch + 'ms');
      var lines = svg.querySelectorAll('.d-part, .d-outline, .d-thin, .d-edge, .d-gear, .d-pad, .d-hid, .d-hid-r');
      lines.forEach(function (e, i) {
        at(e, INTRO.outlines + INTRO.spread * i / lines.length);
        if (e.classList.contains('d-hid')) grow(e); else if (!e.classList.contains('d-hid-r')) len(e);
      });
      var t = INTRO.notes, prev = null;
      svg.querySelectorAll('.' + KINDS.join(', .')).forEach(function (e) {
        if (e.classList.contains('d-label')) return;
        var kind = KINDS.filter(function (k) { return e.classList.contains(k); })[0];
        if (prev && (kind !== prev || kind === 'd-dim')) t += STEP[prev];
        prev = kind;
        at(e, t);
        latest = Math.max(latest, t);
        if (kind === 'd-ctr' || kind === 'd-cut') grow(e);
        else if (kind === 'd-ext' || kind === 'd-dim' || kind === 'd-cut-end') len(e);
      });
    });
    var label = sectionSvg.querySelector('.d-label'), labelAt = latest + STEP['d-text'];
    at(label, labelAt);
    area.style.setProperty('--caption', labelAt + 100 + 'ms');
    frontSvg.style.setProperty('--done', labelAt + INTRO.fade + 'ms');
    return labelAt + INTRO.fade;
  }

  /* ---- The objects, centred on 0,0; outlines touch x = +-w/2 ---- */
  function egg(o) {                                // lying on its side, narrow end to the right
    var p = [], m = 0, i, t, a, h = 22;
    for (i = 0; i < 40; i++) {
      t = i / 40 * 2 * Math.PI;
      a = Math.sin(t) * (1 - 0.13 * Math.cos(t));
      p.push([Math.cos(t), a]);
      m = Math.max(m, Math.abs(a));
    }
    p = p.map(function (q) { return [q[0] * o.w / 2, q[1] / m * h]; });
    var hl = [];
    for (i = 0; i <= 6; i++) {
      t = 4.95 + i * 0.12;
      hl.push([Math.cos(t) * o.w / 2 * 0.74, Math.sin(t) * (1 - 0.13 * Math.cos(t)) / m * h * 0.74]);
    }
    return path(smooth(p), 'o-body') + path('M' + pts(hl), 'o-line');
  }

  function spurGear(o) {
    var z = 16, ro = o.w / 2, rr = ro - 4.5, p = [], da = 2 * Math.PI / z;
    for (var i = 0; i < z; i++) {
      var a = i * da;                              // a tooth tip on each jaw
      [[rr, -0.5], [rr, -0.3], [ro, -0.12], [ro, 0.12], [rr, 0.3]].forEach(function (t) {
        p.push([t[0] * Math.cos(a + t[1] * da), t[0] * Math.sin(a + t[1] * da)]);
      });
    }
    return path(poly(p), 'o-body') + circle(0, 0, rr - 6, 'o-line') + circle(0, 0, 4, 'o-line') +
      rect(-1.2, -5.6, 1.2, -3.6, 'o-line');       // keyway
  }

  function tennisBall(o) {
    var r = o.w / 2;
    return circle(0, 0, r, 'o-body') +
      path('M' + n(-0.56 * r) + ' ' + n(-0.83 * r) + ' Q' + n(-0.02 * r) + ' 0 ' + n(-0.56 * r) + ' ' + n(0.83 * r), 'o-line') +
      path('M' + n(0.56 * r) + ' ' + n(-0.83 * r) + ' Q' + n(0.02 * r) + ' 0 ' + n(0.56 * r) + ' ' + n(0.83 * r), 'o-line');
  }

  function clementine(o) {
    var rx = o.w / 2, ry = rx * 0.89;
    var dots = [[-12, -8], [8, -13], [14, 6], [-6, 10], [-17, 7], [3, 2]].map(function (d) { return circle(d[0], d[1], 1, 'o-dot'); }).join('');
    return '<ellipse class="o-body" cx="0" cy="0" rx="' + n(rx) + '" ry="' + n(ry) + '"/>' + dots +
      path('M1 ' + n(-ry - 0.6) + ' Q6 ' + n(-ry - 8.5) + ' 14 ' + n(-ry - 5.8) + ' Q7.5 ' + n(-ry - 1.2) + ' 1 ' + n(-ry - 0.6) + ' Z', 'o-body') +
      path('M1.5 ' + n(-ry - 0.8) + ' Q7 ' + n(-ry - 4.5) + ' 13 ' + n(-ry - 5.6), 'o-line') +
      circle(0, -ry, 1.4, 'o-body');
  }

  function rock() {
    var p = [[-19, 2], [-16, -9], [-7, -14.5], [5, -15], [14, -10], [19, -1], [17, 9], [8, 14.5], [-6, 15], [-15, 11]];
    return path(smooth(p), 'o-body') + path('M-7 -14.5 Q-4 -4 3 -2 L14 -10', 'o-line') + path('M8 3 L11 7 L10 10', 'o-line');
  }

  function strawberry() {
    var p = [[0, -15], [8, -17], [15, -12], [16, -4], [12, 8], [5, 17], [0, 19.5], [-5, 17], [-12, 8], [-16, -4], [-15, -12], [-8, -17]];
    var seeds = [[-8, -7], [0, -9], [8, -7], [-11, 0], [-4, -1], [4, -1], [11, 0], [-6, 7], [1, 7], [7, 6], [-2, 13], [3, 13]]
      .map(function (d) { return circle(d[0], d[1], 1, 'o-dot'); }).join('');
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

  function toyBrick(o) {
    var h = o.w / 2, out = '';
    [-12, -4, 4, 12].forEach(function (x) { out += rect(x - 2.4, -6.5, x + 2.4, -4.5, 'o-body', 0.4); });
    return out + rect(-h, -4.8, h, 4.8, 'o-body', 0.6) + line(-h + 0.8, 3.6, h - 0.8, 3.6, 'o-line');
  }

  OBJECTS.forEach(function (o) { o.svg = o.draw(o); });

  /* ---- Motion ---- */
  function ss(k) { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }
  function plan(o) {
    var travel = SMAX - o.w / 2;
    return [['appear', 600], ['wait', 400], ['close', 400 + travel * 45],
            ['hold', 2000], ['open', 400 + travel * 35], ['vanish', 500]];
  }
  function total(ph) { return ph.reduce(function (a, p) { return a + p[1]; }, 0); }

  // Jaw travel and object opacity at time t (ms) into this object's cycle
  function stateAt(o, ph, t) {
    var g = o.w / 2;
    if (t < 0) return [SMAX, 0];
    for (var i = 0; i < ph.length; i++) {
      var d = ph[i][1];
      if (t > d && i < ph.length - 1) { t -= d; continue; }
      var k = ss(t / d);
      switch (ph[i][0]) {
        case 'appear': return [SMAX, k];
        case 'wait':   return [SMAX, 1];
        case 'close':  return [SMAX + (g - SMAX) * k, 1];
        case 'hold':   return [g, 1];
        case 'open':   return [g + (SMAX - g) * k, 1];
        default:       return [SMAX, 1 - k];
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

  function render(s, a) {
    var tr = function (x) { return 'translate(' + n(x) + ' 0)'; };
    el.pinion.setAttribute('transform', 'rotate(' + n(s / RP * 180 / Math.PI) + ')');
    el.rackU.setAttribute('transform', tr(s));
    el.rackL.setAttribute('transform', tr(-s));
    el.jawR.setAttribute('transform', tr(s));
    el.jawL.setAttribute('transform', tr(-s));
    el.finR.setAttribute('transform', tr(s));
    el.finL.setAttribute('transform', tr(-s));
    el.obj.setAttribute('opacity', n(a));
  }

  build();
  [sectionSvg, frontSvg].forEach(function (svg) {
    svg.querySelectorAll('[data-el]').forEach(function (e) { el[e.getAttribute('data-el')] = e; });
  });
  setObject(Math.floor(Math.random() * OBJECTS.length));

  // Reduced motion: a still picture of the current object, held
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { render(cur.w / 2, 1); return; }
  render(SMAX, 0);

  // Wait for the intro to finish: the gripper waits till the views are
  // drawn (the front view's timer ends), or the intro is
  // skipped (index.html then removes .hero-anim).
  var html = document.documentElement;
  var waiting = html.classList.contains('hero-anim');
  var clock = waiting ? 0 : -300;
  var raf = 0, last = 0, lastDraw = 0, visible = true, fallback = 0;
  function wait(ms) {
    waiting = true;
    clock = 0;
    clearTimeout(fallback);
    fallback = setTimeout(function () { waiting = false; }, ms + 2500);   // should the timer never run
  }
  if (waiting) {
    wait(drawingOrder());
    frontSvg.addEventListener('animationend', function (e) { if (e.target === frontSvg) waiting = false; });
  }
  // Back to the page from the back/forward cache: index.html restarts the
  // intro, so the views are drawn again and the gripper waits again
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted || !html.classList.contains('hero-anim')) return;
    render(SMAX, 0);
    wait(drawingOrder());
  });

  function frame(now) {
    raf = requestAnimationFrame(frame);
    var dt = last ? Math.min(100, now - last) : 0;
    last = now;
    if (waiting) {
      if (html.classList.contains('hero-anim')) return;
      waiting = false;
    }
    clock += dt;
    if (now - lastDraw < 33) return;              // about 30 frames a second is plenty here
    lastDraw = now;
    var len = total(phases);
    while (clock >= len) { clock -= len; setObject(idx + 1); len = total(phases); }
    var st = stateAt(cur, phases, clock);
    render(st[0], st[1]);
  }
  function start() { if (!raf && visible && !paused) { last = 0; raf = requestAnimationFrame(frame); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  // Pause / play: the motion loops for as long as the page is open, so a
  // small button under the caption stops it (and starts it again)
  var paused = false;
  var ICON = {
    pause: '<svg viewBox="0 0 8 9" aria-hidden="true" focusable="false"><rect width="2.6" height="9"/><rect x="5.4" width="2.6" height="9"/></svg>',
    play: '<svg viewBox="0 0 8 9" aria-hidden="true" focusable="false"><path d="M0 0L8 4.5L0 9Z"/></svg>'
  };
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'detail-pause';
  function label() {
    btn.innerHTML = paused ? ICON.play + 'Play' : ICON.pause + 'Pause';
    btn.setAttribute('aria-label', (paused ? 'Play' : 'Pause') + ' the gripper animation');
  }
  btn.addEventListener('click', function () {
    paused = !paused;
    if (paused) stop(); else start();
    label();
  });
  label();
  area.appendChild(btn);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; visible ? start() : stop(); }).observe(area);
  }
  start();
})();
