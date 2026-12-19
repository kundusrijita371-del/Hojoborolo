/* =====================================================================
   THE IMPOSTER — Retro Chiptune Web Audio Synthesizer
   Zero external audio assets required; respects mute state.
   ===================================================================== */

window.ImposterApp = window.ImposterApp || {};

(function (App) {
  'use strict';

  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type = 'square', gainVal = 0.06, delay = 0, slideTo = null) {
    const audio = ensureContext();
    if (!audio) return;
    const t = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + duration);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(gainVal, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  const SFX = {
    setMuted(val) {
      muted = !!val;
    },
    isMuted() {
      return muted;
    },
    play(name) {
      if (muted) return;
      switch (name) {
        case 'click':
          tone(580, 0.055, 'square', 0.035, 0, 420);
          break;
        case 'hover':
          tone(760, 0.03, 'triangle', 0.015);
          break;
        case 'start':
          tone(330, 0.09, 'square', 0.055, 0);
          tone(440, 0.09, 'square', 0.055, 0.08);
          tone(554, 0.09, 'square', 0.055, 0.16);
          tone(660, 0.18, 'square', 0.06, 0.24);
          tone(880, 0.26, 'triangle', 0.07, 0.34);
          break;
        case 'complete':
          tone(523, 0.09, 'square', 0.05, 0);
          tone(659, 0.09, 'square', 0.05, 0.08);
          tone(784, 0.09, 'square', 0.05, 0.16);
          tone(1046, 0.28, 'triangle', 0.065, 0.24);
          break;
        case 'verify':
          tone(698, 0.08, 'triangle', 0.055, 0);
          tone(1046, 0.18, 'triangle', 0.06, 0.09);
          break;
        case 'reject':
          tone(220, 0.14, 'sawtooth', 0.05, 0, 150);
          tone(160, 0.22, 'sawtooth', 0.05, 0.13, 110);
          break;
        case 'chaos':
          tone(620, 0.14, 'sawtooth', 0.055, 0, 380);
          tone(380, 0.14, 'sawtooth', 0.055, 0.14, 660);
          tone(660, 0.16, 'sawtooth', 0.055, 0.28, 320);
          break;
        case 'boss':
          tone(140, 0.25, 'sawtooth', 0.075, 0, 68);
          tone(120, 0.28, 'square', 0.06, 0.24, 52);
          tone(95, 0.45, 'sawtooth', 0.07, 0.48, 42);
          break;
        case 'scan':
          tone(920, 0.16, 'sine', 0.045, 0, 1480);
          tone(920, 0.16, 'sine', 0.045, 0.26, 1620);
          break;
        case 'reveal':
          // Dramatic detective chord
          tone(196, 0.22, 'sawtooth', 0.065, 0);
          tone(196, 0.22, 'sawtooth', 0.065, 0.24);
          tone(196, 0.22, 'sawtooth', 0.065, 0.48);
          tone(155.56, 0.72, 'sawtooth', 0.08, 0.72, 130);
          tone(233.08, 0.72, 'triangle', 0.06, 0.72);
          break;
        case 'coffee':
          tone(420, 0.06, 'sine', 0.04, 0, 680);
          tone(540, 0.07, 'sine', 0.04, 0.07, 860);
          break;
        case 'excuse':
          tone(300, 0.12, 'triangle', 0.05, 0, 560);
          tone(560, 0.14, 'triangle', 0.045, 0.11, 240);
          break;
        default:
          tone(480, 0.05, 'triangle', 0.03);
      }
    }
  };

  App.Audio = SFX;
})(window.ImposterApp);

