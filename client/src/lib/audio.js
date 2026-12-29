// Single shared AudioContext manager — zero AudioContext leaks!
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false; // sound effects
    this.musicOn = true;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  _ensureCtx() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) this.ctx = new AudioCtx();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    this._ensureCtx();
    if (this.musicOn) this.startMusic();
  }

  setMusicOn(on) {
    this.musicOn = Boolean(on);
    if (this.musicOn) this.startMusic(); else this.stopMusic();
  }

  startMusic() {
    if (!this.musicOn || this.musicTimer) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    // Gentle original loop (hijaz-flavoured), low volume under the game.
    const melody = [392, 415, 494, 587, 494, 415, 392, 330, 392, 415, 494, 659, 587, 494, 415, 392];
    const tick = () => {
      if (!this.musicOn) return;
      const f = melody[this.musicStep % melody.length];
      this.musicStep += 1;
      const wasMuted = this.muted;
      this.muted = false;
      this.tone(f, { type: 'triangle', dur: 0.42, gain: 0.028 });
      if (this.musicStep % 4 === 0) this.tone(f / 2, { type: 'sine', dur: 0.8, gain: 0.02 });
      this.muted = wasMuted;
    };
    tick();
    this.musicTimer = setInterval(tick, 460);
  }

  stopMusic() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
  }

  tone(freq, { type = 'sine', start = 0, dur = 0.14, gain = 0.12, endFreq = null } = {}) {
    if (this.muted) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  play(kind) {
    if (this.muted) return;
    switch (kind) {
      case 'snap': this.tone(420, { type: 'triangle', dur: 0.06, endFreq: 200, gain: 0.1 }); break;
      case 'tick': this.tone(860, { type: 'sine', dur: 0.05, gain: 0.07 }); break;
      case 'deal':
      case 'card_slide': this.tone(240, { type: 'triangle', dur: 0.08, endFreq: 480, gain: 0.09 }); break;
      case 'impact': this.tone(180, { type: 'sawtooth', dur: 0.16, endFreq: 70, gain: 0.12 }); break;
      case 'catch':
      case 'catch_slam':
        this.tone(140, { type: 'sawtooth', dur: 0.25, endFreq: 55, gain: 0.16 });
        this.tone(320, { type: 'square', start: 0.06, dur: 0.15, endFreq: 120, gain: 0.09 });
        break;
      case 'celebration':
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, { type: 'triangle', start: i * 0.08, dur: 0.22, gain: 0.11 }));
        break;
      case 'banter':
        this.tone(540, { type: 'sine', dur: 0.11, endFreq: 720, gain: 0.09 });
        break;
      case 'buzz':
        this.tone(150, { type: 'sawtooth', dur: 0.18, endFreq: 110, gain: 0.11 });
        break;
      default:
        this.tone(440, { type: 'sine', dur: 0.08, gain: 0.08 });
    }
  }

  playCharEmote(emoteCfg) {
    if (this.muted || !emoteCfg) return;
    const notes = Array.isArray(emoteCfg.notes) ? emoteCfg.notes : [440, 554];
    const dur = emoteCfg.dur || 0.14;
    const wave = emoteCfg.wave || 'sine';
    notes.forEach((f, idx) => this.tone(f, { type: wave, start: idx * (dur * 0.85), dur, gain: 0.13 }));
  }
}

export const soundFx = new SoundEngine();
