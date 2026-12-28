/* 捏捏糯糯 · 入口：读取存档、启动场景、接入界面与平台能力 */
(function (global) {
  'use strict';

  var booted = false;
  var state = null;
  var Core = global.NuonuoCore;
  var D = global.NuonuoData;

  function showFatal() {
    try {
      var div = document.createElement('div');
      div.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;background:#FFF6E8;color:#6A4636;font-size:17px;line-height:1.6;padding:24px;text-align:center;z-index:9999;';
      div.textContent = '哎呀，软团小屋打了个盹，请重新打开试试吧。';
      var body = document.body;
      while (body.firstChild) body.removeChild(body.firstChild);
      body.appendChild(div);
    } catch (e) { /* ignore */ }
  }

  function loadState() {
    var raw = null;
    try { raw = global.localStorage.getItem(D.STORAGE_KEY); } catch (e) { raw = null; }
    var key = Core.todayKey();
    var st = Core.normalizeState(raw, key);
    Core.ensureDaily(st, key);
    return st;
  }

  function saveState() {
    if (!state) return;
    try { global.localStorage.setItem(D.STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* 隐私模式或容量不足时忽略 */ }
  }

  function boot() {
    if (booted) return;
    booted = true;

    state = loadState();

    var firstGesture = function () {
      global.NuonuoAudio.init();
      global.removeEventListener('pointerdown', firstGesture, true);
      global.removeEventListener('keydown', firstGesture, true);
    };
    global.addEventListener('pointerdown', firstGesture, true);
    global.addEventListener('keydown', firstGesture, true);

    global.NuonuoAudio.setMuted(state.muted);

    global.NuonuoApp = {
      getState: function () { return state; },
      save: saveState,
      version: '1.0.0'
    };

    var ui = global.NuonuoUI;
    var scene = global.NuonuoScene;
    var canvas = document.getElementById('scene');

    ui.init(state, { save: saveState });

    scene.init(canvas, {
      onAction: function (type, detail) {
        ui.onSceneAction(type, detail);
      },
      onError: function (err) {
        if (global.console && global.console.error) global.console.error(err);
        showFatal();
      }
    });
    scene.setAccessory(state.accessory);
    ui.positionStage();
    global.addEventListener('resize', function () {
      ui.positionStage();
    });

    global.NuonuoPlatform.init({
      onToast: function (msg) { ui.showToast(msg); },
      onShareSuccess: function () { ui.showToast('分享成功，谢谢你把糯糯告诉朋友'); },
      onShareFallback: function () {
        ui.showNotice('当前抖音版本暂不支持直接分享', '更新到最新版抖音，就能把糯糯的卡片直接分享给朋友啦。也可以截图画面发给朋友看看。', '知道了');
      },
      onSharePreview: function () {
        ui.showNotice('分享给朋友', '现在是本地预览，可以把画面截图，或把这间软团小屋发给朋友一起体验。', '知道啦');
      },
      onShareOpen: function (q) { ui.onShareOpen(q); }
    });

    saveState();
  }

  function start() {
    try {
      boot();
    } catch (err) {
      if (global.console && global.console.error) global.console.error(err);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})(window);