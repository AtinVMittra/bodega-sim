/* All sound is synthesised: street wash, compressor hum, door chime, purr. */
export class Audio {
  start() {
    if (this.c) return this.c.resume(); const c = (this.c = new (window.AudioContext || window.webkitAudioContext)()), len = c.sampleRate * 4, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); let l = 0;
    for (let i = 0; i < len; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; } this.buf = b;
    this.out = c.createGain(); this.out.gain.value = 0.7; this.out.connect(c.destination);
    const noise = (f, g) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = f; const v = c.createGain(); v.gain.value = g; s.connect(q).connect(v).connect(this.out); s.start(); return { q, v }; };
    this.street = noise(700, 0.2); this.hum = c.createGain(); this.hum.gain.value = 0; this.hum.connect(this.out);
    for (const [f, g] of [[60, 0.05], [120, 0.035], [181, 0.012], [240, 0.008]]) { const o = c.createOscillator(), v = c.createGain(); o.frequency.value = f; v.gain.value = g; o.connect(v).connect(this.hum); o.start(); } this.air = noise(1800, 0.0);
  }
  mix(inside, cooler, car) { if (!this.c) return; const t = this.c.currentTime; this.street.v.gain.setTargetAtTime((inside ? 0.05 : 0.2) + car * (inside ? 0.05 : 0.28), t, 0.3); this.street.q.frequency.setTargetAtTime(inside ? 260 : 700 + car * 500, t, 0.3); this.hum.gain.setTargetAtTime((inside ? 0.35 : 0) + cooler * 0.9, t, 0.3); this.air.v.gain.setTargetAtTime(inside ? 0.012 : 0, t, 0.3); }
  tone(f, t0, d, g, type = 'sine') { if (!this.c) return; const c = this.c, o = c.createOscillator(), v = c.createGain(), t = c.currentTime + t0; o.type = type; o.frequency.value = f; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(v).connect(this.out); o.start(t); o.stop(t + d); }
  burst(f, d, g) { if (!this.c) return; const c = this.c, s = c.createBufferSource(), q = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.buf; q.type = 'bandpass'; q.frequency.value = f; v.gain.setValueAtTime(g, c.currentTime); v.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + d); s.connect(q).connect(v).connect(this.out); s.start(0, Math.random() * 3, d); }
  chime() { this.tone(1319, 0, 0.9, 0.1); this.tone(1047, 0.28, 1.2, 0.1); this.burst(300, 0.3, 0.5); }
  door(open) { this.burst(open ? 900 : 240, 0.22, open ? 0.5 : 0.9); }
  step(inside) { this.burst(inside ? 900 : 420, 0.09, inside ? 0.16 : 0.24); }
  purr() { for (let i = 0; i < 60; i++) { if (!this.c) return; this.tone(26 + (i % 24 < 12 ? 3 : 0), i * 0.045, 0.05, 0.3, 'sawtooth'); } }
  mute() { if (!this.c) return true; const m = (this.off = !this.off); this.out.gain.value = m ? 0 : 0.7; return !m; }
}
