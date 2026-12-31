// Rise of the Legends, General Rich Broccoli: rules, controls, enemies and waves.
import * as T from 'three';
import {GLTFLoader} from './lib/GLTFLoader.js';
import {buildWorld} from './world.js';
import {buildHub, SPOTS, route} from './hub.js';

/* ---------- things you will want to change ---------- */
const FOES = {
  blob:  {h: 1.75, hp: 3, speed: 2.5, r: .75, dmg: 9,  pts: 100, col: ['#3fc0e8', '#ff8ac4', '#ffd23f']},
  cone:  {h: 2.15, hp: 3, speed: 4.1, r: .7,  dmg: 9,  pts: 150, col: ['#ff9ccb', '#7fd8f0', '#fff']},
  taffy: {h: 1.9,  hops: 1, hp: 4, speed: 3.3, r: .75, dmg: 12, pts: 200, col: ['#8d4fd0', '#ff7d6a', '#5fd6c8']},
  chip:  {h: 2.5,  hp: 8, speed: 1.8, r: .85, dmg: 14, pts: 300, col: ['#f2b93a', '#d98a1f', '#fff0b0'], throws: 3.2},
  puff:  {h: 1,    hops: 1, hp: 1, speed: 5,   r: .55, dmg: 5,  pts: 50,  col: ['#ff9ccb', '#7fd8f0', '#fff']},
  dog:   {h: 1.9,  hops: 1, hp: 6, speed: 2.6, r: .95, dmg: 14, pts: 250, col: ['#4a4a6a', '#ff4d5e', '#49d0e0'], reach: 6.5, lunge: [.55, 13]},
  beast: {h: 2.7,  hp: 13, speed: 2.1, r: 1,  dmg: 16, pts: 400, col: ['#a8325a', '#ff9a2e', '#2fa8a0'], throws: 4},
  boss:  {boss: 1, h: 5.4, hp: 440, speed: 2.1, r: 2,   dmg: 20, pts: 5000, col: ['#ff9ccb', '#58b9ee', '#fff'], moves: ['fan', 'fan', 'slam']},
  taff:  {boss: 1, h: 5,   hp: 560, speed: 2.5, r: 2,   dmg: 20, pts: 6000, col: ['#b03a6a', '#ff9a3e', '#ffd27a'], moves: ['dash', 'fan', 'slam', 'dash']},
  bag:   {boss: 1, h: 5.6, hp: 680, speed: 2.1, r: 1.9, dmg: 22, pts: 7000, col: ['#f2a52e', '#ffd23f', '#3a5fc0'], moves: ['burst', 'slam', 'burst', 'dash']},
  melon: {boss: 1, h: 6.2, hp: 820, speed: 2.4, r: 2.1, dmg: 24, pts: 9000, col: ['#8fae2e', '#ff5a4a', '#ffd23f'], moves: ['rain', 'burst', 'slam', 'dash', 'slam']},
};
const PLACES = [
  {key: 'north', name: 'North Philly', boss: 'boss', bossName: 'The Cotton Candy Machine', songs: [2, 10, 12, 9, 11], waves: [
    {tag: 'Sugar Blobs on the block!', max: 6, every: 1.2, foes: {blob: 11}}, {tag: 'Cotton Candy Cones! You got grenades now.', max: 8, every: .9, foes: {cone: 11, blob: 5}}, {tag: 'Taffy can jump! No hiding on the boxes.', max: 9, every: .75, foes: {taffy: 11, puff: 9}}, {tag: 'Chips and Balloon Dogs! Use the truck.', max: 10, every: .7, foes: {chip: 7, dog: 6, cone: 8}}], help: ['blob', 'cone']},
  {key: 'west', name: 'West Philly', boss: 'taff', bossName: 'Taff Trap', songs: [16, 22, 1, 18, 7], waves: [
    {tag: 'Watch out for the trolley! It bowls them over, too.', max: 9, every: .8, foes: {puff: 14, cone: 6}}, {tag: 'Balloon Dogs! Jump when they charge.', max: 9, every: .8, foes: {dog: 8, puff: 8, blob: 4}}, {tag: 'Candy in the park!', max: 10, every: .7, foes: {cone: 12, taffy: 8}}, {tag: 'Shhh! Taffy at the library.', max: 11, every: .6, foes: {taffy: 12, dog: 6, chip: 5}}], help: ['puff', 'puff', 'dog']},
  {key: 'south', name: 'South Philly', boss: 'bag', bossName: 'The Bad Chip Bag', songs: [15, 13, 3, 14, 4], waves: [
    {tag: 'Syrup on the street! It slows you down, so jump it.', max: 10, every: .7, foes: {chip: 9, puff: 12}}, {tag: 'Taffy Beasts at the market!', max: 10, every: .7, foes: {beast: 6, cone: 10, blob: 5}}, {tag: 'Paint the alley green!', max: 11, every: .6, foes: {taffy: 12, chip: 7, puff: 8}}, {tag: 'Game day! Everybody is here.', max: 12, every: .5, foes: {beast: 7, dog: 8, chip: 7, puff: 10}}], help: ['chip', 'puff', 'puff']},
  {key: 'center', name: 'Center City', boss: 'melon', bossName: 'The Mutant Melon', songs: [20, 17, 19, 8, 21, 5, 6], waves: [
    {tag: 'Gumballs from the sky! Stay out of the red circles.', max: 11, every: .6, foes: {taffy: 12, puff: 14}}, {tag: 'They want the whole city!', max: 12, every: .55, foes: {dog: 9, beast: 6, cone: 10}}, {tag: 'Splash them at the fountain!', max: 12, every: .5, foes: {puff: 16, taffy: 12, chip: 6}}, {tag: 'No permits for monsters!', max: 14, every: .45, foes: {beast: 10, chip: 10, dog: 9, taffy: 10}}], help: ['dog', 'taffy', 'puff']},
];
const SONGS = ['', 'Water Malone: The First Red King', 'General Broccoli: Last Stand Green', 'Colonel Corn: Sweet War', 'Sweet Enough', 'Sweet Talk', 'The Words I Never Finished', 'Corny: Sweet Rebellion', 'Kernels of War', 'Fruit Force', 'Veggie Force: Rise of the Roots', 'The Garden of Care', 'Cotton Crunch: Carnage Carnival', 'Mystery Meat', 'Mystery Meat 2: The Secret Menu', 'Good Chips vs Bad Chips', 'Ginger Ninja x Garlic Ninja', 'Mutant Fruit', 'Brainberry Clan', 'Dragon Fruit', 'The Great Food Fight', 'Harvest of Victory', 'We Are the Power'];
const LEVELS = {little: {auto: true, hurt: .5, slow: .85, tough: .7, drop: .3}, big: {auto: false, hurt: 1.25, slow: 1.2, tough: 1.35, drop: .14}};
/* ----------------------------------------------------- */

const $ = i => document.getElementById(i), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), pick = a => a[Math.random() * a.length | 0];
const show = (i, on) => { $(i).hidden = !on; };
const store = {get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } }};

// everything the player keeps: cash, lives, grenades and upgrades. No limits on any of them.
const bank = (() => { const d = {cash: 0, lives: 3, nades: 0, up: {}, wins: [0, 0, 0, 0], at: 'north', lv: ''}; try { Object.assign(d, JSON.parse(store.get('grb-save') || '{}')); } catch { /* start fresh */ } return d; })(), up = k => bank.up[k] || 0;
const GEAR = [
  {k: 'gun', name: 'Stronger blaster', tell: 'Hits 20% harder', max: 8, cost: n => 150 + n * 150},
  {k: 'hp', name: 'Tougher General', tell: '20 more health', max: 8, cost: n => 120 + n * 120},
  {k: 'boot', name: 'Faster boots', tell: 'Run quicker', max: 5, cost: n => 150 + n * 200},
  {k: 'nade', name: 'Bigger grenades', tell: 'Wider, stronger boom', max: 6, cost: n => 120 + n * 140},
  {k: 'sun', name: 'Sun power', tell: 'Sun Blast fills faster', max: 6, cost: n => 120 + n * 140},
  {k: 'g5', name: '5 grenades', tell: 'Keep as many as you want', give: 'nades', n: 5, cost: () => 40},
  {k: 'l1', name: '1 extra life', tell: 'Keep as many as you want', give: 'lives', n: 1, cost: () => 80},
];
const MAX = () => 100 + 20 * up('hp'), save = () => store.set('grb-save', JSON.stringify(bank));

const renderer = new T.WebGLRenderer({canvas: $('c'), antialias: devicePixelRatio < 2, powerPreference: 'high-performance'});
let ratio = Math.min(devicePixelRatio, 1.6);
renderer.setPixelRatio(ratio);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(48, 1, .3, 320);
function size() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 62 : 48; cam.updateProjectionMatrix(); }
addEventListener('resize', size); size();

/* ---------- sound ---------- */
let ac, out, voice, muted = store.get('grb-mute') === '1';
const music = new Audio(); music.volume = .32; let line = [], song = 0;
const cue = n => 'a/t' + String(n).padStart(2, '0') + '.mp3';
function queue(list) { const rest = SONGS.map((_, i) => i).filter(i => i && !list.includes(i)).sort(() => Math.random() - .5); line = [...list, ...rest]; nextSong(); } // the neighborhood's songs first, then the rest of the album
function nextSong() { if (!line.length) line = SONGS.map((_, i) => i).slice(1).sort(() => Math.random() - .5); song = line.shift(); music.src = cue(song); $('now').textContent = SONGS[song]; if (ac && !muted && (mode === 'play' || mode === 'map')) music.play().catch(() => {}); }
music.addEventListener('ended', nextSong); let bad404 = 0; music.addEventListener('error', () => { if (bad404++ < 5) setTimeout(nextSong, 800); });
function audioOn() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.connect(ac.destination); out.gain.value = muted ? 0 : .5;
    fetch('a/veg.mp3').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { voice = b; }).catch(() => {}); } catch { return; } }
  ac.resume?.(); if (!muted) music.play().catch(() => {});
}
function tone(f0, f1, d, type = 'square', g = .2, wait = 0) { if (!ac || muted) return; const t = ac.currentTime + wait, o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(a).connect(out); o.start(t); o.stop(t + d); }
let nb; function noise(d, f, g = .4) { if (!ac || muted) return; if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const x = nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), q = ac.createBiquadFilter(), a = ac.createGain(), t = ac.currentTime; s.buffer = nb; q.type = 'lowpass'; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(60, t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(q).connect(a).connect(out); s.start(t); s.stop(t + d); }
const sfx = {
  fire: () => tone(rnd(620, 700), 210, .11, 'triangle', .28), hit: () => tone(260, 120, .08, 'square', .1), pop: () => { tone(300, 900, .13, 'sine', .35); noise(.2, 1800, .25); },
  boom: () => { noise(.7, 900, .9); tone(120, 35, .5, 'sine', .7); }, hurt: () => tone(220, 90, .22, 'sawtooth', .22), get: () => [660, 880, 1320].forEach((f, i) => tone(f, f, .12, 'triangle', .28, i * .07)),
  jump: () => tone(260, 620, .2, 'sine', .3), land: () => noise(.12, 500, .3), bell: () => [0, .16, .32, .6, .76].forEach(w => tone(1560, 1500, .22, 'triangle', .3, w)),
  wave: () => [392, 392, 523, 659].forEach((f, i) => tone(f, f, .16, 'square', .15, i * .12)), win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, .22, 'triangle', .3, i * .14)), lose: () => [392, 330, 262].forEach((f, i) => tone(f, f * .95, .3, 'triangle', .3, i * .22)),
  veg() { if (!voice || muted) return; const s = ac.createBufferSource(), a = ac.createGain(); a.gain.value = 2.2; s.buffer = voice; s.connect(a).connect(out); s.start(); },
};
function setMute(m) { muted = m; store.set('grb-mute', m ? '1' : '0'); $('wav').style.opacity = m ? 0 : 1; if (out) out.gain.value = m ? 0 : .5; if (m) music.pause(); else if (ac && (mode === 'play' || mode === 'map')) music.play().catch(() => {}); }

/* ---------- loading ---------- */
const models = {}, loader = new GLTFLoader();
let world, glow, hub, mode = 'load';
const kindsOf = p => [...new Set([...p.waves.flatMap(w => Object.keys(w.foes)), ...p.help, p.boss])];
const pending = {};
const load = k => pending[k] ||= (async () => { const g = await loader.parseAsync(Uint8Array.from(atob((await import(`./m/${k}.js`)).default), c => c.charCodeAt(0)).buffer, ''); g.scene.traverse(o => { if (o.isMesh) { const map = o.material.map; map.anisotropy = 2; o.material = new T.MeshLambertMaterial({map}); o.frustumCulled = k !== 'general'; } }); models[k] = g; })();
async function need(list) { let n = 0; const bar = $('load').querySelector('i'); bar.style.width = '4%'; await Promise.all(list.map(k => load(k).then(() => { bar.style.width = 100 * ++n / list.length + '%'; }))); }
function setWorld(key) { if (world?.key === key) return; world?.drop(); world = buildWorld(scene, key); glow = world.glow; }
async function boot() {
  try { await Promise.race([Promise.all([document.fonts.load('40px Bungee'), document.fonts.load('800 17px Nunito')]), new Promise(r => setTimeout(r, 2500))]); } catch { /* fallback font */ }
  setWorld('north'); await need(['general', 'nade', ...kindsOf(PLACES[0])]);
  setup(); show('load', false); toTitle(); requestAnimationFrame(loop);
  for (const p of PLACES.slice(1)) for (const k of kindsOf(p)) await load(k).catch(() => { delete pending[k]; });
}

/* ---------- actors ---------- */
let shadowMat; const shadowGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const shadow = s => { const m = new T.Mesh(shadowGeo, shadowMat); m.scale.set(s, 1, s); m.position.y = .03; m.renderOrder = 1; scene.add(m); return m; };
const spark = (col, s, op = 1) => { const m = new T.Sprite(new T.SpriteMaterial({map: glow, color: col, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: op})); m.scale.setScalar(s); return m; };
const G = {pos: V(), vel: V(), yaw: 0, hp: 100};
let mix, acts = {}, cur, gun, muzzle, core, handR, blastRing, pillar, lightP;
const waves = [], drops = []; let aimer; let bits, bitN = 0; const bit = [];
const seeds = [], shots = [], bad = [], nades = [], picks = [], foes = [], rings = [];

function setup() {
  shadowMat = new T.MeshBasicMaterial({map: glow, color: '#120526', transparent: true, opacity: .62, depthWrite: false});
  const g = models.general.scene; G.o = new T.Group(); G.o.add(g); g.scale.setScalar(1.08); scene.add(G.o); G.sh = shadow(2);
  g.traverse(o => { if (o.name === 'hand_r') handR = o; if (o.isMesh) o.material.color.setScalar(1.35); });
  mix = new T.AnimationMixer(g);
  for (const c of models.general.animations) { const a = acts[c.name] = mix.clipAction(c); if (c.name === 'throw' || c.name === 'slam') { a.setLoop(T.LoopOnce); a.clampWhenFinished = true; } }
  acts.run.timeScale = 1.15; acts.throw.timeScale = 1.5; acts.slam.timeScale = 1.1; mix.addEventListener('finished', () => { G.busy = 0; });
  // the broccoli blaster
  gun = new T.Group(); const L = c => new T.MeshLambertMaterial({color: c}), part = (geo, m, x, y, z) => { const q = new T.Mesh(geo, m); q.position.set(x, y, z); gun.add(q); return q; };
  const st = L('#a9d75c'), lf = L('#3c8f2c'), fl = L('#2f7f2b'), cyl = (a, b, l) => new T.CylinderGeometry(a, b, l, 9).rotateX(Math.PI / 2);
  part(cyl(.1, .13, .95), st, 0, 0, .25); part(cyl(.17, .17, .16), lf, 0, 0, .02); part(cyl(.15, .15, .12), lf, 0, 0, .52); part(new T.BoxGeometry(.08, .24, .12), st, 0, -.17, -.04); part(new T.BoxGeometry(.1, .16, .34), lf, 0, -.02, -.3);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; part(new T.IcosahedronGeometry(.085, 1), fl, Math.cos(a) * .1, Math.sin(a) * .1, .74); } part(new T.IcosahedronGeometry(.09, 1), fl, 0, 0, .8);
  core = part(new T.SphereGeometry(.12, 10, 8), new T.MeshBasicMaterial({color: '#ffe680'}), 0, .1, .22); core.add(spark('#ffc02e', .8, .8)); muzzle = spark('#c6ff6b', 1.5); muzzle.position.z = .95; gun.add(muzzle); scene.add(gun);
  const flo = new T.IcosahedronGeometry(.17, 1), flm = new T.MeshBasicMaterial({color: '#b8ff5e'});
  for (let i = 0; i < 36; i++) { const m = new T.Mesh(flo, flm); m.add(spark('#6dff3a', 1.25, .75)); m.visible = false; scene.add(m); shots.push({m, v: V(), t: 0}); }
  const chip = new T.SphereGeometry(.42, 10, 6).scale(1, .22, .75), cane = new T.TorusGeometry(.3, .11, 6, 10, Math.PI * 1.25); const cm = L('#f5bd3d'), pm = L('#ff86bd');
  for (let i = 0; i < 24; i++) { const m = new T.Group(), a = new T.Mesh(chip, cm), b = new T.Mesh(cane, pm), c = new T.Mesh(new T.CylinderGeometry(.11, .11, .9, 6), pm); c.position.set(.3, -.42, 0); b.add(c); m.add(a, b, spark('#ff5a7a', 1.7, .5)); m.visible = false; scene.add(m); bad.push({m, a, b, v: V(), t: 0, sh: shadow(.9)}); }
  for (let i = 0; i < 4; i++) { const m = models.nade.scene.clone(); m.scale.setScalar(.62); const q = new T.Group(); q.add(m, spark('#6dff3a', 1.6, .6)); q.visible = false; scene.add(q); nades.push({m: q, a: V(), b: V(), t: -1}); }
  bits = new T.InstancedMesh(new T.IcosahedronGeometry(.13, 0), new T.MeshLambertMaterial(), 260); bits.frustumCulled = false; bits.instanceColor = new T.InstancedBufferAttribute(new Float32Array(780), 3); scene.add(bits);
  const zero = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < 260; i++) { bit.push({t: 0, p: V(), v: V(), s: 1}); bits.setMatrixAt(i, zero); }
  for (let i = 0; i < 5; i++) { const m = new T.Mesh(new T.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending})); m.visible = false; m.position.y = .08; scene.add(m); rings.push({m, t: 0}); }
  pillar = new T.Mesh(new T.CylinderGeometry(1.1, 1.6, 26, 18, 1, true), new T.MeshBasicMaterial({color: '#ffe27a', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide})); pillar.position.y = 13; scene.add(pillar);
  lightP = new T.PointLight('#9dff5a', 0, 14, 1.4); scene.add(lightP);
  for (let i = 0; i < 5; i++) { const m = new T.Mesh(new T.RingGeometry(.93, 1.07, 56).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({color: '#ff5a9a', transparent: true, depthWrite: false, side: T.DoubleSide})); m.visible = false; m.position.y = .12; scene.add(m); waves.push({m, t: 0}); }
  for (let i = 0; i < 16; i++) { const ring = new T.Mesh(new T.RingGeometry(1.25, 1.5, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({color: '#ff2d5a', transparent: true, opacity: .8, depthWrite: false})), ball = new T.Mesh(new T.SphereGeometry(.62, 12, 9), L(['#ff4d6d', '#ffd23f', '#5ad1ff', '#b06aff'][i % 4])); ring.visible = ball.visible = false; scene.add(ring, ball); drops.push({ring, ball, t: 0}); }
  aimer = new T.Mesh(new T.PlaneGeometry(3, 15).rotateX(-Math.PI / 2).translate(0, 0, 7.5), new T.MeshBasicMaterial({color: '#ff2d5a', transparent: true, opacity: .4, depthWrite: false})); aimer.visible = false; aimer.position.y = .07; scene.add(aimer);
  const sg = new T.SphereGeometry(.24, 10, 8).scale(.8, 1.35, .5), sm = new T.MeshLambertMaterial({color: '#ffd23f', emissive: '#a86a00'}); for (let i = 0; i < 90; i++) { const m = new T.Mesh(sg, sm); m.add(spark('#ffc02e', 1.1, .55)); m.visible = false; scene.add(m); seeds.push({m, on: false}); }
  for (let i = 0; i < 6; i++) picks.push({m: makePick(), on: false});
  for (let i = 0; i < 12; i++) { const e = document.createElement('div'); e.className = 'pop'; $('hud').append(e); pops.push({e, t: 0, p: V()}); }
}
function makePick() { // a bunch of greens in a basket of light
  const g = new T.Group(), L = c => new T.MeshLambertMaterial({color: c}); const c = g.carrot = new T.Group(); for (let i = -1; i < 2; i++) { const a = new T.Mesh(new T.ConeGeometry(.17, .8, 8).rotateX(Math.PI), L('#ff7a1f')); a.position.set(i * .2, .75, 0); a.rotation.z = i * .3; const b = new T.Mesh(new T.IcosahedronGeometry(.16, 0), L('#5cc23a')); b.position.set(i * .3, 1.2, 0); c.add(a, b); }
  const s = g.sun = new T.Group(); s.add(new T.Mesh(new T.IcosahedronGeometry(.36, 1), new T.MeshBasicMaterial({color: '#ffe27a'}))); s.children[0].position.y = .85; s.add(spark('#ffb52e', 2.2)); s.children[1].position.y = .85;
  const n = g.nade = models.nade.scene.clone(); n.scale.setScalar(.8); n.position.y = .35; g.add(c, s, n, spark('#fff2a8', 2.4, .4)); g.children[3].position.y = .8; g.visible = false; scene.add(g); return g;
}
function play(n, fade = .14) { const a = acts[n]; if (cur === a && n !== 'throw' && n !== 'slam') return; a.reset().play(); if (cur && cur !== a) cur.crossFadeTo(a, fade, false); cur = a; }

/* ---------- small helpers ---------- */
function burst(p, cols, n = 16, pow = 6, s = 1) { for (let i = 0; i < n; i++) { const b = bit[bitN = (bitN + 1) % 260]; b.t = rnd(.5, 1); b.p.copy(p); b.v.set(rnd(-1, 1) * pow, rnd(.3, 1.2) * pow, rnd(-1, 1) * pow); b.s = rnd(.6, 1.7) * s; bits.setColorAt(bitN, new T.Color(pick(cols))); } bits.instanceColor.needsUpdate = true; }
function ring(p, r, col, d = .5) { const q = rings.find(q => q.t <= 0) || rings[0]; q.t = q.d = d; q.r = r; q.m.position.set(p.x, .1, p.z); q.m.material.color.set(col); q.m.visible = true; return q; }
const pops = []; let popN = 0;
function pop(p, s) { const q = pops[popN = (popN + 1) % 12]; q.t = .9; q.p.copy(p); q.e.textContent = s; }
let msgT; function say(a, b = '', d = 2.2) { const m = $('msg'); m.textContent = a; const s = document.createElement('small'); s.textContent = b; m.append(s); m.style.opacity = 1; clearTimeout(msgT); msgT = setTimeout(() => { m.style.opacity = 0; }, d * 1000); }
let shake = 0;

/* ---------- game state ---------- */
let A = {x0: -18.5, x1: 18.5, z0: -8.3, z1: 7}; const partNow = () => world.parts[Math.min(S.part || 0, world.parts.length - 1)];
const S = {}; let L = LEVELS.little, lv = 'little';
function toTitle() { keep(); mode = 'title'; clear(); scene.add(G.o); G.o.scale.setScalar(1); G.pos.set(4.2, 0, 2.2); G.yaw = -1.05; G.o.visible = gun.visible = true; G.y = G.vy = G.air = G.spin = 0; aimer.visible = false; play('idle', 0); for (const i of ['city', 'shop']) show(i, false); show('title', true); show('hud', false); show('end', false); show('paus', false); music.pause(); }
function clear() { world.reset?.(); A = {...world.parts[0]}; for (const q of waves) { q.t = 0; q.m.visible = false; } for (const q of drops) { q.t = 0; q.ring.visible = q.ball.visible = false; } if (world?.trolley) { world.trolley.on = false; world.trolley.o.visible = false; } aimer.visible = false; for (const f of foes) kill(f); foes.length = 0; for (const s of [...shots, ...bad]) { s.t = 0; s.m.visible = false; if (s.sh) s.sh.visible = false; } for (const p of picks) { p.on = false; p.m.visible = false; } for (const n of nades) { n.t = -1; n.m.visible = false; } }
const open = () => clamp(+store.get('grb-open') || 0, 0, 3);
const keep = () => { if (S.wave !== undefined && S.live) { bank.lives = Math.max(S.lives, S.state === 'lost' ? 3 : 1); bank.nades = S.nades; } save(); }; // copy what you are carrying into the save
/* ---------- the city map ---------- */
const HOME = /junglestar\.net$|^localhost$/.test(location.hostname), LINK = p => (HOME ? '../' : 'https://junglestar.net/arcade/') + p, ORDER = ['north', 'west', 'south', 'center'];
const walk = {path: [], pos: V(), yaw: 0}; let spot = 'north'; const tags = {};
const seedsHave = () => +store.get('grb-seeds') || 0, lockedBy = k => { const p = SPOTS[k].place; if (p !== undefined) return p > open() ? PLACES[p - 1].name : ''; return k === 'ninja' && open() < 1 ? 'North Philly' : k === 'fruit' && open() < 2 ? 'West Philly' : ''; };
function toMap(at) { keep(); S.live = false; mode = 'map'; clear(); hub ||= buildHub(glow); for (const i of ['title', 'end', 'paus', 'gate', 'hud', 'shop']) show(i, false); show('city', true); spot = at || bank.at; if (!SPOTS[spot]) spot = 'north'; const s = SPOTS[spot]; walk.path = []; walk.pos.set(s.x, 0, s.z); walk.yaw = 0; hub.scene.add(G.o); G.o.scale.setScalar(1.2); G.o.visible = true; mix.stopAllAction(); cur = null; G.busy = 0; play('idle', 0); hub.set({open: open(), wins: bank.wins, seeds: seedsHave()});
  if (!tags.north) for (const k in SPOTS) { const b = document.createElement('button'), n = document.createElement('b'); n.textContent = SPOTS[k].name; b.className = 'tag'; b.append(n, document.createElement('small')); b.onclick = () => goSpot(k); $('tags').append(b); tags[k] = b; }
  for (const k in SPOTS) { const p = SPOTS[k].place, l = lockedBy(k); tags[k].lastElementChild.textContent = l ? 'Locked' : p !== undefined ? (bank.wins[p] ? 'Saved!' : 'Needs you!') : {ninja: 'Play as the ninjas', garage: 'Upgrades', fruit: 'Stack and serve', garden: `${seedsHave()} seeds`}[k]; tags[k].classList.toggle('lk', !!l); }
  wallet(); card(); if (line.length < 20 || music.paused) queue([11, 22, 9]); audioOn(); }
const wallet = () => { $('wal').innerHTML = ''; for (const [c, v, n] of [['cash', '$' + bank.cash.toLocaleString(), 'Cash'], ['life', bank.lives, 'Lives'], ['gren', bank.nades, 'Grenades'], ['seed', seedsHave(), 'Golden seeds']]) { const e = document.createElement('span'); e.className = c; e.title = n; e.setAttribute('aria-label', `${n}: ${v}`); e.textContent = v; $('wal').append(e); } };
function goSpot(k) { audioOn(); if (k === spot && !walk.path.length) { card(); return; } walk.path = [...(walk.path.length ? [walk.path[0]] : []), ...route(walk.path[0] || spot, k)]; spot = k; bank.at = k; $('spc').hidden = true; tone(500, 760, .1, 'triangle', .2); }
function card() { const k = spot, s = SPOTS[k], l = lockedBy(k), p = s.place, go = $('spgo'); $('spc').hidden = false; $('spn').textContent = s.name; go.removeAttribute('href'); go.onclick = null; go.hidden = false; go.target = '';
  if (l) { $('spt').textContent = `Save ${l} to unlock this.`; go.hidden = true; return; }
  if (p !== undefined) { $('spt').textContent = bank.wins[p] ? `Saved ${bank.wins[p]} ${bank.wins[p] === 1 ? 'time' : 'times'}. Play again to earn more cash, lives and grenades.` : `Five parts, then ${PLACES[p].bossName}.`; go.textContent = bank.wins[p] ? 'Play again' : 'Save the city'; go.onclick = () => { save(); start(lv, 0, p); }; return; }
  if (k === 'garage') { $('spt').textContent = 'Spend your cash on upgrades, grenades and lives.'; go.textContent = 'Go inside'; go.onclick = openShop; return; }
  if (k === 'garden') { const n = seedsHave(), g = Math.min(24, Math.floor(n / 5)); $('spt').textContent = `${n} golden seeds, ${g} ${g === 1 ? 'plant' : 'plants'} growing. ` + (g > 23 ? 'Your garden is full!' : `${5 - n % 5} more for the next one.`); go.hidden = true; return; }
  $('spt').textContent = k === 'ninja' ? 'Slice germs in the Mutant Fruit Lab and the Mystery Meat Factory.' : 'Catch the fruit, stack it high and feed the block.'; go.textContent = k === 'ninja' ? 'Play as Ginger and Garlic' : 'Play Fruit Kabob Stacker'; go.href = LINK(k === 'ninja' ? 'ginger-garlic/' : 'fruit-kabob/'); if (!HOME) go.target = '_blank'; }
function openShop() { show('shop', true); drawShop(); }
function drawShop() { $('shc').textContent = '$' + bank.cash.toLocaleString(); $('shg').replaceChildren(...GEAR.map(g => { const n = up(g.k), full = !g.give && n >= g.max, c = g.cost(n), b = document.createElement('button'), a = document.createElement('b'), t = document.createElement('small'), q = document.createElement('span'); a.textContent = g.name; t.textContent = g.give ? `${g.tell}. You have ${bank[g.give]}` : `${g.tell}. Level ${n} of ${g.max}`; q.textContent = full ? 'Maxed out' : '$' + c; b.append(a, t); if (!g.give) { const i = document.createElement('i'); i.style.setProperty('--n', n / g.max); b.append(i); } b.append(q); b.disabled = full || bank.cash < c; b.onclick = () => { bank.cash -= c; if (g.give) bank[g.give] += g.n; else bank.up[g.k] = n + 1; save(); sfx.get(); drawShop(); wallet(); }; return b; })); }
function stepMap(dt) { hub.tick(dt); mix.update(dt); const n = walk.path[0]; if (n) { const s = SPOTS[n], dx = s.x - walk.pos.x, dz = s.z - walk.pos.z, l = Math.hypot(dx, dz), m = 9 * dt; if (l <= m) { walk.pos.set(s.x, 0, s.z); walk.path.shift(); if (!walk.path.length) { play('idle'); card(); sfx.land(); save(); } } else { walk.pos.x += dx / l * m; walk.pos.z += dz / l * m; const a = Math.atan2(dx, dz); let q = (a - walk.yaw + Math.PI * 5) % (Math.PI * 2) - Math.PI; walk.yaw += q * Math.min(1, dt * 14); play('run'); } } else walk.yaw += (0 - ((walk.yaw + Math.PI * 5) % (Math.PI * 2) - Math.PI)) * Math.min(1, dt * 6);
  G.o.position.set(walk.pos.x, .3, walk.pos.z); G.o.rotation.set(0, walk.yaw, 0); hub.sha.position.x = walk.pos.x; hub.sha.position.z = walk.pos.z; for (const k in hub.pads) hub.pads[k].scale.setScalar(k === spot ? 1.08 + Math.sin(performance.now() / 180) * .07 : 1);
  const asp = innerWidth / innerHeight, tall = asp < 1, d = clamp((tall ? 12.4 : 15.6) / (Math.tan(cam.fov * Math.PI / 360) * asp), 24.5, 46), ax = walk.pos.x * (tall ? .12 : .06), up1 = tall ? .9 : .78, back = Math.sqrt(1 - up1 * up1); eye.lerp(V(ax, d * up1, d * back + (tall ? 1 : 1.6)), tl++ < 2 ? 1 : 1 - Math.exp(-4 * dt)); cam.position.copy(eye); cam.lookAt(ax, 0, tall ? 3.6 : 2.7); cam.updateMatrixWorld();
  for (const k in tags) { const v = V(SPOTS[k].x, .2, SPOTS[k].z + 1.2).project(cam); tags[k].style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px,${(1 - v.y) / 2 * innerHeight}px) translate(-50%,0)`; } }
let pickPlace = 0;
async function toPlace(i) { show('load', true); $('lt').textContent = `Heading to ${PLACES[i].name}`; await new Promise(r => setTimeout(r, 40)); try { await need(kindsOf(PLACES[i])); setWorld(PLACES[i].key); } catch (e) { console.error(e); } show('load', false); }
async function start(k, from = 0, place = pickPlace, keep = null) {
  audioOn(); lv = k; L = LEVELS[k]; mode = 'load'; show('city', false); show('shop', false); scene.add(G.o); G.o.scale.setScalar(1); bank.at = ORDER[place]; if (world.key !== PLACES[place].key) await toPlace(place); pickPlace = place; clear();
  const same = keep && keep.place === place; Object.assign(S, {place, round: keep?.round || 0, score: keep?.score || 0, sun: keep?.sun || 0, nades: Math.max(bank.nades, place || from || keep?.round ? 3 : 0), live: true, wave: from - 1, part: Math.min(from, world.parts.length - 1), lives: Math.max(3, bank.lives), seeds: keep?.seeds || 0, state: 'gap', t: 1.6, combo: 0, ct: 0, power: Math.min(4, [1, 2, 2, 3][place] + from + (keep?.round ? 1 : 0)), left: [], spawn: 0, boss: null, kills: 0, haz: 9});
  A = {...partNow()}; seeds.forEach((q, i) => { const p = world.seeds[i]; q.on = false; q.m.visible = false; if (p) { [q.x, q.z, q.y] = p; q.on = q.x > A.x0 - 8; q.m.position.set(q.x, q.y, q.z); } }); G.pos.set(world.parts.length < 2 ? 0 : S.part ? A.x0 + 3 : -7, 0, 1.5); G.vel.set(0, 0, 0); G.yaw = world.parts.length > 1 ? Math.PI * .6 : Math.PI; G.hp = MAX(); G.inv = 1; G.busy = G.cool = G.y = G.vy = G.air = G.spin = 0; cur = null; mix.stopAllAction(); play('idle', 0);
  for (const i of ['title', 'end', 'paus', 'gate']) show(i, false); show('hud', true); show('boss', false); mode = 'play'; tl = 0; if (!same || music.ended || !music.src) queue(PLACES[place].songs); else if (!muted) music.play().catch(() => {});
  if (!from) say(PLACES[place].name, S.round ? `Round ${S.round + 1}. They came back stronger!` : world.parts.length > 1 ? 'Clear the block and keep moving right!' : 'Save the block, General!', 1.5); hud();
}
const waveOf = n => PLACES[S.place].waves[n] || {tag: PLACES[S.place].bossName + '!', boss: true, max: 6, every: 4, foes: {}}; const bossAt = () => PLACES[S.place].waves.length, waveName = n => n >= bossAt() ? 'Boss' : `Wave ${n + 1}`;
function nextWave() { keep(); S.wave++; const w = waveOf(S.wave); S.state = 'fight'; S.left = Object.entries(w.foes).flatMap(([k, n]) => Array(n).fill(k)); for (let i = S.left.length; i-- > 1;) { const j = Math.random() * (i + 1) | 0; [S.left[i], S.left[j]] = [S.left[j], S.left[i]]; } S.spawn = 1.2; if (S.wave === 1) S.nades = 3; if (S.wave > 1) S.nades = Math.max(S.nades, 3); say(waveName(S.wave), w.tag); sfx.wave(); if (w.boss) { S.boss = spawn(PLACES[S.place].boss, V(A.x1 - 5.5, 0, -2)); $('bn').textContent = PLACES[S.place].bossName; show('boss', true); shake = .6; } hud(); }
function hud() { $('hp').firstElementChild.style.width = clamp(100 * G.hp / MAX(), 0, 100) + '%'; $('hp').firstElementChild.style.background = G.hp < 30 ? '#ff4d6d' : ''; $('sc').textContent = S.score.toLocaleString() + (S.combo > 2 ? `  x${mult()}` : ''); const w = waveOf(Math.max(0, S.wave)); $('wv').firstElementChild.textContent = S.state === 'shop' ? 'Get your greens' : S.state === 'go' ? 'Keep moving' : waveName(Math.max(0, S.wave)); $('wv').lastElementChild.textContent = S.state === 'fight' && !w.boss ? `${S.left.length + foes.length} left` : partNow().name || PLACES[S.place].name; $('lf').innerHTML = `<i></i>${Math.max(0, S.lives)}`; $('csh').textContent = '$' + bank.cash.toLocaleString(); $('sd').textContent = S.seeds; show('sdw', world.parts.length > 1); $('bb').style.setProperty('--s', S.sun); $('bb').classList.toggle('on', S.sun >= 100); $('bg').querySelector('em').textContent = S.nades; $('bg').classList.toggle('off', !S.nades); if (S.boss) $('boss').querySelector('i').style.width = clamp(100 * S.boss.hp / S.boss.max, 0, 100) + '%'; }
const mult = () => Math.min(5, 1 + (S.combo / 3 | 0));

/* ---------- enemies ---------- */
const pool = {};
function spawn(kind, at) {
  const K = FOES[kind]; let f = pool[kind]?.pop();
  if (!f) { const o = new T.Group(), b = models[kind].scene.clone(); let mat; b.traverse(m => { if (m.isMesh) mat = m.material = m.material.clone(); }); b.scale.setScalar(K.h); o.add(b); scene.add(o); f = {kind, K, o, b, mat, sh: shadow(K.r * 3)}; }
  const side = Math.random() < .5 ? -1 : 1; const T2 = L.tough * (1 + S.place * (K.boss ? 0 : .12) + S.round * .45); Object.assign(f, {fast: 1 + S.place * .05 + S.round * .1, hp: K.hp * T2, max: K.hp * T2, side, hy: 0, p: at || V(side < 0 ? A.x0 - 2 : A.x1 + 2, 0, rnd(A.z0 + 3, A.z1 - 2)), k: V(), ph: rnd(0, 6), st: 'go', t: 0, fl: 0, in: 0, cd: rnd(1.4, 3), yaw: 0, jy: 0, n: 0});
  f.o.visible = f.sh.visible = true; f.mat.emissive.set(0); foes.push(f); return f;
}
function kill(f) { f.o.visible = f.sh.visible = false; (pool[f.kind] ||= []).push(f); }
function hurtFoe(f, d, from) {
  if (f.hp <= 0) return; f.hp -= d; f.fl = .12; if (from) { f.k.subVectors(f.p, from).setY(0).normalize().multiplyScalar(f.K.boss ? .6 : 5 + d); } sfx.hit();
  const c = f.p.clone().setY(f.K.h * .55); burst(c, f.K.col, 4, 3.5, .8);
  if (f.hp <= 0) { S.combo++; S.ct = 3; const pts = f.K.pts * mult(); S.score += pts; S.kills++; bank.cash += Math.ceil(f.K.pts / 50); S.sun = Math.min(100, S.sun + (f.K.boss ? 0 : (9 + f.K.hp) * (1 + .2 * up('sun')))); burst(c, f.K.col, f.K.boss ? 120 : 24, f.K.boss ? 12 : 6.5, f.K.boss ? 2.4 : 1.25); ring(f.p, f.K.r * 2.6, f.K.col[0]); pop(c, '+' + pts); sfx.pop(); if (f.kind !== 'boss' && Math.random() < L.drop) drop(f.p, G.hp < 70 ? 'carrot' : S.wave > 0 && Math.random() < .5 ? 'nade' : pick(['carrot', 'sun'])); f.dead = true; if (f.K.boss) { aimer.visible = false; won(); } }
  else S.sun = Math.min(100, S.sun + .7 * d); hud();
}
function hurtMe(d, from) { if (G.inv > 0 || mode !== 'play' || S.state === 'won' || S.state === 'down') return; G.hp -= d * L.hurt; G.inv = 1; shake = .35; S.combo = 0; sfx.hurt(); $('hurt').animate([{opacity: .9}, {opacity: 0}], 450); if (from) G.vel.add(V().subVectors(G.pos, from).setY(0).normalize().multiplyScalar(11)); if (G.hp <= 0) lost(); hud(); }
function throwBad(from, to, sp, cane) { const b = bad.find(b => b.t <= 0); if (!b) return; b.t = 3.2; b.m.position.copy(from); b.v.subVectors(to, from).setY(0).normalize().multiplyScalar(sp); b.a.visible = !cane; b.b.visible = !!cane; b.m.visible = b.sh.visible = true; }
function drop(p, kind, stay) { const q = picks.find(q => !q.on) || picks[0]; q.on = true; q.kind = kind; q.t = stay ? 1e9 : 11; q.m.visible = true; q.m.carrot.visible = kind === 'carrot' || kind === 'store'; q.m.sun.visible = kind === 'sun'; q.m.nade.visible = kind === 'nade'; q.m.scale.setScalar(kind === 'store' ? 1.5 : 1); q.m.position.set(clamp(p.x, A.x0 + 1.5, A.x1 - 1.5), 0, clamp(p.z, A.z0 + .9, A.z1 - 1)); return q; }

function stepFoe(f, dt) {
  const K = f.K, d = V().subVectors(G.pos, f.p).setY(0), dist = d.length() || 1; d.divideScalar(dist); f.in += dt; f.ph += dt; f.cd -= dt; f.fl -= dt; f.mat.emissive.set(f.fl > 0 ? (f.K.boss ? '#5a4a48' : '#c0b8b0') : f.st === 'wind' ? '#7a0f2a' : '#000000');
  let sp = K.speed * L.slow * f.fast * (f.in < 1 ? 1.3 : 1), sx = 1, sy = 1, y = 0, tilt = 0, face = Math.atan2(d.x, d.z);
  if (f.K.boss) { bossMove(f, dt, d, dist); return; }
  if (f.st === 'go') {
    if (dist < (K.reach || K.r + 1.15) && f.cd < 1.4) { f.st = 'wind'; f.t = .48 / L.slow; } else if (K.throws && f.cd < 0 && dist < 12) { f.st = 'toss'; f.t = .55; }
    if (K.hops && G.y > .8 && dist < 5.2 && f.cd < 1.7 && f.st === 'go') { f.st = 'hop'; f.t = .6; f.a = f.p.clone(); f.to = G.pos.clone().setY(0); f.top = G.y; tone(260, 700, .2, 'square', .08); }
    const mv = d.clone(); if (f.kind === 'cone') { const w = Math.sin(f.ph * 2.6) * .8; mv.set(d.x - d.z * w, 0, d.z + d.x * w).normalize(); tilt = Math.cos(f.ph * 2.6) * .28; }
    if (f.kind === 'blob') { const h = f.ph * 3.6 % Math.PI; y = Math.sin(h) * .55; sy = 1 + .16 * Math.sin(h * 2 - .6); sp *= y > .08 ? 1.35 : .3; } else if (f.kind === 'taffy') { const h = f.ph * 6; y = Math.abs(Math.sin(h)) * .3; sy = 1 + .13 * Math.sin(h * 2); tilt = Math.sin(h) * .16; } else if (f.kind === 'puff') { y = Math.abs(Math.sin(f.ph * 9)) * .5; sy = 1 + .2 * Math.sin(f.ph * 18); } else if (f.kind === 'dog') { y = Math.abs(Math.sin(f.ph * 7)) * .25; tilt = Math.sin(f.ph * 7) * .08; } else if (f.kind === 'chip' || f.kind === 'beast') { const h = f.ph * 4.4; y = Math.abs(Math.sin(h)) * .14; tilt = Math.sin(h) * .13; } else y = .1 + Math.abs(Math.sin(f.ph * 5)) * .12;
    f.p.addScaledVector(mv, sp * dt);
  } else if (f.st === 'wind') { f.t -= dt; sy = .72; sx = 1.18; if (f.t < 0) { f.st = 'lunge'; f.t = K.lunge ? K.lunge[0] : .26; f.d = d.clone(); f.cd = K.lunge ? 2.6 : f.cd; } }
  else if (f.st === 'lunge') { f.t -= dt; f.p.addScaledVector(f.d, (K.lunge ? K.lunge[1] : 8.5) * dt); y = .3; sy = 1.2; sx = .88; if (dist < K.r + .75 && G.y < 1) hurtMe(K.dmg, f.p); if (f.t < 0) { f.st = 'rest'; f.t = .8; } }
  else if (f.st === 'hop') { f.t -= dt; const q = 1 - Math.max(0, f.t) / .6; f.p.lerpVectors(f.a, f.to, q); f.hy = y = q * f.top + Math.sin(q * Math.PI) * 1.7; sy = 1.2; sx = .9; if (Math.hypot(G.pos.x - f.p.x, G.pos.z - f.p.z) < K.r + .6 && Math.abs(y - G.y) < 1.3) hurtMe(K.dmg, f.p); if (f.t < 0) { f.st = 'rest'; f.t = .9; f.cd = 3.2; } }
  else if (f.st === 'toss') { f.t -= dt; tilt = Math.sin(f.t * 22) * .1; sy = 1 + .1 * Math.sin(f.t * 18); if (f.t < 0) { throwBad(f.p.clone().setY(1.2), G.pos, 7.5 * L.slow); f.cd = K.throws; f.st = 'go'; tone(500, 250, .12, 'square', .1); } }
  else { f.t -= dt; sy = .92; if (f.t < 0) f.st = 'go'; }
  if (f.st !== 'hop' && f.hy > .02) { f.hy *= Math.exp(-7 * dt); y += f.hy; }
  f.p.addScaledVector(f.k, dt); f.k.multiplyScalar(Math.exp(-7 * dt));
  for (const o of foes) if (o !== f && !o.dead) { const x = f.p.x - o.p.x, z = f.p.z - o.p.z, q = Math.hypot(x, z) || .01, m = K.r + o.K.r; if (q < m) { f.p.x += x / q * (m - q) * .5; f.p.z += z / q * (m - q) * .5; } }
  if (f.st !== 'hop' && block(f.p, K.r, f.in < 2.5, 0) && f.st === 'go') { const w = f.side * sp * .8 * dt; if (Math.abs(d.x) > Math.abs(d.z)) f.p.z += w; else f.p.x += w; } turn(f, face, dt); f.o.position.set(f.p.x, y, f.p.z); f.o.rotation.set(0, f.yaw, 0); f.b.rotation.z = tilt; const g = Math.min(1, f.in * 3); f.b.scale.set(K.h * sx * g, K.h * sy * g, K.h * sx * g); f.sh.position.set(f.p.x, .03, f.p.z);
}
const turn = (f, a, dt) => { let q = (a - f.yaw + Math.PI * 3) % (Math.PI * 2) - Math.PI; f.yaw += q * Math.min(1, dt * 7); };
function shock(p, delay = 0) { const q = waves.find(q => q.t <= 0); if (!q) return; q.t = 1.75; q.wait = delay; q.p = p.clone(); q.hit = false; }
function gumball(x, z) { const q = drops.find(q => q.t <= 0); if (!q) return; q.t = 1.25; q.ring.position.set(clamp(x, A.x0 + .5, A.x1 - .5), .09, clamp(z, A.z0 + .8, A.z1 - 1)); q.ring.visible = q.ball.visible = true; }
function bossMove(f, dt, d, dist) {
  const K = f.K; let sy = 1, sx = 1, y = 0, tilt = 0, face = Math.atan2(d.x, d.z); const mad = f.hp < f.max * .5, sl = L.slow; f.t -= dt;
  if (f.st === 'go') {
    f.p.addScaledVector(d, K.speed * sl * (mad ? 1.4 : 1) * dt * (dist > 3.4 ? 1 : 0)); const h = f.ph * 4; y = Math.abs(Math.sin(h)) * .3; tilt = Math.sin(h) * .09; if (dist < 2.7 && G.y < 2) hurtMe(12, f.p);
    if (f.cd < 0) { const m = K.moves[f.n++ % K.moves.length]; f.move = m; f.st = {slam: 'crouch', dash: 'aim'}[m] || 'crank'; f.t = m === 'dash' ? .95 / sl : .85; if (m === 'dash') { f.d = d.clone(); f.da = face; } }
  } else if (f.st === 'crank') {
    tilt = Math.sin(f.t * 30) * .05; sy = 1 + .05 * Math.sin(f.t * 40);
    if (f.t < 0) {
      const from = f.p.clone().setY(1.3), sh = (q, v) => throwBad(from, V(f.p.x + Math.sin(q), 0, f.p.z + Math.cos(q)), v * sl, K.moves.includes('fan')); tone(300, 900, .3, 'sawtooth', .16);
      if (f.move === 'fan') { const n = mad ? 7 : 5; for (let i = 0; i < n; i++) sh(face + (i - (n - 1) / 2) * .3, 7); }
      if (f.move === 'burst') { const n = mad ? 18 : 13; for (let i = 0; i < n; i++) sh(i / n * 6.283 + f.ph, 6); }
      if (f.move === 'rain') for (let i = 0; i < (mad ? 12 : 8); i++) gumball(G.pos.x + (i ? rnd(-8, 8) : 0), G.pos.z + (i ? rnd(-6, 6) : 0));
      f.st = 'go'; f.cd = mad ? 1.5 : 2.3;
    }
  } else if (f.st === 'aim') { face = f.da; sy = .85; sx = 1.1; tilt = Math.sin(f.t * 34) * .05; aimer.visible = true; aimer.position.x = f.p.x; aimer.position.z = f.p.z; aimer.rotation.y = f.da; aimer.material.opacity = .3 + .2 * Math.sin(f.t * 26); if (f.t < 0) { f.st = 'dash'; f.t = .62; aimer.visible = false; noise(.5, 700, .5); } }
  else if (f.st === 'dash') { face = f.da; f.p.addScaledVector(f.d, 24 * dt); smash(f.p, 1.6); tilt = Math.sin(f.t * 40) * .1; y = .2; if (dist < K.r + 1 && G.y < 2.2) hurtMe(K.dmg, f.p); if (f.t < 0) { f.st = 'rest'; f.t = 1; } }
  else if (f.st === 'crouch') { sy = .7 + .3 * Math.max(0, f.t - .6); sx = 1.18; f.mat.emissive.set(f.fl > 0 ? (f.K.boss ? '#5a4a48' : '#c0b8b0') : '#7a0f2a'); if (f.t < 0) { f.st = 'jump'; f.t = .85; f.a = f.p.clone(); f.to = G.pos.clone().setY(0); ring(f.to, 4.2, '#ff3d7f', .85).grow = false; } }
  else if (f.st === 'jump') { const q = 1 - Math.max(0, f.t) / .85; f.p.lerpVectors(f.a, f.to, q); y = Math.sin(q * Math.PI) * 6; sy = 1.12; if (f.t < 0) { shake = .8; sfx.boom(); burst(f.p.clone().setY(.4), K.col, 40, 8, 1.3); if (dist < 3.2 && G.y < 1.4) hurtMe(K.dmg, f.p); shock(f.p); if (mad || S.place > 1) shock(f.p, .95); smash(f.p, 4.2); if (dist < 14) pop(G.pos.clone().setY(G.y + 2.8), 'Jump!'); f.st = 'rest'; f.t = 1.5; } }
  else { sy = .9; tilt = Math.sin(f.ph * 9) * .05; if (f.t < 0) { f.st = 'go'; f.cd = mad ? 1 : 1.8; } }
  if (y < 1.5) smash(f.p, 1.5); block(f.p, 1.6); turn(f, face, dt); f.o.position.set(f.p.x, y, f.p.z); f.o.rotation.y = f.yaw; f.b.rotation.z = tilt; const g = Math.min(1, f.in * 1.6); f.b.scale.set(K.h * sx * g, K.h * sy * g, K.h * sx * g); f.sh.position.set(f.p.x, .03, f.p.z);
}
function hazards(dt) {
  for (const q of waves) if (q.t > 0) { if (q.wait > 0) { q.wait -= dt; continue; } q.t -= dt; const R = 1.5 + (1.75 - q.t) * 6.6 * L.slow; q.m.visible = q.t > 0; q.m.position.x = q.p.x; q.m.position.z = q.p.z; q.m.scale.setScalar(R); q.m.material.opacity = clamp(q.t * 3, 0, .95); if (!q.hit && Math.abs(Math.hypot(G.pos.x - q.p.x, G.pos.z - q.p.z) - R) < .42 && G.y < .4) { q.hit = true; hurtMe(14, q.p); } }
  for (const q of drops) if (q.t > 0) { q.t -= dt; const p = q.ring.position; q.ball.position.set(p.x, .6 + Math.max(0, q.t) * 13, p.z); q.ring.scale.setScalar(1 + .1 * Math.sin(q.t * 24)); if (q.t <= 0) { q.ring.visible = q.ball.visible = false; burst(p.clone().setY(.4), ['#ff4d6d', '#ffd23f', '#5ad1ff'], 14, 5); sfx.pop(); if (Math.hypot(G.pos.x - p.x, G.pos.z - p.z) < 1.7 && G.y < 2.4) hurtMe(12, p); } }
  if (S.state === 'fight') { S.haz -= dt;
    if (S.haz < 0 && world.trolley && S.part < world.parts.length - 1) { const t = world.trolley; S.haz = 17; t.dir = -t.dir; t.c = (A.x0 + A.x1) / 2; t.x = -t.dir * 62; t.on = true; t.o.visible = true; sfx.bell(); say('Trolley!', 'Get off the tracks', 1.6); }
    if (S.haz < 0 && S.place === 3 && !S.boss) { S.haz = 4; for (let i = 0; i < 3; i++) gumball(G.pos.x + rnd(-6, 6), G.pos.z + rnd(-5, 5)); } }
  const t = world.trolley; if (t?.on) { t.x += t.dir * 17 * dt; t.o.position.set(t.c + t.x, 0, 0); if (Math.abs(t.x) > 64) { t.on = false; t.o.visible = false; } const on = p => Math.abs(p.x - t.c - t.x) < 5.2 && Math.abs(p.z) < 1.9; if (on(G.pos) && G.y < 3.2) { hurtMe(18, V(G.pos.x - t.dir, 0, G.pos.z > 0 ? -3 : 3)); G.vel.z += (G.pos.z > 0 ? 1 : -1) * 9; } for (const f of foes) if (!f.dead && !f.K.boss && on(f.p)) { hurtFoe(f, 99, V(t.c + t.x, 0, 0)); } }
}
// boxes and cars: stand on them, get pushed out from the side, and the boss breaks them
function floorAt(x, z, y) { let h = 0; for (const p of world.plats) if (p.on && p.h > h && y >= p.h - .4 && Math.abs(x - p.x) < p.w / 2 + .28 && Math.abs(z - p.z) < p.d / 2 + .28) h = p.h; return h; }
function smash(at, r) { let n = 0; for (const p of world.plats) if (p.on && Math.abs(at.x - p.x) < p.w / 2 + r && Math.abs(at.z - p.z) < p.d / 2 + r) { p.on = false; for (const q of world.plats) if (q.o === p.o) q.on = false; if (p.o.visible) { p.o.visible = false; burst(V(p.x, p.h * .6, p.z), p.cols, 14, 7, 1.5); n++; } } if (n) { noise(.35, 900, .5); shake = Math.max(shake, .3); } }
function block(p, r, soft, y = 0) { let hit = false; if (!soft) p.x = clamp(p.x, A.x0, A.x1); p.z = clamp(p.z, A.z0, A.z1); for (const [x, z, q] of world.solid) { const a = p.x - x, b = p.z - z, d = Math.hypot(a, b) || .01, m = q + r * .8; if (d < m) { p.x = x + a / d * m; p.z = z + b / d * m; } }
  for (const q of world.plats) if (q.on && y < q.h - .4 && y > q.y - 1.6) { const a = p.x - q.x, b = p.z - q.z, X = q.w / 2 + r * .72 - Math.abs(a), Z = q.d / 2 + r * .72 - Math.abs(b); if (X > 0 && Z > 0) { hit = true; if (X < Z) p.x += a < 0 ? -X : X; else p.z += b < 0 ? -Z : Z; } } return hit; }

/* ---------- the General ---------- */
const inp = {x: 0, y: 0, fire: false}, keys = {};
function nearest(max = 15) { let b, m = max; for (const f of foes) { const d = f.p.distanceTo(G.pos) - f.K.r; if (d < m && f.p.x > A.x0 - 1.5 && f.p.x < A.x1 + 1.5) { m = d; b = f; } } return b; }
function fire(tg) { G.cool = Math.max(.12, .22 - S.power * .022); const n = Math.min(4, S.power); const o = gun.localToWorld(V(0, 0, .9)); for (let i = 0; i < n; i++) { const s = shots.find(s => s.t <= 0); if (!s) break; let a = G.yaw; if (tg) a = Math.atan2(tg.p.x - o.x, tg.p.z - o.z); a += (i - (n - 1) / 2) * .12; s.t = .85; s.m.position.copy(o); s.v.set(Math.sin(a) * 24, 0, Math.cos(a) * 24); s.m.visible = true; } muzzle.material.opacity = 1; lightP.intensity = 26; lightP.position.copy(o); sfx.fire(); }
function grenade() { if (mode !== 'play' || G.busy || S.nades < 1) return; const n = nades.find(n => n.t < 0); if (!n) return; S.nades--; G.busy = 1; play('throw', .06); const f = nearest(13); n.b.copy(f ? f.p : V(G.pos.x + Math.sin(G.yaw) * 7, 0, G.pos.z + Math.cos(G.yaw) * 7)); if (f) G.yaw = Math.atan2(f.p.x - G.pos.x, f.p.z - G.pos.z); n.wait = .26; n.t = 0; hud(); }
function sunBlast() { if (mode !== 'play' || G.busy || S.sun < 100) return; S.sun = 0; G.busy = 2; G.inv = 1.6; G.bl = .42; play('slam', .06); sfx.veg(); say('Eat your vegetables!', '', 1.3); hud(); }
function boom(p, r, d, big) { sfx.boom(); shake = big ? .9 : .5; ring(p, r, '#a6ff5a', .55); ring(p, r * .7, '#ffe27a', .4); burst(p.clone().setY(.6), ['#7be04a', '#3f9c2c', '#d8ff9a', '#ffe27a'], big ? 70 : 34, big ? 11 : 8, 1.3); lightP.position.set(p.x, 2, p.z); lightP.intensity = 90; for (const f of [...foes]) if (f.p.distanceTo(p) < r + f.K.r) hurtFoe(f, d, p); for (const b of bad) if (b.t > 0 && b.m.position.distanceTo(p) < r) { b.t = 0; b.m.visible = b.sh.visible = false; } }

function jump() { if (mode !== 'play' || G.busy === 2 || S.state === 'won' || G.air > 1) return; G.air++; G.vy = G.air > 1 ? 9.2 : 10.4; if (G.air > 1) { G.spin = 1; ring(G.pos, 1.3, '#c6ff6b', .3); } else burst(G.pos.clone().setY(.1), ['#e8dccf', '#cbbfae'], 6, 2.4, .7); sfx.jump(); }
function air(dt) { G.spin = Math.max(0, G.spin - dt * 2.4); const fl = G.fl = floorAt(G.pos.x, G.pos.z, G.y); if (!G.air) { if (G.y > fl + .02) { G.air = 1; G.vy = 0; } else return; } G.vy -= 27 * dt; G.y += G.vy * dt;
  if (G.vy < 0) for (const f of foes) if (!f.dead && f.st !== 'jump' && Math.hypot(f.p.x - G.pos.x, f.p.z - G.pos.z) < f.K.r + .55 && G.y < f.K.h * .8 && G.y > .25) { G.vy = 9; G.air = 1; G.inv = Math.max(G.inv, .35); pop(f.p.clone().setY(f.K.h), 'Stomp!'); shake = .2; hurtFoe(f, 5, G.pos); break; }
  if (G.vy <= 0 && G.y <= fl) { G.y = fl; G.vy = 0; G.air = 0; G.spin = 0; sfx.land(); burst(G.pos.clone().setY(G.y + .1), ['#e8dccf', '#cbbfae'], 6, 2.4, .7); } }
function stepMe(dt) {
  air(dt); let mud = 1; if (!G.air) for (const [px, pz, pr] of world.puddles) if (Math.hypot(G.pos.x - px, G.pos.z - pz) < pr) mud = .42;
  let x = inp.x + (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), z = inp.y + (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0); const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
  if (G.busy === 2) x = z = 0; const k = 1 - Math.exp(-11 * dt); const run = (7 + .4 * up('boot')) * mud; G.vel.x += (x * run - G.vel.x) * k; G.vel.z += (z * run - G.vel.z) * k; G.pos.addScaledVector(G.vel, dt); block(G.pos, .6, false, G.y);
  G.inv -= dt; G.cool -= dt; const tg = nearest(), want = inp.fire || keys.Space || keys.KeyJ || (L.auto && tg && tg.p.distanceTo(G.pos) < 11 + tg.K.r); let a = G.yaw;
  if (want && tg) a = Math.atan2(tg.p.x - G.pos.x, tg.p.z - G.pos.z); else if (Math.hypot(x, z) > .1) a = Math.atan2(x, z); if (G.busy !== 2) { const q = (a - G.yaw + Math.PI * 5) % (Math.PI * 2) - Math.PI; G.yaw += q * Math.min(1, dt * 15); if (want && G.cool < 0 && !G.busy && Math.abs(q) < .5) fire(tg); }
  if (!G.busy) play(G.air ? 'jump' : Math.hypot(G.vel.x, G.vel.z) > 1.2 ? 'run' : 'idle');
  if (G.bl > 0 && (G.bl -= dt) <= 0) { boom(G.pos, 8.5, S.boss ? 14 : 9, true); pillar.material.opacity = .42; pillar.position.x = G.pos.x; pillar.position.z = G.pos.z; }
  if (S.ct > 0 && (S.ct -= dt) <= 0) { S.combo = 0; hud(); }
  for (const p of picks) if (p.on && Math.hypot(p.m.position.x - G.pos.x, p.m.position.z - G.pos.z) < (p.kind === 'store' ? 1.7 : 1.35)) { p.on = false; p.m.visible = false; sfx.get(); ring(p.m.position, 2, '#ffe27a'); const at = G.pos.clone().setY(2.4); if (p.kind === 'carrot') { G.hp = Math.min(MAX(), G.hp + 25); pop(at, 'Health up'); } else if (p.kind === 'sun') { S.sun = Math.min(100, S.sun + 40); pop(at, 'Sun power'); } else if (p.kind === 'nade') { S.nades += 2; pop(at, '+2 grenades'); } else { G.hp = MAX(); S.power++; if (S.part < world.parts.length - 1) { S.state = 'go'; const g = world.gates[S.part]; g.up = false; for (let i = 0; i < 6; i++) burst(V(g.x, rnd(.5, 2.5), -7 + i * 2.6), ['#ff86bd', '#8d4fd0', '#5fd6c8', '#ffd23f'], 12, 7, 1.6); sfx.boom(); shake = .5; A.x1 = world.parts[S.part + 1].x1; A.z0 = -8.3; A.z1 = 7; } else { S.state = 'gap'; S.t = 2.4; } say('Blaster upgraded!', (['', '', 'Double shot', 'Triple shot', 'Quad shot'][S.power] || 'Faster shots') + ' and full health'); if (S.state === 'go') setTimeout(() => { if (S.state === 'go') say('The block is open!', 'Run to the right'); }, 1500); } hud(); }
  for (const q of seeds) if (q.on) { const dx = q.x - G.pos.x; q.m.visible = Math.abs(dx) < 34; if (!q.m.visible) continue; q.m.rotation.y += dt * 3; if (Math.abs(dx) < 1.05 && Math.abs(q.z - G.pos.z) < 1.1 && Math.abs(q.y - G.y - .9) < 1.35) { q.on = q.m.visible = false; S.seeds++; S.score += 25; tone(980, 1500, .1, 'triangle', .22); burst(q.m.position, ['#ffe27a', '#fff'], 4, 3, .6); store.set('grb-seeds', (+store.get('grb-seeds') || 0) + 1); if (S.seeds % 25 === 0) { S.lives++; say('Extra life!', '25 golden seeds'); sfx.get(); } hud(); } }
}
function pose(dt) {
  G.o.position.set(G.pos.x, G.y, G.pos.z); G.o.rotation.set(0, G.yaw, 0, 'YXZ'); if (G.spin > 0) { G.o.rotation.x = (1 - G.spin) * 6.283; const c = V(0, 1.1, 0).applyEuler(G.o.rotation); G.o.position.add(V(0, 1.1, 0).sub(c)); } G.sh.scale.setScalar(2 - Math.min(1.1, (G.y - (G.fl || 0)) * .4)); G.o.visible = !(G.inv > 0 && mode === 'play' && G.busy !== 2 && Math.sin(G.inv * 40) > .3); G.sh.position.set(G.pos.x, (G.fl || 0) + .03, G.pos.z); mix.update(dt);
  gun.visible = G.o.visible && G.busy !== 2 && mode !== 'over' && cur !== acts.win; if (gun.visible) { G.o.updateMatrixWorld(true); handR.getWorldPosition(gun.position); gun.rotation.set(0, G.yaw, 0); gun.translateZ(.16); gun.translateY(.05); gun.translateX(.02); gun.scale.setScalar(1.15); }
  muzzle.material.opacity *= Math.exp(-16 * dt); lightP.intensity *= Math.exp(-9 * dt); pillar.material.opacity *= Math.exp(-3.2 * dt); pillar.visible = pillar.material.opacity > .01;
}

/* ---------- everything that flies ---------- */
const mat4 = new T.Matrix4(), quat = new T.Quaternion(), sc = V();
function stepFx(dt) {
  for (const s of shots) if (s.t > 0) { s.t -= dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += dt * 14; for (const f of foes) { if (f.dead) continue; const p = s.m.position; if (Math.hypot(p.x - f.p.x, p.z - f.p.z) < f.K.r + .3 && !(f.st === 'jump')) { hurtFoe(f, 1 + .2 * up('gun'), G.pos); burst(p, ['#7be04a', '#d8ff9a'], 3, 3, .7); s.t = 0; break; } } if (s.t <= 0) s.m.visible = false; }
  for (const b of bad) if (b.t > 0) { b.t -= dt; b.m.position.addScaledVector(b.v, dt); b.m.rotation.y += dt * 9; const p = b.m.position; b.sh.position.set(p.x, .03, p.z); if (Math.hypot(p.x - G.pos.x, p.z - G.pos.z) < .85 && G.y < 1.2) { hurtMe(10, p); b.t = 0; } if (b.t <= 0 || Math.abs(p.x - G.pos.x) > 34) { b.t = 0; b.m.visible = b.sh.visible = false; } }
  for (const n of nades) if (n.t >= 0) { if (n.wait > 0) { n.wait -= dt; if (n.wait <= 0) { n.a.set(G.pos.x, 2.1, G.pos.z); n.m.visible = true; tone(300, 700, .25, 'sine', .15); } continue; } n.t += dt / .7; n.m.position.lerpVectors(n.a, n.b, n.t); n.m.position.y = (1 - n.t) * 2.1 + Math.sin(n.t * Math.PI) * 3.4; n.m.rotation.x += dt * 9; n.m.rotation.z += dt * 5; if (n.t >= 1) { n.t = -1; n.m.visible = false; boom(n.b, 4.2 + .35 * up('nade'), 6 * (1 + .25 * up('nade'))); } }
  for (let i = 0; i < 260; i++) { const b = bit[i]; if (b.t > -1) { if (b.t > 0) { b.t -= dt; b.v.y -= 19 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < .1) { b.p.y = .1; b.v.y *= -.4; b.v.x *= .7; b.v.z *= .7; } } const s = b.t > 0 ? b.s * Math.min(1, b.t * 3) : 0; mat4.compose(b.p, quat, sc.setScalar(s)); bits.setMatrixAt(i, mat4); if (b.t <= 0) b.t = -2; } } bits.instanceMatrix.needsUpdate = true;
  for (const r of rings) if (r.t > 0) { r.t -= dt; const q = 1 - Math.max(0, r.t) / r.d; r.m.scale.setScalar(r.grow === false ? r.r : r.r * (.2 + .8 * q)); r.m.material.opacity = r.grow === false ? .5 + .4 * Math.sin(q * 30) : 1 - q; if (r.t <= 0) { r.m.visible = false; r.grow = true; } }
  for (const p of picks) if (p.on) { p.t -= dt; p.m.rotation.y += dt * 2; p.m.position.y = .15 + Math.sin(performance.now() / 260) * .12; p.m.visible = p.t > 3 || Math.sin(p.t * 16) > -.2; if (p.t <= 0) { p.on = false; p.m.visible = false; } }
  for (const q of pops) if (q.t > 0) { q.t -= dt; q.p.y += dt * 1.6; const v = q.p.clone().project(cam); q.e.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px,${(1 - v.y) / 2 * innerHeight}px) translate(-50%,-50%)`; q.e.style.opacity = clamp(q.t * 2.5, 0, 1); }
}
function arrow() { const p = S.state === 'shop' && picks.find(p => p.on && p.kind === 'store'); show('arr', !!p); if (!p) return; const v = p.m.position.clone().setY(3.6).project(cam); $('arr').style.transform = `translate(${clamp((v.x + 1) / 2 * innerWidth, 30, innerWidth - 30)}px,${clamp((1 - v.y) / 2 * innerHeight, 90, innerHeight - 60) - 20 + Math.sin(performance.now() / 160) * 8}px)`; }
const goSign = () => show('go', mode === 'play' && S.state === 'go');

function flow(dt) {
  if (S.state === 'gap') { if ((S.t -= dt) <= 0) nextWave(); return; }
  if (S.state === 'won') { if ((S.t -= dt) <= 0) finish(true); return; }
  if (S.state === 'shop') return;
  if (S.state === 'go') { const n = world.parts[S.part + 1]; if (G.pos.x > n.x0 + 2.2) { world.gates[S.part].up = true; S.part++; A = {...n}; S.state = 'gap'; S.t = 1.5; say(n.name, S.part === world.parts.length - 1 ? 'This is it, General!' : `Part ${S.part + 1} of ${world.parts.length}`, 1.4); hud(); } return; }
  if (S.state === 'down') { if ((S.t -= dt) <= 0) { S.state = 'fight'; G.hp = MAX(); G.inv = 3; G.y = 0; G.air = 0; G.pos.set(clamp(G.pos.x, A.x0 + 3, A.x1 - 3), 0, 2); G.busy = 0; cur = null; play('idle', 0); ring(G.pos, 6, '#c6ff6b', .6); for (const f of foes) if (!f.K.boss) f.k.subVectors(f.p, G.pos).setY(0).normalize().multiplyScalar(16); say('Back in the fight!', S.lives === 1 ? 'Last life, General!' : `${S.lives} lives left`); hud(); } return; }
  const w = waveOf(S.wave); S.spawn -= dt;
  if (S.spawn <= 0 && foes.length < w.max) { if (S.left.length) { spawn(S.left.pop()); S.spawn = w.every / L.slow; hud(); } else if (w.boss && S.boss?.hp > 0) { spawn(pick(PLACES[S.place].help)); S.spawn = w.every; } }
  if (!w.boss && !S.left.length && !foes.length) { S.state = 'shop'; say('Block is clear!', 'Grab your greens'); sfx.get(); const q = partNow().store; drop(V(q[0], 0, q[1]), 'store', true); hud(); }
}
let fresh = 0; // which arcade game this win just opened
function won() { S.state = 'won'; bank.wins[S.place]++; bank.cash += 100; S.t = 3.4; for (const f of foes) if (!f.dead) { burst(f.p.clone().setY(1), f.K.col, 18); f.dead = true; } for (const b of bad) { b.t = 0; b.m.visible = b.sh.visible = false; } shake = 1.2; sfx.boom(); setTimeout(sfx.win, 500); smash(G.pos, 2.4); G.busy = 0; G.y = G.air = G.spin = 0; play('win'); G.busy = 3; show('boss', false); say(`${PLACES[S.place].name} is saved!`); if (S.place < 3 && open() <= S.place) { store.set('grb-open', S.place + 1); fresh = S.place + 1; } else fresh = 0; }
function lost() { if (S.lives > 1) { S.lives--; S.state = 'down'; S.t = 1.5; G.busy = 2; G.bl = 0; G.vel.set(0, 0, 0); sfx.lose(); shake = .7; burst(G.pos.clone().setY(G.y + 1), ['#7be04a', '#3f9c2c', '#ffe27a'], 30, 7); for (const b of bad) { b.t = 0; b.m.visible = b.sh.visible = false; } say('Ouch!', 'Shake it off, General', 1.3); hud(); return; } S.lives = 0; S.state = 'lost'; sfx.lose(); finish(false); }
function finish(w) {
  keep(); S.live = false;
  mode = 'over'; if (!w) music.pause(); const best = Math.max(S.score, +store.get('grb-best') || 0), p = PLACES[S.place], nx = PLACES[(S.place + 1) % 4]; store.set('grb-best', best); S.won = w;
  $('end').querySelector('h2').textContent = w ? (S.place === 3 ? 'You saved Philadelphia!' : `${p.name} is saved!`) : 'The General needs a rest';
  $('end').querySelector('p').textContent = `Score ${S.score.toLocaleString()}. Best ${best.toLocaleString()}. ` + (world.parts.length > 1 ? `Golden seeds: ${S.seeds}. Cash: $${bank.cash.toLocaleString()}. ` : '') + (w ? (S.place === 3 ? `But Process Chaos is coming back. Can you hold round ${S.round + 2}?` : `Next stop, ${nx.name}!`) : `Eat your vegetables and get back to ${S.wave >= bossAt() ? 'the boss' : waveName(S.wave)}.`);
  const nw = w && S.place < 2; show('new', nw); if (nw) { $('new').firstElementChild.textContent = fresh === S.place + 1 ? 'New game unlocked' : 'Bonus game'; $('nt').textContent = ['Ginger and Garlic', 'Fruit Kabob Stacker'][S.place]; $('nl').textContent = S.place ? 'Play it now' : 'Play as Ginger and Garlic'; $('nl').href = ['../ginger-garlic/', '../fruit-kabob/'][S.place]; if (!/junglestar\.net$|^localhost$/.test(location.hostname)) { $('nl').href = 'https://junglestar.net/arcade/' + ['ginger-garlic/', 'fruit-kabob/'][S.place]; $('nl').target = '_blank'; } }
  $('again').textContent = w ? `Go to ${nx.name}` : 'Try again'; show('end', true); show('hud', false); if (!w) play('idle');
}

/* ---------- loop ---------- */
let last = 0, tl = 0, slow = 0; const look = V(0, 1.6, -3), eye = V(0, 8, 13);
function step(dt) {
  if (mode === 'map') { stepMap(dt); return; }
  if (mode === 'play') { if (S.state !== 'won') stepMe(dt); else { G.yaw += (0 - G.yaw) * Math.min(1, dt * 5); } if (mode === 'play') { hazards(dt); for (const f of foes) if (!f.dead) stepFoe(f, dt); for (let i = foes.length; i--;) if (foes[i].dead) { foes[i].dead = false; kill(foes[i]); foes.splice(i, 1); if (S.state === 'fight') hud(); } flow(dt); } }
  if (mode !== 'pause') { pose(dt); stepFx(dt); world.tick?.(dt, eye.x); }
}
function camera(dt) {
  const tall = innerWidth < innerHeight; let a, b;
  if (mode === 'title') { a = tall ? V(3.9, 3.2, 8.6) : V(1.4, 1.9, 6.6); b = tall ? V(3.9, 2.9, 0) : V(1.9, 1.75, 0); }
  else if (S.state === 'won') { a = V(G.pos.x * .9, 2.6, G.pos.z + 6.5); b = V(G.pos.x, 1.7, G.pos.z); }
  else { const big = A.z1 - A.z0 > 18, m = big ? 9 : 6.5, x = clamp(G.pos.x, A.x0 + m, A.x1 - m), z = clamp(G.pos.z, A.z0 + 3.3, A.z1 - 3), out = big ? 1.3 : 1, mid = (A.x0 + A.x1) / 2, flat = world.parts.length > 1 ? x : mid + (x - mid) * .94; a = V(flat, (tall ? 10 : 7.2) * out, z + (tall ? 13.5 : 10.6) * out); b = V(x + (S.state === 'go' ? 1.5 : 0), 1.3, z - 3.4); if (world.key === 'center') b.y = 3.7; a.y += G.y * .4; b.y += G.y * .3; }
  const k = tl++ < 2 ? 1 : 1 - Math.exp(-5 * dt); eye.lerp(a, k); look.lerp(b, k); cam.position.copy(eye); if (shake > .01) { cam.position.x += rnd(-1, 1) * shake * .4; cam.position.y += rnd(-1, 1) * shake * .3; shake *= Math.exp(-6 * dt); } cam.lookAt(look);
}
function loop(t) {
  requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; const dt = Math.min(.05, raw || .016);
  if (raw < .2 && mode === 'play') { slow += ((raw > .027 ? 1 : 0) - slow) * .02; if (slow > .6 && ratio > .8) { ratio = Math.max(.8, ratio * .82); renderer.setPixelRatio(ratio); size(); slow = 0; } } // slower tablets get a softer picture, not a choppy one
  step(dt); if (mode !== 'pause' && mode !== 'map') camera(dt); if (mode === 'play') { arrow(); goSign(); } renderer.render(mode === 'map' ? hub.scene : scene, cam);
}

/* ---------- controls ---------- */
let sid = null, ox = 0, oy = 0; const st = $('st');
let tap = 0;
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') document.body.classList.remove('kb'); }); if (matchMedia('(hover: hover) and (pointer: fine)').matches) document.body.classList.add('kb');
addEventListener('pointerdown', e => { if (mode === 'play' && !e.target.closest('button')) { if (e.timeStamp - tap < 330) { jump(); tap = 0; } else tap = e.timeStamp; } if (mode !== 'play' || e.target.closest('button') || sid !== null || (e.pointerType !== 'mouse' && e.clientX > innerWidth * .6)) return; sid = e.pointerId; ox = e.clientX; oy = e.clientY; const r = st.offsetWidth / 2; st.style.left = ox - r + 'px'; st.style.bottom = 'auto'; st.style.top = oy - r + 'px'; });
addEventListener('pointermove', e => { if (e.pointerId !== sid) return; let x = e.clientX - ox, y = e.clientY - oy; const l = Math.hypot(x, y), m = 52; if (l > m) { x *= m / l; y *= m / l; } inp.x = Math.abs(x) + Math.abs(y) < 9 ? 0 : x / m; inp.y = inp.x === 0 && Math.abs(y) < 9 ? 0 : y / m; st.firstElementChild.style.transform = `translate(${x}px,${y}px)`; });
const endStick = e => { if (e && e.pointerId !== sid) return; sid = null; inp.x = inp.y = 0; st.removeAttribute('style'); st.firstElementChild.style.transform = ''; };
addEventListener('pointerup', endStick); addEventListener('pointercancel', endStick);
const hold = (id, dn, up) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* fine */ } b.classList.add('dn'); dn(); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, () => { b.classList.remove('dn'); up?.(); }); };
hold('bf', () => { inp.fire = true; }, () => { inp.fire = false; }); hold('bj', jump); hold('bg', grenade); hold('bb', sunBlast);
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (/^(Arrow|Space)/.test(e.code) && mode === 'play') e.preventDefault(); if (e.repeat) return; document.body.classList.add('kb'); keys[e.code] = true; if (/^(Shift|KeyC|KeyN)/.test(e.code)) jump(); if (e.code === 'KeyG' || e.code === 'KeyK') grenade(); if (e.code === 'KeyF' || e.code === 'KeyL') sunBlast(); if (e.code === 'KeyP' || e.code === 'Escape') pause(mode === 'play'); });
addEventListener('keydown', e => { if (mode !== 'map' || !$('shop').hidden) return; const d = {ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1]}[e.code], s = SPOTS[spot]; if (d) { e.preventDefault(); let b, m = 1e9; for (const k in SPOTS) { const x = SPOTS[k].x - s.x, z = SPOTS[k].z - s.z, f = x * d[0] + z * d[1], o = Math.abs(x * d[1]) + Math.abs(z * d[0]); if (f > 1 && f + o * 3 < m) { m = f + o * 3; b = k; } } if (b) goSpot(b); } else if ((e.code === 'Enter' || e.code === 'Space') && !$('spc').hidden && !$('spgo').hidden) { e.preventDefault(); $('spgo').click(); } });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('contextmenu', e => e.preventDefault());
function pause(on) { $('now').textContent = SONGS[song] || ''; if (on && mode === 'play') { mode = 'pause'; music.pause(); show('paus', true); for (const k in keys) keys[k] = false; inp.fire = false; endStick(); } else if (!on && mode === 'pause') { mode = 'play'; show('paus', false); audioOn(); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) { keep(); pause(true); music.pause(); } });
$('bp').onclick = () => pause(true); $('res').onclick = () => pause(false); $('quit').onclick = () => toMap(); $('mt').onclick = toTitle; $('shx').onclick = () => { show('shop', false); card(); }; $('bm').onclick = () => setMute(!muted); $('p1').onclick = () => { lv = bank.lv = 'little'; tl = 0; toMap(); }; $('p2').onclick = () => { lv = bank.lv = 'big'; tl = 0; toMap(); }; $('home').onclick = () => { tl = 0; toMap(S.won ? ORDER[Math.min(open(), 3)] : ORDER[S.place]); }; $('skip').onclick = nextSong;
$('again').onclick = () => S.won ? start(lv, 0, (S.place + 1) % 4, {place: -1, round: S.round + (S.place === 3 ? 1 : 0), score: S.score, sun: S.sun, seeds: S.seeds}) : start(lv, S.wave, S.place, {place: S.place, round: S.round, score: Math.round(S.score * .5), seeds: S.seeds});
let ans = 0; $('gu').onclick = () => { const a = rnd(6, 9) | 0, b = rnd(6, 9) | 0; ans = a * b; $('gq').textContent = `${a} times ${b}`; $('ga').value = ''; show('g1', true); show('g2', false); show('gate', true); };
$('gk').onclick = () => { if (+$('ga').value === ans) { show('g1', false); show('g2', true); } else $('gu').onclick(); }; $('ga').onkeydown = e => { if (e.key === 'Enter') $('gk').onclick(); }; $('gb').onclick = $('gc').onclick = () => show('gate', false);
setMute(muted);
window.grb = {bank, toMap, goSpot, get spot() { return spot; }, walk, get hub() { return hub; }, get A() { return A; }, get world() { return world; }, seeds, floorAt, smash, hurtMe, jump, setWorld, toPlace, PLACES, music, S, G, foes, inp, keys, picks, step, start, nextWave, hurtFoe, sunBlast, grenade, renderer, get mode() { return mode; }};
boot().catch(e => { console.error(e); $('lt').textContent = 'Something did not load. Check your internet and open the page again.'; });
