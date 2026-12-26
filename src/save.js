// The save: two copies, and nothing in them is believed before it has been looked at.
import { CAPES } from './hero.js';
export const KEY = 'last-loop-1'; const B = KEY + '-b';
const kind = (x) => Array.isArray(x) ? 'a' : typeof x === 'number' ? Number.isFinite(x) ? 'n' : '?' : x === null ? '?' : typeof x, int = (x, m) => Math.max(0, Math.min(m, Math.floor(x)));
const like = (s, d) => { for (const k in d) if (k in s && kind(s[k]) !== kind(d[k]) && !(typeof d[k] === 'number' && typeof s[k] === 'boolean')) delete s[k]; return s; };
export function mend(s, d) { // d: what a fresh game looks like. Whatever has the wrong shape falls back to it
  if (kind(s) !== 'object') return null; like(s, d); if (s.opt) like(s.opt, d.opt); if (s.lev) like(s.lev, d.lev); if (s.run) { like(s.run, d.run); for (const k in d.run) if (kind(d.run[k]) === 'a' && s.run[k] && (s.run[k].length !== 6 || s.run[k].some((x) => kind(x) !== 'n'))) delete s.run[k]; s.run = { ...d.run, ...s.run }; }
  if (s.seen && (s.seen.length !== 6 || s.seen.some((x) => !/^[01]*$/.test(x)))) delete s.seen; if (s.gifts && s.gifts.some((x) => !(x >= 0 && x < 6))) delete s.gifts; if ('lvl' in s) s.lvl = int(s.lvl, 5); if ('max' in s) s.max = int(s.max, 5); if ('cp' in s) s.cp = int(s.cp, 99); if (s.weapon && !['sword', 'dual', 'scythe'].includes(s.weapon)) delete s.weapon; if (s.cape && !CAPES[s.cape]) delete s.cape; if (s.opt?.q !== undefined) s.opt.q = int(s.opt.q, 3); if (s.opt?.diff !== undefined) s.opt.diff = int(s.opt.diff, 2); return s;
}
// the save as a line of text, to carry to another machine. What belongs to the machine (sound, picture, controller) stays behind; a sum at the end tells if a piece was lost on the way
const sum = (x) => { let h = 7; for (let i = 0; i < x.length; i++) h = (h * 31 + x.charCodeAt(i)) >>> 0; return h.toString(36); };
export function pack({ opt, lev, ...r }) { const x = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({ ...r, opt: { diff: opt.diff } })))).replace(/=/g, ''); return `LL1.${x}.${sum(x)}`; }
export function unpack(text, d) { try { const m = /LL1\.([\w+/]+)\.([0-9a-z]+)/.exec(text.replace(/\s/g, '')); if (!m || sum(m[1]) !== m[2]) return null; return mend(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0)))), d); } catch { return null; } }
let good = null; // the last text that was known to be sound: the next save keeps it as the spare
export function read(d) { // [save or null, 1 if the spare had to help]
  let had = 0; for (const [i, k] of [KEY, B].entries()) try { const x = localStorage.getItem(k); if (x === null) continue; if (!i) had = 1; const s = mend(JSON.parse(x), d); if (s) { good = x; return [s, i && had]; } } catch { had = 1; } return [null, had];
}
export function write(S) { try { const x = JSON.stringify(S); if (good && good !== x) localStorage.setItem(B, good); localStorage.setItem(KEY, x); good = x; } catch { /* private mode, or full */ } }
