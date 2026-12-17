// Interface behaviour: navigation, menu, active section, filters, chart toggle, research map, copy buttons.
(function () {
  var doc = document.documentElement;
  var nav = document.querySelector(".nav");
  var menu = document.getElementById("nav-menu");
  var toggle = document.querySelector(".menu-toggle");
  var progress = document.querySelector(".progress span");
  var indicator = document.querySelector(".nav__indicator");
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav__links a[href^="#"]'));

  /* ---------- Scrolled state and reading progress ---------- */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY || window.pageYOffset;
      if (nav) nav.classList.toggle("is-scrolled", y > 8);
      var max = doc.scrollHeight - window.innerHeight;
      if (progress) progress.style.setProperty("--p", max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* ---------- Mobile menu ---------- */
  var isOpen = false;
  function setMenu(open, returnFocus) {
    if (!toggle || !menu) return;
    isOpen = open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.classList.toggle("is-open", open);
    nav.classList.toggle("is-open", open);
    if (open) { var first = menu.querySelector("a"); if (first) first.focus({ preventScroll: true }); }
    else if (returnFocus) toggle.focus();
  }
  if (toggle && menu) {
    toggle.addEventListener("click", function () { setMenu(!isOpen); });
    menu.addEventListener("click", function (e) { if (e.target.closest("a") && isOpen) setMenu(false); });
    document.addEventListener("keydown", function (e) {
      if (!isOpen) return;
      if (e.key === "Escape") { setMenu(false, true); return; }
      if (e.key === "Tab") {
        // keep focus inside the open menu and its toggle
        var items = [toggle].concat(Array.prototype.slice.call(menu.querySelectorAll("a, button")));
        var i = items.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
        else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0].focus(); }
      }
    });
    document.addEventListener("click", function (e) { if (isOpen && !nav.contains(e.target)) setMenu(false); });
    var wide = window.matchMedia("(min-width: 961px)");
    var onWide = function (m) { if (m.matches && isOpen) setMenu(false); };
    if (wide.addEventListener) wide.addEventListener("change", onWide); else if (wide.addListener) wide.addListener(onWide);
  }

  /* ---------- Active section with a sliding indicator ---------- */
  function moveIndicator(a) {
    if (!indicator) return;
    if (!a || window.innerWidth <= 960) { indicator.style.setProperty("--io", 0); return; }
    var m = menu.getBoundingClientRect(), r = a.getBoundingClientRect();
    indicator.style.setProperty("--ix", (r.left - m.left + 12) + "px");
    indicator.style.setProperty("--iw", Math.max(0, r.width - 24) + "px");
    indicator.style.setProperty("--io", 1);
  }
  if ("IntersectionObserver" in window && links.length) {
    var map = {};
    links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var alias = { interests: "projects", education: "education", profile: "profile" };
    var active = null;
    var setActive = function (id) {
      var a = map[id] || map[alias[id]];
      if (!a || a === active) return;
      active = a;
      links.forEach(function (l) {
        var on = l === a;
        l.classList.toggle("is-active", on);
        if (on) l.setAttribute("aria-current", "true"); else l.removeAttribute("aria-current");
      });
      moveIndicator(a);
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) setActive(en.target.id); });
    }, { rootMargin: "-42% 0px -52% 0px" });
    document.querySelectorAll("main section[id], main div[id='education']").forEach(function (s) { io.observe(s); });
    window.addEventListener("resize", function () { moveIndicator(active); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { moveIndicator(active); });
  }

  /* ---------- Project filters ---------- */
  var filterBar = document.querySelector(".filters");
  if (filterBar) {
    var cards = Array.prototype.slice.call(document.querySelectorAll(".gallery .card"));
    var status = document.getElementById("filter-status");
    filterBar.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-filter]");
      if (!b) return;
      var f = b.getAttribute("data-filter");
      filterBar.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      var shown = 0;
      cards.forEach(function (c) {
        var match = f === "all" || c.getAttribute("data-domain") === f;
        var was = !c.classList.contains("is-filtered-out");
        c.classList.toggle("is-filtered-out", !match);
        if (match) { shown++; c.classList.add("is-visible"); if (!was) { c.classList.remove("is-entering"); void c.offsetWidth; c.classList.add("is-entering"); } }
      });
      var gal = document.querySelector(".gallery");
      if (gal) gal.setAttribute("data-count", f === "all" ? "all" : String(shown));
      if (status) status.textContent = shown + (shown === 1 ? " project" : " projects") + " shown";
    });
  }

  /* ---------- Skillens candidate-policy toggle ---------- */
  var chart = document.getElementById("skillens-chart");
  if (chart) {
    var seg = chart.querySelector(".seg");
    var note = chart.querySelector(".chart-note");
    seg.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-policy]");
      if (!b) return;
      var p = b.getAttribute("data-policy");
      seg.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      chart.querySelectorAll(".ci-bars li").forEach(function (li) {
        var v = (li.getAttribute("data-" + p) || "").split(" ");
        if (v.length !== 3) return;
        li.style.setProperty("--v", v[0]); li.style.setProperty("--lo", v[1]); li.style.setProperty("--hi", v[2]);
        var val = li.querySelector(".ci-bars__val");
        if (val) val.textContent = (+v[0]).toFixed(3);
      });
      if (note) note.textContent = note.getAttribute("data-note-" + p);
    });
  }

  /* ---------- Research map column highlight ---------- */
  var rmap = document.querySelector(".rmap");
  if (rmap) {
    rmap.addEventListener("pointerover", function (e) {
      var cell = e.target.closest("thead th");
      rmap.querySelectorAll(".is-col").forEach(function (c) { c.classList.remove("is-col"); });
      if (!cell) return;
      var i = cell.cellIndex;
      if (i < 1 || i > 7) return;
      rmap.querySelectorAll("tbody tr").forEach(function (tr) { if (tr.cells[i]) tr.cells[i].classList.add("is-col"); });
    });
    rmap.addEventListener("pointerleave", function () { rmap.querySelectorAll(".is-col").forEach(function (c) { c.classList.remove("is-col"); }); });
  }

  /* ---------- Copy citation ---------- */
  document.querySelectorAll(".copy[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var src = document.getElementById(b.getAttribute("data-copy"));
      if (!src || !navigator.clipboard) return;
      navigator.clipboard.writeText(src.textContent.trim()).then(function () {
        var t = b.textContent; b.textContent = "Copied"; setTimeout(function () { b.textContent = t; }, 1600);
      }).catch(function () { b.textContent = "Select and copy"; });
    });
  });

  /* ---------- Article table of contents ---------- */
  var toc = document.querySelector(".toc");
  if (toc && "IntersectionObserver" in window) {
    var tl = Array.prototype.slice.call(toc.querySelectorAll("a"));
    var tio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        tl.forEach(function (a) { a.classList.toggle("is-active", a.getAttribute("href") === "#" + en.target.id); });
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    document.querySelectorAll(".prose > section[id]").forEach(function (s) { tio.observe(s); });
  }
})();
