// Visualisations: the hero nearest-neighbour graph and the QuantMind dot grids.
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Dot grids (QuantMind checker results) ----------
  document.querySelectorAll(".dots[data-total]").forEach(function (el) {
    var total = +el.getAttribute("data-total"), on = +el.getAttribute("data-on");
    var frag = document.createDocumentFragment();
    for (var i = 0; i < total; i++) {
      var d = document.createElement("i");
      if (i < on) d.className = "on";
      d.style.setProperty("--i", i);
      frag.appendChild(d);
    }
    el.appendChild(frag);
  });

  // ---------- Hero field ----------
  // An illustrative embedding space: clustered points, each linked to its two nearest
  // neighbours. Moving the pointer runs a k-nearest-neighbour query against the points.
  var canvas = document.getElementById("hero-field");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  var hero = canvas.closest(".hero");

  var seed = 20260515;
  function rand() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
  function gauss() { var u = rand() || 1e-6, v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  var W = 0, H = 0, dpr = 1, pts = [], edges = [], colors = {}, pointer = null, running = false, visible = true, t0 = performance.now();

  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    colors.node = cs.getPropertyValue("--node").trim();
    colors.edge = cs.getPropertyValue("--edge").trim();
    colors.a = cs.getPropertyValue("--accent").trim();
    colors.b = cs.getPropertyValue("--accent-2").trim();
  }

  function build() {
    seed = 20260515;
    var mobile = W < 760;
    var n = mobile ? 110 : W < 1200 ? 190 : 260;
    // Clusters sit mostly on the right so the text keeps a calm background.
    var centres = mobile
      ? [[.25,.22,.12],[.7,.18,.1],[.55,.42,.09],[.85,.55,.08],[.3,.6,.07]]
      : [[.62,.28,.07],[.78,.62,.08],[.9,.3,.06],[.55,.72,.06],[.72,.45,.05],[.42,.2,.05],[.95,.82,.05]];
    pts = [];
    for (var i = 0; i < n; i++) {
      var c = centres[i % centres.length];
      var x = c[0] + gauss() * c[2], y = c[1] + gauss() * c[2] * 1.15;
      if (rand() < .18) { x = .3 + rand() * .7; y = rand(); } // background noise points
      x = Math.max(.01, Math.min(.99, x)); y = Math.max(.02, Math.min(.98, y));
      pts.push({ hx: x * W, hy: y * H, x: x * W, y: y * H, ph: rand() * 6.283, sp: .25 + rand() * .5, amp: 2 + rand() * 5,
                 k: i % centres.length, r: 1 + rand() * 1.3 });
    }
    // Two nearest neighbours per point, computed once on the home positions.
    edges = [];
    var seen = {};
    for (var a = 0; a < n; a++) {
      var best = [[Infinity, -1], [Infinity, -1]];
      for (var b = 0; b < n; b++) {
        if (a === b) continue;
        var dx = pts[a].hx - pts[b].hx, dy = pts[a].hy - pts[b].hy, d = dx * dx + dy * dy;
        if (d < best[0][0]) { best[1] = best[0]; best[0] = [d, b]; } else if (d < best[1][0]) best[1] = [d, b];
      }
      for (var m = 0; m < 2; m++) {
        var j = best[m][1]; if (j < 0) continue;
        var key = a < j ? a + "-" + j : j + "-" + a;
        if (!seen[key] && best[m][0] < Math.pow(Math.min(W, H) * .16, 2)) { seen[key] = 1; edges.push([a, j]); }
      }
    }
  }

  function resize() {
    var r = hero.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.round(r.width); H = Math.round(r.height);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
    draw(performance.now());
  }

  function draw(now) {
    var t = (now - t0) / 1000;
    ctx.clearRect(0, 0, W, H);
    var i, p;
    for (i = 0; i < pts.length; i++) {
      p = pts[i];
      if (reduce) { p.x = p.hx; p.y = p.hy; }
      else { p.x = p.hx + Math.cos(t * p.sp + p.ph) * p.amp; p.y = p.hy + Math.sin(t * p.sp * .8 + p.ph) * p.amp; }
    }
    ctx.lineWidth = 1;
    ctx.strokeStyle = colors.edge;
    ctx.beginPath();
    for (i = 0; i < edges.length; i++) {
      var a = pts[edges[i][0]], b = pts[edges[i][1]];
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    }
    ctx.stroke();

    for (i = 0; i < pts.length; i++) {
      p = pts[i];
      ctx.fillStyle = p.k === 0 ? colors.a : p.k === 1 ? colors.b : colors.node;
      ctx.globalAlpha = p.k < 2 ? .75 : 1;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Nearest-neighbour query at the pointer
    if (pointer) {
      var k = 7, near = [];
      for (i = 0; i < pts.length; i++) {
        var dx = pts[i].x - pointer.x, dy = pts[i].y - pointer.y;
        near.push([dx * dx + dy * dy, i]);
      }
      near.sort(function (u, v) { return u[0] - v[0]; });
      near = near.slice(0, k);
      ctx.strokeStyle = colors.a; ctx.lineWidth = 1;
      ctx.globalAlpha = .6;
      ctx.beginPath();
      near.forEach(function (q) { var s = pts[q[1]]; ctx.moveTo(pointer.x, pointer.y); ctx.lineTo(s.x, s.y); });
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = colors.a;
      near.forEach(function (q) { var s = pts[q[1]]; ctx.beginPath(); ctx.arc(s.x, s.y, 3, 0, 6.283); ctx.fill(); });
      ctx.beginPath(); ctx.arc(pointer.x, pointer.y, 4.5, 0, 6.283);
      ctx.lineWidth = 1.5; ctx.stroke();
    }
  }

  function loop(now) {
    if (!running) return;
    draw(now);
    requestAnimationFrame(loop);
  }
  function start() { if (!running && visible && !document.hidden && !reduce) { running = true; requestAnimationFrame(loop); } }
  function stop() { running = false; }

  readColors();
  resize();
  start();

  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(resize, 150); });
  document.addEventListener("themechange", function () { readColors(); draw(performance.now()); });
  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; visible ? start() : stop(); }).observe(hero);
  }

  // Pointer queries only on devices with a fine pointer, so touch scrolling is never captured.
  if (window.matchMedia("(pointer: fine)").matches) {
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (reduce) draw(performance.now());
    });
    hero.addEventListener("pointerleave", function () { pointer = null; if (reduce) draw(performance.now()); });
  }
})();
