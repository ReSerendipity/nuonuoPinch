/* 捏捏糯糯 · 抖音互动空间开放能力（分享 / 启动参数）与低版本兼容 */
(function (global) {
  'use strict';

  var P = {};
  var hooks = {};
  var lastQuerySig = '';
  var Core = global.NuonuoCore;

  function isDouyinHost() {
    if (typeof tt !== 'undefined' && tt) return true;
    var ua = (typeof navigator !== 'undefined' && navigator && navigator.userAgent) ? navigator.userAgent : '';
    return /aweme|douyin|bytedancewebview|ttwebview|toutiaomicroapp/i.test(ua);
  }

  function canUseApi(apiName) {
    if (typeof tt === 'undefined' || !tt || typeof tt[apiName] !== 'function') return false;
    if (typeof tt.canIUse === 'function') {
      try {
        if (tt.canIUse(apiName) === false) return false;
      } catch (e) { /* 按函数存在性处理 */ }
    }
    return true;
  }

  function currentQuery() {
    try {
      if (global.NuonuoApp && global.NuonuoApp.getState) {
        return Core.shareQuery(global.NuonuoApp.getState(), Core.todayKey());
      }
    } catch (e) { /* ignore */ }
    return 'from=share';
  }

  function handleQuery(raw) {
    var q = Core.parseQuery(raw);
    if (!q || q.from !== 'share') return;
    var sig = 'from=share|' + (q.d || '') + '|' + (q.lv || '') + '|' + (q.acc || '');
    if (sig === lastQuerySig) return;
    lastQuerySig = sig;
    if (hooks.onShareOpen) hooks.onShareOpen(q);
  }

  function safeToast(msg) {
    if (hooks.onToast) hooks.onToast(msg);
  }

  function fallbackNotice() {
    if (hooks.onShareFallback) hooks.onShareFallback();
  }

  function previewNotice() {
    if (hooks.onSharePreview) hooks.onSharePreview();
  }

  P.isDouyinHost = isDouyinHost;
  P.canUseApi = canUseApi;

  P.init = function (options) {
    hooks = options || {};
    if (canUseApi('onShareAppMessage') && typeof tt.onShareAppMessage === 'function') {
      try {
        tt.onShareAppMessage(function (res) {
          var payload = {
            query: currentQuery(),
            success: function () { if (hooks.onShareSuccess) hooks.onShareSuccess(); },
            fail: function () { /* 用户取消或失败时静默 */ }
          };
          if (res && res.channel) payload.channel = res.channel;
          return payload;
        });
      } catch (e) { /* ignore */ }
    }
    if (canUseApi('getLaunchOptionsSync')) {
      try {
        var opt = tt.getLaunchOptionsSync();
        handleQuery(opt && opt.query);
      } catch (e2) { /* ignore */ }
    }
    if (canUseApi('onShow') && typeof tt.onShow === 'function') {
      try {
        tt.onShow(function (res) {
          if (res && res.query) handleQuery(res.query);
        });
      } catch (e3) { /* ignore */ }
    }
  };

  /* 必须在用户点击的同步调用栈内触发 */
  P.share = function () {
    var query = currentQuery();
    if (canUseApi('shareAppMessage')) {
      try {
        tt.shareAppMessage({
          query: query,
          success: function () {
            if (hooks.onShareSuccess) hooks.onShareSuccess();
          },
          fail: function (err) {
            var code = err && (err.errNo || err.errorCode);
            var msg = String((err && err.errMsg) || '');
            if (code === 10502 || /cancel/i.test(msg)) {
              safeToast('没关系，想分享时再点一次');
            } else if (code === 10301 || code === 21111) {
              fallbackNotice();
            } else if (code === 21102) {
              safeToast('请再轻点一次分享按钮');
            } else if (code === 10103) {
              safeToast('网络不太稳定，请稍后重试');
            } else {
              safeToast('暂时未能拉起分享，请稍后重试');
            }
          }
        });
      } catch (e) {
        previewNotice();
      }
      return true;
    }
    if (isDouyinHost()) fallbackNotice();
    else previewNotice();
    return false;
  };

  P._handleQueryForTest = handleQuery;
  global.NuonuoPlatform = P;
})(typeof window !== 'undefined' ? window : globalThis);