// Efek suara buatan sendiri (sintesis WebAudio). Tanpa file, bebas hak cipta.
// Bisa dipakai di AudioContext (pratinjau), MediaStreamDestination (render) dan OfflineAudioContext (uji).

const noiseCache = new WeakMap();
function noise(ac) {
  if (noiseCache.has(ac)) return noiseCache.get(ac);
  const n = Math.floor(ac.sampleRate * 2), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  let seed = 12345;
  for (let i = 0; i < n; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; d[i] = seed / 2147483648 - 1; }
  noiseCache.set(ac, b);
  return b;
}

function env(g, t, a, peak, d, end) { // naik cepat lalu turun halus
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  return end;
}

function burst(ac, out, t, {type = 'lowpass', f = 800, q = 1, a = 0.005, d = 0.15, peak = 1, f2, loop = false, len}) {
  const s = ac.createBufferSource(); s.buffer = noise(ac); s.loop = loop;
  const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + (len || a + d));
  const g = ac.createGain(); env(g, t, a, peak, d);
  s.connect(fl).connect(g).connect(out);
  s.start(t, Math.random() * 0.5); s.stop(t + a + d + 0.05);
}

function tone(ac, out, t, {type = 'sine', f = 440, f2, a = 0.005, d = 0.3, peak = 0.5, det = 0}) {
  const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det;
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  const g = ac.createGain(); env(g, t, a, peak, d);
  o.connect(g).connect(out); o.start(t); o.stop(t + a + d + 0.05);
}

function ambient(ac, out, t, dur, {type, f, q = 0.7, peak, lfo, lfoDepth = 0}) {
  const s = ac.createBufferSource(); s.buffer = noise(ac); s.loop = true;
  const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = ac.createGain();
  const fade = Math.min(0.8, dur / 3);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + fade);
  g.gain.setValueAtTime(peak, Math.max(t + fade, t + dur - fade));
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  if (lfo) {
    const o = ac.createOscillator(); o.frequency.value = lfo;
    const og = ac.createGain(); og.gain.value = lfoDepth; o.connect(og).connect(g.gain); o.start(t); o.stop(t + dur + 0.1);
  }
  s.connect(fl).connect(g).connect(out); s.start(t); s.stop(t + dur + 0.05);
}

const R = (a, b) => a + Math.random() * (b - a);

const KINDS = {
  langkah(ac, o, t) {
    for (let i = 0; i < 4; i++) {
      const tt = t + i * 0.52;
      tone(ac, o, tt, {f: 95 - (i % 2) * 12, f2: 45, a: 0.004, d: 0.14, peak: 0.75});
      burst(ac, o, tt, {f: 700 + (i % 2) * 150, a: 0.002, d: 0.07, peak: 0.45});
    }
  },
  ketukan(ac, o, t) {
    for (let i = 0; i < 3; i++) {
      const tt = t + i * 0.3 + (i === 2 ? 0.1 : 0);
      tone(ac, o, tt, {f: 190, f2: 120, a: 0.002, d: 0.11, peak: 0.8});
      burst(ac, o, tt, {type: 'bandpass', f: 1400, q: 1.2, a: 0.001, d: 0.05, peak: 0.6});
    }
  },
  pintu(ac, o, t) {
    // derit engsel: sawtooth meluncur naik-turun, lalu bunyi klik
    const os = ac.createOscillator(); os.type = 'sawtooth'; os.frequency.setValueAtTime(260, t);
    os.frequency.linearRampToValueAtTime(520, t + 0.6); os.frequency.linearRampToValueAtTime(340, t + 1.2);
    const fl = ac.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 900; fl.Q.value = 6;
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.28, t + 0.15);
    g.gain.setValueAtTime(0.28, t + 1.0); g.gain.linearRampToValueAtTime(0.0001, t + 1.3);
    const lf = ac.createOscillator(); lf.frequency.value = 9; const lg = ac.createGain(); lg.gain.value = 0.1; lf.connect(lg).connect(g.gain);
    os.connect(fl).connect(g).connect(o); os.start(t); os.stop(t + 1.35); lf.start(t); lf.stop(t + 1.35);
    tone(ac, o, t + 1.3, {f: 140, f2: 70, a: 0.003, d: 0.12, peak: 0.6});
    burst(ac, o, t + 1.3, {type: 'highpass', f: 2200, a: 0.001, d: 0.04, peak: 0.4});
  },
  petir(ac, o, t) {
    burst(ac, o, t, {type: 'highpass', f: 3000, a: 0.002, d: 0.18, peak: 0.9});
    burst(ac, o, t + 0.05, {f: 1400, f2: 90, a: 0.03, d: 2.3, peak: 1, len: 2.3});
    tone(ac, o, t + 0.12, {f: 62, f2: 34, a: 0.05, d: 2.0, peak: 0.7});
  },
  peluit(ac, o, t) {
    for (const [dt, len] of [[0, 0.55], [0.7, 1.2]]) {
      const tt = t + dt;
      for (const f of [466, 587]) tone(ac, o, tt, {type: 'sawtooth', f, a: 0.06, d: len, peak: 0.16});
      burst(ac, o, tt, {type: 'bandpass', f: 1800, q: 2, a: 0.08, d: len, peak: 0.12});
    }
  },
  lonceng(ac, o, t) {
    for (let i = 0; i < 2; i++) {
      const tt = t + i * 1.1;
      for (const [m, p] of [[1, 0.45], [2.76, 0.25], [5.4, 0.12]]) tone(ac, o, tt, {f: 523 * m, a: 0.003, d: 2.0 / m ** 0.3, peak: p});
    }
  },
  whoosh(ac, o, t) { burst(ac, o, t, {type: 'bandpass', f: 400, f2: 3500, q: 1.1, a: 0.22, d: 0.5, peak: 0.9, len: 0.7}); },
  burung(ac, o, t) {
    const notes = [[0.0, 3200, 4300], [0.18, 4300, 3000], [0.36, 3300, 4600], [0.9, 3600, 5000], [1.08, 5000, 3400], [1.26, 3500, 4800], [1.44, 4800, 3600]];
    for (const [dt, f, f2] of notes) tone(ac, o, t + dt, {f, f2, a: 0.01, d: 0.1, peak: 0.22});
  },
  jam(ac, o, t) {
    for (let i = 0; i < 6; i++) {
      const tt = t + i * 0.5;
      tone(ac, o, tt, {f: i % 2 ? 1500 : 1900, a: 0.001, d: 0.035, peak: 0.45});
      burst(ac, o, tt, {type: 'bandpass', f: 3000, q: 3, a: 0.001, d: 0.025, peak: 0.35});
    }
  },
  angin: (ac, o, t, dur) => ambient(ac, o, t, dur, {type: 'bandpass', f: 500, q: 0.6, peak: 0.55, lfo: 0.25, lfoDepth: 0.2}),
  hujan: (ac, o, t, dur) => ambient(ac, o, t, dur, {type: 'highpass', f: 2200, q: 0.4, peak: 0.4}),
  kereta(ac, o, t, dur) {
    ambient(ac, o, t, dur, {type: 'lowpass', f: 260, q: 0.5, peak: 0.7, lfo: 3.2, lfoDepth: 0.3});
    ambient(ac, o, t, dur, {type: 'bandpass', f: 1100, q: 0.8, peak: 0.12, lfo: 3.2, lfoDepth: 0.08});
  },
  api(ac, o, t, dur) {
    ambient(ac, o, t, dur, {type: 'lowpass', f: 700, q: 0.5, peak: 0.3});
    for (let x = 0.1; x < dur - 0.1; x += R(0.07, 0.35)) burst(ac, o, t + x, {type: 'highpass', f: R(1800, 4200), a: 0.001, d: R(0.01, 0.04), peak: R(0.2, 0.6)});
  },
};

/** Putar satu efek. when = waktu AudioContext, dur = lama (detik) untuk efek latar. */
export function playSfx(ac, out, kind, when, dur = 4, vol = 1) {
  const fn = KINDS[kind]; if (!fn) return;
  const g = ac.createGain(); g.gain.value = vol; g.connect(out);
  fn(ac, g, when, dur);
}
export const SFX_LIST = Object.keys(KINDS);
