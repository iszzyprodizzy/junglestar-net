// Ginger and Garlic, Germ Slayers: two ninjas you swap between, enemies, rescues and waves.
import * as T from 'three';
import {GLTFLoader} from './lib/GLTFLoader.js';
import {buildWorld, ARENA, STORE} from './rooms.js';
import {ninja, poseNinja, MADE} from './cast.js';

/* ---------- things you will want to change ---------- */
const FOES = {
  germ:  {h: 1.35, hp: 3, speed: 3.3, r: .6,  dmg: 8,  pts: 100, col: ['#8fd93a', '#d8ff9a', '#5aa81f']},
  puff:  {h: 1,    hp: 1, speed: 5,   r: .55, dmg: 5,  pts: 50,  col: ['#ff9ccb', '#7fd8f0', '#fff']},
  mango: {h: 1.35, hp: 4, speed: 3.6, r: .75, dmg: 11, pts: 200, col: ['#ffb52e', '#ff7a2e', '#4a8f2e'], reach: 5.5, lunge: [.5, 12]},
  melon: {h: 2.4,  hp: 8, speed: 2.3, r: .9,  dmg: 13, pts: 300, col: ['#8fae2e', '#ff5a4a', '#ffd23f'], throws: 3.4},
  brute: {h: 2.9,  hp: 15, speed: 2,  r: 1.1, dmg: 16, pts: 450, col: ['#5a8a2e', '#ff6a5a', '#ffb52e']},
  sack:  {h: 2,    hp: 7, speed: 2.7, r: .8,  dmg: 12, pts: 250, col: ['#d9a24a', '#5ad1b0', '#fff0b0']},
  chip:  {h: 2.4,  hp: 8, speed: 2,   r: .85, dmg: 14, pts: 300, col: ['#f2b93a', '#d98a1f', '#fff0b0'], throws: 3},
  beast: {h: 2.7,  hp: 14, speed: 2.2, r: 1,  dmg: 16, pts: 400, col: ['#a8325a', '#ff9a2e', '#2fa8a0'], throws: 4},
  mut:   {boss: 1, h: 5.6, hp: 280, speed: 2.2, r: 2, dmg: 14, pts: 6000, col: ['#ffb52e', '#b03a4a', '#9ad03a'], moves: ['burst', 'slam', 'dash', 'slam']},
  grind: {boss: 1, h: 5.8, hp: 440, speed: 2,  r: 2.2, dmg: 22, pts: 9000, col: ['#e88a8a', '#8f98ad', '#ffc62e'], moves: ['rain', 'burst', 'slam', 'dash']},
};
const PLACES = [
  {key: 'lab', name: 'Mutant Fruit Lab', boss: 'mut', bossName: 'Fruit Gone Wrong', kids: ['potato', 'chippy'], songs: [16, 17, 19], waves: [
    {tag: 'Germs in the lab! Slice them up.', max: 7, every: 1, foes: {germ: 13}}, {tag: 'Mutant Mangos! Jump when they dive.', max: 8, every: .9, foes: {mango: 9, germ: 9}}, {tag: 'The big ones got loose!', max: 10, every: .7, foes: {melon: 7, brute: 3, germ: 9, mango: 6}}], help: ['germ', 'germ', 'mango']},
  {key: 'factory', name: 'Mystery Meat Factory', boss: 'grind', bossName: 'The Mystery Meat Machine', kids: ['nacho', 'potato', 'chippy', 'corn'], songs: [13, 14, 12], waves: [
    {tag: 'The belt moves you! Ride it or jump it.', max: 9, every: .8, foes: {sack: 8, puff: 12}}, {tag: 'Bad chips on the line!', max: 10, every: .7, foes: {chip: 8, germ: 12, sack: 6}}, {tag: 'Shut this place down!', max: 12, every: .55, foes: {beast: 7, brute: 4, chip: 6, germ: 12}}], help: ['germ', 'puff', 'sack']},
];
const SONGS = {12: 'Cotton Crunch: Carnage Carnival', 13: 'Mystery Meat', 14: 'Mystery Meat 2: The Secret Menu', 16: 'Ginger Ninja x Garlic Ninja', 17: 'Mutant Fruit', 19: 'Dragon Fruit'}, ALL = Object.keys(SONGS).map(Number);
const LEVELS = {little: {auto: true, hurt: .5, slow: .85, tough: .7, drop: .3}, big: {auto: false, hurt: 1.25, slow: 1.2, tough: 1.35, drop: .14}};
/* ----------------------------------------------------- */

const $ = i => document.getElementById(i), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), pick = a => a[Math.random() * a.length | 0];
const show = (i, on) => { $(i).hidden = !on; };
const store = {get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } }};

const renderer = new T.WebGLRenderer({canvas: $('c'), antialias: devicePixelRatio < 2, powerPreference: 'high-performance'});
let ratio = Math.min(devicePixelRatio, 1.6);
renderer.setPixelRatio(ratio);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(48, 1, .3, 320);
function size() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 62 : 48; cam.updateProjectionMatrix(); }
addEventListener('resize', size); size();

/* ---------- sound ---------- */
let ac, out, muted = store.get('gng-mute') === '1';
const music = new Audio(); music.volume = .32; let line = [], song = 0;
const cue = n => 'a/t' + String(n).padStart(2, '0') + '.mp3';
function queue(list) { const rest = ALL.filter(i => !list.includes(i)).sort(() => Math.random() - .5); line = [...list, ...rest]; nextSong(); } // the neighborhood's songs first, then the rest of the album
function nextSong() { if (!line.length) line = [...ALL].sort(() => Math.random() - .5); song = line.shift(); music.src = cue(song); $('now').textContent = SONGS[song]; if (ac && !muted && mode === 'play') music.play().catch(() => {}); }
music.addEventListener('ended', nextSong); let bad404 = 0; music.addEventListener('error', () => { if (bad404++ < 5) setTimeout(nextSong, 800); });
function audioOn() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.connect(ac.destination); out.gain.value = muted ? 0 : .5;
    } catch { return; } }
  ac.resume?.(); if (!muted) music.play().catch(() => {});
}
function tone(f0, f1, d, type = 'square', g = .2, wait = 0) { if (!ac || muted) return; const t = ac.currentTime + wait, o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(a).connect(out); o.start(t); o.stop(t + d); }
let nb; function noise(d, f, g = .4) { if (!ac || muted) return; if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const x = nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), q = ac.createBiquadFilter(), a = ac.createGain(), t = ac.currentTime; s.buffer = nb; q.type = 'lowpass'; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(60, t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(q).connect(a).connect(out); s.start(t); s.stop(t + d); }
const sfx = {
  fire: () => tone(rnd(620, 700), 210, .11, 'triangle', .28), hit: () => tone(260, 120, .08, 'square', .1), pop: () => { tone(300, 900, .13, 'sine', .35); noise(.2, 1800, .25); },
  boom: () => { noise(.7, 900, .9); tone(120, 35, .5, 'sine', .7); }, hurt: () => tone(220, 90, .22, 'sawtooth', .22), get: () => [660, 880, 1320].forEach((f, i) => tone(f, f, .12, 'triangle', .28, i * .07)),
  jump: () => tone(260, 620, .2, 'sine', .3), land: () => noise(.12, 500, .3), bell: () => [0, .16, .32, .6, .76].forEach(w => tone(1560, 1500, .22, 'triangle', .3, w)),
  wave: () => [392, 392, 523, 659].forEach((f, i) => tone(f, f, .16, 'square', .15, i * .12)), win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, .22, 'triangle', .3, i * .14)), lose: () => [392, 330, 262].forEach((f, i) => tone(f, f * .95, .3, 'triangle', .3, i * .22)),
  slash: () => { noise(.13, 5200, .32); tone(900, 240, .12, 'sawtooth', .12); }, swap: () => [520, 780].forEach((f, i) => tone(f, f, .09, 'triangle', .3, i * .06)), free: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f * 1.02, .12, 'triangle', .28, i * .07)), veg: () => [392, 523, 659, 784].forEach((f, i) => tone(f, f * 1.5, .3, 'sawtooth', .13, i * .06)),
};
function setMute(m) { muted = m; store.set('gng-mute', m ? '1' : '0'); $('wav').style.opacity = m ? 0 : 1; if (out) out.gain.value = m ? 0 : .5; if (m) music.pause(); else if (ac && mode === 'play') music.play().catch(() => {}); }

/* ---------- loading ---------- */
const models = {}, loader = new GLTFLoader();
let world, glow, mode = 'load';
const kindsOf = p => [...new Set([...p.waves.flatMap(w => Object.keys(w.foes)), ...p.help, p.boss])];
const pending = {};
const load = k => pending[k] ||= (async () => { if (MADE[k]) { models[k] = MADE[k](); return; } const g = await loader.parseAsync(Uint8Array.from(atob((await import(`./m/${k}.js`)).default), c => c.charCodeAt(0)).buffer, ''); g.scene.traverse(o => { if (o.isMesh) { const map = o.material.map; map.anisotropy = 2; o.material = new T.MeshLambertMaterial({map}); o.frustumCulled = k !== 'general'; } }); models[k] = g; })();
async function need(list) { let n = 0; const bar = $('load').querySelector('i'); bar.style.width = '4%'; await Promise.all(list.map(k => load(k).then(() => { bar.style.width = 100 * ++n / list.length + '%'; }))); }
function setWorld(key) { if (world?.key === key) return; world?.drop(); world = buildWorld(scene, key); glow = world.glow; }
async function boot() {
  try { await Promise.race([Promise.all([document.fonts.load('40px Bungee'), document.fonts.load('800 17px Nunito')]), new Promise(r => setTimeout(r, 2500))]); } catch { /* fallback font */ }
  setWorld('lab'); await need([...new Set([...PLACES.flatMap(p => p.kids), ...kindsOf(PLACES[0])])]);
  setup(); show('load', false); if (location.hash === '#factory' && open() > 0) { pickPlace = 1; await toPlace(1); } toTitle(); requestAnimationFrame(loop);
  for (const p of PLACES.slice(1)) for (const k of kindsOf(p)) await load(k).catch(() => { delete pending[k]; });
}

/* ---------- actors ---------- */
let shadowMat; const shadowGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const shadow = s => { const m = new T.Mesh(shadowGeo, shadowMat); m.scale.set(s, 1, s); m.position.y = .03; m.renderOrder = 1; scene.add(m); return m; };
const spark = (col, s, op = 1) => { const m = new T.Sprite(new T.SpriteMaterial({map: glow, color: col, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: op})); m.scale.setScalar(s); return m; };
const life = {hp: 100}; // the two of them share one health bar
const make = kind => ({kind, pos: V(), vel: V(), yaw: 0, y: 0, vy: 0, air: 0, spin: 0, inv: 0, cool: 0, busy: 0, atk: 0, alt: false, t: 0, get hp() { return life.hp; }, set hp(v) { life.hp = v; }});
const duo = [make('ginger'), make('garlic')]; let G = duo[0], P = duo[1]; const other = () => { [G, P] = [P, G]; };
let pillar, lightP; const arcs = [], cages = [], kids = [];
const waves = [], drops = []; let aimer; let bits, bitN = 0; const bit = [];
const shots = [], bad = [], picks = [], foes = [], rings = [];

function setup() {
  shadowMat = new T.MeshBasicMaterial({map: glow, color: '#120526', transparent: true, opacity: .62, depthWrite: false});
  for (const d of duo) { d.n = ninja(d.kind, glow); d.o = d.n.root; d.o.scale.setScalar(1.18); d.sh = shadow(1.7); d.ring = new T.Mesh(new T.RingGeometry(.62, .74, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({color: d.kind === 'ginger' ? '#ffb21f' : '#6fc0ff', transparent: true, opacity: .8, depthWrite: false})); d.ring.position.y = .05; scene.add(d.o, d.ring); }
  const L = c => new T.MeshLambertMaterial({color: c});
  for (let i = 0; i < 6; i++) { const rg = new T.RingGeometry(.9, 2.6, 36, 6, 0, 2.5), rp = rg.attributes.position, rc = new Float32Array(rp.count * 3); for (let j = 0; j < rp.count; j++) { const l = (Math.hypot(rp.getX(j), rp.getY(j)) - .9) / 1.7, e = Math.sin(Math.atan2(rp.getY(j), rp.getX(j)) / 2.5 * Math.PI), k = Math.max(0, e) * Math.pow(l, 2.2) * (l > .97 ? .5 : 1); rc[j * 3] = k * 1.6; rc[j * 3 + 1] = k * k * 1.1; rc[j * 3 + 2] = k * k * k * .5; } rg.setAttribute('color', new T.BufferAttribute(rc, 3));
    const m = new T.Mesh(rg.rotateX(-Math.PI / 2), new T.MeshBasicMaterial({vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending})); m.visible = false; scene.add(m); arcs.push({m, t: 0}); }
  const flo = new T.ConeGeometry(.12, .7, 4).rotateX(Math.PI / 2).scale(1, .5, 1), flm = new T.MeshBasicMaterial({color: '#dff2ff'});
  for (let i = 0; i < 36; i++) { const m = new T.Mesh(flo, flm); m.add(spark('#3fa0ff', 1.2, .75)); m.visible = false; scene.add(m); shots.push({m, v: V(), t: 0}); }
  const chip = new T.SphereGeometry(.42, 10, 6).scale(1, .22, .75), cane = new T.TorusGeometry(.3, .11, 6, 10, Math.PI * 1.25); const cm = L('#f5bd3d'), pm = L('#ff86bd');
  for (let i = 0; i < 24; i++) { const m = new T.Group(), a = new T.Mesh(chip, cm), b = new T.Mesh(cane, pm), c = new T.Mesh(new T.CylinderGeometry(.11, .11, .9, 6), pm); c.position.set(.3, -.42, 0); b.add(c); m.add(a, b, spark('#ff5a7a', 1.7, .5)); m.visible = false; scene.add(m); bad.push({m, a, b, v: V(), t: 0, sh: shadow(.9)}); }
  bits = new T.InstancedMesh(new T.IcosahedronGeometry(.13, 0), new T.MeshLambertMaterial(), 260); bits.frustumCulled = false; bits.instanceColor = new T.InstancedBufferAttribute(new Float32Array(780), 3); scene.add(bits);
  const zero = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < 260; i++) { bit.push({t: 0, p: V(), v: V(), s: 1}); bits.setMatrixAt(i, zero); }
  for (let i = 0; i < 5; i++) { const m = new T.Mesh(new T.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending})); m.visible = false; m.position.y = .08; scene.add(m); rings.push({m, t: 0}); }
  pillar = new T.Mesh(new T.CylinderGeometry(1.1, 1.6, 26, 18, 1, true), new T.MeshBasicMaterial({color: '#ffe27a', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide})); pillar.position.y = 13; scene.add(pillar);
  lightP = new T.PointLight('#ffb45a', 0, 14, 1.4); scene.add(lightP);
  for (let i = 0; i < 5; i++) { const m = new T.Mesh(new T.RingGeometry(.93, 1.07, 56).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({color: '#ff5a9a', transparent: true, depthWrite: false, side: T.DoubleSide})); m.visible = false; m.position.y = .12; scene.add(m); waves.push({m, t: 0}); }
  for (let i = 0; i < 16; i++) { const ring = new T.Mesh(new T.RingGeometry(1.25, 1.5, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({color: '#ff2d5a', transparent: true, opacity: .8, depthWrite: false})), ball = new T.Mesh(new T.SphereGeometry(.62, 12, 9), L(['#ff4d6d', '#ffd23f', '#5ad1ff', '#b06aff'][i % 4])); ring.visible = ball.visible = false; scene.add(ring, ball); drops.push({ring, ball, t: 0}); }
  aimer = new T.Mesh(new T.PlaneGeometry(3, 15).rotateX(-Math.PI / 2).translate(0, 0, 7.5), new T.MeshBasicMaterial({color: '#ff2d5a', transparent: true, opacity: .4, depthWrite: false})); aimer.visible = false; aimer.position.y = .07; scene.add(aimer);
  for (let i = 0; i < 6; i++) picks.push({m: makePick(), on: false});
  for (let i = 0; i < 12; i++) { const e = document.createElement('div'); e.className = 'pop'; $('hud').append(e); pops.push({e, t: 0, p: V()}); }
}
function makePick() { // a bunch of greens in a basket of light
  const g = new T.Group(), L = c => new T.MeshLambertMaterial({color: c}); const c = g.carrot = new T.Group(); for (let i = -1; i < 2; i++) { const a = new T.Mesh(new T.ConeGeometry(.17, .8, 8).rotateX(Math.PI), L('#ff7a1f')); a.position.set(i * .2, .75, 0); a.rotation.z = i * .3; const b = new T.Mesh(new T.IcosahedronGeometry(.16, 0), L('#5cc23a')); b.position.set(i * .3, 1.2, 0); c.add(a, b); }
  const s = g.sun = new T.Group(); s.add(new T.Mesh(new T.IcosahedronGeometry(.36, 1), new T.MeshBasicMaterial({color: '#ffe27a'}))); s.children[0].position.y = .85; s.add(spark('#ffb52e', 2.2)); s.children[1].position.y = .85;
  g.add(c, s, spark('#fff2a8', 2.4, .4)); g.children[2].position.y = .8; g.visible = false; scene.add(g); return g;
}
/* ---------- small helpers ---------- */
function burst(p, cols, n = 16, pow = 6, s = 1) { for (let i = 0; i < n; i++) { const b = bit[bitN = (bitN + 1) % 260]; b.t = rnd(.5, 1); b.p.copy(p); b.v.set(rnd(-1, 1) * pow, rnd(.3, 1.2) * pow, rnd(-1, 1) * pow); b.s = rnd(.6, 1.7) * s; bits.setColorAt(bitN, new T.Color(pick(cols))); } bits.instanceColor.needsUpdate = true; }
function ring(p, r, col, d = .5) { const q = rings.find(q => q.t <= 0) || rings[0]; q.t = q.d = d; q.r = r; q.m.position.set(p.x, .1, p.z); q.m.material.color.set(col); q.m.visible = true; return q; }
const pops = []; let popN = 0;
function pop(p, s) { const q = pops[popN = (popN + 1) % 12]; q.t = .9; q.p.copy(p); q.e.textContent = s; }
let msgT; function say(a, b = '', d = 2.2) { const m = $('msg'); m.textContent = a; const s = document.createElement('small'); s.textContent = b; m.append(s); m.style.opacity = 1; clearTimeout(msgT); msgT = setTimeout(() => { m.style.opacity = 0; }, d * 1000); }
let shake = 0;

/* ---------- game state ---------- */
const S = {}; let L = LEVELS.little, lv = 'little';
function toTitle() { mode = 'title'; clear(); G = duo[0]; P = duo[1]; G.pos.set(3.2, 0, 2.4); G.yaw = -.35; P.pos.set(5.1, 0, 2); P.yaw = -.15; for (const d of duo) { d.y = d.vy = d.air = d.spin = d.atk = d.busy = d.inv = 0; d.vel.set(0, 0, 0); d.o.visible = true; } aimer.visible = false; drawMap(); show('title', true); show('hud', false); show('end', false); show('paus', false); music.pause(); }
function clear() { for (const c of cages) scene.remove(c.o); cages.length = 0; for (const k of kids) scene.remove(k.o); kids.length = 0; for (const q of waves) { q.t = 0; q.m.visible = false; } for (const q of drops) { q.t = 0; q.ring.visible = q.ball.visible = false; } aimer.visible = false; for (const f of foes) kill(f); foes.length = 0; for (const s of [...shots, ...bad]) { s.t = 0; s.m.visible = false; if (s.sh) s.sh.visible = false; } for (const p of picks) { p.on = false; p.m.visible = false; } }
const open = () => !/junglestar\.net$|^localhost$/.test(location.hostname) || store.get('jsk-open-all') === '1' ? 1 : clamp(+store.get('gng-open') || 0, 0, 1);
function drawMap() { $('map').replaceChildren(...PLACES.map((p, i) => { const b = document.createElement('button'), n = document.createElement('b'), ok = i <= open(); n.textContent = p.name; b.append(n, ok ? (i === pickPlace ? 'Ready' : 'Tap to pick') : `Beat ${PLACES[i - 1].name}`); b.className = i === pickPlace ? 'on' : ''; b.disabled = !ok; b.onclick = () => { pickPlace = i; toPlace(i); }; return b; })); }
let pickPlace = 0;
async function toPlace(i) { drawMap(); show('load', true); $('lt').textContent = `Sneaking into the ${PLACES[i].name}`; await new Promise(r => setTimeout(r, 40)); try { await need(kindsOf(PLACES[i])); setWorld(PLACES[i].key); } catch (e) { console.error(e); } show('load', false); }
async function start(k, from = 0, place = pickPlace, keep = null) {
  audioOn(); lv = k; L = LEVELS[k]; mode = 'load'; if (world.key !== PLACES[place].key) await toPlace(place); pickPlace = place; clear();
  const same = keep && keep.place === place; Object.assign(S, {place, round: keep?.round || 0, score: keep?.score || 0, sun: keep?.sun || 0, freed: keep?.freed || 0, wave: from - 1, state: 'gap', t: 1.6, combo: 0, ct: 0, power: Math.min(4, [1, 2][place] + from + (keep?.round ? 1 : 0)), left: [], spawn: 0, boss: null, kills: 0, haz: 9});
  for (const d of duo) { d.vel.set(0, 0, 0); d.yaw = Math.PI; d.inv = 1; d.busy = d.cool = d.y = d.vy = d.air = d.spin = d.atk = 0; } G.pos.set(-.8, 0, 2); P.pos.set(1.2, 0, 2.6); life.hp = 100; setCages();
  for (const i of ['title', 'end', 'paus', 'gate']) show(i, false); show('hud', true); show('boss', false); mode = 'play'; tl = 0; if (!same || music.ended || !music.src) queue(PLACES[place].songs); else if (!muted) music.play().catch(() => {});
  if (!from) say(PLACES[place].name, S.round ? `Round ${S.round + 1}. They came back stronger!` : 'Break the cages and free the baby snacks!', 1.5); hud();
}
const waveOf = n => PLACES[S.place].waves[n] || {tag: PLACES[S.place].bossName + '!', boss: true, max: 6, every: 4, foes: {}}; const waveName = n => n > 2 ? 'Boss' : `Wave ${n + 1}`;
function nextWave() { S.wave++; const w = waveOf(S.wave); S.state = 'fight'; S.left = Object.entries(w.foes).flatMap(([k, n]) => Array(n).fill(k)); for (let i = S.left.length; i-- > 1;) { const j = Math.random() * (i + 1) | 0; [S.left[i], S.left[j]] = [S.left[j], S.left[i]]; } S.spawn = 1.2; if (S.wave) setCages(); say(waveName(S.wave), w.tag); sfx.wave(); if (w.boss) { S.boss = spawn(PLACES[S.place].boss, V(13, 0, -2)); $('bn').textContent = PLACES[S.place].bossName; show('boss', true); shake = .6; } hud(); }
function hud() { $('hp').firstElementChild.style.width = clamp(G.hp, 0, 100) + '%'; $('hp').firstElementChild.style.background = G.hp < 30 ? '#ff4d6d' : ''; $('sc').textContent = S.score.toLocaleString() + (S.combo > 2 ? `  x${mult()}` : ''); const w = waveOf(Math.max(0, S.wave)); $('wv').firstElementChild.textContent = S.state === 'shop' ? 'Get your greens' : waveName(Math.max(0, S.wave)); $('wv').lastElementChild.textContent = S.state === 'fight' && !w.boss ? `${S.left.length + foes.length} left` : PLACES[S.place].name; $('bb').style.setProperty('--s', S.sun); $('bb').classList.toggle('on', S.sun >= 100); $('bg').className = P.kind; $('bf').className = G.kind + ($('bf').classList.contains('dn') ? ' dn' : ''); $('fr').textContent = S.freed; if (S.boss) $('boss').querySelector('i').style.width = clamp(100 * S.boss.hp / S.boss.max, 0, 100) + '%'; }
const mult = () => Math.min(5, 1 + (S.combo / 3 | 0));

/* ---------- enemies ---------- */
const pool = {};
function spawn(kind, at) {
  const K = FOES[kind]; let f = pool[kind]?.pop();
  if (!f) { const o = new T.Group(), b = models[kind].scene.clone(), mats = []; b.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); if (m.material.emissive) mats.push(m.material); } }); const mat = {emissive: {set(c) { for (const m of mats) m.emissive.set(c); }}}; b.scale.setScalar(K.h); o.add(b); scene.add(o); f = {kind, K, o, b, mat, sh: shadow(K.r * 3)}; }
  const side = Math.random() < .5 ? -1 : 1; const T2 = L.tough * (1 + S.place * (K.boss ? 0 : .12) + S.round * .45); Object.assign(f, {fast: 1 + S.place * .05 + S.round * .1, hp: K.hp * T2, max: K.hp * T2, p: at || V(side * 20.5, 0, rnd(-5, 5)), k: V(), ph: rnd(0, 6), st: 'go', t: 0, fl: 0, in: 0, cd: rnd(1.4, 3), yaw: 0, jy: 0, n: 0});
  f.o.visible = f.sh.visible = true; f.mat.emissive.set(0); foes.push(f); return f;
}
function kill(f) { f.o.visible = f.sh.visible = false; (pool[f.kind] ||= []).push(f); }
function hurtFoe(f, d, from) {
  if (f.hp <= 0) return; f.hp -= d; f.fl = .12; if (from) { f.k.subVectors(f.p, from).setY(0).normalize().multiplyScalar(f.K.boss ? .6 : 5 + d); } sfx.hit();
  const c = f.p.clone().setY(f.K.h * .55); burst(c, f.K.col, 4, 3.5, .8);
  if (f.hp <= 0) { S.combo++; S.ct = 3; const pts = f.K.pts * mult(); S.score += pts; S.kills++; S.sun = Math.min(100, S.sun + (f.K.boss ? 0 : 9 + f.K.hp)); burst(c, f.K.col, f.K.boss ? 120 : 24, f.K.boss ? 12 : 6.5, f.K.boss ? 2.4 : 1.25); ring(f.p, f.K.r * 2.6, f.K.col[0]); pop(c, '+' + pts); sfx.pop(); if (f.kind !== 'boss' && Math.random() < L.drop) drop(f.p, G.hp < 70 ? 'carrot' : S.wave > 0 && Math.random() < .3 ? 'sun' : pick(['carrot', 'sun'])); f.dead = true; if (f.K.boss) { aimer.visible = false; won(); } }
  else S.sun = Math.min(100, S.sun + .7 * d); hud();
}
function hurtMe(d, from) { if (G.inv > 0 || mode !== 'play' || S.state === 'won') return; G.hp -= d * L.hurt; G.inv = 1; shake = .35; S.combo = 0; sfx.hurt(); $('hurt').animate([{opacity: .9}, {opacity: 0}], 450); if (from) G.vel.add(V().subVectors(G.pos, from).setY(0).normalize().multiplyScalar(11)); if (G.hp <= 0) lost(); hud(); }
function throwBad(from, to, sp, cane) { const b = bad.find(b => b.t <= 0); if (!b) return; b.t = 3.2; b.m.position.copy(from); b.v.subVectors(to, from).setY(0).normalize().multiplyScalar(sp); b.a.visible = !cane; b.b.visible = !!cane; b.m.visible = b.sh.visible = true; }
function drop(p, kind, stay) { const q = picks.find(q => !q.on) || picks[0]; q.on = true; q.kind = kind; q.t = stay ? 1e9 : 11; q.m.visible = true; q.m.carrot.visible = kind === 'carrot' || kind === 'store'; q.m.sun.visible = kind === 'sun'; q.m.scale.setScalar(kind === 'store' ? 1.5 : 1); q.m.position.set(clamp(p.x, -17, 17), 0, clamp(p.z, -7.4, 6)); return q; }

function stepFoe(f, dt) {
  const K = f.K, d = V().subVectors(G.pos, f.p).setY(0), dist = d.length() || 1; d.divideScalar(dist); f.in += dt; f.ph += dt; f.cd -= dt; f.fl -= dt; f.mat.emissive.set(f.fl > 0 ? (f.K.boss ? '#5a4a30' : '#b8b0a0') : f.st === 'wind' ? '#7a0f2a' : '#000000');
  let sp = K.speed * L.slow * f.fast * (f.in < 1 ? 1.3 : 1), sx = 1, sy = 1, y = 0, tilt = 0, face = Math.atan2(d.x, d.z);
  if (f.K.boss) { bossMove(f, dt, d, dist); return; }
  if (f.st === 'go') {
    if (dist < (K.reach || K.r + 1.15) && f.cd < 1.4) { f.st = 'wind'; f.t = .48 / L.slow; } else if (K.throws && f.cd < 0 && dist < 12) { f.st = 'toss'; f.t = .55; }
    const mv = d.clone(); if (f.kind === 'cone') { const w = Math.sin(f.ph * 2.6) * .8; mv.set(d.x - d.z * w, 0, d.z + d.x * w).normalize(); tilt = Math.cos(f.ph * 2.6) * .28; }
    if (f.kind === 'blob') { const h = f.ph * 3.6 % Math.PI; y = Math.sin(h) * .55; sy = 1 + .16 * Math.sin(h * 2 - .6); sp *= y > .08 ? 1.35 : .3; } else if (f.kind === 'taffy') { const h = f.ph * 6; y = Math.abs(Math.sin(h)) * .3; sy = 1 + .13 * Math.sin(h * 2); tilt = Math.sin(h) * .16; } else if (f.kind === 'germ') { const h = f.ph * 7; y = Math.abs(Math.sin(h)) * .28; sy = 1 + .12 * Math.sin(h * 2); f.b.rotation.y = Math.sin(f.ph * 3) * .25; } else if (f.kind === 'mango') { y = .8 + Math.sin(f.ph * 5) * .25; tilt = Math.sin(f.ph * 9) * .15; } else if (f.kind === 'sack') { y = Math.abs(Math.sin(f.ph * 6)) * .2; tilt = Math.sin(f.ph * 6) * .16; } else if (f.kind === 'puff') { y = Math.abs(Math.sin(f.ph * 9)) * .5; sy = 1 + .2 * Math.sin(f.ph * 18); } else if (f.kind === 'dog') { y = Math.abs(Math.sin(f.ph * 7)) * .25; tilt = Math.sin(f.ph * 7) * .08; } else if (['chip', 'beast', 'melon', 'brute'].includes(f.kind)) { const h = f.ph * 4.4; y = Math.abs(Math.sin(h)) * .14; tilt = Math.sin(h) * .13; } else y = .1 + Math.abs(Math.sin(f.ph * 5)) * .12;
    f.p.addScaledVector(mv, sp * dt);
  } else if (f.st === 'wind') { f.t -= dt; sy = .72; sx = 1.18; if (f.t < 0) { f.st = 'lunge'; f.t = K.lunge ? K.lunge[0] : .26; f.d = d.clone(); f.cd = K.lunge ? 2.6 : f.cd; } }
  else if (f.st === 'lunge') { f.t -= dt; f.p.addScaledVector(f.d, (K.lunge ? K.lunge[1] : 8.5) * dt); y = .3; sy = 1.2; sx = .88; if (dist < K.r + .75 && G.y < 1) hurtMe(K.dmg, f.p); if (f.t < 0) { f.st = 'rest'; f.t = .8; } }
  else if (f.st === 'toss') { f.t -= dt; tilt = Math.sin(f.t * 22) * .1; sy = 1 + .1 * Math.sin(f.t * 18); if (f.t < 0) { throwBad(f.p.clone().setY(1.2), G.pos, 7.5 * L.slow); f.cd = K.throws; f.st = 'go'; tone(500, 250, .12, 'square', .1); } }
  else { f.t -= dt; sy = .92; if (f.t < 0) f.st = 'go'; }
  f.p.addScaledVector(f.k, dt); f.k.multiplyScalar(Math.exp(-7 * dt));
  for (const o of foes) if (o !== f && !o.dead) { const x = f.p.x - o.p.x, z = f.p.z - o.p.z, q = Math.hypot(x, z) || .01, m = K.r + o.K.r; if (q < m) { f.p.x += x / q * (m - q) * .5; f.p.z += z / q * (m - q) * .5; } }
  block(f.p, K.r, f.in < 2.5); turn(f, face, dt); f.o.position.set(f.p.x, y, f.p.z); f.o.rotation.set(0, f.yaw, 0); f.b.rotation.z = tilt; const g = Math.min(1, f.in * 3); f.b.scale.set(K.h * sx * g, K.h * sy * g, K.h * sx * g); f.sh.position.set(f.p.x, .03, f.p.z);
}
const turn = (f, a, dt) => { let q = (a - f.yaw + Math.PI * 3) % (Math.PI * 2) - Math.PI; f.yaw += q * Math.min(1, dt * 7); };
function shock(p, delay = 0) { const q = waves.find(q => q.t <= 0); if (!q) return; q.t = 1.15; q.wait = delay; q.p = p.clone(); q.hit = false; }
function gumball(x, z) { const q = drops.find(q => q.t <= 0); if (!q) return; q.t = 1.25; q.ring.position.set(clamp(x, -18, 18), .09, clamp(z, -7.5, 6)); q.ring.visible = q.ball.visible = true; }
function bossMove(f, dt, d, dist) {
  const K = f.K; let sy = 1, sx = 1, y = 0, tilt = 0, face = Math.atan2(d.x, d.z); const mad = f.hp < f.max * .5, sl = L.slow; f.t -= dt;
  if (f.st === 'go') {
    f.p.addScaledVector(d, K.speed * sl * (mad ? 1.4 : 1) * dt * (dist > 3.4 ? 1 : 0)); const h = f.ph * 4; y = Math.abs(Math.sin(h)) * .3; tilt = Math.sin(h) * .09; if (dist < 2.7 && G.y < 2) hurtMe(12, f.p);
    if (f.cd < 0) { const m = K.moves[f.n++ % K.moves.length]; f.move = m; f.st = {slam: 'crouch', dash: 'aim'}[m] || 'crank'; f.t = m === 'dash' ? .95 / sl : .85; if (m === 'dash') { f.d = d.clone(); f.da = face; } }
  } else if (f.st === 'crank') {
    tilt = Math.sin(f.t * 30) * .05; sy = 1 + .05 * Math.sin(f.t * 40);
    if (f.t < 0) {
      const from = f.p.clone().setY(1.3), sh = (q, v) => throwBad(from, V(f.p.x + Math.sin(q), 0, f.p.z + Math.cos(q)), v * sl, false); tone(300, 900, .3, 'sawtooth', .16);
      if (f.move === 'fan') { const n = mad ? 7 : 5; for (let i = 0; i < n; i++) sh(face + (i - (n - 1) / 2) * .3, 7); }
      if (f.move === 'burst') { const n = mad ? 18 : 13; for (let i = 0; i < n; i++) sh(i / n * 6.283 + f.ph, 6); }
      if (f.move === 'rain') for (let i = 0; i < (mad ? 12 : 8); i++) gumball(G.pos.x + (i ? rnd(-8, 8) : 0), G.pos.z + (i ? rnd(-6, 6) : 0));
      f.st = 'go'; f.cd = mad ? 1.5 : 2.3;
    }
  } else if (f.st === 'aim') { face = f.da; sy = .85; sx = 1.1; tilt = Math.sin(f.t * 34) * .05; aimer.visible = true; aimer.position.x = f.p.x; aimer.position.z = f.p.z; aimer.rotation.y = f.da; aimer.material.opacity = .3 + .2 * Math.sin(f.t * 26); if (f.t < 0) { f.st = 'dash'; f.t = .62; aimer.visible = false; noise(.5, 700, .5); } }
  else if (f.st === 'dash') { face = f.da; f.p.addScaledVector(f.d, 24 * dt); tilt = Math.sin(f.t * 40) * .1; y = .2; if (dist < K.r + 1 && G.y < 2.2) hurtMe(K.dmg, f.p); if (f.t < 0) { f.st = 'rest'; f.t = 1; } }
  else if (f.st === 'crouch') { sy = .7 + .3 * Math.max(0, f.t - .6); sx = 1.18; f.mat.emissive.set(f.fl > 0 ? (f.K.boss ? '#5a4a30' : '#b8b0a0') : '#7a0f2a'); if (f.t < 0) { f.st = 'jump'; f.t = .85; f.a = f.p.clone(); f.to = G.pos.clone().setY(0); ring(f.to, 4.2, '#ff3d7f', .85).grow = false; } }
  else if (f.st === 'jump') { const q = 1 - Math.max(0, f.t) / .85; f.p.lerpVectors(f.a, f.to, q); y = Math.sin(q * Math.PI) * 6; sy = 1.12; if (f.t < 0) { shake = .8; sfx.boom(); burst(f.p.clone().setY(.4), K.col, 40, 8, 1.3); if (dist < 3.2 && G.y < 1.4) hurtMe(K.dmg, f.p); shock(f.p); if (mad || S.place) shock(f.p, .5); f.st = 'rest'; f.t = 1.5; } }
  else { sy = .9; tilt = Math.sin(f.ph * 9) * .05; if (f.t < 0) { f.st = 'go'; f.cd = mad ? 1 : 1.8; } }
  block(f.p, 1.6); turn(f, face, dt); f.o.position.set(f.p.x, y, f.p.z); f.o.rotation.y = f.yaw; f.b.rotation.z = tilt; const g = Math.min(1, f.in * 1.6); f.b.scale.set(K.h * sx * g, K.h * sy * g, K.h * sx * g); f.sh.position.set(f.p.x, .03, f.p.z);
}
function hazards(dt) {
  for (const q of waves) if (q.t > 0) { if (q.wait > 0) { q.wait -= dt; continue; } q.t -= dt; const R = 1.5 + (1.15 - q.t) * 9.5 * L.slow; q.m.visible = q.t > 0; q.m.position.x = q.p.x; q.m.position.z = q.p.z; q.m.scale.setScalar(R); q.m.material.opacity = clamp(q.t * 3, 0, .95); if (!q.hit && Math.abs(Math.hypot(G.pos.x - q.p.x, G.pos.z - q.p.z) - R) < .6 && G.y < .5) { q.hit = true; hurtMe(14, q.p); } }
  for (const q of drops) if (q.t > 0) { q.t -= dt; const p = q.ring.position; q.ball.position.set(p.x, .6 + Math.max(0, q.t) * 13, p.z); q.ring.scale.setScalar(1 + .1 * Math.sin(q.t * 24)); if (q.t <= 0) { q.ring.visible = q.ball.visible = false; burst(p.clone().setY(.4), ['#ff4d6d', '#ffd23f', '#5ad1ff'], 14, 5); sfx.pop(); if (Math.hypot(G.pos.x - p.x, G.pos.z - p.z) < 1.7 && G.y < 2.4) hurtMe(12, p); } }
  if (S.state === 'fight') { S.haz -= dt;
    if (S.haz < 0 && S.wave > 0 && !S.boss) { S.haz = S.place ? 7 : 5; for (let i = 0; i < 2 + S.place; i++) gumball(G.pos.x + rnd(-6, 6), G.pos.z + rnd(-5, 5)); } }
  const b = world.belt; if (b) { for (const d of duo) if (!d.air && d.pos.z > b.z0 && d.pos.z < b.z1) d.pos.x += b.v * dt; for (const f of foes) if (!f.K.boss && f.p.z > b.z0 && f.p.z < b.z1) f.p.x += b.v * dt; }
}
function block(p, r, soft) { if (!soft) p.x = clamp(p.x, -ARENA.x, ARENA.x); p.z = clamp(p.z, ARENA.z0, ARENA.z1); for (const [x, z, q] of world.solid) { const a = p.x - x, b = p.z - z, d = Math.hypot(a, b) || .01, m = q + r * .8; if (d < m) { p.x = x + a / d * m; p.z = z + b / d * m; } } }

/* ---------- the General ---------- */
const inp = {x: 0, y: 0, fire: false}, keys = {};
function nearest(max = 15) { let b, m = max; for (const f of foes) { const d = f.p.distanceTo(G.pos) - f.K.r; if (d < m && Math.abs(f.p.x) < 20) { m = d; b = f; } } return b; }
function slash(d, tg, dmg) { // Ginger: fire blade, up close
  d.atk = 1; d.alt = !d.alt; d.cool = .3; if (tg) { const v = V().subVectors(tg.p, d.pos).setY(0), l = v.length(); const gap = l - tg.K.r - .9; if (gap > .2) d.vel.copy(v.normalize().multiplyScalar(Math.min(14, gap * 7))); }
  const a = arcs.find(a => a.t <= 0) || arcs[0]; a.t = 1; a.d = d; a.alt = d.alt; const reach = 2.7 + S.power * .15; let hit = false;
  for (const f of foes) if (!f.dead && f.st !== 'jump') { const x = f.p.x - d.pos.x, z = f.p.z - d.pos.z, l = Math.hypot(x, z); if (l < reach + f.K.r && (l < 1.4 || (x * Math.sin(d.yaw) + z * Math.cos(d.yaw)) / l > .1)) { hurtFoe(f, dmg, d.pos); hit = true; } }
  for (const b of bad) if (b.t > 0 && Math.hypot(b.m.position.x - d.pos.x, b.m.position.z - d.pos.z) < reach) { b.t = 0; b.m.visible = b.sh.visible = false; burst(b.m.position, ['#ffb21f', '#fff'], 5, 4, .7); }
  for (const c of cages) if (!c.open && Math.hypot(c.x - d.pos.x, c.z - d.pos.z) < reach + .6) hitCage(c, 2); sfx.slash(); if (hit && d === G) shake = Math.max(shake, .12); }
function dagger(d, tg, n) { // Garlic: ice daggers, from far away
  d.atk = 1; d.alt = !d.alt; d.cool = Math.max(.15, .25 - S.power * .02); for (let i = 0; i < n; i++) { const s = shots.find(s => s.t <= 0); if (!s) break; const p = V(d.pos.x + Math.sin(d.yaw) * .6, .95 + d.y, d.pos.z + Math.cos(d.yaw) * .6); let a = tg ? Math.atan2(tg.p.x - p.x, tg.p.z - p.z) : d.yaw; a += (i - (n - 1) / 2) * .14; s.t = .8; s.m.position.copy(p); s.m.rotation.set(0, a, 0); s.v.set(Math.sin(a) * 25, 0, Math.cos(a) * 25); s.m.visible = true; } sfx.fire(); }
const strike = (d, tg, own) => d.kind === 'ginger' ? slash(d, tg, own ? 2 + S.power * .7 : 1.5) : dagger(d, tg, own ? Math.min(4, S.power) : 1);
function swap() { if (mode !== 'play' || S.state === 'won' || G.busy) return; other(); G.inv = Math.max(G.inv, .5); ring(G.pos, 1.8, G.kind === 'ginger' ? '#ffb21f' : '#6fc0ff', .35); sfx.swap(); hud(); }
function setCages() { const w = PLACES[S.place]; if (cages.filter(c => !c.open).length > 2) return; for (const [x, z] of [[rnd(4, 9), -6.4], [rnd(12, 17), rnd(1, 5)], [rnd(-17, -11), rnd(2, 5)]]) { const o = new T.Group(), bar = new T.MeshLambertMaterial({color: '#5a6280'}), cap = new T.MeshLambertMaterial({color: '#ffc62e'}), k = models[pick(w.kids)].scene.clone(); for (let i = 0; i < 12; i++) { const e = i / 12 * 6.283, m = new T.Mesh(new T.CylinderGeometry(.045, .045, 1.5, 5), bar); m.position.set(Math.cos(e) * .75, .85, Math.sin(e) * .75); o.add(m); } for (const y of [.08, 1.6]) { const m = new T.Mesh(new T.CylinderGeometry(.85, .85, .14, 18), y > 1 ? cap : bar); m.position.y = y; o.add(m); } k.scale.setScalar(1.05); k.position.y = .15; o.add(k); o.position.set(x, 0, z); scene.add(o); cages.push({o, k, x, z, hp: 5, sh: 0}); } }
function hitCage(c, d) { c.hp -= d; c.sh = .3; burst(V(c.x, 1, c.z), ['#ffc62e', '#8a94b0'], 5, 4, .7); sfx.hit(); if (c.hp > 0) return; c.open = true; scene.remove(c.o); burst(V(c.x, 1, c.z), ['#8a94b0', '#ffc62e', '#fff'], 22, 7); ring(V(c.x, 0, c.z), 2.4, '#ffe27a'); const o = new T.Group(); o.add(c.k); c.k.position.y = 0; o.position.set(c.x, 0, c.z); scene.add(o); kids.push({o, x: c.x, z: c.z, t: 0, side: c.x > 0 ? 1 : -1}); S.freed++; S.score += 500; S.sun = Math.min(100, S.sun + 20); life.hp = Math.min(100, life.hp + 12); pop(V(c.x, 2.2, c.z), 'Free! +500'); sfx.free(); hud(); }
function sunBlast() { if (mode !== 'play' || G.busy || S.sun < 100) return; S.sun = 0; for (const d of duo) { d.busy = 2; d.inv = 1.8; d.spin = 0; } G.bl = .7; P.bl = 0; sfx.veg(); say('Power of fruits and veggies!', '', 1.3); hud(); }
function boom(p, r, d, big) { sfx.boom(); shake = big ? .9 : .5; ring(p, r, '#ffb21f', .55); ring(p, r * .7, '#6fc0ff', .4); burst(p.clone().setY(.6), ['#ffb21f', '#ff5a14', '#6fc0ff', '#dff2ff'], big ? 70 : 34, big ? 11 : 8, 1.3); lightP.position.set(p.x, 2, p.z); lightP.intensity = 90; for (const f of [...foes]) if (f.p.distanceTo(p) < r + f.K.r) hurtFoe(f, d, p); for (const b of bad) if (b.t > 0 && b.m.position.distanceTo(p) < r) { b.t = 0; b.m.visible = b.sh.visible = false; } }

function jump() { if (mode !== 'play' || G.busy === 2 || S.state === 'won' || G.air > 1) return; G.air++; G.vy = G.air > 1 ? 9.2 : 10.4; if (G.air > 1) { G.spin = 1; ring(G.pos, 1.3, '#c6ff6b', .3); } else burst(G.pos.clone().setY(.1), ['#e8dccf', '#cbbfae'], 6, 2.4, .7); sfx.jump(); }
function air(dt) { G.spin = Math.max(0, G.spin - dt * 2.4); if (!G.air) return; G.vy -= 27 * dt; G.y += G.vy * dt;
  if (G.vy < 0) for (const f of foes) if (!f.dead && f.st !== 'jump' && Math.hypot(f.p.x - G.pos.x, f.p.z - G.pos.z) < f.K.r + .55 && G.y < f.K.h * .8 && G.y > .25) { G.vy = 9; G.air = 1; G.inv = Math.max(G.inv, .35); pop(f.p.clone().setY(f.K.h), 'Stomp!'); shake = .2; hurtFoe(f, 5, G.pos); break; }
  if (G.y <= 0) { G.y = 0; G.vy = 0; G.air = 0; G.spin = 0; sfx.land(); burst(G.pos.clone().setY(.1), ['#e8dccf', '#cbbfae'], 6, 2.4, .7); } }
function stepMe(dt) {
  air(dt); let mud = 1; if (!G.air) for (const [px, pz, pr] of world.puddles) if (Math.hypot(G.pos.x - px, G.pos.z - pz) < pr) mud = .42;
  let x = inp.x + (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), z = inp.y + (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0); const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
  if (G.busy === 2) x = z = 0; const k = 1 - Math.exp(-11 * dt); G.vel.x += (x * 7.6 * mud - G.vel.x) * k; G.vel.z += (z * 7.6 * mud - G.vel.z) * k; G.pos.addScaledVector(G.vel, dt); block(G.pos, .55);
  G.inv -= dt; G.cool -= dt; const far = G.kind === 'garlic', tg = nearest(far ? 14 : 5.2), want = inp.fire || keys.Space || keys.KeyJ || (L.auto && tg); let a = G.yaw;
  const cage = want && !tg && cages.find(c => !c.open && Math.hypot(c.x - G.pos.x, c.z - G.pos.z) < 4);
  if (want && tg) a = Math.atan2(tg.p.x - G.pos.x, tg.p.z - G.pos.z); else if (cage) a = Math.atan2(cage.x - G.pos.x, cage.z - G.pos.z); else if (Math.hypot(x, z) > .1) a = Math.atan2(x, z); if (G.busy !== 2) { const q = (a - G.yaw + Math.PI * 5) % (Math.PI * 2) - Math.PI; G.yaw += q * Math.min(1, dt * 18); if (want && G.cool < 0 && Math.abs(q) < .7) strike(G, tg, true); }
  if (G.busy === 2) { G.yaw += dt * 26; for (const f of foes) if (f.p.distanceTo(G.pos) < 6) f.p.addScaledVector(V().subVectors(G.pos, f.p).setY(0).normalize(), (f.K.boss ? 1 : 7) * dt); if (Math.random() < .7) burst(V(G.pos.x + rnd(-2, 2), .5, G.pos.z + rnd(-2, 2)), ['#ffb21f', '#6fc0ff'], 2, 5, .7); }
  if (G.bl > 0 && (G.bl -= dt) <= 0) { for (const d of duo) d.busy = 0; boom(G.pos, 9, S.boss ? 34 : 14, true); pillar.material.opacity = .42; pillar.position.x = G.pos.x; pillar.position.z = G.pos.z; }
  mate(dt);
  if (S.ct > 0 && (S.ct -= dt) <= 0) { S.combo = 0; hud(); }
  for (const p of picks) if (p.on && Math.hypot(p.m.position.x - G.pos.x, p.m.position.z - G.pos.z) < (p.kind === 'store' ? 1.7 : 1.35)) { p.on = false; p.m.visible = false; sfx.get(); ring(p.m.position, 2, '#ffe27a'); const at = G.pos.clone().setY(2.4); if (p.kind === 'carrot') { G.hp = Math.min(100, G.hp + 25); pop(at, 'Health up'); } else if (p.kind === 'sun') { S.sun = Math.min(100, S.sun + 40); pop(at, 'Sun power'); } else { G.hp = 100; S.power++; S.state = 'gap'; S.t = 2.4; say('Ninja power up!', 'Hotter blade, more daggers, full health'); } hud(); }
}
function mate(dt) { // the ninja you are not playing fights beside you
  const d = P; d.cool -= dt; if (d.busy === 2) { const a = performance.now() / 90; d.pos.set(G.pos.x + Math.cos(a) * 1.5, 0, G.pos.z + Math.sin(a) * 1.5); d.yaw += dt * 26; return; }
  let tg = null, m = d.kind === 'garlic' ? 9 : 5; for (const f of foes) { const q = f.p.distanceTo(d.pos) - f.K.r; if (q < m) { m = q; tg = f; } }
  const home = V(G.pos.x + (d.pos.x < G.pos.x ? -1.9 : 1.9), 0, G.pos.z + .9), to = tg && d.kind === 'ginger' && tg.p.distanceTo(G.pos) < 8 ? tg.p : home, v = V().subVectors(to, d.pos).setY(0), l = v.length(), sp = l > (to === home ? .5 : tg.K.r + 1.3) ? Math.min(8, l * 4) : 0; v.normalize().multiplyScalar(sp); const k = 1 - Math.exp(-9 * dt); d.vel.lerp(v, k); d.pos.addScaledVector(d.vel, dt); block(d.pos, .5); if (l > 16) d.pos.copy(home);
  const a = tg ? Math.atan2(tg.p.x - d.pos.x, tg.p.z - d.pos.z) : sp > .5 ? Math.atan2(v.x, v.z) : d.yaw, q = (a - d.yaw + Math.PI * 5) % (Math.PI * 2) - Math.PI; d.yaw += q * Math.min(1, dt * 12); if (tg && d.cool < 0 && (d.kind === 'garlic' || m < 1.9)) { strike(d, tg, false); d.cool = d.kind === 'garlic' ? .55 : .7; }
  if (d.air) { d.vy -= 27 * dt; d.y += d.vy * dt; if (d.y <= 0) d.y = d.vy = d.air = 0; } }
function pose(dt) {
  for (const d of duo) { d.t += dt; d.atk = Math.max(0, d.atk - dt * 4.2); const v = clamp(Math.hypot(d.vel.x, d.vel.z) / 7, 0, 1); poseNinja(d.n, d.t, mode === 'title' ? 0 : v, d.atk, d.air > 0, S.state === 'won' && mode !== 'title', d.alt); d.o.position.set(d.pos.x, d.y, d.pos.z); d.o.rotation.set(0, d.yaw, 0, 'YXZ'); if (d.spin > 0) { d.o.rotation.x = (1 - d.spin) * 6.283; const c = V(0, .9, 0).applyEuler(d.o.rotation); d.o.position.add(V(0, .9, 0).sub(c)); } d.o.visible = !(d === G && d.inv > 0 && mode === 'play' && d.busy !== 2 && Math.sin(d.inv * 40) > .3); d.sh.position.set(d.pos.x, .03, d.pos.z); d.ring.position.x = d.pos.x; d.ring.position.z = d.pos.z; d.ring.visible = d === G && mode === 'play'; if (d !== G) d.inv = 0; }
  for (const a of arcs) if (a.t > 0) { a.t -= dt * 5; const q = 1 - a.t; a.m.visible = a.t > 0; a.m.position.set(a.d.pos.x, .85 + a.d.y, a.d.pos.z); a.m.rotation.y = a.d.yaw - 1.57 - 1.25 + (a.alt ? 1 : -1) * (q - .5) * 1.5; a.m.scale.setScalar(.75 + q * .5); a.m.material.opacity = a.t * .9; }
  for (const c of cages) if (!c.open) { c.sh = Math.max(0, c.sh - dt); c.o.rotation.z = Math.sin(c.sh * 50) * c.sh * .3; c.k.position.y = .15 + Math.abs(Math.sin(performance.now() / 170 + c.x)) * .14; c.k.rotation.y = Math.sin(performance.now() / 400 + c.x) * .5; }
  for (let i = kids.length; i--;) { const k = kids[i]; k.t += dt; if (k.t > .9) { k.x += k.side * 7 * dt; k.z += (0 - k.z) * dt; } k.o.position.set(k.x, Math.abs(Math.sin(k.t * 9)) * (k.t < .9 ? .9 : .4), k.z); k.o.rotation.y = k.t < .9 ? k.t * 7 : k.side * 1.4; if (Math.abs(k.x) > 23) { scene.remove(k.o); kids.splice(i, 1); } }
  lightP.intensity *= Math.exp(-9 * dt); pillar.material.opacity *= Math.exp(-3.2 * dt); pillar.visible = pillar.material.opacity > .01;
}

/* ---------- everything that flies ---------- */
const mat4 = new T.Matrix4(), quat = new T.Quaternion(), sc = V();
function stepFx(dt) {
  for (const s of shots) if (s.t > 0) { s.t -= dt; s.m.position.addScaledVector(s.v, dt); s.m.rotateZ(dt * 16); for (const f of foes) { if (f.dead) continue; const p = s.m.position; if (Math.hypot(p.x - f.p.x, p.z - f.p.z) < f.K.r + .3 && !(f.st === 'jump')) { hurtFoe(f, 1, G.pos); burst(p, ['#6fc0ff', '#fff'], 3, 3, .7); s.t = 0; break; } } if (s.t > 0) for (const c of cages) if (!c.open && Math.hypot(s.m.position.x - c.x, s.m.position.z - c.z) < 1) { hitCage(c, 1); s.t = 0; break; } if (s.t <= 0) s.m.visible = false; }
  for (const b of bad) if (b.t > 0) { b.t -= dt; b.m.position.addScaledVector(b.v, dt); b.m.rotation.y += dt * 9; const p = b.m.position; b.sh.position.set(p.x, .03, p.z); if (Math.hypot(p.x - G.pos.x, p.z - G.pos.z) < .85 && G.y < 1.2) { hurtMe(10, p); b.t = 0; } if (b.t <= 0 || Math.abs(p.x) > 24) { b.t = 0; b.m.visible = b.sh.visible = false; } }
  for (let i = 0; i < 260; i++) { const b = bit[i]; if (b.t > -1) { if (b.t > 0) { b.t -= dt; b.v.y -= 19 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < .1) { b.p.y = .1; b.v.y *= -.4; b.v.x *= .7; b.v.z *= .7; } } const s = b.t > 0 ? b.s * Math.min(1, b.t * 3) : 0; mat4.compose(b.p, quat, sc.setScalar(s)); bits.setMatrixAt(i, mat4); if (b.t <= 0) b.t = -2; } } bits.instanceMatrix.needsUpdate = true;
  for (const r of rings) if (r.t > 0) { r.t -= dt; const q = 1 - Math.max(0, r.t) / r.d; r.m.scale.setScalar(r.grow === false ? r.r : r.r * (.2 + .8 * q)); r.m.material.opacity = r.grow === false ? .5 + .4 * Math.sin(q * 30) : 1 - q; if (r.t <= 0) { r.m.visible = false; r.grow = true; } }
  for (const p of picks) if (p.on) { p.t -= dt; p.m.rotation.y += dt * 2; p.m.position.y = .15 + Math.sin(performance.now() / 260) * .12; p.m.visible = p.t > 3 || Math.sin(p.t * 16) > -.2; if (p.t <= 0) { p.on = false; p.m.visible = false; } }
  for (const q of pops) if (q.t > 0) { q.t -= dt; q.p.y += dt * 1.6; const v = q.p.clone().project(cam); q.e.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px,${(1 - v.y) / 2 * innerHeight}px) translate(-50%,-50%)`; q.e.style.opacity = clamp(q.t * 2.5, 0, 1); }
}
function arrow() { const p = S.state === 'shop' && picks.find(p => p.on && p.kind === 'store'); show('arr', !!p); if (!p) return; const v = p.m.position.clone().setY(3.6).project(cam); $('arr').style.transform = `translate(${clamp((v.x + 1) / 2 * innerWidth, 30, innerWidth - 30)}px,${clamp((1 - v.y) / 2 * innerHeight, 90, innerHeight - 60) - 20 + Math.sin(performance.now() / 160) * 8}px)`; }

function flow(dt) {
  if (S.state === 'gap') { if ((S.t -= dt) <= 0) nextWave(); return; }
  if (S.state === 'won') { if ((S.t -= dt) <= 0) finish(true); return; }
  if (S.state === 'shop') return;
  const w = waveOf(S.wave); S.spawn -= dt;
  if (S.spawn <= 0 && foes.length < w.max) { if (S.left.length) { spawn(S.left.pop()); S.spawn = w.every / L.slow; hud(); } else if (w.boss && S.boss?.hp > 0) { spawn(pick(PLACES[S.place].help)); S.spawn = w.every; } }
  if (!w.boss && !S.left.length && !foes.length) { S.state = 'shop'; say('Room is clear!', 'Run to Ninja Greens for a power up'); sfx.get(); drop(V(STORE.x, 0, STORE.z), 'store', true); hud(); }
}
function won() { S.state = 'won'; S.t = 3.4; for (const f of foes) if (!f.dead) { burst(f.p.clone().setY(1), f.K.col, 18); f.dead = true; } for (const b of bad) { b.t = 0; b.m.visible = b.sh.visible = false; } shake = 1.2; sfx.boom(); setTimeout(sfx.win, 500); G.busy = 0; for (const d of duo) { d.y = d.air = d.spin = d.atk = 0; d.vel.set(0, 0, 0); } P.pos.set(G.pos.x + 1.8, 0, G.pos.z); G.busy = 3; show('boss', false); say(`${PLACES[S.place].name} is shut down!`); if (S.place < 1 && open() <= S.place) store.set('gng-open', S.place + 1); }
function lost() { S.state = 'lost'; for (const f of foes) if (f.p.z > G.pos.z - 1) f.o.visible = f.sh.visible = false; for (const d of duo) d.yaw = 0; sfx.lose(); finish(false); }
function finish(w) {
  mode = 'over'; if (!w) music.pause(); const best = Math.max(S.score, +store.get('gng-best') || 0), p = PLACES[S.place], nx = PLACES[(S.place + 1) % 2]; store.set('gng-best', best); S.won = w;
  $('end').querySelector('h2').textContent = w ? (S.place ? 'The snacks are safe!' : 'You shut down the lab!') : 'The ninjas need a rest';
  $('end').querySelector('p').textContent = `Baby snacks freed: ${S.freed}. Score ${S.score.toLocaleString()}. Best ${best.toLocaleString()}. ` + (w ? (S.place ? `But Process Chaos is building it all back. Ready for round ${S.round + 2}?` : `Next stop, the ${nx.name}!`) : `Eat your vegetables and get back to ${S.wave > 2 ? 'the boss' : waveName(S.wave)}.`);
  $('again').textContent = w ? `Go to the ${nx.name}` : 'Try again'; show('end', true); show('hud', false); 
}

/* ---------- loop ---------- */
let last = 0, tl = 0, slow = 0; const look = V(0, 1.6, -3), eye = V(0, 8, 13);
function step(dt) {
  if (mode === 'play') { if (S.state !== 'won') stepMe(dt); else for (const d of duo) d.yaw += (0 - (d.yaw % 6.283)) * Math.min(1, dt * 5); if (mode === 'play') { hazards(dt); for (const f of foes) if (!f.dead) stepFoe(f, dt); for (let i = foes.length; i--;) if (foes[i].dead) { foes[i].dead = false; kill(foes[i]); foes.splice(i, 1); if (S.state === 'fight') hud(); } flow(dt); } }
  if (mode !== 'pause') { pose(dt); stepFx(dt); world.tick?.(dt); }
}
function camera(dt) {
  const tall = innerWidth < innerHeight; let a, b;
  if (mode === 'title') { a = tall ? V(4.1, 2.6, 8.4) : V(1.8, 1.7, 8); b = tall ? V(4.1, 2.7, 0) : V(1.9, 1.45, 0); }
  else if (S.state === 'won') { a = V(G.pos.x * .95 + .9, 2.2, G.pos.z + 5.6); b = V(G.pos.x + .9, 1.3, G.pos.z); }
  else { a = V(clamp(G.pos.x, -12, 12) * .94, tall ? 10 : 7.2, clamp(G.pos.z, -5, 4) + (tall ? 13.5 : 10.6)); b = V(clamp(G.pos.x, -12, 12), 1.3, clamp(G.pos.z, -5, 4) - 3.4); a.y += G.y * .25; }
  const k = tl++ < 2 ? 1 : 1 - Math.exp(-5 * dt); eye.lerp(a, k); look.lerp(b, k); cam.position.copy(eye); if (shake > .01) { cam.position.x += rnd(-1, 1) * shake * .4; cam.position.y += rnd(-1, 1) * shake * .3; shake *= Math.exp(-6 * dt); } cam.lookAt(look);
}
function loop(t) {
  requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; const dt = Math.min(.05, raw || .016);
  if (raw < .2 && mode === 'play') { slow += ((raw > .027 ? 1 : 0) - slow) * .02; if (slow > .6 && ratio > .8) { ratio = Math.max(.8, ratio * .82); renderer.setPixelRatio(ratio); size(); slow = 0; } } // slower tablets get a softer picture, not a choppy one
  step(dt); if (mode !== 'pause') camera(dt); if (mode === 'play') arrow(); renderer.render(scene, cam);
}

/* ---------- controls ---------- */
let sid = null, ox = 0, oy = 0; const st = $('st');
let tap = 0;
addEventListener('pointerdown', e => { if (mode === 'play' && !e.target.closest('button')) { if (e.timeStamp - tap < 330) { jump(); tap = 0; } else tap = e.timeStamp; } if (mode !== 'play' || e.target.closest('button') || sid !== null || (e.pointerType !== 'mouse' && e.clientX > innerWidth * .6)) return; sid = e.pointerId; ox = e.clientX; oy = e.clientY; const r = st.offsetWidth / 2; st.style.left = ox - r + 'px'; st.style.bottom = 'auto'; st.style.top = oy - r + 'px'; });
addEventListener('pointermove', e => { if (e.pointerId !== sid) return; let x = e.clientX - ox, y = e.clientY - oy; const l = Math.hypot(x, y), m = 52; if (l > m) { x *= m / l; y *= m / l; } inp.x = Math.abs(x) + Math.abs(y) < 9 ? 0 : x / m; inp.y = inp.x === 0 && Math.abs(y) < 9 ? 0 : y / m; st.firstElementChild.style.transform = `translate(${x}px,${y}px)`; });
const endStick = e => { if (e && e.pointerId !== sid) return; sid = null; inp.x = inp.y = 0; st.removeAttribute('style'); st.firstElementChild.style.transform = ''; };
addEventListener('pointerup', endStick); addEventListener('pointercancel', endStick);
const hold = (id, dn, up) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* fine */ } b.classList.add('dn'); dn(); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, () => { b.classList.remove('dn'); up?.(); }); };
hold('bf', () => { inp.fire = true; }, () => { inp.fire = false; }); hold('bj', jump); hold('bg', swap); hold('bb', sunBlast);
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (/^(Arrow|Space)/.test(e.code) && mode === 'play') e.preventDefault(); if (e.repeat) return; keys[e.code] = true; if (/^(Shift|KeyC|KeyN)/.test(e.code)) jump(); if (/^(KeyG|KeyK|Tab|KeyE)/.test(e.code)) { e.preventDefault(); swap(); } if (e.code === 'KeyF' || e.code === 'KeyL') sunBlast(); if (e.code === 'KeyP' || e.code === 'Escape') pause(mode === 'play'); });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; inp.fire = false; endStick(); }); addEventListener('contextmenu', e => e.preventDefault());
function pause(on) { $('now').textContent = SONGS[song] || ''; if (on && mode === 'play') { mode = 'pause'; music.pause(); show('paus', true); for (const k in keys) keys[k] = false; inp.fire = false; endStick(); } else if (!on && mode === 'pause') { mode = 'play'; show('paus', false); audioOn(); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); music.pause(); } });
$('bp').onclick = () => pause(true); $('res').onclick = () => pause(false); $('quit').onclick = toTitle; $('bm').onclick = () => setMute(!muted); $('p1').onclick = () => start('little'); $('p2').onclick = () => start('big'); $('home').onclick = toTitle; $('skip').onclick = nextSong; let sngT; $('bx').onclick = () => { if (muted) setMute(false); nextSong(); $('sng').textContent = '♪ ' + $('now').textContent; $('sng').style.opacity = 1; clearTimeout(sngT); sngT = setTimeout(() => { $('sng').style.opacity = 0; }, 2600); };
$('again').onclick = () => S.won ? start(lv, 0, (S.place + 1) % 2, {place: -1, round: S.round + (S.place ? 1 : 0), score: S.score, sun: S.sun, freed: S.freed}) : start(lv, S.wave, S.place, {place: S.place, round: S.round, score: Math.round(S.score * .5), freed: S.freed});
let ans = 0; $('gu').onclick = () => { const a = rnd(6, 9) | 0, b = rnd(6, 9) | 0; ans = a * b; $('gq').textContent = `${a} times ${b}`; $('ga').value = ''; show('g1', true); show('g2', false); show('gate', true); };
$('gk').onclick = () => { if (+$('ga').value === ans) { show('g1', false); show('g2', true); } else $('gu').onclick(); }; $('ga').onkeydown = e => { if (e.key === 'Enter') $('gk').onclick(); }; $('gb').onclick = $('gc').onclick = () => show('gate', false);
setMute(muted);
window.grb = {jump, swap, setWorld, toPlace, PLACES, music, S, get G() { return G; }, get P() { return P; }, cages, foes, inp, keys, picks, step, start, nextWave, hurtFoe, sunBlast, renderer, get mode() { return mode; }};
boot().catch(e => { console.error(e); $('lt').textContent = 'Something did not load. Check your internet and open the page again.'; });
