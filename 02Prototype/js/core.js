/* 捏捏糯糯 · 纯逻辑层（不依赖 DOM，可在 Node 中单测） */
(function (global) {
  'use strict';

  var D = global.NuonuoData;
  if (!D && typeof require === 'function') {
    D = require('./data.js');
  }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function dateKeyFromDate(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function todayKey() { return dateKeyFromDate(new Date()); }

  function isDateKey(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s); }

  function hashSeed(str) {
    var h = 2166136261;
    var s = String(str);
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function expressionById(id) {
    for (var i = 0; i < D.EXPRESSIONS.length; i++) if (D.EXPRESSIONS[i].id === id) return D.EXPRESSIONS[i];
    return null;
  }

  function accessoryById(id) {
    for (var i = 0; i < D.ACCESSORIES.length; i++) if (D.ACCESSORIES[i].id === id) return D.ACCESSORIES[i];
    return null;
  }

  function foodById(id) {
    for (var i = 0; i < D.FOODS.length; i++) if (D.FOODS[i].id === id) return D.FOODS[i];
    return null;
  }

  function taskByKey(key) {
    for (var i = 0; i < D.DAILY_TASKS.length; i++) if (D.DAILY_TASKS[i].key === key) return D.DAILY_TASKS[i];
    return null;
  }

  function getDaily(dateKey) {
    var key = isDateKey(dateKey) ? dateKey : todayKey();
    var h1 = hashSeed('line:' + key);
    var h2 = hashSeed('task:' + key);
    var line = D.DAILY_LINES[h1 % D.DAILY_LINES.length];
    var task = D.DAILY_TASKS[h2 % D.DAILY_TASKS.length];
    return {
      date: key,
      line: line,
      taskKey: task.key,
      taskText: task.text,
      taskAction: task.action,
      taskTarget: task.target
    };
  }

  function levelInfo(exp) {
    var e = Math.max(0, Math.floor(Number(exp) || 0));
    var lv = 1;
    for (var i = 0; i < D.LEVELS.length; i++) {
      if (e >= D.LEVELS[i]) lv = i + 1;
    }
    var curBase = D.LEVELS[lv - 1];
    var nextBase = lv < D.LEVELS.length ? D.LEVELS[lv] : null;
    return {
      level: lv,
      name: D.LEVEL_NAMES[lv - 1],
      exp: e,
      curBase: curBase,
      nextBase: nextBase,
      cur: e - curBase,
      need: nextBase === null ? 0 : nextBase - curBase,
      progress: nextBase === null ? 1 : (e - curBase) / (nextBase - curBase),
      isMax: nextBase === null
    };
  }

  function accessoriesForLevel(level) {
    var out = [];
    for (var i = 0; i < D.ACCESSORIES.length; i++) {
      if (D.ACCESSORIES[i].level <= level) out.push(D.ACCESSORIES[i].id);
    }
    return out;
  }

  function newState(dateKey) {
    var key = isDateKey(dateKey) ? dateKey : todayKey();
    var daily = getDaily(key);
    return {
      version: D.STATE_VERSION,
      exp: 0,
      accessory: 'sprout',
      unlockedAccessories: ['sprout'],
      atlas: { expressions: ['calm'] },
      stats: { squish: 0, pull: 0, pet: 0, poke: 0, feed: 0, dress: 0 },
      daily: { date: key, taskKey: daily.taskKey, progress: 0, done: false },
      fullness: { date: key, count: 0 },
      visitedDates: [key],
      history: [{ date: key, line: daily.line, accessory: 'sprout', level: 1 }],
      comboPoke: 0,
      comboPokeAt: 0,
      muted: false,
      guideSeen: false
    };
  }

  function normalizeState(raw, dateKey) {
    var key = isDateKey(dateKey) ? dateKey : todayKey();
    if (typeof raw === 'string') {
      try { raw = JSON.parse(raw); } catch (e) { raw = null; }
    }
    var out = newState(key);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;

    out.exp = Math.max(0, Math.floor(Number(raw.exp) || 0));

    var exps = [];
    if (raw.atlas && Array.isArray(raw.atlas.expressions)) {
      for (var i = 0; i < raw.atlas.expressions.length; i++) {
        var eid = raw.atlas.expressions[i];
        if (expressionById(eid) && exps.indexOf(eid) === -1) exps.push(eid);
      }
    }
    if (exps.indexOf('calm') === -1) exps.unshift('calm');
    out.atlas = { expressions: exps };

    if (raw.stats && typeof raw.stats === 'object') {
      var keys = ['squish', 'pull', 'pet', 'poke', 'feed', 'dress'];
      for (var k = 0; k < keys.length; k++) {
        out.stats[keys[k]] = Math.max(0, Math.floor(Number(raw.stats[keys[k]]) || 0));
      }
    }

    if (raw.daily && typeof raw.daily === 'object' && isDateKey(raw.daily.date)) {
      var dDaily = getDaily(raw.daily.date);
      var tk = taskByKey(raw.daily.taskKey) ? raw.daily.taskKey : dDaily.taskKey;
      var tt = taskByKey(tk);
      var prog = Math.max(0, Math.floor(Number(raw.daily.progress) || 0));
      if (prog > tt.target) prog = tt.target;
      out.daily = { date: raw.daily.date, taskKey: tk, progress: prog, done: raw.daily.done === true };
    }

    if (raw.fullness && typeof raw.fullness === 'object' && isDateKey(raw.fullness.date)) {
      var cnt = Math.max(0, Math.floor(Number(raw.fullness.count) || 0));
      out.fullness = { date: raw.fullness.date, count: Math.min(D.FULLNESS_MAX, cnt) };
    }

    var vis = [];
    if (Array.isArray(raw.visitedDates)) {
      for (var v = 0; v < raw.visitedDates.length; v++) {
        var vd = raw.visitedDates[v];
        if (isDateKey(vd) && vis.indexOf(vd) === -1) vis.push(vd);
      }
    }
    if (!vis.length) vis = [key];
    vis.sort();
    out.visitedDates = vis;

    var unlocked = ['sprout'];
    if (Array.isArray(raw.unlockedAccessories)) {
      for (var u = 0; u < raw.unlockedAccessories.length; u++) {
        var aid = raw.unlockedAccessories[u];
        if (accessoryById(aid) && unlocked.indexOf(aid) === -1) unlocked.push(aid);
      }
    }
    var byLevel = accessoriesForLevel(levelInfo(out.exp).level);
    for (var b = 0; b < byLevel.length; b++) {
      if (unlocked.indexOf(byLevel[b]) === -1) unlocked.push(byLevel[b]);
    }
    out.unlockedAccessories = unlocked;

    out.accessory = accessoryById(raw.accessory) ? raw.accessory : 'sprout';
    if (out.unlockedAccessories.indexOf(out.accessory) === -1) out.accessory = 'sprout';

    var hist = [];
    if (Array.isArray(raw.history)) {
      var seen = {};
      for (var h = 0; h < raw.history.length; h++) {
        var item = raw.history[h];
        if (!item || !isDateKey(item.date)) continue;
        if (seen[item.date]) continue;
        seen[item.date] = true;
        hist.push({
          date: item.date,
          line: typeof item.line === 'string' && item.line ? item.line : getDaily(item.date).line,
          accessory: accessoryById(item.accessory) ? item.accessory : 'sprout',
          level: Math.min(D.LEVELS.length, Math.max(1, Math.floor(Number(item.level) || 1)))
        });
      }
    }
    if (!hist.length) {
      hist.push({ date: key, line: getDaily(key).line, accessory: out.accessory, level: levelInfo(out.exp).level });
    }
    hist.sort(function (a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
    if (hist.length > 14) hist = hist.slice(hist.length - 14);
    out.history = hist;

    out.comboPoke = Math.max(0, Math.floor(Number(raw.comboPoke) || 0));
    out.comboPokeAt = Math.max(0, Number(raw.comboPokeAt) || 0);
    out.muted = raw.muted === true;
    out.guideSeen = raw.guideSeen === true;
    out.version = D.STATE_VERSION;
    return out;
  }

  function updateTodayHistory(state, dateKey) {
    var info = levelInfo(state.exp);
    var daily = getDaily(dateKey);
    var found = null;
    for (var i = 0; i < state.history.length; i++) {
      if (state.history[i].date === dateKey) { found = state.history[i]; break; }
    }
    if (!found) {
      found = { date: dateKey, line: daily.line, accessory: state.accessory, level: info.level };
      state.history.push(found);
    }
    found.line = daily.line;
    found.accessory = state.accessory;
    found.level = info.level;
    state.history.sort(function (a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
    if (state.history.length > 14) state.history = state.history.slice(state.history.length - 14);
  }

  function ensureDaily(state, dateKey) {
    var key = isDateKey(dateKey) ? dateKey : todayKey();
    var events = [];
    if (!Array.isArray(state.visitedDates)) state.visitedDates = [];
    if (state.visitedDates.indexOf(key) === -1) {
      state.visitedDates.push(key);
      state.visitedDates.sort();
    }
    if (!state.daily || state.daily.date !== key) {
      state.daily = { date: key, taskKey: getDaily(key).taskKey, progress: 0, done: false };
      events.push({ type: 'newDay' });
    }
    if (!state.fullness || state.fullness.date !== key) {
      state.fullness = { date: key, count: 0 };
    }
    if (!Array.isArray(state.history)) state.history = [];
    var hasToday = false;
    for (var i = 0; i < state.history.length; i++) if (state.history[i].date === key) hasToday = true;
    if (!hasToday) {
      state.history.push({ date: key, line: getDaily(key).line, accessory: state.accessory, level: levelInfo(state.exp).level });
      state.history.sort(function (a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
      if (state.history.length > 14) state.history = state.history.slice(state.history.length - 14);
    }
    return events;
  }

  function unlockExpression(state, id) {
    var ex = expressionById(id);
    if (!ex) return false;
    if (state.atlas.expressions.indexOf(id) !== -1) return false;
    state.atlas.expressions.push(id);
    state.exp += 2;
    return true;
  }

  function unlockEvent(state, id) {
    var ok = unlockExpression(state, id);
    return ok ? { type: 'unlock', id: id } : null;
  }

  function recordAction(state, type, detail, dateKey) {
    detail = detail || {};
    var key = isDateKey(dateKey) ? dateKey : todayKey();
    var now = typeof detail.now === 'number' ? detail.now : Date.now();
    ensureDaily(state, key);

    var events = [];
    var prevLevel = levelInfo(state.exp).level;
    var face = 'calm';
    var extraExp = 0;
    var blocked = false;
    var ok = false;

    if (type === 'squish') {
      state.stats.squish += 1;
      extraExp += 1;
      face = 'squish';
      events.push(unlockEvent(state, 'squish'));
      ok = true;
    } else if (type === 'pull') {
      state.stats.pull += 1;
      extraExp += 2;
      face = 'stretch';
      events.push(unlockEvent(state, 'stretch'));
      ok = true;
    } else if (type === 'pet') {
      state.stats.pet += 1;
      extraExp += 1;
      face = (state.stats.pet >= 5 && state.stats.pet % 4 !== 0) ? 'shy' : 'happy';
      events.push(unlockEvent(state, 'happy'));
      if (state.stats.pet >= 5) events.push(unlockEvent(state, 'shy'));
      ok = true;
    } else if (type === 'poke') {
      if (now - state.comboPokeAt <= D.POKE_WINDOW_MS) state.comboPoke += 1;
      else state.comboPoke = 1;
      state.comboPokeAt = now;
      state.stats.poke += 1;
      extraExp += 1;
      face = 'surprised';
      events.push(unlockEvent(state, 'surprised'));
      if (state.comboPoke >= D.POKE_COMBO) {
        face = 'pout';
        events.push(unlockEvent(state, 'pout'));
      }
      ok = true;
    } else if (type === 'feed') {
      if (!state.fullness || state.fullness.date !== key) state.fullness = { date: key, count: 0 };
      var food = foodById(detail.foodId) || D.FOODS[0];
      if (state.fullness.count >= D.FULLNESS_MAX) {
        events.push({ type: 'full' });
        blocked = true;
      } else {
        state.fullness.count += 1;
        state.stats.feed += 1;
        extraExp += 4;
        face = food.face;
        events.push(unlockEvent(state, 'yum'));
        events.push({ type: 'fed', foodId: food.id });
        if (state.fullness.count >= D.FULLNESS_MAX) {
          events.push(unlockEvent(state, 'stuffed'));
          face = 'stuffed';
        }
        ok = true;
      }
    } else if (type === 'dress') {
      var acc = accessoryById(detail.accessoryId);
      if (!acc || state.unlockedAccessories.indexOf(acc.id) === -1) {
        events.push({ type: 'dressLocked', accessoryId: detail.accessoryId || '' });
        blocked = true;
      } else {
        state.accessory = acc.id;
        state.stats.dress += 1;
        extraExp += 3;
        face = 'sparkle';
        events.push(unlockEvent(state, 'sparkle'));
        events.push({ type: 'dressed', accessoryId: acc.id });
        ok = true;
      }
    } else if (type === 'idle') {
      face = 'sleepy';
      extraExp += 1;
      events.push(unlockEvent(state, 'sleepy'));
      ok = true;
    } else {
      blocked = true;
      events.push({ type: 'invalid' });
    }

    if (type !== 'poke') {
      state.comboPoke = 0;
      state.comboPokeAt = 0;
    }

    if (ok) {
      state.exp += extraExp;
      var daily = getDaily(key);
      if (!state.daily.done && daily.taskAction === type) {
        state.daily.progress = Math.min(daily.taskTarget, state.daily.progress + 1);
        events.push({ type: 'taskProgress' });
        if (state.daily.progress >= daily.taskTarget) {
          state.daily.done = true;
          state.exp += 10;
          events.push(unlockEvent(state, 'cozy'));
          events.push({ type: 'taskDone' });
        }
      }
      var newLevel = levelInfo(state.exp).level;
      if (newLevel > prevLevel) {
        for (var lv = prevLevel + 1; lv <= newLevel; lv++) {
          var accForLevel = null;
          for (var a = 0; a < D.ACCESSORIES.length; a++) {
            if (D.ACCESSORIES[a].level === lv) accForLevel = D.ACCESSORIES[a];
          }
          if (accForLevel && state.unlockedAccessories.indexOf(accForLevel.id) === -1) {
            state.unlockedAccessories.push(accForLevel.id);
          }
          events.push({ type: 'levelup', level: lv, accessory: accForLevel ? accForLevel.id : null });
        }
      }
      updateTodayHistory(state, key);
    }

    var clean = [];
    for (var i = 0; i < events.length; i++) if (events[i]) clean.push(events[i]);

    var count = state.stats.squish;
    if (type === 'pet') count = state.stats.pet;
    else if (type === 'pull') count = state.stats.pull;
    else if (type === 'poke') count = state.stats.poke;
    else if (type === 'feed') count = state.stats.feed;
    else if (type === 'dress') count = state.stats.dress;

    return {
      ok: ok,
      blocked: blocked,
      action: type,
      face: face,
      events: clean,
      count: count,
      comboPoke: state.comboPoke
    };
  }

  function dateToUTC(key) {
    var p = String(key).split('-');
    return Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  function addDays(dateKey, n) {
    var d = new Date(dateToUTC(dateKey) + n * 86400000);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }

  function streak(state, dateKey) {
    var set = {};
    for (var i = 0; i < state.visitedDates.length; i++) set[state.visitedDates[i]] = true;
    var count = 0;
    var cur = dateKey;
    while (set[cur]) {
      count++;
      cur = addDays(cur, -1);
      if (count > 400) break;
    }
    return count;
  }

  function formatDateCN(dateKey) {
    var p = String(dateKey).split('-');
    if (p.length !== 3) return '';
    var d = new Date(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2])));
    var week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getUTCDay()];
    return Number(p[1]) + '月' + Number(p[2]) + '日 ' + week;
  }

  function shareQuery(state, dateKey) {
    var key = isDateKey(dateKey) ? dateKey : todayKey();
    var info = levelInfo(state.exp);
    return 'from=share&lv=' + info.level + '&acc=' + encodeURIComponent(state.accessory) + '&d=' + key.replace(/-/g, '');
  }

  function parseQuery(raw) {
    var out = {};
    if (!raw) return out;
    if (typeof raw === 'object') {
      for (var k in raw) {
        if (Object.prototype.hasOwnProperty.call(raw, k)) out[String(k)] = String(raw[k]);
      }
      return out;
    }
    var clean = String(raw).replace(/^\?/, '');
    var parts = clean.split('&');
    for (var i = 0; i < parts.length; i++) {
      if (!parts[i]) continue;
      var eq = parts[i].indexOf('=');
      var name;
      var value;
      if (eq === -1) { name = parts[i]; value = ''; }
      else { name = parts[i].slice(0, eq); value = parts[i].slice(eq + 1); }
      try { name = decodeURIComponent(name); } catch (e1) { /* keep raw */ }
      try { value = decodeURIComponent(value); } catch (e2) { /* keep raw */ }
      out[name] = value;
    }
    return out;
  }

  var api = {
    pad2: pad2,
    dateKeyFromDate: dateKeyFromDate,
    todayKey: todayKey,
    isDateKey: isDateKey,
    hashSeed: hashSeed,
    expressionById: expressionById,
    accessoryById: accessoryById,
    foodById: foodById,
    taskByKey: taskByKey,
    getDaily: getDaily,
    levelInfo: levelInfo,
    accessoriesForLevel: accessoriesForLevel,
    newState: newState,
    normalizeState: normalizeState,
    ensureDaily: ensureDaily,
    unlockExpression: unlockExpression,
    recordAction: recordAction,
    addDays: addDays,
    streak: streak,
    formatDateCN: formatDateCN,
    shareQuery: shareQuery,
    parseQuery: parseQuery
  };

  global.NuonuoCore = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);