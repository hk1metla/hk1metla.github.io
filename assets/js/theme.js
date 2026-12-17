// Theme switch. The saved choice is applied before paint by the inline script in <head>.
// Where the View Transitions API exists, the new theme opens as a circle from the toggle.
(function () {
  var root = document.documentElement;
  var btn = document.querySelector(".theme-toggle");
  if (!btn) return;

  function current() { return root.getAttribute("data-theme") === "light" ? "light" : "dark"; }
  function sync() {
    var t = current();
    btn.setAttribute("aria-label", "Switch to " + (t === "light" ? "dark" : "light") + " theme");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "light" ? "#f3f1ec" : "#080b12");
  }
  function apply(next) {
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("sn-theme", next); } catch (e) {}
    sync();
    document.dispatchEvent(new CustomEvent("themechange", { detail: next }));
  }

  btn.addEventListener("click", function () {
    var next = current() === "light" ? "dark" : "light";
    var animate = root.classList.contains("motion") && typeof document.startViewTransition === "function";
    if (!animate) { apply(next); return; }
    var r = btn.getBoundingClientRect();
    var x = r.left + r.width / 2, y = r.top + r.height / 2;
    var radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    var vt = document.startViewTransition(function () { apply(next); });
    vt.ready.then(function () {
      root.animate(
        { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + radius + "px at " + x + "px " + y + "px)"] },
        { duration: 650, easing: "cubic-bezier(.22,1,.36,1)", pseudoElement: "::view-transition-new(root)" }
      );
    }).catch(function () {});
  });

  sync();
})();
