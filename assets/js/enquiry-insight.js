/* Enquiry insight, shared by eyebyte.tv, screensmith.com.au and grouphug.social.
   While someone browses, this keeps a short note in their own browser of how they found the site and what
   they looked at. Nothing leaves the browser unless they send an enquiry: then it rides along in the email,
   laid out so the reply can start straight away. Browsers that ask sites not to track (Global Privacy Control
   or Do Not Track) get no note at all; their enquiry still carries the message and basic device details.
   Same file on all three sites: change it in one, copy it to the others. */
(function () {
  "use strict";
  if (window.EnquiryInsight) return;

  var NOW = Date.now();
  var LS = "enquiry-insight", SS = "enquiry-insight-visit", GAP = 30 * 60 * 1000;
  var PRIVATE = navigator.globalPrivacyControl === true || navigator.doNotTrack === "1" || window.doNotTrack === "1";

  function get(store, k) { try { return JSON.parse(store.getItem(k) || "null"); } catch (e) { return null; } }
  function put(store, k, v) { try { store.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function clean(t, n) { t = String(t == null ? "" : t).replace(/\s+/g, " ").trim(); return n && t.length > n ? t.slice(0, n - 1).trim() + "…" : t; }
  function host(u) { try { return new URL(u, location.href).hostname.replace(/^www\./, ""); } catch (e) { return ""; } }

  // ---------- where a visit came from ----------
  var SEARCH = { google: "Google", bing: "Bing", duckduckgo: "DuckDuckGo", yahoo: "Yahoo", ecosia: "Ecosia", baidu: "Baidu", yandex: "Yandex", brave: "Brave" };
  var SOCIAL = [[/(^|\.)facebook\.com$|^fb\.(com|me)$|^m\.me$/, "Facebook"], [/instagram\.com$/, "Instagram"], [/linkedin\.com$|^lnkd\.in$/, "LinkedIn"],
    [/^t\.co$|(^|\.)twitter\.com$|(^|\.)x\.com$/, "X (Twitter)"], [/youtube\.com$|^youtu\.be$/, "YouTube"], [/tiktok\.com$/, "TikTok"], [/reddit\.com$/, "Reddit"],
    [/pinterest\./, "Pinterest"], [/threads\.net$/, "Threads"], [/whatsapp\.com$/, "WhatsApp"], [/mypresskit\.info$/, "the Eyebyte VJ press kit"]];
  var AI = [[/chatgpt\.com$|openai\.com$/, "ChatGPT"], [/perplexity\.ai$/, "Perplexity"], [/claude\.ai$/, "Claude"], [/gemini\.google\.com$/, "Gemini"], [/copilot\.microsoft\.com$/, "Copilot"]];
  var MAIL = /^mail\.google\.com$|outlook\.(live|office|office365)\.com$|mail\.yahoo\.com$|webmail|^mail\./;
  var FAMILY = /(^|\.)(eyebyte\.tv|screensmith\.com\.au|grouphug\.social)$/;

  function source(ref, search) {
    var q; try { q = new URLSearchParams(search || ""); } catch (e) { q = { get: function () { return null; } }; }
    var utm = {};
    ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"].forEach(function (k) { if (q.get(k)) utm[k.slice(4)] = clean(q.get(k), 80); });
    var ad = q.get("gclid") || q.get("gbraid") || q.get("wbraid") ? "Google Ads" : q.get("fbclid") && /cpc|paid|ad/i.test(utm.medium || "") ? "Meta ads" : q.get("msclkid") ? "Microsoft Ads" : q.get("ttclid") ? "TikTok ads" : q.get("li_fat_id") ? "LinkedIn ads" : "";
    var h = ref ? host(ref) : "", how;
    if (h && h === location.hostname.replace(/^www\./, "")) h = "";
    if (ad) how = ad;
    else if (utm.source) how = utm.source + (utm.medium ? " (" + utm.medium + ")" : "");
    else if (!h) how = q.get("fbclid") ? "Facebook or Instagram (the link was opened in a way that hides the exact page)" : "Typed the address, a bookmark, a QR code or an app";
    else {
      var s = h.match(/(^|\.)(google|bing|duckduckgo|yahoo|ecosia|baidu|yandex|brave)\./) || (/^search\.brave\.com$/.test(h) ? [0, 0, "brave"] : null);
      var hit = function (list) { for (var i = 0; i < list.length; i++) if (list[i][0].test(h)) return list[i][1]; return ""; };
      var ai = hit(AI), so = hit(SOCIAL);
      if (ai) how = "Asked " + ai + " (AI assistant)";
      else if (s && !/^(mail|docs|drive|calendar|maps)\./.test(h)) how = SEARCH[s[2]] + " search";
      else if (/^maps\.google\./.test(h) || /google\.[a-z.]+$/.test(h) && /maps/.test(ref)) how = "Google Maps";
      else if (so) how = so;
      else if (MAIL.test(h)) how = "A link in an email (" + h + ")";
      else if (FAMILY.test(h)) how = "Our other site, " + h;
      else how = "A link on " + h;
    }
    return { how: how, ref: h, utm: utm, ad: ad };
  }

  // ---------- the visit note ----------
  var life = PRIVATE ? null : get(localStorage, LS) || { first: null, visits: [], sent: [] };
  var visit = PRIVATE ? null : get(sessionStorage, SS);
  var newVisit = !visit || NOW - (visit.last || 0) > GAP;
  var arrival = source(document.referrer, location.search);
  if (!PRIVATE) {
    if (newVisit) {
      visit = { start: NOW, last: NOW, src: arrival, land: location.pathname + location.search, pages: [], sec: {}, acts: [], vids: {}, away: 0, form: null };
      life.visits.push(NOW); if (life.visits.length > 30) life.visits = life.visits.slice(-30);
      if (!life.first) life.first = { t: NOW, src: arrival, land: location.pathname + location.search };
      put(localStorage, LS, life);
    } else if (arrival.ref && !visit.src.ref) visit.src = arrival;
  } else {
    visit = { start: NOW, last: NOW, src: arrival, land: location.pathname, pages: [], sec: {}, acts: [], vids: {}, away: 0, form: null };
  }
  var page = { p: location.pathname, title: clean(document.title, 70), t: NOW, ms: 0, sc: 0 };
  visit.pages.push(page); if (visit.pages.length > 40) visit.pages = visit.pages.slice(-40);
  function save() { visit.last = Date.now(); if (!PRIVATE) put(sessionStorage, SS, visit); }
  save();

  // richer device details where the browser offers them (Chrome, Edge, Samsung)
  var hints = null;
  try {
    if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues)
      navigator.userAgentData.getHighEntropyValues(["platform", "platformVersion", "model", "fullVersionList", "mobile"]).then(function (v) { hints = v; }, function () {});
  } catch (e) {}

  // ---------- what they look at ----------
  // heading text with the gaps that line breaks and styled spans leave out of textContent
  function words(el) {
    var out = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { var p = n.parentElement; if (p && p.closest("[aria-hidden=true]") && !el.closest("[aria-hidden=true]")) continue; out.push(n.nodeValue); }
    return out.join(" ").replace(/\s+([.,!?:;)])/g, "$1");
  }
  function label(el) {
    var t = el.getAttribute("data-insight") || el.getAttribute("aria-label");
    if (!t && el.getAttribute("aria-labelledby")) { var l = document.getElementById(el.getAttribute("aria-labelledby").split(" ")[0]); if (l) t = words(l); }
    if (!t) { var hd = el.querySelector("h1,h2,h3"); if (hd) t = words(hd); }
    if (!t && el.tagName === "FOOTER") t = "Footer";
    if (!t && el.id) t = el.id.replace(/[-_]/g, " ");
    return clean(t, 40).replace(/[.!?:]+$/, "");
  }
  var inView = new Map(), watched = new WeakSet(), io = null;
  if (!PRIVATE && "IntersectionObserver" in window) {
    io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var big = e.intersectionRect.height >= Math.min(window.innerHeight * 0.35, e.boundingClientRect.height * 0.6);
        if (e.isIntersecting && big) inView.set(e.target, label(e.target)); else inView.delete(e.target);
      });
    }, { threshold: [0, 0.1, 0.25, 0.4, 0.6, 0.8, 1] });
    var scan = function () {
      document.querySelectorAll("section, footer, [data-insight-section]").forEach(function (el) {
        if (watched.has(el) || el.parentElement && el.parentElement.closest("section, [data-insight-section]")) return;
        if (!label(el)) return;
        watched.add(el); io.observe(el);
      });
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", scan); else scan();
    try { var mo = new MutationObserver(function () { clearTimeout(scan.t); scan.t = setTimeout(scan, 400); }); mo.observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
  }

  function playing() {
    var out = [];
    document.querySelectorAll("video").forEach(function (v) { if (!v.paused && !v.ended && v.readyState > 2 && (v.__eiqUser || !v.muted || v.controls)) out.push(v); });
    return out;
  }
  function vidName(v) {
    var w = v.closest("[data-label]"), s = v.closest("section, [data-insight-section]");
    return clean(v.getAttribute("data-insight") || v.getAttribute("aria-label") || (w && w.getAttribute("data-label")) || (s && label(s)) || (v.currentSrc || "").split("/").pop().split("?")[0] || "a video", 50);
  }
  var lastTap = 0;
  setInterval(function () {
    if (document.visibilityState !== "visible") return;
    page.ms += 1000;
    inView.forEach(function (name) { visit.sec[name] = (visit.sec[name] || 0) + 1000; });
    if (!PRIVATE) playing().forEach(function (v) { var n = vidName(v); visit.vids[n] = (visit.vids[n] || 0) + 1000; });
    if (page.ms % 5000 === 0) save();
  }, 1000);
  addEventListener("scroll", function () {
    var d = document.documentElement, max = Math.max(1, d.scrollHeight - innerHeight);
    var pct = Math.round(Math.min(1, scrollY / max) * 100);
    if (pct > page.sc) page.sc = pct;
  }, { passive: true });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") { visit.away++; save(); } });
  addEventListener("pagehide", save);

  function act(text) {
    if (PRIVATE || !text) return;
    var a = visit.acts, at = Math.round((Date.now() - visit.start) / 1000);
    if (a.length && a[a.length - 1].l === text) return;
    a.push({ s: at, l: text }); if (a.length > 60) a.splice(0, a.length - 60);
    save();
  }
  document.addEventListener("click", function (e) {
    lastTap = Date.now();
    var el = e.target.closest && e.target.closest("a[href], button, summary, [role=button], [data-insight]");
    if (!el || el.closest("form") && !/submit/i.test(el.type || "")) return;
    if (/submit/i.test(el.type || "")) return;
    var t = clean((el.getAttribute("data-insight") || el.getAttribute("aria-label") || el.innerText || el.title || el.getAttribute("alt") || "").replace(/\s*\n\s*/g, " · "), 50).replace(/^· | ·$/g, "");
    var href = el.getAttribute("href") || "";
    if (/^mailto:/i.test(href)) return act("Clicked the email link");
    if (/^tel:/i.test(href)) return act("Tapped to call");
    if (/^sms:/i.test(href)) return act("Tapped to text");
    if (href && el.tagName === "A") {
      var h = host(href), here = location.hostname.replace(/^www\./, "");
      if (h && h !== here) return act("Opened " + (t ? t + " (" + h + ")" : h) + " ↗");
      if (href.charAt(0) === "#") return act("Jumped to " + (t || href.slice(1)));
      return act("Went to " + (t || href));
    }
    if (el.tagName === "SUMMARY") return act("Opened " + (t || "a details panel"));
    act("Pressed " + (t ? "“" + t + "”" : "a button"));
  }, true);
  document.addEventListener("play", function (e) {
    var v = e.target; if (!v || v.tagName !== "VIDEO") return;
    if (Date.now() - lastTap < 1500) v.__eiqUser = true;
    if (v.__eiqUser || !v.muted || v.controls) act("Played " + vidName(v));
  }, true);
  document.addEventListener("copy", function () {
    var s = ""; try { s = String(getSelection() || ""); } catch (e) {}
    act(s ? "Copied “" + clean(s, 40) + "”" : "Copied something");
  });
  document.addEventListener("focusin", function (e) {
    var f = e.target.closest && e.target.closest("form");
    if (!f || PRIVATE && visit.form) return;
    if (!visit.form) { visit.form = { t: Date.now(), fields: [] }; act("Started the enquiry form"); }
    var n = e.target.name || e.target.id; if (n && visit.form.fields.indexOf(n) < 0 && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== "hidden") visit.form.fields.push(n);
  });

  // ---------- turning it into an email ----------
  function dur(ms) {
    var s = Math.round(ms / 1000); if (s < 60) return s + "s";
    var m = Math.floor(s / 60); if (m < 60) return m + "m " + (s % 60 < 10 ? "0" : "") + (s % 60) + "s";
    return Math.floor(m / 60) + "h " + (m % 60) + "m";
  }
  function at(s) { return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60); }
  function nth(n) { var v = n % 100; return n + (v >= 11 && v <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"); }
  function when(t, tz) {
    try { return new Date(t).toLocaleString("en-AU", { timeZone: tz || "Australia/Sydney", weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }); }
    catch (e) { return new Date(t).toString(); }
  }
  function clock(t, tz) { try { return new Date(t).toLocaleTimeString("en-AU", { timeZone: tz, hour: "numeric", minute: "2-digit" }); } catch (e) { return ""; } }
  function dateIn(t, tz) { try { return new Date(t).toLocaleDateString("en-AU", { timeZone: tz, weekday: "short", day: "numeric", month: "short", year: "numeric" }); } catch (e) { return ""; } }
  function day(t) { try { return new Date(t).toLocaleDateString("en-AU", { timeZone: "Australia/Sydney", weekday: "short", day: "numeric", month: "short", year: "numeric" }); } catch (e) { return new Date(t).toDateString(); } }
  function ago(t) {
    var d = Math.round((Date.now() - t) / 86400000);
    return d <= 0 ? "today" : d === 1 ? "yesterday" : d < 14 ? d + " days ago" : d < 60 ? Math.round(d / 7) + " weeks ago" : Math.round(d / 30.4) + " months ago";
  }
  function eventDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ""); if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]), today = new Date(); today.setHours(0, 0, 0, 0);
    var days = Math.round((d - today) / 86400000);
    var txt = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()] + " " + d.getDate() + " " + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getMonth()] + " " + d.getFullYear();
    var rel = days < 0 ? Math.abs(days) + " days ago, so check it" : days === 0 ? "today!" : days === 1 ? "tomorrow" : days < 21 ? "in " + days + " days" : days < 120 ? "in " + Math.round(days / 7) + " weeks" : "in " + Math.round(days / 30.4) + " months";
    return { d: d, days: days, txt: txt, full: txt + " (" + rel + ")", iso: m[1] + m[2] + m[3], next: (function () { var n = new Date(d); n.setDate(n.getDate() + 1); return "" + n.getFullYear() + String(n.getMonth() + 1).padStart(2, "0") + String(n.getDate()).padStart(2, "0"); })() };
  }
  var FREE = /^(gmail|googlemail|outlook|hotmail|live|msn|yahoo|ymail|rocketmail|icloud|me|mac|aol|proton|protonmail|pm|gmx|mail|zoho|fastmail|hey|tutanota|yandex|qq|163|126|bigpond|optusnet|iinet|tpg|internode|westnet|ozemail|dodo|adam|aapt|telstra|exetel|iprimus|netspace|people|virginbroadband|y7mail|outlook365)\./i;
  function company(email) {
    var d = String(email || "").split("@")[1]; if (!d) return null;
    d = d.toLowerCase().trim(); if (FREE.test(d)) return null;
    return { domain: d, site: "https://" + d };
  }
  function telLink(p) {
    var raw = String(p || "").replace(/[^\d+]/g, ""); if (raw.replace(/\D/g, "").length < 8) return "";
    if (raw.charAt(0) !== "+") raw = /^0[2-478]/.test(raw) ? "+61" + raw.slice(1) : /^61/.test(raw) ? "+" + raw : raw;
    return raw;
  }
  function device() {
    var ua = navigator.userAgent || "", h = hints || {}, kind, os = "", br = "", inapp = "";
    var ipad = /iPad/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
    kind = ipad || /Tablet|SM-T|Tab/i.test(ua) && !/Mobile/.test(ua) ? "Tablet" : h.mobile || /Mobi|iPhone|Android.+Mobile/i.test(ua) ? "Phone" : "Computer";
    var m;
    if ((m = /(?:iPhone|CPU) OS (\d+)[._](\d+)/.exec(ua))) os = (ipad ? "iPadOS " : "iOS ") + m[1] + "." + m[2];
    else if (ipad) os = "iPadOS";
    else if ((m = /Android (\d+(?:\.\d+)?)/.exec(ua))) os = "Android " + m[1];
    else if (/Windows NT 10/.test(ua)) os = h.platformVersion ? (parseInt(h.platformVersion, 10) >= 13 ? "Windows 11" : "Windows 10") : "Windows 10 or 11";
    else if (/Windows/.test(ua)) os = "Windows (older)";
    else if (/CrOS/.test(ua)) os = "ChromeOS";
    else if ((m = /Mac OS X (\d+)[._](\d+)/.exec(ua))) os = "macOS" + (h.platformVersion ? " " + h.platformVersion.split(".").slice(0, 2).join(".") : "");
    else if (/Linux/.test(ua)) os = "Linux";
    var B = [[/Edg(?:e|A|iOS)?\/(\d+)/, "Edge"], [/OPR\/(\d+)/, "Opera"], [/SamsungBrowser\/(\d+)/, "Samsung Internet"], [/Firefox\/(\d+)|FxiOS\/(\d+)/, "Firefox"], [/CriOS\/(\d+)/, "Chrome"], [/Chrome\/(\d+)/, "Chrome"], [/Version\/(\d+(?:\.\d+)?).*Safari/, "Safari"]];
    for (var i = 0; i < B.length; i++) { if ((m = B[i][0].exec(ua))) { br = B[i][1] + " " + (m[1] || m[2]); break; } }
    if (navigator.brave) br = br.replace(/^Chrome/, "Brave");
    if (!br && /iPhone|iPad|Macintosh/.test(ua) && /AppleWebKit/.test(ua)) br = "Safari engine (an app's built-in browser)";
    if (/Instagram/.test(ua)) inapp = "Instagram"; else if (/FBAN|FBAV|FB_IAB/.test(ua)) inapp = "Facebook"; else if (/LinkedInApp/.test(ua)) inapp = "LinkedIn";
    else if (/\bGSA\//.test(ua)) inapp = "Google"; else if (/TikTok|musical_ly|Bytedance/i.test(ua)) inapp = "TikTok"; else if (/Snapchat/.test(ua)) inapp = "Snapchat";
    else if (/\bLine\//.test(ua)) inapp = "LINE"; else if (/WhatsApp/.test(ua)) inapp = "WhatsApp";
    var model = h.model ? h.model : /iPhone/.test(ua) ? "iPhone" : ipad ? "iPad" : /Macintosh/.test(ua) ? "Mac" : "";
    return { kind: kind, os: os, br: br, inapp: inapp, model: model };
  }
  function mq(q) { try { return matchMedia(q).matches; } catch (e) { return false; } }
  function tzPlace(tz) {
    if (!tz) return "";
    var city = tz.split("/").pop().replace(/_/g, " ");
    var region = tz.split("/")[0];
    return city + ", " + region;
  }
  function ranked(obj, n) {
    return Object.keys(obj).map(function (k) { return [k, obj[k]]; }).filter(function (x) { return x[1] >= 2000; })
      .sort(function (a, b) { return b[1] - a[1]; }).slice(0, n).map(function (x) { return x[0] + " " + dur(x[1]); });
  }
  function pageName(pg) {
    var t = pg.title.split(/\s[|·–—-]\s/)[0];
    return (pg.p === "/" || /\/index\.html?$/.test(pg.p) ? "Home" : clean(t || pg.p, 40));
  }

  function warmth(o, ev, dev, comp) {
    var pts = 0, why = [];
    function add(n, w) { pts += n; why.push(w); }
    var visits = life ? life.visits.length : 1, active = 0;
    visit.pages.forEach(function (p) { active += p.ms; });
    if (visits >= 4) add(3, nth(visits) + " visit"); else if (visits >= 2) add(2, nth(visits) + " visit");
    if (active >= 8 * 60000) add(3, dur(active) + " on the site"); else if (active >= 3 * 60000) add(2, dur(active) + " on the site"); else if (active >= 60000) add(1, dur(active) + " on the site");
    if (ev) { if (ev.days >= 0 && ev.days <= 45) add(3, "event " + (ev.days < 21 ? "in " + ev.days + " days" : "in " + Math.round(ev.days / 7) + " weeks")); else if (ev.days > 45 && ev.days <= 180) add(2, "date set " + Math.round(ev.days / 30.4) + " months out"); else if (ev.days > 180) add(1, "date already set"); }
    var len = (o.message || "").length; if (len >= 400) add(2, "detailed message"); else if (len >= 150) add(1, "solid message");
    if (o.phone) add(1, "left a phone number");
    if (comp) add(1, "work email (" + comp.domain + ")");
    if (o.used && o.used.builder) add(2, "designed a screen in the builder");
    if (o.used && o.used.sketch) add(2, "drew a sketch");
    if (visit && Object.keys(visit.vids).length) add(1, "watched video");
    if (visit && /Ads|ads/.test(visit.src.how)) add(1, "came from an ad");
    if (life && life.sent && life.sent.length) add(1, "has enquired before");
    var score = Math.max(1, Math.min(10, pts));
    var word = score >= 8 ? "Hot" : score >= 5 ? "Warm" : "Cool";
    var bar = new Array(score + 1).join("▰") + new Array(11 - score).join("▱");
    return { score: score, word: word, line: bar + " " + score + "/10 " + word + (why.length ? ": " + why.slice(0, 5).join(", ") : ": first look, not much to go on"), why: why };
  }

  /* o = { site, ref, name, email, phone, project, date (YYYY-MM-DD), location, message, used: { builder, sketch },
           enquiry: [[label, value], ...]  the form fields, in order, as they should read } */
  function build(o) {
    var out = {}, first = clean(o.name).split(" ")[0] || "them";
    var ev = eventDate(o.date), comp = company(o.email), dev = device(), tel = telLink(o.phone);
    var tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    var active = 0; visit.pages.forEach(function (p) { active += p.ms; });
    var visits = life ? life.visits.length : 0;
    var w = warmth(o, ev, dev, comp);
    function row(k, v) { if (v !== undefined && v !== null && String(v).trim() !== "") out[k] = String(v); }

    // ▌ AT A GLANCE
    var glance = [clean(o.name, 60) + (comp ? " (" + comp.domain + ")" : ""), clean(o.project, 60), ev ? ev.txt + (ev.days >= 0 && ev.days < 120 ? ", " + (ev.days < 21 ? ev.days + " days away" : Math.round(ev.days / 7) + " weeks away") : "") : "", clean(o.location, 50),
      PRIVATE ? "" : visit.src.how.split(" (")[0], PRIVATE ? "" : (visits > 1 ? nth(visits) + " visit" : "first visit"), PRIVATE ? "" : dur(active) + " on site"].filter(Boolean);
    row("▌AT A GLANCE", glance.join(" · "));
    row("Lead warmth", w.line + " (a rough guess from the visit)");
    row("Reference", o.ref);
    var nowT = Date.now(), syd = "Australia/Sydney";
    row("Sent", dateIn(nowT, syd) + ", " + clock(nowT, syd) + " Sydney time" + (tz && tz !== syd ? " · " + clock(nowT, tz) + (dateIn(nowT, tz) !== dateIn(nowT, syd) ? " on " + dateIn(nowT, tz) : "") + " where they are (" + tzPlace(tz) + ")" : ""));

    // ▌ THE ENQUIRY
    row("▌THE ENQUIRY", "From the " + o.site + " contact form. Hit Reply to answer " + first + " directly.");
    (o.enquiry || []).forEach(function (r) { row(r[0], r[1] === "" || r[1] == null ? "Not given" : r[1]); });

    // ▌ QUICK ACTIONS
    var quick = [];
    if (tel) { quick.push(["Call " + first, "tel:" + tel]); quick.push(["Text " + first, "sms:" + tel]); }
    if (ev && ev.days >= 0) quick.push(["Hold the date", "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent("HOLD: " + (o.project || o.site + " enquiry") + " (" + clean(o.name) + ")") + "&dates=" + ev.iso + "/" + ev.next + "&details=" + encodeURIComponent(o.site + " enquiry " + o.ref + "\n" + (o.email || "") + (o.phone ? "\n" + o.phone : "")) + (o.location ? "&location=" + encodeURIComponent(o.location) : "")]);
    if (o.location) quick.push(["Map of " + clean(o.location, 40), "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(o.location)]);
    if (comp) quick.push(["Their company", comp.site + " (from their email address)"]);
    quick.push(["Look " + first + " up", "https://www.google.com/search?q=" + encodeURIComponent("\"" + clean(o.name) + "\"" + (comp ? " " + comp.domain : o.location ? " " + o.location : ""))]);
    row("▌QUICK ACTIONS", "Tap to " + [tel ? "call or text " + first : "", ev && ev.days >= 0 ? "pencil in the date" : "", o.location ? "see where it is" : "", "look them up"].filter(Boolean).join(", "));
    quick.forEach(function (q) { row(q[0], q[1]); });

    if (PRIVATE) {
      row("▌THEIR VISIT", "Not recorded: their browser asks websites not to track, so we respected that.");
    } else {
      // ▌ HOW THEY FOUND US
      var u = visit.src.utm, camp = Object.keys(u).map(function (k) { return k + ": " + u[k]; }).join(", ");
      row("▌HOW THEY FOUND US", visit.src.how + (visits > 1 ? " · " + nth(visits) + " visit" : " · first visit"));
      row("This visit came from", visit.src.how + (visit.src.ref && visit.src.how.indexOf(visit.src.ref) < 0 ? " (" + visit.src.ref + ")" : ""));
      row("Landed on", visit.land);
      if (camp) row("Campaign tags", camp);
      if (visit.src.ad) row("Ad click", visit.src.ad + " (the visit carried an ad click ID)");
      if (life.first && visits > 1) {
        row("First ever visit", day(life.first.t) + " (" + ago(life.first.t) + "), from " + life.first.src.how + ", landing on " + life.first.land);
        var syd = "Australia/Sydney", today = dateIn(Date.now(), syd);
        var prev = life.visits.slice(0, -1).slice(-6).map(function (t) { return dateIn(t, syd) === today ? "today " + clock(t, syd) : dateIn(t, syd).replace(/,? \d{4}$/, "") + " " + clock(t, syd); });
        row("Visits so far", visits + (prev.length ? " (earlier: " + prev.join(", ") + ", Sydney time)" : ""));
      } else row("Visits so far", "This is their first visit from this device");
      if (life.sent && life.sent.length) row("Enquired before", life.sent.slice(-3).map(function (s) { return s.ref + " on " + day(s.t); }).join(", ") + " (from this device)");

      // ▌ WHAT THEY LOOKED AT
      var pages = visit.pages.filter(function (p, i) { return p.ms >= 1000 || i === visit.pages.length - 1; });
      row("▌WHAT THEY LOOKED AT", dur(active) + " actively on the site this visit, " + pages.length + (pages.length === 1 ? " page" : " pages") + (visit.away ? ", switched away " + visit.away + (visit.away === 1 ? " time" : " times") : ""));
      if (pages.length > 1) row("Journey", pages.slice(-12).map(function (p) { return pageName(p) + " (" + dur(p.ms) + ")"; }).join(" → "));
      var secs = ranked(visit.sec, 8); if (secs.length) row("Most time on", secs.join(" · "));
      row("Scrolled", pages.slice(-6).map(function (p) { return (pages.length > 1 ? pageName(p) + " " : "") + p.sc + "%"; }).join(" · ") + " of the way down");
      var vids = ranked(visit.vids, 5); if (vids.length) row("Watched", vids.join(" · "));
      var did = visit.acts.filter(function (a) { return !/^Started the enquiry form$/.test(a.l); }).slice(-18);
      if (did.length) row("Things they did", did.map(function (a) { return at(a.s) + " " + a.l; }).join(" · "));
      if (visit.form) row("Writing the enquiry", "Took " + dur(Date.now() - visit.form.t) + (visit.form.fields.length ? ", filled in: " + visit.form.fields.join(", ") : ""));
    }

    // ▌ THEIR DEVICE
    var scr = screen || {}, dpr = window.devicePixelRatio || 1, conn = navigator.connection || {};
    var head2 = [dev.model && dev.model !== dev.kind ? dev.model : dev.kind, dev.os, dev.br, dev.inapp ? "inside the " + dev.inapp + " app" : ""].filter(Boolean).join(" · ");
    row("▌THEIR DEVICE", head2);
    row("Device", dev.kind + (dev.model ? ", " + dev.model : "") + (navigator.maxTouchPoints > 0 ? ", touch screen" : ""));
    row("System", dev.os || "Unknown");
    row("Browser", (dev.br || "Unknown") + (dev.inapp ? " (opened inside the " + dev.inapp + " app, so they probably came from a link there)" : ""));
    row("Screen", (scr.width || "?") + " × " + (scr.height || "?") + " at " + Math.round(dpr * 100) / 100 + "x" + " · window " + innerWidth + " × " + innerHeight + (scr.orientation && scr.orientation.type ? ", " + scr.orientation.type.split("-")[0] : ""));
    row("Display settings", [mq("(prefers-color-scheme: dark)") ? "dark mode" : "light mode", mq("(prefers-reduced-motion: reduce)") ? "reduced motion" : "", mq("(forced-colors: active)") ? "high contrast" : "", mq("(prefers-contrast: more)") ? "more contrast" : ""].filter(Boolean).join(", "));
    row("Languages", (navigator.languages || [navigator.language]).slice(0, 4).join(", "));
    if (tz) row("Time zone", tz + " · roughly " + tzPlace(tz) + " (from their device settings)");
    if (conn.effectiveType || conn.downlink) row("Connection", [conn.type, conn.effectiveType ? conn.effectiveType.toUpperCase() + " speed" : "", conn.downlink ? "about " + conn.downlink + " Mbps" : "", conn.saveData ? "data saver on" : ""].filter(Boolean).join(", "));
    if (navigator.hardwareConcurrency || navigator.deviceMemory) row("Hardware", [navigator.hardwareConcurrency ? navigator.hardwareConcurrency + " processor cores" : "", navigator.deviceMemory ? "at least " + navigator.deviceMemory + " GB memory" : ""].filter(Boolean).join(", "));

    // ▌ THE FINE PRINT
    row("▌THE FINE PRINT", "Sent from " + location.href.split("#")[0]);
    row("Page title", document.title);
    row("Their browser's full description", navigator.userAgent);
    if (PRIVATE) row("Privacy signal", "Their browser sends Global Privacy Control or Do Not Track, so no visit history was kept.");

    var subj = o.site + " enquiry: " + clean(o.name, 40) + (o.project ? " · " + clean(o.project, 50) : o.message ? " · " + clean(o.message, 40) : "") + (ev ? " · " + ev.txt.replace(/^\w+ /, "") : "") + " [" + w.word + "] " + o.ref;
    return { subject: subj, fields: out, warmth: w };
  }

  function noteSent(ref, site) {
    if (PRIVATE || !life) return;
    life.sent = (life.sent || []).concat([{ ref: ref, t: Date.now() }]).slice(-10);
    put(localStorage, LS, life);
    act("Sent enquiry " + ref);
  }

  /* For a form that already builds its own Web3Forms payload: keeps its settings and enquiry fields,
     swaps its basic visit fields for the full picture. */
  function merge(payload, o) {
    var CFG = ["access_key", "subject", "from_name", "replyto", "botcheck", "redirect", "ccemail", "webhook"];
    var DROP = o.drop || [];
    var enq = []; Object.keys(payload).forEach(function (k) { if (CFG.indexOf(k) < 0 && DROP.indexOf(k) < 0 && k !== "Reference") enq.push([k.charAt(0).toUpperCase() + k.slice(1), payload[k]]); });
    o.enquiry = enq;
    var b = build(o), res = {};
    CFG.forEach(function (k) { if (k in payload) res[k] = payload[k]; });
    res.subject = b.subject + (o.subjectExtra || "");
    Object.keys(b.fields).forEach(function (k) { res[k] = b.fields[k]; });
    return res;
  }

  function reference(prefix) {
    var d = new Date(), p = function (x) { return (x < 10 ? "0" : "") + x; }, L = "ABCDEFGHJKLMNPQRSTUVWXYZ", r = "";
    for (var i = 0; i < 3; i++) r += L[Math.floor(Math.random() * L.length)];
    return prefix + "-" + p(d.getDate()) + p(d.getMonth() + 1) + String(d.getFullYear()).slice(2) + "-" + r;
  }

  window.EnquiryInsight = { build: build, merge: merge, noteSent: noteSent, reference: reference, eventDate: eventDate, private: PRIVATE };
})();
