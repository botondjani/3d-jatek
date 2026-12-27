// The edit: one bar = 3 s (80 bpm). Shots in order [id, seconds, how long it melts out of the one before], captions [from, to, text, style].
exports.SHOTS = [['fall', 15], ['eyes', 3, 1.5], ['dawn', 6, .9], ['loop', 12, .9], ['fly0', 3], ['fly1', 3, 1.2], ['fly2', 3, 1.2], ['fly3', 3, 1.2], ['mill', 4.5, .9], ['mirror', 4.5, .9], ['still', 12], ['storm', 9], ['command', 4.5], ['pride', 4.5, .7], ['wrath', 4.5, .7], ['fear', 4.5, .7], ['guilt', 4.5, .7], ['power', 6], ['blast', 6, .7], ['stand', 4.5, .9], ['self', 4.5, .9], ['title', 9]];
exports.TEXT = [
  [3, 8, 'Egy nap, ami nem akar véget érni.'], [30.6, 34.8, 'A múltad veled marad.'], [38, 43, 'Hat sziget. Egyetlen nap.'], [63.6, 68, 'A világ lelassul. Te nem.'], [71, 76, 'A múltad melletted harcol.'], [80, 85, 'Hat emlék, ami nem enged el.'], [109.9, 112.3, 'Van, amit el kell engedni.'], [118.2, 121, 'Éjfélkor valaki vár rád.'],
  [122.5, 129.9, '<h1>Az utolsó hurok</h1>', 'title'], [124.5, 129.9, '<i>botondjani.github.io/3d-jatek</i>', 'end'],
];
// a shot plays on for as long as the next one takes to melt in: id, start, seconds, melt, seconds to render
let t = 0; exports.AT = exports.SHOTS.map(([id, d, x = 0], i, S) => { const a = t; t += d; return [id, a, d, x, d + (S[i + 1]?.[2] ?? 0)]; }); exports.LEN = t;
