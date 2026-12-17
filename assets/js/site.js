/* Selliro — site behaviour. No dependencies. */
(function () {
  "use strict";

  window.__selliro = true; // tells the inline fallback in <head> that this script ran
  var doc = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) doc.classList.add("reduced");

  var WHATSAPP = "917411501872";

  /* Header: solid background after scrolling, hide on scroll down ------- */
  var header = document.querySelector(".site-header");
  var lastY = window.scrollY;
  var ticking = false;
  function onScroll() {
    var y = window.scrollY;
    if (header) {
      header.classList.toggle("is-scrolled", y > 20);
      var menuOpen = doc.classList.contains("menu-open");
      header.classList.toggle("is-hidden", !menuOpen && y > 400 && y > lastY + 4);
      if (y < lastY - 4) header.classList.remove("is-hidden");
    }
    lastY = y;
    updateProcess();
    updateStatement();
    ticking = false;
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });

  /* Mobile menu ---------------------------------------------------------- */
  var toggle = document.querySelector(".menu-toggle");
  var menu = document.getElementById("mobile-menu");
  function setMenu(open) {
    doc.classList.toggle("menu-open", open);
    if (toggle) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
    if (menu) menu.setAttribute("aria-hidden", String(!open));
    if (header) header.classList.remove("is-hidden");
  }
  if (toggle && menu) {
    toggle.addEventListener("click", function () { setMenu(!doc.classList.contains("menu-open")); });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
    window.addEventListener("resize", function () { if (window.innerWidth >= 1000) setMenu(false); });
  }

  /* Reveal on scroll ----------------------------------------------------- */
  var revealEls = document.querySelectorAll(".reveal, .reveal-img, .step");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* Rotating word in the hero headline ---------------------------------- */
  document.querySelectorAll("[data-rotator]").forEach(function (rot) {
    var words = rot.querySelectorAll("span");
    if (words.length < 2 || reduceMotion) { if (words[0]) words[0].classList.add("is-active"); return; }
    var i = 0;
    words[0].classList.add("is-active");
    setInterval(function () {
      var cur = words[i];
      cur.classList.remove("is-active");
      cur.classList.add("is-leaving");
      setTimeout(function () { cur.classList.remove("is-leaving"); }, 700);
      i = (i + 1) % words.length;
      words[i].classList.add("is-active");
    }, 2600);
  });

  /* Hero stage: every screen in the device scene switches project together */
  var stage = document.querySelector("[data-stage]");
  if (stage) {
    var swaps = stage.querySelectorAll("[data-swap]");
    var stageTabs = stage.querySelectorAll(".stage__tab");
    var stageN = stageTabs.length, stageCur = 0;
    var goTo = function (k) {
      k = (k + stageN) % stageN;
      if (k === stageCur) return;
      var prev = stageCur;
      stageCur = k;
      swaps.forEach(function (box) {
        var items = box.querySelectorAll(":scope > .sw");
        items.forEach(function (it, i) {
          it.classList.toggle("is-on", i === k);
          it.classList.toggle("is-prev", i === prev);
        });
        // keep the old screen underneath until the new one has wiped in
        setTimeout(function () { if (items[prev] && stageCur !== prev) items[prev].classList.remove("is-prev"); }, 1100);
      });
      stageTabs.forEach(function (t, i) {
        t.classList.toggle("is-active", i === k);
        t.setAttribute("aria-pressed", String(i === k));
      });
    };
    stageTabs.forEach(function (t, i) {
      t.addEventListener("click", function () { goTo(i); });
      // the progress line finishing moves to the next project (paused on hover / off screen)
      t.querySelector(".stage__bar span").addEventListener("animationend", function () {
        if (!reduceMotion && t.classList.contains("is-active")) goTo(stageCur + 1);
      });
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { stage.classList.toggle("is-offscreen", !en[0].isIntersecting); }).observe(stage);
    }
    // 3D tilt following the pointer (desktop); the phone and card sit in front, so they shift more
    var scene = stage.querySelector(".scene");
    if (!reduceMotion && window.matchMedia("(hover: hover) and (min-width: 1000px)").matches) {
      var heroEl = document.querySelector(".hero");
      heroEl.addEventListener("pointermove", function (e) {
        var r = scene.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        var dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        scene.style.setProperty("--ry", (-9 + dx * 10).toFixed(2) + "deg");
        scene.style.setProperty("--rx", (4 - dy * 7).toFixed(2) + "deg");
      });
      heroEl.addEventListener("pointerleave", function () { scene.style.removeProperty("--ry"); scene.style.removeProperty("--rx"); });
    }
  }

  /* Videos: play only while on screen; keep the poster for reduced motion */
  var videos = document.querySelectorAll("video[data-autoplay]");
  if (videos.length && "IntersectionObserver" in window && !reduceMotion) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.25 });
    videos.forEach(function (v) { vio.observe(v); });
  }

  /* Service cards: spotlight follows the pointer ------------------------ */
  document.querySelectorAll(".service").forEach(function (card) {
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty("--mx", (e.clientX - r.left) + "px");
      card.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });

  /* Statement: words light up as you scroll ----------------------------- */
  var statement = document.querySelector("[data-statement]");
  var statementWords = [];
  if (statement && !reduceMotion) {
    var text = statement.textContent.trim().split(/\s+/);
    statement.innerHTML = text.map(function (w) { return '<span class="word">' + w + "</span>"; }).join(" ");
    statementWords = statement.querySelectorAll(".word");
  }
  function updateStatement() {
    if (!statementWords.length) return;
    var r = statement.getBoundingClientRect();
    var vh = window.innerHeight;
    var p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
    var lit = Math.round(p * statementWords.length);
    statementWords.forEach(function (w, k) { w.classList.toggle("is-lit", k < lit); });
  }

  /* Process timeline: rail fills as you scroll -------------------------- */
  var process = document.querySelector(".process");
  var rail = process && process.querySelector(".process__rail span");
  function updateProcess() {
    if (!rail) return;
    var r = process.getBoundingClientRect();
    var p = Math.min(1, Math.max(0, (window.innerHeight * 0.6 - r.top) / r.height));
    rail.style.setProperty("--progress", (p * 100).toFixed(1) + "%");
  }

  /* Work filters --------------------------------------------------------- */
  var filters = document.querySelector("[data-filters]");
  if (filters) {
    var items = document.querySelectorAll("[data-cat]");
    var grid = document.querySelector(".work-grid");
    filters.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      var cat = btn.getAttribute("data-filter");
      filters.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
      if (grid) grid.classList.toggle("work-grid--flat", cat !== "all");
      items.forEach(function (it) {
        var show = cat === "all" || it.getAttribute("data-cat").split(" ").indexOf(cat) > -1;
        it.classList.toggle("is-filtered-out", !show);
        it.classList.remove("is-entering");
        if (show) { void it.offsetWidth; it.classList.add("is-entering"); it.classList.add("is-in"); }
      });
    });
  }

  /* Forms: send to Formspree without leaving the page ------------------- */
  document.querySelectorAll("form[data-ajax]").forEach(function (form) {
    var status = form.querySelector(".form-status");
    form.addEventListener("submit", function (e) {
      if (!window.fetch || !window.FormData) return; // old browser: normal submit
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var btn = form.querySelector("[type=submit]");
      var label = btn && btn.querySelector(".btn__label");
      var original = label ? label.textContent : "";
      if (btn) btn.disabled = true;
      if (label) label.textContent = "Sending…";
      fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (res) {
          if (!res.ok) throw new Error("bad status " + res.status);
          form.reset();
          show("is-ok", form.getAttribute("data-success") || "Thanks! Your message has been sent.");
          if (typeof window.gtag === "function") window.gtag("event", "generate_lead", { form_id: form.id || "form" });
        })
        .catch(function () {
          show("is-err", "Sorry, that didn’t go through. Please email pradeep@selliro.co.in or message us on WhatsApp.");
        })
        .then(function () {
          if (btn) btn.disabled = false;
          if (label) label.textContent = original;
        });
    });
    function show(cls, msg) {
      if (!status) { alert(msg); return; }
      status.className = "form-status " + cls;
      status.textContent = msg;
      status.setAttribute("tabindex", "-1");
      status.focus({ preventScroll: true });
    }
  });

  /* Floating WhatsApp button -------------------------------------------- */
  var wa = document.querySelector(".wa-float");
  if (wa) {
    var page = document.title.split("|")[0].trim();
    wa.href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent("Hi Selliro, I found you via your website (" + page + "). I'd like to talk about my Shopify store.");
    var showWa = function () { wa.classList.add("is-visible"); };
    window.addEventListener("scroll", function () { if (window.scrollY > 300) showWa(); }, { passive: true });
    setTimeout(showWa, 4000);
  }

  /* Home: services tabs (accordion on phones) ----------------------------- */
  document.querySelectorAll("[data-svc-tabs]").forEach(function (root) {
    var tabs = [].slice.call(root.querySelectorAll(".svc-tab"));
    var wide = window.matchMedia("(min-width: 960px)");
    // fetch the hidden panels' images early, so switching tabs never shows an empty panel
    var warm = function () { root.querySelectorAll(".svc-panel img[loading='lazy']").forEach(function (i) { i.loading = "eager"; }); };
    if ("IntersectionObserver" in window) {
      var wio = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { warm(); wio.disconnect(); } }, { rootMargin: "600px 0px" });
      wio.observe(root);
    } else warm();
    var select = function (tab, fromHover) {
      var open = tab.classList.contains("is-on");
      if (open && (wide.matches || fromHover)) return;
      tabs.forEach(function (t) {
        var on = t === tab && !(open && !wide.matches);
        t.classList.toggle("is-on", on);
        t.setAttribute("aria-expanded", on ? "true" : "false");
        var panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.classList.toggle("is-on", on);
      });
      if (!wide.matches && !open && !fromHover) {
        var top = tab.getBoundingClientRect().top;
        if (top < 70) window.scrollBy({ top: top - 90, behavior: "smooth" });
      }
    };
    tabs.forEach(function (t) {
      t.addEventListener("click", function () { select(t, false); });
      t.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse" && wide.matches) select(t, true); });
    });
  });

  /* Services page: highlight the service in view in the sticky menu ------ */
  var spyLinks = [].slice.call(document.querySelectorAll("[data-spy]"));
  if (spyLinks.length) {
    var spyBar = document.querySelector(".svc-nav__inner");
    var spyTick = function () {
      var line = window.innerHeight * 0.45, first = true;
      spyLinks.forEach(function (a) {
        var el = document.getElementById(a.getAttribute("data-spy"));
        var r = el ? el.getBoundingClientRect() : null;
        var on = !!r && r.top < line && r.bottom > line - 24;
        if (on && first && !a.classList.contains("is-active") && spyBar) spyBar.scrollTo({ left: a.offsetLeft - 40, behavior: "smooth" });
        if (on) first = false;
        a.classList.toggle("is-active", on);
      });
    };
    window.addEventListener("scroll", spyTick, { passive: true });
    spyTick();
  }

  /* Back to top with scroll progress ------------------------------------- */
  var topBtn = document.querySelector(".top-float");
  if (topBtn) {
    var topTick = false;
    var topUpdate = function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      topBtn.style.setProperty("--off", String(100 - p * 100));
      topBtn.classList.toggle("is-visible", window.scrollY > 500);
      topTick = false;
    };
    window.addEventListener("scroll", function () { if (!topTick) { topTick = true; requestAnimationFrame(topUpdate); } }, { passive: true });
    window.addEventListener("resize", topUpdate);
    topBtn.addEventListener("click", function () {
      var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      var h = document.querySelector(".site-header");
      if (h) h.classList.remove("is-hidden");
    });
    topUpdate();
  }

  /* Footer year ----------------------------------------------------------- */
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  onScroll();
})();
