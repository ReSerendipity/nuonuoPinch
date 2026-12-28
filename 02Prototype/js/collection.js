/* 捏捏糯糯 · 软团手账（表情图鉴 / 饰品衣橱 / 今日拍立得） */
(function (global) {
  'use strict';

  var D = global.NuonuoData;
  var Core = global.NuonuoCore;
  var built = false;
  var activeTabName = 'expressions';
  var TABS = ['expressions', 'accessories', 'diary'];

  function $(id) { return document.getElementById(id); }

  function getState() {
    if (global.NuonuoApp && typeof global.NuonuoApp.getState === 'function') return global.NuonuoApp.getState();
    return null;
  }

  function make(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  }

  function clearEl(el) {
    if (!el) return;
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  function drawThumb(cv, accessory, expression) {
    var c = cv.getContext('2d');
    if (!c) return;
    c.clearRect(0, 0, cv.width, cv.height);
    if (global.NuonuoScene && typeof global.NuonuoScene.drawPortrait === 'function') {
      global.NuonuoScene.drawPortrait(c, 0, 0, cv.width, { accessory: accessory, expression: expression });
    }
  }

  /* ---------- 表情图鉴 ---------- */

  function renderExpressions(state) {
    var panel = $('collection-panel-expressions');
    if (!panel) return;
    clearEl(panel);
    var unlockedList = (state && state.atlas && state.atlas.expressions) || ['calm'];
    var acc = (state && state.accessory) || 'sprout';
    var grid = make('div', 'collection-grid');
    for (var i = 0; i < D.EXPRESSIONS.length; i++) {
      (function (ex) {
        var unlocked = unlockedList.indexOf(ex.id) !== -1;
        var item = make('div', 'collection-item ' + (unlocked ? 'unlocked' : 'locked'));
        item.setAttribute('data-kind', 'expression');
        item.setAttribute('data-id', ex.id);
        var cv = make('canvas', 'collection-thumb');
        cv.width = 144;
        cv.height = 144;
        cv.setAttribute('aria-hidden', 'true');
        if (unlocked) drawThumb(cv, acc, ex.id);
        else drawThumb(cv, 'sprout', 'calm');
        item.appendChild(cv);
        item.appendChild(make('span', 'collection-name', ex.name));
        item.appendChild(make('span', 'collection-state', unlocked ? '已解锁' : '未解锁'));
        if (!unlocked) item.appendChild(make('span', 'collection-hint', ex.hint));
        grid.appendChild(item);
      })(D.EXPRESSIONS[i]);
    }
    panel.appendChild(grid);
  }

  /* ---------- 饰品衣橱 ---------- */

  function renderAccessories(state) {
    var panel = $('collection-panel-accessories');
    if (!panel) return;
    clearEl(panel);
    var unlockedList = (state && state.unlockedAccessories) || ['sprout'];
    var current = (state && state.accessory) || 'sprout';
    var grid = make('div', 'collection-grid');
    for (var i = 0; i < D.ACCESSORIES.length; i++) {
      (function (acc) {
        var unlocked = unlockedList.indexOf(acc.id) !== -1;
        var equipped = current === acc.id;
        var cls = 'collection-item ' + (unlocked ? 'unlocked' : 'locked') + (equipped ? ' equipped' : '');
        var item = make('div', cls);
        item.setAttribute('data-kind', 'accessory');
        item.setAttribute('data-id', acc.id);
        var cv = make('canvas', 'collection-thumb');
        cv.width = 144;
        cv.height = 144;
        cv.setAttribute('aria-hidden', 'true');
        drawThumb(cv, unlocked ? acc.id : 'sprout', equipped ? 'happy' : 'calm');
        item.appendChild(cv);
        item.appendChild(make('span', 'collection-name', acc.name));
        item.appendChild(make('span', 'collection-state', equipped ? '佩戴中' : (unlocked ? '已解锁' : '未解锁')));
        if (!unlocked) item.appendChild(make('span', 'collection-hint', '第' + acc.level + '级解锁'));
        grid.appendChild(item);
      })(D.ACCESSORIES[i]);
    }
    panel.appendChild(grid);
  }

  /* ---------- 拍立得画布绘制 ---------- */

  function roundRectPath(c, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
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

  function drawHeart(c, x, y, s, color) {
    c.save();
    c.translate(x, y);
    c.scale(s / 20, s / 20);
    c.beginPath();
    c.moveTo(0, 7);
    c.bezierCurveTo(-12, -3, -9, -13, 0, -6);
    c.bezierCurveTo(9, -13, 12, -3, 0, 7);
    c.closePath();
    c.fillStyle = color;
    c.fill();
    c.restore();
  }

  function wrapLines(c, text, maxWidth, maxLines) {
    var lines = [];
    var cur = '';
    var chars = String(text || '').split('');
    for (var i = 0; i < chars.length; i++) {
      var test = cur + chars[i];
      if (c.measureText(test).width > maxWidth && cur) {
        lines.push(cur);
        cur = chars[i];
        if (lines.length >= maxLines) break;
      } else {
        cur = test;
      }
    }
    if (lines.length < maxLines && cur) lines.push(cur);
    return lines;
  }

  function drawPolaroid() {
    var cv = $('collection-polaroid');
    var state = getState();
    if (!cv || !state) return;
    var c = cv.getContext('2d');
    if (!c) return;
    var W = 640, H = 800;
    var key = Core.todayKey();
    var daily = Core.getDaily(key);
    var info = Core.levelInfo(state.exp);
    var streakN = Core.streak(state, key);
    var unlockedList = (state.atlas && state.atlas.expressions) || ['calm'];
    var expr = unlockedList.indexOf('happy') !== -1 ? 'happy' : 'calm';
    var acc = state.accessory || 'sprout';
    var font = '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';

    try {
      c.save();
      c.clearRect(0, 0, W, H);

      // 纸卡底
      roundRectPath(c, 4, 4, W - 8, H - 8, 46);
      c.fillStyle = '#FFFDF8';
      c.fill();
      c.lineWidth = 7;
      c.strokeStyle = '#EFD3BA';
      c.stroke();

      // 顶部纸胶带
      c.save();
      c.translate(W / 2, 62);
      c.rotate(-0.045);
      c.fillStyle = 'rgba(255, 208, 150, 0.78)';
      c.fillRect(-96, -22, 192, 44);
      c.fillStyle = 'rgba(255, 255, 255, 0.35)';
      for (var t = -80; t <= 80; t += 32) c.fillRect(t, -22, 10, 44);
      c.restore();

      // 照片区
      var px = 48, py = 88, pw = 544, ph = 432;
      c.save();
      roundRectPath(c, px, py, pw, ph, 30);
      c.clip();
      var pg = c.createLinearGradient(0, py, 0, py + ph);
      pg.addColorStop(0, '#FFE3CD');
      pg.addColorStop(1, '#FFF2E0');
      c.fillStyle = pg;
      c.fillRect(px, py, pw, ph);

      // 背景装饰：柔光、雪点、小丘
      c.fillStyle = 'rgba(255, 255, 255, 0.42)';
      c.beginPath();
      c.arc(148, 168, 92, 0, Math.PI * 2);
      c.fill();
      var dots = [[86, 132, 5], [124, 208, 3], [92, 300, 4], [566, 168, 4], [528, 244, 5], [556, 336, 3], [176, 138, 3], [486, 146, 3]];
      c.fillStyle = 'rgba(255, 255, 255, 0.72)';
      for (var d = 0; d < dots.length; d++) {
        c.beginPath();
        c.arc(dots[d][0], dots[d][1], dots[d][2], 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = 'rgba(250, 210, 180, 0.5)';
      c.beginPath();
      c.ellipse(W / 2, py + ph + 16, pw * 0.56, 78, 0, 0, Math.PI * 2);
      c.fill();
      drawHeart(c, 108, 420, 22, 'rgba(255, 158, 143, 0.62)');
      drawHeart(c, 536, 404, 18, 'rgba(255, 158, 143, 0.5)');

      // 角色肖像
      if (global.NuonuoScene && typeof global.NuonuoScene.drawPortrait === 'function') {
        global.NuonuoScene.drawPortrait(c, 110, 92, 420, { accessory: acc, expression: expr });
      }
      c.restore();

      // 等级小徽标
      roundRectPath(c, 434, 108, 144, 44, 22);
      c.fillStyle = 'rgba(255, 253, 249, 0.92)';
      c.fill();
      c.lineWidth = 2.5;
      c.strokeStyle = '#F0D3B8';
      c.stroke();
      c.fillStyle = '#C95F4D';
      c.font = '800 23px ' + font;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(info.name, 506, 131);

      // 日期
      c.fillStyle = '#A67C63';
      c.font = '600 26px ' + font;
      c.textAlign = 'left';
      c.textBaseline = 'alphabetic';
      c.fillText(Core.formatDateCN(key), 58, 578);

      // 今日小笺
      c.fillStyle = '#6A4636';
      c.font = '800 32px ' + font;
      var lines = wrapLines(c, daily.line, 524, 2);
      for (var l = 0; l < lines.length; l++) {
        c.fillText(lines[l], 58, 634 + l * 46);
      }

      // 底部：品牌与连续相伴天数
      c.fillStyle = '#C9854C';
      c.font = '800 24px ' + font;
      c.textAlign = 'left';
      c.fillText('捏捏糯糯', 58, 756);
      c.fillStyle = '#B08A72';
      c.font = '600 23px ' + font;
      c.textAlign = 'right';
      c.fillText('连续来玩 ' + streakN + ' 天', 584, 756);
      drawHeart(c, 520, 748, 12, 'rgba(255, 158, 143, 0.8)');

      // 预留贴纸扩展钩子（V3 增量由 TRAE 实现 js/stickers.js 的 NuonuoStickers.drawOn）
      if (global.NuonuoStickers && typeof global.NuonuoStickers.drawOn === 'function') {
        try { global.NuonuoStickers.drawOn(c); } catch (eSticker) { /* 贴纸异常不影响拍立得基础画面 */ }
      }

      c.restore();
    } catch (e) {
      try {
        c.fillStyle = '#FFF7EC';
        c.fillRect(0, 0, W, H);
      } catch (e2) { /* ignore */ }
    }
  }

  /* ---------- 今日手账面板 ---------- */

  function renderDiary(state) {
    var panel = $('collection-panel-diary');
    if (!panel) return;
    clearEl(panel);
    var key = Core.todayKey();
    var daily = Core.getDaily(key);
    var task = Core.taskByKey(state.daily.taskKey) || { text: daily.taskText, target: daily.taskTarget };
    var prog = Math.min(task.target, Math.max(0, Number(state.daily.progress) || 0));
    var taskLine = task.text + (state.daily.done ? ' 已完成' : (' ' + prog + ' / ' + task.target));
    var streakN = Core.streak(state, key);

    var stage = make('div', 'diary-stage');
    var cv = make('canvas', 'collection-polaroid');
    cv.id = 'collection-polaroid';
    cv.width = 640;
    cv.height = 800;
    cv.setAttribute('aria-label', '今日手账拍立得');
    stage.appendChild(cv);

    var note = make('div', 'diary-note');
    function row(label, value, valueId) {
      var r = make('div', 'diary-row');
      r.appendChild(make('span', 'diary-k', label));
      var v = make('span', 'diary-v', value);
      if (valueId) v.id = valueId;
      r.appendChild(v);
      return r;
    }
    note.appendChild(row('今日小笺', daily.line, 'collection-daily-line'));
    note.appendChild(row('今日小任务', taskLine, 'collection-task-progress'));
    note.appendChild(row('相伴日子', '连续来玩 ' + streakN + ' 天', 'collection-streak'));
    stage.appendChild(note);

    var share = make('button', 'btn-primary collection-share', '把拍立得分享给朋友');
    share.type = 'button';
    share.setAttribute('data-action', 'share-polaroid');
    share.addEventListener('click', function () {
      // 必须在用户点击的同步调用栈内调用，保证抖音分享手势有效
      if (global.NuonuoAudio) global.NuonuoAudio.play('tap');
      if (global.NuonuoPlatform && typeof global.NuonuoPlatform.share === 'function') {
        global.NuonuoPlatform.share();
      }
    });
    stage.appendChild(share);

    panel.appendChild(stage);
    drawPolaroid();
  }

  /* ---------- 标签切换 ---------- */

  function notifyStickersMount() {
    if (global.NuonuoStickers && typeof global.NuonuoStickers.mount === 'function') {
      try { global.NuonuoStickers.mount(); } catch (eMount) { /* 贴纸挂载异常不影响手账基础功能 */ }
    }
  }

  function setActiveTab(name) {
    if (TABS.indexOf(name) === -1) name = 'expressions';
    activeTabName = name;
    var sc = $('screen-collection');
    if (!sc) return;
    var tabs = sc.querySelectorAll('button[data-tab]');
    for (var i = 0; i < tabs.length; i++) {
      var tabName = tabs[i].getAttribute('data-tab');
      var on = tabName === name;
      tabs[i].classList.toggle('active', on);
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
      var p = $('collection-panel-' + tabName);
      if (p) p.classList.toggle('active', on);
    }
    if (name === 'diary') {
      drawPolaroid();
      notifyStickersMount();
    }
  }

  function renderAll() {
    var state = getState();
    if (!state) return;
    renderExpressions(state);
    renderAccessories(state);
    renderDiary(state);
    setActiveTab(activeTabName);
    drawPolaroid();
  }

  /* ---------- 打开与关闭 ---------- */

  function hideFallback() {
    var list = document.querySelectorAll('.screen.active');
    for (var i = 0; i < list.length; i++) {
      list[i].classList.remove('active');
      list[i].setAttribute('aria-hidden', 'true');
    }
    var app = $('app');
    if (app) app.classList.remove('has-screen');
  }

  function open() {
    renderAll();
    if (global.NuonuoUI && typeof global.NuonuoUI.showScreen === 'function') {
      global.NuonuoUI.showScreen('screen-collection');
    } else {
      var sc = $('screen-collection');
      if (sc) {
        sc.classList.add('active');
        sc.setAttribute('aria-hidden', 'false');
      }
    }
  }

  function close() {
    if (global.NuonuoUI && typeof global.NuonuoUI.hideScreens === 'function') {
      global.NuonuoUI.hideScreens();
    } else {
      hideFallback();
    }
  }

  /* ---------- 事件绑定 ---------- */

  function initDom() {
    if (built) return;
    built = true;
    var sc = $('screen-collection');
    if (!sc) return;
    var closeBtn = sc.querySelector('[data-action="close-collection"]');
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        close();
      });
    }
    var tabs = sc.querySelectorAll('button[data-tab]');
    for (var i = 0; i < tabs.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          if (global.NuonuoAudio) global.NuonuoAudio.play('tap');
          setActiveTab(btn.getAttribute('data-tab'));
        });
      })(tabs[i]);
    }
  }

  initDom();

  global.NuonuoCollection = {
    open: open,
    close: close,
    redrawPolaroid: drawPolaroid
  };
})(typeof window !== 'undefined' ? window : globalThis);