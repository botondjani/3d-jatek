// The score. Every island has two melodies of its own, its own instrument and its own drum; the hero's motif returns in all of them.
export const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
// r: root, s: scale, c / d: chord roots under the first and the second melody, A / B: melodies as scale steps above the chord (32 half beats, . = nothing),
// w: bass, k: drums (k kick, s snap, t tom), l: the instrument that joins the music box, bpm, d0: how dense the calm music box is
export const SONG = {
  title: { r: 62, s: [0, 2, 3, 7, 9], c: [0, 3, 1, 2], bpm: 58, d0: .7 }, memory: { r: 50, s: [0, 2, 3, 7, 8], c: [0, 4, 3, 1], bpm: 50, d0: .4 }, end: { r: 62, s: [0, 2, 4, 7, 9], c: [0, 4, 3, 0], bpm: 52, d0: .6 },
  dawn: { r: 62, s: [0, 2, 4, 7, 9], c: [0, 3, 1, 4], d: [3, 0, 4, 1], bpm: 66, l: 'flute', A: '0.2.4...3.2.....0.2.5...4.2.1...', B: '7...5.4.5...2...4...3.1.2.......', w: '0.4.2.45', k: 'k...s...' },
  noon: { r: 64, s: [0, 2, 4, 6, 7, 9, 11], c: [0, 4, 1, 5], d: [3, 0, 5, 4], bpm: 80, l: 'pluck', A: '0.0.24.2.0.24...4.4.2.1.2.0.4...', B: '7.7.4.2.4.6.7...9.7.6.4.4.2.0...', w: '0040204.', k: 'k.sk.ks.' },
  amber: { r: 57, s: [0, 2, 3, 5, 7, 8, 10], c: [0, 5, 3, 4], d: [5, 6, 0, 4], bpm: 76, l: 'reed', A: '0..04..3..2.0...0..04..5..4.2...', B: '7..64..4..2.2...4..32..1..0.....', w: '00.00.04', k: 'k.sskss.' },
  storm: { r: 60, s: [0, 1, 3, 5, 7, 8, 10], c: [0, 1, 5, 3], d: [5, 3, 1, 0], bpm: 72, l: 'air', A: '0.....4...2.....7.....4.........', B: '7.4.2...7.4.2...9...7...4.......', w: '0..0..0.', k: 't..t....' },
  dusk: { r: 59, s: [0, 2, 3, 7, 8], c: [0, 3, 4, 1], d: [4, 0, 3, 0], bpm: 60, l: 'glass', A: '4...3.2...0.....2...1.0.........', B: '5.4.2...5.4.2...7.....5.4.......', w: '0...2...', k: 'k.......' },
  night: { r: 62, s: [0, 2, 3, 5, 7, 8, 11], c: [0, 5, 3, 4], d: [3, 0, 5, 4], bpm: 84, l: 'horn', A: '0.2.4.7.6.4.4...4.2.2.1.2.0.....', B: '7.7.9.7.4...2...7.7.9.7.4.......', w: '00407042', k: 'k.kt.kst' },
};
export const CALM = { title: 1, memory: 1, end: 1 }; // these stay a bare music box
const M = '0242143.025421..', KEEP = '0..4..2.0..4..7.', num = (q) => q === '.' ? -1 : +q;
// eight passages of eight bars: which melody, how much music box, how much of the island's instrument, arpeggio, pulse
const FORM = [['A', 1, 0, 0, .7], ['A', .35, 1, 0, 1], ['B', 1, 0, 1, 1], ['M', .7, 0, 0, 0], ['A', 1, .7, 1, 1], ['B', .3, 1, 1, 1], ['M', 1, .5, 0, 1], ['A', .8, 0, 1, .5]];

export const MUSIC = {
  beatOf() { const S = SONG[this.song] ?? SONG.dawn; return 60 / (S.bpm * (CALM[this.song] ? 1 : 1.12 + this.fightT * .36 + this.rage * .1)) / (this.still ? .9 : 2); }, // time dilation slows the music too
  compose(t, i, beat) {
    const S = SONG[this.song] ?? SONG.dawn, H = SONG[this.alt] ?? S, calm = CALM[this.song], bar = Math.floor(i / 8), n = H.s.length, deg = (x) => H.r + H.s[((x % n) + n) % n] + 12 * Math.floor(x / n), F = calm ? 0 : this.fightT, G = this.rage, h = Math.sin(i * 12.9898 + bar * .7) * 43758.5453, rnd = h - Math.floor(h), tri = n < 6 ? [0, 1, 3] : [0, 2, 4];
    const [name, box, ld, arp, pl] = calm ? ['M', 1, 0, 0, 0] : FORM[Math.floor(bar / 8) % 8], ch = (name === 'B' ? S.d : H.c)[Math.floor(bar / 2) % 4];
    if (i % 16 === 0 || this.lead0) this.pad([...tri.map((k) => deg(ch + k) - 12), deg(ch) - 24], t, beat * (16 - i % 16), .017 + F * .006); this.lead0 = 0;
    if (i % 2 === 0) this.noise({ f: i % 4 ? 2600 : 3400, q: 7, t, d: .03, v: .03 + F * .02, r: .25 }); // the clock never stops
    if (calm) { const sec = Math.floor(bar / 8) % 3, m = num(M[(i + sec * 4) % 16]); if (m >= 0 && rnd < S.d0) this.box(deg(ch + m + (sec === 1 ? 2 : 0)) + 12, t + rnd * .012, .06 * (.65 + rnd * .5), (rnd - .5) * .9); if (i % 8 === 0) this.box(deg(ch), t, .05); if (i % 16 === 10 && rnd > .4) this.box(deg(ch + 4) + 24, t, .022, .5); return; }
    const cm = ch * 2 > n ? ch - n : ch, L = name === 'M' ? M + M : S[name], j = i % 32, m = num(L[j]), again = bar % 8 > 3; let len = 1; while (len < 8 && L[(j + len) % 32] === '.') len++;
    if (m >= 0) { if (box && rnd < .96) this.box(deg(cm + m) + 12, t + rnd * .012, .068 * box * (.75 + rnd * .4), (rnd - .5) * .7); if (ld) this.lead(S.l, deg(cm + m), t, beat * Math.min(6, len) * .95, .05 * ld); }
    else if (again && rnd < .22 && num(L[(j + 1) % 32]) >= 0) this.box(deg(cm + num(L[(j + 1) % 32]) + 1) + 12, t + beat * .5, .028, .4); // the second time a little grace note
    if (i % 8 === 0) this.box(deg(ch), t, .045); if (arp && i % 2) this.box(deg(cm + tri[(i >> 1) % 3]) + 24, t, .016 + F * .008, i % 4 > 1 ? .6 : -.6); if (i % 16 === 10 && rnd > .5) this.box(deg(ch + tri[2]) + 24, t, .02, .5);
    const w = Math.max(pl, F) * (1 - F * .8), o = { out: this.mg, r: 0 }; // each island walks at its own pace
    if (w > 0) { const k = S.k[i % 8], b = num(S.w[i % 8]); if (k === 'k') this.tone({ ...o, f: 84, f2: 44, t, d: .2, v: .15 * w }); if (k === 't') this.tone({ ...o, f: 104, f2: 58, t, d: .4, v: .13 * w }); if (k === 's') this.noise({ f: 2100, q: .9, t, d: .07, v: .022 * w, r: .4 }); if (b >= 0 && F < .5) this.tone({ ...o, f: mtof(deg(ch + b) - 24), type: 'triangle', t, d: beat * 1.1, v: (i % 2 ? .04 : .06) * pl * (1 - F * 2) }); if (i % 2 && rnd > .4) this.noise({ f: 6200, q: 1.4, t, d: .025, v: .014 + F * .012, r: .1 }); }
    if (F > .2) this.battle(t, i, bar, beat, deg, ch, F, G, tri, S);
  },
  lead(k, m, t, d, v) {
    const o = { t, out: this.mg, rev: this.rm }, f = mtof(m);
    if (k === 'flute') { this.tone({ ...o, f: f * 2, d: d + .15, v: v * .9, a: .06, type: 'triangle', r: .8 }); this.noise({ f: f * 4, q: 3, t, d: .12, v: v * .12, a: .03, r: .3 }); }
    else if (k === 'pluck') { this.saw(f * 2, t, .24, v * .7, 1500, this.rm); this.tone({ ...o, f: f * 2, d: .4, v: v * .8, type: 'triangle' }); }
    else if (k === 'reed') { this.saw(f, t, d + .08, v * 1.05, 620, this.rm); this.tone({ ...o, f, d: d + .1, v: v * .7, type: 'triangle', a: .02 }); }
    else if (k === 'air') { this.tone({ ...o, f: f * 2, d: d + .9, v: v * .8, a: .22, r: 1.2 }); this.tone({ ...o, f: f * 2.012, d: d + .9, v: v * .5, a: .3, r: 1.2 }); }
    else if (k === 'glass') { this.tone({ ...o, f: f * 2, d: 1.7, v: v * .85, a: .012, r: 1.2 }); this.tone({ ...o, f: f * 5.52, d: .7, v: v * .18, r: 1 }); }
    else { this.saw(f, t, d + .15, v * .8, 760, this.rm); this.saw(f * 1.5, t, d * .8, v * .3, 600, this.rm); this.box(m + 12, t, v * .5); }
  },
  // drums, a driving bass and brass-like stabs; thicker with every wound a boss takes. Keepers limp in three, three, two and have a tune of their own
  battle(t, i, bar, beat, deg, ch, F, G, tri, S) {
    const s = i % 8, keep = this.foe === 'k', fill = bar % 4 === 3 && s > 3, kick = (q, v) => { this.tone({ f: 118, f2: 40, t: q, d: .24, v: v * F, out: this.mg, rev: null, r: 0 }); this.noise({ f: 3200, q: .8, t: q, d: .016, v: .05 * F, r: 0 }); }, tom = (q, f, v) => { this.tone({ f, f2: f * .52, t: q, d: .3, v: v * F, out: this.mg, rev: this.rm, r: .3 }); this.noise({ f: f * 5, q: 1, t: q, d: .05, v: v * .18 * F, r: .2 }); }, snare = (q, v) => { this.noise({ f: 1900, q: .6, t: q, d: .15, v: v * F, r: .5 }); this.tone({ f: 210, f2: 150, t: q, d: .08, v: v * .9 * F, out: this.mg, r: 0 }); };
    if (keep ? s === 0 || s === 3 || s === 6 : s % 2 === 0) kick(t, s === 0 ? .36 : .27); if (s === 3 || (G > .3 && s === 7)) kick(t + beat / 2, .2); if (keep ? s === 4 : s === 2 || s === 6) snare(t, .12); if (fill) { tom(t, 170 - s * 12, .26); tom(t + beat / 2, 150 - s * 12, .2); } else if (s === 3 || s === 5) tom(t, s === 3 ? 96 : 78, .2);
    for (const q of [0, .5]) { this.noise({ f: 7600, q: 1.2, t: t + beat * q, d: q ? .03 : .045, v: (q ? .016 : .028) * F, r: .05 }); const o = [0, 0, 7, 0, 0, 4, 0, 7][s] && !q ? 12 : 0, f = mtof(deg(ch + (s === 7 ? 1 : 0)) - 24 + o); this.saw(f, t + beat * q, beat * .46, (q ? .05 : .085) * F, 340 + G * 500 + (q ? 0 : 260)); }
    if (keep) { const m = num(KEEP[i % 16]); if (m >= 0) { this.box(deg(ch + m) + 24, t, .05 * F, i % 4 ? .5 : -.5); this.saw(mtof(deg(ch + m)), t, beat * 1.5, .036 * F, 1100, this.rm); } if (s === 5 || s === 7) this.noise({ f: 1900, q: 6, t, d: .04, v: .1 * F, r: .5 }); if (i % 32 === 0) this.tone({ f: mtof(deg(ch) - 12), t, d: 2.6, v: .12 * F, out: this.mg, rev: this.rm }); }
    else if (s === 0 || s === 3 || (s === 6 && bar % 2)) for (const k of tri) this.saw(mtof(deg(ch + k)), t, beat * (s === 0 ? 1.4 : .7), .024 * F * (1 + G * .5), 1500 + G * 900, this.rm);
    if (this.foe === 'b' && i % 2 === 0) { const m = num((bar % 16 < 8 ? S.A : S.B)[(i >> 1) % 32]); if (m >= 0) this.saw(mtof(deg(ch + m)), t, beat * 2.6, .042 * F * (1 + G * .4), 1200 + G * 700, this.rm); } // a boss knows the island's song too, and sings it slower
    if (G > .3 && i % 2 === 0) this.box(deg(ch + [0, 4, 2, 5][(i / 2) % 4]) + 24, t, .03 * F, i % 4 ? .5 : -.5); if (bar % 8 === 0 && s === 0) this.noise({ f: 5200, q: .3, t, d: 1.5, v: .07 * F, r: .8, type: 'highpass' });
  },
};
