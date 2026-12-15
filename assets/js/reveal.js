/* Group Hug: contact details that bots can't read.
   The email address and phone number are never in the page as text. config.js holds them scrambled,
   and a link only unscrambles its detail when a person reaches for it (points at it, tabs to it or taps
   it). Then the characters squeeze in, one after another, like posts landing on the wall, and the link
   works as normal. A first tap on a phone shows the detail; the next one calls or emails. */
(function () {
  "use strict";
  var K = "Room for everyone.";
  var S = ((window.GH_SITE || {}).contact || {}).secret || {};

  function unscramble(b) {
    if (!b) return "";
    try {
      var d = atob(b), out = "";
      for (var i = 0; i < d.length; i++) out += String.fromCharCode(d.charCodeAt(i) ^ K.charCodeAt(i % K.length));
      return out;
    } catch (e) { return ""; }
  }
  // For whoever looks after the site: on your own PC (not the live site), open the browser's Console and
  // type ghScramble("new@email.com") to get the scrambled text to paste into config.js.
  if (/^(localhost|127\.|$)/.test(location.hostname)) {
    window.ghScramble = function (s) {
      var out = "";
      for (var i = 0; i < s.length; i++) out += String.fromCharCode(s.charCodeAt(i) ^ K.charCodeAt(i % K.length));
      return btoa(out);
    };
  }
  window.GHContact = {
    email: function () { return unscramble(S.email); },
    phone: function () { return unscramble(S.phone); },
    phoneLink: function () { return unscramble(S.phoneLink) || unscramble(S.phone).replace(/\s/g, ""); }
  };

  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var subject = "?subject=" + encodeURIComponent("Planning a Group Hug social collage");

  function reveal(a) {
    if (a.dataset.shown) return;
    var kind = a.dataset.reveal, text = kind === "email" ? GHContact.email() : GHContact.phone();
    if (!text) return;
    a.dataset.shown = "1";
    a.href = kind === "email" ? "mailto:" + text + (a.dataset.subject === "no" ? "" : subject) : "tel:" + GHContact.phoneLink();
    a.setAttribute("aria-label", (kind === "email" ? "Email us at " : "Call us on ") + text);
    a.removeAttribute("role");
    var box = a.querySelector(".rv") || a;
    box.textContent = "";
    box.classList.add("rv-on");
    // each character arrives from somewhere a little different, and they land in order
    for (var i = 0; i < text.length; i++) {
      var c = document.createElement("i");
      c.textContent = text[i] === " " ? " " : text[i];
      c.setAttribute("aria-hidden", "true");
      if (!still) {
        var ang = Math.random() * Math.PI * 2, far = 18 + Math.random() * 26;
        c.style.setProperty("--dx", (Math.cos(ang) * far).toFixed(1) + "px");
        c.style.setProperty("--dy", (Math.sin(ang) * far * 0.8).toFixed(1) + "px");
        c.style.setProperty("--r", (Math.random() * 50 - 25).toFixed(0) + "deg");
        c.style.setProperty("--d", (i * 28) + "ms");
      }
      box.appendChild(c);
    }
    // once they've landed, it's plain text again: it copies, wraps and underlines like any other link
    setTimeout(function () { box.textContent = text; }, still ? 0 : text.length * 28 + 700);
  }

  function arm(a) {
    var fine = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;
    a.setAttribute("role", "button");
    if (fine) a.addEventListener("pointerenter", function () { reveal(a); });
    a.addEventListener("focus", function () { reveal(a); });
    a.addEventListener("click", function (e) {
      if (!a.dataset.shown) { e.preventDefault(); reveal(a); }
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-reveal]"), arm);
})();
