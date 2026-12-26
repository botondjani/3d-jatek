// Who is it? Every memory, every keeper and every machine calls and warns in its own way. roar: it wakes or changes; warn: it is about to strike.
// (a: the synth, t: now, T: tone, N: noise, p: pitch; r and w: how loud, so that all of them carry equally far)
const ticks = (a, t, n, g, f = 3400, v = .16) => { for (let i = 0; i < n; i++) a.noise({ f, q: 9, t: t + i * g, d: .03, v }); };
export const VOICE = {
  // the six memories
  b0: { w: 1.3, // command: a war horn and three drums
    roar(a, t, T) { for (const [i, f] of [110, 165, 220].entries()) a.saw(f, t + i * .26, 1.3 - i * .2, .13, 520); for (let i = 0; i < 3; i++) T({ t: t + i * .26, f: 92, f2: 38, d: .4, v: .4 }); }, warn(a, t) { a.saw(220, t, .14, .1, 800); a.saw(330, t + .12, .26, .1, 900); } },
  b1: { w: 2, // pride: a fanfare, and a room that rises to its feet
    roar(a, t, T, N) { for (const [i, m] of [67, 71, 74, 79].entries()) { a.box(m, t + i * .1, .14); a.saw(196 * 2 ** ((m - 67) / 12), t + i * .1, 1.2 - i * .1, .045, 1500); } N({ f: 5200, q: .3, d: 1.6, v: .12, a: .25, type: 'highpass' }); for (let i = 0; i < 22; i++) a.noise({ f: 1100 + Math.random() * 900, q: 1.4, t: t + .4 + Math.random() * 1.1, d: .03, v: .07 }); }, warn(a, t, T) { T({ f: 1568, d: .6, v: .07, type: 'triangle' }); T({ t: t + .09, f: 2093, d: .6, v: .06, type: 'triangle' }); } },
  b2: { w: 1.6, // wrath: iron torn slowly
    roar(a, t, T, N, p) { T({ f: 74 * p, f2: 36, d: 1.4, v: .28, type: 'sawtooth' }); T({ f: 111 * p, f2: 49, d: 1.2, v: .1, type: 'square' }); N({ f: 300, f2: 900, q: .8, d: 1.2, v: .34, a: .2 }); for (const f of [831, 1273, 1871]) T({ f, d: 1.5, v: .06 }); }, warn(a, t, T, N) { T({ f: 78, f2: 170, d: .34, v: .13, type: 'sawtooth', a: .05 }); N({ f: 380, f2: 1000, q: 1.2, d: .32, v: .15, a: .16 }); } },
  b3: { w: 1.6, // fear: whispers, and a note that will not hold still
    roar(a, t, T, N) { for (let i = 0; i < 9; i++) N({ t: t + i * .13, f: 1500 + Math.random() * 3000, q: 4, d: .26, v: .17, a: .1 }); T({ f: 55, d: 1.7, v: .26, a: .2 }); T({ f: 58.6, d: 1.7, v: .24, a: .2 }); T({ f: 1244, f2: 1170, d: 1.5, v: .035, a: .4 }); }, warn(a, t, T, N) { N({ f: 900, f2: 4300, q: 1.5, d: .42, v: .2, a: .34 }); } },
  b4: { w: 1.7, // guilt: glass remembering that it was whole
    roar(a, t, T, N) { for (const f of [523, 554, 784, 1108]) T({ f, d: 1.7, v: .07, a: 1 }); N({ f: 6500, f2: 3800, q: .8, d: 1.3, v: .1, a: 1.1 }); a.box(98, t + 1.1, .12); a.box(93, t + 1.18, .1); }, warn(a, t, T) { T({ f: 1318, d: .5, v: .07 }); T({ f: 1397, d: .5, v: .06, a: .08 }); } },
  b5: { w: 1.1, // yourself: your own tune, too fast and too low
    roar(a, t, T, N) { for (const [i, m] of [62, 65, 69, 65, 64, 69, 67].entries()) { a.box(m, t + i * .075, .13); a.box(m - 12, t + i * .075, .08); } T({ f: 110, f2: 34, d: 1.5, v: .34 }); N({ f: 300, f2: 6000, q: 1.8, d: .55, v: .16, a: .5 }); }, warn(a, t, T) { ticks(a, t, 2, .12, 3600, .22); a.box(81, t + .02, .09); } },
  // the six keepers
  k0: { w: 5, roar(a, t, T, N) { for (const [k, v] of [[1, .3], [2.01, .16], [2.76, .1], [5.4, .05]]) T({ f: 98 * k, d: 2.8, v }); N({ f: 700, f2: 980, q: 14, d: .6, v: .2, a: .2 }); }, warn(a, t, T, N) { N({ f: 620, f2: 1050, q: 14, d: .4, v: .26, a: .15 }); ticks(a, t + .1, 2, .16, 2100, .2); } },
  k1: { w: 1.7, r: 1.8, roar(a, t, T) { T({ f: 110, f2: 880, d: 1.5, v: .12, a: 1.1, type: 'triangle' }); for (let i = 0; i < 14; i++) a.noise({ f: 1500 + i * 120, q: 5, t: t + 1.4 * Math.sqrt(i / 14), d: .035, v: .16 }); }, warn(a, t, T) { T({ f: 300, f2: 760, d: .3, v: .1, type: 'triangle', a: .1 }); ticks(a, t, 4, .06, 2600, .1); } },
  k2: { w: 2.5, roar(a, t, T, N) { for (let i = 0; i < 5; i++) { T({ t: t + i * .12, f: [311, 466, 370, 554, 233][i], d: .5, v: .06, type: 'square' }); N({ t: t + i * .12, f: 3000, q: 1.4, d: .07, v: .22 }); } T({ f: 78, f2: 40, d: .9, v: .35 }); }, warn(a, t, T) { for (const i of [0, .13]) { T({ t: t + i, f: 466, d: .16, v: .05, type: 'square' }); T({ t: t + i, f: 1175, d: .12, v: .04, type: 'triangle' }); } } },
  k3: { w: 3.4, r: 2.6, roar(a, t, T, N) { T({ f: 1500, f2: 760, d: .34, v: .07, type: 'sawtooth', a: .03 }); T({ t: t + .24, f: 1850, f2: 600, d: .8, v: .08, type: 'sawtooth', a: .04 }); N({ f: 2600, f2: 900, q: 2, d: .9, v: .18, a: .06 }); N({ f: 200, f2: 60, q: .4, d: 1.8, v: .3 }); }, warn(a, t, T, N) { T({ f: 950, f2: 1650, d: .24, v: .06, type: 'sawtooth', a: .04 }); N({ f: 1800, f2: 3400, q: 2, d: .24, v: .1 }); } },
  k4: { w: 2.6, roar(a, t) { for (const [i, m] of [98, 95, 93, 90, 88, 86].entries()) { a.box(m, t + i * .06, .11, i % 2 ? .6 : -.6); a.box(m, t + .42 - i * .05, .05, i % 2 ? -.6 : .6); } a.noise({ f: 7000, f2: 2600, q: .8, t, d: .8, v: .12 }); }, warn(a, t, T) { T({ f: 2093, d: .34, v: .05 }); T({ t: t + .07, f: 2217, d: .34, v: .045 }); } },
  k5: { w: .8, roar(a, t, T, N, p) { for (let i = 0; i < 3; i++) { T({ t: t + i * .34, f: 70 * p, f2: 36, d: .26, v: .5 }); T({ t: t + i * .34 + .13, f: 60 * p, f2: 32, d: .2, v: .32 }); } a.saw(73 * p, t, 1.5, .09, 420); a.saw(110 * p, t + .3, 1.2, .06, 420); }, warn(a, t, T, N, p) { T({ f: 74 * p, f2: 48, d: .16, v: .34 }); T({ t: t + .11, f: 88 * p, f2: 56, d: .16, v: .34 }); T({ f: 392, f2: 466, d: .28, v: .05, type: 'triangle' }); } },
  // the machines
  guard: { w: 2.4, warn(a, t, T, N, p) { T({ f: 330 * p, f2: 392 * p, d: .26, v: .07, type: 'triangle' }); N({ f: 1300 * p, q: 5, d: .05, v: .2 }); N({ t: t + .1, f: 1700 * p, q: 5, d: .05, v: .16 }); } },
  ticker: { w: 4, warn(a, t) { for (let i = 0; i < 6; i++) a.noise({ f: 2800 + i * 260, q: 9, t: t + .4 * (1 - (1 - i / 6) ** 1.7), d: .03, v: .22 }); } },
  warden: { warn(a, t, T) { for (const [f, v] of [[587, .1], [1175, .06], [1760, .04]]) T({ f, d: .9, v }); } },
  eater: { w: .8, warn(a, t, T, N) { T({ f: 190, f2: 74, d: .4, v: .2, a: .04 }); N({ f: 500, f2: 1600, q: 3, d: .34, v: .14, a: .2 }); } },
  mirage: { w: 2, warn(a, t, T) { T({ f: 988, f2: 1244, d: .4, v: .05, a: .1 }); T({ f: 996, f2: 1236, d: .4, v: .05, a: .1 }); } },
  echo: { w: .7, warn(a, t) { a.box(74, t, .1); a.box(74, t + .16, .05); } }, twin: { w: .7, warn(a, t) { a.box(78, t, .1, -.4); a.box(85, t + .05, .1, .4); } },
};
