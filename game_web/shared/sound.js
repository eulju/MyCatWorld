// 소리 — 지금은 브라우저에서 바로 만든 임시 소리(WebAudio).
// 기획대로 VARCO Sound로 만든 파일이 생기면 SOUND_FILES에 경로만 적으면 그 파일을 쓴다.
export const SOUND_FILES = {
  // meow: '../assets/sound/meow_short_1.ogg',
};

export class Sound {
  constructor() { this.ctx = null; this.vol = 0.6; this.buffers = {}; this.purrNode = null; this.bgm = null; }
  init() {
    if (this.ctx) return;
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    this.master = this.ctx.createGain(); this.master.gain.value = this.vol; this.master.connect(this.ctx.destination);
    for (const [k, url] of Object.entries(SOUND_FILES)) {
      fetch(url).then(r => r.arrayBuffer()).then(b => this.ctx.decodeAudioData(b)).then(buf => { this.buffers[k] = buf; }).catch(() => {});
    }
  }
  setVolume(v) { this.vol = v; if (this.master) this.master.gain.value = v; }
  env(g, t, a, d, peak) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  noise(sec) {
    const n = this.ctx.createBuffer(1, this.ctx.sampleRate * sec, this.ctx.sampleRate);
    const d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = this.ctx.createBufferSource(); s.buffer = n; return s;
  }
  play(name) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    if (this.buffers[name]) { const s = c.createBufferSource(); s.buffer = this.buffers[name]; s.connect(this.master); s.start(); return; }
    const g = c.createGain(); g.connect(this.master);
    const osc = (type, f) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; return o; };
    switch (name) {
      case 'meow': { // 새침한 짧은 야옹: 높이 올라갔다 내려오는 소리 + 모음 필터
        const o = osc('sawtooth', 520); const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 6;
        o.frequency.setValueAtTime(480, t); o.frequency.linearRampToValueAtTime(820, t + 0.12); o.frequency.linearRampToValueAtTime(560, t + 0.45);
        bp.frequency.setValueAtTime(900, t); bp.frequency.linearRampToValueAtTime(1600, t + 0.15); bp.frequency.linearRampToValueAtTime(700, t + 0.45);
        o.connect(bp); bp.connect(g); this.env(g, t, 0.04, 0.45, 0.35); o.start(t); o.stop(t + 0.55); break; }
      case 'trill': {
        const o = osc('triangle', 600); o.frequency.setValueAtTime(500, t); o.frequency.linearRampToValueAtTime(900, t + 0.18);
        const lfo = osc('sine', 28); const lg = c.createGain(); lg.gain.value = 40; lfo.connect(lg); lg.connect(o.frequency);
        o.connect(g); this.env(g, t, 0.03, 0.3, 0.25); o.start(t); lfo.start(t); o.stop(t + 0.4); lfo.stop(t + 0.4); break; }
      case 'purr': {
        const n = this.noise(1.6); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
        const am = c.createGain(); am.gain.value = 0; const lfo = osc('sine', 24); const lg = c.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
        n.connect(lp); lp.connect(am); am.connect(g); this.env(g, t, 0.2, 1.3, 0.5); n.start(t); lfo.start(t); n.stop(t + 1.6); lfo.stop(t + 1.6); break; }
      case 'yawn': {
        const o = osc('sawtooth', 300); const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3; bp.frequency.value = 700;
        o.frequency.setValueAtTime(380, t); o.frequency.linearRampToValueAtTime(240, t + 0.9);
        o.connect(bp); bp.connect(g); this.env(g, t, 0.2, 0.8, 0.12); o.start(t); o.stop(t + 1.1); break; }
      case 'tok': case 'land': {
        const o = osc('sine', name === 'land' ? 140 : 900); o.frequency.exponentialRampToValueAtTime(name === 'land' ? 60 : 300, t + 0.08);
        o.connect(g); this.env(g, t, 0.005, 0.1, name === 'land' ? 0.25 : 0.3); o.start(t); o.stop(t + 0.15); break; }
      case 'soft': { const n = this.noise(0.2); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; n.connect(lp); lp.connect(g); this.env(g, t, 0.01, 0.15, 0.2); n.start(t); break; }
      case 'roll': {
        for (let i = 0; i < 5; i++) { const o = osc('sine', 700 - i * 60); const gg = c.createGain(); gg.connect(this.master); o.connect(gg); this.env(gg, t + i * 0.08, 0.005, 0.06, 0.12); o.start(t + i * 0.08); o.stop(t + i * 0.08 + 0.1); }
        break; }
      case 'sniff': {
        for (let i = 0; i < 3; i++) { const n = this.noise(0.1); const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500; const gg = c.createGain(); gg.connect(this.master); n.connect(hp); hp.connect(gg); this.env(gg, t + i * 0.18, 0.01, 0.07, 0.12); n.start(t + i * 0.18); }
        break; }
      case 'stamp': {
        const o = osc('sine', 180); o.frequency.exponentialRampToValueAtTime(70, t + 0.2); o.connect(g); this.env(g, t, 0.005, 0.25, 0.5); o.start(t); o.stop(t + 0.3);
        const o2 = osc('triangle', 1320); const g2 = c.createGain(); g2.connect(this.master); o2.connect(g2); this.env(g2, t + 0.08, 0.01, 0.4, 0.08); o2.start(t + 0.08); o2.stop(t + 0.6); break; }
      case 'sparkle': {
        [1568, 2093, 2637].forEach((f, i) => { const o = osc('sine', f); const gg = c.createGain(); gg.connect(this.master); o.connect(gg); this.env(gg, t + i * 0.07, 0.01, 0.3, 0.07); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.4); });
        break; }
      case 'door': { const o = osc('square', 90); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300; o.connect(lp); lp.connect(g); this.env(g, t, 0.01, 0.25, 0.25); o.start(t); o.stop(t + 0.3); break; }
      case 'eat': { for (let i = 0; i < 4; i++) { const n = this.noise(0.06); const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; const gg = c.createGain(); gg.connect(this.master); n.connect(bp); bp.connect(gg); this.env(gg, t + i * 0.15, 0.005, 0.05, 0.2); n.start(t + i * 0.15); } break; }
      case 'shake': { const n = this.noise(0.4); const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1200; const am = c.createGain(); const lfo = osc('sine', 14); lfo.connect(am.gain); n.connect(bp); bp.connect(am); am.connect(g); this.env(g, t, 0.02, 0.35, 0.2); n.start(t); lfo.start(t); lfo.stop(t + 0.4); break; }
      case 'step': { const n = this.noise(0.05); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400; n.connect(lp); lp.connect(g); this.env(g, t, 0.005, 0.04, 0.05); n.start(t); break; }
      default: break;
    }
  }
  // 아주 작게 까는 배경음(시간대마다 다른 화음)
  setMood(key) {
    if (!this.ctx || this.mood === key) return;
    this.mood = key;
    if (this.bgm) { const old = this.bgm; old.g.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 2); setTimeout(() => old.oscs.forEach(o => o.stop()), 2200); }
    const chords = { morning: [261.6, 329.6, 392.0, 493.9], day: [293.7, 370.0, 440.0, 554.4], evening: [220.0, 277.2, 329.6, 415.3], night: [196.0, 246.9, 293.7, 370.0] };
    const g = this.ctx.createGain(); g.gain.value = 0.0001; g.connect(this.master);
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(g);
    const oscs = (chords[key] || chords.day).map((f, i) => { const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f / 2; o.detune.value = i * 3; o.connect(lp); o.start(); return o; });
    g.gain.linearRampToValueAtTime(0.018, this.ctx.currentTime + 3);
    this.bgm = { g, oscs };
  }
}
