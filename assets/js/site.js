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

  // An example plays a real screen on the Group Hug server in preview mode: its own design, posts and widgets,
  // without the server counting the visitor as that screen. With no key, the player's sample posts and a design.
  function demoUrl(ex) {
    if (ex.key) return (cfg.server || "") + "/play/" + encodeURIComponent(ex.key) + "?preview=1";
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
  // Names on the photo posts: every one different, and none of them the people who wrote the messages,
  // so no name is ever on the wall twice.
  var NAMES = ["Priya", "Sam", "Mei", "Alex", "Zara", "Noah", "Lena", "Tom", "Aroha", "Ivy", "Maya", "Ruby", "Finn", "Isla", "Jack", "Ella", "Max", "Nina", "Oscar", "Tara", "Ben", "Chloe", "Rosa",
    "Aisha", "Luca", "Hana", "Theo", "Sofia", "Raj", "Grace", "Mateo", "Freya", "Omar", "Lily", "Arlo", "Zoe", "Hugo", "Anika", "Eli", "Mila"];
  var nameN = 0, taken = {};
  function nextName() {
    for (var g = 0; g < NAMES.length; g++) {
      var n = NAMES[nameN++ % NAMES.length];
      if (!taken[n]) { taken[n] = 1; return n; }
    }
    return "";                                       // more photos than names: no name rather than a twin
  }
  var MSGS = ["Best night ever!", "Congrats Sam!", "Hello from table 9", "We did it!", "Room for everyone.", "Love you all", "Happy 30th, Mei!", "What a crowd!", "Dance floor. Now.", "Cheers to ten years"];
  // What's on the wall: the photos, promo posts and YOU from config.js (assets/img/wall), a QR code and some messages.
  var WALL = cfg.wall || {}, WALLDIR = "assets/img/wall/";
  var TILES = [];
  (WALL.photos || []).forEach(function (f) { TILES.push({ kind: "p", src: WALLDIR + f }); });
  // video posts: a still (the same name, .jpg) shows until the whole clip has downloaded, then it plays
  var VIDDIR = "assets/video/wall/";
  (WALL.videos || []).forEach(function (f) { TILES.push({ kind: "v", src: VIDDIR + f.replace(/\.mp4$/i, ".jpg"), video: VIDDIR + f }); });
  (WALL.promos || []).forEach(function (f) { TILES.push({ kind: "i", src: WALLDIR + f }); });   // optional: images of posts, shown as they are
  TILES.push({ kind: "q" });
  (WALL.messages || [0, 2, 4, 5, 6, 9].map(function (k, j) { return { text: MSGS[k], name: NAMES[(j * 5 + 3) % NAMES.length] }; }))
    .forEach(function (m, j) { if (m && m.text) { TILES.push({ kind: "m", text: String(m.text), name: String(m.name || ""), mi: j }); taken[String(m.name || "")] = 1; } });
  (WALL.widgets || []).forEach(function (w) { if (w && w.type) TILES.push({ kind: "w", w: w }); });
  var IMGS = {}, imgsLeft = 0, YOU_SRC = WALL.you ? WALLDIR + WALL.you : "";
  function loadImg(src, done) {
    if (!src || IMGS[src]) return;
    var im = new Image(); IMGS[src] = im; imgsLeft++;
    im.onload = im.onerror = function () { imgsLeft--; done(); };
    im.decoding = "async"; im.src = src;
  }
  function ready(src) { var im = IMGS[src]; return im && im.complete && im.naturalWidth > 0 ? im : null; }
  function cover(g, im, T) {   // fill the square with the image, cropped to fit
    var iw = im.naturalWidth, ih = im.naturalHeight, sc = Math.max(T / iw, T / ih);
    g.drawImage(im, (T - iw * sc) / 2, (T - ih * sc) / 2, iw * sc, ih * sc);
  }
  function namePill(g, T, nm, bold) {
    g.font = (bold ? "800 " : "700 ") + Math.round(T * (bold ? 0.075 : 0.07)) + "px Gabarito, sans-serif";
    var tw = g.measureText(nm).width, ph = T * (bold ? 0.13 : 0.12);
    g.fillStyle = PAPER; rr(g, T * 0.06, T - ph - T * 0.06, tw + T * (bold ? 0.09 : 0.08), ph, ph / 2); g.fill();
    g.fillStyle = INK; g.textBaseline = "middle"; g.fillText(nm, T * (bold ? 0.105 : 0.1), T - ph / 2 - T * 0.06 + T * 0.004);
  }

  /* Group Hug widgets, drawn the way the wall draws them in a square (sizes from the wall's own styles,
     where 1 unit = 1% of the square). Results are made up afresh on every page load and every reshuffle. */
  var WBG = { thisorthat: "#FFFFFF", poll: "#A98BFF", clock: "#5CC2E6", fundraiser: "#161617" };
  function lightBg(hex) {   // dark text on light posts, light text on dark ones
    var v = parseInt(String(hex).replace("#", ""), 16); if (isNaN(v)) return false;
    var f = function (c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    return 0.2126 * f((v >> 16) & 255) + 0.7152 * f((v >> 8) & 255) + 0.0722 * f(v & 255) > 0.3;
  }
  function fmtN(n) { try { return Number(n).toLocaleString("en-AU"); } catch (e) { return String(n); } }
  function rollVotes() {
    TILES.forEach(function (t) {
      if (t.kind !== "w") return;
      var w = t.w, n = Math.max(0, Math.round(+w.votes || 0)), r = Math.random;
      if (w.type === "thisorthat") { var a = Math.round(n * (0.18 + r() * 0.64)); t.tally = { a: a, b: n - a }; }
      else if (w.type === "poll") {
        var k = (w.options || []).length, wt = [], sum = 0, cnt = [], left = n;
        for (var i = 0; i < k; i++) { wt.push(0.3 + r()); sum += wt[i]; }
        for (i = 0; i < k; i++) { cnt.push(Math.floor((wt[i] / sum) * n)); left -= cnt[i]; }
        while (left-- > 0) cnt[Math.floor(r() * k)]++;
        t.tally = { n: n, c: cnt };
      } else if (w.type === "fundraiser") {
        var goals = (w.goals || [w.goal || 20000]).filter(function (x) { return +x > 0; }), rng = w.raised || [0.7, 0.8];
        var goal = +goals[Math.floor(r() * goals.length)] || 20000, share = (+rng[0] || 0.7) + r() * ((+rng[1] || 0.8) - (+rng[0] || 0.7));
        t.tally = { goal: goal, raised: Math.round(goal * share) };
      }
    });
  }
  // put a line of text with its middle where the wall's style puts it (the same sum the browser does)
  function textMid(g, str, x, cy) {
    var m = g.measureText(str), a = m.fontBoundingBoxAscent, d = m.fontBoundingBoxDescent;
    if (a === undefined) { g.textBaseline = "middle"; g.fillText(str, x, cy); return; }
    g.textBaseline = "alphabetic"; g.fillText(str, x, cy + (a - d) / 2);
  }
  function fitFont(g, str, weight, px, maxW) {
    g.font = weight + " " + px + "px Gabarito, sans-serif";
    var w = g.measureText(str).width;
    if (w > maxW) { px = Math.floor(px * maxW / w); g.font = weight + " " + px + "px Gabarito, sans-serif"; }
    return px;
  }
  function pill(g, x, y, w, h) { rr(g, x, y, w, h, h / 2); g.fill(); }
  function drawWidget(g, t, T) {
    var w = t.w, cq = T / 100, bg = w.bg || WBG[w.type] || "#161617", fg = lightBg(bg) ? INK : PAPER, x0 = 7 * cq, full = T - 14 * cq;
    g.fillStyle = bg; g.fillRect(0, 0, T, T);
    g.fillStyle = fg; g.textAlign = "center";
    if (w.type === "thisorthat") {
      var tl = t.tally || { a: 0, b: 0 }, n = tl.a + tl.b, pa = n ? Math.round((tl.a / n) * 100) : 50;
      fitFont(g, w.question || "This or that?", 800, 7.6 * cq, full); textMid(g, w.question || "This or that?", T / 2, 10.99 * cq);
      var xs = [25.35 * cq, 74.65 * cq], side = 36.7 * cq;
      [[w.a, pa], [w.b, 100 - pa]].forEach(function (sd, j) {
        g.fillStyle = fg;
        fitFont(g, String(sd[0] || ""), 800, 9 * cq, side); textMid(g, String(sd[0] || ""), xs[j], 40.63 * cq);
        if (n) { fitFont(g, sd[1] + "%", 800, 12 * cq, side); textMid(g, sd[1] + "%", xs[j], 53.13 * cq); }
      });
      g.globalAlpha = 0.6; g.font = "700 " + 5 * cq + "px Gabarito, sans-serif"; textMid(g, "or", T / 2, 47.63 * cq); g.globalAlpha = 1;
      var by = 80.27 * cq, bh = 4.2 * cq;
      g.globalAlpha = 0.14; pill(g, x0, by, full, bh); g.globalAlpha = 1;
      g.fillStyle = RED; pill(g, x0, by, Math.max(bh, full * pa / 100), bh);
      g.fillStyle = fg; g.globalAlpha = 0.7; g.font = "600 " + 3.4 * cq + "px Gabarito, sans-serif";
      textMid(g, (n ? fmtN(n) + " votes · " : "") + "Vote on your phone", T / 2, 90.53 * cq); g.globalAlpha = 1;
    } else if (w.type === "poll") {
      // the featured-size poll: it's the one that fits five answers in a square
      var opts = w.options || [], k = opts.length, pt = t.tally || { n: 0, c: [] }, cnt = pt.c, top = Math.max.apply(null, cnt.concat([0]));
      var titleH = 7.6 * cq * 1.05, labH = 4.8 * cq * 1.451, footH = 3.4 * cq * 1.451, gap = 3.6 * cq, rowH = labH + 1.2 * cq + 4.2 * cq;
      var barsH = k * rowH + Math.max(0, k - 1) * 3 * cq, total = titleH + gap + barsH + gap + footH, room = T - 14 * cq;
      var y = total <= room ? 7 * cq : (T - total) / 2, footMid = total <= room ? T - 7 * cq - footH / 2 : y + total - footH / 2;
      fitFont(g, w.question || "", 800, 7.6 * cq, full); textMid(g, w.question || "", T / 2, y + titleH / 2);
      y += titleH + gap;
      opts.forEach(function (o, i) {
        var c = cnt[i] || 0, pc = pt.n ? Math.round((c / pt.n) * 100) : 0, ry = y + i * (rowH + 3 * cq);
        g.fillStyle = fg; g.textAlign = "right"; g.font = "800 " + 4.8 * cq + "px Gabarito, sans-serif"; textMid(g, pc + "%", T - x0, ry + labH / 2);
        var pw = g.measureText(pc + "%").width; g.textAlign = "left";
        fitFont(g, String(o), 700, 4.8 * cq, full - pw - 3 * cq); textMid(g, String(o), x0, ry + labH / 2);
        var by2 = ry + labH + 1.2 * cq, bh2 = 4.2 * cq;
        g.globalAlpha = 0.14; pill(g, x0, by2, full, bh2); g.globalAlpha = 1;
        g.fillStyle = c === top && top ? RED : fg; pill(g, x0, by2, Math.max(bh2, full * Math.max(1, pt.n ? (c / pt.n) * 100 : 1) / 100), bh2);
      });
      g.fillStyle = fg; g.textAlign = "center"; g.globalAlpha = 0.7; g.font = "600 " + 3.4 * cq + "px Gabarito, sans-serif";
      textMid(g, fmtN(pt.n) + (pt.n === 1 ? " vote" : " votes") + " · Vote on your phone", T / 2, footMid); g.globalAlpha = 1;
    } else if (w.type === "clock") {
      var now = new Date(), tm, dt;
      try { tm = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); } catch (e) { tm = now.getHours() + ":" + String(now.getMinutes()).padStart(2, "0"); }
      try { dt = now.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" }); } catch (e) { dt = ""; }
      t.shown = tm + dt;
      var th = 17 * cq * 0.95, lh = 4.6 * cq * 1.25, y0 = (T - (th + 3.6 * cq + lh)) / 2;
      if ("letterSpacing" in g) g.letterSpacing = (-0.02 * 17 * cq).toFixed(2) + "px";
      fitFont(g, tm, 800, 17 * cq, full); textMid(g, tm, T / 2, y0 + th / 2);
      if ("letterSpacing" in g) g.letterSpacing = "0px";
      g.globalAlpha = 0.82; fitFont(g, dt, 600, 4.6 * cq, full); textMid(g, dt, T / 2, y0 + th + 3.6 * cq + lh / 2); g.globalAlpha = 1;
    } else if (w.type === "fundraiser") {
      // the wall's "Fundraising total" widget: what it's for, the amount, the bar, and how far to the goal
      var ft = t.tally || { goal: 20000, raised: 0 }, cur = w.currency == null ? "$" : String(w.currency);
      var pc2 = Math.min(100, Math.round((ft.raised / ft.goal) * 100)), amt = cur + fmtN(ft.raised);
      var kH = 5 * cq * 1.45, mH = 22 * cq * 0.9, tH = 6 * cq, lH = 4.6 * cq * 1.25, gp = 3.6 * cq;
      var fy = (T - (kH + gp + mH + gp + tH + gp + lH)) / 2;
      g.globalAlpha = 0.9; fitFont(g, w.label || "", 700, 5 * cq, full); textMid(g, w.label || "", T / 2, fy + kH / 2); g.globalAlpha = 1;
      fy += kH + gp;
      if ("letterSpacing" in g) g.letterSpacing = (-0.02 * 22 * cq).toFixed(2) + "px";
      fitFont(g, amt, 800, 22 * cq, full); textMid(g, amt, T / 2, fy + mH / 2);
      if ("letterSpacing" in g) g.letterSpacing = "0px";
      fy += mH + gp;
      g.globalAlpha = 0.14; pill(g, x0, fy, full, tH); g.globalAlpha = 1;
      g.fillStyle = RED; pill(g, x0, fy, Math.max(tH, full * Math.max(1, pc2) / 100), tH);
      fy += tH + gp;
      g.fillStyle = fg; g.globalAlpha = 0.82; fitFont(g, pc2 + "% of our " + cur + fmtN(ft.goal) + " goal", 600, 4.6 * cq, full);
      textMid(g, pc2 + "% of our " + cur + fmtN(ft.goal) + " goal", T / 2, fy + lH / 2); g.globalAlpha = 1;
    }
  }
  function redrawWhere(test) {
    if (!tileCss || !tiles.length) return;
    var T = Math.round(tileCss * DPR);
    for (var i = 0; i < TILES.length; i++) if (test(TILES[i])) tiles[i] = makeTile(i, T);
  }
  rollVotes();
  if (devHost) window.GH_DEBUG = { TILES: TILES, tile: function (i, T) { return makeTile(i, T); }, roll: rollVotes,   // local testing only
    rows: function () { return rows.map(function (x) { return { pos: x.pos, photo: !!x.photo }; }); }, step: function () { return tileCss + gap; }, W: function () { return W; },
    // what's on screen right now: [row, space, post] for every post on the wall, and the logo's photos
    onScreen: function () { var out = []; ASSIGN.forEach(function (a, r) { for (var k in a) out.push([r, +k, a[k]]); }); return { wall: out, petals: petalsWere ? PICK.slice(1) : [], tile: tileCss, n: rows.length }; } };
  // the clock ticks: its post is drawn again whenever the minute (or the day) turns over
  setInterval(function () {
    var d = new Date(), key;
    try { key = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + d.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" }); } catch (e) { key = d.getHours() + ":" + d.getMinutes(); }
    redrawWhere(function (t) { return t.kind === "w" && t.w.type === "clock" && t.shown !== key; });
    if (rm) drawOnce();
  }, 1000);

  function makeTile(i, T) {
    var c = document.createElement("canvas"); c.width = c.height = T;
    var t = TILES[i], g = c.getContext("2d"), R = T * 0.12, col = COLS[i % 6], rnd = rand(i * 7919 + 13), kind = t.kind;
    g.save(); rr(g, 0, 0, T, T, R); g.clip();
    if (kind === "p" || kind === "i" || kind === "v") {
      var im = ready(t.src);
      g.fillStyle = kind === "i" ? "#2A2C32" : mix(col, "#24262B", 0.55); g.fillRect(0, 0, T, T);
      if (t.pill === undefined) t.pill = kind !== "i" && rnd() < 0.55 ? nextName() : "";
      if (im) {
        cover(g, im, T);
        if (t.pill) namePill(g, T, t.pill);
      }
    } else if (kind === "m") {
      var mi = t.mi, bgm = [PAPER, "#ffffff", col][mi % 3];
      g.fillStyle = bgm; g.fillRect(0, 0, T, T);
      var fs = T * 0.14; g.font = "800 " + Math.round(fs) + "px Gabarito, sans-serif"; g.fillStyle = INK; g.textBaseline = "alphabetic";
      var words = t.text.split(" "), lines = [], line = "";
      words.forEach(function (w) { var x = line ? line + " " + w : w; if (g.measureText(x).width > T * 0.8 && line) { lines.push(line); line = w; } else line = x; });
      lines.push(line);
      lines.forEach(function (l, j) { g.fillText(l, T * 0.1, T * 0.12 + fs * (j + 0.85)); });
      g.font = "600 " + Math.round(T * 0.065) + "px Gabarito, sans-serif"; g.fillStyle = mix(bgm === col ? col : "#888888", INK, 0.55);
      if (t.name) g.fillText(t.name, T * 0.1, T * 0.88);
    } else if (kind === "w") {
      drawWidget(g, t, T);
    } else if (kind === "q") {
      // the code takes the space, a couple of words under it, no address written out
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, T, T);
      var m = qrMatrix(WALL.qr || cfg.site || "https://grouphug.social/");
      if (m) {
        var n2 = m.length, sz = Math.floor(T * 0.72 / n2), ox = Math.round((T - sz * n2) / 2), oy = Math.round(T * 0.07);
        g.fillStyle = INK;
        for (var r = 0; r < n2; r++) for (var cc = 0; cc < n2; cc++) if (m[r][cc]) g.fillRect(ox + cc * sz, oy + r * sz, sz, sz);
      }
      g.font = "800 " + Math.round(T * 0.1) + "px Gabarito, sans-serif"; g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "alphabetic";
      g.fillText("Squeeze in.", T / 2, T * 0.92);
    }
    g.restore();
    return c;
  }

  function buildWall() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = pin.clientWidth; H = pin.clientHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    // The wall fits the screen under the menu bar: whole rows only, with the same gap above, between
    // and below them, so nothing is cut off at the top and no sliver of a row shows at the bottom.
    var NAV = 66;                                   // the menu bar's height once you scroll (.nav.solid)
    var avail = H - NAV, aim = clamp(H / (W < 700 ? 5.2 : 4.3), 96, 280);
    var n = Math.max(3, Math.round(avail / (aim * 1.08)));
    // No post is ever on screen twice at once, so the wall never holds more spaces than there are posts
    // (less the five the logo's shapes become, and one spare). Wide screens get fewer, bigger rows.
    var budget = TILES.length - 6;
    function fitRows(n) {
      var g = Math.round((avail / (n + 0.08 * (n + 1))) * 0.08), t = Math.floor((avail - g * (n + 1)) / n);
      return { n: n, g0: g, t: t, spaces: n * Math.ceil((W + t) / (t + g)) - 1 };
    }
    var fit = fitRows(n);
    while (fit.spaces > budget && fit.n > 2) fit = fitRows(fit.n - 1);
    n = fit.n;
    var g0 = fit.g0, want = fit.t;
    if (want !== tileCss || !tiles.length) {
      tileCss = want; tiles = [];
      var T = Math.round(tileCss * DPR);
      for (var i = 0; i < TILES.length; i++) tiles.push(makeTile(i, T));
    }
    gap = g0;
    var step = tileCss + gap, keep = rows, spare = avail - n * tileCss - (n + 1) * gap;
    top0 = NAV + gap + Math.floor(spare / 2);
    // The still row is the one just below the logo, so your post drops down through the middle of the
    // logo into it, and the logo opens onto posts, not the empty space.
    var yc = H * (W < 700 ? 0.63 : 0.61), best = 1e9;
    for (var r0 = 0; r0 < n; r0++) { var dd = Math.abs(top0 + r0 * step + tileCss / 2 - yc); if (dd < best) { best = dd; still = r0; } }
    rows = [];
    for (var r = 0; r < n; r++) {
      var d = Math.abs(r - still);
      rows.push({ pos: keep[r] && d ? keep[r].pos : -r * step * 0.37, v: d === 0 ? 0 : (d % 2 ? -1 : 1) * (16 + ((r * 7) % 11)) });
    }
    rows[still].pos = W / 2 - tileCss / 2;   // its space for you is in the middle of the row
    ASSIGN = [];                             // a new layout: every space gets its post again
  }
  function keptSpace(x, y) {
    var R = tileCss * 0.12;
    ctx.save();
    ctx.fillStyle = "rgba(246,245,242,.045)"; rr(ctx, x, y, tileCss, tileCss, R); ctx.fill();
    ctx.strokeStyle = "rgba(246,245,242,.32)"; ctx.lineWidth = 2; ctx.setLineDash([tileCss * 0.07, tileCss * 0.05]);
    rr(ctx, x + 1, y + 1, tileCss - 2, tileCss - 2, R - 1); ctx.stroke();
    ctx.restore();
  }
  /* Never the same post twice on screen. A space gets its post the moment it slides into view, and
     lets it go the moment it slides out, so "on screen" is exact: the new post is one that isn't on
     screen anywhere (or in one of the logo's shapes), the one that's been off the longest. Messages,
     widgets and the QR code never sit side by side, and rows near the logo's middle take photos only,
     when there's a free one to give them. The wall is sized so there's always a free post. */
  var ASSIGN = [], LAST = {}, useN = 0, MIX = (Math.random() * 4294967295) >>> 0, fresh = true;
  function shuffled(list, seed) {
    var a = list.slice(), rnd = rand(seed);
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }
  function isPic(i) { return TILES[i].kind === "p" || TILES[i].kind === "v"; }
  function choose(r, k, photoOnly, used, picsWanted, reserve) {
    var a = ASSIGN[r] || {};
    var nb = [a[k - 1], a[k + 1]].some(function (v) { return v !== undefined && !isPic(v); });
    var freePics = 0;
    for (var f = 0; f < TILES.length; f++) if (!used[f] && isPic(f)) freePics++;
    var best = -1, bestScore = -Infinity;
    for (var i = 0; i < TILES.length; i++) {
      if (used[i]) continue;                                  // already on screen: never twice at once
      var isP = isPic(i), sc = -(LAST[i] || 0);               // longest off the wall first
      if (photoOnly && !isP) sc -= 4e9;                       // photos by the logo, while there are any
      if (!isP && nb) sc -= 3e9;                              // messages and widgets don't sit side by side
      if (isP && freePics - 1 < reserve) sc -= 5e9;          // five photos stay free for the logo's shapes
      if (!photoOnly && isP && freePics <= picsWanted + reserve) sc -= 1e9;   // keep photos for the rows that need them
      if (sc > bestScore) { bestScore = sc; best = i; }
    }
    if (best < 0) {                                           // only on a screen too wide for the posts there are
      for (var j = 0; j < TILES.length; j++) {
        var s2 = -(LAST[j] || 0) - (j === a[k - 1] || j === a[k + 1] ? 9e9 : 0);
        if (s2 > bestScore) { bestScore = s2; best = j; }
      }
    }
    if (best < 0) best = 0;
    LAST[best] = ++useN;
    return best;
  }
  // New order: a new random order for every post, and five new photos for the white shapes of the logo to become.
  function reshuffle() {
    MIX = (Math.random() * 4294967295) >>> 0; ASSIGN = []; LAST = {}; useN = 0;
    shuffled(TILES.map(function (_, i) { return i; }), MIX).forEach(function (i, j) { LAST[i] = -1000 - j; });
    rollVotes(); redrawWhere(function (t) { return t.kind === "w"; });
    pickPetals({});
  }
  // The five photos the logo's white shapes become: never ones on the wall right now.
  function pickPetals(used) {
    var free = function (kind) { return shuffled(TILES.map(function (t, i) { return t.kind === kind && !used[i] ? i : -1; }).filter(function (i) { return i >= 0; }), (Math.random() * 4294967295) >>> 0); };
    var ph = free("p"); if (ph.length < 5) ph = ph.concat(free("v"));   // photos first, then a video's still
    for (var i = 1; i < 6; i++) PICK[i] = ph.length ? ph[(i - 1) % ph.length] : 0;
  }
  function petalsOut() { return !rm && seg(P, T_FLY) < 0.995; }   // the shapes are on screen (as photos, or about to be)
  var petalsWere = true;
  // Which spaces are on screen this frame, and the post in each: new ones get theirs, gone ones let go.
  function placeWall() {
    var step = tileCss + gap, used = {}, need = [], vis = [];
    var pet = petalsOut();
    for (var r = 0; r < rows.length; r++) {
      var a = ASSIGN[r] || (ASSIGN[r] = {}), row = rows[r], on = {};
      var k0 = Math.floor(-row.pos / step) - 1, k1 = k0 + Math.ceil(W / step) + 2;
      for (var k = k0; k <= k1; k++) {
        var x = k * step + row.pos;
        if (r === still && k === 0) continue;                   // your space
        if (x >= W || x + tileCss <= 0) continue;
        on[k] = 1; vis.push([r, k, x]);
        if (a[k] !== undefined) used[a[k]] = 1; else need.push([r, k]);
      }
      for (var kk in a) if (!on[kk]) delete a[kk];              // slid out of view: free again
    }
    // back into the hero from below: the shapes come back, as photos that aren't on the wall
    if (pet && !petalsWere) pickPetals(used);
    petalsWere = pet;
    if (pet) for (var i = 1; i < 6; i++) used[PICK[i]] = 1;
    if (need.length) {
      // rows that take photos only go first, so they get the photos
      need.sort(function (p, q) { return (rows[q[0]].photo ? 1 : 0) - (rows[p[0]].photo ? 1 : 0); });
      var picsWanted = need.filter(function (n) { return rows[n[0]].photo; }).length;
      need.forEach(function (n) {
        var ph = !!rows[n[0]].photo, i = choose(n[0], n[1], ph, used, picsWanted, pet ? 0 : 5);
        ASSIGN[n[0]][n[1]] = i; used[i] = 1; if (ph) picsWanted--;
      });
    }
    return vis;
  }
  function liveTile(i, now) {
    var t = TILES[i];
    if (t.kind !== "v" || !t.vid || rm || t.vid.readyState < 2) return null;
    var T = Math.round(tileCss * DPR);
    if (!t.live || t.live.width !== T) { t.live = document.createElement("canvas"); t.live.width = t.live.height = T; t.drawnAt = -1; }
    if (t.drawnAt !== now) {
      var g = t.live.getContext("2d"), v = t.vid, vw = v.videoWidth || T, vh = v.videoHeight || T, sc = Math.max(T / vw, T / vh);
      g.clearRect(0, 0, T, T); g.save(); rr(g, 0, 0, T, T, T * 0.12); g.clip();
      g.drawImage(v, (T - vw * sc) / 2, (T - vh * sc) / 2, vw * sc, vh * sc);
      if (t.pill) namePill(g, T, t.pill);
      g.restore(); t.drawnAt = now;
    }
    return t.live;
  }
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
    var hy = H / 2 + (L.cy - H / 2) / 1.18, hr = HOLE * L.k / 1.18 + 4;
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r]; row.pos += row.v * dt;
      var y = top + r * step;
      row.photo = petalsOut() && y < hy + hr && y + tileCss > hy - hr;   // photos behind the logo while it opens
      if (r === still) { var yx = row.pos; if (!youIn && yx < W && yx + tileCss > 0) keptSpace(yx, y); }
    }
    var vis = placeWall();
    for (var vi = 0; vi < vis.length; vi++) {
      var r = vis[vi][0], k = vis[vi][1], x = vis[vi][2], y = top + r * step;
      {
        var ti = ASSIGN[r][k], img = liveTile(ti, now) || tiles[ti], glow = 0;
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
  var BLOBS = [30, 90, 150, 210, 270, 330], TILT = [0, 7, -6, 5, -8, 6], PICK = [0, 0, 1, 2, 3, 4];   // the five photos the white shapes become (picked again on every reshuffle)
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
    var g = c.getContext("2d"), im = ready(YOU_SRC);
    g.save(); rr(g, 0, 0, T, T, T * 0.12); g.clip();
    g.fillStyle = RED; g.fillRect(0, 0, T, T);
    if (im) cover(g, im, T);
    else {   // until the photo arrives (or with no photo set): the drawn red post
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
    }
    namePill(g, T, "You", true);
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
    // back at the top, the logo is closed and the wall can't be seen: shuffle it, so it's new next time
    if (P === 0) { if (!fresh) { reshuffle(); fresh = true; } } else fresh = false;
    canvas.style.transform = "scale(" + camScale(P).toFixed(4) + ")";
    var fade = clamp((P - T_INTRO[0]) / (T_INTRO[1] - T_INTRO[0]), 0, 1);
    intro.style.opacity = (1 - fade).toFixed(3);
    intro.style.transform = "translateY(" + (fade * 30).toFixed(1) + "px)";
    intro.style.visibility = fade > 0.999 ? "hidden" : "";
  }

  // The clips load straight away and play on a loop from their first frame (the still shows until then).
  // They only play while the wall is on screen, and not for people who've asked for less motion.
  var vidStarted = false;
  function loadVideos() {
    if (vidStarted || rm) return;
    vidStarted = true;
    TILES.forEach(function (t) {
      if (t.kind !== "v") return;
      var v = document.createElement("video");
      v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.autoplay = true; v.preload = "auto";
      v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("autoplay", "");
      v.addEventListener("loadeddata", function () { t.vid = v; playVideos(); });
      v.src = t.video;
      var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
    });
  }
  function playVideos() {
    TILES.forEach(function (t) {
      if (!t.vid) return;
      if (heroOn && !document.hidden) { var pr = t.vid.play(); if (pr && pr.catch) pr.catch(function () {}); } else t.vid.pause();
    });
  }
  document.addEventListener("visibilitychange", playVideos);
  function drawOnce() { last = 0; var t = performance.now(); drawWall(t); drawHug(t); }
  // As each photo arrives, its posts are drawn again; when the last one is in, the wall lettering is redone.
  var redrawT = 0;
  function imgArrived() {
    clearTimeout(redrawT);
    redrawT = setTimeout(function () {
      if (!tileCss) return;
      var T = Math.round(tileCss * DPR);
      for (var i = 0; i < TILES.length; i++) if (TILES[i].src) tiles[i] = makeTile(i, T);
      layoutHug();
      if (!imgsLeft) loadVideos();
      if (rm) drawOnce();
    }, imgsLeft ? 120 : 0);
  }
  TILES.forEach(function (t) { if (t.src) loadImg(t.src, imgArrived); });
  setTimeout(loadVideos, 0);
  loadImg(YOU_SRC, imgArrived);
  function startHero() {
    buildWall(); layoutHug(); reshuffle(); heroScroll();
    if (!imgsLeft) loadVideos();   // if the photos were all in before the hero started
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
    new IntersectionObserver(function (es) { heroOn = es[0].isIntersecting; if (heroOn) kick(); playVideos(); }).observe(hero);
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
      if (h.closest(".hero")) return;
      var dot = $(".post-stop", h), words = h.textContent.trim().split(/\s+/);
      h.setAttribute("aria-label", h.textContent.trim() + (dot ? "." : ""));
      var html = words.map(function (w, i) { return '<span class="w" aria-hidden="true"><span style="transition-delay:' + (i * 0.06).toFixed(2) + 's">' + w.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</span></span>"; });
      if (dot) html[html.length - 1] = '<span class="nw">' + html[html.length - 1] + '<span class="post-stop" aria-hidden="true" style="--d:' + (words.length * 0.06 + 0.45).toFixed(2) + 's"></span></span>';
      h.innerHTML = html.join(" ");
      h.classList.add("split"); hIO.observe(h);
    });
    // the footer line starts crowded and makes room, then its full stop lands
    $$(".make-room").forEach(function (el) { hIO.observe(el); });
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
  // Every visitor gets a wall of their own at the demo event: a random "lane" kept in this browser. The QR code and the
  // button carry it to the phone, and the wall below plays it, so they see the crew's photos plus only their own posts.
  // The server wipes the lanes every morning (6am Sydney time), so at that moment the page starts a new one too.
  var LD = cfg.liveDemo || {}, ex = cfg.examples || [], SERVER = String(cfg.server || "").replace(/\/+$/, "");
  var live = !!(SERVER && /^[A-Za-z0-9]{3,12}$/.test(LD.code || "") && /^[A-Za-z0-9_-]{6,40}$/.test(LD.screen || ""));
  function demoDay() {
    // the demo's day starts at its reset time: before 6am it's still yesterday's wall
    var rs = String(LD.reset || "06:00").split(":"), at = (+rs[0] || 0) * 60 + (+rs[1] || 0);
    try {
      var p = {};
      new Intl.DateTimeFormat("en-AU", { timeZone: LD.tz || "Australia/Sydney", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
        .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
      var d = new Date(Date.UTC(+p.year, +p.month - 1, +p.day));
      if ((+p.hour) * 60 + (+p.minute) < at) d.setUTCDate(d.getUTCDate() - 1);
      return d.toISOString().slice(0, 10);
    } catch (e) { return new Date(Date.now() + (600 - at) * 60000).toISOString().slice(0, 10); }
  }
  function newLane() {
    var a = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(a);
    return btoa(String.fromCharCode.apply(null, a)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  var laneMem = null;
  function myLane() {
    var day = demoDay(), x = laneMem;
    try { x = JSON.parse(localStorage.getItem("gh_demo_lane") || "null") || x; } catch (e) { /* private browsing */ }
    if (!x || x.day !== day || !/^[A-Za-z0-9_-]{16,40}$/.test(x.lane || "")) {
      x = { lane: newLane(), day: day };
      try { localStorage.setItem("gh_demo_lane", JSON.stringify(x)); } catch (e) { /* kept in memory instead */ }
    }
    return (laneMem = x);
  }
  var lane = live ? myLane() : null;
  var joinUrl = function () { return SERVER + "/e/" + LD.code + "?lane=" + lane.lane; };
  var wallUrl = function () { return SERVER + "/play/" + LD.screen + "?preview=1&lane=" + lane.lane; };
  var qrBox = $("#tryQr"), joinBtn = $("#tryJoin");
  function paintJoin() { qrBox.innerHTML = qrSvg(joinUrl()); joinBtn.href = joinUrl(); }
  if (live) {
    paintJoin();
    // on a phone the code is no use to you: the button is the way in
    if (matchMedia("(hover: none) and (pointer: coarse)").matches) {
      joinBtn.textContent = "Post from this phone";
      $("#try .try").classList.add("on-phone");
      if (matchMedia("(max-width: 760px)").matches) $("#tryStep1").innerHTML = "<b>Tap the button</b> below.";
    }
  } else {
    qrBox.innerHTML = '<p class="ph">' + (devHost ? "The live demo's QR code appears here once its event code is in config.js" : "The live demo wall opens soon.") + "</p>";
    joinBtn.hidden = true;
    $("#tryBadge").textContent = "Sample posts";
    $("#tryNote").textContent = "The real Group Hug player, running with sample posts.";
  }
  var tryFrame = $("#tryFrame"), tryLoad = $("#tryLoad");
  var tryUrl = live ? wallUrl : function () { return ex[0] ? demoUrl(ex[0]) : ""; };
  var frameOn = function (f) { return !!f.getAttribute("src") && f.getAttribute("src") !== "about:blank"; };
  // A live wall loads the first time it comes near the screen, then stays loaded: scrolling away and back never
  // rebuilds it. (While it's off screen the browser hardly draws it, as it does for any frame from another site.)
  function lazyFrame(frame, getUrl) {
    var go = function () { var url = getUrl(); if (url && frame.getAttribute("src") !== url) frame.src = url; };
    if (!("IntersectionObserver" in window)) return go();
    var io = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { io.disconnect(); go(); }
    }, { rootMargin: "300px 0px" });
    io.observe(frame.parentNode);
  }
  tryFrame.addEventListener("load", function () { if (frameOn(tryFrame)) setTimeout(function () { tryLoad.classList.add("gone"); }, 1500); });
  if (tryUrl()) lazyFrame(tryFrame, tryUrl);
  // 6am: yesterday's wall is gone, so start a fresh one (and a fresh code to scan)
  if (live) setInterval(function () {
    if (demoDay() === lane.day) return;
    lane = myLane(); paintJoin();
    if (frameOn(tryFrame)) { tryLoad.classList.remove("gone"); tryFrame.src = wallUrl(); }
  }, 30000);

  /* ================= examples ================= */
  var list = [];
  ex.forEach(function (e) { list.push({ name: e.name, note: e.note, url: demoUrl(e), shot: e.shot, w: e.w, h: e.h, bg: e.bg }); });
  var exList = $("#exList"), exFrame = $("#exFrame"), exLoad = $("#exLoad"), exBox = $("#exFrameBox"), cur = -1, exSeen = false;
  list.forEach(function (e, i) {
    var b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-pressed", "false");
    b.innerHTML = '<img alt="" loading="lazy" decoding="async"><span><b></b><small></small></span>';
    $("img", b).src = "assets/img/product/" + e.shot + ".jpg"; $("b", b).textContent = e.name; $("small", b).textContent = e.note;
    if (Math.abs(e.w / e.h - 16 / 9) > 0.1) $("img", b).classList.add("odd");   // a tall or very wide screen shows its real shape
    b.addEventListener("click", function () { pick(i); });
    exList.appendChild(b);
  });
  function pick(i) {
    if (i === cur) return; cur = i; var e = list[i];
    $$("button", exList).forEach(function (b, j) { b.setAttribute("aria-pressed", j === i ? "true" : "false"); });
    exLoad.classList.remove("gone");
    // the frame takes the screen's own shape: a portrait screen stands tall in the middle
    exBox.style.aspectRatio = e.w + "/" + e.h;
    exBox.style.width = e.h > e.w ? "min(100%, calc(min(76vh, 820px) * " + (e.w / e.h).toFixed(4) + "))" : "";
    exBox.style.justifySelf = e.h > e.w ? "center" : "";
    // a see-through design shows on its own background colour, as it would on the night
    exFrame.style.background = e.bg || "#000";
    $("#exName").textContent = e.name; $("#exNote").textContent = e.note;
    var open = $("#exOpen"); open.href = e.url; open.setAttribute("aria-label", "Open the " + e.name + " wall full screen in a new tab");
    if (exSeen) exFrame.src = e.url;
  }
  exFrame.addEventListener("load", function () {
    if (exFrame.getAttribute("src") && exFrame.getAttribute("src") !== "about:blank") setTimeout(function () { exLoad.classList.add("gone"); }, 1500);
  });
  if (list.length) {
    pick(0);
    lazyFrame(exFrame, function () { exSeen = true; return list[cur].url; });
  }

  /* ================= contact details from config ================= */
  var C = cfg.contact || {};
  $$(".clink").forEach(function (a) {
    var k = a.dataset.c, b = $("b", a);
    if (k === "facebook" && C.facebook) a.href = C.facebook;
  });
  var yr = $("#yr"); if (yr) yr.textContent = String(new Date().getFullYear());

  RM.addEventListener && RM.addEventListener("change", function () { location.reload(); });
})();
