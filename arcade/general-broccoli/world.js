// The places: North Philly, West Philly, South Philly, Center City and the Broccoli Gardens.
import * as T from 'three';
import {mergeGeometries} from './lib/BufferGeometryUtils.js';
import {SPONSORS} from './sponsors.js';
import {NORTH, SEEDS, northMore} from './north.js';
import {WEST, SOUTH, CENTER, WEST_SEEDS, SOUTH_SEEDS, CENTER_SEEDS, westMore, southMore, centerMore} from './more.js';
import {GARDEN, GARDEN_SEEDS, BABIES, gardenMore} from './garden.js';
import {WILD, WILD_PARTS, AGAIN, wildMore} from './worlds.js';

const PARTS = {...WILD_PARTS, north: NORTH, west: WEST, south: SOUTH, center: CENTER, garden: GARDEN}, SEED = {north: SEEDS, west: WEST_SEEDS, south: SOUTH_SEEDS, center: CENTER_SEEDS, garden: GARDEN_SEEDS}, MORE = {north: northMore, west: westMore, south: southMore, center: centerMore, garden: gardenMore};
let seed = 7, shine;
const R = (a = 1, b = 0) => { seed = (seed * 16807) % 2147483647; return b + (a - b) * (seed / 2147483647); };

function canvas(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  if (rep) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
const brick = (g, w, h, base, dark) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 9) for (let x = (y / 9 % 2) * 11 - 11; x < w; x += 22) { g.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,190,150'},${R(.16)})`; g.fillRect(x, y, 21, 8); }
  g.fillStyle = dark; g.globalAlpha = .35; for (let y = 8; y < h; y += 9) g.fillRect(0, y, w, 1); g.globalAlpha = 1;
};
const win = (g, x, y, w, h, lit, trim) => {
  g.fillStyle = trim; g.fillRect(x - 7, y - 12, w + 14, h + 22);
  const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, lit ? '#ffe9a0' : '#3a3f73'); q.addColorStop(1, lit ? '#ffad42' : '#7a4f86'); g.fillStyle = q; g.fillRect(x, y, w, h);
  g.fillStyle = trim; g.fillRect(x, y + h / 2 - 2, w, 4); if (lit) { g.fillStyle = '#c4702a88'; g.fillRect(x, y, w * .24, h); g.fillRect(x + w * .76, y, w * .24, h); }
};
function house(base, trim, door) {
  return canvas(256, 512, (g, w, h) => {
    brick(g, w, h, base, '#1a0508');
    for (const y of [48, 196]) { win(g, 34, y, 62, 96, R() < .6, trim); win(g, 160, y, 62, 96, R() < .6, trim); }
    win(g, 28, 350, 84, 92, R() < .7, trim);
    g.fillStyle = trim; g.fillRect(152, 330, 80, 182); g.fillStyle = door; g.fillRect(162, 362, 60, 150); g.fillStyle = '#ffd98a'; g.fillRect(162, 340, 60, 18);
    g.fillStyle = '#0004'; g.fillRect(170, 374, 18, 50); g.fillRect(196, 374, 18, 50); g.fillRect(170, 434, 18, 60); g.fillRect(196, 434, 18, 60); g.fillStyle = '#ffd23f'; g.fillRect(212, 440, 6, 8);
    g.fillStyle = '#cfc3b8'; g.fillRect(0, 488, 152, 24);
  });
}
const text = (g, s, x, y, px, col, max) => { g.font = `${px}px Bungee, Impact, sans-serif`; g.textAlign = 'center'; g.fillStyle = col; g.fillText(s, x, y, max); };

const SKY = {
  north: {sky: [[0, '#1d0f46'], [.3, '#43207a'], [.41, '#a0408f'], [.47, '#ff7f5c'], [.5, '#ffc46b'], [.53, '#a0508a'], [1, '#2a1540']], fog: '#8a4a92', hemi: ['#ffd9f0', '#6a4a86', 2.1], sun: ['#ffd08a', 2.6], road: '#4a3f5c', walk: '#a7948f'},
  west: {sky: [[0, '#2a7fd0'], [.3, '#5bb4ea'], [.45, '#bfe6f2'], [.5, '#fff0c4'], [.54, '#b7d88f'], [1, '#6a8f4a']], fog: '#cfe4dd', hemi: ['#fff6e0', '#8a8f5a', 2.5], sun: ['#fff0c0', 3], road: '#6b6a76', walk: '#cbbfae'},
  south: {sky: [[0, '#0f3a5c'], [.3, '#1f6f86'], [.43, '#f0846a'], [.49, '#ffb865'], [.53, '#c86a5a'], [1, '#4a2a3a']], fog: '#c97a68', hemi: ['#ffe6cc', '#7a4a4a', 2.2], sun: ['#ffc07a', 2.7], road: '#5a4a50', walk: '#b99a86'},
  garden: {sky: [[0, '#2f9fe6'], [.3, '#6cc4f0'], [.44, '#d8f2f4'], [.5, '#fff3cf'], [.54, '#a9d878'], [1, '#5f9e3f']], fog: '#d9efdf', hemi: ['#fffbe8', '#8fae5a', 2.5], sun: ['#fff2c4', 3.1], road: '#b98a54', walk: '#79b84a'},
  center: {sky: [[0, '#060a26'], [.3, '#101c52'], [.43, '#23408a'], [.5, '#4f7fc4'], [.54, '#2a3f7a'], [1, '#0a1230']], fog: '#223a78', hemi: ['#bcd2ff', '#3a3f7a', 2.3], sun: ['#cfe0ff', 1.9], road: '#343a58', walk: '#8088a8'},
};
export function buildWorld(stage, key = 'north') {
  const full = key, K = SKY[key] || WILD[key] || {...SKY[key.slice(0, -1)], ...AGAIN[key]}; if (AGAIN[key]) key = key.slice(0, -1); const wild = !!WILD[key], scene = new T.Group(); stage.add(scene); seed = 7;
  const bag = new Map();
  const add = (geo, mat, x = 0, y = 0, z = 0, ry = 0) => { geo.rotateY(ry); geo.translate(x, y, z); if (geo.index) geo = geo.toNonIndexed(); const c = Math.floor((x + 20) / 45); if (!bag.has(mat)) bag.set(mat, new Map()); const q = bag.get(mat); (q.get(c) || q.set(c, []).get(c)).push(geo); };
  const flat = c => new T.MeshLambertMaterial({color: c});
  const M = {marble: flat('#d9cfc6'), roof: flat('#3a2440'), wood: flat('#8a5a34'), soil: flat('#4b2c1f'), leaf: flat('#4fae35'), leaf2: flat('#7fd04a'), steel: flat('#3f6b64'), iron: flat('#27203a'), white: flat('#efe6da'), red: flat('#d8352f'), tire: flat('#17131f'), car: flat('#2f8fd0'), glass: flat('#93b6dd'), yellow: flat('#ffc928'), orange: flat('#ff8a2a'), side: flat('#7b3a35')};
  const box = (m, w, h, d, x, y, z, ry) => add(new T.BoxGeometry(w, h, d), m, x, y + h / 2, z, ry);
  const cyl = (m, r, r2, h, x, y, z, n = 8) => add(new T.CylinderGeometry(r, r2, h, n), m, x, y + h / 2, z);
  const ball = (m, r, x, y, z) => add(new T.IcosahedronGeometry(r, 1), m, x, y, z);

  // sky
  const solid = [], plats = [], tickers = []; const sky = new T.Mesh(new T.SphereGeometry(230, 24, 12), new T.MeshBasicMaterial({side: T.BackSide, fog: false, depthWrite: false, map: canvas(16, 512, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h); K.sky.forEach(([a, c]) => q.addColorStop(a, c)); g.fillStyle = q; g.fillRect(0, 0, w, h); })}));
  scene.add(sky);
  stage.fog = new T.Fog(K.fog, 34, key === 'center' ? 190 : 150);
  scene.add(new T.HemisphereLight(...K.hemi));
  const sun = new T.DirectionalLight(...K.sun); sun.position.set(-14, 20, 16); scene.add(sun);

  // street
  const ground = new T.Mesh(new T.PlaneGeometry(76, 38), new T.MeshLambertMaterial({map: canvas(2048, 1024, (g, w, h) => {
    const u = w / 76, Z = z => (z + 19) * u, X = x => (x + 38) * u;
    if (key === 'garden' || wild) { // grass with a dirt path and tractor tracks
      g.fillStyle = K.walk; g.fillRect(0, 0, w, h); for (let i = 0; i < 12000; i++) { g.fillStyle = ['#ffffff1c', '#0000001c', '#cfe86a44'][i % 3]; g.fillRect(R(w), R(h), 3, 6); }
      g.fillStyle = K.road; g.beginPath(); g.moveTo(0, Z(-4.8)); for (let x = 0; x <= w; x += 32) g.lineTo(x, Z(-4.8) + Math.sin(x / w * Math.PI * 12) * 9); for (let x = w; x >= 0; x -= 32) g.lineTo(x, Z(5.6) + Math.sin(x / w * Math.PI * 10) * 9); g.fill();
      for (let i = 0; i < 5000; i++) { g.fillStyle = i % 2 ? '#ffffff16' : '#00000018'; g.fillRect(R(w), Z(R(5.4, -4.6)), 4, 3); } for (const z of [-1.4, 1.5]) for (let x = 0; x < w; x += 14) { g.fillStyle = '#7f5a3455'; g.fillRect(x, Z(z) - 9, 7, 18); }
      for (let i = 0; i < 130; i++) { const x = R(w), y = R() < .5 ? Z(R(-5.6, -18)) : Z(R(18, 6.8)); g.fillStyle = (K.dots || ['#fff', '#ffd23f', '#ff9fd0'])[i % (K.dots?.length || 3)]; for (let k = 0; k < 4; k++) g.fillRect(x + [0, 6, -6, 0][k], y + [6, 0, 0, -6][k], 6, 6); } return; }
    g.fillStyle = K.road; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.fillStyle = R() < .5 ? '#ffffff12' : '#00000022'; g.fillRect(R(w), R(h), 3, 3); }
    for (const [a, b] of [[-19, -5.4], [6.4, 19]]) { g.fillStyle = K.walk; g.fillRect(0, Z(a), w, Z(b) - Z(a)); g.strokeStyle = '#6d5b66'; g.lineWidth = 2; for (let x = -38; x < 38; x += 2) { g.beginPath(); g.moveTo(X(x), Z(a)); g.lineTo(X(x), Z(b)); g.stroke(); } for (let z = a; z < b; z += 2) { g.beginPath(); g.moveTo(0, Z(z)); g.lineTo(w, Z(z)); g.stroke(); } }
    g.fillStyle = '#ddd0c8'; g.fillRect(0, Z(-5.6), w, 7); g.fillRect(0, Z(6.3), w, 7);
    if (key === 'west') { for (const z of [-.75, .75]) { g.fillStyle = '#3d3c48'; g.fillRect(0, Z(z) - 6, w, 13); g.fillStyle = '#d8dde4'; g.fillRect(0, Z(z) - 2, w, 5); } } else { g.fillStyle = '#e9b93c'; g.fillRect(0, Z(.35), w, 4); g.fillRect(0, Z(.65), w, 4); }
    if (key === 'center') { g.fillStyle = K.road; g.fillRect(X(-10), 0, 14 * u, Z(-5.4)); g.fillStyle = '#e9b93c'; g.fillRect(X(-3) - 3, 0, 6, Z(-6)); }
    g.fillStyle = '#e8dfe6'; for (let z = -4.8; z < 6; z += 1.5) g.fillRect(X(13), Z(z), 3 * u, .8 * u);
    for (let i = 0; i < 9; i++) { const x = R(w), y = Z(R(5.5, -4.5)); const q = g.createRadialGradient(x, y, 4, x, y, 60); q.addColorStop(0, '#ff9f7a77'); q.addColorStop(.7, '#b05fb055'); q.addColorStop(1, '#b05fb000'); g.fillStyle = q; g.save(); g.translate(0, y * .55); g.scale(1, .45); g.fillRect(x - 60, y - 60, 120, 120); g.restore(); }
    g.strokeStyle = '#241a35aa'; g.lineWidth = 2; for (let i = 0; i < 26; i++) { let x = R(w), y = Z(R(6, -5)); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x += R(26, -26), y += R(16, -16)); g.stroke(); }
    g.fillStyle = '#3b3249'; g.beginPath(); g.ellipse(X(-4), Z(3.4), 26, 24, 0, 0, 7); g.fill(); g.strokeStyle = '#6b5f7d'; g.lineWidth = 4; g.stroke();
  })}));
  ground.rotation.x = -Math.PI / 2; scene.add(ground); for (const x of [76, 152, 228]) { const g = ground.clone(); g.position.x = x; scene.add(g); }

  const glow = shine ||= canvas(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.25, '#ffffff99'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  // rowhomes
  const garden = key === 'garden' || wild, kinds = (key === 'south' ? [['#b98a63', '#fff4dc', '#2d6b4f'], ['#a5402f', '#fbe9cf', '#8a2230'], ['#d8b98a', '#fff', '#28407c'], ['#8f4a3a', '#f3e2c0', '#3b2a5a'], ['#c9785a', '#fff6e4', '#1f5d5a']] : [['#a5402f', '#f3e6d2', '#1f5d5a'], ['#8c3230', '#e9d8b8', '#5a1f3c'], ['#3f8a86', '#fff1d6', '#b5342e'], ['#c0683a', '#fff', '#28407c'], ['#93476a', '#ffe2c4', '#2b2350']]).map(k => new T.MeshLambertMaterial({map: house(...k)}));
  const corn = ['#2f6f5e', '#e4d3b0', '#7a2b3c', '#355a94'].map(flat);
  const row = (x, k, z = -10.4, ry = 0) => { const p = (lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
    let q = p(0, 0); add(new T.PlaneGeometry(4, 8), kinds[k % 5], q[0], 4, q[1], ry); q = p(0, -3.05); box(M.side, 3.98, 7.96, 6, q[0], 0, q[1], ry);
    q = p(0, .12); box(corn[k % 4], 4.05, .55, .7, q[0], 7.75, q[1], ry); for (let i = -1.6; i < 2; i += .8) { const c = p(i, .3); box(corn[k % 4], .2, .4, .4, c[0], 7.35, c[1], ry); }
    for (let i = 0; i < 3; i++) { const s = p(1, .28 + i * .3); box(M.marble, 1.3, .54 - i * .18, .32, s[0], 0, s[1], ry); } };
  const wall = (x, wide, words, c) => {
  const mural = new T.MeshLambertMaterial({map: canvas(1024, 512, (g, w, h) => { g.fillStyle = c[0]; g.fillRect(0, 0, w, h); g.translate(w / 2, h * 1.02); for (let i = 0; i < 18; i++) { g.rotate(Math.PI / 9); g.fillStyle = i % 2 ? c[1] : c[2]; g.beginPath(); g.moveTo(0, 0); g.lineTo(-110, -900); g.lineTo(110, -900); g.fill(); } g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#ffe27a'; g.beginPath(); g.arc(w / 2, h, 190, 0, 7); g.fill(); const br = (x, y, s) => { g.fillStyle = '#a8d86a'; g.fillRect(x - 22 * s, y, 44 * s, 140 * s); g.fillStyle = '#2f8a32'; for (const [a, b, r] of [[-60, 0, 46], [60, 0, 46], [-30, -48, 50], [34, -46, 50], [0, -8, 56]]) { g.beginPath(); g.arc(x + a * s, y + b * s, r * s, 0, 7); g.fill(); } }; br(130, 350, 1.05); br(894, 350, 1.05);
    const ca = (x, s) => { g.fillStyle = '#ff6a1f'; g.beginPath(); g.moveTo(x - 34 * s, 330); g.lineTo(x + 34 * s, 330); g.lineTo(x, 330 + 170 * s); g.fill(); g.fillStyle = '#3fa53a'; for (let i = -2; i < 3; i++) g.fillRect(x + i * 11 - 5, 262, 10, 70); }; ca(300, 1); ca(724, 1);
    g.lineWidth = 16; g.strokeStyle = '#3b0d4d'; g.lineJoin = 'round'; g.font = '92px Bungee, Impact, sans-serif'; g.textAlign = 'center'; for (const [s, y] of [[words[0], 120], [words[1], 218]]) { g.strokeText(s, w / 2, y, 960); g.fillStyle = '#fff'; g.fillText(s, w / 2, y, 960); } })});
  add(new T.PlaneGeometry(wide, 6), mural, x, 3, -15.4); box(M.side, wide, 6, .6, x, 0, -15.8); };
  // the store where you get your greens (x -19..-11)
  const shop = (name, wallc, sign, ink) => {
  const store = new T.MeshLambertMaterial({map: canvas(1024, 1024, (g, w, h) => { brick(g, w, h, wallc, '#1a0508'); for (const x of [90, 400, 710]) { win(g, x, 60, 190, 170, true, '#ffe9cf'); win(g, x, 330, 190, 170, x !== 400, '#ffe9cf'); }
    g.fillStyle = sign; g.fillRect(0, 580, w, 120); text(g, name, w / 2, 664, 84, ink, 960); g.fillStyle = '#ffdf8f'; g.fillRect(40, 730, 330, 220); g.fillRect(650, 730, 330, 220); g.fillStyle = '#fff3c9'; g.fillRect(410, 720, 200, 304); g.strokeStyle = '#143d1c'; g.lineWidth = 12; g.strokeRect(40, 730, 330, 220); g.strokeRect(650, 730, 330, 220); g.strokeRect(410, 720, 200, 304);
    text(g, 'FRESH', 205, 820, 60, '#1f7a2a'); text(g, 'GREENS', 205, 890, 60, '#1f7a2a'); text(g, 'FRUIT', 815, 820, 60, '#d43a4d'); text(g, '& VEG', 815, 890, 60, '#1f7a2a'); text(g, 'OPEN', 510, 850, 48, '#d43a4d'); })});
  add(new T.PlaneGeometry(8, 8), store, -15, 4, -10.2); box(M.side, 7.98, 7.96, 6, -15, 0, -13.25); box(corn[1], 8.1, .6, .8, -15, 7.7, -10.1);
  for (let i = 0; i < 8; i++) { const a = new T.BoxGeometry(1, .08, 1.7); a.rotateX(.42); add(a, i % 2 ? M.white : M.leaf, -18.5 + i, 2.95, -9.4); }
  for (const [x, m] of [[-17.6, M.orange], [-16.6, M.leaf2], [-11.9, M.red]]) { box(M.wood, .9, .5, .7, x, 0, -9.3); for (let i = 0; i < 9; i++) ball(m, .15, x + (i % 3 - 1) * .26, .58, -9.3 + ((i / 3 | 0) - 1) * .2); }

  };

  const tree = (x, z, h, cols) => { cyl(M.wood, .13, .22, h, x, 0, z, 6); for (let i = 0; i < 6; i++) { const a = i * 1.05; ball(cols[i % cols.length], R(1.15, .8), x + Math.cos(a) * .85, h + R(.8), z + Math.sin(a) * .7); } ball(cols[0], 1.1, x, h + 1.2, z); };
  const crates = (x, z, m) => { box(M.wood, 1.1, .75, .8, x, 0, z); for (let i = 0; i < 12; i++) ball(m, .15, x - .36 + (i % 4) * .24, .82 + (i > 7 ? .1 : 0), z - .2 + (i / 4 | 0) * .2); };
  const extra = {puddles: [], tick: null, trolley: null};

  if (key === 'north') {
    shop('CORNER STORE', '#7c3b63', '#143d1c', '#ffe27a');
  let k = 0; for (const x of [-37, -33, -29, -25, -21, -17, -9, 7, 11, 15, 19, 29, 33, 37]) if (x !== -17) row(x, k++);
    for (let z = -4; z < 16; z += 4) { row(-23.5 - (z > 8 ? 0 : 0), k++, z, Math.PI / 2); }
  
    // community garden (x -7..5)
  wall(-1, 12, ['NORTH PHILLY', 'GROWS'], ['#ff8f4a', '#ffc94a', '#ff7a52']);
  add(new T.PlaneGeometry(12, 5.2).rotateX(-Math.PI / 2), M.soil, -1, .02, -12.8);
  for (let i = 0; i < 4; i++) { const x = -5.4 + i * 2.95; box(M.wood, 2.3, .5, 1.5, x, 0, -11.6); for (let j = 0; j < 5; j++) { const px = x - .85 + j * .43; if (i % 2) { cyl(M.leaf2, .05, .07, .35, px, .5, -11.6, 5); ball(M.leaf, .22, px, .95, -11.6); } else { cyl(M.orange, .13, .04, .25, px, .42, -11.6, 6); ball(M.leaf2, .15, px, .78, -11.6); } } }
  for (let i = 0; i < 7; i++) { const x = -6.4 + i * 1.8, y = 1.9 + (i % 3) * .4; cyl(M.leaf, .05, .05, y, x, 0, -14.4, 5); const f = new T.CylinderGeometry(.42, .42, .1, 10); f.rotateX(1.35); add(f, M.yellow, x, y, -14.3); const s = new T.CylinderGeometry(.2, .2, .14, 8); s.rotateX(1.35); add(s, M.wood, x, y, -14.26); }
  for (let x = -7; x <= 5; x += .5) if (Math.abs(x + 1) > 1) { box(M.white, .14, 1, .08, x, 0, -9.6); } box(M.white, 5, .1, .06, -4.5, .65, -9.6); box(M.white, 5, .1, .06, 2.5, .65, -9.6);

  // the El
  for (const z of [-16, -7.5, 9, 17]) { for (const x of [22.4, 27]) box(M.steel, .6, 7.6, .6, x, 0, z); box(M.steel, 6, .7, .8, 24.7, 7, z); }
  for (const x of [22.6, 26.8]) box(M.steel, .5, .9, 60, x, 7.7, -4); box(M.iron, 4.6, .3, 60, 24.7, 8.5, -4); for (let z = -30; z < 24; z += 2.4) { const b = new T.BoxGeometry(.12, 1.1, .12); add(b, M.steel, 22.3, 9.1, z); } box(M.steel, .1, .12, 60, 22.3, 9.6, -4);
  const train = new T.Group(), tm = new T.MeshLambertMaterial({color: '#dfe4ea'}), wm = new T.MeshBasicMaterial({color: '#ffe3a0'}), bm = new T.MeshLambertMaterial({color: '#2b5fc0'});
  for (let i = 0; i < 4; i++) { const a = new T.Mesh(new T.BoxGeometry(3, 2.5, 11.4), tm); a.position.set(24.7, 10.2, i * 12); const b = new T.Mesh(new T.BoxGeometry(3.06, .8, 10.6), wm); b.position.set(24.7, 10.6, i * 12); const c = new T.Mesh(new T.BoxGeometry(3.08, .4, 11.42), bm); c.position.set(24.7, 9.6, i * 12); train.add(a, b, c); }
  train.position.z = 200; scene.add(train); let tt = 6; solid.push([22.4, -7.5, .6], [27, -7.5, .6]); tickers.push(dt => { tt -= dt; if (tt < 0) { tt = 34; train.position.z = -150; } if (train.position.z < 190) train.position.z += dt * 30; });


  }
  if (key === 'west') {
    shop('FRUIT STAND', '#d9a441', '#7a2b1c', '#fff3c9'); wall(0, 10, ['WEST PHILLY', 'RISES'], ['#3fa7d6', '#7fd4e8', '#2b86c0']);
    const face = (a, trim, door) => new T.MeshLambertMaterial({map: canvas(384, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 11) { g.fillStyle = '#0000001f'; g.fillRect(0, y, w, 2); } for (const y of [40, 190]) for (const x of [34, 156, 278]) win(g, x, y, 70, 96, R() < .3, trim); win(g, 40, 345, 84, 96, false, trim); win(g, 146, 345, 84, 96, true, trim); g.fillStyle = trim; g.fillRect(262, 330, 92, 182); g.fillStyle = door; g.fillRect(274, 350, 68, 162); g.fillStyle = '#ffe9a8'; g.fillRect(286, 366, 44, 50); })});
    const F = [face('#7f9e6a', '#fff6e0', '#8a2230'), face('#d98a6a', '#fff', '#2b4a7a'), face('#6f86b8', '#fff3d6', '#c9542f'), face('#e8cf8a', '#7a3b2a', '#3b5a3a'), face('#a86a8f', '#fff', '#2f5a5a')], roofs = ['#5a3a4a', '#3a4a5a', '#6a3a2f'].map(flat);
    let k = 0; for (const x of [-34, -28, -22, -8, 14, 20, 26]) { const f = F[k % 5], q = roofs[k++ % 3]; add(new T.PlaneGeometry(5.8, 7.6), f, x, 3.8, -11.4); box(M.side, 5.78, 7.56, 6, x, 0, -14.45); const p = new T.CylinderGeometry(0, 4.3, 2.6, 4, 1); p.rotateY(Math.PI / 4); p.scale(1, 1, 1.05); add(p, q, x, 8.8, -14.2);
      box(M.marble, 5.6, .5, 2, x, 0, -10.4); box(q, 5.9, .22, 2.3, x, 2.95, -10.3); for (const c of [-2.6, -.6, 2.6]) box(M.white, .2, 2.5, .2, x + c, .5, -9.6); for (let c = -2.4; c < .9; c += .35) box(M.white, .08, .7, .08, x + c, .5, -9.6); box(M.white, 3.4, .1, .12, x - .85, 1.2, -9.6); box(M.marble, 1.3, .3, .5, x + 1.7, 0, -9.2); }
    { // the sponsor's storefront
      const Q = SPONSORS.west, x = 8, blue = flat(Q.sign), gold = flat(Q.trim), bun = flat('#e0a050'), face2 = new T.MeshLambertMaterial({map: canvas(768, 1024, (g, w, h) => { const tx = g.canvas; brick(g, w, h, '#a5482f', '#1a0508'); for (const q of [80, 290, 500]) win(g, q, 70, 180, 190, true, '#ffe9cf'); g.fillStyle = Q.sign; g.fillRect(20, 330, w - 40, 210); g.strokeStyle = Q.trim; g.lineWidth = 12; g.strokeRect(26, 336, w - 52, 198); g.textAlign = 'center'; const L = Q.logo ? 90 : 0, say = () => { g.fillStyle = Q.trim; g.font = '84px Bungee, Impact, sans-serif'; g.fillText(Q.name, w / 2 + L, 436, w - 90 - L * 2); g.fillStyle = '#fff'; g.font = '44px Bungee, Impact, sans-serif'; g.fillText(Q.line, w / 2 + L, 500, w - 120 - L * 2); }; say(); g.fillStyle = '#ffe3a0'; g.fillRect(50, 640, 400, 270); g.strokeStyle = Q.trim; g.lineWidth = 12; g.strokeRect(50, 640, 400, 270); g.fillRect(244, 640, 12, 270); g.fillStyle = Q.sign; g.fillRect(520, 640, 190, 384); g.fillStyle = '#ffe3a0'; g.fillRect(548, 676, 134, 180); g.fillStyle = '#7a1f2a'; g.font = '40px Bungee, Impact, sans-serif'; g.fillText('SPONSOR', 250, 800); })});
      if (Q.logo) { const im = new Image(); im.onload = () => { const c = face2.map.image.getContext('2d'); c.drawImage(im, 44, 350, 170, 170); face2.map.needsUpdate = true; }; im.src = Q.logo; }
      add(new T.PlaneGeometry(5.8, 7.6), face2, x, 3.8, -11.4); box(M.side, 5.78, 7.56, 6, x, 0, -14.45); box(blue, 6, .35, .5, x, 7.6, -11.4); for (let i = 0; i < 9; i++) { const a = new T.BoxGeometry(.62, .1, 1.5); a.rotateX(.42); add(a, i % 2 ? gold : blue, x - 2.5 + i * .625, 3.15, -10.7); }
      if (Q.icon === 'fish') { const X = 11.4, Y = 3.1, z = -7.6; cyl(M.iron, .09, .12, Y - .5, X, 0, z); const put = (g, m, a, b) => { g.scale(.62, .62, .62); add(g, m, X + a, Y + b, z); }; put(new T.CylinderGeometry(1.5, 1.4, .5, 22), bun, 0, -.32); put(new T.CylinderGeometry(1.65, 1.65, .14, 12), M.leaf2, 0, -.1); const f = new T.SphereGeometry(1, 16, 10); f.scale(1.9, .36, 1.1); put(f, gold, 0, .1); const tl = new T.ConeGeometry(.75, 1, 4); tl.rotateZ(-Math.PI / 2); tl.scale(1, 1, .35); put(tl, gold, -1.35, .1); const top = new T.SphereGeometry(1.5, 22, 8, 0, 6.29, 0, 1.571); top.scale(1, .62, 1); put(top, bun, 0, .26); ball(M.white, .15, X + .85, Y + .2, z + .5); ball(M.tire, .08, X + .9, Y + .21, z + .63); } }
    const fall = ['#f28a1f', '#f2b52a', '#d8542a', '#8fae3a'].map(flat); add(new T.PlaneGeometry(10, 5.6).rotateX(-Math.PI / 2), flat('#6fae45'), 0, .02, -12.6); for (const [x, z] of [[-3.6, -13.4], [3.6, -13.2]]) tree(x, z, 2.6, fall); for (const [x, z] of [[-10.4, -6.5], [3.6, -6.6], [14.4, -6.5], [-20.5, -6.6]]) { tree(x, z, 3.3, fall); }
    for (let x = -1.6; x < 2; x += .8) box(M.orange, .16, 1.6, .16, x, 0, -12.4); box(M.car, 3, .16, .16, 0, 1.6, -12.4); box(M.yellow, 1, .1, .5, -.6, .7, -12.1); box(M.yellow, 1, .1, .5, .8, .6, -12.1);
    for (let i = 0; i < 50; i++) box(fall[i % 4], .22, .03, .16, R(20, -20), .02, R(7, -8), R(3)); for (let z = -6; z < 14; z += 5) tree(-25, z, 3.4, fall);
    const t = new T.Group(), g1 = flat('#2f8a4f'), cr = flat('#f3e6c0'), wn = new T.MeshBasicMaterial({color: '#fff0b8'}), bx = (m, w, h, d, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); t.add(o); }; bx(g1, 9, 1.3, 2.3, 0, 1.15, 0); bx(cr, 9, 1.5, 2.25, 0, 2.5, 0); bx(wn, 8.4, .85, 2.3, 0, 2.55, 0); bx(g1, 9.1, .35, 2.4, 0, 3.4, 0); bx(cr, 6, .3, 1.6, 0, 3.7, 0); for (let x = -4; x < 5; x += 1.33) bx(g1, .14, 1, 2.34, x, 2.55, 0); for (const x of [-3, 3]) bx(M.tire, 2, .6, 1.9, x, .35, 0); for (const x of [-4.55, 4.55]) bx(wn, .06, .5, .5, x, 1.3, 0); t.visible = false; scene.add(t); extra.trolley = {o: t, x: 99, dir: 1, on: false};
    for (let x = -38; x < 146; x += 4) box(M.iron, 4, .04, .04, x + 2, 6.2, 0);
  }
  if (key === 'south') {
    shop('9TH ST PRODUCE', '#a5402f', '#1f5d3a', '#fff3c9'); wall(-1, 12, ['SOUTH PHILLY', 'EATS FRESH'], ['#e2574c', '#ffd27a', '#f08a4a']);
    let k = 0; for (const x of [-37, -33, -29, -25, -21, -9, 7, 11, 15, 19, 23, 27]) row(x, k++); for (let z = -4; z < 16; z += 4) { row(-23.5, k++, z, Math.PI / 2); k++; }
    const st = [M.red, M.leaf, M.orange, M.car, M.yellow]; const goods = [M.red, M.orange, M.leaf2, M.yellow, flat('#8a4fb0')];
    for (const [i, x] of [-9, 7, 11, 15, 19].entries()) for (let j = 0; j < 5; j++) { const a = new T.BoxGeometry(.8, .08, 1.9); a.rotateX(.4); add(a, j % 2 ? M.white : st[i], x - 1.6 + j * .8, 2.95, -9.3); }
    for (const [i, x] of [-9.8, -8.4, 6.2, 7.6, 10.4, 11.8, 14.4, 15.8].entries()) crates(x, -8.9, goods[i % 5]);
    add(new T.PlaneGeometry(12, 5.2).rotateX(-Math.PI / 2), M.marble, -1, .02, -12.8); for (let i = 0; i < 6; i++) { crates(-6 + i * 2, -11.4 - (i % 2) * 1.4, goods[(i + 2) % 5]); } for (const x of [-4.6, 2.6]) { cyl(M.iron, .05, .05, 2.6, x, 0, -11.8, 5); add(new T.ConeGeometry(1.7, .8, 8), x < 0 ? M.red : M.leaf, x, 2.9, -11.8); }
    const bulbs = new T.MeshBasicMaterial({color: '#ffe08a'}); for (const z of [-9, -5.6]) for (let x = -30; x < 30; x += 1.1) { const y = 5.5 - .7 * Math.sin((((x + 30) % 8.8) / 8.8) * Math.PI); add(new T.IcosahedronGeometry(.1, 0), bulbs, x, y, z); } for (const x of [-12, -1, 10]) for (let z = -10; z < -1; z += .9) add(new T.IcosahedronGeometry(.1, 0), bulbs, x, 6.4 - .5 * Math.sin((z + 10) / 9 * Math.PI), z);
    const syrup = new T.MeshPhongMaterial({color: '#8a3a08', shininess: 120, specular: '#ffcf8a', transparent: true, opacity: .92}); extra.syrup = (x, z, q) => { extra.puddles.push([x, z, q]); add(new T.CircleGeometry(q, 22).rotateX(-Math.PI / 2), syrup, x, .035, z); for (let i = 0; i < 4; i++) add(new T.CircleGeometry(q * .4, 12).rotateX(-Math.PI / 2), syrup, x + Math.cos(i * 1.7) * q * .9, .036, z + Math.sin(i * 1.7) * q * .8); }; for (const q of [[-4.5, 2.6, 1.9], [4.6, .4, 2.1], [11.5, 3, 1.7], [-13, -1.6, 1.8], [-1, -2.6, 1.4]]) extra.syrup(...q);
  }
  if (key === 'center') {
    const tower = (a, b) => new T.MeshLambertMaterial({map: canvas(256, 1024, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let y = 16; y < h - 130; y += 34) for (let x = 12; x < w - 20; x += 30) { g.fillStyle = R() < .5 ? b : '#1a2650'; g.fillRect(x, y, 20, 22); } g.fillStyle = '#1a1f3d'; g.fillRect(0, h - 120, w, 120); for (const x of [12, 92, 172]) { g.fillStyle = '#ffdf9a'; g.fillRect(x, h - 104, 70, 88); g.fillStyle = '#0003'; g.fillRect(x + 33, h - 104, 4, 88); } }), emissive: '#1a2040'}), Q = [tower('#3a4a86', '#ffe6a0'), tower('#4a3f7a', '#ffd27a'), tower('#2f5a86', '#cfeaff'), tower('#5a4a6a', '#ffe9b8')];
    let k = 0; for (const [x, h] of [[-39, 26], [-31, 20], [-23, 28], [-15, 22], [9, 24], [17, 30], [25, 21]]) { const m = Q[k++ % 4]; add(new T.PlaneGeometry(7.9, h), m, x, h / 2, -10.4); box(M.iron, 7.88, h, 8, x, 0, -14.45); if (Math.abs(x) < 24) { const a = new T.BoxGeometry(6, .12, 1.4); a.rotateX(.2); add(a, k % 2 ? M.red : M.car, x, 3, -9.7); } }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const h = 16 + i * 5, x = s < 0 ? -11.05 : 5.05, m = Q[(i + (s > 0 ? 2 : 0)) % 4]; add(new T.PlaneGeometry(9, h), m, x, h / 2, -23 - i * 9.2, -s * Math.PI / 2); }
    add(new T.PlaneGeometry(16, 60).rotateX(-Math.PI / 2), flat('#2c3252'), -3, .01, -48); for (let i = 0; i < 9; i++) box(M.yellow, .25, .02, 2, -3, .02, -20 - i * 5);
    // City Hall
    const st = flat('#e6d9bd'), dk = flat('#b7a688'), lit = new T.MeshBasicMaterial({color: '#ffe9a8'}), rf = flat('#5a6f8a'), cz = -62, B = (m, w, h, d, x, y, z = 0) => box(m, w * .8, h * .6, d, -3 + x * .8, y * .6, cz + z); B(st, 30, 6, 6, 0, 0); B(rf, 31, 1.4, 6.4, 0, 6); for (const x of [-12, 12, -6.5, 6.5]) { B(st, 3.4, 8, 6.6, x, 0); B(rf, 2.8, 1.6, 5.6, x, 8); } for (let x = -14; x < 15; x += 1.6) for (const y of [1, 3.4]) B(lit, .7, 1.4, .1, x, y, 3.35); B(dk, 3.4, 3.4, .2, 0, 0, 3.1); B(st, 5, 13, 5, 0, 5); B(st, 4.2, 3, 4.2, 0, 18); B(dk, 5.4, .5, 5.4, 0, 17.6); add(new T.CylinderGeometry(.7, 1.7, 1.9, 8), rf, -3, 13.6, cz); add(new T.CylinderGeometry(.18, .25, 1.1, 6), dk, -3, 15, cz); ball(dk, .24, -3, 15.7, cz); add(new T.CylinderGeometry(.95, .95, .3, 20).rotateX(Math.PI / 2), lit, -3, 9.3, cz + 2.6); B(M.iron, .16, 1, .1, 0, 15.6, 2.85); B(M.iron, .8, .16, .1, .3, 15.5, 2.85);
    // the fruit cart
    box(M.white, 5, 2.1, 2, -14.6, .5, -9); box(M.leaf, 5.1, .5, 2.1, -14.6, .5, -9); box(lit, 3.4, 1, .1, -14.6, 1.5, -7.98); box(M.wood, 4, .12, .7, -14.6, 1.35, -7.7); const sg = new T.MeshLambertMaterial({map: canvas(512, 96, (g, w, h) => { g.fillStyle = '#d8352f'; g.fillRect(0, 0, w, h); text(g, 'FRESH FRUIT CART', w / 2, 66, 46, '#fff3c9', 490); }), emissive: '#331010'}); add(new T.PlaneGeometry(5, .95), sg, -14.6, 3.1, -7.95); box(M.red, 5, .9, .2, -14.6, 2.65, -8.1); for (const x of [-16.2, -13]) { const w = new T.CylinderGeometry(.45, .45, .2, 12); w.rotateX(Math.PI / 2); add(w, M.tire, x, .45, -7.9); } for (let i = 0; i < 12; i++) ball([M.red, M.orange, M.yellow, M.leaf2][i % 4], .16, -16.2 + i * .29, 1.6, -7.7);
    for (const s of [-10, 4]) for (let z = -16; z > -50; z -= 7) { cyl(M.iron, .06, .08, 3.4, s, 0, z, 5); add(new T.IcosahedronGeometry(.28, 1), lit, s, 3.5, z); }
    const pts = []; for (let i = 0; i < 260; i++) { const a = R(6.28), e = R(1.2, .08); pts.push(Math.cos(a) * Math.cos(e) * 200, Math.sin(e) * 200, Math.sin(a) * Math.cos(e) * 200); } const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); sky.add(new T.Points(pg, new T.PointsMaterial({color: '#fff', size: 1.6, fog: false, sizeAttenuation: true})));
  }

  // street things that block the way: [x, z, radius]
  
  const crateMat = new T.MeshLambertMaterial({map: canvas(128, 128, g => { g.fillStyle = '#d9843f'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#8f4d1c'; g.lineWidth = 8; g.strokeRect(4, 4, 120, 120); g.fillStyle = '#2f7a2a'; for (const [a, b, r] of [[44, 54, 16], [84, 54, 16], [64, 42, 19]]) { g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); } g.fillRect(55, 62, 18, 30); })});
  const crateGeo = new T.BoxGeometry(1.1, 1.1, 1.1), group = (x, z) => { const o = new T.Group(); o.position.set(x, 0, z); scene.add(o); return o; };
  const crate = (x, z, y = 0) => { const o = new T.Mesh(crateGeo, crateMat); o.position.set(x, y + .55, z); o.rotation.y = y ? .1 : 0; scene.add(o); plats.push({x, z, w: 1.15, d: 1.15, h: y + 1.1, y, o, cols: ['#d9843f', '#8f4d1c'], on: true}); };
  const hay = [flat('#e8c25a'), flat('#c99a34')], tractor = (o, body, b, x, z, col) => { b(body, 2.3, .85, 1.1, .8, .55); b(M.iron, .12, .6, .9, 1.98, .65); b(M.iron, 3.2, .3, .9, 0, .4); b(body, 1.3, .5, 1.5, -1, .6); b(M.glass, 1.15, 1, 1.2, -1, 1.1); b(body, 1.6, .16, 1.6, -1, 2.1); b(M.iron, .14, .7, .14, 1.3, 1.4); for (const [X, r] of [[-1.05, .85], [1.3, .5]]) for (const c of [-.85, .85]) for (const [m, k, d] of [[M.tire, r, .4], [M.yellow, r * .5, .44]]) { const q = new T.Mesh(new T.CylinderGeometry(k, k, d, 16).rotateX(Math.PI / 2), m); q.position.set(X, r, c); o.add(q); }
    const cols = [col, '#ffc928', '#17131f']; plats.push({x: x + .8, z, w: 2.4, d: 1.5, h: 1.4, y: 0, o, cols, on: true}, {x: x - 1, z, w: 1.7, d: 1.9, h: 2.26, y: 0, o, cols, on: true}); };
  const bale = (x, z, y = 0) => { const o = group(x, z), q = new T.Mesh(new T.BoxGeometry(2.1, 1.2, 1.3), hay[0]); q.position.y = y + .6; o.add(q); for (const a of [-.55, .55]) { const s = new T.Mesh(new T.BoxGeometry(.1, 1.24, 1.34), hay[1]); s.position.set(a, y + .6, 0); o.add(s); } plats.push({x, z, w: 2.1, d: 1.3, h: y + 1.2, y, o, cols: ['#e8c25a', '#c99a34', '#fff0b0'], on: true}); };
  const slab = (x, z, y = 0, W = 2.1, D = 1.3, H = 1.2, c = '#fff', c2 = '#f00') => { const o = group(x, z), a = new T.Mesh(new T.BoxGeometry(W, H * .74, D), slabM[c] ||= flat(c)), b = new T.Mesh(new T.BoxGeometry(W * 1.04, H * .26, D * 1.06), slabM[c2] ||= flat(c2)); a.position.y = y + H * .37; b.position.y = y + H * .87; o.add(a, b); plats.push({x, z, w: W, d: D, h: y + H, y, o, cols: [c, c2, '#ffffff'], on: true}); }, slabM = {};
  const mudm = flat(K.goo || '#6a4526'), mud = (x, z, q) => { extra.puddles.push([x, z, q]); add(new T.CircleGeometry(q, 22).rotateX(-Math.PI / 2), mudm, x, .035, z); for (let i = 0; i < 4; i++) add(new T.CircleGeometry(q * .4, 12).rotateX(-Math.PI / 2), mudm, x + Math.cos(i * 1.7) * q * .9, .036, z + Math.sin(i * 1.7) * q * .8); };
  const car = (x, z, col, kind) => { const o = group(x, z), body = flat(col), b = (m, w, h, d, X, Y) => { const q = new T.Mesh(new T.BoxGeometry(w, h, d), m); q.position.set(X, Y + h / 2, 0); o.add(q); }, truck = kind === 'truck', L = truck ? 2 : 1.4; if (kind === 'tractor') return tractor(o, body, b, x, z, col); if (truck) { b(body, 4.2, 2.1, 2.1, .7, .55); b(M.red, 1.5, 1.4, 2, -2.1, .5); b(M.glass, .1, .6, 1.7, -2.87, 1.2); b(M.iron, 5.8, .2, 1.8, 0, .4); } else { b(body, 4.4, .75, 1.9, 0, .4); b(M.glass, 2.4, .6, 1.65, -.1, 1.12); b(body, 2.3, .12, 1.6, -.1, 1.7); b(M.yellow, .08, .2, 1.5, 2.2, .7); } const tg = new T.CylinderGeometry(.42, .42, .28, 12).rotateX(Math.PI / 2); for (const a of [-L, L]) for (const c of [-.85, .85]) { const q = new T.Mesh(tg, M.tire); q.position.set(a, .42, c); o.add(q); }
    const cols = [col, '#93b6dd', '#17131f']; if (truck) plats.push({x: x + .7, z, w: 4.2, d: 2.1, h: 2.65, y: 0, o, cols, on: true}, {x: x - 2.1, z, w: 1.5, d: 2, h: 1.9, y: 0, o, cols, on: true}); else plats.push({x, z, w: 4.4, d: 1.9, h: 1.15, y: 0, o, cols, on: true}, {x: x - .1, z, w: 2.3, d: 1.6, h: 1.82, y: 0, o, cols, on: true}); };
  for (const [x, z, y] of [[-11.6, 1.6, 0], [-10.4, 1.6, 0], [-11, 1.6, 1.1], [6.2, -3.6, 0], [7.4, -3.6, 0], [13.6, 4.6, 0]]) crate(x, z, y);
  if (!garden) { cyl(M.red, .28, .32, .8, 2.6, 0, -6.3); ball(M.red, .3, 2.6, .85, -6.3); cyl(M.yellow, .12, .12, .8, 2.6, .1, -6.3); solid.push([2.6, -6.3, .55]); }
  if (!wild) car(-5.2, -4.1, {north: '#2f8fd0', west: '#e0902a', south: '#d8413a', center: '#f2c230', garden: '#2f8f3f'}[key], garden && 'tractor');
  for (const x of garden ? [] : key === 'center' ? [-19.5, -10.6, 4.6, 17.4] : [-19.5, -8.2, 5.6, 17.4]) { cyl(M.iron, .07, .1, 5.2, x, 0, -6); box(M.iron, .1, .1, 1.1, x, 5.1, -5.5); const s = new T.Sprite(new T.SpriteMaterial({map: glow, color: '#ffc56b', blending: T.AdditiveBlending, depthWrite: false, fog: false})); s.position.set(x, 5, -5); s.scale.setScalar(3.4); scene.add(s); add(new T.PlaneGeometry(.01, .01), M.iron, x, 0, 0); }
  tickers.push(...(MORE[key] || wildMore)({wall, crates, syrup: extra.syrup, add, box, cyl, ball, M, flat, row, tree, canvas, text, brick, win, crate, car, bale, mud, slab, scene, glow, solid}, key));
  // wires across the block
  for (const [z, y] of garden || key === 'center' ? [] : [[-6, 6.4], [-6.1, 6.9]]) for (let x = -38; x < 146; x += 2) { const d = u => y - .5 * Math.sin(((u + 38) % 12.6) / 12.6 * Math.PI); const g = new T.BoxGeometry(2.05, .04, .04); g.rotateZ(Math.atan2(d(x + 2) - d(x), 2)); add(g, M.iron, x + 1, (d(x) + d(x + 2)) / 2, z); }

  // skyline with City Hall
  if (key !== 'center') {
  const far = new T.Mesh(new T.PlaneGeometry(150, 26), new T.MeshBasicMaterial({transparent: true, fog: false, depthWrite: false, map: canvas(2048, 512, (g, w, h) => {
    const lit = (x, y, bw, bh, c) => { g.fillStyle = c; g.fillRect(x, y, bw, bh); for (let a = x + 5; a < x + bw - 5; a += 9) for (let b = y + 8; b < h - 50; b += 12) if (R() < .33) { g.fillStyle = '#ffd98acc'; g.fillRect(a, b, 4, 5); } };
    for (let x = 0; x < w; x += R(70, 34)) lit(x, h - R(170, 90), R(70, 36), 300, '#6a2f78'); for (let i = 0; i < 16; i++) lit(620 + i * 54, h - R(290, 160), 46, 400, '#54246c');
    for (const [x, t] of [[760, 330], [850, 300], [1180, 380], [1290, 260]]) { lit(x, h - t, 58, t, '#472063'); g.fillStyle = '#472063'; g.beginPath(); g.moveTo(x, h - t); g.lineTo(x + 29, h - t - 62); g.lineTo(x + 58, h - t); g.fill(); }
    const c = 1024; g.fillStyle = '#ffcf9a'; g.fillRect(c - 70, h - 130, 140, 130); g.fillRect(c - 24, h - 290, 48, 180); g.fillRect(c - 16, h - 330, 32, 44); g.beginPath(); g.moveTo(c - 18, h - 328); g.quadraticCurveTo(c, h - 380, c + 18, h - 328); g.fill(); g.fillRect(c - 3, h - 402, 6, 40); g.fillStyle = '#fff8d8'; g.beginPath(); g.arc(c, h - 262, 15, 0, 7); g.fill(); })}));
  far.position.set(2, 8.6, -120); scene.add(far); extra.far = far; if (key === 'west') far.material.color.set('#b9d8ff'); if (key === 'south') far.material.color.set('#ffc4a8'); if (garden) { far.material.color.set('#bfe4ff'); far.material.opacity = .55; far.visible = !wild || ['grease', 'lab', 'meat'].includes(key); } }

  for (const [m, q] of bag) for (const gs of q.values()) { for (const g of gs) g.deleteAttribute('uv1'); const mesh = new T.Mesh(mergeGeometries(gs), m); mesh.matrixAutoUpdate = false; scene.add(mesh); }
  // candy walls between the parts of the neighborhood
  const parts = PARTS[key], gates = parts.slice(0, -1).map((p, i) => { const o = new T.Group(), x = (i ? (p.x1 + parts[i + 1].x0) / 2 : 19.6), cs = ['#ff86bd', '#8d4fd0', '#5fd6c8', '#ffd23f'].map(c => new T.MeshLambertMaterial({color: c})); for (let k = 0; k < 17; k++) for (let y = 0; y < 3; y++) { const m = new T.Mesh(new T.BoxGeometry(1.1, .95, 1), cs[(k + y) % 4]); m.position.set((k % 2) * .2, .5 + y * .95, -8.2 + k); m.rotation.set(0, (k * 7 + y) % 3 * .12, (k + y) % 2 * .08); o.add(m); } o.position.x = x; scene.add(o); return {o, x, up: true, h: 1}; });
  let clock = 0;
  return {seeds: SEED[key] || GARDEN_SEEDS, rain: key === 'center' || !!K.rain, babies: garden ? BABIES : [], solid, plats, gates, parts, glow, puddles: extra.puddles, trolley: extra.trolley, key: full,
    tick(dt, x = 0) { clock += dt; extra.tick?.(dt); for (const f of tickers) f(dt, clock); sky.position.x = x; if (extra.far) extra.far.position.x = 2 + x * .93; for (const g of gates) { g.h += ((g.up ? 1 : 0) - g.h) * Math.min(1, dt * 9); g.o.visible = g.h > .03; g.o.scale.y = Math.max(.01, g.h); } },
    reset() { for (const p of plats) { p.on = true; p.o.visible = true; } for (const g of gates) g.up = true; },
    drop() { stage.remove(scene); scene.traverse(o => { o.geometry?.dispose(); if (o.material && o.material.map !== glow) { o.material.map?.dispose(); o.material.dispose(); } }); }};
}
