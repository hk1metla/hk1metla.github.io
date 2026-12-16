// Theme switcher. The saved choice is applied before paint by an inline script in <head>.
(function () {
  var root = document.documentElement;
  var btn = document.querySelector(".theme-toggle");
  if (!btn) return;

  function label() {
    var current = root.getAttribute("data-theme") === "light" ? "light" : "dark";
    btn.setAttribute("aria-label", "Switch to " + (current === "light" ? "dark" : "light") + " theme");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", current === "light" ? "#f7f5f0" : "#080b12");
  }

  btn.addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("sn-theme", next); } catch (e) {}
    label();
    document.dispatchEvent(new CustomEvent("themechange", { detail: next }));
  });

  label();
})();
