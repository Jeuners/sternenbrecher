// Aller Ton wird erzeugt. Liegen MP3s in public/music, ersetzen sie die erzeugte Musik.
export class Ton {
  c?: AudioContext; private raus!: GainNode; private fx!: GainNode; private mus!: GainNode; private rausch!: AudioBuffer; private hall!: ConvolverNode;
  private mot: { o: OscillatorNode[]; f: BiquadFilterNode; g: GainNode; ng: GainNode; nf: BiquadFilterNode } | null = null;
  stufe = 0; private takt = 0; private naechst = 0; private datei: Record<string, AudioBuffer> = {}; private laeuft?: { n: string; s: AudioBufferSourceNode; g: GainNode }; stumm = false;
  async an() {
    if (this.c) return; const c = this.c = new AudioContext(); void c.resume(); const k = c.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 5; this.raus = c.createGain(); this.raus.gain.value = .75; this.raus.connect(k).connect(c.destination);
    this.fx = c.createGain(); this.fx.connect(this.raus); this.mus = c.createGain(); this.mus.gain.value = .5; this.mus.connect(this.raus);
    this.rausch = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.rausch.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 2.2, c.sampleRate); for (let h = 0; h < 2; h++) { const a = ir.getChannelData(h); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 3; } this.hall = c.createConvolver(); this.hall.buffer = ir; const hg = c.createGain(); hg.gain.value = .3; this.hall.connect(hg).connect(this.raus);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 90; const g = c.createGain(); g.gain.value = 0; f.connect(g).connect(this.fx); const o = [38, 38.6, 76.4].map(h => { const x = c.createOscillator(); x.type = 'sawtooth'; x.frequency.value = h; x.connect(f); x.start(); return x; });
    const n = c.createBufferSource(); n.buffer = this.rausch; n.loop = true; const nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 300; nf.Q.value = .5; const ng = c.createGain(); ng.gain.value = 0; n.connect(nf).connect(ng).connect(this.fx); n.start(); this.mot = { o, f, g, ng, nf };
    this.naechst = c.currentTime + .1; setInterval(() => this.musik(), 40);
    for (const s of ['hangar', 'run', 'finale']) fetch(`music/${s}.mp3`).then(async r => { if (r.ok && /audio|octet/.test(r.headers.get('content-type') ?? '')) this.datei[s] = await c.decodeAudioData(await r.arrayBuffer()); }).catch(() => {});
  }
  schalten() { this.stumm = !this.stumm; if (this.c) this.raus.gain.setTargetAtTime(this.stumm ? 0 : .75, this.c.currentTime, .05); }
  motor(schub: number, tempo: number) { if (!this.c || !this.mot) return; const t = this.c.currentTime, m = this.mot; m.g.gain.setTargetAtTime(.1 + schub * .16, t, .1); m.f.frequency.setTargetAtTime(80 + schub * 260 + tempo * 420, t, .1); m.o.forEach((o, i) => o.frequency.setTargetAtTime([38, 38.6, 76.4][i] * (1 + schub * .7 + tempo * .6), t, .15)); m.ng.gain.setTargetAtTime(schub * .03 + tempo * .1, t, .15); m.nf.frequency.setTargetAtTime(250 + tempo * 1100, t, .15); }
  private stoss(art: 'rausch' | OscillatorType, f0: number, f1: number, dauer: number, laut: number, pan = 0, typ: BiquadFilterType = 'lowpass', hall = .4) {
    if (!this.c) return; const c = this.c, t = c.currentTime, g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(laut, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dauer); const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p).connect(this.fx); if (hall) { const h = c.createGain(); h.gain.value = hall; p.connect(h).connect(this.hall); }
    if (art === 'rausch') { const s = c.createBufferSource(); s.buffer = this.rausch; const f = c.createBiquadFilter(); f.type = typ; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dauer); s.connect(f).connect(g); s.start(t, Math.random()); s.stop(t + dauer); }
    else { const o = c.createOscillator(); o.type = art; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dauer); o.connect(g); o.start(t); o.stop(t + dauer); }
  }
  laser(pan = 0) { this.stoss('sawtooth', 1900, 190, .16, .09, pan); this.stoss('square', 900, 90, .12, .05, pan); this.stoss('rausch', 5000, 700, .07, .06, pan); }
  feind(pan = 0) { this.stoss('square', 420, 120, .22, .05, pan); }
  rot(pan = 0) { this.stoss('sawtooth', 700, 70, .3, .13, pan); }
  knall(g = 1, pan = 0) { this.stoss('rausch', 2600, 45, 1.3 * g, .5 * Math.min(1.4, g), pan, 'lowpass', .8); this.stoss('sine', 120, 26, .8 * g, .55 * Math.min(1.3, g), pan); }
  tick() { this.stoss('square', 2300, 1700, .045, .07, 0, 'lowpass', 0); }
  rolle(pan: number) { this.stoss('rausch', 350, 3800, .5, .4, pan, 'bandpass', .3); }
  treffer() { this.stoss('rausch', 1800, 90, .4, .5); this.stoss('triangle', 190, 40, .35, .5); }
  zisch(pan: number, laut = .3) { this.stoss('rausch', 500, 2600, .16, laut * .6, pan, 'bandpass', .2); this.stoss('rausch', 2600, 260, .36, laut, pan, 'bandpass', .3); }
  funk() { this.stoss('square', 1500, 1500, .05, .025, 0, 'lowpass', 0); this.stoss('rausch', 2200, 1800, .14, .035, 0, 'bandpass', 0); }
  alarm() { this.stoss('sawtooth', 520, 390, .55, .045, .3, 'lowpass', .9); }
  warnung() { this.stoss('square', 980, 980, .09, .05); }
  katapult() { this.stoss('rausch', 180, 4200, 2.6, .5, 0, 'bandpass', .6); this.stoss('sawtooth', 45, 240, 2.4, .3); this.stoss('sine', 90, 28, 1.1, .7); }
  sprung() { this.stoss('rausch', 300, 6000, 1.3, .4, 0, 'bandpass', .8); this.stoss('sine', 60, 320, 1.2, .3); }
  private datStueck() { const n = this.stufe >= 1 ? 'run' : 'hangar'; if (!this.datei[n]) return false; if (this.laeuft?.n !== n) { const c = this.c!, t = c.currentTime; if (this.laeuft) { this.laeuft.g.gain.linearRampToValueAtTime(0, t + 1); this.laeuft.s.stop(t + 1.1); } const s = c.createBufferSource(); s.buffer = this.datei[n]; s.loop = true; const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .6); s.connect(g).connect(this.mus); s.start(); this.laeuft = { n, s, g }; } return true; }
  private note(t: number, f: number, d: number, laut: number, typ: OscillatorType, grenze: number) { const c = this.c!, o = c.createOscillator(), g = c.createGain(), b = c.createBiquadFilter(); o.type = typ; o.frequency.value = f; b.type = 'lowpass'; b.frequency.setValueAtTime(grenze, t); b.frequency.exponentialRampToValueAtTime(grenze * .3 + 40, t + d); b.Q.value = 5; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(laut, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(b).connect(g).connect(this.mus); o.start(t); o.stop(t + d + .02); }
  private schlag(t: number, art: 'k' | 's' | 'h') { const c = this.c!, g = c.createGain(); g.connect(this.mus); if (art === 'k') { const o = c.createOscillator(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + .12); g.gain.setValueAtTime(.85, t); g.gain.exponentialRampToValueAtTime(.001, t + .26); o.connect(g); o.start(t); o.stop(t + .28); return; } const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = this.rausch; f.type = 'highpass'; f.frequency.value = art === 's' ? 1400 : 8000; const d = art === 's' ? .19 : .045; g.gain.setValueAtTime(art === 's' ? .4 : .13, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f).connect(g); s.start(t, Math.random()); s.stop(t + d); }
  private musik() {
    const c = this.c!; if (this.datStueck()) return; const S = 60 / 132 / 4, grund = [55, 55, 43.65, 49];
    if (this.naechst < c.currentTime) this.naechst = c.currentTime + .05;
    while (this.naechst < c.currentTime + .15) { const t = this.naechst, i = this.takt % 16, r = grund[(this.takt / 16 | 0) % 4], st = this.stufe;
      if (i === 0) for (const q of [1, 1.5, 2.378]) this.note(t, r * 2 * q, S * 17, .05, 'sawtooth', 500 + st * 500);
      if (st === 0) { if (i % 8 === 0) this.note(t, r, S * 5, .3, 'sawtooth', 240); }
      else { this.note(t, r * (i % 4 === 3 ? 2 : 1), S * .95, .26, 'sawtooth', 350 + st * 420 + 250 * Math.sin(this.takt * .05)); if (i % 4 === 0) this.schlag(t, 'k'); if (i % 8 === 4) this.schlag(t, 's'); if (i % 2 === 0 || st > 1) this.schlag(t, 'h');
        if (st > 1) { const m = [12, 0, 15, 19, 12, 24, 22, 19]; if (i % 2 === 0) this.note(t, r * 2 * 2 ** (m[(i / 2 + (this.takt / 64 | 0)) % 8] / 12), S * 1.8, .07, 'square', 2600); } }
      this.takt++; this.naechst += S; }
  }
}
