// The edit: one bar = 3 s (80 bpm). Shots in order [id, seconds], captions [from, to, text, style], and what the music does.
exports.SHOTS = [['fall', 3], ['fall2', 3], ['eyes', 3], ['dawn', 6], ['loop', 12], ['swap', 3], ['wall', 3], ['fly', 6], ['mirror', 3], ['pend', 3], ['mill', 3], ['k0', 3], ['k2', 3], ['k4', 3], ['arms', 3], ['command', 3], ['pride', 3], ['wrath', 3], ['fear', 3], ['guilt', 3], ['power', 6], ['stand', 4.5], ['self', 4.5], ['title', 9]];
exports.TEXT = [
  [1.4, 5.6, 'Egy nap, ami nem akar véget érni.'], [6.6, 8.8, 'Felébredsz.'], [10, 14.4, 'Ne keress másokat. Itt csak te vagy.'], [15.5, 18.9, 'Tedd le a horgonyt.'], [19.6, 21.9, 'Tekerd vissza az időt.'], [22.4, 26.4, 'A múltad megismétli, amit tettél.'],
  [27.4, 30.6, 'Válts idősíkot a levegőben.'], [33.4, 38.4, 'Hat sziget. Egyetlen nap, hajnaltól éjfélig.'], [39.4, 41.8, 'A tükör nem hazudik.'], [42.5, 47.3, 'Ingák és óriáskerekek közt visz az út.'], [48.6, 53.4, 'Minden szigeten őrző állja az utadat.'], [57.4, 59.7, 'Három fegyver'], [60.7, 65.7, 'Hat emlék, ami nem enged el'], [75.6, 79.2, 'Csapj le együtt a múltaddal.'], [81.4, 85.2, 'Egy ember, négy helyen.'], [86.2, 89.7, 'Éjfélkor valaki vár rád.'],
  [90.6, 98.2, '<h1>Az utolsó hurok</h1>', 'title'], [92.6, 98.2, '<b>Játszd a böngésződben</b><i>botondjani.github.io/3d-jatek</i><u>Számítógépen, kontrollerrel vagy telefonon</u>', 'end'],
];
let t = 0; exports.AT = exports.SHOTS.map(([id, d]) => { const a = t; t += d; return [id, a, d]; }); exports.LEN = t;
