// Loads a fighter made from a T-pose picture and plays the combo pack's motion on it.
import * as T from 'three';
import {BONES, DIRS, CLIPS, DATA} from './moves.js';
const raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), M = new Int16Array(raw(DATA).buffer), NB = BONES.length, ROW = NB * 4 + 6, I = Object.fromEntries(BONES.map((b, i) => [b, i]));
const PARENT = BONES.map(b => { const s = b.slice(-2), k = /_[lr]$/.test(b) ? b.slice(0, -2) : b; return I[{spine_01: 'pelvis', spine_02: 'spine_01', spine_03: 'spine_02', neck_01: 'spine_03', head: 'neck_01', clavicle: 'spine_03', upperarm: 'clavicle' + s, lowerarm: 'upperarm' + s, hand: 'lowerarm' + s, thigh: 'pelvis', calf: 'thigh' + s, foot: 'calf' + s}[k]] ?? -1; });
const ORDER = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l', 'thigh_l', 'calf_l', 'foot_l', 'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r', 'thigh_r', 'calf_r', 'foot_r'].map(b => I[b]);
export const frames = k => CLIPS[k][1];
// how far the move has walked forward by frame f, in leg heights
export function travel(k, f) { const [o, n] = CLIPS[k], g = Math.max(0, Math.min(n - 1, f)), a = g | 0, b = Math.min(n - 1, a + 1), t = g - a, at = i => M[o / 2 + i * ROW + NB * 4 + 5] / 32767 * 8; return at(a) + (at(b) - at(a)) * t; }
// keep the turn of a body part but only some of its tilt, so big round fighters do not fall on their faces
const tw = new T.Quaternion(), level = (q, k) => { const l = Math.hypot(q.y, q.w) || 1; tw.set(0, q.y / l, 0, q.w / l); q.multiply(qb.copy(tw).invert()); q.slerp(qb.identity(), 1 - k).multiply(tw); };
const qa = new T.Quaternion(), qb = new T.Quaternion(), v = new T.Vector3();
export async function loadFighter(name) {
  const d = (await import(`./c/${name}.js`)).default, g = new T.BufferGeometry(), p16 = new Int16Array(raw(d.p).buffer), p = new Float32Array(p16.length), w8 = raw(d.w), w = new Float32Array(w8.length);
  for (let i = 0; i < p.length; i++) p[i] = p16[i] / 20000; for (let i = 0; i < w.length; i += 4) { const s = w8[i] + w8[i + 1] + w8[i + 2] + w8[i + 3]; for (let k = 0; k < 4; k++) w[i + k] = w8[i + k] / s; }
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.BufferAttribute(new Uint16Array(raw(d.u).buffer), 2, true)); g.setAttribute('skinIndex', new T.BufferAttribute(raw(d.b), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(w, 4)); g.setIndex(new T.BufferAttribute(new Uint16Array(raw(d.i).buffer), 1)); g.computeVertexNormals();
  const n = g.attributes.normal, half = d.n / 2; for (let i = 0; i < half; i++) if (p16[i * 3 + 2] === 0 && p16[(i + half) * 3 + 2] === 0) { const x = n.getX(i) + n.getX(i + half), y = n.getY(i) + n.getY(i + half), l = Math.hypot(x, y) || 1; n.setXYZ(i, x / l, y / l, 0); n.setXYZ(i + half, x / l, y / l, 0); } // no seam around the outline
  const map = await new T.TextureLoader().loadAsync(`c/${name}.jpg`); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; return {name, g, map, j: BONES.map(b => d.j[b])};
}
export class Fighter {
  constructor(src, rim = '#ffb21f', lean = 1) { this.lean = lean;
    this.src = src; this.root = new T.Group(); this.rim = {value: new T.Color(rim)}; this.flash = {value: 0}; this.tint = {value: new T.Color(1, 1, 1)};
    const m = this.mat = new T.MeshLambertMaterial({map: src.map, emissiveMap: src.map, emissive: '#ffffff', emissiveIntensity: .42});
    m.onBeforeCompile = s => { s.uniforms.uRim = this.rim; s.uniforms.uFlash = this.flash; s.uniforms.uTint = this.tint; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim; uniform float uFlash; uniform vec3 uTint;').replace('#include <opaque_fragment>', 'float rimK = pow(1. - clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0., 1.), 3.);\noutgoingLight = outgoingLight * uTint + uRim * rimK * .45; outgoingLight = mix(outgoingLight, vec3(1.), uFlash);\n#include <opaque_fragment>'); };
    this.bones = BONES.map(() => new T.Bone()); for (const b of this.bones) this.root.add(b);
    const inv = src.j.map(j => new T.Matrix4().makeTranslation(-j[0], -j[1], -j[2])); this.mesh = new T.SkinnedMesh(src.g, m); this.mesh.frustumCulled = false; this.root.add(this.mesh); this.mesh.bind(new T.Skeleton(this.bones, inv), new T.Matrix4());
    const J = src.j.map(j => new T.Vector3(...j)); this.J = J; this.leg = J[I.pelvis].y; this.fix = BONES.map(() => new T.Quaternion());
    for (const s of ['_l', '_r']) for (const [b, c] of [['upperarm', 'lowerarm'], ['lowerarm', 'hand'], ['hand', 'hand'], ['thigh', 'calf'], ['calf', 'foot']]) { const a = b === 'hand' ? new T.Vector3(s === '_l' ? 1 : -1, 0, 0) : v.subVectors(J[I[c + s]], J[I[b + s]]).normalize().clone(); this.fix[I[b + s]].setFromUnitVectors(a, new T.Vector3(...DIRS[b + s])); }
    this.q = BONES.map(() => new T.Quaternion()); this.pq = BONES.map(() => new T.Quaternion()); this.pel = new T.Vector3(); this.pp = new T.Vector3(); this.clip = ''; this.f = 0; this.mix = 1;
  }
  bone(n) { return this.bones[I[n]]; }
  play(k, f = 0, blend = .08) { for (let i = 0; i < NB; i++) this.pq[i].copy(this.q[i]); this.pp.copy(this.pel); this.mix = this.clip ? 0 : 1; this.blend = blend; this.clip = k; this.f = f; }
  pose(dt) { // writes every bone from the current clip and frame
    const [o, n] = CLIPS[this.clip], g = Math.max(0, Math.min(n - 1.001, this.f)), a = g | 0, t = g - a, A = o / 2 + a * ROW, B = A + ROW, k = 1 / 32767; this.mix = Math.min(1, this.mix + dt / this.blend); const mx = this.mix * this.mix * (3 - 2 * this.mix);
    for (let i = 0; i < NB; i++) { const x = A + i * 4, y = B + i * 4; qa.set(M[x] * k, M[x + 1] * k, M[x + 2] * k, M[x + 3] * k).normalize(); qb.set(M[y] * k, M[y + 1] * k, M[y + 2] * k, M[y + 3] * k).normalize(); qa.slerp(qb, t); this.q[i].copy(this.pq[i]).slerp(qa, mx); }
    const e = NB * 4, L = i => (M[A + e + i] + (M[B + e + i] - M[A + e + i]) * t) * k * 4; v.set(L(0), L(1), L(2)); this.pel.copy(this.pp).lerp(v, mx);
    for (const i of ORDER) { const b = this.bones[i], p = PARENT[i]; b.quaternion.copy(this.q[i]).multiply(this.fix[i]); if (i < 6) { if (this.lean < 1 && i < 6) level(b.quaternion, this.down ? 1 : this.lean); else if (i === 5) level(b.quaternion, this.down ? 1 : .7); } if (p < 0) b.position.copy(this.J[i]).addScaledVector(this.pel, this.leg); else b.position.subVectors(this.J[i], this.J[p]).applyQuaternion(this.bones[p].quaternion).add(this.bones[p].position); }
  }
}
