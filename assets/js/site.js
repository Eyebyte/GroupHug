/* Group Hug website, version 2.
   One idea runs through the page: the wall. The hero starts as just the logo. Scroll and it
   opens into a live wall, and the red shape becomes your post and takes its place in it. */
(function () {
  "use strict";
  var cfg = window.GH_SITE || {};
  var root = document.documentElement;
  var RM = window.matchMedia("(prefers-reduced-motion: reduce)");
  var rm = RM.matches;
  if (rm) root.classList.add("rm"); else root.classList.add("motion");
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var smooth = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  var devHost = location.protocol === "file:" || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || /[?&]slots\b/.test(location.search);
  var COLS = ["#5CC2E6", "#A98BFF", "#F08A5D", "#6DBA57", "#D9B45A", "#E58FB0"];
  var INK = "#1C1D21", PAPER = "#F6F5F2";

  function demoUrl(ex) {
    return (cfg.server || "") + "/play/?demo=1&w=" + ex.w + "&h=" + ex.h + "&settings=" + encodeURIComponent(JSON.stringify(ex.s || {}));
  }
  function mix(a, b, t) {
    var pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    var r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
    var g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
    var bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
    return "rgb(" + r + "," + g + "," + bl + ")";
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function qrMatrix(text) {
    if (typeof qrcode !== "function") return null;
    var q = qrcode(0, "M"); q.addData(text); q.make();
    var n = q.getModuleCount(), m = [];
    for (var r = 0; r < n; r++) { m[r] = []; for (var c = 0; c < n; c++) m[r][c] = q.isDark(r, c); }
    return m;
  }
  function qrSvg(text) {
    var m = qrMatrix(text); if (!m) return "";
    var n = m.length, q = 2, d = "";
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (m[r][c]) d += "M" + (c + q) + " " + (r + q) + "h1v1h-1z";
    return '<svg viewBox="0 0 ' + (n + 2 * q) + " " + (n + 2 * q) + '" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="' + INK + '"/></svg>';
  }
  function rand(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  /* ================= nav ================= */
  var nav = $("#nav"), menu = $(".menu", nav);
  function navState() { nav.classList.toggle("solid", window.scrollY > 24); }
  navState();
  window.addEventListener("scroll", navState, { passive: true });
  function setMenu(open) {
    nav.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", open ? "true" : "false");
    menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.style.overflow = open ? "hidden" : "";
  }
  menu.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
  $$("#navlinks a, .nav .cta").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); menu.focus(); } });
  if ("IntersectionObserver" in window) {
    var links = {};
    $$("#navlinks a").forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
    var navIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var a = links[e.target.id]; if (!a) return;
        if (e.isIntersecting) { $$("#navlinks a").forEach(function (x) { x.removeAttribute("aria-current"); }); a.setAttribute("aria-current", "true"); }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(links).forEach(function (id) { var s = document.getElementById(id); if (s) navIO.observe(s); });
  }

  /* ================= hero wall (canvas) ================= */
  var canvas = $("#wallCanvas"), ctx = canvas.getContext("2d");
  var hero = $(".hero"), pin = $(".hero-pin");
  var W = 0, H = 0, DPR = 1, tileCss = 0, gap = 0, tiles = [], rows = [], glows = [], heroOn = true, last = 0, lastGlow = 0;
  // The middle row stands still while the others glide. Its middle space is kept empty: that's where your post goes.
  var still = 0, top0 = 0, youIn = false;
  var NAMES = ["Priya", "Sam", "Mei", "Jordan", "Alex", "Zara", "Noah", "Lena", "Tom", "Aroha", "Leo", "Ivy"];
  var MSGS = ["Best night ever!", "Congrats Sam!", "Hello from table 9", "We did it!", "Room for everyone.", "Love you all", "Happy 30th, Mei!", "What a crowd!", "Dance floor. Now.", "Cheers to ten years"];
  var KINDS = "ppmpqpmppvpmppmpvpmppmppmpvpmp".split("");

  function makeTile(i, T) {
    var c = document.createElement("canvas"); c.width = c.height = T;
    var g = c.getContext("2d"), R = T * 0.12, col = COLS[i % 6], rnd = rand(i * 7919 + 13), kind = KINDS[i % KINDS.length];
    g.save(); rr(g, 0, 0, T, T, R); g.clip();
    if (kind === "p") {
      g.fillStyle = col; g.fillRect(0, 0, T, T);
      g.fillStyle = mix(col, "#ffffff", 0.3);
      g.beginPath(); g.arc(T * (0.15 + rnd() * 0.7), T * (0.12 + rnd() * 0.2), T * (0.14 + rnd() * 0.12), 0, 7); g.fill();
      var n = 1 + Math.floor(rnd() * 4);
      for (var layer = 0; layer < 2; layer++) {
        var cnt = layer === 0 ? Math.max(0, n - 1) : n;
        g.fillStyle = mix(col, INK, layer === 0 ? 0.28 : 0.55);
        for (var k = 0; k < cnt; k++) {
          var hr = T * (layer === 0 ? 0.07 : 0.09 + rnd() * 0.03);
          var x = T * ((k + 0.5 + (layer === 0 ? 0.5 : 0)) / (cnt + (layer === 0 ? 1 : 0))) + (rnd() - 0.5) * T * 0.08;
          var y = T * (layer === 0 ? 0.48 : 0.56 + rnd() * 0.08);
          g.beginPath(); g.arc(x, y, hr, 0, 7); g.fill();
          rr(g, x - hr * 1.6, y + hr * 1.2, hr * 3.2, T, hr * 1.3); g.fill();
        }
      }
      if (rnd() < 0.55) {
        var nm = NAMES[i % NAMES.length]; g.font = "700 " + Math.round(T * 0.07) + "px Gabarito, sans-serif";
        var tw = g.measureText(nm).width, ph = T * 0.12;
        g.fillStyle = PAPER; rr(g, T * 0.06, T - ph - T * 0.06, tw + T * 0.08, ph, ph / 2); g.fill();
        g.fillStyle = INK; g.textBaseline = "middle"; g.fillText(nm, T * 0.1, T - ph / 2 - T * 0.06 + T * 0.004);
      }
    } else if (kind === "m") {
      var mi = KINDS.slice(0, i).filter(function (k) { return k === "m"; }).length;
      var bgm = [PAPER, "#ffffff", col][mi % 3];
      g.fillStyle = bgm; g.fillRect(0, 0, T, T);
      var fs = T * 0.14; g.font = "800 " + Math.round(fs) + "px Gabarito, sans-serif"; g.fillStyle = INK; g.textBaseline = "alphabetic";
      var words = MSGS[mi % MSGS.length].split(" "), lines = [], line = "";
      words.forEach(function (w) { var t = line ? line + " " + w : w; if (g.measureText(t).width > T * 0.8 && line) { lines.push(line); line = w; } else line = t; });
      lines.push(line);
      lines.forEach(function (l, j) { g.fillText(l, T * 0.1, T * 0.12 + fs * (j + 0.85)); });
      g.font = "600 " + Math.round(T * 0.065) + "px Gabarito, sans-serif"; g.fillStyle = mix(bgm === col ? col : "#888888", INK, 0.55);
      g.fillText(NAMES[(mi * 5 + 3) % NAMES.length], T * 0.1, T * 0.88);
    } else if (kind === "v") {
      g.fillStyle = "#26282E"; g.fillRect(0, 0, T, T);
      g.font = "800 " + Math.round(T * 0.1) + "px Gabarito, sans-serif"; g.fillStyle = PAPER;
      g.fillText(["Best dressed?", "Song for later?", "Dessert first?"][i % 3], T * 0.1, T * 0.2);
      var vals = [0.62, 0.27, 0.11].map(function (v, j) { return v + (j === 0 ? (rnd() - 0.5) * 0.2 : 0); });
      vals.forEach(function (v, j) {
        var y0 = T * (0.34 + j * 0.2);
        g.fillStyle = "rgba(255,255,255,.08)"; rr(g, T * 0.1, y0, T * 0.8, T * 0.12, T * 0.04); g.fill();
        g.fillStyle = COLS[(i + j * 2) % 6]; rr(g, T * 0.1, y0, T * 0.8 * clamp(v, 0.08, 1), T * 0.12, T * 0.04); g.fill();
      });
    } else if (kind === "q") {
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, T, T);
      var m = qrMatrix(cfg.site || "https://grouphug.social");
      if (m) {
        var n2 = m.length, s = Math.floor(T * 0.6 / n2), ox = (T - s * n2) / 2, oy = T * 0.1;
        g.fillStyle = INK;
        for (var r = 0; r < n2; r++) for (var cc = 0; cc < n2; cc++) if (m[r][cc]) g.fillRect(ox + cc * s, oy + r * s, s, s);
      }
      g.font = "800 " + Math.round(T * 0.11) + "px Gabarito, sans-serif"; g.fillStyle = INK; g.textAlign = "center";
      g.fillText("Squeeze in.", T / 2, T * 0.89);
    }
    g.restore();
    return c;
  }

  function buildWall() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = pin.clientWidth; H = pin.clientHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    var want = clamp(Math.round(H / (W < 700 ? 5.2 : 4.3)), 96, 280);
    if (Math.abs(want - tileCss) > tileCss * 0.1 || !tiles.length) {
      tileCss = want; tiles = [];
      var T = Math.round(tileCss * DPR);
      for (var i = 0; i < KINDS.length; i++) tiles.push(makeTile(i, T));
    }
    gap = Math.round(tileCss * 0.08);
    // Rows are laid out around the still one. It sits a little below the logo, so your post drops
    // down through the middle of the logo into it, and the logo opens onto posts, not the empty space.
    var step = tileCss + gap, yc = H * (W < 700 ? 0.63 : 0.61), keep = rows;
    var up = Math.ceil((yc + tileCss / 2) / step), down = Math.ceil((H - yc + tileCss / 2) / step);
    still = up; top0 = yc - tileCss / 2 - up * step;
    rows = [];
    for (var r = 0; r <= up + down; r++) {
      var d = Math.abs(r - up);
      rows.push({ pos: keep[r] && d ? keep[r].pos : -r * step * 0.37, v: d === 0 ? 0 : (d % 2 ? -1 : 1) * (16 + ((r * 7) % 11)) });
    }
    rows[up].pos = W / 2 - tileCss / 2;   // its space for you is in the middle of the row
  }
  function keptSpace(x, y) {
    var R = tileCss * 0.12;
    ctx.save();
    ctx.fillStyle = "rgba(246,245,242,.045)"; rr(ctx, x, y, tileCss, tileCss, R); ctx.fill();
    ctx.strokeStyle = "rgba(246,245,242,.32)"; ctx.lineWidth = 2; ctx.setLineDash([tileCss * 0.07, tileCss * 0.05]);
    rr(ctx, x + 1, y + 1, tileCss - 2, tileCss - 2, R - 1); ctx.stroke();
    ctx.restore();
  }
  var PHOTOS = KINDS.map(function (k, i) { return k === "p" ? i : -1; }).filter(function (i) { return i >= 0; });
  function tileAt(r, k) { var h = (Math.imul(r + 11, 73856093) ^ Math.imul(k + 1000, 19349663)) >>> 0; return rows[r] && rows[r].photo ? PHOTOS[h % PHOTOS.length] : h % tiles.length; }

  function drawWall(now) {
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    var step = tileCss + gap, top = top0;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = "#24262B"; ctx.fillRect(0, 0, W, H);
    if (!rm && now - lastGlow > 2100) {
      lastGlow = now;
      var rr0 = Math.floor(Math.random() * rows.length), row0 = rows[rr0];
      var kk = Math.floor((W * (0.15 + Math.random() * 0.7) - row0.pos) / step);
      if (rr0 === still && kk === 0) kk = Math.random() < 0.5 ? -1 : 1;
      glows.push({ r: rr0, k: kk, t: now });
      if (glows.length > 3) glows.shift();
    }
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r]; row.pos += row.v * dt;
      var y = top + r * step, k0 = Math.floor(-row.pos / step) - 1, k1 = k0 + Math.ceil(W / step) + 2;
      var hy = H / 2 + (L.cy - H / 2) / 1.18, hr = HOLE * L.k / 1.18 + 4;
      row.photo = y < hy + hr && y + tileCss > hy - hr;
      for (var k = k0; k <= k1; k++) {
        var x = k * step + row.pos;
        if (r === still && k === 0) { if (!youIn) keptSpace(x, y); continue; }
        var img = tiles[tileAt(r, k)], glow = 0;
        for (var j = 0; j < glows.length; j++) {
          if (glows[j].r === r && glows[j].k === k) { var a = (now - glows[j].t) / 1800; if (a < 1) glow = Math.sin(Math.PI * Math.min(1, a * 1.25)) * (1 - a * 0.4); }
        }
        if (glow > 0.01) {
          var sc = 1 + 0.05 * glow, cx = x + tileCss / 2, cy = y + tileCss / 2;
          ctx.save(); ctx.shadowColor = "rgba(255,255,255," + (0.85 * glow).toFixed(3) + ")"; ctx.shadowBlur = 34 * glow;
          ctx.drawImage(img, cx - (tileCss * sc) / 2, cy - (tileCss * sc) / 2, tileCss * sc, tileCss * sc); ctx.restore();
        } else ctx.drawImage(img, x, y, tileCss, tileCss);
      }
    }
  }
  /* ================= the hug: the logo opens into the wall =================
     The six shapes of the Group Hug mark, drawn from the logo file. At the top it's just the logo.
     Scroll and the middle opens onto the wall as the black fades away, the five white shapes swing
     open into posts and fly past, and the red one opens into your post and goes straight to the
     space kept for it in the row that stands still. It lands as the hero ends, so the page
     carries on scrolling the moment your post is in place. */
  var hug = $("#hugCanvas"), hx = hug.getContext("2d");
  var MARK = "M-52.91 -41.49 L-52.09 -41.95 L-51.25 -42.63 L-45.65 -48.20 L-37.83 -55.15 L-36.29 -56.17 L-33.93 -56.98 L-30.85 -59.11 L-28.70 -60.40 L-24.00 -62.53 L-18.53 -64.49 L-13.56 -65.85 L-3.06 -68.34 L-0.44 -69.14 L2.77 -70.31 L6.54 -71.89 L10.16 -73.69 L14.33 -76.14 L18.41 -78.91 L21.87 -81.54 L25.21 -84.31 L27.26 -86.23 L29.20 -88.32 L34.82 -95.04 L41.25 -103.95 L44.91 -108.73 L47.87 -112.23 L51.03 -115.58 L55.42 -119.82 L58.95 -122.81 L62.60 -125.56 L67.88 -128.94 L68.67 -129.66 L68.76 -130.58 L68.68 -132.88 L68.37 -135.28 L67.55 -138.47 L66.07 -143.05 L64.63 -146.86 L62.98 -150.51 L61.09 -154.10 L58.98 -157.66 L57.05 -160.57 L54.50 -164.01 L51.76 -167.34 L49.35 -169.96 L46.79 -172.42 L43.51 -175.23 L40.11 -177.84 L37.21 -179.83 L34.27 -181.65 L31.29 -183.30 L28.25 -184.78 L24.49 -186.37 L21.27 -187.55 L17.96 -188.58 L14.58 -189.47 L11.11 -190.19 L7.59 -190.73 L4.72 -191.02 L-2.61 -191.25 L-6.28 -191.13 L-9.89 -190.84 L-16.23 -189.84 L-19.66 -189.04 L-23.02 -188.08 L-26.30 -186.97 L-29.49 -185.72 L-32.59 -184.32 L-35.61 -182.77 L-38.61 -181.05 L-41.58 -179.14 L-44.49 -177.07 L-47.32 -174.83 L-52.14 -170.42 L-54.64 -167.78 L-56.99 -165.02 L-59.19 -162.17 L-61.22 -159.24 L-64.10 -154.46 L-66.82 -148.99 L-69.05 -143.32 L-70.64 -138.04 L-71.82 -132.54 L-72.57 -126.88 L-72.87 -121.08 L-72.71 -115.26 L-72.28 -110.97 L-71.47 -106.09 L-70.33 -101.36 L-68.89 -96.78 L-67.40 -92.99 L-65.09 -88.03 L-63.53 -85.01 L-60.75 -80.26 L-59.42 -77.70 L-58.56 -75.57 L-58.10 -74.04 L-55.79 -63.90 L-54.97 -59.50 L-54.11 -52.76 L-53.59 -43.99 L-53.28 -42.36Z";
  var BLOB = window.Path2D ? new Path2D(MARK) : null;
  var BCX = -7.6, BCY = -125.68, BLEN = Math.hypot(BCX, BCY), HOLE = 66.3, OUTER = 191.3, POST = 150, RED = "#E5383B";
  var BLOBS = [30, 90, 150, 210, 270, 330], TILT = [0, 7, -6, 5, -8, 6], PICK = [0, 1, 3, 5, 8, 10];
  var L = { W: 0, H: 0, cx: 0, cy: 0, k: 1, R: 1, far: 1, maxS: 10 }, P = 0, you = null, glowT = 0, landed = false;
  var intro = $("#heroIntro");
  var D2R = Math.PI / 180;
  function lerp(a, b, t) { return a + (b - a) * t; }
  // The timeline, as parts of the hero's scroll (0 = top of the page, 1 = the hero lets go).
  var T_INTRO = [0, 0.07],    // the words and the scroll cue fade
      T_OPEN = [0, 0.08],     // the middle of the logo opens onto the wall
      T_BLACK = [0.06, 0.55], // the black fades away
      T_FLY = [0.03, 0.97],   // you fly through: the white shapes swing open into posts and pass
      T_YOU = [0.04, 0.24],   // the red shape opens into your post
      T_MOVE = [0.05, 0.99];  // your post goes from the logo to its place, without stopping
  function seg(p, a) { return smooth((p - a[0]) / (a[1] - a[0])); }
  // an even glide with soft ends, so your post never seems to stop on the way
  function glide(p, a) { var x = clamp((p - a[0]) / (a[1] - a[0]), 0, 1); return 0.4 * x + 0.6 * smooth(x); }
  function camScale(p) { return 1.18 - 0.18 * seg(p, T_FLY); }

  function makeYou(T) {
    var c = document.createElement("canvas"); c.width = c.height = T;
    var g = c.getContext("2d");
    g.save(); rr(g, 0, 0, T, T, T * 0.12); g.clip();
    g.fillStyle = RED; g.fillRect(0, 0, T, T);
    g.fillStyle = mix(RED, "#ffffff", 0.26); g.beginPath(); g.arc(T * 0.76, T * 0.2, T * 0.19, 0, 7); g.fill();
    g.fillStyle = mix(RED, INK, 0.3);
    [[0.2, 0.5, 0.07], [0.8, 0.52, 0.07]].forEach(function (b) {
      g.beginPath(); g.arc(T * b[0], T * b[1], T * b[2], 0, 7); g.fill(); rr(g, T * (b[0] - b[2] * 1.6), T * (b[1] + b[2] * 1.2), T * b[2] * 3.2, T, T * b[2] * 1.3); g.fill();
    });
    var hr = T * 0.1, x = T * 0.5, y = T * 0.56;
    g.fillStyle = g.strokeStyle = mix(RED, INK, 0.55);
    g.beginPath(); g.arc(x, y, hr, 0, 7); g.fill(); rr(g, x - hr * 1.6, y + hr * 1.2, hr * 3.2, T, hr * 1.3); g.fill();
    g.lineCap = "round"; g.lineWidth = hr * 0.75;
    g.beginPath(); g.moveTo(x + hr * 1.15, y + hr * 1.9); g.lineTo(x + hr * 2.1, y - hr * 0.7); g.stroke();
    g.font = "800 " + Math.round(T * 0.075) + "px Gabarito, sans-serif";
    var tw = g.measureText("You").width, ph = T * 0.13;
    g.fillStyle = PAPER; rr(g, T * 0.06, T - ph - T * 0.06, tw + T * 0.09, ph, ph / 2); g.fill();
    g.fillStyle = INK; g.textBaseline = "middle"; g.fillText("You", T * 0.105, T - ph / 2 - T * 0.06 + T * 0.004);
    g.restore();
    return c;
  }

  function layoutHug() {
    var w = pin.clientWidth, h = pin.clientHeight, phone = w < 700;
    L.W = w; L.H = h;
    hug.width = Math.round(w * DPR); hug.height = Math.round(h * DPR);
    L.R = Math.min(h * (phone ? 0.2 : 0.235), w * 0.36);
    L.k = L.R / OUTER; L.cx = w / 2; L.cy = h * (phone ? 0.34 : 0.39);
    L.far = Math.max(Math.hypot(L.cx, L.cy), Math.hypot(w - L.cx, L.cy), Math.hypot(L.cx, h - L.cy), Math.hypot(w - L.cx, h - L.cy));
    L.maxS = (L.far * 1.08) / (HOLE * L.k);
    intro.style.top = (L.cy + L.R + Math.max(16, h * 0.03)) + "px"; intro.style.bottom = "auto";
    you = makeYou(Math.min(1200, Math.round(Math.max(tileCss * 1.12, POST * L.k * 1.12) * DPR)));
  }

  function drawHug(now) {
    if (!BLOB) return;
    var g = hx, W = L.W, H = L.H, k = L.k, p = rm ? 0 : P;
    var e = seg(p, T_FLY), s = Math.exp(Math.log(L.maxS) * Math.pow(e, 1.4)), hole = HOLE * k * s;
    g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H);
    // the page: black, with the middle of the logo opening onto the wall, then fading away
    var black = 1 - seg(p, T_BLACK), open = seg(p, T_OPEN);
    if (black > 0.003 && hole < L.far) {
      g.globalAlpha = black; g.fillStyle = "#16171A"; g.fillRect(0, 0, W, H);
      if (open > 0) {
        g.globalCompositeOperation = "destination-out"; g.globalAlpha = open;
        g.beginPath(); g.arc(L.cx, L.cy, hole, 0, 7); g.fill();
        g.globalCompositeOperation = "source-over";
      }
      g.globalAlpha = 1;
    }
    var ring = 32 * Math.pow(e, 1.2) * D2R, push = 170 * Math.pow(e, 1.5), morph = smooth((e - 0.08) / 0.26);
    // the five white shapes swing open and turn into posts as they pass
    if (e < 0.995) for (var i = 1; i < 6; i++) {
      var a = BLOBS[i] * D2R;
      g.save();
      g.translate(L.cx, L.cy); g.rotate(ring); g.scale(k * s, k * s); g.rotate(a);
      g.translate((BCX / BLEN) * push, (BCY / BLEN) * push);
      var fadeB = 1 - smooth((morph - 0.55) / 0.45);
      if (fadeB > 0) { g.globalAlpha = fadeB; g.fillStyle = "#FFFFFF"; g.fill(BLOB); g.globalAlpha = 1; }
      if (morph > 0 && tiles.length) {
        g.translate(BCX, BCY); g.rotate(-(ring + a) + TILT[i] * morph * D2R);
        var z = POST, ir = Math.pow(morph, 1.2) * z * 0.76;
        if (morph < 1) { g.beginPath(); g.arc(0, 0, ir, 0, 7); g.clip(); }
        g.drawImage(tiles[PICK[i]], -z / 2, -z / 2, z, z);
      }
      g.restore();
    }
    // The red one is you. It leaves the logo from where it sits, curves through the middle and goes
    // straight to the space kept for it, growing to the size of the posts around it. No stop on the way.
    var a0 = BLOBS[0] * D2R, c0 = Math.cos(a0), s0 = Math.sin(a0);
    var sx = L.cx + k * (BCX * c0 - BCY * s0), sy = L.cy + k * (BCX * s0 + BCY * c0);
    var cs = camScale(p), row = rows[still];
    var ex = W / 2 + ((row ? row.pos : W / 2 - tileCss / 2) + tileCss / 2 - W / 2) * cs;
    var ey = H / 2 + (top0 + still * (tileCss + gap) + tileCss / 2 - H / 2) * cs;
    var mR = rm ? 0 : seg(p, T_YOU), t = rm ? 0 : glide(p, T_MOVE), u = 1 - t;
    var px = u * u * sx + 2 * u * t * L.cx + t * t * ex, py = u * u * sy + 2 * u * t * L.cy + t * t * ey;
    var lift = Math.sin(Math.PI * t);
    var Z = Math.exp(lerp(Math.log(k), Math.log((tileCss * cs) / POST), t)) * (1 + 0.1 * lift);
    if (t > 0.999) { if (!landed) { landed = true; glowT = now; } } else if (t < 0.97) landed = false;
    youIn = landed;
    var glow = landed ? Math.sin(Math.PI * Math.min(1, (now - glowT) / 1100)) : 0;
    g.save(); g.translate(px, py);
    var fadeR = 1 - smooth((mR - 0.55) / 0.45);
    if (fadeR > 0) {
      g.save(); g.rotate(a0); g.scale(Z, Z); g.translate(-BCX, -BCY);
      g.globalAlpha = fadeR; g.fillStyle = RED; g.fill(BLOB); g.restore();
    }
    if (mR > 0 && you) {
      var sz = POST * Z;
      g.rotate(7 * D2R * u);
      if (mR < 1) { g.beginPath(); g.arc(0, 0, Math.pow(mR, 1.2) * sz * 0.76, 0, 7); g.clip(); }
      else if (glow > 0.01) { g.shadowColor = "rgba(255,255,255," + (0.75 * glow).toFixed(3) + ")"; g.shadowBlur = 64 * glow; }
      else if (lift > 0.02) { g.shadowColor = "rgba(0,0,0," + (0.5 * lift).toFixed(3) + ")"; g.shadowBlur = 44 * lift; g.shadowOffsetY = 20 * lift; }
      g.drawImage(you, -sz / 2, -sz / 2, sz, sz);
    }
    g.restore();
  }

  var raf = 0;
  function loop(now) {
    raf = 0;
    if (!heroOn || document.hidden) { last = 0; return; }
    drawWall(now);
    drawHug(now);
    if (!rm) raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }

  function heroScroll() {
    if (rm) return;
    // pinned for exactly the length of the move: P reaches 1 as your post lands, and the page lets go
    var rect = hero.getBoundingClientRect(), span = rect.height - pin.clientHeight;
    P = span > 0 ? clamp(-rect.top / span, 0, 1) : 0;
    canvas.style.transform = "scale(" + camScale(P).toFixed(4) + ")";
    var fade = clamp((P - T_INTRO[0]) / (T_INTRO[1] - T_INTRO[0]), 0, 1);
    intro.style.opacity = (1 - fade).toFixed(3);
    intro.style.transform = "translateY(" + (fade * 30).toFixed(1) + "px)";
    intro.style.visibility = fade > 0.999 ? "hidden" : "";
  }

  // a still of the wall, for headlines you can see the wall through
  function wallImage() {
    if (root.style.getPropertyValue("--wallimg")) return;
    var c = document.createElement("canvas"), g = c.getContext("2d"), step = 100, t = 92;
    c.width = 1200; c.height = 800; g.fillStyle = "#3D4048"; g.fillRect(0, 0, 1200, 800);
    for (var r = 0; r < 8; r++) {
      var shift = (r % 2) * 50;
      for (var k = -1; k < 13; k++) g.drawImage(tiles[tileAt(r + 3, ((k % 12) + 12) % 12)], k * step + shift + 4, r * step + 4, t, t);
    }
    try {
      root.style.setProperty("--wallimg", "url(" + c.toDataURL("image/jpeg", 0.86) + ")");
      $$(".walltext").forEach(function (el) { el.classList.add("wt-on"); });
    } catch (e) {}
  }

  function drawOnce() { last = 0; var t = performance.now(); drawWall(t); drawHug(t); }
  function startHero() {
    buildWall(); layoutHug(); heroScroll(); wallImage();
    if (rm) { drawOnce(); return; }
    kick();
  }
  var fontsReady = (document.fonts && document.fonts.load) ? Promise.all([document.fonts.load('800 100px "Gabarito"'), document.fonts.load('700 20px "Gabarito"'), document.fonts.load('600 20px "Gabarito"')]).catch(function () {}) : Promise.resolve();
  fontsReady.then(startHero);
  var rT = 0, lastW = window.innerWidth, lastH = window.innerHeight;
  window.addEventListener("resize", function () {
    clearTimeout(rT);
    rT = setTimeout(function () {
      if (window.innerWidth === lastW && Math.abs(window.innerHeight - lastH) < 120) return; // phone address bar
      lastW = window.innerWidth; lastH = window.innerHeight;
      buildWall(); layoutHug(); heroScroll(); if (rm) drawOnce(); else kick();
    }, 150);
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { heroOn = es[0].isIntersecting; if (heroOn) kick(); }).observe(hero);
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) kick(); });

  /* ================= scroll-driven bits ================= */
  var behind = $$(".card-behind"), ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false; heroScroll();
      if (rm) return;
      var vh = window.innerHeight;
      behind.forEach(function (b) {
        var r = b.parentNode.getBoundingClientRect(); if (r.bottom < -100 || r.top > vh + 100) return;
        var t = clamp((vh - r.top) / (vh + r.height), 0, 1), flip = b.closest(".flip") ? -1 : 1;
        b.style.transform = "rotate(" + (flip * (9 - 7 * t)).toFixed(2) + "deg) translateY(" + ((0.5 - t) * 50).toFixed(1) + "px)";
      });
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ================= headings rise word by word ================= */
  if (!rm && "IntersectionObserver" in window) {
    var hIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); hIO.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -12% 0px" });
    $$("main .big, .contact .giant").forEach(function (h) {
      if (h.closest(".hero") || h.classList.contains("walltext")) return;
      var words = h.textContent.trim().split(/\s+/);
      h.setAttribute("aria-label", h.textContent.trim());
      h.innerHTML = words.map(function (w, i) { return '<span class="w" aria-hidden="true"><span style="transition-delay:' + (i * 0.06).toFixed(2) + 's">' + w.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</span></span>"; }).join(" ");
      h.classList.add("split"); hIO.observe(h);
    });
  }

  /* ================= video slots ================= */
  var vIO = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var el = e.target, v = $("video", el); if (!v) return;
      if (e.isIntersecting) {
        if (!v.dataset.tried) { v.dataset.tried = "1"; v.src = "assets/video/" + el.dataset.slot + ".mp4"; v.load(); }
        else if (el.classList.contains("ready") && !rm) v.play().catch(function () {});
        el._in = true;
      } else { el._in = false; if (!v.paused) v.pause(); }
    });
  }, { rootMargin: "300px 0px" }) : null;
  $$(".vslot").forEach(function (el) {
    var v = $("video", el), slot = el.dataset.slot;
    if (el.dataset.poster) {
      var img = new Image(); img.src = el.dataset.poster; img.alt = ""; img.loading = "lazy"; img.decoding = "async";
      el.insertBefore(img, el.firstChild); el.classList.add("has-poster");
    } else {
      var lab = document.createElement("div"); lab.className = "slot-label";
      lab.innerHTML = '<i aria-hidden="true"></i><b></b>' + (devHost ? "<span></span>" : "");
      $("b", lab).textContent = el.dataset.label || "Video";
      if (devHost) $("span", lab).textContent = "assets/video/" + slot + ".mp4";
      el.appendChild(lab);
    }
    if (!v) return;
    v.setAttribute("aria-label", el.dataset.label || "Video");
    if (rm) v.controls = true;
    v.addEventListener("loadeddata", function () { el.classList.add("ready"); if (el._in && !rm) v.play().catch(function () {}); });
    if (vIO) vIO.observe(el);
  });

  /* ================= try it live ================= */
  var LD = cfg.liveDemo || {}, ex = cfg.examples || [];
  var qrBox = $("#tryQr"), joinBtn = $("#tryJoin");
  if (LD.joinUrl) { qrBox.innerHTML = qrSvg(LD.joinUrl); joinBtn.href = LD.joinUrl; }
  else {
    qrBox.innerHTML = '<p class="ph">' + (devHost ? "The live demo's QR code appears here once its join link is in config.js" : "The live demo wall opens soon.") + "</p>";
    joinBtn.hidden = true;
  }
  var tryFrame = $("#tryFrame"), tryUrl = LD.screenUrl || (ex[0] ? demoUrl(ex[0]) : "");
  if (!LD.screenUrl) { $("#tryBadge").textContent = "Sample posts"; $("#tryNote").textContent = "The real Group Hug player, running with sample posts. The live demo wall resets every day."; }
  function lazyFrame(frame, getUrl, onShow, onHide) {
    if (!("IntersectionObserver" in window)) { frame.src = getUrl(); return; }
    new IntersectionObserver(function (es) {
      var on = es[0].isIntersecting, url = getUrl();
      if (on && url && frame.getAttribute("src") !== url) { frame.src = url; onShow && onShow(); }
      if (!on && frame.getAttribute("src") && frame.getAttribute("src") !== "about:blank") { frame.src = "about:blank"; onHide && onHide(); }
    }, { rootMargin: "200px 0px" }).observe(frame.parentNode);
  }
  if (tryUrl) lazyFrame(tryFrame, function () { return tryUrl; });

  /* ================= examples ================= */
  var list = [];
  if (LD.screenUrl) list.push({ name: "Live demo wall", note: "Post to it from your phone", url: LD.screenUrl, shot: "classic", w: 1920, h: 1080 });
  ex.forEach(function (e) { list.push({ name: e.name, note: e.note, url: demoUrl(e), shot: e.shot, w: e.w, h: e.h }); });
  var exList = $("#exList"), exFrame = $("#exFrame"), exShot = $("#exShot"), exBox = $("#exFrameBox"), cur = -1, exSeen = false;
  list.forEach(function (e, i) {
    var b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-pressed", "false");
    b.innerHTML = '<img alt="" loading="lazy" decoding="async"><span><b></b><small></small></span>';
    $("img", b).src = "assets/img/product/" + e.shot + ".jpg"; $("b", b).textContent = e.name; $("small", b).textContent = e.note;
    b.addEventListener("click", function () { pick(i); });
    exList.appendChild(b);
  });
  function pick(i) {
    if (i === cur) return; cur = i; var e = list[i];
    $$("button", exList).forEach(function (b, j) { b.setAttribute("aria-pressed", j === i ? "true" : "false"); });
    exShot.src = "assets/img/product/" + e.shot + ".jpg"; exShot.alt = e.name + " design"; exShot.classList.remove("gone");
    exBox.style.aspectRatio = e.w + "/" + e.h;
    exBox.style.maxWidth = e.h > e.w ? "min(100%, calc(72vh * " + (e.w / e.h).toFixed(4) + "))" : "";
    exBox.style.marginInline = e.h > e.w ? "auto" : "";
    $("#exName").textContent = e.name; $("#exNote").textContent = e.note;
    var open = $("#exOpen"); open.href = e.url; open.setAttribute("aria-label", "Open the " + e.name + " wall full screen in a new tab");
    if (exSeen) exFrame.src = e.url;
  }
  exFrame.addEventListener("load", function () {
    if (exFrame.getAttribute("src") && exFrame.getAttribute("src") !== "about:blank") setTimeout(function () { exShot.classList.add("gone"); }, 1200);
  });
  if (list.length) {
    pick(0);
    lazyFrame(exFrame, function () { exSeen = true; return list[cur].url; }, null, function () { exShot.classList.remove("gone"); });
  }

  /* ================= the features behave like a wall ================= */
  var feats = $$(".feat"), featT = 0, featsOn = false;
  function lightOne() {
    if (!featsOn) return;
    var pool = feats.filter(function (f) { return !f.matches(":hover") && !f.classList.contains("on"); });
    var f = pool[Math.floor(Math.random() * pool.length)];
    if (f) { f.classList.add("on"); setTimeout(function () { f.classList.remove("on"); }, 1700); }
    featT = setTimeout(lightOne, 1900);
  }
  if (!rm && "IntersectionObserver" in window && feats.length) {
    new IntersectionObserver(function (es) {
      featsOn = es[0].isIntersecting; clearTimeout(featT); if (featsOn) featT = setTimeout(lightOne, 700);
    }, { threshold: 0.25 }).observe($("#feats"));
  }

  /* ================= numbers ================= */
  var nums = $$("#nums b[data-to]");
  if (!rm && "IntersectionObserver" in window) {
    var plus = function (b) { return b.hasAttribute("data-plus") ? "+" : ""; };
    nums.forEach(function (b) { if (+b.dataset.to > 0) b.textContent = "0" + plus(b); });
    var nIO = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return; nIO.disconnect();
      var t0 = performance.now();
      (function tick(now) {
        var t = clamp((now - t0) / 1500, 0, 1), k = 1 - Math.pow(1 - t, 3);
        nums.forEach(function (b) { b.textContent = String(Math.round(+b.dataset.to * k)) + plus(b); });
        if (t < 1) requestAnimationFrame(tick);
      })(t0);
    }, { threshold: 0.4 });
    nIO.observe($("#nums"));
  }

  /* ================= contact details from config ================= */
  var C = cfg.contact || {};
  $$(".clink").forEach(function (a) {
    var k = a.dataset.c, b = $("b", a);
    if (k === "phone" && C.phone) { a.href = "tel:" + (C.phoneLink || C.phone.replace(/\s/g, "")); b.textContent = C.phone; }
    if (k === "email" && C.email) { a.href = "mailto:" + C.email + "?subject=Planning%20a%20Group%20Hug%20wall"; b.textContent = C.email; }
    if (k === "facebook" && C.facebook) a.href = C.facebook;
  });
  var yr = $("#yr"); if (yr) yr.textContent = String(new Date().getFullYear());

  RM.addEventListener && RM.addEventListener("change", function () { location.reload(); });
})();
