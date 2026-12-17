/* Group Hug enquiry form. Sends through Web3Forms, the same way as the Screensmith and Eyebyte sites.
   The key lives in config.js (formKey). With no key, the visitor's email app opens with the enquiry written out. */
(function () {
  "use strict";
  var cfg = window.GH_SITE || {}, C = cfg.contact || {};
  var form = document.getElementById("enq"); if (!form) return;
  var done = document.getElementById("enqDone"), status = document.getElementById("enqStatus"), send = document.getElementById("enqSend");
  var KEY = (cfg.formKey || "").trim(), GHC = window.GHContact || { email: function () { return ""; }, phone: function () { return ""; } };
  // the address and number are unscrambled only now, after a person has filled in the form
  function EMAIL() { return GHC.email(); }
  function PHONE() { return GHC.phone(); }
  var t0 = Date.now();
  var landing = location.search, referrer = document.referrer;
  var devHost = location.protocol === "file:" || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

  if (!KEY && devHost) {
    var n = document.createElement("p"); n.className = "enq-dev";
    n.textContent = "Not connected yet: put the Web3Forms key in assets/js/config.js (formKey). Until then, Send opens the visitor's email app.";
    form.appendChild(n);
  }

  var F = {
    name: { el: form.elements.name, err: document.getElementById("fNameErr") },
    email: { el: form.elements.email, err: document.getElementById("fEmailErr") },
    message: { el: form.elements.message, err: document.getElementById("fMsgErr") },
  };
  function setErr(f, msg) {
    f.err.textContent = msg || "";
    if (msg) f.el.setAttribute("aria-invalid", "true"); else f.el.removeAttribute("aria-invalid");
  }
  function check(key) {
    var v = F[key].el.value.trim();
    if (key === "name") return v ? "" : "Add your name.";
    if (key === "email") {
      if (!v) return "Add an email address we can reply to.";
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "That email address looks incomplete.";
    }
    if (key === "message") return v ? "" : "Tell us a little about the event.";
    return "";
  }
  Object.keys(F).forEach(function (k) {
    F[k].el.addEventListener("blur", function () { if (F[k].el.value.trim()) setErr(F[k], check(k)); });
    F[k].el.addEventListener("input", function () { if (F[k].el.hasAttribute("aria-invalid")) setErr(F[k], check(k)); });
  });

  function reference() {
    var d = new Date(), p = function (x) { return (x < 10 ? "0" : "") + x; }, L = "ABCDEFGHJKLMNPQRSTUVWXYZ", r = "";
    for (var i = 0; i < 3; i++) r += L[Math.floor(Math.random() * L.length)];
    return "GH-" + p(d.getDate()) + p(d.getMonth() + 1) + String(d.getFullYear()).slice(2) + "-" + r;
  }
  function sydneyTime() {
    try { return new Date().toLocaleString("en-AU", { timeZone: "Australia/Sydney", weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }); }
    catch (e) { return new Date().toString(); }
  }
  function cameFrom() {
    var q = new URLSearchParams(landing), bits = [];
    ["utm_source", "utm_medium", "utm_campaign", "gclid", "fbclid"].forEach(function (k) { if (q.get(k)) bits.push(k.replace("utm_", "") + ": " + (k === "gclid" || k === "fbclid" ? "yes" : q.get(k))); });
    var from = "Typed in or bookmarked";
    if (referrer) { try { from = new URL(referrer).hostname.replace(/^www\./, ""); } catch (e) { from = referrer; } }
    return from + (bits.length ? " (" + bits.join(", ") + ")" : "");
  }
  function device() {
    var ua = navigator.userAgent, kind = /iPad|Tablet/i.test(ua) ? "Tablet" : /Mobi|iPhone|Android/i.test(ua) ? "Phone" : "Computer";
    var br = /Edg\//.test(ua) ? "Edge" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Other browser";
    return kind + ", " + br;
  }
  function onSite() {
    var s = Math.round((Date.now() - t0) / 1000);
    return s < 60 ? s + " seconds" : Math.round(s / 60) + " min";
  }

  function busy(on) {
    send.disabled = on; send.textContent = on ? "Sending…" : "Send enquiry";
    form.setAttribute("aria-busy", on ? "true" : "false");
  }
  function say(msg, bad) { status.textContent = msg; status.classList.toggle("bad", !!bad); }

  function showDone(data, ref, viaEmail) {
    document.getElementById("doneName").textContent = data.name;
    var m = data.message.replace(/\s+/g, " ");
    document.getElementById("doneMsg").textContent = m.length > 130 ? m.slice(0, 128).trim() + "…" : m;
    document.getElementById("doneRef").textContent = ref;
    var first = data.name.split(/\s+/)[0];
    document.getElementById("doneTitle").textContent = viaEmail ? "Almost there, " + first + "." : "Thanks, " + first + ". Your enquiry is with us.";
    document.getElementById("doneText").innerHTML = viaEmail
      ? "Your email app should have opened with your enquiry written out. Press send there and it comes straight to us. If nothing opened, email <a href=\"mailto:" + EMAIL() + "\">" + EMAIL() + "</a>."
      : "We'll get back to you soon. Your reference is <b>" + ref + "</b>.";
    form.hidden = true; done.hidden = false;
    requestAnimationFrame(function () { done.classList.add("in"); done.focus({ preventScroll: true }); });
    var r = done.getBoundingClientRect();
    if (r.top < 80 || r.top > window.innerHeight * 0.6) window.scrollBy({ top: r.top - 120, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (form.elements.botcheck.checked) return;
    var first = null;
    Object.keys(F).forEach(function (k) { var m = check(k); setErr(F[k], m); if (m && !first) first = F[k].el; });
    if (first) { say(""); first.focus(); return; }

    var data = {
      name: F.name.el.value.trim(),
      email: F.email.el.value.trim(),
      phone: form.elements.phone.value.trim(),
      message: F.message.el.value.trim(),
    };
    var ref = reference();

    if (!KEY) {
      var body = data.message + "\n\n" + data.name + (data.phone ? "\n" + data.phone : "") + "\n\nReference: " + ref;
      location.href = "mailto:" + EMAIL() + "?subject=" + encodeURIComponent("Group Hug enquiry " + ref) + "&body=" + encodeURIComponent(body);
      showDone(data, ref, true);
      return;
    }

    busy(true); say("");
    var payload = {
      access_key: KEY,
      subject: "Group Hug enquiry from " + data.name + " (" + ref + ")",
      from_name: "grouphug.social",
      replyto: data.email,
      botcheck: false,
    };
    var enquiry = [["Name", data.name], ["Email", data.email], ["Phone", data.phone || "Not given"], ["Message", data.message]];
    var I = window.EnquiryInsight;
    if (I) {
      // the full picture: the enquiry, quick actions, how they found us, what they looked at, their device (enquiry-insight.js)
      var b = I.build({ site: "Group Hug", ref: ref, name: data.name, email: data.email, phone: data.phone, message: data.message, enquiry: enquiry });
      payload.subject = b.subject;
      Object.keys(b.fields).forEach(function (k) { payload[k] = b.fields[k]; });
    } else {
      payload.Reference = ref;
      enquiry.forEach(function (r) { payload[r[0]] = r[1]; });
      payload.Sent = sydneyTime() + " (Sydney)";
      payload["Time on site"] = onSite();
      payload["Came from"] = cameFrom();
      payload.Device = device();
    }
    var ctrl = "AbortController" in window ? new AbortController() : null, timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 20000);
    fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      signal: ctrl ? ctrl.signal : undefined,
    })
      .then(function (r) { return r.json().catch(function () { return { success: false }; }).then(function (j) { return { ok: r.ok && j.success !== false, status: r.status }; }); })
      .then(function (res) {
        clearTimeout(timer); busy(false);
        if (res.ok) { if (window.EnquiryInsight) window.EnquiryInsight.noteSent(ref); form.reset(); showDone(data, ref, false); }
        else if (res.status === 429) say("Too many enquiries from this connection just now. Wait a minute and send again, or email " + EMAIL() + ".", true);
        else say("Your enquiry didn't send. Send it again, or email " + EMAIL() + " or call " + PHONE() + ".", true);
      })
      .catch(function () {
        clearTimeout(timer); busy(false);
        say("Your enquiry didn't send, because the connection dropped. Check you're online and send again, or email " + EMAIL() + ".", true);
      });
  });

  document.getElementById("enqAgain").addEventListener("click", function () {
    done.classList.remove("in"); done.hidden = true; form.hidden = false; say("");
    F.name.el.focus();
  });
})();
