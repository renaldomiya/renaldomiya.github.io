/* ============================================================
   DETAIL B (home page): the force-feedback gripper on a small
   pick-and-place gantry, with a section view of its rack-and-pinion
   drive above it.

   Each cycle a part appears on the left table; the gripper lowers,
   closes on it, lifts it, carries it across on the rail, sets it down
   on the right table, opens and goes back. The section view shows the
   pinion and racks moving with the jaws (jaw travel = pitch radius x
   pinion rotation).

   Everything is in millimetres.
   - Gripper design: edit G.
   - Gantry layout: edit CELL.
   - What it picks up: edit OBJECTS (width across the jaws, how far the
     drawing reaches below its centre, and a line drawing centred on 0,0).
   ============================================================ */
(function () {
  'use strict';

  var fig = document.querySelector('.hero-detail');
  if (!fig) return;
  var svg = fig.querySelector('.hero-detail__svg');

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
    housingHeight: 62,   // housing plus back housing
    housingSplit: 20,    // height of the housing (the back housing is the rest)
    channelWidth: 66,    // open side of the housing, across the gripper
    fingerHeight: 70,
    pad: 5,              // TPU pad thickness
    finger: 11,          // finger thickness behind the pad
    base: 13,            // jaw base thickness, where it rides on the rods
    jawDepth: 62,        // section view, across the gripper
    padDepth: 54
  };

  /* ---- The gantry ---- */
  var CELL = {
    pick: -45,           // left table centre
    place: 45,           // right table centre
    stroke: 30,          // lift height
    railY: 74            // top of the rail
  };

  /* ---- What it picks up (width across the jaws, reach below centre) ---- */
  var OBJECTS = [
    { name: 'egg',         w: 57,   bottom: 22,    draw: egg },
    { name: 'spur gear',   w: 36,   bottom: 18,    draw: spurGear },
    { name: 'tennis ball', w: 67,   bottom: 33.5,  draw: tennisBall },
    { name: 'strawberry',  w: 32,   bottom: 19.5,  draw: strawberry },
    { name: 'puzzle cube', w: 57,   bottom: 28.5,  draw: puzzleCube },
    { name: 'rock',        w: 38,   bottom: 15.2,  draw: rock },
    { name: 'clementine',  w: 56,   bottom: 24.92, draw: clementine },
    { name: 'AA battery',  w: 14.5, bottom: 25.25, draw: battery },
    { name: 'toy brick',   w: 31.8, bottom: 4.8,   draw: toyBrick }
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
  var HG = G.housingHeight, SPLIT = HG - G.housingSplit;

  var R = CELL.railY;
  var HT_UP = R + 54;                          // housing top with the gripper raised
  var P = HT_UP + HG + G.fingerHeight + CELL.stroke + 1.5;   // table tops
  var GROUND = P + 27;
  var VB = { x: -150, y: -50, w: 300, h: GROUND + 38 + 50 };
  // Narrow screens drop the section view and show the gantry only
  var VB_FULL = [VB.x, VB.y, VB.w, VB.h].join(' ');
  var VB_COMPACT = [VB.x, R - 12, VB.w, VB.y + VB.h - (R - 12)].join(' ');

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
  // Hatched solid: TPU pads and fixed supports (the pattern is referenced here, not from CSS)
  function hatched(x0, y0, x1, y1, id, cls) {
    return rect(x0, y0, x1, y1, cls).replace('/>', ' fill="url(#' + id + ')"/>');
  }
  function pad(x0, y0, x1, y1) { return hatched(x0, y0, x1, y1, 'pad-hatch', 'd-pad'); }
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

  /* ---- Gripper parts ---- */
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

  // Front view, hanging: housing top at y = 0, fingers pointing down
  function finger(sg) {
    return rect(G.pad * sg, HG - 11, JAWX * sg, HG, 'd-hid-r') +             // base, inside the housing
      rect(G.pad * sg, HG, FINX * sg, HG + G.fingerHeight, 'd-part') +
      pad(0, HG + 4, G.pad * sg, HG + G.fingerHeight - 2);
  }

  function gripperFront() {
    var o = rect(-20, -3, 20, 0, 'd-part');                                    // mounting plate
    o += rect(-HL, 0, HL, HG, 'd-part') + line(-HL, SPLIT, HL, SPLIT, 'd-edge');
    o += line(-END, 0, -END, HG, 'd-thin') + line(END, 0, END, HG, 'd-thin');
    o += circle(-40, 24, 1.6, 'd-thin') + circle(40, 24, 1.6, 'd-thin');
    o += rect(CL, HG, HL, HG + 8, 'd-part') + rect(-CL, HG, -HL, HG + 8, 'd-part');   // rod covers
    [HG - 9.5, HG - 4.5].forEach(function (y) { o += line(-RODL, y, RODL, y, 'd-hid'); });  // rods, hidden
    o += rect(-RO, HG - 16.5, RO, HG - 12.5, 'd-hid-r');                       // pinion, edge on
    o += '<g data-el="finR">' + finger(1) + '</g><g data-el="finL">' + finger(-1) + '</g>';
    // Cutting plane A-A through the pinion, arrows showing the viewing direction
    var y = HG - 14.5, xe = HL + 4;
    o += '<g class="d-cutplane">' + line(-xe, y, xe, y, 'd-cut');
    [-1, 1].forEach(function (sg) {
      o += line(xe * sg, y, xe * sg, y + 7, 'd-cut-end') + arrowHead(xe * sg, y + 11, 0, 1) +
        text((xe - 5) * sg, y + 19, 'A', 'd-text d-text--sm');
    });
    return o + '</g>';
  }

  /* ---- The gantry ---- */
  function table(cx) {
    return rect(cx - 35, P, cx + 35, P + 5, 'd-part') + rect(cx - 5, P + 5, cx + 5, P + 23, 'd-part') +
      rect(cx - 20, P + 23, cx + 20, P + 27, 'd-part');
  }

  function build() {
    var s = '<defs>' +
      '<pattern id="pad-hatch" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<rect width="2.4" height="2.4" class="d-hatch-bg"/><line x1="0" y1="0" x2="0" y2="2.4" class="d-hatch"/></pattern>' +
      '<pattern id="wall-hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<rect width="3" height="3" class="d-hatch-bg"/><line x1="0" y1="0" x2="0" y2="3" class="d-hatch"/></pattern></defs>';

    // Section A-A: the drive, cut through the pinion
    var stad = 'M' + (-END) + ' ' + (-HW) + ' L' + END + ' ' + (-HW) + ' A' + HW + ' ' + HW + ' 0 0 1 ' + END + ' ' + HW +
      ' L' + (-END) + ' ' + HW + ' A' + HW + ' ' + HW + ' 0 0 1 ' + (-END) + ' ' + (-HW) + ' Z';
    s += '<g class="d-section">' + path(stad, 'd-part') + rect(-CL, -CW, CL, CW, 'd-edge');
    s += '<g data-el="pinion">' + path(pinionPath(), 'd-gear') + circle(0, 0, 3.5, 'd-thin') + '</g>';
    s += '<g data-el="rackU">' + path(rackPath(-(SMAX + 6), JAWX - 2, true), 'd-gear') + '</g>';
    s += '<g data-el="rackL">' + path(rackPath(-(JAWX - 2), SMAX + 6, false), 'd-gear') + '</g>';
    [-RODY, RODY].forEach(function (y) { s += rect(-CL, y - RODR, CL, y + RODR, 'd-part'); });
    s += '<g data-el="jawR">' + sectionJaw(1) + '</g><g data-el="jawL">' + sectionJaw(-1) + '</g>';
    s += cover(1) + cover(-1) + line(-HL - 6, 0, HL + 6, 0, 'd-ctr') + line(0, -(HW + 6), 0, HW + 6, 'd-ctr') + '</g>';
    s += text(0, HW + 16, 'SECTION A–A', 'd-text');

    // Rail with fixed end supports
    s += rect(-146, R, 146, R + 8, 'd-part');
    s += hatched(-150, R - 6, -140, R + 14, 'wall-hatch', 'd-part') + hatched(140, R - 6, 150, R + 14, 'wall-hatch', 'd-part');

    // Tables, floor, and the station centre lines
    [CELL.pick, CELL.place].forEach(function (x) { s += line(x, P - 78, x, GROUND + 18, 'd-ctr'); });
    s += table(CELL.pick) + table(CELL.place);
    s += line(-150, GROUND, 150, GROUND, 'd-edge');
    for (var x = -148; x <= 150; x += 5) s += line(x, GROUND, x - 4, GROUND + 4, 'd-thin');

    // Basic dimension between the stations
    var dy = GROUND + 13, span = CELL.place - CELL.pick;
    s += line(CELL.pick, dy, CELL.place, dy, 'd-dim') + arrowHead(CELL.pick, dy, -1, 0) + arrowHead(CELL.place, dy, 1, 0);
    s += rect(-11, dy - 5, 11, dy + 5, 'd-basic') + text(0, dy + 2.6, String(span), 'd-text d-text--sm');

    // Carriage, lift cylinder and rod move with the gripper
    s += '<g data-el="car">' + rect(-22, R + 8, 22, R + 20, 'd-part') + rect(-11, R + 20, 11, R + 50, 'd-part') +
      line(-11, R + 26, 11, R + 26, 'd-thin') + '<rect data-el="rod" class="d-part" x="-3.5" y="' + (R + 50) + '" width="7" height="1"/></g>';
    s += '<g data-el="grip">' + gripperFront() + '</g>';
    s += '<g data-el="obj"></g>';
    s += text(0, GROUND + 34, 'DETAIL B · PICK AND PLACE · STATUS: DESIGN', 'd-text');
    svg.innerHTML = s;
  }

  /* ---- The objects, centred on 0,0; outlines touch x = +-w/2 ---- */
  function eggPoints(o) {
    var p = [], m = 0, i, t, a;
    for (i = 0; i < 40; i++) {
      t = i / 40 * 2 * Math.PI;
      a = Math.sin(t) * (1 - 0.13 * Math.cos(t));
      p.push([Math.cos(t), a]);                   // lying on its side, narrow end to the right
      m = Math.max(m, Math.abs(a));
    }
    return { p: p.map(function (q) { return [q[0] * o.w / 2, q[1] / m * o.bottom]; }), m: m };
  }
  function egg(o) {
    var e = eggPoints(o), hl = [];
    for (var i = 0; i <= 6; i++) {
      var t = 4.95 + i * 0.12;
      hl.push([Math.cos(t) * o.w / 2 * 0.74, Math.sin(t) * (1 - 0.13 * Math.cos(t)) / e.m * o.bottom * 0.74]);
    }
    return path(smooth(e.p), 'o-body') + path('M' + pts(hl), 'o-line');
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
    var rx = o.w / 2, ry = o.bottom;
    var dots = [[-12, -8], [8, -13], [14, 6], [-6, 10], [-17, 7], [3, 2]].map(function (d) { return circle(d[0], d[1], 0.7, 'o-dot'); }).join('');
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
      .map(function (d) { return circle(d[0], d[1], 0.75, 'o-dot'); }).join('');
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
    var h = o.w / 2, l = o.bottom;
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
    var t = SMAX - o.w / 2;
    return [['present', 600], ['down', 700], ['close', 400 + t * 40], ['lift', 700], ['move', 1300],
            ['lower', 700], ['open', 300 + t * 30], ['up', 700], ['back', 1200]];
  }
  function total(ph) { return ph.reduce(function (a, p) { return a + p[1]; }, 0); }

  // Gripper position (gx), lift (z: 0 up, 1 down), jaw travel (s) and the part's position and opacity
  function stateAt(o, ph, t) {
    var g = o.w / 2, rest = P - o.bottom, lift = CELL.stroke, A = CELL.pick, B = CELL.place;
    var st = { gx: A, z: 0, s: SMAX, ox: A, oy: rest, oa: 0 };
    if (t < 0) return st;
    for (var i = 0; i < ph.length; i++) {
      var d = ph[i][1];
      if (t > d && i < ph.length - 1) { t -= d; continue; }
      var k = ss(t / d);
      st.oa = 1;
      switch (ph[i][0]) {
        case 'present': st.oa = k; break;
        case 'down':  st.z = k; break;
        case 'close': st.z = 1; st.s = SMAX + (g - SMAX) * k; break;
        case 'lift':  st.z = 1 - k; st.s = g; st.oy = rest - lift * k; break;
        case 'move':  st.s = g; st.gx = st.ox = A + (B - A) * k; st.oy = rest - lift; break;
        case 'lower': st.s = g; st.gx = st.ox = B; st.z = k; st.oy = rest - lift * (1 - k); break;
        case 'open':  st.gx = st.ox = B; st.z = 1; st.s = g + (SMAX - g) * k; break;
        case 'up':    st.gx = st.ox = B; st.z = 1 - k; break;
        default:      st.gx = B + (A - B) * k; st.ox = B; st.oa = 1 - ss(t / 600);   // back
      }
      return st;
    }
    return st;
  }

  var el = {}, cur, phases, idx;

  function setObject(i) {
    idx = i % OBJECTS.length;
    cur = OBJECTS[idx];
    phases = plan(cur);
    el.obj.innerHTML = cur.svg;
  }

  function render(st) {
    var tr = function (x, y) { return 'translate(' + n(x) + ' ' + n(y || 0) + ')'; };
    var ht = HT_UP + CELL.stroke * st.z;
    el.car.setAttribute('transform', tr(st.gx));
    el.rod.setAttribute('height', n(ht - 3 - (R + 50)));
    el.grip.setAttribute('transform', tr(st.gx, ht));
    el.finR.setAttribute('transform', tr(st.s));
    el.finL.setAttribute('transform', tr(-st.s));
    el.pinion.setAttribute('transform', 'rotate(' + n(st.s / RP * 180 / Math.PI) + ')');
    el.rackU.setAttribute('transform', tr(st.s));
    el.rackL.setAttribute('transform', tr(-st.s));
    el.jawR.setAttribute('transform', tr(st.s));
    el.jawL.setAttribute('transform', tr(-st.s));
    el.obj.setAttribute('transform', tr(st.ox, st.oy));
    el.obj.setAttribute('opacity', n(st.oa));
  }

  build();
  svg.querySelectorAll('[data-el]').forEach(function (e) { el[e.getAttribute('data-el')] = e; });

  var wide = window.matchMedia('(min-width: 1180px)');
  function applyView() {
    svg.setAttribute('viewBox', wide.matches ? VB_FULL : VB_COMPACT);
    svg.classList.toggle('is-compact', !wide.matches);
  }
  applyView();
  if (wide.addEventListener) wide.addEventListener('change', applyView); else wide.addListener(applyView);
  setObject(Math.floor(Math.random() * OBJECTS.length));

  // Reduced motion: a still picture of the gripper holding the part on the left table
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    render({ gx: CELL.pick, z: 1, s: cur.w / 2, ox: CELL.pick, oy: P - cur.bottom, oa: 1 });
    return;
  }
  render(stateAt(cur, phases, -1));

  // Wait for the intro to finish on a first visit
  var clock = document.documentElement.classList.contains('hero-anim') ? -1700 : -300;
  var raf = 0, last = 0, lastDraw = 0, visible = true;

  function frame(now) {
    raf = requestAnimationFrame(frame);
    clock += last ? Math.min(100, now - last) : 0;
    last = now;
    if (now - lastDraw < 33) return;              // about 30 frames a second is plenty here
    lastDraw = now;
    var len = total(phases);
    while (clock >= len) { clock -= len; setObject(idx + 1); len = total(phases); }
    render(stateAt(cur, phases, clock));
  }
  function start() { if (!raf && visible) { last = 0; raf = requestAnimationFrame(frame); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; visible ? start() : stop(); }).observe(fig);
  }
  start();
})();
