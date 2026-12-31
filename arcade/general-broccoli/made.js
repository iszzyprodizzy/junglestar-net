// Characters built in code: the Sugar Mafia (sugar cubes in suits) and the baby broccoli. One mesh each, so tablets stay fast.
import * as T from 'three';
import {mergeGeometries} from './lib/BufferGeometryUtils.js';
const C = new T.Color();
// a list of colored shapes becomes one mesh, 1 unit tall with its feet on the ground
function build(list) {
  const gs = list.map(([g, c, spark]) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { C.set(c); if (spark) C.offsetHSL(0, 0, -spark * ((i / 3 | 0) * 7919 % 13) / 13); C.toArray(a, i * 3); } g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; });
  const g = mergeGeometries(gs); g.computeBoundingBox(); const b = g.boundingBox, s = 1 / (b.max.y - b.min.y); g.translate(0, -b.min.y, 0); g.scale(s, s, s);
  const o = new T.Group(); o.add(new T.Mesh(g, new T.MeshLambertMaterial({vertexColors: true}))); return o;
}
const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g; };
const box = (w, h, d, ...p) => at(new T.BoxGeometry(w, h, d), ...p), cyl = (a, b, h, ...p) => at(new T.CylinderGeometry(a, b, h, 14), ...p), ball = (r, ...p) => at(new T.IcosahedronGeometry(r, 2), ...p);
// a cube with soft corners
function cube(w, h, d, r, ...p) { const g = new T.BoxGeometry(w, h, d, 5, 5, 5), q = g.attributes.position, v = new T.Vector3(), c = new T.Vector3(), m = new T.Vector3(w / 2 - r, h / 2 - r, d / 2 - r); for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); c.copy(v).clamp(m.clone().negate(), m); v.sub(c); if (v.lengthSq() > 0) v.setLength(Math.min(v.length(), r)); v.add(c); q.setXYZ(i, v.x, v.y, v.z); } const n = g.toNonIndexed(); n.computeVertexNormals(); return at(n, ...p); }
const SUGAR = '#ffffff';

function goon({suit, hat, band, tie, big}) {
  const L = [], add = (g, c, s) => L.push([g, c, s]);
  add(cube(1, 1.05, .9, .1, 0, .98, 0), SUGAR, .16); // the sugar cube
  add(cube(1.08, .5, .98, .1, 0, .68, 0), suit); add(box(.34, .42, .03, 0, .73, .49), '#ffffff'); // jacket and shirt
  add(box(.1, .34, .03, 0, .7, .515), tie); add(box(.15, .09, .05, 0, .9, .52), tie);
  for (const s of [-1, 1]) { add(box(.13, .46, .04, s * .21, .72, .5, 0, 0, s * .3), big ? '#e6d9f7' : '#45405c'); add(box(.3, .3, .34, s * .25, .3, 0), suit); add(cube(.34, .18, .54, .07, s * .25, .09, .08), '#17131f');
    add(cyl(.12, .12, .5, s * .64, .66, .08, .35, 0, s * .45), suit); add(ball(.16, s * .77, .42, .2), '#ffffff'); }
  add(box(.42, .2, .06, -.24, 1.24, .46), '#17131f'); add(box(.42, .2, .06, .24, 1.24, .46), '#17131f'); add(box(.9, .06, .05, 0, 1.31, .46), '#17131f'); add(box(.12, .05, .02, -.3, 1.28, .5), '#8fd8ff'); add(box(.12, .05, .02, .18, 1.28, .5), '#8fd8ff'); // sunglasses
  add(box(.4, .06, .04, .03, 1.03, .455, 0, 0, .16), '#c22a4a'); // smirk
  add(cyl(.78, .8, .07, 0, 1.53, .02, .06), hat); add(cyl(.42, .5, .36, 0, 1.73, 0), hat); add(cyl(.505, .515, .11, 0, 1.6, 0), band); add(box(.5, .06, .16, 0, 1.91, 0), hat); // hat
  if (big) { add(at(new T.TorusGeometry(.22, .03, 6, 20), 0, .86, .5, -.1), '#ffc928'); add(cyl(.13, .13, .05, 0, .64, .54, Math.PI / 2), '#ffc928'); add(cyl(.05, .05, 1.1, .86, .55, .26), '#ff4d6d'); for (let i = 0; i < 4; i++) add(cyl(.054, .054, .12, .86, .16 + i * .26, .26), '#ffffff'); add(ball(.1, .86, 1.12, .26), '#ffc928'); }
  return build(L);
}
function lump() {
  const L = [], add = (g, c, s) => L.push([g, c, s]); add(cube(1, .95, .95, .11, 0, .66, 0), SUGAR, .16);
  for (const s of [-1, 1]) { add(cyl(.07, .07, .3, s * .24, .16, 0), '#ff86bd'); add(cube(.26, .13, .4, .05, s * .24, .06, .07), '#ff5fa8'); add(ball(.15, s * .22, .78, .44), '#ffffff'); add(ball(.08, s * .2, .76, .55), '#17131f'); add(box(.34, .07, .06, s * .22, .96, .5, 0, 0, s * .4), '#7a2b6a'); add(cyl(.06, .06, .3, s * .56, .6, .1, .6, 0, s * .7), '#ff86bd'); }
  add(box(.4, .1, .05, 0, .5, .47), '#7a1f3a'); for (const x of [-.12, 0, .12]) add(box(.07, .06, .02, x, .53, .5), '#ffffff'); return build(L);
}
export const MADE = {
  lump, goon: () => goon({suit: '#25213a', hat: '#25213a', band: '#ff5fa8', tie: '#ff3d5f'}), capo: () => goon({suit: '#7a4fd0', hat: '#7a4fd0', band: '#ffd23f', tie: '#ffd23f'}), bigl: () => goon({suit: '#c9b2ea', hat: '#fbf4ff', band: '#c22a4a', tie: '#c22a4a', big: true}),
};
export function baby() {
  const L = [], add = (g, c) => L.push([g, c]), st = '#b9e07a', f = ['#3fa53a', '#4fb846', '#358f33'];
  add(cyl(.2, .26, .62, 0, .42, 0), st); for (const s of [-1, 1]) { add(ball(.12, s * .13, .08, .06), '#9ccc5a'); add(cyl(.05, .06, .3, s * .3, .5, .04, 0, 0, s * .9), st); add(ball(.08, s * .42, .6, .05), st); add(ball(.095, s * .1, .56, .2), '#ffffff'); add(ball(.055, s * .095, .55, .275), '#17131f'); add(ball(.045, s * .19, .43, .19), '#ff9fb0'); }
  add(at(new T.TorusGeometry(.07, .02, 6, 12, Math.PI), 0, .44, .235, 0, 0, Math.PI), '#7a1f3a');
  [[0, .98, 0, .27], [-.24, .84, .02, .22], [.24, .84, .02, .22], [0, .86, .17, .2], [0, .84, -.2, .23], [-.15, .98, -.1, .19], [.16, .98, -.08, .19]].forEach(([x, y, z, r], i) => add(at(new T.IcosahedronGeometry(r, 1), x, y, z), f[i % 3])); return build(L);
}
export function cage() {
  const L = [], bar = (x, z) => { for (let i = 0; i < 6; i++) L.push([cyl(.06, .06, .25, x, .28 + i * .25, z), i % 2 ? '#ffffff' : '#ff3d5f']); };
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; bar(Math.cos(a) * .72, Math.sin(a) * .72); } L.push([cyl(.86, .92, .16, 0, .08, 0), '#7a4fd0'], [cyl(.84, .84, .14, 0, 1.72, 0), '#7a4fd0'], [at(new T.TorusGeometry(.18, .05, 6, 14), 0, 1.92, 0), '#ffd23f']); const o = build(L); o.scale.setScalar(2.05); return o;
}
