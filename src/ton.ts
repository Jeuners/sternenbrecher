// Aller Ton wird erzeugt. Liegen MP3s in public/music, ersetzen sie die erzeugte Musik.
/** „Aurora Breakthrough“, 134,98 bpm, vermessen mit tools/musik.py. Einschlag, vier Schläge später das volle Schlagzeug, dazu ein passendes Schleifenpaar. */
import { EN } from './sprache';
export const STUECK = { schlag: 60 / 134.98, einschlag: 21.301, voll: 23.079, von: 5.299, bis: 33.747 };
/** „Aurora Breaker“, 135,04 bpm, für den Graben. pause = Spannungsteil am Kern, einschlag = für die Explosion vorgesehen. */
export const GRABENSTUECK = { einstieg: 16.122, ab2700: 28.566, jaeger: 37.449, leer: 44.558, knall: 48.113, pause: 62.331, einschlag: 78.326, von: 48.113, bis: 62.331 };
type Name = 'musik' | 'graben'; const SCHLEIFE = { musik: STUECK, graben: GRABENSTUECK };
const WORTE = ['position', 'schiene', 'z5', 'z4', 'z3', 'z2', 'z1', 'los', 'schreck', 'guckt', 'augen', 'tief', 'kleine', 'limiter', 'visier', 'stillhalten', 'treffer', 'habihn', 'kern', 'u_links', 'u_rechts', 'u_hoch', 'u_runter', 'u_feuer', 'u_rolle', 'u_fertig', 'drueber', 'drunter', 'saeulen', 'tor', 'laser', 'rakete', 'auge_laden', 'auge_weg', 'w_eins', 'w_zwei', 'w_drei', 'w_flotte', 'w_frei', 'frei', 'fl_start', 'fl_eins', 'fl_zwei', 'fl_auf', 'gabel', 'halle', 'eng', 'k_eine', 'k_aus', 'k_jetzt', 'k_drin', 'f_jubel', 's_sog', 's_loch', 'e_zurueck', 'e_klein', 'neujahr'];
const hole = async (u: string) => { const r = await fetch(u); if (!r.ok || !/audio|octet/.test(r.headers.get('content-type') ?? '')) throw new Error('Ton fehlt: ' + u); return r.arrayBuffer(); };
export class Ton {
  /** Alle Dateien werden schon beim Titelbild geholt, damit der Countdown auch bei langsamer Leitung Musik hat. */
  vorab: Record<string, Promise<ArrayBuffer>> = Object.fromEntries([...WORTE.map(id => [id, hole(`stimmen/${EN ? 'en/' : ''}${id}.mp3`)]), ...['musik', 'graben'].map(n => ['m_' + n, hole(`music/${n}.mp3`)])].map(([n, p]) => { (p as Promise<ArrayBuffer>).catch(e => console.warn(String(e))); return [n, p]; }));
  bereit() { return Promise.race([Promise.allSettled(Object.values(this.vorab)), new Promise(f => setTimeout(f, 20000))]); }
  c?: AudioContext; private raus!: GainNode; private fx!: GainNode; private mus!: GainNode; private rausch!: AudioBuffer; private hall!: ConvolverNode;
  private mot: { o: OscillatorNode[]; g: GainNode; ng: GainNode; nf: BiquadFilterNode; np: StereoPannerNode } | null = null;
  stufe = 0; private takt = 0; private naechst = 0; dateien: Partial<Record<Name, AudioBuffer>> = {}; laeuft?: { f: BiquadFilterNode; g: GainNode; s?: AudioBufferSourceNode; sg?: GainNode; ab: number; stelle: number; n: Name }; stumm = false;
  async an() {
    if (this.c) return; const c = this.c = new AudioContext(); void c.resume(); const k = c.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 5; this.raus = c.createGain(); this.raus.gain.value = .75; this.raus.connect(k).connect(c.destination);
    this.fx = c.createGain(); this.fx.connect(this.raus); this.mus = c.createGain(); this.mus.gain.value = .5; this.mus.connect(this.raus);
    this.rausch = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.rausch.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 2.2, c.sampleRate); for (let h = 0; h < 2; h++) { const a = ir.getChannelData(h); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 3; } this.hall = c.createConvolver(); this.hall.buffer = ir; const hg = c.createGain(); hg.gain.value = .3; this.hall.connect(hg).connect(this.raus);
    // Triebwerk: nur Luftrauschen und ein leises Pfeifen, nichts unter 200 Hz
    const n = c.createBufferSource(); n.buffer = this.rausch; n.loop = true; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 260; const nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 600; nf.Q.value = .45; const ng = c.createGain(); ng.gain.value = 0; const np = c.createStereoPanner(); n.connect(hp).connect(nf).connect(ng).connect(np).connect(this.fx); n.start();
    const g = c.createGain(); g.gain.value = 0; g.connect(np); const o = [523, 785].map(h => { const x = c.createOscillator(); x.type = 'sine'; x.frequency.value = h; x.connect(g); x.start(); return x; }); this.mot = { o, g, ng, nf, np };
    this.naechst = c.currentTime + .1; setInterval(() => this.musik(), 40);
    for (const id of WORTE) this.vorab[id].then(a => c.decodeAudioData(a)).then(b => { this.worte[id] = b; }).catch(() => {});
    for (const n of ['musik', 'graben'] as Name[]) this.vorab['m_' + n].then(async roh => {
      const b = await c.decodeAudioData(roh), N = Math.round(.05 * b.sampleRate), A = Math.round(SCHLEIFE[n].von * b.sampleRate), E = Math.round(SCHLEIFE[n].bis * b.sampleRate);
      // Schleifenende in den Vorlauf des Schleifenanfangs überblenden, damit der Sprung nicht knackt
      for (let k = 0; k < b.numberOfChannels; k++) { const d = b.getChannelData(k); for (let i = 0; i < N; i++) { const w = i / N; d[E - N + i] = d[E - N + i] * Math.cos(w * Math.PI / 2) + d[A - N + i] * Math.sin(w * Math.PI / 2); } } this.dateien[n] = b;
    }).catch(() => {});
  }
  private worte: Record<string, AudioBuffer> = {}; private rede?: { s: AudioBufferSourceNode; g: GainNode };
  /** Funkspruch: Sprachdatei durch einen engen Funkkanal, die Musik tritt solange zurück. Gibt die Länge zurück. */
  sprich(id: string, laut = 1) {
    const b = this.worte[id], c = this.c; if (!b || !c) return 0; const t = c.currentTime; if (this.rede) { this.rede.g.gain.setTargetAtTime(0, t, .02); this.rede.s.stop(t + .1); }
    const s = c.createBufferSource(), h = c.createBiquadFilter(), f = c.createBiquadFilter(), w = c.createWaveShaper(), g = c.createGain(); s.buffer = b; h.type = 'highpass'; h.frequency.value = 320; f.type = 'lowpass'; f.frequency.value = 3800; w.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.4)); g.gain.value = .75 * laut;
    s.connect(h).connect(f).connect(w).connect(g).connect(this.raus); s.start(t + .06); const r = this.rede = { s, g }; const m = this.mus.gain; m.cancelScheduledValues(t); m.setTargetAtTime(.2, t, .06); s.onended = () => { if (this.rede === r) { this.rede = undefined; m.setTargetAtTime(.5, c.currentTime, .3); } }; return b.duration;
  }
  laenge(id: string) { return this.worte[id]?.duration ?? 1; }
  schalten() { this.stumm = !this.stumm; if (this.c) this.raus.gain.setTargetAtTime(this.stumm ? 0 : .75, this.c.currentTime, .05); }
  /** quer: Seitentempo -1..1, das Rauschen schwillt beim Lenken an und zieht zur Seite. */
  motor(schub: number, tempo: number, quer: number) { if (!this.c || !this.mot) return; const t = this.c.currentTime, m = this.mot, q = Math.min(1, Math.abs(quer)); m.ng.gain.setTargetAtTime(.012 + schub * .02 + tempo * .035 + q * .06, t, .07); m.nf.frequency.setTargetAtTime(480 + schub * 350 + tempo * 700 + q * 900, t, .08); m.np.pan.setTargetAtTime(quer * .55, t, .08); m.g.gain.setTargetAtTime(.0015 + schub * .0035, t, .15); m.o.forEach((o, i) => o.frequency.setTargetAtTime([523, 785][i] * (.75 + schub * .35 + tempo * .3 + q * .06), t, .2)); }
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
/** Countdown: Trailerstimme ohne Funkkanal, der Hall darf in die nächste Zahl klingen. */
  zahl(n: number) { const b = this.worte[n ? 'z' + n : 'los'], c = this.c; if (!b || !c) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = n ? 1.05 : 1.3; s.connect(g).connect(this.raus); s.start(); this.stoss('rausch', 900, 60, .5, .22, 0, 'lowpass', .9); }
  /** Trailerstimme ohne Funkkanal. */
  gross(id: string) { const b = this.worte[id], c = this.c; if (!b || !c) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = 1.5; s.connect(g).connect(this.raus); s.start(); }
  /** Musik verstummt sofort und setzt genau an der Stelle wieder ein. */
  stille(bis: number) { const l = this.laeuft; if (!l?.sg || !this.c) return; const t = this.c.currentTime, e = l.ab + bis - l.stelle; l.sg.gain.cancelScheduledValues(t); l.sg.gain.setValueAtTime(1, t); l.sg.gain.linearRampToValueAtTime(0, t + .05); l.sg.gain.setValueAtTime(0, Math.max(t + .06, e - .012)); l.sg.gain.linearRampToValueAtTime(1, Math.max(t + .07, e)); }
  /** Zeitdehnung: Abspieltempo steigt in dauer Sekunden von halb auf normal. */
  dehnen(dauer: number) { const s = this.laeuft?.s, t = this.laeuft?.ab; if (!s || t === undefined) return; s.playbackRate.setValueAtTime(.5, t); s.playbackRate.linearRampToValueAtTime(1, t + dauer); }
  herz() { this.stoss('sine', 62, 38, .22, .6, 0, 'lowpass', .1); setTimeout(() => this.stoss('sine', 55, 34, .2, .4, 0, 'lowpass', .1), 170); }
  riesenknall() { this.stoss('rausch', 5200, 30, 5.5, .9, 0, 'lowpass', 1); this.stoss('sine', 95, 20, 3.6, 1); this.stoss('sawtooth', 160, 24, 1.4, .4, 0, 'lowpass', .8); this.stoss('rausch', 400, 60, 7, .35, 0, 'lowpass', 1); }
  feuerwerk(pan: number) { this.stoss('rausch', 3200, 300, .55, .13, pan, 'lowpass', .9); this.stoss('rausch', 7000, 3000, .9, .035, pan, 'bandpass', .6); }
  bombe() { this.stoss('sine', 620, 70, 1.6, .35, 0, 'lowpass', .6); this.stoss('rausch', 300, 2400, 1.2, .3, 0, 'bandpass', .5); }
  sog(d: number) { this.stoss('sine', 30, 75, d, .5); this.stoss('rausch', 90, 900, d, .22, 0, 'bandpass', .8); }
  rakete(pan: number) { this.stoss('rausch', 700, 4200, .55, .3, pan, 'bandpass', .5); this.stoss('sawtooth', 1400, 260, .28, .07, pan); }
  /** Auge lädt auf, dann der dicke Strahl. */
  laden() { this.stoss('sine', 420, 2600, 1.45, .09, 0, 'lowpass', .6); this.stoss('rausch', 600, 5200, 1.45, .16, 0, 'bandpass', .5); }
  strahl() { this.stoss('sawtooth', 2600, 210, .9, .22, 0, 'lowpass', .8); this.stoss('rausch', 6500, 500, 1.1, .5, 0, 'lowpass', .9); }
  /** Ferner Strahlschuss der Kreuzer. */
  fern(pan: number) { this.stoss('sawtooth', 900, 140, .5, .05, pan, 'lowpass', .9); this.stoss('rausch', 2600, 300, .7, .05, pan, 'bandpass', .7); }
  pause(p: boolean) { if (this.c) void (p ? this.c.suspend() : this.c.resume()); }
  alarm() { this.stoss('sawtooth', 520, 390, .55, .045, .3, 'lowpass', .9); }
  warnung() { this.stoss('square', 980, 980, .09, .05); }
  katapult() { this.stoss('rausch', 180, 4200, 2.6, .5, 0, 'bandpass', .6); this.stoss('sine', 90, 28, 1.1, .7); }
  sprung() { this.stoss('rausch', 300, 6000, 1.3, .4, 0, 'bandpass', .8); this.stoss('sine', 60, 320, 1.2, .3); }
  /** Springt an eine Stelle des Stücks (kurz überblendet) und läuft von dort in der Schleife weiter. */
  spring(stelle: number, n: Name = 'musik', schleife = true) {
    const c = this.c, d = this.dateien[n]; if (!c || !d) return; const t = c.currentTime; if (!this.laeuft) { const f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.value = 380; g.gain.value = .5; f.connect(g).connect(this.mus); this.laeuft = { f, g, ab: 0, stelle: 0, n }; } const l = this.laeuft;
    if (l.s && l.sg) { l.sg.gain.setTargetAtTime(0, t, .025); l.s.stop(t + .2); } const s = c.createBufferSource(), sg = c.createGain(); s.buffer = d; s.loop = schleife; s.loopStart = SCHLEIFE[n].von; s.loopEnd = SCHLEIFE[n].bis; sg.gain.setValueAtTime(0, t); sg.gain.linearRampToValueAtTime(1, t + .03); s.connect(sg).connect(l.f); s.start(t, stelle); l.s = s; l.sg = sg; l.ab = t; l.stelle = stelle; l.n = n;
  }
  /** Gerade gespielte Stelle in Sekunden (für Prüfung und Effekte im Takt). */
  stelle(n?: Name) { const l = this.laeuft; if (!l || !this.c || (n && l.n !== n)) return -1; const STUECK = SCHLEIFE[l.n]; const x = l.stelle + this.c.currentTime - l.ab, d = STUECK.bis - STUECK.von; return x < STUECK.bis || !l.s?.loop ? x : STUECK.von + (x - STUECK.von) % d; }
  /** Sekunden seit dem letzten Sprung nach der Uhr der Musik, -1 ohne Musik. */
  seit() { return this.laeuft?.s && this.c ? this.c.currentTime - this.laeuft.ab : -1; }
  /** Klang je Stufe: 0 dumpf wie durch die Wand, .5 öffnet sich, .8 offen und zurückgenommen (Unterweisung), 1 offen, 2 voll. */
  private datStueck() { if (!this.dateien.musik) return false; if (!this.laeuft) this.spring(0); if (this.stufe === 2 && this.laeuft!.n !== 'graben') this.spring(GRABENSTUECK.einstieg, 'graben'); const t = this.c!.currentTime, [hz, laut] = this.stufe <= 0 ? [380, .8] : this.stufe < .7 ? [6000, 1] : this.stufe < 1 ? [9000, .6] : this.stufe < 2 ? [20000, 1.15] : [20000, 1.35], l = this.laeuft!; l.f.frequency.setTargetAtTime(hz, t, this.stufe === .5 ? 1.6 : .15); l.g.gain.setTargetAtTime(laut, t, .25); return true; }
  private note(t: number, f: number, d: number, laut: number, typ: OscillatorType, grenze: number) { const c = this.c!, o = c.createOscillator(), g = c.createGain(), b = c.createBiquadFilter(); o.type = typ; o.frequency.value = f; b.type = 'lowpass'; b.frequency.setValueAtTime(grenze, t); b.frequency.exponentialRampToValueAtTime(grenze * .3 + 40, t + d); b.Q.value = 5; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(laut, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(b).connect(g).connect(this.mus); o.start(t); o.stop(t + d + .02); }
  private schlag(t: number, art: 'k' | 's' | 'h') { const c = this.c!, g = c.createGain(); g.connect(this.mus); if (art === 'k') { const o = c.createOscillator(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + .12); g.gain.setValueAtTime(.85, t); g.gain.exponentialRampToValueAtTime(.001, t + .26); o.connect(g); o.start(t); o.stop(t + .28); return; } const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = this.rausch; f.type = 'highpass'; f.frequency.value = art === 's' ? 1400 : 8000; const d = art === 's' ? .19 : .045; g.gain.setValueAtTime(art === 's' ? .4 : .13, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f).connect(g); s.start(t, Math.random()); s.stop(t + d); }
  private musik() {
    const c = this.c!; if (this.datStueck()) return; const S = 60 / 132 / 4, grund = [55, 55, 43.65, 49];
    if (this.naechst < c.currentTime) this.naechst = c.currentTime + .05;
    while (this.naechst < c.currentTime + .15) { const t = this.naechst, i = this.takt % 16, r = grund[(this.takt / 16 | 0) % 4], st = this.stufe;
      if (i === 0) for (const q of [1, 1.5, 2.378]) this.note(t, r * 2 * q, S * 17, .018, 'triangle', 900 + st * 500);
      if (st === 0) { if (i % 8 === 0) this.note(t, r * 2, S * 4, .16, 'triangle', 500); }
      else { this.note(t, r * (i % 4 === 3 ? 2 : 1), S * .7, .17, 'sawtooth', 350 + st * 420 + 250 * Math.sin(this.takt * .05)); if (i % 4 === 0) this.schlag(t, 'k'); if (i % 8 === 4) this.schlag(t, 's'); if (i % 2 === 0 || st > 1) this.schlag(t, 'h');
        if (st > 1) { const m = [12, 0, 15, 19, 12, 24, 22, 19]; if (i % 2 === 0) this.note(t, r * 2 * 2 ** (m[(i / 2 + (this.takt / 64 | 0)) % 8] / 12), S * 1.8, .07, 'square', 2600); } }
      this.takt++; this.naechst += S; }
  }
}
