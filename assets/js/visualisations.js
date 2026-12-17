// Visualisations drawn in the browser.
//  1. Hero landscape: a point-sampled synthetic loss surface with an optimisation path (illustrative).
//  2. Skillens dot field: one dot per learner with test records, 25,797, with the 43 scorable learners marked.
(function () {
  var root = document.documentElement;
  function motionOK() { return root.classList.contains("motion"); }
  function ink(name) { return getComputedStyle(root).getPropertyValue(name).trim() || "160 170 190"; }
  function rgba(rgb, a) { return "rgba(" + rgb.replace(/\s+/g, ",") + "," + a.toFixed(3) + ")"; }
  function lcg(seed) { var s = seed >>> 0; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

  /* =========================================================
     1. Hero landscape
     ========================================================= */
  var canvas = document.getElementById("landscape");
  if (canvas && canvas.getContext) (function () {
    var ctx = canvas.getContext("2d", { alpha: true });
    var hero = canvas.closest(".hero");
    var W = 0, H = 0, dpr = 1, C = 0, R = 0, pts = null, light = null, path = [], inks = {};
    var pointer = null, visible = true, rafId = null, last = 0, t0 = performance.now(), pathT0 = performance.now();
    var lowPower = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) || (navigator.connection && navigator.connection.saveData);
    var yawPtr = 0, pitchPtr = 0;

    // Synthetic surface: a wide basin, a shallower local minimum, a ridge and gentle ripples.
    function h(x, z) {
      var v = 0;
      v -= 0.62 * Math.exp(-((x - 0.55) * (x - 0.55) + (z - 0.12) * (z - 0.12)) / 0.34);
      v -= 0.34 * Math.exp(-((x + 0.78) * (x + 0.78) + (z + 0.38) * (z + 0.38)) / 0.16);
      v += 0.30 * Math.exp(-((x + 0.05) * (x + 0.05)) / 0.05 - ((z - 0.55) * (z - 0.55)) / 0.5);
      v += 0.05 * Math.sin(3.1 * x + 0.6) * Math.cos(3.7 * z);
      v += 0.10 * (x * x * 0.12 + z * z * 0.25);
      return v * 0.95;
    }
    function grad(x, z) { var e = 1e-3; return [(h(x + e, z) - h(x - e, z)) / (2 * e), (h(x, z + e) - h(x, z - e)) / (2 * e)]; }

    // Gradient descent with momentum from a point on the upper slope.
    (function () {
      var x = 1.5, z = 0.95, vx = 0, vz = 0;
      for (var i = 0; i < 500; i++) {
        var g = grad(x, z);
        vx = 0.88 * vx - 0.06 * g[0]; vz = 0.88 * vz - 0.06 * g[1];
        x += vx; z += vz;
        path.push([x, h(x, z), z]);
        if (Math.abs(vx) + Math.abs(vz) < 2e-4 && i > 40) break;
      }
    })();

    function build() {
      var small = W < 760;
      C = small ? 52 : W < 1200 ? 76 : 96;
      R = small ? 26 : W < 1200 ? 38 : 48;
      pts = new Float32Array(C * R * 3);
      light = new Float32Array(C * R);
      var L = [-0.45, 0.85, -0.3], ll = Math.hypot(L[0], L[1], L[2]);
      for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) {
        var x = -1.6 + 3.2 * c / (C - 1), z = -1 + 2 * r / (R - 1), y = h(x, z), i = r * C + c;
        pts[i * 3] = x; pts[i * 3 + 1] = y; pts[i * 3 + 2] = z;
        var g = grad(x, z), nx = -g[0], ny = 1, nz = -g[1], nl = Math.hypot(nx, ny, nz);
        light[i] = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / (nl * ll));
      }
    }

    function readInks() { inks.dot = ink("--ink-dot"); inks.lit = ink("--ink-lit"); inks.acc = ink("--ink-accent"); inks.path = ink("--ink-path"); }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      var small = rect.width < 760;
      dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
      W = Math.max(1, Math.round(rect.width)); H = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
      draw(performance.now());
    }

    // Projection state for the current frame
    var cy0, sy0, cp, sp, f, ox, oy;
    function setCamera(t) {
      var small = W < 760;
      var drift = motionOK() ? Math.sin(t * 0.00011) * 0.10 : 0;
      var yaw = -0.52 + drift + yawPtr * 0.16, pitch = 0.58 + pitchPtr * 0.05;
      cy0 = Math.cos(yaw); sy0 = Math.sin(yaw); cp = Math.cos(pitch); sp = Math.sin(pitch);
      f = small ? Math.min(W * 0.95, H * 1.5) : Math.min(W * 0.56, H * 1.1);
      // Keep the basin (end of the path) at a fixed spot, so the surface turns around it.
      ox = 0; oy = 0;
      var end = path[path.length - 1], q = project(end[0], end[1], end[2]);
      ox = (small ? W * 0.56 : W * 0.63) - q[0];
      oy = (small ? H * 0.62 : H * 0.64) - q[1];
    }
    var out = [0, 0, 0];
    function project(x, y, z) {
      var X = x * cy0 - z * sy0, Z = x * sy0 + z * cy0;
      y *= 1.35;
      var Y2 = y * cp + Z * sp, Z2 = Z * cp - y * sp;
      var s = f / (Z2 + 3.4);
      out[0] = ox + X * s; out[1] = oy - Y2 * s; out[2] = Z2;
      return out;
    }

    var buckets = 7;
    function draw(now) {
      if (!pts) return;
      ctx.clearRect(0, 0, W, H);
      setCamera(now - t0);
      var n = C * R, i, p;
      var sx = new Float32Array(n), sy = new Float32Array(n), sd = new Float32Array(n);
      for (i = 0; i < n; i++) {
        p = project(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]);
        sx[i] = p[0]; sy[i] = p[1]; sd[i] = p[2];
      }

      // Contour structure: every fourth row and every eighth column, very faint.
      ctx.lineWidth = 1;
      ctx.strokeStyle = rgba(inks.dot, 0.09);
      ctx.beginPath();
      var r, c;
      for (r = 0; r < R; r += 4) { for (c = 0; c < C; c++) { i = r * C + c; if (c === 0) ctx.moveTo(sx[i], sy[i]); else ctx.lineTo(sx[i], sy[i]); } }
      for (c = 0; c < C; c += 8) { for (r = 0; r < R; r++) { i = r * C + c; if (r === 0) ctx.moveTo(sx[i], sy[i]); else ctx.lineTo(sx[i], sy[i]); } }
      ctx.stroke();

      // Points, bucketed by brightness so each bucket is one fill.
      var px = pointer ? pointer.x : -1e4, py = pointer ? pointer.y : -1e4, rad2 = 110 * 110;
      for (var b = 0; b < buckets; b++) {
        ctx.fillStyle = rgba(b >= buckets - 2 ? inks.lit : inks.dot, 0.10 + b * 0.085);
        ctx.beginPath();
        for (i = 0; i < n; i++) {
          var depth = 1 - Math.min(1, Math.max(0, (sd[i] + 1.3) / 2.6)); // 1 near, 0 far
          var v = Math.min(buckets - 1, Math.floor((light[i] * 0.7 + depth * 0.45) * buckets * 0.86));
          if (v !== b) continue;
          var s = 0.7 + depth * 1.3;
          ctx.rect(sx[i] - s / 2, sy[i] - s / 2, s, s);
        }
        ctx.fill();
      }

      // Nearest points to the pointer: a quiet local query.
      if (pointer) {
        ctx.fillStyle = rgba(inks.acc, 0.85);
        ctx.beginPath();
        for (i = 0; i < n; i++) {
          var dx = sx[i] - px, dy = sy[i] - py, d2 = dx * dx + dy * dy;
          if (d2 < rad2) { var k = 1 - d2 / rad2, s2 = 0.8 + k * 1.8; ctx.rect(sx[i] - s2 / 2, sy[i] - s2 / 2, s2, s2); }
        }
        ctx.fill();
      }

      // Optimisation path
      var total = path.length, prog = 1;
      if (motionOK()) {
        var cyc = ((now - pathT0) % 11000) / 11000;
        prog = Math.min(1, cyc / 0.72);
      }
      var shown = Math.max(2, Math.floor(total * prog));
      ctx.lineWidth = 1.6; ctx.lineJoin = "round"; ctx.lineCap = "round";
      ctx.strokeStyle = rgba(inks.path, 0.9);
      ctx.beginPath();
      for (i = 0; i < shown; i++) { p = project(path[i][0], path[i][1] + 0.012, path[i][2]); if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); }
      ctx.stroke();
      ctx.fillStyle = rgba(inks.path, 0.9);
      for (i = 0; i < shown; i += 8) { p = project(path[i][0], path[i][1] + 0.012, path[i][2]); ctx.beginPath(); ctx.arc(p[0], p[1], 1.8, 0, 6.283); ctx.fill(); }
      p = project(path[shown - 1][0], path[shown - 1][1] + 0.012, path[shown - 1][2]);
      ctx.fillStyle = rgba(inks.path, 0.18); ctx.beginPath(); ctx.arc(p[0], p[1], 9, 0, 6.283); ctx.fill();
      ctx.fillStyle = rgba(inks.path, 1); ctx.beginPath(); ctx.arc(p[0], p[1], 3.4, 0, 6.283); ctx.fill();
    }

    var mobile = window.matchMedia("(max-width: 760px), (pointer: coarse)");
    function frame(now) {
      rafId = null;
      if (!visible || document.hidden || !motionOK() || lowPower) return;
      var interval = mobile.matches ? 33 : 16;
      if (now - last >= interval - 1) { last = now; draw(now); }
      rafId = requestAnimationFrame(frame);
    }
    function start() { if (rafId === null && visible && !document.hidden && motionOK() && !lowPower) rafId = requestAnimationFrame(frame); }
    function stop() { if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; } }
    function redraw() { if (rafId === null) requestAnimationFrame(function (t) { draw(t); }); }

    readInks();
    // Draw the first frame once the page has loaded, then animate when the browser is idle.
    var boot = function () {
      resize();
      var go = function () { start(); };
      if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 1200 }); else setTimeout(go, 300);
    };
    if (document.readyState === "complete") boot(); else window.addEventListener("load", boot, { once: true });

    var rt;
    if ("ResizeObserver" in window) new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(resize, 120); }).observe(canvas);
    else window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(resize, 120); });
    document.addEventListener("themechange", function () { readInks(); redraw(); });
    document.addEventListener("motionchange", function () { stop(); start(); redraw(); });
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else start(); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) start(); else stop(); }).observe(hero);

    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      hero.addEventListener("pointermove", function (e) {
        var r = canvas.getBoundingClientRect();
        pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
        yawPtr = (e.clientX / window.innerWidth - 0.5); pitchPtr = (e.clientY / window.innerHeight - 0.5);
        if (rafId === null) redraw();
      });
      hero.addEventListener("pointerleave", function () { pointer = null; yawPtr = 0; pitchPtr = 0; if (rafId === null) redraw(); });
    }
  })();

  /* =========================================================
     2. Skillens dot field: 25,797 learners, 43 scorable, 24 under the stricter rule
     ========================================================= */
  var field = document.getElementById("dotfield");
  if (field && field.getContext) (function () {
    var N = 25797, HIT = 43, STRICT = 24;
    var ctx = field.getContext("2d");
    var rnd = lcg(20261214), hits = [], set = {};
    while (hits.length < HIT) { var k = Math.floor(rnd() * N); if (!set[k]) { set[k] = 1; hits.push(k); } }
    var progress = motionOK() ? 0 : 1, animating = false;

    function draw() {
      var w = field.clientWidth; if (!w) return;
      var hgt = Math.round(w / 2.4), dpr = Math.min(window.devicePixelRatio || 1, 2);
      field.width = Math.round(w * dpr); field.height = Math.round(hgt * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, hgt);
      var cols = Math.ceil(Math.sqrt(N * w / hgt)), rows = Math.ceil(N / cols);
      var px = w / cols, py = hgt / rows, s = Math.max(0.6, Math.min(px, py) * 0.55);
      ctx.fillStyle = rgba(ink("--ink-dot"), 0.38);
      ctx.beginPath();
      for (var i = 0; i < N; i++) { var c = i % cols, r = (i / cols) | 0; ctx.rect(c * px + (px - s) / 2, r * py + (py - s) / 2, s, s); }
      ctx.fill();
      var acc = ink("--ink-accent"), lit = ink("--ink-lit"), e = progress;
      hits.forEach(function (k, j) {
        var c = k % cols, r = (k / cols) | 0, x = c * px + px / 2, y = r * py + py / 2;
        var local = Math.max(0, Math.min(1, e * 1.6 - j / HIT * 0.6));
        if (local <= 0) return;
        ctx.fillStyle = rgba(acc, 0.16 * local); ctx.beginPath(); ctx.arc(x, y, 7 * local, 0, 6.283); ctx.fill();
        ctx.fillStyle = rgba(acc, local); ctx.beginPath(); ctx.arc(x, y, 2.3, 0, 6.283); ctx.fill();
        if (j < STRICT) { ctx.strokeStyle = rgba(lit, 0.9 * local); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, 4.6, 0, 6.283); ctx.stroke(); }
      });
    }
    function animate() {
      if (animating || progress >= 1) return;
      animating = true;
      var t0 = performance.now();
      (function step(t) {
        progress = Math.min(1, (t - t0) / 1600);
        draw();
        if (progress < 1) requestAnimationFrame(step); else animating = false;
      })(t0);
    }
    draw();
    if (progress < 1 && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); animate(); } }, { threshold: 0.4 });
      io.observe(field);
      setTimeout(function () { if (progress === 0 && !animating) { progress = 1; draw(); } }, 8000);
    } else { progress = 1; draw(); }
    var rt;
    window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(draw, 150); });
    document.addEventListener("themechange", draw);
    document.addEventListener("motionchange", function () { if (!motionOK()) { progress = 1; draw(); } });
  })();
})();
