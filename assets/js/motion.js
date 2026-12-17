// Motion: scroll reveals, path drawing, magnetic buttons and pointer lighting.
// Content is visible by default. Hidden starting states only apply once .reveal-ready is set here,
// and a failsafe reveals everything if the observer never reports.
(function () {
  var root = document.documentElement;
  var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  var items = Array.prototype.slice.call(document.querySelectorAll(".reveal"));

  // Prepare drawable paths and stagger indices before anything is hidden.
  document.querySelectorAll(".draw").forEach(function (p) { p.setAttribute("pathLength", "1"); });
  document.querySelectorAll(".probes tbody tr").forEach(function (tr, i) { tr.style.setProperty("--i", i); });
  // Nested reveal content inside a study (probes) follows its article.
  function showAll() { items.forEach(function (el) { el.classList.add("is-visible"); }); }

  function setup() {
    if (mq.matches || !("IntersectionObserver" in window)) { root.classList.remove("reveal-ready"); showAll(); return null; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
    items.forEach(function (el) { if (!el.classList.contains("is-visible")) io.observe(el); });
    root.classList.add("reveal-ready");
    return io;
  }
  var observer = setup();

  // Failsafe: anything already on screen after load is shown, and nothing stays hidden after 4 s of idling.
  window.addEventListener("load", function () {
    setTimeout(function () {
      items.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) el.classList.add("is-visible");
      });
    }, 500);
  });
  var lastScroll = Date.now();
  window.addEventListener("scroll", function () { lastScroll = Date.now(); }, { passive: true });
  setInterval(function () {
    if (Date.now() - lastScroll < 1500) return;
    items.forEach(function (el) {
      if (el.classList.contains("is-visible")) return;
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 1.1 && r.bottom > 0) el.classList.add("is-visible");
    });
  }, 1200);

  // Respond if the reduced-motion preference changes while the page is open.
  function onPref() {
    root.classList.toggle("motion", !mq.matches);
    if (mq.matches) { if (observer) observer.disconnect(); observer = null; root.classList.remove("reveal-ready"); showAll(); }
    else if (!observer) { observer = setup(); }
    document.dispatchEvent(new CustomEvent("motionchange", { detail: !mq.matches }));
  }
  if (mq.addEventListener) mq.addEventListener("change", onPref); else if (mq.addListener) mq.addListener(onPref);

  // Pointer effects only for precise pointers.
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  function allowed() { return fine.matches && root.classList.contains("motion"); }

  // Magnetic buttons: drift a few pixels towards the pointer.
  document.querySelectorAll(".magnetic").forEach(function (b) {
    b.addEventListener("pointermove", function (e) {
      if (!allowed()) return;
      var r = b.getBoundingClientRect();
      var dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      b.style.setProperty("--tx", (dx * 8).toFixed(2) + "px");
      b.style.setProperty("--ty", (dy * 6).toFixed(2) + "px");
    });
    b.addEventListener("pointerleave", function () { b.style.removeProperty("--tx"); b.style.removeProperty("--ty"); });
  });

  // Card lighting follows the pointer.
  document.querySelectorAll(".card").forEach(function (c) {
    c.addEventListener("pointermove", function (e) {
      if (!fine.matches) return;
      var r = c.getBoundingClientRect();
      c.style.setProperty("--mx", (e.clientX - r.left) + "px");
      c.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });
})();
