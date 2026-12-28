/* 捏捏糯糯 · 轻量合成音效（无外部音频资源，首次手势后初始化） */
(function (global) {
  'use strict';

  var A = {};
  var ctx = null;
  var muted = false;
  var gestureReady = false;

  function getCtx() {
    if (ctx) return ctx;
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { ctx = null; }
    return ctx;
  }

  A.init = function () {
    gestureReady = true;
    var c = getCtx();
    if (c && c.state === 'suspended' && c.resume) {
      try { c.resume(); } catch (e) { /* ignore */ }
    }
  };

  A.setMuted = function (m) { muted = !!m; };
  A.isMuted = function () { return muted; };

  function tone(freq1, freq2, dur, type, vol, delay) {
    if (!gestureReady) return;
    var c = getCtx();
    if (!c || muted) return;
    if (c.state === 'suspended' && c.resume) {
      try { c.resume(); } catch (e) { /* ignore */ }
    }
    try {
      var t0 = c.currentTime + (delay || 0);
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq1, t0);
      if (freq2 && osc.frequency.exponentialRampToValueAtTime) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq2), t0 + dur);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol || 0.055, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    } catch (e2) { /* 忽略音频异常，不影响主流程 */ }
  }

  A.play = function (name) {
    if (muted) return;
    if (name === 'squish') {
      tone(520, 880, 0.12, 'sine', 0.06);
      tone(300, 180, 0.14, 'triangle', 0.04, 0.02);
    } else if (name === 'pull') {
      tone(240, 640, 0.18, 'sine', 0.055);
    } else if (name === 'poke') {
      tone(760, 1080, 0.07, 'triangle', 0.05);
    } else if (name === 'pet') {
      tone(660, 880, 0.14, 'sine', 0.045);
    } else if (name === 'pout') {
      tone(300, 220, 0.16, 'triangle', 0.055);
    } else if (name === 'feed') {
      tone(540, 760, 0.08, 'square', 0.022);
      tone(640, 900, 0.09, 'square', 0.022, 0.12);
    } else if (name === 'dress') {
      tone(523, 523, 0.1, 'sine', 0.05);
      tone(659, 659, 0.1, 'sine', 0.05, 0.09);
      tone(784, 784, 0.16, 'sine', 0.05, 0.18);
    } else if (name === 'unlock') {
      tone(784, 988, 0.12, 'sine', 0.045);
    } else if (name === 'taskDone') {
      tone(659, 659, 0.1, 'sine', 0.05);
      tone(880, 880, 0.14, 'sine', 0.05, 0.1);
    } else if (name === 'levelup') {
      tone(523, 523, 0.12, 'sine', 0.055);
      tone(659, 659, 0.12, 'sine', 0.055, 0.11);
      tone(784, 784, 0.12, 'sine', 0.055, 0.22);
      tone(1047, 1047, 0.24, 'sine', 0.055, 0.33);
    } else if (name === 'tap') {
      tone(620, 720, 0.05, 'sine', 0.035);
    }
  };

  global.NuonuoAudio = A;
})(typeof window !== 'undefined' ? window : globalThis);