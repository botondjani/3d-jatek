// The edit: one bar = 3 s (80 bpm). Shots in order [id, seconds], captions [from, to, text, style], and what the music does.
exports.SHOTS = [['fall', 3], ['fall2', 3], ['eyes', 3], ['dawn', 6], ['loop', 12], ['fly', 9], ['mill', 4.5], ['mirror', 4.5], ['still', 9], ['fight', 6], ['k0', 3], ['k2', 3], ['command', 3], ['pride', 3], ['wrath', 3], ['fear', 3], ['guilt', 3], ['power', 6], ['blast', 6], ['stand', 4.5], ['self', 4.5], ['title', 9]];
exports.TEXT = [
  [1.6, 5.4, 'Egy nap, ami nem akar véget érni.'], [98.4, 101.4, 'Éjfélkor valaki vár rád.'],
  [103, 110.4, '<h1>Az utolsó hurok</h1>', 'title'], [105, 110.4, '<i>botondjani.github.io/3d-jatek</i>', 'end'],
];
let t = 0; exports.AT = exports.SHOTS.map(([id, d]) => { const a = t; t += d; return [id, a, d]; }); exports.LEN = t;
