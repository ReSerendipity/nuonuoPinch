/* 捏捏糯糯 · Canvas 软体角色、场景与动效 */
(function (global) {
  'use strict';

  var D = global.NuonuoData;
  var NS = {};
  var TAU = Math.PI * 2;
  var FONT = '"PingFang SC", "HarmonyOS Sans SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
  var FACE = '#5C4033';
  var OUTLINE = '#E7BE9F';

  var canvas = null;
  var ctx = null;
  var W = 0, H = 0, DPR = 1;
  var baseCx = 0, baseCy = 0, baseR = 100;
  var N = 44;
  var pts = [];
  var rafId = 0;
  var lastFrame = 0;
  var elapsed = 0;
  var running = false;
  var cb = {};

  var expression = 'calm';
  var exprUntil = 0;
  var accessory = 'sprout';
  var petGlow = 0;
  var squishW = 0;
  var particles = [];
  var words = [];
  var rings = [];
  var ambient = [];
  var feedAnim = null;
  var chewUntil = 0;
  var lastInteract = 0;
  var sleeping = false;
  var idleFired = false;
  var blinkUntil = 0;
  var nextBlinkAt = 2000;
  var bounceStart = -1000;
  var lastGeom = { cx: 0, cy: 0, rx: 60, ry: 60 };
  var zzzAt = 0;

  var pointer = {
    id: null, down: false, x: 0, y: 0, startX: 0, startY: 0, startT: 0,
    lastX: 0, lastY: 0, mode: 'none', travel: 0, petTravel: 0,
    lastPetAt: 0, pullTriggered: false, grabX: 0, grabY: 0, maxDist: 0
  };

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function nowMs() { return (global.performance && global.performance.now) ? global.performance.now() : Date.now(); }
  function rand(a, b) { return a + Math.random() * (b - a); }

  /* ---------- 基础路径工具 ---------- */

  function roundRectPath(c, x, y, w, h, r) {
    var rad = Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.lineTo(x + w - rad, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rad);
    c.lineTo(x + w, y + h - rad);
    c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    c.lineTo(x + rad, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rad);
    c.lineTo(x, y + rad);
    c.quadraticCurveTo(x, y, x + rad, y);
    c.closePath();
  }

  function blobPath(c, list) {
    var len = list.length;
    var mx = (list[len - 1].x + list[0].x) / 2;
    var my = (list[len - 1].y + list[0].y) / 2;
    c.beginPath();
    c.moveTo(mx, my);
    for (var i = 0; i < len; i++) {
      var cur = list[i];
      var next = list[(i + 1) % len];
      var nx = (cur.x + next.x) / 2;
      var ny = (cur.y + next.y) / 2;
      c.quadraticCurveTo(cur.x, cur.y, nx, ny);
    }
    c.closePath();
  }

  function heartPath(c, x, y, s) {
    c.beginPath();
    c.moveTo(x, y + s * 0.42);
    c.bezierCurveTo(x - s * 0.95, y - s * 0.18, x - s * 0.55, y - s * 0.95, x, y - s * 0.38);
    c.bezierCurveTo(x + s * 0.55, y - s * 0.95, x + s * 0.95, y - s * 0.18, x, y + s * 0.42);
    c.closePath();
  }

  function starPath(c, x, y, r, inner, rot) {
    c.beginPath();
    for (var i = 0; i < 10; i++) {
      var ang = (rot || 0) - Math.PI / 2 + i * Math.PI / 5;
      var rad = (i % 2 === 0) ? r : r * inner;
      var px = x + Math.cos(ang) * rad;
      var py = y + Math.sin(ang) * rad;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
  }

  function topPointOf(list) {
    var best = list[0];
    for (var i = 1; i < list.length; i++) {
      if (list[i].y < best.y) best = list[i];
    }
    return best;
  }

  /* ---------- 布局与物理 ---------- */

  function layout() {
    if (!canvas) return;
    var rect = canvas.getBoundingClientRect();
    if (!rect || rect.width < 10 || rect.height < 10) return;
    W = rect.width;
    H = rect.height;
    DPR = Math.min(2.5, global.devicePixelRatio || 1);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    baseCx = W / 2;
    baseCy = H * 0.545;
    baseR = Math.max(56, Math.min(W * 0.27, H * 0.235, 148));
    buildPts();
    buildAmbient();
  }

  function buildPts() {
    pts = [];
    for (var i = 0; i < N; i++) {
      var ang = -Math.PI / 2 + i * TAU / N;
      var rx = baseR * 1.06;
      var ry = baseR * 0.94;
      pts.push({
        ang: ang,
        x: baseCx + Math.cos(ang) * rx,
        y: baseCy + Math.sin(ang) * ry,
        vx: 0, vy: 0
      });
    }
  }

  function buildAmbient() {
    ambient = [];
    var count = 16;
    for (var i = 0; i < count; i++) {
      ambient.push({
        x: Math.random() * Math.max(W, 1),
        y: Math.random() * Math.max(H, 1),
        r: rand(1.4, 4.2),
        speed: rand(5, 16),
        drift: rand(-8, 8),
        phase: rand(0, TAU),
        alpha: rand(0.3, 0.75),
        warm: Math.random() < 0.35
      });
    }
  }

  function computeGeom() {
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (var i = 0; i < N; i++) {
      var p = pts[i];
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    var rx = Math.max(10, (maxX - minX) / 2);
    var ry = Math.max(10, (maxY - minY) / 2);
    lastGeom = { cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, rx: rx, ry: ry };
    return lastGeom;
  }

  function stepPhysics(dt, now) {
    elapsed = now;
    var t = now;
    var breath = 1 + 0.014 * Math.sin(t * 0.0021);
    var rx0 = baseR * 1.06 * breath;
    var ry0 = baseR * 0.94 * breath;

    if (petGlow > 0) petGlow = Math.max(0, petGlow - 0.028 * dt);

    if (pointer.down && pointer.mode === 'press') {
      if (now - pointer.startT > 180 && pointer.travel < 9) {
        pointer.mode = 'squish';
        emit('squish', { x: pointer.x, y: pointer.y });
      }
    }
    var squishTarget = (pointer.down && pointer.mode === 'squish') ? 1 : 0;
    squishW += (squishTarget - squishW) * Math.min(1, 0.18 * dt);

    for (var i = 0; i < N; i++) {
      var p = pts[i];
      var ang = p.ang;
      var hx = baseCx + Math.cos(ang) * rx0;
      var hy = baseCy + Math.sin(ang) * ry0;
      var tx = hx;
      var ty = hy;

      if (squishW > 0.01) {
        var dxp = hx - pointer.x;
        var dyp = hy - pointer.y;
        var sig = baseR * 0.66;
        var w = Math.exp(-(dxp * dxp + dyp * dyp) / (2 * sig * sig)) * squishW;
        tx += (baseCx - hx) * 0.56 * w;
        ty += (baseCy - hy) * 0.56 * w + baseR * 0.04 * w;
      }
      if (pointer.down && pointer.mode === 'pull') {
        var gdx = hx - pointer.startX;
        var gdy = hy - pointer.startY;
        var sig2 = baseR * 0.72;
        var w2 = Math.exp(-(gdx * gdx + gdy * gdy) / (2 * sig2 * sig2));
        tx += clamp(pointer.grabX * 1.2, -baseR * 1.9, baseR * 1.9) * w2;
        ty += clamp(pointer.grabY * 1.2, -baseR * 1.9, baseR * 1.9) * w2;
      }
      if (pointer.down && pointer.mode === 'pet') {
        var pdx = hx - pointer.x;
        var pdy = hy - pointer.y;
        var sig3 = baseR * 0.62;
        var w3 = Math.exp(-(pdx * pdx + pdy * pdy) / (2 * sig3 * sig3));
        ty += baseR * 0.075 * w3;
        tx += Math.sin(t * 0.012 + i * 0.6) * 1.6 * w3;
      }

      var ax = (tx - p.x) * 0.16;
      var ay = (ty - p.y) * 0.16;
      var damp = Math.pow(0.85, dt);
      p.vx = (p.vx + ax) * damp;
      p.vy = (p.vy + ay) * damp;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      var dx = p.x - baseCx;
      var dy = p.y - baseCy;
      var dist = Math.sqrt(dx * dx + dy * dy);
      var maxDist = baseR * 2.05;
      if (dist > maxDist) {
        p.x = baseCx + dx / dist * maxDist;
        p.y = baseCy + dy / dist * maxDist;
        p.vx *= 0.5;
        p.vy *= 0.5;
      }
    }

    if (pointer.down) lastInteract = now;
    if (!idleFired && now - lastInteract > D.IDLE_MS) {
      idleFired = true;
      sleeping = true;
      expression = 'sleepy';
      exprUntil = 0;
      emit('idle', {});
    }
    if (!sleeping && exprUntil > 0 && now > exprUntil) {
      expression = 'calm';
      exprUntil = 0;
    }
  }

  function emit(type, detail) {
    if (cb.onAction) cb.onAction(type, detail || {});
  }

  function applyImpulse(x, y, strength) {
    for (var i = 0; i < N; i++) {
      var p = pts[i];
      var dx = p.x - x;
      var dy = p.y - y;
      var d2 = dx * dx + dy * dy;
      var sig = baseR * 0.55;
      var w = Math.exp(-d2 / (2 * sig * sig));
      var d = Math.sqrt(d2) || 1;
      p.vx += (dx / d) * strength * w;
      p.vy += (dy / d) * strength * w;
    }
  }

  /* ---------- 粒子与飘字 ---------- */

  function addParticle(p) {
    if (particles.length > 110) particles.shift();
    particles.push(p);
  }

  function spawnHearts(x, y, count) {
    for (var i = 0; i < count; i++) {
      addParticle({
        type: 'heart', x: x + rand(-16, 16), y: y + rand(-6, 10),
        vx: rand(-0.5, 0.5), vy: rand(-1.5, -0.9), g: 0.004,
        life: rand(900, 1500), maxLife: 1500, size: rand(9, 16),
        color: ['#FF8F86', '#FF6F7D', '#FFB3A7'][i % 3], rot: rand(-0.3, 0.3), vr: rand(-0.02, 0.02)
      });
    }
  }

  function spawnSparkles(x, y, count, color) {
    for (var i = 0; i < count; i++) {
      var a = rand(0, TAU);
      var sp = rand(0.6, 2.4);
      addParticle({
        type: 'star', x: x + rand(-10, 10), y: y + rand(-10, 10),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.4, g: 0.01,
        life: rand(500, 1000), maxLife: 1000, size: rand(5, 11),
        color: color || '#FFD76E', rot: rand(0, TAU), vr: rand(-0.08, 0.08)
      });
    }
  }

  function spawnPuffs(x, y, count) {
    for (var i = 0; i < count; i++) {
      addParticle({
        type: 'puff', x: x + rand(-18, 18), y: y + rand(-6, 6),
        vx: rand(-0.5, 0.5), vy: rand(-0.7, -0.2), g: -0.002,
        life: rand(500, 850), maxLife: 850, size: rand(8, 16),
        color: 'rgba(255,255,255,0.85)', rot: 0, vr: 0
      });
    }
  }

  function spawnCrumbs(x, y, count) {
    for (var i = 0; i < count; i++) {
      addParticle({
        type: 'crumb', x: x + rand(-8, 8), y: y + rand(-4, 4),
        vx: rand(-1.4, 1.4), vy: rand(-1.6, -0.4), g: 0.07,
        life: rand(450, 800), maxLife: 800, size: rand(2.5, 5),
        color: ['#E8B275', '#F4D39C', '#D99A62'][i % 3], rot: 0, vr: 0
      });
    }
  }

  function spawnConfetti(count) {
    var colors = ['#FF8F86', '#FFD76E', '#9CC9AE', '#BFD8F0', '#F6A25C', '#FFB3A7'];
    for (var i = 0; i < count; i++) {
      addParticle({
        type: 'confetti', x: rand(W * 0.15, W * 0.85), y: rand(-40, H * 0.1),
        vx: rand(-0.6, 0.6), vy: rand(0.6, 2.2), g: 0.02,
        life: rand(1400, 2300), maxLife: 2300, size: rand(5, 10),
        color: colors[i % colors.length], rot: rand(0, TAU), vr: rand(-0.1, 0.1)
      });
    }
  }

  function spawnWord(text, x, y, opt) {
    opt = opt || {};
    words.push({
      text: String(text),
      x: x, y: y,
      vy: opt.vy || -0.55,
      life: opt.life || 1100,
      maxLife: opt.life || 1100,
      size: opt.size || Math.max(15, baseR * 0.17),
      color: opt.color || '#7A4E3A'
    });
  }

  function spawnRing(x, y, color) {
    rings.push({ x: x, y: y, r: baseR * 0.2, life: 420, maxLife: 420, color: color || 'rgba(255,255,255,0.9)' });
  }

  function updateFx(dt, now) {
    var ms = dt * 16.67;
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= ms;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.g * dt;
      p.rot += p.vr * dt;
    }
    for (var w = words.length - 1; w >= 0; w--) {
      var wd = words[w];
      wd.life -= ms;
      if (wd.life <= 0) { words.splice(w, 1); continue; }
      wd.y += wd.vy * dt;
    }
    for (var r = rings.length - 1; r >= 0; r--) {
      var rg = rings[r];
      rg.life -= ms;
      if (rg.life <= 0) { rings.splice(r, 1); continue; }
      rg.r += (baseR * 1.5 - rg.r) * 0.09 * dt;
    }
    if (feedAnim) {
      feedAnim.t += (ms / 1000) / feedAnim.dur;
      if (feedAnim.t >= 1) {
        var f = feedAnim;
        feedAnim = null;
        chewUntil = now + 950;
        spawnCrumbs(f.toX, f.toY, 6);
      }
    }
    if (expression === 'sleepy' && now > zzzAt && !feedAnim) {
      zzzAt = now + 950;
      words.push({
        text: '呼', x: lastGeom.cx + lastGeom.rx * 0.85 + rand(-8, 8), y: lastGeom.cy - lastGeom.ry * 0.85,
        vy: -0.35, life: 1500, maxLife: 1500, size: Math.max(13, baseR * 0.13), color: '#9FB7CF'
      });
    }
    // blink
    if (now > nextBlinkAt) {
      blinkUntil = now + 140;
      nextBlinkAt = now + rand(2200, 5200);
    }
  }

  /* ---------- 角色绘制（支持主场景与静态头像共用） ---------- */

  function drawBlush(c, x, y, rx, ry, a) {
    if (a <= 0.01) return;
    var g = c.createRadialGradient(x, y, 1, x, y, rx);
    g.addColorStop(0, 'rgba(255, 136, 126, ' + a + ')');
    g.addColorStop(1, 'rgba(255, 136, 126, 0)');
    c.save();
    c.translate(x, y);
    c.scale(1, ry / rx);
    c.beginPath();
    c.arc(0, 0, rx, 0, TAU);
    c.fillStyle = g;
    c.fill();
    c.restore();
  }

  function drawGlossyEye(c, x, y, w, h) {
    c.save();
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, TAU);
    c.fillStyle = FACE;
    c.fill();
    c.beginPath();
    c.arc(x - w * 0.3, y - h * 0.36, Math.max(1.3, w * 0.32), 0, TAU);
    c.fillStyle = '#FFFFFF';
    c.fill();
    c.beginPath();
    c.arc(x + w * 0.28, y + h * 0.32, Math.max(1, w * 0.16), 0, TAU);
    c.fillStyle = 'rgba(255,255,255,0.72)';
    c.fill();
    c.restore();
  }

  function drawArcEye(c, x, y, w, h, up, lw) {
    c.save();
    c.beginPath();
    if (up) {
      c.moveTo(x - w, y + h * 0.32);
      c.quadraticCurveTo(x, y - h * 0.95, x + w, y + h * 0.32);
    } else {
      c.moveTo(x - w, y - h * 0.2);
      c.quadraticCurveTo(x, y + h * 0.8, x + w, y - h * 0.2);
    }
    c.lineWidth = lw;
    c.lineCap = 'round';
    c.strokeStyle = FACE;
    c.stroke();
    c.restore();
  }

  function drawSmileMouth(c, x, y, w, h, lw) {
    c.save();
    c.beginPath();
    c.moveTo(x - w, y);
    c.quadraticCurveTo(x, y + h * 1.7, x + w, y);
    c.lineWidth = lw;
    c.lineCap = 'round';
    c.strokeStyle = FACE;
    c.stroke();
    c.restore();
  }

  function drawOpenMouth(c, x, y, w, h) {
    c.save();
    c.beginPath();
    c.moveTo(x - w, y);
    c.quadraticCurveTo(x, y + h * 2.1, x + w, y);
    c.closePath();
    c.fillStyle = FACE;
    c.fill();
    c.beginPath();
    c.moveTo(x - w * 0.58, y + h * 0.92);
    c.quadraticCurveTo(x, y + h * 1.85, x + w * 0.58, y + h * 0.92);
    c.closePath();
    c.fillStyle = '#FF9C8A';
    c.fill();
    c.restore();
  }

  function drawWMouth(c, x, y, w, lw) {
    c.save();
    c.beginPath();
    c.moveTo(x - w, y);
    c.quadraticCurveTo(x - w * 0.52, y + w * 0.85, x, y + w * 0.08);
    c.quadraticCurveTo(x + w * 0.52, y + w * 0.85, x + w, y);
    c.lineWidth = lw;
    c.lineCap = 'round';
    c.strokeStyle = FACE;
    c.stroke();
    c.restore();
  }

  function drawFrownMouth(c, x, y, w, h, lw) {
    c.save();
    c.beginPath();
    c.moveTo(x - w, y + h * 0.6);
    c.quadraticCurveTo(x, y - h * 0.7, x + w, y + h * 0.6);
    c.lineWidth = lw;
    c.lineCap = 'round';
    c.strokeStyle = FACE;
    c.stroke();
    c.restore();
  }

  function drawSmallO(c, x, y, rx, ry) {
    c.save();
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    c.fillStyle = FACE;
    c.fill();
    c.restore();
  }

  function drawSweat(c, x, y, s) {
    c.save();
    c.beginPath();
    c.moveTo(x, y - s);
    c.bezierCurveTo(x + s * 0.85, y, x + s * 0.85, y + s, x, y + s);
    c.bezierCurveTo(x - s * 0.85, y + s, x - s * 0.85, y, x, y - s);
    c.fillStyle = '#BFE3F2';
    c.fill();
    c.lineWidth = Math.max(1.5, s * 0.16);
    c.strokeStyle = '#8CC4DB';
    c.stroke();
    c.restore();
  }

  function drawFace(c, g, exprName, now, portrait) {
    var s = Math.min(g.rx, g.ry);
    var eyeY = g.cy - g.ry * 0.08;
    var eyeDX = g.rx * 0.34;
    var eyeW = s * 0.082;
    var eyeH = s * 0.112;
    var mouthY = g.cy + g.ry * 0.2;
    var lw = Math.max(2.6, s * 0.05);
    var blink = !portrait && now < blinkUntil;

    var blushA = 0.45;
    if (exprName === 'shy' || exprName === 'stuffed' || exprName === 'cozy') blushA = 0.92;
    else if (exprName === 'yum' || exprName === 'happy' || exprName === 'sparkle') blushA = 0.72;
    else if (exprName === 'surprised' || exprName === 'sleepy' || exprName === 'pout') blushA = 0.45;
    blushA += petGlow * 0.25;
    var blushR = g.rx * (exprName === 'stuffed' || exprName === 'pout' ? 0.21 : 0.17);
    drawBlush(c, g.cx - g.rx * 0.55, g.cy + g.ry * 0.15, blushR, blushR * 0.62, Math.min(1, blushA));
    drawBlush(c, g.cx + g.rx * 0.55, g.cy + g.ry * 0.15, blushR, blushR * 0.62, Math.min(1, blushA));

    if (exprName === 'calm') {
      if (blink) {
        drawArcEye(c, g.cx - eyeDX, eyeY, eyeW * 1.25, eyeH * 0.7, false, lw * 0.9);
        drawArcEye(c, g.cx + eyeDX, eyeY, eyeW * 1.25, eyeH * 0.7, false, lw * 0.9);
        drawSmileMouth(c, g.cx, mouthY, s * 0.1, s * 0.075, lw);
      } else {
        drawGlossyEye(c, g.cx - eyeDX, eyeY, eyeW, eyeH);
        drawGlossyEye(c, g.cx + eyeDX, eyeY, eyeW, eyeH);
        drawSmileMouth(c, g.cx, mouthY, s * 0.1, s * 0.075, lw);
      }
    } else if (exprName === 'happy') {
      drawArcEye(c, g.cx - eyeDX, eyeY, eyeW * 1.25, eyeH * 0.82, true, lw);
      drawArcEye(c, g.cx + eyeDX, eyeY, eyeW * 1.25, eyeH * 0.82, true, lw);
      drawOpenMouth(c, g.cx, mouthY - s * 0.03, s * 0.105, s * 0.085);
    } else if (exprName === 'squish') {
      // 被捏扁：挤成 > < 的眼睛
      c.save();
      c.lineWidth = lw;
      c.lineCap = 'round';
      c.strokeStyle = FACE;
      c.beginPath();
      c.moveTo(g.cx - eyeDX - eyeW, eyeY - eyeH * 0.55);
      c.quadraticCurveTo(g.cx - eyeDX + eyeW * 0.5, eyeY, g.cx - eyeDX - eyeW, eyeY + eyeH * 0.55);
      c.moveTo(g.cx + eyeDX + eyeW, eyeY - eyeH * 0.55);
      c.quadraticCurveTo(g.cx + eyeDX - eyeW * 0.5, eyeY, g.cx + eyeDX + eyeW, eyeY + eyeH * 0.55);
      c.stroke();
      c.restore();
      drawWMouth(c, g.cx, mouthY, s * 0.11, lw);
    } else if (exprName === 'stretch') {
      drawGlossyEye(c, g.cx - eyeDX, eyeY, eyeW * 0.86, eyeH * 0.86);
      drawGlossyEye(c, g.cx + eyeDX, eyeY, eyeW * 0.86, eyeH * 0.86);
      drawSmallO(c, g.cx, mouthY, s * 0.045, s * 0.065);
      drawSweat(c, g.cx + g.rx * 0.6, g.cy - g.ry * 0.58, s * 0.085);
    } else if (exprName === 'surprised') {
      drawGlossyEye(c, g.cx - eyeDX, eyeY, eyeW * 1.32, eyeH * 1.26);
      drawGlossyEye(c, g.cx + eyeDX, eyeY, eyeW * 1.32, eyeH * 1.26);
      drawSmallO(c, g.cx, mouthY + s * 0.02, s * 0.062, s * 0.08);
    } else if (exprName === 'shy') {
      drawArcEye(c, g.cx - eyeDX, eyeY, eyeW * 1.2, eyeH * 0.78, true, lw);
      drawArcEye(c, g.cx + eyeDX, eyeY, eyeW * 1.2, eyeH * 0.78, true, lw);
      drawWMouth(c, g.cx, mouthY, s * 0.085, lw);
      // 脸颊小斜线
      c.save();
      c.strokeStyle = 'rgba(255, 120, 110, 0.75)';
      c.lineWidth = Math.max(1.6, s * 0.028);
      c.lineCap = 'round';
      var bx = g.cx - g.rx * 0.63;
      var by = g.cy + g.ry * 0.13;
      for (var i = 0; i < 3; i++) {
        c.beginPath();
        c.moveTo(bx + i * s * 0.075 - s * 0.03, by + s * 0.055);
        c.lineTo(bx + i * s * 0.075 + s * 0.02, by - s * 0.045);
        c.stroke();
        c.beginPath();
        c.moveTo(g.cx * 2 - (bx + i * s * 0.075 - s * 0.03), by + s * 0.055);
        c.lineTo(g.cx * 2 - (bx + i * s * 0.075 + s * 0.02), by - s * 0.045);
        c.stroke();
      }
      c.restore();
    } else if (exprName === 'pout') {
      // 眯眼 + 皱眉
      c.save();
      c.lineWidth = lw;
      c.lineCap = 'round';
      c.strokeStyle = FACE;
      var ex = eyeDX;
      // 眼睛：短横线
      c.beginPath();
      c.moveTo(g.cx - ex - eyeW, eyeY - eyeH * 0.05);
      c.lineTo(g.cx - ex + eyeW * 0.9, eyeY + eyeH * 0.18);
      c.moveTo(g.cx + ex + eyeW, eyeY - eyeH * 0.05);
      c.lineTo(g.cx + ex - eyeW * 0.9, eyeY + eyeH * 0.18);
      c.stroke();
      // 眉毛
      c.lineWidth = lw * 0.8;
      c.beginPath();
      c.moveTo(g.cx - ex - eyeW * 1.2, eyeY - eyeH * 1.35);
      c.lineTo(g.cx - ex + eyeW * 0.7, eyeY - eyeH * 0.95);
      c.moveTo(g.cx + ex + eyeW * 1.2, eyeY - eyeH * 1.35);
      c.lineTo(g.cx + ex - eyeW * 0.7, eyeY - eyeH * 0.95);
      c.stroke();
      c.restore();
      drawFrownMouth(c, g.cx, mouthY, s * 0.075, s * 0.065, lw);
      // 鼓起来的小脸
      c.save();
      c.fillStyle = 'rgba(255, 170, 158, 0.35)';
      c.beginPath();
      c.ellipse(g.cx - g.rx * 0.52, g.cy + g.ry * 0.2, s * 0.15, s * 0.12, 0, 0, TAU);
      c.fill();
      c.beginPath();
      c.ellipse(g.cx + g.rx * 0.52, g.cy + g.ry * 0.2, s * 0.15, s * 0.12, 0, 0, TAU);
      c.fill();
      c.restore();
    } else if (exprName === 'yum') {
      drawArcEye(c, g.cx - eyeDX, eyeY, eyeW * 1.22, eyeH * 0.8, true, lw);
      drawArcEye(c, g.cx + eyeDX, eyeY, eyeW * 1.22, eyeH * 0.8, true, lw);
      var chew = (Math.sin(now * 0.018) + 1) / 2;
      drawWMouth(c, g.cx, mouthY + chew * s * 0.035, s * (0.085 + chew * 0.025), lw);
    } else if (exprName === 'stuffed') {
      drawArcEye(c, g.cx - eyeDX, eyeY, eyeW * 1.1, eyeH * 0.65, false, lw * 0.9);
      drawArcEye(c, g.cx + eyeDX, eyeY, eyeW * 1.1, eyeH * 0.65, false, lw * 0.9);
      drawSmallO(c, g.cx, mouthY + s * 0.01, s * 0.04, s * 0.05);
      // 头顶小饱嗝泡泡
      c.save();
      c.strokeStyle = 'rgba(156, 201, 174, 0.9)';
      c.lineWidth = Math.max(2, s * 0.035);
      c.beginPath();
      c.arc(g.cx + g.rx * 0.78, g.cy - g.ry * 0.86, s * 0.07, 0, TAU);
      c.stroke();
      c.beginPath();
      c.arc(g.cx + g.rx * 0.96, g.cy - g.ry * 1.04, s * 0.04, 0, TAU);
      c.stroke();
      c.restore();
    } else if (exprName === 'sleepy') {
      drawArcEye(c, g.cx - eyeDX, eyeY, eyeW * 1.18, eyeH * 0.66, false, lw * 0.9);
      drawArcEye(c, g.cx + eyeDX, eyeY, eyeW * 1.18, eyeH * 0.66, false, lw * 0.9);
      drawSmallO(c, g.cx, mouthY + s * 0.015, s * 0.036, s * 0.048);
    } else if (exprName === 'sparkle') {
      drawGlossyEye(c, g.cx - eyeDX, eyeY, eyeW * 1.28, eyeH * 1.22);
      drawGlossyEye(c, g.cx + eyeDX, eyeY, eyeW * 1.28, eyeH * 1.22);
      c.save();
      c.fillStyle = '#FFFFFF';
      starPath(c, g.cx - eyeDX + eyeW * 0.34, eyeY - eyeH * 0.38, eyeW * 0.55, 0.42, 0);
      c.fill();
      starPath(c, g.cx + eyeDX + eyeW * 0.34, eyeY - eyeH * 0.38, eyeW * 0.55, 0.42, 0);
      c.fill();
      c.restore();
      drawOpenMouth(c, g.cx, mouthY - s * 0.03, s * 0.095, s * 0.08);
    } else if (exprName === 'cozy') {
      drawArcEye(c, g.cx - eyeDX, eyeY, eyeW * 1.2, eyeH * 0.78, true, lw);
      drawArcEye(c, g.cx + eyeDX, eyeY, eyeW * 1.2, eyeH * 0.78, true, lw);
      drawSmileMouth(c, g.cx, mouthY, s * 0.09, s * 0.075, lw);
    } else {
      drawGlossyEye(c, g.cx - eyeDX, eyeY, eyeW, eyeH);
      drawGlossyEye(c, g.cx + eyeDX, eyeY, eyeW, eyeH);
      drawSmileMouth(c, g.cx, mouthY, s * 0.1, s * 0.075, lw);
    }
  }

  function drawFeet(c, g) {
    var fw = g.rx * 0.24;
    var fh = g.ry * 0.15;
    var fy = g.cy + g.ry * 0.94;
    var sides = [-1, 1];
    for (var i = 0; i < 2; i++) {
      var fx = g.cx + sides[i] * g.rx * 0.44;
      c.save();
      c.beginPath();
      c.ellipse(fx, fy, fw, fh, sides[i] * 0.12, 0, TAU);
      c.fillStyle = '#FFF1E2';
      c.fill();
      c.lineWidth = Math.max(2.6, baseR * 0.028);
      c.strokeStyle = OUTLINE;
      c.stroke();
      c.restore();
    }
  }

  function drawArms(c, g, exprName, now) {
    var lift = (exprName === 'happy' || exprName === 'cozy' || petGlow > 0.25) ? -g.ry * 0.26 : 0;
    var spread = exprName === 'pout' ? g.rx * 1.03 : g.rx * 0.97;
    var ay = g.cy + g.ry * 0.22 + lift + Math.sin(now * 0.012) * 1.6 * petGlow;
    var sides = [-1, 1];
    for (var i = 0; i < 2; i++) {
      var ax = g.cx + sides[i] * spread;
      c.save();
      c.translate(ax, ay);
      c.rotate(sides[i] * (exprName === 'pout' ? -0.6 : 0.42) + Math.sin(now * 0.01 + i) * 0.05 * petGlow);
      c.beginPath();
      c.ellipse(0, 0, g.rx * 0.19, g.rx * 0.15, 0, 0, TAU);
      c.fillStyle = '#FFF7EC';
      c.fill();
      c.lineWidth = Math.max(2.8, baseR * 0.03);
      c.strokeStyle = OUTLINE;
      c.stroke();
      c.restore();
    }
  }

  function drawBody(c, g, list) {
    blobPath(c, list);
    var bg = c.createLinearGradient(g.cx, g.cy - g.ry, g.cx, g.cy + g.ry);
    bg.addColorStop(0, '#FFFEFB');
    bg.addColorStop(0.58, '#FFF8EE');
    bg.addColorStop(1, '#FFE7D2');
    c.fillStyle = bg;
    c.fill();

    c.save();
    blobPath(c, list);
    c.clip();
    var hg = c.createRadialGradient(g.cx - g.rx * 0.35, g.cy - g.ry * 0.46, 4, g.cx - g.rx * 0.35, g.cy - g.ry * 0.46, g.rx * 1.08);
    hg.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
    hg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    c.fillStyle = hg;
    c.fillRect(g.cx - g.rx * 1.5, g.cy - g.ry * 1.5, g.rx * 3, g.ry * 3);

    var lg = c.createRadialGradient(g.cx, g.cy + g.ry * 0.82, 3, g.cx, g.cy + g.ry * 0.82, g.rx * 1.08);
    lg.addColorStop(0, 'rgba(255, 184, 142, 0.42)');
    lg.addColorStop(1, 'rgba(255, 184, 142, 0)');
    c.fillStyle = lg;
    c.fillRect(g.cx - g.rx * 1.5, g.cy - g.ry * 1.5, g.rx * 3, g.ry * 3);
    c.restore();

    blobPath(c, list);
    c.lineWidth = Math.max(3.2, baseR * 0.036);
    c.strokeStyle = OUTLINE;
    c.lineJoin = 'round';
    c.stroke();
  }

  function leaf(c, x, y, rot, len, wid) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(len * 0.5, -wid, len, 0);
    c.quadraticCurveTo(len * 0.5, wid, 0, 0);
    c.closePath();
    c.fillStyle = '#A9D8B0';
    c.fill();
    c.lineWidth = Math.max(2, len * 0.08);
    c.strokeStyle = '#7BB98A';
    c.lineJoin = 'round';
    c.stroke();
    c.beginPath();
    c.moveTo(len * 0.14, 0);
    c.lineTo(len * 0.78, 0);
    c.lineWidth = Math.max(1.4, len * 0.05);
    c.strokeStyle = 'rgba(123, 185, 138, 0.8)';
    c.stroke();
    c.restore();
  }

  function drawSprout(c, g, list, now) {
    var top = topPointOf(list);
    var sway = Math.sin(now * 0.0038) * 0.1 + petGlow * Math.sin(now * 0.02) * 0.12;
    var stemH = Math.max(16, baseR * 0.22);
    var sc = Math.min(1.15, baseR / 100);
    c.save();
    c.translate(top.x, top.y + 4);
    c.rotate(sway * 0.4);
    c.strokeStyle = '#8DBF98';
    c.lineWidth = Math.max(3, 3.4 * sc);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, 2);
    c.quadraticCurveTo(stemH * 0.12, -stemH * 0.55, 0, -stemH);
    c.stroke();
    leaf(c, 0, -stemH * 0.72, -2.25 + sway, stemH * 0.62, stemH * 0.25);
    leaf(c, 0, -stemH * 0.72, -0.6 + sway, stemH * 0.58, stemH * 0.23);
    c.restore();
  }

  function drawScarf(c, g) {
    var y = g.cy + g.ry * 0.42;
    var lx = g.cx - g.rx * 0.84;
    var rx2 = g.cx + g.rx * 0.84;
    c.save();
    c.lineCap = 'round';
    c.lineWidth = g.rx * 0.17;
    c.strokeStyle = '#F07F6E';
    c.beginPath();
    c.moveTo(lx, y - g.ry * 0.05);
    c.quadraticCurveTo(g.cx, y + g.ry * 0.22, rx2, y - g.ry * 0.05);
    c.stroke();
    c.lineWidth = g.rx * 0.045;
    c.strokeStyle = 'rgba(255, 224, 198, 0.9)';
    c.setLineDash([g.rx * 0.1, g.rx * 0.12]);
    c.beginPath();
    c.moveTo(lx + g.rx * 0.1, y - g.ry * 0.01);
    c.quadraticCurveTo(g.cx, y + g.ry * 0.24, rx2 - g.rx * 0.1, y - g.ry * 0.01);
    c.stroke();
    c.setLineDash([]);
    // 垂下来的围巾尾
    c.translate(g.cx + g.rx * 0.58, y + g.ry * 0.02);
    c.rotate(0.18 + Math.sin(elapsed * 0.004) * 0.03);
    roundRectPath(c, -g.rx * 0.09, 0, g.rx * 0.18, g.ry * 0.52, g.rx * 0.07);
    c.fillStyle = '#F07F6E';
    c.fill();
    c.lineWidth = Math.max(2.4, baseR * 0.024);
    c.strokeStyle = '#D96A59';
    c.stroke();
    c.strokeStyle = 'rgba(255, 224, 198, 0.9)';
    c.lineWidth = g.rx * 0.04;
    c.beginPath();
    c.moveTo(-g.rx * 0.09, g.ry * 0.3);
    c.lineTo(g.rx * 0.09, g.ry * 0.3);
    c.stroke();
    // 流苏
    c.strokeStyle = '#E06F5E';
    c.lineWidth = Math.max(1.6, baseR * 0.02);
    for (var i = 0; i < 4; i++) {
      var fx = -g.rx * 0.07 + i * g.rx * 0.046;
      c.beginPath();
      c.moveTo(fx, g.ry * 0.52);
      c.lineTo(fx + 1.5, g.ry * 0.62);
      c.stroke();
    }
    c.restore();
  }

  function drawBow(c, g) {
    var bx = g.cx - g.rx * 0.42;
    var by = g.cy - g.ry * 0.84;
    c.save();
    c.translate(bx, by);
    c.rotate(-0.22);
    c.lineWidth = Math.max(2.8, baseR * 0.03);
    c.strokeStyle = '#D9823B';
    c.lineJoin = 'round';
    c.fillStyle = '#F4A261';
    // 左环
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-g.rx * 0.34, -g.ry * 0.28, -g.rx * 0.44, g.ry * 0.08, 0, 0);
    c.closePath();
    c.fill();
    c.stroke();
    // 右环
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(g.rx * 0.34, -g.ry * 0.28, g.rx * 0.44, g.ry * 0.08, 0, 0);
    c.closePath();
    c.fill();
    c.stroke();
    // 飘带
    c.fillStyle = '#F7B377';
    roundRectPath(c, -g.rx * 0.07, g.ry * 0.04, g.rx * 0.11, g.ry * 0.24, g.rx * 0.04);
    c.fill();
    c.stroke();
    roundRectPath(c, -g.rx * 0.02, g.ry * 0.04, g.rx * 0.11, g.ry * 0.22, g.rx * 0.04);
    c.fill();
    c.stroke();
    // 结
    c.beginPath();
    c.arc(0, 0, g.rx * 0.085, 0, TAU);
    c.fillStyle = '#FFD9A8';
    c.fill();
    c.stroke();
    c.restore();
  }

  function drawBeanie(c, g) {
    c.save();
    c.lineJoin = 'round';
    c.lineWidth = Math.max(3, baseR * 0.032);
    c.strokeStyle = '#6FA98B';
    c.fillStyle = '#9CC9AE';
    c.beginPath();
    c.moveTo(g.cx - g.rx * 0.82, g.cy - g.ry * 0.52);
    c.bezierCurveTo(g.cx - g.rx * 0.88, g.cy - g.ry * 1.12, g.cx + g.rx * 0.88, g.cy - g.ry * 1.12, g.cx + g.rx * 0.82, g.cy - g.ry * 0.52);
    c.quadraticCurveTo(g.cx, g.cy - g.ry * 0.36, g.cx - g.rx * 0.82, g.cy - g.ry * 0.52);
    c.closePath();
    c.fill();
    c.stroke();
    // 帽檐
    c.beginPath();
    c.moveTo(g.cx - g.rx * 0.86, g.cy - g.ry * 0.54);
    c.quadraticCurveTo(g.cx, g.cy - g.ry * 0.34, g.cx + g.rx * 0.86, g.cy - g.ry * 0.54);
    c.lineTo(g.cx + g.rx * 0.84, g.cy - g.ry * 0.43);
    c.quadraticCurveTo(g.cx, g.cy - g.ry * 0.21, g.cx - g.rx * 0.84, g.cy - g.ry * 0.43);
    c.closePath();
    c.fillStyle = '#FFF3E0';
    c.fill();
    c.lineWidth = Math.max(2.4, baseR * 0.026);
    c.stroke();
    // 针织纹
    c.strokeStyle = 'rgba(111, 169, 139, 0.55)';
    c.lineWidth = Math.max(1.6, baseR * 0.02);
    for (var k = -2; k <= 2; k++) {
      var x = g.cx + k * g.rx * 0.3;
      c.beginPath();
      c.moveTo(x, g.cy - g.ry * 1.0 + Math.abs(k) * g.ry * 0.07);
      c.quadraticCurveTo(x + k * g.rx * 0.04, g.cy - g.ry * 0.75, x * 1.0 + (x - g.cx) * 0.04, g.cy - g.ry * 0.55);
      c.stroke();
    }
    // 绒球
    var py = g.cy - g.ry * 1.09;
    c.beginPath();
    c.arc(g.cx, py, g.rx * 0.15, 0, TAU);
    c.fillStyle = '#FFE0C2';
    c.fill();
    c.lineWidth = Math.max(2.4, baseR * 0.026);
    c.strokeStyle = '#E7B08C';
    c.stroke();
    c.restore();
  }

  function drawBell(c, g) {
    var y = g.cy + g.ry * 0.4;
    c.save();
    c.lineCap = 'round';
    c.strokeStyle = '#E8806B';
    c.lineWidth = g.rx * 0.075;
    c.beginPath();
    c.moveTo(g.cx - g.rx * 0.6, y - g.ry * 0.02);
    c.quadraticCurveTo(g.cx, y + g.ry * 0.16, g.cx + g.rx * 0.6, y - g.ry * 0.02);
    c.stroke();
    var r = g.rx * 0.135;
    var by = y + g.ry * 0.13 + r * 0.45;
    c.beginPath();
    c.arc(g.cx, by, r, 0, TAU);
    c.fillStyle = '#F7C95C';
    c.fill();
    c.lineWidth = Math.max(2.4, baseR * 0.026);
    c.strokeStyle = '#DDA23B';
    c.stroke();
    c.strokeStyle = '#B97E22';
    c.lineWidth = Math.max(2, baseR * 0.022);
    c.beginPath();
    c.moveTo(g.cx - r * 0.62, by + r * 0.18);
    c.lineTo(g.cx + r * 0.62, by + r * 0.18);
    c.stroke();
    c.beginPath();
    c.arc(g.cx, by + r * 0.42, r * 0.17, 0, TAU);
    c.fillStyle = '#B97E22';
    c.fill();
    c.beginPath();
    c.arc(g.cx - r * 0.35, by - r * 0.35, r * 0.16, 0, TAU);
    c.fillStyle = 'rgba(255,255,255,0.8)';
    c.fill();
    c.restore();
  }

  function drawStarClip(c, g) {
    var sx = g.cx + g.rx * 0.56;
    var sy = g.cy - g.ry * 0.78;
    c.save();
    starPath(c, sx, sy, g.rx * 0.2, 0.46, 0.18 + Math.sin(elapsed * 0.004) * 0.08);
    c.fillStyle = '#FFD76E';
    c.fill();
    c.lineWidth = Math.max(2.4, baseR * 0.026);
    c.strokeStyle = '#E5A93C';
    c.lineJoin = 'round';
    c.stroke();
    c.beginPath();
    c.arc(sx - g.rx * 0.05, sy - g.ry * 0.05, g.rx * 0.035, 0, TAU);
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.fill();
    c.restore();
  }

  function drawCape(c, g) {
    c.save();
    var top = g.cy - g.ry * 0.35;
    var bottom = g.cy + g.ry * 1.04;
    c.beginPath();
    c.moveTo(g.cx - g.rx * 0.7, top);
    c.bezierCurveTo(g.cx - g.rx * 1.5, g.cy + g.ry * 0.1, g.cx - g.rx * 1.72, bottom - g.ry * 0.15, g.cx - g.rx * 1.45, bottom);
    c.quadraticCurveTo(g.cx - g.rx * 0.95, bottom - g.ry * 0.22, g.cx - g.rx * 0.52, bottom);
    c.quadraticCurveTo(g.cx, bottom - g.ry * 0.25, g.cx + g.rx * 0.52, bottom);
    c.quadraticCurveTo(g.cx + g.rx * 0.95, bottom - g.ry * 0.22, g.cx + g.rx * 1.45, bottom);
    c.bezierCurveTo(g.cx + g.rx * 1.72, bottom - g.ry * 0.15, g.cx + g.rx * 1.5, g.cy + g.ry * 0.1, g.cx + g.rx * 0.7, top);
    c.closePath();
    var cg = c.createLinearGradient(g.cx, top, g.cx, bottom);
    cg.addColorStop(0, '#F7FBFF');
    cg.addColorStop(1, '#DCEBFA');
    c.fillStyle = cg;
    c.fill();
    c.lineWidth = Math.max(3, baseR * 0.03);
    c.strokeStyle = '#BFD8F0';
    c.lineJoin = 'round';
    c.stroke();
    c.restore();
  }

  function drawCapeClasp(c, g) {
    var bx = g.cx;
    var by = g.cy + g.ry * 0.4;
    c.save();
    c.translate(bx, by);
    c.fillStyle = '#FFD9A8';
    c.strokeStyle = '#D9823B';
    c.lineWidth = Math.max(2.2, baseR * 0.024);
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-g.rx * 0.2, -g.ry * 0.16, -g.rx * 0.25, g.ry * 0.09, 0, 0);
    c.closePath();
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(g.rx * 0.2, -g.ry * 0.16, g.rx * 0.25, g.ry * 0.09, 0, 0);
    c.closePath();
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(0, 0, g.rx * 0.07, 0, TAU);
    c.fillStyle = '#F4A261';
    c.fill();
    c.stroke();
    c.restore();
  }

  function drawAccessoryFront(c, g, list, accId, now) {
    if (accId === 'sprout') drawSprout(c, g, list, now);
    else if (accId === 'scarf') drawScarf(c, g);
    else if (accId === 'bow') drawBow(c, g);
    else if (accId === 'beanie') drawBeanie(c, g);
    else if (accId === 'bell') drawBell(c, g);
    else if (accId === 'star') drawStarClip(c, g);
    else if (accId === 'cape') drawCapeClasp(c, g);
  }

  function renderCharacter(c, g, list, exprName, accId, now, portrait) {
    if (accId === 'cape') drawCape(c, g);
    drawFeet(c, g);
    drawBody(c, g, list);
    drawArms(c, g, exprName, now);
    drawFace(c, g, exprName, now, portrait);
    drawAccessoryFront(c, g, list, accId, now);
  }

  /* ---------- 食物图标 ---------- */

  function drawFoodIcon(c, id, cx, cy, size) {
    var u = size / 100;
    c.save();
    c.translate(cx, cy);
    c.scale(u, u);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    if (id === 'strawberry') {
      c.beginPath();
      c.moveTo(0, 36);
      c.bezierCurveTo(-36, 16, -34, -20, -11, -22);
      c.quadraticCurveTo(0, -27, 11, -22);
      c.bezierCurveTo(34, -20, 36, 16, 0, 36);
      c.closePath();
      c.fillStyle = '#F2635C';
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = '#C94843';
      c.stroke();
      // 叶子
      c.fillStyle = '#7DBF8B';
      for (var i = 0; i < 5; i++) {
        var a = -Math.PI / 2 + (i - 2) * 0.55;
        c.save();
        c.translate(0, -22);
        c.rotate(a + Math.PI / 2);
        c.beginPath();
        c.ellipse(0, -9, 7, 12, 0, 0, TAU);
        c.fill();
        c.restore();
      }
      c.fillStyle = '#FFE7A8';
      var seeds = [[-14, -6], [10, -10], [0, 4], [-16, 14], [15, 12], [2, 24], [-5, -14]];
      for (var s = 0; s < seeds.length; s++) {
        c.beginPath();
        c.ellipse(seeds[s][0], seeds[s][1], 2.2, 3.4, 0.3, 0, TAU);
        c.fill();
      }
      c.beginPath();
      c.ellipse(-15, -6, 5, 8, -0.5, 0, TAU);
      c.fillStyle = 'rgba(255,255,255,0.4)';
      c.fill();
    } else if (id === 'tanghulu') {
      c.strokeStyle = '#DDB37C';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(0, -6);
      c.lineTo(0, 46);
      c.stroke();
      var balls = [[0, -26], [0, -6], [0, 14], [0, 32]];
      for (var b = 0; b < 3; b++) {
        c.beginPath();
        c.arc(balls[b][0], balls[b][1], 15, 0, TAU);
        c.fillStyle = '#E8564E';
        c.fill();
        c.lineWidth = 2.6;
        c.strokeStyle = '#B93C36';
        c.stroke();
        c.beginPath();
        c.arc(-5, balls[b][1] - 5, 4.4, 0, TAU);
        c.fillStyle = 'rgba(255,255,255,0.75)';
        c.fill();
      }
    } else if (id === 'cocoa') {
      // 蒸汽
      c.strokeStyle = 'rgba(255,255,255,0.95)';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(-12, -20);
      c.quadraticCurveTo(-18, -30, -11, -38);
      c.moveTo(8, -20);
      c.quadraticCurveTo(2, -30, 9, -38);
      c.stroke();
      // 杯身
      roundRectPath(c, -28, -12, 56, 46, 13);
      c.fillStyle = '#FFF1DE';
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = '#D9A57C';
      c.stroke();
      // 把手
      c.beginPath();
      c.arc(28, 10, 13, -Math.PI / 2, Math.PI / 2);
      c.lineWidth = 6;
      c.strokeStyle = '#F1C9A5';
      c.stroke();
      // 可可液面
      c.beginPath();
      c.ellipse(0, -10, 24, 7, 0, 0, TAU);
      c.fillStyle = '#8B5A3C';
      c.fill();
      c.beginPath();
      c.ellipse(-6, -11, 9, 3, -0.2, 0, TAU);
      c.fillStyle = '#C98D66';
      c.fill();
      // 小爱心印花
      heartPath(c, 0, 12, 12);
      c.fillStyle = '#F7A48F';
      c.fill();
    } else if (id === 'sweetpotato') {
      c.save();
      c.rotate(-0.35);
      c.beginPath();
      c.ellipse(0, 4, 38, 24, 0, 0, TAU);
      c.fillStyle = '#B2546F';
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = '#8E3E57';
      c.stroke();
      // 裂开的金黄内芯
      c.beginPath();
      c.ellipse(2, 4, 25, 13, 0, 0, TAU);
      c.fillStyle = '#FFD27A';
      c.fill();
      c.beginPath();
      c.ellipse(-6, 0, 8, 4, -0.4, 0, TAU);
      c.fillStyle = '#FFF0B8';
      c.fill();
      c.restore();
      c.strokeStyle = 'rgba(255,255,255,0.9)';
      c.lineWidth = 3.6;
      c.beginPath();
      c.moveTo(20, -26);
      c.quadraticCurveTo(26, -35, 19, -43);
      c.stroke();
    } else if (id === 'tangyuan') {
      c.strokeStyle = 'rgba(255,255,255,0.95)';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(-10, -22);
      c.quadraticCurveTo(-16, -32, -9, -40);
      c.moveTo(10, -22);
      c.quadraticCurveTo(4, -32, 11, -40);
      c.stroke();
      // 碗
      c.beginPath();
      c.moveTo(-38, 6);
      c.quadraticCurveTo(-34, 36, 0, 38);
      c.quadraticCurveTo(34, 36, 38, 6);
      c.closePath();
      c.fillStyle = '#DDF1F6';
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = '#9CC9D9';
      c.stroke();
      c.beginPath();
      c.ellipse(0, 6, 38, 10, 0, 0, TAU);
      c.fillStyle = '#F3FAFC';
      c.fill();
      c.stroke();
      // 汤圆
      var balls2 = [[-17, -1], [1, -8], [17, -1]];
      for (var t = 0; t < 3; t++) {
        c.beginPath();
        c.arc(balls2[t][0], balls2[t][1], 14, 0, TAU);
        c.fillStyle = '#FFFDF8';
        c.fill();
        c.lineWidth = 2.6;
        c.strokeStyle = '#E0D5C6';
        c.stroke();
        c.beginPath();
        c.arc(balls2[t][0] - 4, balls2[t][1] - 5, 3.6, 0, TAU);
        c.fillStyle = '#FFFFFF';
        c.fill();
      }
    } else if (id === 'honeycake') {
      // 盘子
      c.beginPath();
      c.ellipse(0, 32, 38, 8, 0, 0, TAU);
      c.fillStyle = '#F3E4D2';
      c.fill();
      // 三层松饼
      var layers = [
        { y: 18, w: 58, h: 16, c: '#E7B36B' },
        { y: 2, w: 52, h: 14, c: '#EFC07C' },
        { y: -13, w: 46, h: 14, c: '#F6CE92' }
      ];
      for (var l = 0; l < layers.length; l++) {
        roundRectPath(c, -layers[l].w / 2, layers[l].y - layers[l].h / 2, layers[l].w, layers[l].h, 8);
        c.fillStyle = layers[l].c;
        c.fill();
        c.lineWidth = 2.6;
        c.strokeStyle = '#C98D4E';
        c.stroke();
      }
      // 蜂蜜
      c.beginPath();
      c.moveTo(-20, -18);
      c.quadraticCurveTo(-12, -6, -6, -16);
      c.quadraticCurveTo(0, -4, 7, -16);
      c.quadraticCurveTo(14, -6, 20, -18);
      c.lineWidth = 7;
      c.strokeStyle = '#F4B63F';
      c.stroke();
      // 黄油
      c.save();
      c.translate(4, -26);
      c.rotate(-0.2);
      roundRectPath(c, -8, -6, 16, 12, 3);
      c.fillStyle = '#FFF3B0';
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = '#E5C56B';
      c.stroke();
      c.restore();
      c.strokeStyle = 'rgba(255,255,255,0.95)';
      c.lineWidth = 3.6;
      c.beginPath();
      c.moveTo(-6, -38);
      c.quadraticCurveTo(-12, -46, -5, -52);
      c.stroke();
    }
    c.restore();
  }

  /* ---------- 主渲染 ---------- */

  function drawAmbient(now) {
    for (var i = 0; i < ambient.length; i++) {
      var a = ambient[i];
      var y = (a.y + (now * 0.001) * a.speed) % (H + 20) - 10;
      var x = a.x + Math.sin(now * 0.0008 + a.phase) * 12 + a.drift;
      if (x < -10) x += W + 20;
      if (x > W + 10) x -= W + 20;
      ctx.beginPath();
      ctx.arc(x, y, a.r, 0, TAU);
      ctx.fillStyle = a.warm ? 'rgba(255, 214, 150, ' + (a.alpha * 0.7) + ')' : 'rgba(255, 255, 255, ' + a.alpha + ')';
      ctx.fill();
    }
    // 暖光晕
    var glow = ctx.createRadialGradient(baseCx, baseCy - baseR * 0.1, baseR * 0.2, baseCx, baseCy, baseR * 2.4);
    glow.addColorStop(0, 'rgba(255, 248, 236, 0.85)');
    glow.addColorStop(1, 'rgba(255, 248, 236, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(baseCx, baseCy, baseR * 2.4, 0, TAU);
    ctx.fill();
  }

  function drawCushion() {
    var padY = baseCy + baseR * 0.98;
    ctx.save();
    var rg = ctx.createRadialGradient(baseCx, padY, baseR * 0.2, baseCx, padY, baseR * 1.95);
    rg.addColorStop(0, 'rgba(255, 205, 170, 0.85)');
    rg.addColorStop(0.65, 'rgba(255, 196, 156, 0.45)');
    rg.addColorStop(1, 'rgba(255, 196, 156, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.ellipse(baseCx, padY + baseR * 0.05, baseR * 1.95, baseR * 0.62, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(baseCx, padY, baseR * 1.55, baseR * 0.42, 0, 0, TAU);
    ctx.fillStyle = 'rgba(255, 234, 214, 0.88)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(240, 186, 150, 0.8)';
    ctx.setLineDash([2, 9]);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawShadowUnder(g) {
    ctx.save();
    var sy = g.cy + g.ry * 0.93;
    var sg = ctx.createRadialGradient(g.cx, sy, 2, g.cx, sy, g.rx * 1.0);
    sg.addColorStop(0, 'rgba(150, 92, 60, 0.30)');
    sg.addColorStop(1, 'rgba(150, 92, 60, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(g.cx, sy, g.rx * 1.0, g.ry * 0.3, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawParticles() {
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var a = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = p.type === 'puff' ? a * 0.7 : Math.min(1, a * 1.4);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      if (p.type === 'heart') {
        heartPath(ctx, 0, 0, p.size);
        ctx.fillStyle = p.color;
        ctx.fill();
      } else if (p.type === 'star') {
        starPath(ctx, 0, 0, p.size, 0.3, 0);
        ctx.fillStyle = p.color;
        ctx.fill();
      } else if (p.type === 'confetti') {
        roundRectPath(ctx, -p.size * 0.5, -p.size * 0.32, p.size, p.size * 0.64, p.size * 0.22);
        ctx.fillStyle = p.color;
        ctx.fill();
      } else if (p.type === 'puff') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * (1.2 - a * 0.4), 0, TAU);
        ctx.fillStyle = p.color;
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, TAU);
        ctx.fillStyle = p.color;
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawRings() {
    for (var i = 0; i < rings.length; i++) {
      var r = rings[i];
      var a = clamp(r.life / r.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a * 0.85;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, TAU);
      ctx.lineWidth = 4;
      ctx.strokeStyle = r.color;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawWords() {
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      var a = clamp(w.life / w.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = Math.min(1, a * 1.6);
      ctx.font = '800 ' + w.size + 'px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(4, w.size * 0.24);
      ctx.strokeStyle = 'rgba(255, 251, 244, 0.95)';
      ctx.strokeText(w.text, w.x, w.y);
      ctx.fillStyle = w.color;
      ctx.fillText(w.text, w.x, w.y);
      ctx.restore();
    }
  }

  function drawFeedAnim() {
    if (!feedAnim) return;
    var t = clamp(feedAnim.t, 0, 1);
    var ease = t * t * (3 - 2 * t);
    var cx1 = baseCx + baseR * 1.35;
    var cy1 = baseCy - baseR * 1.35;
    var x = (1 - ease) * (1 - ease) * feedAnim.fromX + 2 * (1 - ease) * ease * cx1 + ease * ease * feedAnim.toX;
    var y = (1 - ease) * (1 - ease) * feedAnim.fromY + 2 * (1 - ease) * ease * cy1 + ease * ease * feedAnim.toY;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 10) * 0.15);
    drawFoodIcon(ctx, feedAnim.foodId, 0, 0, Math.max(44, baseR * 0.46));
    ctx.restore();
  }

  function render(now) {
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    drawAmbient(now);
    drawCushion();
    var g = computeGeom();
    drawShadowUnder(g);
    renderCharacter(ctx, g, pts, expression, accessory, now, false);
    drawParticles();
    drawRings();
    drawFeedAnim();
    drawWords();
  }

  function loop(now) {
    if (!running) return;
    var dt = (now - lastFrame) / 16.667;
    if (!isFinite(dt) || dt <= 0) dt = 1;
    if (dt > 2.5) dt = 2.5;
    lastFrame = now;
    try {
      stepPhysics(dt, now);
      updateFx(dt, now);
      render(now);
    } catch (err) {
      running = false;
      if (cb.onError) cb.onError(err);
      return;
    }
    rafId = global.requestAnimationFrame(loop);
  }

  /* ---------- 交互 ---------- */

  function canvasPos(e) {
    var rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function hitBlob(x, y) {
    var dx = x - baseCx;
    var dy = y - baseCy;
    return Math.sqrt(dx * dx + dy * dy) <= baseR * 1.32;
  }

  function onDown(e) {
    if (pointer.down) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    var p = canvasPos(e);
    if (!hitBlob(p.x, p.y)) return;
    wakeUp();
    pointer.id = e.pointerId;
    pointer.down = true;
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.startX = p.x;
    pointer.startY = p.y;
    pointer.lastX = p.x;
    pointer.lastY = p.y;
    pointer.startT = nowMs();
    pointer.mode = 'press';
    pointer.travel = 0;
    pointer.petTravel = 0;
    pointer.lastPetAt = 0;
    pointer.pullTriggered = false;
    pointer.grabX = 0;
    pointer.grabY = 0;
    pointer.maxDist = 0;
    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    }
    if (e.preventDefault) e.preventDefault();
  }

  function onMove(e) {
    if (!pointer.down || e.pointerId !== pointer.id) return;
    var p = canvasPos(e);
    var dx = p.x - pointer.lastX;
    var dy = p.y - pointer.lastY;
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.travel += Math.sqrt(dx * dx + dy * dy);
    var mdx = p.x - pointer.startX;
    var mdy = p.y - pointer.startY;
    var md = Math.sqrt(mdx * mdx + mdy * mdy);
    if (md > pointer.maxDist) pointer.maxDist = md;
    pointer.grabX = mdx;
    pointer.grabY = mdy;
    var now = nowMs();

    if (pointer.mode === 'press' && pointer.travel > 10) {
      var startedTop = pointer.startY < baseCy - baseR * 0.05;
      var horizontal = Math.abs(p.x - pointer.startX) > Math.abs(p.y - pointer.startY) * 1.3;
      if (startedTop && horizontal && hitBlob(p.x, p.y)) {
        pointer.mode = 'pet';
        pointer.petTravel = Math.abs(p.x - pointer.startX);
        petGlow = 1;
      } else {
        pointer.mode = 'pull';
      }
    }
    if (pointer.mode === 'pet') {
      if (Math.abs(dx) >= Math.abs(dy) * 0.7) pointer.petTravel += Math.abs(dx);
      while (pointer.petTravel >= 62) {
        if (now - pointer.lastPetAt < 140) break;
        pointer.petTravel -= 62;
        pointer.lastPetAt = now;
        petGlow = 1;
        emit('pet', { x: p.x, y: p.y });
      }
    } else if (pointer.mode === 'pull') {
      if (pointer.maxDist > 30 && !pointer.pullTriggered) {
        pointer.pullTriggered = true;
        emit('pull', { x: p.x, y: p.y });
      }
    }
    pointer.lastX = p.x;
    pointer.lastY = p.y;
    if (e.preventDefault) e.preventDefault();
  }

  function onUp(e) {
    if (!pointer.down || (e.pointerId !== undefined && e.pointerId !== pointer.id)) return;
    var now = nowMs();
    var duration = now - pointer.startT;
    if (pointer.mode === 'press' && duration < 180 && pointer.maxDist < 10) {
      applyImpulse(pointer.x, pointer.y, 8.5);
      spawnRing(pointer.x, pointer.y, 'rgba(255,255,255,0.95)');
      emit('poke', { x: pointer.x, y: pointer.y });
    }
    pointer.down = false;
    pointer.id = null;
    pointer.mode = 'none';
    pointer.grabX = 0;
    pointer.grabY = 0;
    if (canvas.releasePointerCapture) {
      try { canvas.releasePointerCapture(e.pointerId); } catch (err2) { /* ignore */ }
    }
  }

  function bindPointer() {
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  function wakeUp() {
    lastInteract = nowMs();
    idleFired = false;
    if (sleeping) {
      sleeping = false;
      if (expression === 'sleepy') {
        expression = 'calm';
        exprUntil = 0;
      }
    }
  }
  NS.wakeUp = wakeUp;

  /* ---------- 对外接口 ---------- */

  NS.init = function (cv, options) {
    canvas = cv;
    ctx = canvas.getContext('2d');
    cb = options || {};
    lastFrame = nowMs();
    lastInteract = lastFrame;
    layout();
    bindPointer();
    global.addEventListener('resize', function () { layout(); });
    running = true;
    rafId = global.requestAnimationFrame(loop);
  };

  NS.setExpression = function (id, ms) {
    if (!id) return;
    expression = id;
    if (id === 'sleepy') {
      exprUntil = 0;
    } else {
      sleeping = false;
      idleFired = false;
      exprUntil = nowMs() + (ms || 1600);
    }
  };

  NS.setAccessory = function (id) {
    accessory = id || 'sprout';
  };

  NS.react = function (type, detail) {
    detail = detail || {};
    var g = lastGeom;
    var topY = g.cy - g.ry;
    if (type === 'squish') {
      spawnWord(spawnWordText('squish', detail.count), g.cx, topY - 6);
      spawnPuffs(g.cx, g.cy + g.ry * 0.2, 3);
    } else if (type === 'pull') {
      spawnWord(spawnWordText('pull', detail.count), g.cx, topY - 6);
      spawnSparkles(g.cx, topY + 10, 4, '#FFE3B8');
    } else if (type === 'pet') {
      spawnHearts(g.cx, topY + 6, 3);
      petGlow = 1;
    } else if (type === 'poke') {
      spawnWord(spawnWordText('poke', detail.count), g.cx, topY - 4);
      spawnSparkles(detail.x || g.cx, detail.y || g.cy, 4, '#FFF0C2');
    } else if (type === 'pout') {
      spawnWord('哼！', g.cx, topY - 6, { size: Math.max(18, baseR * 0.2), color: '#E2715B' });
      spawnPuffs(g.cx - g.rx * 0.4, topY + 30, 3);
      spawnPuffs(g.cx + g.rx * 0.4, topY + 30, 3);
    } else if (type === 'dress') {
      spawnSparkles(g.cx, g.cy, 10, '#FFD76E');
      spawnSparkles(g.cx - g.rx * 0.6, g.cy - g.ry * 0.5, 5, '#FFB3A7');
      spawnSparkles(g.cx + g.rx * 0.6, g.cy - g.ry * 0.5, 5, '#BFD8F0');
      spawnHearts(g.cx, topY, 2);
    } else if (type === 'levelup') {
      spawnConfetti(26);
      spawnSparkles(g.cx, g.cy, 12, '#FFD76E');
    } else if (type === 'taskDone') {
      spawnSparkles(g.cx, g.cy - g.ry * 0.3, 12, '#FFD76E');
      spawnHearts(g.cx, topY, 4);
    } else if (type === 'welcome') {
      spawnHearts(g.cx, topY, 4);
      spawnSparkles(g.cx, g.cy, 6, '#FFD76E');
    } else if (type === 'feedFull') {
      spawnPuffs(g.cx, g.cy + g.ry * 0.4, 3);
    }
  };

  function spawnWordText(kind, count) {
    var lines = (D && D.LINES && D.LINES[kind]) || [];
    if (!lines.length) return '';
    var idx = (Math.max(1, Number(count) || 1) - 1) % lines.length;
    var text = lines[idx];
    // 只取前 6 个字符做成飘字，气泡里显示完整句子
    return text.replace(/[，。！？、~—]/g, '').slice(0, 5);
  }

  NS.triggerFeeding = function (foodId) {
    var g = lastGeom;
    var mouthX = g.cx;
    var mouthY = g.cy + g.ry * 0.18;
    feedAnim = {
      foodId: foodId,
      t: 0,
      dur: 0.55,
      fromX: W / 2,
      fromY: H - 36,
      toX: mouthX,
      toY: mouthY
    };
    spawnSparkles(mouthX, mouthY, 4, '#FFE3B8');
  };

  NS.getBlobCenter = function () {
    return { x: baseCx, y: baseCy, r: baseR };
  };

  NS.getStageSize = function () {
    return { width: W, height: H };
  };

  /* 静态头像：在任意 2D 画布上画一只糯糯（用于装扮预览与手账拍立得） */
  NS.drawPortrait = function (c, x, y, size, state) {
    var accId = (state && state.accessory) || 'sprout';
    var exprName = (state && state.expression) || 'happy';
    var cx = x + size / 2;
    var cy = y + size * 0.54;
    var R = size * 0.3;
    var rx = R * 1.05;
    var ry = R * 0.95;
    var list = [];
    for (var i = 0; i < 36; i++) {
      var ang = -Math.PI / 2 + i * TAU / 36;
      list.push({ x: cx + Math.cos(ang) * rx, y: cy + Math.sin(ang) * ry });
    }
    var g = { cx: cx, cy: cy, rx: rx, ry: ry };
    c.save();
    // 淡淡的椭圆投影
    var sg = c.createRadialGradient(cx, cy + ry * 0.95, 2, cx, cy + ry * 0.95, rx * 0.95);
    sg.addColorStop(0, 'rgba(170, 110, 75, 0.22)');
    sg.addColorStop(1, 'rgba(170, 110, 75, 0)');
    c.fillStyle = sg;
    c.beginPath();
    c.ellipse(cx, cy + ry * 0.95, rx * 0.95, ry * 0.28, 0, 0, TAU);
    c.fill();
    renderCharacter(c, g, list, exprName, accId, 0, true);
    c.restore();
  };

  NS.drawFoodIcon = function (c, id, cx, cy, size) {
    drawFoodIcon(c, id, cx, cy, size);
  };

  NS.stop = function () {
    running = false;
    if (rafId) global.cancelAnimationFrame(rafId);
  };

  global.NuonuoScene = NS;
})(typeof window !== 'undefined' ? window : globalThis);