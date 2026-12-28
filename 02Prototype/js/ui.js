/* 捏捏糯糯 · 界面交互层（弹层、提示、HUD、喂食、装扮、升级） */
(function (global) {
  'use strict';

  var D = global.NuonuoData;
  var Core = global.NuonuoCore;
  var UI = {};
  var state = null;
  var saveState = function () {};
  var els = {};
  var toastTimer = 0;
  var bubbleTimer = 0;
  var bannerTimer = 0;
  var bound = false;

  function $(id) { return document.getElementById(id); }

  function roundRectC(c, x, y, w, h, r) {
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

  function drawDockIcon(cv, kind) {
    var dpr = Math.min(2, global.devicePixelRatio || 1);
    var size = 32;
    cv.width = size * dpr;
    cv.height = size * dpr;
    cv.style.width = size + 'px';
    cv.style.height = size + 'px';
    var c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, size, size);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    if (kind === 'feed') {
      c.beginPath();
      c.moveTo(16, 29);
      c.bezierCurveTo(4, 21, 5, 8, 10, 8);
      c.quadraticCurveTo(16, 5, 22, 8);
      c.bezierCurveTo(27, 8, 28, 21, 16, 29);
      c.closePath();
      c.fillStyle = '#FF8F86';
      c.fill();
      c.lineWidth = 2.2;
      c.strokeStyle = '#E36E65';
      c.stroke();
      c.fillStyle = '#8CC79A';
      c.beginPath();
      c.ellipse(16, 7, 6.5, 3, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#FFE9B0';
      var dots = [[11, 15], [18, 14], [14, 21], [21, 20]];
      for (var i = 0; i < dots.length; i++) {
        c.beginPath();
        c.arc(dots[i][0], dots[i][1], 1.4, 0, Math.PI * 2);
        c.fill();
      }
    } else if (kind === 'dress') {
      c.fillStyle = '#F4A261';
      c.strokeStyle = '#D9823B';
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(16, 16);
      c.bezierCurveTo(4, 3, 0, 19, 16, 16);
      c.closePath();
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(16, 16);
      c.bezierCurveTo(28, 3, 32, 19, 16, 16);
      c.closePath();
      c.fill();
      c.stroke();
      c.beginPath();
      c.arc(16, 16, 3.6, 0, Math.PI * 2);
      c.fillStyle = '#FFD9A8';
      c.fill();
      c.stroke();
    } else {
      c.save();
      c.translate(16, 16);
      c.rotate(-0.08);
      c.translate(-16, -16);
      roundRectC(c, 6, 5, 19, 24, 4);
      c.fillStyle = '#FFD9A0';
      c.fill();
      c.lineWidth = 2.2;
      c.strokeStyle = '#D99B5B';
      c.stroke();
      roundRectC(c, 9, 8, 13, 18, 2);
      c.fillStyle = '#FFF7EA';
      c.fill();
      c.strokeStyle = '#E8BE93';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(12, 13);
      c.lineTo(20, 13);
      c.moveTo(12, 17);
      c.lineTo(20, 17);
      c.moveTo(12, 21);
      c.lineTo(17, 21);
      c.stroke();
      roundRectC(c, 20, 5, 4, 9, 1.5);
      c.fillStyle = '#FF8F86';
      c.fill();
      c.restore();
    }
  }

  /* ---------- 提示与弹层 ---------- */

  function showToast(text) {
    if (!els.toast) return;
    els.toast.textContent = String(text || '');
    els.toast.classList.add('show');
    if (toastTimer) global.clearTimeout(toastTimer);
    toastTimer = global.setTimeout(function () {
      els.toast.classList.remove('show');
    }, 2000);
  }

  function setAppScreenFlag(on) {
    var app = document.getElementById('app');
    if (app) app.classList.toggle('has-screen', !!on);
  }

  function hideScreens() {
    var list = document.querySelectorAll('.screen.active');
    for (var i = 0; i < list.length; i++) {
      var cur = list[i];
      if (document.activeElement && cur.contains(document.activeElement) && document.activeElement.blur) {
        document.activeElement.blur();
      }
      cur.classList.remove('active');
      cur.setAttribute('aria-hidden', 'true');
    }
    setAppScreenFlag(false);
  }

  function showScreen(id) {
    hideScreens();
    var el = document.getElementById(id);
    if (!el) return false;
    el.classList.add('active');
    el.setAttribute('aria-hidden', 'false');
    setAppScreenFlag(true);
    return true;
  }

  function showNotice(title, body, btnText) {
    if (els.noticeTitle) els.noticeTitle.textContent = String(title || '提示');
    if (els.noticeBody) els.noticeBody.textContent = String(body || '');
    if (els.noticeOk) els.noticeOk.textContent = String(btnText || '知道啦');
    showScreen('screen-notice');
  }

  function setBubble(text, ms) {
    if (!els.bubble) return;
    els.bubble.textContent = String(text || '');
    els.bubble.classList.add('show');
    if (bubbleTimer) global.clearTimeout(bubbleTimer);
    bubbleTimer = global.setTimeout(function () {
      els.bubble.classList.remove('show');
    }, ms || 2200);
  }

  function pickLine(kind, count) {
    var lines = (D.LINES && D.LINES[kind]) || [];
    if (!lines.length) return '';
    var idx = (Math.max(1, Number(count) || 1) - 1) % lines.length;
    return lines[idx];
  }

  /* ---------- HUD ---------- */

  function renderHud() {
    if (!state) return;
    var info = Core.levelInfo(state.exp);
    if (els.levelDot) els.levelDot.textContent = String(info.level);
    if (els.levelName) els.levelName.textContent = info.name;
    if (els.expFill) {
      var pct = info.isMax ? 100 : Math.max(0, Math.min(100, Math.round(info.progress * 100)));
      els.expFill.style.width = pct + '%';
    }
    if (els.expText) {
      els.expText.textContent = info.isMax ? '亲密值 已满级' : ('亲密值 ' + state.exp + ' / ' + info.nextBase);
    }
    var key = Core.todayKey();
    var daily = Core.getDaily(key);
    var task = Core.taskByKey(state.daily.taskKey) || { text: daily.taskText, target: daily.taskTarget };
    if (els.dailyLine) els.dailyLine.textContent = daily.line;
    if (els.taskText) {
      if (state.daily.done) {
        els.taskText.textContent = task.text + ' · 已完成';
        els.taskText.classList.add('done');
      } else {
        els.taskText.textContent = task.text + ' ' + state.daily.progress + ' / ' + task.target;
        els.taskText.classList.remove('done');
      }
    }
  }

  function updateSoundIcon() {
    if (!els.btnSound) return;
    var muted = !!(state && state.muted);
    els.btnSound.classList.toggle('muted', muted);
    els.btnSound.setAttribute('aria-label', muted ? '开启音效' : '关闭音效');
    els.btnSound.setAttribute('aria-pressed', muted ? 'true' : 'false');
  }

  function toggleSound() {
    state.muted = !state.muted;
    global.NuonuoAudio.setMuted(state.muted);
    updateSoundIcon();
    saveState();
    if (!state.muted) global.NuonuoAudio.play('tap');
    showToast(state.muted ? '音效已关闭' : '音效已开启');
  }

  function hideCoach() {
    if (els.coach) els.coach.classList.add('hide');
    if (els.hint) els.hint.classList.add('hide');
    if (state && !state.guideSeen) {
      state.guideSeen = true;
      saveState();
    }
  }

  function positionStage() {
    var S = global.NuonuoScene;
    if (!S || typeof S.getBlobCenter !== 'function') return;
    var c = S.getBlobCenter();
    if (!c || !c.r) return;
    if (els.bubble) {
      els.bubble.style.left = Math.round(c.x) + 'px';
      els.bubble.style.top = Math.round(c.y - c.r * 0.94 - 8) + 'px';
    }
    if (els.coach) {
      els.coach.style.left = Math.round(c.x) + 'px';
      els.coach.style.top = Math.round(c.y - c.r * 0.94 - 8) + 'px';
    }
  }

  /* ---------- 动作结果统一处理 ---------- */

  function playActionSound(action, face) {
    var A = global.NuonuoAudio;
    if (!A) return;
    if (action === 'pout' || face === 'pout') { A.play('pout'); return; }
    if (action === 'squish' || action === 'pull' || action === 'pet' || action === 'poke') A.play(action);
    else if (action === 'feed') A.play('feed');
    else if (action === 'dress') A.play('dress');
  }

  function showLevelUp(levelEvents) {
    var last = levelEvents[levelEvents.length - 1];
    var levelName = D.LEVEL_NAMES[last.level - 1] || '';
    if (els.levelupLevel) els.levelupLevel.textContent = '第' + last.level + '级';
    if (els.levelupName) els.levelupName.textContent = levelName;
    var accNames = [];
    for (var i = 0; i < levelEvents.length; i++) {
      var aid = levelEvents[i].accessory;
      if (aid) {
        var a = Core.accessoryById(aid);
        if (a && accNames.indexOf(a.name) === -1) accNames.push(a.name);
      }
    }
    if (els.levelupUnlock) {
      els.levelupUnlock.textContent = accNames.length ? ('解锁新饰品：' + accNames.join('、')) : '糯糯和你更亲密啦';
    }
    showScreen('screen-levelup');
  }

  function processResult(res, detail) {
    detail = detail || {};
    if (!res) return res;
    var S = global.NuonuoScene;
    if (!res.ok) {
      if (res.blocked) {
        if (res.action === 'feed') {
          setBubble(pickLine('feedFull', state.stats.feed + state.fullness.count + 1), 2300);
          if (S) S.react('feedFull');
        } else if (res.action === 'dress') {
          var acc = Core.accessoryById(detail.accessoryId);
          if (acc) showToast('亲密等级达到第' + acc.level + '级就能解锁' + acc.name + '啦');
        }
      }
      return res;
    }

    if (res.action === 'idle') {
      setBubble(pickLine('idle', state.stats.pet + 1), 2600);
      renderHud();
      saveState();
      return res;
    }

    var face = res.face || 'calm';
    if (S) S.setExpression(face, face === 'sleepy' ? 0 : 1800);

    if (res.action === 'feed') {
      var food = Core.foodById(detail.foodId);
      setBubble(food ? food.line : pickLine('feed', res.count), 2400);
    } else if (res.action === 'dress') {
      setBubble(pickLine('dress', res.count), 2300);
    } else if (res.action === 'poke' && face === 'pout') {
      setBubble(pickLine('pout', res.count), 2400);
    } else {
      setBubble(pickLine(res.action, res.count), 2300);
    }

    if (S) {
      if (res.action === 'poke' && face === 'pout') S.react('pout', detail);
      else S.react(res.action, { count: res.count, x: detail.x, y: detail.y });
      if (res.action === 'dress' && state.accessory) S.setAccessory(state.accessory);
      if (res.action === 'feed') S.triggerFeeding(detail.foodId);
    }
    playActionSound(res.action, face);

    var unlockedNames = [];
    var levelEvents = [];
    var taskDone = false;
    for (var i = 0; i < res.events.length; i++) {
      var ev = res.events[i];
      if (ev.type === 'unlock') {
        var ex = Core.expressionById(ev.id);
        if (ex && unlockedNames.indexOf(ex.name) === -1) unlockedNames.push(ex.name);
      } else if (ev.type === 'levelup') {
        levelEvents.push(ev);
      } else if (ev.type === 'taskDone') {
        taskDone = true;
      }
    }

    renderHud();
    saveState();
    hideCoach();

    if (levelEvents.length) {
      if (S) S.react('levelup');
      global.NuonuoAudio.play('levelup');
      showLevelUp(levelEvents);
    } else if (unlockedNames.length) {
      showToast('解锁新表情：' + unlockedNames.join('、'));
      global.NuonuoAudio.play('unlock');
    }

    if (taskDone) {
      if (S) {
        S.setExpression('cozy', 2400);
        S.react('taskDone');
      }
      setBubble(pickLine('taskDone', 1), 2800);
      global.NuonuoAudio.play('taskDone');
      showToast('今日小任务完成！亲密值加十');
    }
    return res;
  }

  function onSceneAction(type, detail) {
    var d = detail || {};
    var res = Core.recordAction(state, type, d, Core.todayKey());
    return processResult(res, d);
  }

  /* ---------- 喂食弹层 ---------- */

  function renderFeed() {
    if (!els.feedGrid) return;
    var grid = els.feedGrid;
    while (grid.firstChild) grid.removeChild(grid.firstChild);
    var key = Core.todayKey();
    var count = (state.fullness && state.fullness.date === key) ? state.fullness.count : 0;
    var isFull = count >= D.FULLNESS_MAX;
    var left = Math.max(0, D.FULLNESS_MAX - count);
    if (els.feedStatus) {
      els.feedStatus.textContent = isFull
        ? '糯糯今天吃饱啦，明天再来喂它吧。'
        : ('今天还能喂 ' + left + ' 口，每喂一口亲密值加四');
    }
    for (var i = 0; i < D.FOODS.length; i++) {
      (function (food) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'food-card' + (isFull ? ' is-disabled' : '');
        btn.setAttribute('data-food', food.id);
        btn.setAttribute('aria-label', '喂糯糯吃' + food.name);
        if (isFull) btn.disabled = true;
        var cv = document.createElement('canvas');
        cv.className = 'food-art';
        cv.width = 92;
        cv.height = 92;
        var c2 = cv.getContext('2d');
        if (c2) {
          c2.setTransform(2, 0, 0, 2, 0, 0);
          if (global.NuonuoScene && global.NuonuoScene.drawFoodIcon) {
            global.NuonuoScene.drawFoodIcon(c2, food.id, 23, 23, 40);
          }
        }
        var nm = document.createElement('span');
        nm.className = 'food-name';
        nm.textContent = food.name;
        var tg = document.createElement('span');
        tg.className = 'food-tag';
        tg.textContent = food.tag;
        btn.appendChild(cv);
        btn.appendChild(nm);
        btn.appendChild(tg);
        btn.addEventListener('click', function () { onFoodPick(food.id); });
        grid.appendChild(btn);
      })(D.FOODS[i]);
    }
  }

  function onFoodPick(foodId) {
    var res = Core.recordAction(state, 'feed', { foodId: foodId }, Core.todayKey());
    if (res.ok) {
      hideScreens();
      processResult(res, { foodId: foodId });
    } else {
      renderFeed();
      processResult(res, { foodId: foodId });
    }
  }

  function openFeed() {
    renderFeed();
    showScreen('screen-feed');
  }

  /* ---------- 装扮弹层 ---------- */

  function renderDress() {
    if (!els.dressGrid) return;
    var grid = els.dressGrid;
    while (grid.firstChild) grid.removeChild(grid.firstChild);
    for (var i = 0; i < D.ACCESSORIES.length; i++) {
      (function (acc) {
        var unlocked = state.unlockedAccessories.indexOf(acc.id) !== -1;
        var current = state.accessory === acc.id;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dress-card' + (current ? ' is-current' : '') + (unlocked ? '' : ' is-locked');
        btn.setAttribute('data-accessory', acc.id);
        var stateText = current ? '佩戴中' : (unlocked ? '点击佩戴' : '第' + acc.level + '级解锁');
        btn.setAttribute('aria-label', acc.name + '，' + stateText);
        var cv = document.createElement('canvas');
        cv.className = 'dress-art';
        cv.width = 320;
        cv.height = 320;
        var c2 = cv.getContext('2d');
        if (c2 && global.NuonuoScene && global.NuonuoScene.drawPortrait) {
          global.NuonuoScene.drawPortrait(c2, 0, 0, 320, { accessory: acc.id, expression: current ? 'happy' : 'calm' });
        }
        var nm = document.createElement('span');
        nm.className = 'dress-name';
        nm.textContent = acc.name;
        var st = document.createElement('span');
        st.className = 'dress-state';
        st.textContent = stateText;
        btn.appendChild(cv);
        btn.appendChild(nm);
        btn.appendChild(st);
        btn.addEventListener('click', function () {
          if (!unlocked) {
            showToast('亲密等级达到第' + acc.level + '级就能解锁' + acc.name + '啦');
            global.NuonuoAudio.play('tap');
            return;
          }
          onDressPick(acc.id);
        });
        grid.appendChild(btn);
      })(D.ACCESSORIES[i]);
    }
  }

  function onDressPick(accId) {
    if (state.accessory === accId) {
      showToast('已经穿着它啦');
      return;
    }
    var res = Core.recordAction(state, 'dress', { accessoryId: accId }, Core.todayKey());
    if (res.ok) {
      hideScreens();
      processResult(res, { accessoryId: accId });
    } else {
      processResult(res, { accessoryId: accId });
    }
  }

  function openDress() {
    renderDress();
    showScreen('screen-dress');
  }

  /* ---------- 软团手账：优先交给扩展模块，否则显示占位 ---------- */

  function openCollection() {
    if (global.NuonuoCollection && typeof global.NuonuoCollection.open === 'function') {
      hideScreens();
      global.NuonuoCollection.open();
      return;
    }
    showScreen('screen-collection-stub');
  }

  /* ---------- 分享与欢迎横幅 ---------- */

  function onShareOpen(q) {
    if (!els.shareBanner) return;
    els.shareBanner.textContent = pickLine('shareWelcome', 1);
    els.shareBanner.classList.add('show');
    if (bannerTimer) global.clearTimeout(bannerTimer);
    bannerTimer = global.setTimeout(function () {
      els.shareBanner.classList.remove('show');
    }, 5200);
    if (global.NuonuoScene) global.NuonuoScene.react('welcome');
    if (global.NuonuoAudio) global.NuonuoAudio.play('unlock');
  }

  /* ---------- 事件绑定 ---------- */

  function bind() {
    if (bound) return;
    bound = true;

    var actions = document.querySelectorAll('[data-action]');
    for (var i = 0; i < actions.length; i++) {
      (function (btn) {
        var act = btn.getAttribute('data-action');
        btn.addEventListener('click', function () {
          if (global.NuonuoAudio) global.NuonuoAudio.play('tap');
          if (act === 'open-feed') openFeed();
          else if (act === 'open-dress') openDress();
          else if (act === 'open-collection') openCollection();
          else if (act === 'open-help') showScreen('screen-help');
          else if (act === 'share-app') global.NuonuoPlatform.share();
          else if (act === 'toggle-sound') toggleSound();
        });
      })(actions[i]);
    }

    var closes = document.querySelectorAll('[data-close]');
    for (var j = 0; j < closes.length; j++) {
      closes[j].addEventListener('click', function () {
        if (global.NuonuoAudio) global.NuonuoAudio.play('tap');
        hideScreens();
      });
    }

    var screens = document.querySelectorAll('.screen');
    for (var k = 0; k < screens.length; k++) {
      (function (sc) {
        sc.addEventListener('click', function (e) {
          if (e.target === sc) hideScreens();
        });
      })(screens[k]);
    }

    if (els.levelupDress) {
      els.levelupDress.addEventListener('click', function () {
        if (global.NuonuoAudio) global.NuonuoAudio.play('tap');
        hideScreens();
        openDress();
      });
    }
    if (els.levelupOk) {
      els.levelupOk.addEventListener('click', function () {
        if (global.NuonuoAudio) global.NuonuoAudio.play('tap');
        hideScreens();
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') hideScreens();
    });
  }

  /* ---------- 初始化 ---------- */

  UI.init = function (stateArg, opts) {
    state = stateArg;
    saveState = (opts && opts.save) || function () {};
    els = {
      toast: $('toast'),
      bubble: $('bubble'),
      hint: $('hint'),
      coach: $('coach'),
      shareBanner: $('share-banner'),
      levelDot: $('level-dot'),
      levelName: $('level-name'),
      expFill: $('exp-fill'),
      expText: $('exp-text'),
      dailyLine: $('daily-line'),
      taskText: $('task-text'),
      feedGrid: $('feed-grid'),
      feedStatus: $('feed-status'),
      dressGrid: $('dress-grid'),
      noticeTitle: $('notice-title'),
      noticeBody: $('notice-body'),
      noticeOk: $('notice-ok'),
      levelupLevel: $('levelup-level'),
      levelupName: $('levelup-name'),
      levelupUnlock: $('levelup-unlock'),
      levelupDress: $('levelup-dress'),
      levelupOk: $('levelup-ok'),
      btnSound: $('btn-sound')
    };
    var dockIcons = document.querySelectorAll('canvas.dock-icon');
    for (var i = 0; i < dockIcons.length; i++) {
      drawDockIcon(dockIcons[i], dockIcons[i].getAttribute('data-icon'));
    }
    bind();
    renderHud();
    updateSoundIcon();
    if (state.guideSeen) {
      if (els.coach) els.coach.classList.add('hide');
      if (els.hint) els.hint.classList.add('hide');
    }
  };

  UI.onSceneAction = onSceneAction;
  UI.processResult = processResult;
  UI.renderHud = renderHud;
  UI.positionStage = positionStage;
  UI.showToast = showToast;
  UI.toast = showToast;
  UI.showScreen = showScreen;
  UI.hideScreens = hideScreens;
  UI.showNotice = showNotice;
  UI.onShareOpen = onShareOpen;
  UI.openFeed = openFeed;
  UI.openDress = openDress;
  UI.openCollection = openCollection;
  UI.setBubble = setBubble;

  global.NuonuoUI = UI;
})(typeof window !== 'undefined' ? window : globalThis);