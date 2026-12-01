// Two-phase cube solver tuned for short scrambles: Kociemba's split (reach the subgroup H = <U, D, R2, L2, F2, B2>,
// then solve inside H) searched with a shrinking total bound, from six views of the cube (three axes, cube and its
// inverse), so that the shortest split any view offers wins. Every budget is a node count: no clock, no randomness,
// so the same cube always gets the same answer.

// Corners URF UFL ULB UBR DFR DLF DBL DRB = 0..7; edges UR UF UL UB DR DF DL DB FR FL BL BR = 0..11.
type Cubie = { cp: number[]; co: number[]; ep: number[]; eo: number[] };

const FACE = 'URFDLB';
const SUFFIX = ['', '2', "'"];

const num = (s: string): number[] => s.split(',').map(Number);

// The six clockwise quarter turns as cubie replacements (position i receives the piece from position cp[i]).
const BASE: Cubie[] = [
  { cp: num('3,0,1,2,4,5,6,7'), co: num('0,0,0,0,0,0,0,0'), ep: num('3,0,1,2,4,5,6,7,8,9,10,11'), eo: num('0,0,0,0,0,0,0,0,0,0,0,0') },
  { cp: num('4,1,2,0,7,5,6,3'), co: num('2,0,0,1,1,0,0,2'), ep: num('8,1,2,3,11,5,6,7,4,9,10,0'), eo: num('0,0,0,0,0,0,0,0,0,0,0,0') },
  { cp: num('1,5,2,3,0,4,6,7'), co: num('1,2,0,0,2,1,0,0'), ep: num('0,9,2,3,4,8,6,7,1,5,10,11'), eo: num('0,1,0,0,0,1,0,0,1,1,0,0') },
  { cp: num('0,1,2,3,5,6,7,4'), co: num('0,0,0,0,0,0,0,0'), ep: num('0,1,2,3,5,6,7,4,8,9,10,11'), eo: num('0,0,0,0,0,0,0,0,0,0,0,0') },
  { cp: num('0,2,6,3,4,1,5,7'), co: num('0,1,2,0,0,2,1,0'), ep: num('0,1,10,3,4,5,9,7,8,2,6,11'), eo: num('0,0,0,0,0,0,0,0,0,0,0,0') },
  { cp: num('0,1,3,7,4,5,2,6'), co: num('0,0,1,2,0,0,2,1'), ep: num('0,1,2,11,4,5,6,10,8,9,3,7'), eo: num('0,0,0,1,0,0,0,1,0,0,1,1') },
];

export const identity = (): Cubie => ({
  cp: [0, 1, 2, 3, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0],
  ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
});

/** a then b (b's replacement applied to a). */
export function mul(a: Cubie, b: Cubie): Cubie {
  const r = identity();
  for (let i = 0; i < 8; i++) { r.cp[i] = a.cp[b.cp[i]]; r.co[i] = (a.co[b.cp[i]] + b.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { r.ep[i] = a.ep[b.ep[i]]; r.eo[i] = (a.eo[b.ep[i]] + b.eo[i]) % 2; }
  return r;
}

export function inverse(a: Cubie): Cubie {
  const r = identity();
  for (let i = 0; i < 8; i++) { r.cp[a.cp[i]] = i; r.co[a.cp[i]] = (3 - a.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { r.ep[a.ep[i]] = i; r.eo[a.ep[i]] = a.eo[i]; }
  return r;
}

const same = (a: Cubie, b: Cubie): boolean =>
  a.cp.every((v, i) => v === b.cp[i]) && a.co.every((v, i) => v === b.co[i]) &&
  a.ep.every((v, i) => v === b.ep[i]) && a.eo.every((v, i) => v === b.eo[i]);

/** The 18 moves, index 3 * face + k: k = 0 quarter clockwise, 1 half, 2 quarter counter-clockwise. */
export const MOVES: Cubie[] = [];
for (let f = 0; f < 6; f++) {
  let c = BASE[f];
  for (let k = 0; k < 3; k++) { MOVES.push(c); c = mul(c, BASE[f]); }
}

export const isSolved = (c: Cubie): boolean => same(c, identity());
export const applyMoves = (c: Cubie, ms: number[]): Cubie => ms.reduce((x, m) => mul(x, MOVES[m]), c);
export const moveName = (m: number): string => FACE[(m / 3) | 0] + SUFFIX[m % 3];

// Facelet indices of each corner and edge position (U R F D L B faces of nine), the first one on the U or D face.
const U = 0, R = 9, F = 18, D = 27, L = 36, B = 45;
const CF = [[U + 8, R + 0, F + 2], [U + 6, F + 0, L + 2], [U + 0, L + 0, B + 2], [U + 2, B + 0, R + 2],
  [D + 2, F + 8, R + 6], [D + 0, L + 8, F + 6], [D + 6, B + 8, L + 6], [D + 8, R + 8, B + 6]];
const EF = [[U + 5, R + 1], [U + 7, F + 1], [U + 3, L + 1], [U + 1, B + 1], [D + 5, R + 7], [D + 1, F + 7],
  [D + 3, L + 7], [D + 7, B + 7], [F + 5, R + 3], [F + 3, L + 5], [B + 5, L + 3], [B + 3, R + 5]];
const CC = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EC = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

/** The cubie form of a 54-letter facelet string, or null when it names no legal cube. */
export function fromFacelets(s: string): Cubie | null {
  if (!/^[URFDLB]{54}$/.test(s)) return null;
  const c = identity();
  for (let i = 0; i < 8; i++) {
    let o = 0;
    while (o < 3 && s[CF[i][o]] !== 'U' && s[CF[i][o]] !== 'D') o++;
    if (o === 3) return null;
    const a = s[CF[i][(o + 1) % 3]], b = s[CF[i][(o + 2) % 3]];
    const j = CC.findIndex((n) => n[1] === a && n[2] === b);
    if (j < 0) return null;
    c.cp[i] = j; c.co[i] = o;
  }
  for (let i = 0; i < 12; i++) {
    const a = s[EF[i][0]], b = s[EF[i][1]];
    let j = EC.findIndex((n) => n[0] === a && n[1] === b), o = 0;
    if (j < 0) { j = EC.findIndex((n) => n[0] === b && n[1] === a); o = 1; }
    if (j < 0) return null;
    c.ep[i] = j; c.eo[i] = o;
  }
  return c;
}

export function toFacelets(c: Cubie): string {
  const s: string[] = [];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 9; k++) s[9 * f + k] = FACE[f];
  for (let i = 0; i < 8; i++) for (let o = 0; o < 3; o++) s[CF[i][(o + c.co[i]) % 3]] = CC[c.cp[i]][o];
  for (let i = 0; i < 12; i++) for (let o = 0; o < 2; o++) s[EF[i][(o + c.eo[i]) % 2]] = EC[c.ep[i]][o];
  return s.join('');
}

// ---------------------------------------------------------------- coordinates

const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];
const CHOOSE: number[][] = [];
for (let n = 0; n < 13; n++) { CHOOSE.push([]); for (let k = 0; k < 5; k++) CHOOSE[n].push(k === 0 ? 1 : n === 0 ? 0 : CHOOSE[n - 1][k - 1] + CHOOSE[n - 1][k]); }

function permRank(a: number[], n: number): number {
  let r = 0;
  for (let i = 0; i < n; i++) { let c = 0; for (let j = i + 1; j < n; j++) if (a[j] < a[i]) c++; r = r * (n - i) + c; }
  return r;
}
function permUnrank(r: number, n: number): number[] {
  const left: number[] = []; for (let i = 0; i < n; i++) left.push(i);
  const out: number[] = [];
  for (let i = 0; i < n; i++) { const f = FACT[n - 1 - i]; const c = (r / f) | 0; r -= c * f; out.push(left.splice(c, 1)[0]); }
  return out;
}

const twistOf = (c: Cubie): number => { let t = 0; for (let i = 0; i < 7; i++) t = t * 3 + c.co[i]; return t; };
const flipOf = (c: Cubie): number => { let t = 0; for (let i = 0; i < 11; i++) t = t * 2 + c.eo[i]; return t; };
function setTwist(c: Cubie, t: number): void {
  let s = 0; for (let i = 6; i >= 0; i--) { c.co[i] = t % 3; s += c.co[i]; t = (t / 3) | 0; } c.co[7] = (3 - (s % 3)) % 3;
}
function setFlip(c: Cubie, t: number): void {
  let s = 0; for (let i = 10; i >= 0; i--) { c.eo[i] = t & 1; s += c.eo[i]; t >>= 1; } c.eo[11] = s & 1;
}
// Slice coordinate (0..11879): which 4 positions hold the FR FL BL BR edges (a combination, 0 when they are home) times
// 24, plus the order of those four edges read by position. Phase 1 uses its /24 part, phase 2 its %24 part.
function sliceOf(c: Cubie): number {
  let a = 0, x = 0; const order: number[] = [];
  for (let j = 11; j >= 0; j--) if (c.ep[j] >= 8) { a += CHOOSE[11 - j][x + 1]; x++; }
  for (let j = 0; j < 12; j++) if (c.ep[j] >= 8) order.push(c.ep[j] - 8);
  return a * 24 + permRank(order, 4);
}
function setSlice(c: Cubie, v: number): void {
  let a = (v / 24) | 0; const order = permUnrank(v % 24, 4);
  const pos: number[] = [];
  for (let k = 3; k >= 0; k--) { let n = k; while (CHOOSE[n + 1][k + 1] <= a) n++; a -= CHOOSE[n][k + 1]; pos.push(11 - n); }
  pos.sort((p, q) => p - q);
  let u = 0, s = 0;
  for (let j = 0; j < 12; j++) c.ep[j] = pos.includes(j) ? 8 + order[s++] : u++;
}
const cornOf = (c: Cubie): number => permRank(c.cp, 8);
const udOf = (c: Cubie): number => permRank(c.ep, 8);

// ---------------------------------------------------------------- tables (all computed at start, nothing stored)

const NT = 2187, NF = 2048, NS = 495, NSS = 11880, NP = 40320;
const P2 = [0, 1, 2, 9, 10, 11, 4, 13, 7, 16]; // U U2 U' D D2 D' R2 L2 F2 B2
const IN_P2 = new Uint8Array(18); for (const m of P2) IN_P2[m] = 1;

function moveTable(n: number, set: (c: Cubie, v: number) => void, get: (c: Cubie) => number, moves: number[]): Uint16Array {
  const t = new Uint16Array(n * 18);
  for (let v = 0; v < n; v++) {
    const c = identity(); set(c, v);
    for (const m of moves) t[v * 18 + m] = get(mul(c, MOVES[m]));
  }
  return t;
}

/** Breadth-first distances from the start index over a product space a x b. */
function prune(na: number, nb: number, ma: Uint16Array, mb: Uint16Array, moves: number[]): Int8Array {
  const n = na * nb, t = new Int8Array(n).fill(-1);
  t[0] = 0; let done = 1;
  for (let d = 0; done < n; d++) {
    for (let i = 0; i < n; i++) {
      if (t[i] !== d) continue;
      const a = (i / nb) | 0, b = i - a * nb;
      for (const m of moves) {
        const j = ma[a * 18 + m] * nb + mb[b * 18 + m];
        if (t[j] < 0) { t[j] = d + 1; done++; }
      }
    }
  }
  return t;
}

const ALL = [...Array(18).keys()];
let T: {
  tw: Uint16Array; fl: Uint16Array; ss: Uint16Array; sl: Uint16Array; sp: Uint16Array; co: Uint16Array; ud: Uint16Array;
  ts: Int8Array; fs: Int8Array; tf: Int8Array; cs: Int8Array; us: Int8Array;
} | null = null;

export function tables() {
  if (T) return T;
  const tw = moveTable(NT, setTwist, twistOf, ALL);
  const fl = moveTable(NF, setFlip, flipOf, ALL);
  const ss = moveTable(NSS, setSlice, sliceOf, ALL);
  const sl = new Uint16Array(NS * 18), sp = new Uint16Array(24 * 18);
  for (let a = 0; a < NS; a++) for (const m of ALL) sl[a * 18 + m] = (ss[a * 24 * 18 + m] / 24) | 0;
  for (let b = 0; b < 24; b++) for (const m of P2) sp[b * 18 + m] = ss[b * 18 + m] % 24;
  const co = moveTable(NP, (c, v) => { c.cp = permUnrank(v, 8); }, cornOf, ALL);
  const ud = moveTable(NP, (c, v) => { const p = permUnrank(v, 8); for (let i = 0; i < 8; i++) c.ep[i] = p[i]; }, udOf, P2);
  T = {
    tw, fl, ss, sl, sp, co, ud,
    ts: prune(NT, NS, tw, sl, ALL), fs: prune(NF, NS, fl, sl, ALL), tf: prune(NT, NF, tw, fl, ALL),
    cs: prune(NP, 24, co, sp, P2), us: prune(NP, 24, ud, sp, P2),
  };
  return T;
}

// ---------------------------------------------------------------- search

// 120-degree turn of the whole cube about the URF-DBL diagonal: conjugating by it moves the U-D axis onto R-L, then F-B.
const TURN: Cubie = { cp: num('0,4,5,1,3,7,6,2'), co: num('1,2,1,2,2,1,2,1'), ep: num('1,8,5,9,3,11,7,10,0,4,6,2'), eo: num('1,0,1,0,1,0,1,0,1,1,1,1') };

// One view = the cube (or its inverse) seen with one of the three axes as U-D. Its search also follows the same cube
// seen along the other two axes (o1, o2): their phase-1 distances bound the moves still needed to solve it.
type View = {
  t: number; f: number; a: number; s: number; corner: number; ep: number[]; h: number;
  o: number[]; m1: Int8Array; m2: Int8Array; back: number[]; inv: boolean;
};

let tw = new Uint16Array(0), fl = tw, sl = tw, ss = tw, sp = tw, co = tw, ud = tw;
let ts = new Int8Array(0), fs = ts, tf = ts, cs = ts, us = ts;

const h1 = (t: number, f: number, a: number): number => {
  let h = ts[t * NS + a]; const x = fs[f * NS + a], y = tf[t * NF + f];
  if (x > h) h = x; if (y > h) h = y; return h;
};

function views(c: Cubie): View[] {
  const axis: Cubie[] = [identity()];
  axis.push(mul(axis[0], TURN)); axis.push(mul(axis[1], TURN));
  // conj[k][j][m]: move m of the cube seen along axis k, as a move of the cube seen along axis j.
  const conj = axis.map((xk) => axis.map((xj) => {
    const y = mul(inverse(xj), xk), yi = inverse(y), r = new Int8Array(18);
    for (let m = 0; m < 18; m++) { const z = mul(mul(y, MOVES[m]), yi); r[m] = MOVES.findIndex((w) => same(w, z)); }
    return r;
  }));
  const out: View[] = [];
  for (const inv of [false, true]) {
    const base = inv ? inverse(c) : c;
    const seen = axis.map((x) => mul(mul(inverse(x), base), x));
    for (let k = 0; k < 3; k++) {
      const v = seen[k], s = sliceOf(v), a = (s / 24) | 0, t = twistOf(v), f = flipOf(v);
      const j1 = (k + 1) % 3, j2 = (k + 2) % 3, o: number[] = [];
      for (const j of [j1, j2]) { const w = seen[j], sw = sliceOf(w); o.push(twistOf(w), flipOf(w), (sw / 24) | 0); }
      out.push({ t, f, a, s, corner: cornOf(v), ep: v.ep.slice(), h: h1(t, f, a), o, m1: conj[k][j1], m2: conj[k][j2], back: Array.from(conj[k][0]), inv });
    }
  }
  return out;
}

export const CFG = { views: 6 };
let nodes = 0, budget = 0, stop = false, best = 0, bestPath: number[] = [], bestView = 0;
const path = new Int8Array(40);
const eA = new Uint8Array(12), eB = new Uint8Array(12);
let V: View, VI = 0, D1 = 0;

function phase2(c: number, u: number, s: number, togo: number, last: number, depth: number): boolean {
  if (togo === 0) return c === 0 && u === 0 && s === 0;
  nodes++;
  for (let i = 0; i < 10; i++) {
    const m = P2[i], fc = (m / 3) | 0;
    if (fc === last || fc === last - 3) continue;
    const nc = co[c * 18 + m], nu = ud[u * 18 + m], ns = sp[s * 18 + m];
    let h = cs[nc * 24 + ns]; const g = us[nu * 24 + ns]; if (g > h) h = g;
    if (h >= togo) continue;
    path[depth] = m;
    if (phase2(nc, nu, ns, togo - 1, fc, depth + 1)) return true;
  }
  return false;
}

function endpoint(): void {
  const limit = best - 1 - D1;
  if (limit < 0) return;
  let c = V.corner, s = V.s;
  for (let i = 0; i < D1; i++) { c = co[c * 18 + path[i]]; s = ss[s * 18 + path[i]]; }
  const p = s % 24;
  let h = cs[c * 24 + p];
  if (h > limit) return;
  for (let j = 0; j < 12; j++) eA[j] = V.ep[j];
  let e = eA, n = eB;
  for (let i = 0; i < D1; i++) {
    const q = MOVES[path[i]].ep;
    for (let j = 0; j < 12; j++) n[j] = e[q[j]];
    const x = e; e = n; n = x;
  }
  let u = 0;
  for (let i = 0; i < 8; i++) { let k = 0; for (let j = i + 1; j < 8; j++) if (e[j] < e[i]) k++; u = u * (8 - i) + k; }
  const g = us[u * 24 + p]; if (g > h) h = g;
  const last = D1 > 0 ? (path[D1 - 1] / 3) | 0 : -1;
  for (let d2 = h; d2 <= limit; d2++) {
    if (phase2(c, u, p, d2, last, D1)) {
      best = D1 + d2; bestView = VI; bestPath = Array.from(path.slice(0, best));
      return;
    }
  }
}

function phase1(t: number, f: number, a: number, togo: number, last: number, depth: number): void {
  if (togo === 0) {
    if (depth === 0 || !IN_P2[path[depth - 1]]) endpoint();
    return;
  }
  if (++nodes > budget && best < 99) { stop = true; return; }
  for (let m = 0; m < 18; m++) {
    const fc = (m / 3) | 0;
    if (fc === last || fc === last - 3) continue;
    const na = sl[a * 18 + m], nt = tw[t * 18 + m];
    if (ts[nt * NS + na] >= togo) continue;
    const nf = fl[f * 18 + m];
    if (fs[nf * NS + na] >= togo || tf[nt * NF + nf] >= togo) continue;
    path[depth] = m;
    phase1(nt, nf, na, togo - 1, fc, depth + 1);
    if (stop) return;
  }
}

/** The shortest solution found for cube c within `work` search nodes (a first one is always found). */
export function solve(c: Cubie, work: number): { moves: number[]; nodes: number } {
  const X = tables();
  ({ tw, fl, sl, ss, sp, co, ud, ts, fs, tf, cs, us } = X);
  const vs = views(c).slice(0, CFG.views);
  nodes = 0; budget = work; stop = false; best = 99; bestPath = []; bestView = 0;
  for (let d1 = 0; d1 < best && !stop; d1++) {
    for (let k = 0; k < vs.length && !stop; k++) {
      V = vs[k];
      if (V.h > d1) continue;
      VI = k; D1 = d1;
      phase1(V.t, V.f, V.a, d1, -1, 0);
    }
  }
  const v = vs[bestView];
  let ms = bestPath.map((m) => v.back[m]);
  if (v.inv) ms = ms.reverse().map((m) => m - (m % 3) + 2 - (m % 3));
  return { moves: ms, nodes };
}
