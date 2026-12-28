/* 捏捏糯糯 · 手账贴纸小盒（挑选贴纸贴到拍立得上，并保存在本地） */
(function (global) {
  'use strict';

  var KEY = 'nuonuo_pinch_polaroid_stickers_v1';
  var MAX = 8;
  var IDS = ['snow', 'heart', 'star', 'cocoa', 'sprout'];
  var LABELS = {
    snow: '雪花',
    heart: '爱心',
    star: '小星星',
    cocoa: '热可可',
    sprout: '小嫩芽'
  };
  /* 拍立得画布 640 × 800 上的固定槽位：避开糯糯的脸、右上等级徽标与照片下方的文字 */
  var SLOTS = [[96, 146], [542, 196], [84, 306], [556, 322], [100, 468], [544, 474], [236, 494], [408, 494]];
  var SIZES = [46, 44, 48, 44, 46, 42, 44, 46];
  var memory = [];
  var memoryOnly = false;

  function $(id) { return document.getElementById(id); }

  /* ---------- 贴纸存档 ---------- */

  function sanitize(list) {
    var out = [];
    for (var i = 0; i < list.length && out.length < MAX; i++) {
      if (IDS.indexOf(list[i]) !== -1) out.push(list[i]);
    }
    return out;
  }

  function readIds() {
    if (!memoryOnly) {
      var raw = null;
      try {
        raw = global.localStorage.getItem(KEY);
      } catch (eRead) {
        memoryOnly = true;
      }
      if (!memoryOnly) {
        if (!raw) return [];
        var parsed = null;
        try {
          parsed = JSON.parse(raw);
        } catch (eParse) {
          return [];
        }
        if (!Array.isArray(parsed)) return [];
        return sanitize(parsed);
      }
    }
    return memory.slice();
  }

  function writeIds(list) {
    memory = list.slice();
    if (memoryOnly) return;
    try {
      global.localStorage.setItem(KEY, JSON.stringify(list));
    } catch (eWrite) {
      memoryOnly = true;
    }
  }

  /* ---------- 统计与重绘 ---------- */

  function refresh() {
    var el = $('sticker-count');
    if (!el) return;
    el.textContent = '已贴 ' + readIds().length + ' 张';
  }

  function redraw() {
    if (global.NuonuoCollection && typeof global.NuonuoCollection.redrawPolaroid === 'function') {
      global.NuonuoCollection.redrawPolaroid();
    }
  }

  function add(id) {
    if (global.NuonuoAudio && typeof global.NuonuoAudio.play === 'function') global.NuonuoAudio.play('tap');
    var list = readIds();
    if (list.length >= MAX) {
      if (global.NuonuoUI && typeof global.NuonuoUI.showToast === 'function') {
        global.NuonuoUI.showToast('拍立得贴满啦，先清空再贴吧');
      }
      return;
    }
    list.push(id);
    writeIds(list);
    redraw();
    refresh();
  }

  function clear() {
    writeIds([]);
    redraw();
    refresh();
  }

  /* ---------- 图形：全部用 Canvas 2D 现画 ---------- */

  function paintSnow(c) {
    c.strokeStyle = '#8FBAD8';
    c.lineWidth = 3.2;
    for (var i = 0; i < 3; i++) {
      var a = Math.PI / 3 * i;
      var ux = Math.cos(a);
      var uy = Math.sin(a);
      c.beginPath();
      c.moveTo(27 - ux * 15, 27 - uy * 15);
      c.lineTo(27 + ux * 15, 27 + uy * 15);
      c.stroke();
      for (var s = -1; s <= 1; s += 2) {
        var ex = 27 + s * ux * 15;
        var ey = 27 + s * uy * 15;
        for (var b = -1; b <= 1; b += 2) {
          var ba = a + b * 0.72;
          c.beginPath();
          c.moveTo(ex, ey);
          c.lineTo(ex + Math.cos(ba) * s * 6.5, ey + Math.sin(ba) * s * 6.5);
          c.stroke();
        }
      }
    }
    c.beginPath();
    c.arc(27, 27, 2.6, 0, Math.PI * 2);
    c.fillStyle = '#8FBAD8';
    c.fill();
  }

  function paintHeart(c) {
    c.save();
    c.translate(27, 26);
    c.scale(1.15, 1.15);
    c.beginPath();
    c.moveTo(0, 9);
    c.bezierCurveTo(-12, -2, -9, -13, 0, -6);
    c.bezierCurveTo(9, -13, 12, -2, 0, 9);
    c.closePath();
    c.fillStyle = '#FF9E8F';
    c.fill();
    c.lineWidth = 1.7;
    c.strokeStyle = '#E0705C';
    c.stroke();
    c.restore();
  }

  function paintStar(c) {
    var R = 15;
    var r = 6.6;
    c.beginPath();
    for (var i = 0; i < 10; i++) {
      var rad = (i % 2 === 0) ? R : r;
      var ang = -Math.PI / 2 + i * Math.PI / 5;
      var x = 27 + Math.cos(ang) * rad;
      var y = 27 + Math.sin(ang) * rad;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.closePath();
    c.fillStyle = '#FFD76E';
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = '#D9A63C';
    c.stroke();
  }

  function paintCocoa(c) {
    /* 两缕热气 */
    c.strokeStyle = '#E2B192';
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(20, 22);
    c.bezierCurveTo(16, 17, 24, 15, 20, 9);
    c.stroke();
    c.beginPath();
    c.moveTo(31, 22);
    c.bezierCurveTo(27, 17, 35, 15, 31, 9);
    c.stroke();

    /* 杯身 */
    c.beginPath();
    c.moveTo(14, 25);
    c.lineTo(17, 41);
    c.quadraticCurveTo(18, 44, 21, 44);
    c.lineTo(33, 44);
    c.quadraticCurveTo(36, 44, 37, 41);
    c.lineTo(40, 25);
    c.closePath();
    c.fillStyle = '#FFFDF9';
    c.fill();
    c.lineWidth = 2.4;
    c.strokeStyle = '#C9854C';
    c.stroke();

    /* 杯口与可可 */
    c.beginPath();
    c.ellipse(27, 25, 13, 4.6, 0, 0, Math.PI * 2);
    c.fillStyle = '#C9854C';
    c.fill();
    c.lineWidth = 1.8;
    c.strokeStyle = '#A96A38';
    c.stroke();

    /* 杯把 */
    c.beginPath();
    c.arc(41, 31, 5.2, -Math.PI / 2.1, Math.PI / 2.1);
    c.lineWidth = 3;
    c.strokeStyle = '#C9854C';
    c.stroke();
  }

  function paintSprout(c) {
    c.strokeStyle = '#7FA98C';
    c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(27, 44);
    c.quadraticCurveTo(27, 36, 27, 30);
    c.stroke();

    c.fillStyle = '#B7DCC0';
    c.lineWidth = 1.8;
    c.strokeStyle = '#7FA98C';

    c.beginPath();
    c.moveTo(27, 33);
    c.bezierCurveTo(18, 32, 12, 25, 13, 15);
    c.bezierCurveTo(22, 15, 27, 22, 27, 33);
    c.closePath();
    c.fill();
    c.stroke();

    c.beginPath();
    c.moveTo(27, 35);
    c.bezierCurveTo(36, 34, 42, 27, 41, 17);
    c.bezierCurveTo(32, 17, 27, 24, 27, 35);
    c.closePath();
    c.fill();
    c.stroke();
  }

  function paintGlyph(c, id, cx, cy, box) {
    c.save();
    c.translate(cx - box / 2, cy - box / 2);
    c.scale(box / 54, box / 54);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    if (id === 'snow') paintSnow(c);
    else if (id === 'heart') paintHeart(c);
    else if (id === 'star') paintStar(c);
    else if (id === 'cocoa') paintCocoa(c);
    else if (id === 'sprout') paintSprout(c);
    c.restore();
  }

  /* 一枚贴纸：奶油色圆底 + 细描边 + 手绘图形 */
  function paintSticker(c, id, cx, cy, size) {
    c.save();
    c.beginPath();
    c.arc(cx, cy, size / 2, 0, Math.PI * 2);
    c.fillStyle = 'rgba(255, 253, 249, 0.9)';
    c.fill();
    c.lineWidth = Math.max(1.6, size * 0.045);
    c.strokeStyle = '#EFD3BA';
    c.stroke();
    paintGlyph(c, id, cx, cy, size * 0.68);
    c.restore();
  }

  /* ---------- 拍立得叠加绘制 ---------- */

  function drawOn(ctx) {
    if (!ctx || typeof ctx.arc !== 'function') return;
    var list = readIds();
    var n = Math.min(list.length, MAX, SLOTS.length);
    for (var i = 0; i < n; i++) {
      var slot = SLOTS[i];
      paintSticker(ctx, list[i], slot[0], slot[1], SIZES[i % SIZES.length]);
    }
  }

  /* ---------- 贴纸盒挂载（幂等） ---------- */

  function makeEl(tag, cls) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    return el;
  }

  function buildStickerBtn(id) {
    var btn = makeEl('button', 'sticker-btn');
    btn.type = 'button';
    btn.setAttribute('data-sticker', id);
    btn.setAttribute('aria-label', '贴一张' + LABELS[id]);

    var cv = makeEl('canvas', 'sticker-art');
    cv.setAttribute('aria-hidden', 'true');
    var dpr = Math.min(2, global.devicePixelRatio || 1);
    cv.width = Math.round(54 * dpr);
    cv.height = Math.round(54 * dpr);
    var c = cv.getContext ? cv.getContext('2d') : null;
    if (c) {
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintSticker(c, id, 27, 27, 46);
    }

    var name = makeEl('span', 'sticker-name');
    name.textContent = LABELS[id];

    btn.appendChild(cv);
    btn.appendChild(name);
    btn.addEventListener('click', function () { add(id); });
    return btn;
  }

  function buildTray() {
    var tray = makeEl('div', 'sticker-tray');

    var head = makeEl('div', 'sticker-tray-head');
    var title = makeEl('h3', 'sticker-tray-title');
    title.textContent = '贴纸小盒';
    var sub = makeEl('p', 'sticker-tray-sub');
    sub.textContent = '挑一枚小贴纸，贴在拍立得的留白处';
    head.appendChild(title);
    head.appendChild(sub);
    tray.appendChild(head);

    var tools = makeEl('div', 'sticker-tools');
    var count = makeEl('span', 'sticker-count');
    count.id = 'sticker-count';
    count.textContent = '已贴 0 张';
    var clearBtn = makeEl('button', 'sticker-clear');
    clearBtn.type = 'button';
    clearBtn.setAttribute('data-action', 'clear-stickers');
    clearBtn.textContent = '清空贴纸';
    clearBtn.addEventListener('click', function () {
      if (global.NuonuoAudio && typeof global.NuonuoAudio.play === 'function') global.NuonuoAudio.play('tap');
      clear();
    });
    tools.appendChild(count);
    tools.appendChild(clearBtn);
    tray.appendChild(tools);

    var grid = makeEl('div', 'sticker-grid');
    for (var i = 0; i < IDS.length; i++) grid.appendChild(buildStickerBtn(IDS[i]));
    tray.appendChild(grid);

    return tray;
  }

  function mount() {
    var panel = $('collection-panel-diary');
    if (!panel) return;
    var existing = panel.querySelector('.sticker-tray');
    if (existing) {
      refresh();
      return;
    }
    var tray = buildTray();
    var stage = panel.querySelector('.diary-stage');
    if (stage && stage.parentNode === panel) panel.insertBefore(tray, stage.nextSibling);
    else panel.appendChild(tray);
    refresh();
  }

  global.NuonuoStickers = {
    mount: mount,
    drawOn: drawOn,
    clear: clear
  };
})(typeof window !== 'undefined' ? window : globalThis);
