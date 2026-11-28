/* Armory Forge - synthesized UI audio (no audio files; all generated live) */
(function () {
  'use strict';
  var ctx = null, master = null, amb = null;
  var cfg = { sfx: true, amb: true };

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    return true;
  }

  function tone(freq, dur, type, vol, when, slideTo) {
    if (!cfg.sfx || !ensure()) return;
    var t = ctx.currentTime + (when || 0);
    var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    f.type = 'highpass'; f.frequency.value = 300;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, freq) {
    if (!cfg.sfx || !ensure()) return;
    var len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq || 2400; f.Q.value = 0.8;
    g.gain.value = vol || 0.08;
    s.connect(f); f.connect(g); g.connect(master); s.start();
  }

  var SFX = {
    move: function () { tone(1650, 0.05, 'sine', 0.06); },
    select: function () { tone(880, 0.07, 'triangle', 0.12); tone(1320, 0.09, 'sine', 0.08, 0.035); },
    back: function () { tone(700, 0.09, 'triangle', 0.1, 0, 420); },
    equip: function () { noise(0.12, 0.06, 3200); tone(520, 0.12, 'square', 0.035, 0, 980); tone(1560, 0.08, 'sine', 0.06, 0.06); },
    save: function () { tone(660, 0.12, 'triangle', 0.1); tone(990, 0.12, 'triangle', 0.1, 0.09); tone(1320, 0.22, 'sine', 0.09, 0.18); },
    start: function () { noise(0.5, 0.05, 900); tone(220, 0.6, 'sawtooth', 0.04, 0, 440); tone(880, 0.4, 'sine', 0.08, 0.25); },
    error: function () { tone(220, 0.14, 'square', 0.05); tone(180, 0.18, 'square', 0.05, 0.1); }
  };

  // Ambient: a slow, original evolving pad (detuned low fifths through a sweeping low-pass)
  function startAmbient() {
    if (!cfg.amb || amb || !ensure()) return;
    var g = ctx.createGain(); g.gain.value = 0;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.Q.value = 2;
    var lfo = ctx.createOscillator(), lfoG = ctx.createGain();
    lfo.frequency.value = 0.05; lfoG.gain.value = 260; lfo.connect(lfoG); lfoG.connect(lp.frequency); lfo.start();
    var oscs = [];
    [[55, -6], [55, 7], [82.4, -4], [82.4, 5], [110, 0], [164.8, 3]].forEach(function (p) {
      var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = p[0]; o.detune.value = p[1];
      var og = ctx.createGain(); og.gain.value = p[0] > 100 ? 0.05 : 0.09;
      o.connect(og); og.connect(lp); o.start(); oscs.push(o);
    });
    lp.connect(g); g.connect(master);
    g.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 4);
    amb = { g: g, oscs: oscs, lfo: lfo };
  }
  function stopAmbient() {
    if (!amb) return;
    var a = amb; amb = null;
    a.g.gain.cancelScheduledValues(ctx.currentTime);
    a.g.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    setTimeout(function () { a.oscs.forEach(function (o) { o.stop(); }); a.lfo.stop(); }, 2000);
  }

  window.AUDIO = {
    play: function (n) { if (SFX[n]) SFX[n](); },
    unlock: ensure,
    setSfx: function (on) { cfg.sfx = on; },
    setAmb: function (on) { cfg.amb = on; if (on) startAmbient(); else stopAmbient(); },
    startAmbient: startAmbient, stopAmbient: stopAmbient,
    suspend: function () { if (ctx) ctx.suspend(); },
    resume: function () { if (ctx) ctx.resume(); }
  };
})();
