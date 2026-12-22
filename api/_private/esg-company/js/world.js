/* ═══════════════════════════════════════════════════════════════
   world.js — ENK 마을 3D 지도 (three.js r128 전역 THREE)
   · 놀이도시 톤: 저폴리, 램버트 재질, 해 하나 + 하늘빛, 그림자 1개
   · 움직이지 않는 것은 전부 메시 1개로 합친다(그리기 횟수 최소)
   · 좌표: x 동쪽(바다 쪽), z 남쪽(마을 쪽). 해솔강은 서→동으로 흘러 바다에 닿는다.
   · 장소: 제철소·본사·협력업체·해솔강·측정소·하류 배수구·출하 부두·광장 (PLACES)
   · 걷기 규칙: canStand / groundHeight — 강·바다엔 못 들어가고(다리만), 건물은 막고, 낮은 것은 올라선다
   · 시안(mockups/)도 이 파일을 그대로 쓴다
   ═══════════════════════════════════════════════════════════════ */
import { WORLD_START, WORLD_SIGNS } from '../story/ch1.mjs';
import { portraitScene } from './portrait.js';

const T = window.THREE;

/* sRGB 색을 그대로 보이게(조명 계산은 선형으로) */
const lin = (hex) => new T.Color(hex).convertSRGBToLinear();

/* 결정적 난수 — 같은 시드면 늘 같은 마을 */
function rng(seed) {
  let s = seed >>> 0;
  return (a = 0, b = 1) => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return a + (s / 4294967296) * (b - a);
  };
}

/* ── 지형 규칙 ── */
export const LAND_Y = 1.6;                       // 땅 윗면 높이 (물은 0)
export const RIVER = {
  zc: (x) => 4 + 7 * Math.sin((x + 30) / 75),    // 강 가운데 선
  w: (x) => 22 + Math.max(0, Math.min(12, (x - 30) * 0.18)),
  mouthX: 96,                                    // 강이 바다에 닿는 곳(북쪽 부두 끝선)
};
export const nb = (x) => RIVER.zc(x) - RIVER.w(x) / 2;  // 북쪽 강둑 (공장 쪽)
export const sb = (x) => RIVER.zc(x) + RIVER.w(x) / 2;  // 남쪽 강둑 (마을 쪽)
export const BRIDGE = { x: -40, z1: -12.5, z2: 33, half: 4.1 };   // 걸을 수 있는 다리 (난간 안쪽)
export const PLACES = {
  drain: { x: 62, z: nb(62) },                   // 하류 배수구 (관 입구)
  station: { x: 20, z: nb(20) - 3.5 },           // 측정소
};
/* 걷기 지도의 장소 — 가까이 가면 이름표가 뜨고, 미니맵에 점으로 보인다.
   x·z는 이름표가 뜨는 원의 가운데, r은 반지름. short는 작은 지도용 짧은 이름 */
export const SPOTS = [
  { id: 'factory', name: 'ENK 공장', short: '공장', x: 24, z: -16, r: 13 },
  { id: 'office', name: 'ML 본사 · 직원 식당', short: '본사', x: -86, z: -20, r: 13 },
  { id: 'partner', name: '협력업체 정문', short: '협력업체', x: -78, z: -42, r: 7 },
  { id: 'station', name: '해솔강 측정소', short: '측정소', x: PLACES.station.x, z: PLACES.station.z + 2, r: 8 },
  { id: 'drain', name: '하류 배수구', short: '배수구', x: PLACES.drain.x, z: PLACES.drain.z - 2.5, r: 8 },
  { id: 'port', name: '출하 부두', short: '부두', x: 86, z: -38, r: 13 },
  { id: 'square', name: 'ENK 마을 광장', short: '광장', x: 8, z: 57, r: 13 },
];
export const SPAWN = { x: 11, z: 25.5, yaw: 0 };    // 마을 쪽 강변 공원, 강 건너 공장을 바라본다
export const FOOTBRIDGE = { x: 44, z1: -7, z2: 27, half: 1.55 };   // 걸어서 건너는 작은 다리 (측정소와 배수구 사이)
export const BOUNDS = { minX: -116, maxX: 99, minZ: -118, maxZ: 99 };   // 걷는 범위 — 그 밖은 보이기만 하는 배경
export const EYE = 2.1;                          // 눈높이 (놀이도시와 같음)
const STEP = 0.45;                               // 이만큼 낮은 턱은 그냥 올라선다
const PR = 0.45;                                 // 걷는 사람의 반지름
const STAND = 0.3;                               // 발판 가장자리에 걸쳐도 서 있다고 보는 여유
const GROUND = LAND_Y + 0.12;                    // 길·마당 윗면
const DECK = LAND_Y + 0.46;                      // 다리 윗면
const DECK2 = LAND_Y + 0.42;                     // 작은 다리 윗면

/* ── 정적 메시 합치기: 어떤 지오메트리든 꼭짓점 색 + 면 법선(각진 저폴리) ── */
class Merger {
  constructor() { this.pos = []; this.col = []; }
  add(geo, m, colors) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const p = g.attributes.position;
    const list = Array.isArray(colors) ? colors.map(lin) : [lin(colors)];
    const groups = Array.isArray(colors) && g.groups.length ? g.groups : null;
    const v = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m);
      this.pos.push(v.x, v.y, v.z);
      let c = list[0];
      if (groups) {
        for (const gr of groups) if (i >= gr.start && i < gr.start + gr.count) { c = list[Math.min(gr.materialIndex, list.length - 1)]; break; }
      }
      this.col.push(c.r, c.g, c.b);
    }
    if (g !== geo) g.dispose();
  }
  build(material) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();          // 꼭짓점을 공유하지 않으므로 면마다 평평한 법선
    g.computeBoundingSphere();
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = true; mesh.receiveShadow = true;
    return mesh;
  }
}

const _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3();
function mtx(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx, sy, sz);
  return new T.Matrix4().compose(_p, _q, _s);
}
const UBOX = new T.BoxGeometry(1, 1, 1);

/* ═══════════════════════════════════════════════════════════════ */
export function createHaesol(canvas, opts = {}) {
  const low = !!opts.low;
  const renderer = new T.WebGLRenderer({ canvas, antialias: !low, preserveDrawingBuffer: !!opts.still, powerPreference: 'high-performance' });
  renderer.setPixelRatio(low ? 1 : Math.min(window.devicePixelRatio || 1, opts.maxPixelRatio || 2));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.shadowMap.enabled = !low;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;     // 그림자를 만드는 것은 모두 멈춰 있다 → 한 번만 그린다
  renderer.shadowMap.needsUpdate = true;

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(38, 1, 0.5, 1600);

  /* ── 오후 하늘·빛 ── */
  const SKY = { top: '#6A9FCB', mid: '#A6C6DB', horizon: '#E9DCC6' };
  const sky = makeSky(SKY);
  scene.add(sky);
  scene.fog = new T.Fog(new T.Color(SKY.horizon), 240, 820);   // r128은 안개를 색 변환 뒤에 섞으므로 sRGB 그대로
  const hemi = new T.HemisphereLight(lin('#CFE0EC'), lin('#7D7458'), 0.62);
  scene.add(hemi);
  const sun = new T.DirectionalLight(lin('#FFE3BC'), 1.05);
  sun.position.set(-150, 120, 70);                    // 서남서, 낮은 오후 해
  sun.target.position.set(10, 0, -30);
  sun.castShadow = !low;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.4;
  Object.assign(sun.shadow.camera, { near: 10, far: 520, left: -170, right: 170, top: 150, bottom: -150 });
  scene.add(sun, sun.target);

  const R = rng(20260305);
  let M = new Merger();               // 지금 모양을 담는 곳 — 변형 묶음을 만들 때는 잠깐 그 묶음 것으로 바뀐다
  let FEAT_CUR = null;                // 지금 만드는 변형 묶음 (그 묶음의 충돌 상자는 묶음이 켜져 있을 때만 막는다)

  /* ── 걷기 충돌: 보이는 물건마다 바닥 모양(네모·원)과 윗면 높이를 함께 적는다 ──
     윗면이 발보다 STEP 이하로 높으면 올라서고, 그보다 높으면 벽 */
  const solids = [];
  const solid = (x, z, w, d, h, ry = 0, base = LAND_Y) => solids.push({ k: 0, x, z, hw: w / 2, hd: d / 2, c: Math.cos(ry), s: Math.sin(ry), top: base + h, bottom: base, f: FEAT_CUR });
  const post = (x, z, r, h, base = LAND_Y) => solids.push({ k: 1, x, z, r, top: base + h, bottom: base, f: FEAT_CUR });
  const roads = [];          // 미니맵용 [x1, z1, x2, z2, 폭]

  /* 짧은 도형 도우미 — y는 바닥 높이 */
  const box = (w, h, d, x, y, z, c, ry = 0) => M.add(UBOX, mtx(x, y + h / 2, z, 0, ry, 0, w, h, d), c);
  const cyl = (rt, rb, h, seg, x, y, z, c, rx = 0, ry = 0, rz = 0) => {
    const g = new T.CylinderGeometry(rt, rb, h, seg);
    M.add(g, mtx(x, y + (rx || rz ? 0 : h / 2), z, rx, ry, rz), c); g.dispose();
  };
  const cone = (r, h, seg, x, y, z, c, ry = 0, sx = 1, sz = 1) => {
    const g = new T.ConeGeometry(r, h, seg);
    M.add(g, mtx(x, y + h / 2, z, 0, ry, 0, sx, 1, sz), c); g.dispose();
  };
  const dome = (r, x, y, z, c, seg = 10) => {
    const g = new T.SphereGeometry(r, seg, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    M.add(g, mtx(x, y, z), c); g.dispose();
  };
  /** 박공지붕: w 폭, h 높이, len 용마루 길이(z 방향, ry로 돌림) */
  const gable = (w, h, len, x, y, z, c, ry = 0) => {
    const s = new T.Shape();
    s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: len, bevelEnabled: false });
    g.translate(0, 0, -len / 2);
    M.add(g, mtx(x, y, z, 0, ry), c); g.dispose();
  };

  /** 낮은 언덕: 울퉁불퉁한 반구 (꼭짓점 흔들기 — 같은 자리는 같은 양만큼) */
  const hill = (x, z, r, h, c, seed) => {
    const g = new T.IcosahedronGeometry(1, 2);
    const p = g.attributes.position;
    const n = (a, b, d) => { const v = Math.sin(a * 12.99 + b * 78.23 + d * 37.72 + seed) * 43758.55; return (v - Math.floor(v)) * 2 - 1; };
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      const k = 1 + n(Math.round(vx * 100), Math.round(vy * 100), Math.round(vz * 100)) * 0.14;
      p.setXYZ(i, vx * k, Math.max(vy, -0.1) * k, vz * k);
    }
    M.add(g, mtx(x, LAND_Y - 1, z, 0, seed, 0, r, h, r * 0.8), c); g.dispose();
  };

  /* ═══════════ 땅 (북쪽 공장 땅 · 남쪽 마을 땅) ═══════════ */
  const GRASS = '#8FA36E', GRASS2 = '#86996A', BANK = '#9E9888';
  {
    const step = 4, west = -420;
    // 북쪽: 강둑을 따라가다 부두 끝선에서 북쪽으로 꺾는다
    const north = new T.Shape();
    north.moveTo(west, 420);
    for (let x = west; x <= RIVER.mouthX; x += step) north.lineTo(x, -nb(x));
    north.lineTo(RIVER.mouthX, 132);
    north.lineTo(126, 178); north.lineTo(150, 260); north.lineTo(170, 420);
    north.closePath();
    // 남쪽: 강둑 → 하구 모래사장 → 남쪽으로
    const south = new T.Shape();
    south.moveTo(west, -420);
    for (let x = west; x <= RIVER.mouthX + 4; x += step) south.lineTo(x, -sb(x));
    [[104, -34], [110, -52], [114, -80], [118, -120], [124, -200], [130, -420]].forEach(([x, y]) => south.lineTo(x, y));
    south.closePath();
    for (const s of [north, south]) {
      const g = new T.ExtrudeGeometry(s, { depth: LAND_Y + 3, bevelEnabled: false, curveSegments: 1 });
      g.rotateX(-Math.PI / 2);   // 모양의 y → 월드 -z, 돌출 → 위쪽
      M.add(g, mtx(0, -3, 0), [GRASS, BANK]);
      g.dispose();
    }
  }

  /* ── 강둑 돌 축대(공장 쪽은 콘크리트, 마을 쪽은 돌) ── */
  for (let x = -200; x < RIVER.mouthX; x += 6) {
    const zN = nb(x + 3), zS = sb(x + 3);
    const a = Math.atan2(nb(x + 6) - nb(x), 6), b = Math.atan2(sb(x + 6) - sb(x), 6);
    box(6.2, 0.35, 1.4, x + 3, LAND_Y - 0.05, zN - 0.7, x > -60 ? '#BDB7AA' : '#A9A493', -a);
    box(6.2, 0.3, 1.2, x + 3, LAND_Y - 0.05, zS + 0.6, '#B3AA94', -b);
  }

  /* ═══════════ 길 ═══════════ */
  const ROAD = '#5E6369', WALK = '#C8C0AE', LINE = '#E9E3D2';
  const road = (x1, z1, x2, z2, w, side = 1.6) => {
    roads.push([x1, z1, x2, z2, w]);
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx);
    const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    box(len + side * 2, 0.1, w + side * 2, cx, LAND_Y, cz, WALK, ry);
    box(len, 0.14, w, cx, LAND_Y + 0.02, cz, ROAD, ry);
    for (let t = 4; t < len - 4; t += 9) {
      const px = x1 + (dx * t) / len, pz = z1 + (dz * t) / len;
      box(3.2, 0.16, 0.28, px, LAND_Y + 0.03, pz, LINE, ry);
    }
  };
  // 공장 강변길·공장 안길
  road(-120, -15, 92, -15, 5);
  road(-56, -15, -56, -120, 5);
  road(-56, -48, 92, -48, 4.5);
  // 마을 강변길, 큰길
  road(-180, 36, 100, 36, 6);
  road(-36, 36, -36, 170, 6);
  road(-180, 92, 100, 92, 5);
  road(36, 36, 36, 170, 5);
  // 다리
  {
    const x = -40, z1 = -12.5, z2 = 33, len = z2 - z1, cz = (z1 + z2) / 2;
    box(10, 0.9, len, x, LAND_Y - 0.6, cz, '#C2BCAF');
    box(7, 0.16, len, x, LAND_Y + 0.3, cz, ROAD);
    box(10.4, 0.5, len - 18, x, LAND_Y - 1.1, cz + 2, '#8E8A80');            // 거더
    [-4.7, 4.7].forEach((dx) => {
      solid(x + dx, cz, 0.3, len, 1.5);
      box(0.3, 0.25, len, x + dx, LAND_Y + 1.25, cz, '#7E95A2');
      for (let zz = z1 + 1; zz < z2; zz += 2.5) box(0.18, 1.0, 0.18, x + dx, LAND_Y + 0.3, zz, '#7E95A2');
    });
    for (let zz = z1 + 12; zz < z2 - 8; zz += 12) box(3.2, LAND_Y + 0.6, 2.2, x, -0.6, zz, '#A39D90');
  }
  // 작은 다리: 마을 강변 공원 ↔ 공장 강변길. 가운데에서 위로는 측정소, 아래로는 배수구가 보인다
  {
    const { x, z1, z2 } = FOOTBRIDGE, len = z2 - z1, cz = (z1 + z2) / 2, RAIL = '#4F8486';
    box(4.2, 0.36, len, x, DECK2 - 0.36, cz, '#A88A64');
    for (let zz = z1 + 0.9; zz < z2; zz += 1.8) box(4.22, 0.04, 0.08, x, DECK2, zz, '#8E7352');   // 널빤지 줄눈
    box(3.4, 0.5, len - 10, x, DECK2 - 0.86, cz, '#7E7C76');                                      // 아래 보
    for (const zz of [cz - 6, cz + 6]) box(1.4, DECK2 - 0.36 + 0.6, 1.4, x, -0.6, zz, '#9C978C');   // 물속 기둥
    for (const dx of [-2.1, 2.1]) {
      solid(x + dx, cz, 0.2, len, 1.2, 0, DECK2);
      box(0.16, 0.16, len, x + dx, DECK2 + 1.05, cz, RAIL);
      box(0.1, 0.1, len, x + dx, DECK2 + 0.55, cz, RAIL);
      for (let zz = z1 + 0.5; zz <= z2; zz += 2.2) box(0.14, 1.1, 0.14, x + dx, DECK2, zz, RAIL);
    }
  }

  /* ═══════════ ML 제철 ═══════════ */
  const WALL = '#DAD6CB', WALL2 = '#CEC9BE', ROOF = '#557F94', ROOF2 = '#6A8C9C', RUST = '#8A5240', DARK = '#4E4B48', PIPE = '#A39E92';
  // 공장 부지 바닥
  box(176, 0.08, 104, 8, LAND_Y, -72, '#B9B2A3');
  box(40, 0.09, 60, 78, LAND_Y, -46, '#BDB6A6');
  // 강변 녹지(공장과 강 사이)
  for (let x = -110; x < 40; x += 7 + R(0, 3)) {
    if (Math.abs(x - PLACES.station.x) < 7 || Math.abs(x + 40) < 8 || Math.abs(x - FOOTBRIDGE.x) < 6) continue;
    const zMid = (nb(x) - 1.2 - 10.9) / 2;
    if (nb(x) - 1.2 + 10.9 > 3.2) tree(x, zMid, R(0.8, 1.05));
  }
  // 울타리 (공장 안길 자리는 정문으로 비운다)
  for (const [a, b] of [[-73, -61], [-51, 77]]) { box(b - a, 1.4, 0.2, (a + b) / 2, LAND_Y, -18.5, '#9DA19E'); solid((a + b) / 2, -18.5, b - a, 0.2, 1.4); }
  for (const gx of [-61, -51]) { box(0.7, 2.2, 0.7, gx, LAND_Y, -18.5, '#8C918E'); solid(gx, -18.5, 0.7, 0.7, 2.2); }

  // 압연공장 A (강을 바라보는 긴 건물, 회사 간판)
  const shedA = { x: -6, z: -31, w: 84, d: 22, h: 13 };
  box(shedA.w, shedA.h, shedA.d, shedA.x, LAND_Y, shedA.z, WALL);
  solid(shedA.x, shedA.z, shedA.w + 0.6, shedA.d + 0.8, shedA.h + 4.2);
  gable(shedA.d + 1.2, 4.2, shedA.w + 1.2, shedA.x, LAND_Y + shedA.h, shedA.z, ROOF, Math.PI / 2);
  for (let x = shedA.x - 40; x <= shedA.x + 40; x += 4) box(0.35, shedA.h, 0.25, x, LAND_Y, shedA.z + shedA.d / 2 + 0.12, WALL2);
  for (let x = shedA.x - 34; x <= shedA.x + 34; x += 17) box(6, 1.4, 3, x, LAND_Y + shedA.h + 3.3, shedA.z, ROOF2);
  box(10, 7, 0.3, 24, LAND_Y, shedA.z + shedA.d / 2 + 0.25, '#7F8A8F');       // 큰 셔터
  box(10, 7, 0.3, -34, LAND_Y, shedA.z + shedA.d / 2 + 0.25, '#7F8A8F');
  // 앞벽 배관 두 줄 (간판을 피해 양쪽에) — 보수를 미루면 이음매가 녹슬고 증기가 샌다(변형 '누출')
  const FRONT_PIPE = { y: LAND_Y + 8.3, z: shedA.z + shedA.d / 2 + 0.75, runs: [[-47, -25], [13, 35]] };
  for (const [a, b] of FRONT_PIPE.runs) {
    cyl(0.42, 0.42, b - a, 8, (a + b) / 2, FRONT_PIPE.y, FRONT_PIPE.z, PIPE, 0, 0, Math.PI / 2);
    for (let x = a + 1; x < b; x += 4) box(0.3, 0.3, 0.75, x, FRONT_PIPE.y - 0.15, FRONT_PIPE.z - 0.4, '#8F8B82');          // 받침
    for (let x = a + 3; x < b - 1; x += 8) cyl(0.56, 0.56, 0.3, 8, x, FRONT_PIPE.y, FRONT_PIPE.z, '#8F8B82', 0, 0, Math.PI / 2);   // 이음매
    for (const x of [a, b]) box(0.84, 0.84, 0.75, x, FRONT_PIPE.y - 0.42, FRONT_PIPE.z - 0.4, '#8F8B82');                         // 벽으로 들어가는 곳
  }
  // 압연공장 B
  box(70, 16, 18, -14, LAND_Y, -58, WALL2);
  solid(-14, -58, 70.4, 18.6, 20.6);
  gable(19, 4.6, 71, -14, LAND_Y + 16, -58, ROOF2, Math.PI / 2);
  for (let x = -46; x <= 18; x += 5) box(0.3, 16, 0.25, x, LAND_Y, -48.9, '#C2BDB2');
  // 배관 다리 (z=-44)
  for (let x = -52; x <= 70; x += 8) { box(0.5, 6, 0.5, x, LAND_Y, -44, '#8F8B82'); box(0.5, 0.5, 4, x, LAND_Y + 6, -44, '#8F8B82'); solid(x, -44, 0.5, 0.5, 6); }
  cyl(0.7, 0.7, 124, 8, 9, LAND_Y + 6.8, -45, PIPE, 0, 0, Math.PI / 2);
  cyl(0.5, 0.5, 124, 8, 9, LAND_Y + 6.8, -43.2, '#9A6A4E', 0, 0, Math.PI / 2);

  // 고로 (용광로)
  const F = { x: 50, z: -74 };
  box(20, 8, 20, F.x, LAND_Y, F.z, '#6D6863');
  solid(F.x, F.z, 20, 20, 48);
  cyl(4.6, 6.2, 26, 12, F.x, LAND_Y + 8, F.z, '#5B4B43');
  cyl(6.4, 6.4, 1.2, 12, F.x, LAND_Y + 16, F.z, '#3F3A37');
  box(12, 8, 12, F.x, LAND_Y + 34, F.z, '#8D8F8B');
  box(8, 5, 8, F.x, LAND_Y + 42, F.z, '#7E807C');
  for (let i = 0; i < 4; i++) box(0.4, 34, 0.4, F.x + (i % 2 ? 7 : -7), LAND_Y + 8, F.z + (i < 2 ? 7 : -7), '#6F706C');
  cyl(1.1, 1.1, 18, 8, F.x - 9, LAND_Y + 36, F.z, '#7B6E64', 0, 0, 0.7);
  cyl(1.1, 1.1, 22, 8, F.x - 13, LAND_Y + 22, F.z + 2, '#7B6E64');
  // 열풍로 3기
  for (let i = 0; i < 3; i++) {
    const sx = 30, sz = F.z - 10 + i * 9.5;
    cyl(3.6, 3.8, 28, 12, sx, LAND_Y, sz, '#B4ADA3'); post(sx, sz, 3.8, 31.6);
    dome(3.6, sx, LAND_Y + 28, sz, '#A39C92');
    box(8.5, 0.6, 0.6, sx + 5, LAND_Y + 20, sz, '#7B6E64');
  }
  // 주상(출선) 건물
  box(12, 10, 16, F.x + 16, LAND_Y, F.z, RUST); solid(F.x + 16, F.z, 12, 16, 13.4);
  gable(13, 3.4, 17, F.x + 16, LAND_Y + 10, F.z, '#6E4235');
  // 원료 컨베이어 (원료장 → 고로 꼭대기)
  {
    const x1 = 84, y1 = LAND_Y + 2, z1 = -100, x2 = F.x + 6, y2 = LAND_Y + 40, z2 = F.z - 2;
    const len = Math.hypot(x2 - x1, y2 - y1, z2 - z1);
    const g = new T.BoxGeometry(2.2, 1.8, len);
    const m = new T.Matrix4().lookAt(new T.Vector3(x2, y2, z2), new T.Vector3(x1, y1, z1), new T.Vector3(0, 1, 0));
    m.setPosition((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    M.add(g, m, '#9A968B'); g.dispose();
    for (let t = 0.2; t < 0.95; t += 0.18) {
      const px = x1 + (x2 - x1) * t, py = y1 + (y2 - y1) * t, pz = z1 + (z2 - z1) * t;
      box(0.8, py - LAND_Y, 0.8, px, LAND_Y, pz, '#7D7A72'); solid(px, pz, 0.8, 0.8, py - LAND_Y);
    }
    post(x1, z1, 2.2, 3.4);              // 낮게 내려온 컨베이어 끝 (머리 부딪힘)
  }
  // 코크스 공장 + 굴뚝
  box(34, 9, 8, -18, LAND_Y, -88, DARK); solid(-18, -88, 34, 8, 12);
  for (let x = -32; x <= -4; x += 4) box(0.9, 3, 0.9, x, LAND_Y + 9, -88, '#3A3734');
  box(34, 3, 3, -18, LAND_Y + 9, -93.5, '#5E5A55');
  const stacks = [
    { x: -44, z: -80, h: 58, r: 2.4 },
    { x: -38, z: -98, h: 52, r: 2.2 },
    { x: 38, z: -55, h: 34, r: 1.8 },
  ];
  for (const s of stacks) {
    cyl(s.r * 0.7, s.r, s.h, 10, s.x, LAND_Y, s.z, '#ECE8E0'); post(s.x, s.z, s.r, s.h);
    for (let k = 0; k < 3; k++) cyl(s.r * 0.72 + 0.05, s.r * 0.78 + 0.05, s.h * 0.05, 10, s.x, LAND_Y + s.h * (0.68 + k * 0.1), s.z, '#C5503E');
  }
  // 가스 홀더
  const GH = { x: 6, z: -106 };
  cyl(10, 10, 24, 16, GH.x, LAND_Y, GH.z, '#8EA2AA'); post(GH.x, GH.z, 10.6, 27);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; box(0.6, 24.4, 0.6, GH.x + Math.cos(a) * 10.1, LAND_Y, GH.z + Math.sin(a) * 10.1, '#7D9098'); }
  cyl(4, 10.2, 3, 16, GH.x, LAND_Y + 24, GH.z, '#7F949D');
  // 폐수처리장 (둥근 침전조 두 개) → 배수구
  const tanks = [{ x: 46, z: -28 }, { x: 58, z: -28 }];
  for (const t of tanks) {
    cyl(5.4, 5.4, 2.4, 16, t.x, LAND_Y, t.z, '#B9B4A8'); post(t.x, t.z, 5.4, 2.9);
    cyl(4.8, 4.8, 0.2, 16, t.x, LAND_Y + 2.3, t.z, '#7E8B6A');     // 탁한 물
    box(10.4, 0.25, 0.5, t.x, LAND_Y + 2.6, t.z, '#8A8C88');        // 회전 다리
  }
  box(12, 4, 5, 52, LAND_Y, -38, '#C9C4B6'); gable(6, 1.4, 12.4, 52, LAND_Y + 4, -38, '#7F9AA6', Math.PI / 2);
  solid(52, -38, 12.4, 6, 5.4);
  box(1.4, 1.2, 1.4, PLACES.drain.x, LAND_Y, -20.5, '#9A968C');                  // 배수관 맨홀
  solid(PLACES.drain.x, -20.5, 1.4, 1.4, 1.2);
  // 배수구 (강둑 콘크리트 벽 + 관 입구)
  {
    const d = PLACES.drain;
    box(7, 2.2, 1.6, d.x, -0.4, d.z - 0.2, '#A7A296');
    cyl(1.0, 1.0, 1.6, 10, d.x, 0.9, d.z + 0.6, '#77736B', Math.PI / 2);
    cyl(0.75, 0.75, 1.62, 10, d.x, 0.9, d.z + 0.6, '#2F2C29', Math.PI / 2);
  }
  // 측정소 (강가의 흰 작은 건물, 안테나)
  {
    const s = PLACES.station;
    box(5.2, 3.4, 4, s.x, LAND_Y, s.z, '#EEEDE7'); solid(s.x, s.z, 5.4, 4.2, 3.9);
    box(5.4, 0.5, 4.2, s.x, LAND_Y + 3.4, s.z, '#3F6F8F');
    box(5.24, 0.5, 0.05, s.x, LAND_Y + 1.6, s.z + 2.02, '#3F6F8F');
    box(1.1, 2, 0.08, s.x - 1.2, LAND_Y, s.z + 2.02, '#7B8790');
    box(0.18, 7, 0.18, s.x + 2.1, LAND_Y + 3.4, s.z - 1.4, '#9FA4A6');
    box(1.6, 0.08, 1.0, s.x + 2.1, LAND_Y + 8, s.z - 1.4, '#2D4B66', 0);
    cyl(0.2, 0.2, 3.6, 6, s.x + 0.6, 0.6, s.z + 3.2, '#8F8B82', Math.PI / 2.6);   // 물 뜨는 관
    // 수위 눈금 기둥: 흰 바탕에 빨간 띠, 꼭대기 파란 판
    const gx = s.x - 2.6, gz = nb(s.x - 2.6) + 3.4;
    box(0.5, 6.2, 0.5, gx, -0.6, gz, '#F2EFE8');
    for (let k = 0; k < 5; k++) box(0.54, 0.42, 0.54, gx, 0.2 + k * 1.1, gz, '#C9473A');
    box(1.6, 1.0, 0.12, gx, 5.6, gz, '#2F5F86');
    cyl(0.55, 0.7, 0.9, 8, s.x + 4.5, -0.25, nb(s.x + 4.5) + 6, '#E0583C');                 // 부표
    cyl(0.12, 0.12, 1.2, 6, s.x + 4.5, 0.6, nb(s.x + 4.5) + 6, '#3B3B3B');
  }

  // 본사 (8층 사무동) · 식당
  {
    const x = -78, z = -32, w = 16, d = 14, floors = 8, fh = 3.2;
    box(w, floors * fh, d, x, LAND_Y, z, '#D8D5CD');
    for (let f = 0; f < floors; f++) {
      box(w + 0.1, fh * 0.52, d + 0.1, x, LAND_Y + f * fh + 1.1, z, '#4D6577');
      // 창틀 (불이 켜지면 칸칸이 보인다)
      for (let mx = x - w / 2 + 2; mx < x + w / 2 - 0.5; mx += 2) box(0.2, fh * 0.52, d + 0.42, mx, LAND_Y + f * fh + 1.1, z, '#3A4955');
      for (let mz = z - d / 2 + 2; mz < z + d / 2 - 0.5; mz += 2) box(w + 0.42, fh * 0.52, 0.2, x, LAND_Y + f * fh + 1.1, mz, '#3A4955');
    }
    box(w + 0.6, 0.6, d + 0.6, x, LAND_Y + floors * fh, z, '#6B7880');
    box(5, 2, 4, x + 3, LAND_Y + floors * fh + 0.6, z - 2, '#A3A6A3');
    solid(x, z, w + 0.6, d + 0.6, floors * fh + 2.6);
    // 직원 식당 (본사 서쪽 단층)
    box(12, 4.5, 10, x - 19, LAND_Y, z + 2, '#E3DACB'); gable(11, 2.2, 12.4, x - 19, LAND_Y + 4.5, z + 2, '#9A6B4E', Math.PI / 2);
    box(4, 2.4, 0.1, x - 19, LAND_Y, z + 7.06, '#5B4A3E');
    solid(x - 19, z + 2, 12.4, 11, 6.7);
    // 본사 정문(유리문)과 식당 문 옆 게시판(식단표 몇 장)
    box(4.4, 3, 0.12, x, LAND_Y, z + d / 2 + 0.06, '#33434F'); box(5, 0.35, 1.4, x, LAND_Y + 3, z + d / 2 + 0.7, '#8B969C');
    box(2.6, 1.5, 0.08, x - 14.4, LAND_Y + 1.0, z + 7.04, '#B98E5C');
    box(0.7, 0.95, 0.02, x - 15.2, LAND_Y + 1.25, z + 7.09, '#F1EDE3'); box(0.6, 0.8, 0.02, x - 14.3, LAND_Y + 1.35, z + 7.09, '#EDE6CF');
  }
  // 협력업체 (주황 지붕 작업장 + 작은 사무실 + 울타리)
  {
    const x = -84, z = -66;
    box(24, 8, 14, x, LAND_Y, z, '#D3CDBF');
    gable(15, 3.6, 25, x, LAND_Y + 8, z, '#C27447', Math.PI / 2);
    box(8, 6, 0.3, x + 4, LAND_Y, z + 7.1, '#888E90');
    solid(x, z, 25, 15, 11.6);
    box(8, 4, 6, x - 12, LAND_Y, z + 14, '#E8E1D3'); box(8.6, 0.5, 6.6, x - 12, LAND_Y + 4, z + 14, '#B5683F');
    solid(x - 12, z + 14, 8.6, 6.6, 4.5);
    // 울타리: 남쪽은 정문(x -82 ~ -74)을 비우고 기둥 둘, 서쪽은 막힘
    for (const [a, b] of [[-104, -82], [-74, -68]]) { box(b - a, 1.3, 0.2, (a + b) / 2, LAND_Y, z + 20, '#9DA19E'); solid((a + b) / 2, z + 20, b - a, 0.2, 1.3); }
    for (const gx of [-82, -74]) { box(0.8, 4.6, 0.8, gx, LAND_Y, z + 20, '#C27447'); solid(gx, z + 20, 0.8, 0.8, 4.6); }
    box(9.4, 0.9, 1.0, -78, LAND_Y + 4.2, z + 20, '#C27447');                     // 정문 문틀 (머리 위)
    box(7.2, 0.12, 0.6, -78, LAND_Y + 4.0, z + 20, '#8E4F2F');
    box(0.2, 1.3, 30, x - 20, LAND_Y, z + 5, '#9DA19E'); solid(x - 20, z + 5, 0.2, 30, 1.3);
  }

  /* ═══════════ 출하 부두 ═══════════ */
  const CRANES = [];
  {
    const QX = RIVER.mouthX;
    box(1.2, 0.3, 122, QX - 1.4, LAND_Y, -68, '#D7C468');                       // 안전선
    for (let z = -8; z > -130; z -= 8) cyl(0.35, 0.45, 0.8, 8, QX - 0.8, LAND_Y, z, '#3D3A36');  // 계선주
    // 제품 창고
    box(12, 11, 18, 72, LAND_Y, -33, '#D2CEC3'); gable(13, 3.4, 19, 72, LAND_Y + 11, -33, '#748E99');
    solid(72, -33, 13, 19, 14.4);
    // 코일·철판 더미
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
      cyl(0.95, 0.95, 1.6, 10, 71 + i * 2.1, LAND_Y + 0.95, -57.5 - j * 2.4, '#A9AEB2', 0, 0, Math.PI / 2);
    }
    solid(76.25, -59.9, 12.2, 6.8, 1.9);
    for (let i = 0; i < 4; i++) box(6, 0.4 + (i % 2) * 0.4, 2.4, 86, LAND_Y + i * 0.6, -60 - i * 0.2, i % 2 ? '#7F868B' : '#8D9397');
    for (let i = 0; i < 4; i++) box(6, 0.5, 2.4, 86, LAND_Y + i * 0.55, -66, '#7A8186');
    solid(86, -60.3, 6, 2.8, 2.6); solid(86, -66, 6, 2.4, 2.2);
    // 안벽 크레인 두 대 (바다 쪽 팔·트롤리·배는 변형 묶음 '출하'가 움직인다)
    for (const cz of [-26, -50]) { crane(QX - 7, cz); CRANES.push({ x: QX - 7, z: cz }); }
    // 원료장 (철광석·석탄·석회석 더미)
    const piles = [['#8A5A44', -84], ['#3D3B38', -98], ['#CFC7B6', -112]];
    for (const [c, z] of piles) {
      for (let k = 0; k < 2; k++) { cone(6, 6.5, 4, 72 + k * 14, LAND_Y, z, c, Math.PI / 4, 1.7, 0.9); solid(72 + k * 14, z, 13, 6.6, 6.5, Math.PI / 4); }
    }
    box(2.4, 6, 50, 64, LAND_Y, -98, '#9C998F');   // 원료장 칸막이
    solid(64, -98, 2.4, 50, 6);
  }
  function crane(x, z) {
    const C = '#D8693A', C2 = '#EDE9E1';
    for (const dx of [-6, 6]) for (const dz of [-4.5, 4.5]) { box(1.1, 22, 1.1, x + dx, LAND_Y, z + dz, C); solid(x + dx, z + dz, 1.1, 1.1, 22); }
    for (const dz of [-4.5, 4.5]) box(14, 1.2, 1.1, x, LAND_Y + 21, z + dz, C);
    for (const dx of [-6, 6]) box(1.1, 1.2, 10, x + dx, LAND_Y + 8, z, C);
    // 뒤쪽 팔(고정). 바다 쪽 팔은 경첩(x+6)에 달려 따로 움직인다
    box(16, 1.6, 2.6, x - 2, LAND_Y + 25, z, C);
    box(1.4, 1.4, 3.4, x + 6, LAND_Y + 25.1, z, '#9C4F2E');   // 경첩
    box(5, 3, 4.2, x - 4, LAND_Y + 22.2, z, C2);            // 기계실
    // 꼭대기 A자 틀과 뒤쪽 지지 줄 (앞쪽 줄은 팔을 따라 움직인다)
    box(1, 9, 1, x - 2, LAND_Y + 22, z, C);
    rod(x - 9, LAND_Y + 26, z, x - 2, LAND_Y + 31, z, 0.25, '#555555');
  }
  /** 두 점을 잇는 가는 막대 (줄·철근) */
  function rod(x1, y1, z1, x2, y2, z2, t, c) {
    const len = Math.hypot(x2 - x1, y2 - y1, z2 - z1);
    const m = new T.Matrix4().lookAt(new T.Vector3(x2, y2, z2), new T.Vector3(x1, y1, z1), new T.Vector3(0, 1, 0));
    m.multiply(new T.Matrix4().makeScale(t, t, len));
    m.setPosition((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    M.add(UBOX, m, c);
  }
  // 방파제와 빨간 등대 (남쪽 하구)
  {
    for (let i = 0; i < 12; i++) box(6.4, 2.2, 5, 110 + i * 5.6, -0.6, 44 - i * 1.4, i % 2 ? '#B9B3A6' : '#C4BEB1', 0.25);
    const lx = 176, lz = 28.6;
    cyl(1.9, 2.4, 1.2, 10, lx, 1.6, lz, '#E9E5DC');
    cyl(1.3, 1.7, 9, 10, lx, 2.8, lz, '#D2463A');
    cyl(1.45, 1.45, 0.4, 10, lx, 11.8, lz, '#EEEAE2');
    cyl(0.9, 0.9, 1.6, 8, lx, 12.2, lz, '#F4EAC8');
    cone(1.2, 1.4, 10, lx, 13.8, lz, '#D2463A');
  }

  /** 정박한 화물선 — 부두가 한산해지면 바다로 나간다(변형 묶음 '출하') */
  function buildShip() {
    const x = 104, z = -40, L = 54, B = 12;
    const s = new T.Shape();
    s.moveTo(-B / 2, -L / 2); s.lineTo(B / 2, -L / 2); s.lineTo(B / 2, L / 2 - 8);
    s.quadraticCurveTo(B / 2, L / 2 - 2, 0, L / 2 + 1); s.quadraticCurveTo(-B / 2, L / 2 - 2, -B / 2, L / 2 - 8); s.closePath();
    const hull = new T.ExtrudeGeometry(s, { depth: 4.6, bevelEnabled: false, curveSegments: 4 });
    hull.rotateX(-Math.PI / 2);
    M.add(hull, mtx(x, -1.2, z, 0, Math.PI), ['#2F3D4C', '#2F3D4C']); hull.dispose();
    box(B - 0.4, 0.4, 2, x, 2.6, z - L / 2 + 1.4, '#8E3B2E');
    const deck = new T.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 4 });
    deck.rotateX(-Math.PI / 2);
    M.add(deck, mtx(x, 3.4, z, 0, Math.PI, 0, 0.94, 1, 0.97), '#7E8579'); deck.dispose();
    for (let i = 0; i < 4; i++) box(8.4, 1.1, 7, x, 3.7, z - 10 + i * 8.6, '#9E4B36');   // 화물창 덮개
    for (let i = 0; i < 5; i++) cyl(0.9, 0.9, 1.5, 10, x - 2.5 + (i % 3) * 2.5, 5.7, z + 9 + Math.floor(i / 3) * 2.2, '#A9AEB2', 0, 0, Math.PI / 2);
    // 선미 거주구·굴뚝
    const sz = z - L / 2 + 6;
    box(B - 1, 3, 7, x, 3.7, sz, '#EEEBE4');
    box(B - 2.4, 3, 6, x, 6.7, sz, '#EEEBE4');
    box(B - 2.2, 0.9, 6.1, x, 8.4, sz + 0.05, '#2E3C48');
    box(B - 3.6, 2.4, 5, x, 9.7, sz, '#EEEBE4');
    box(B + 1.4, 0.4, 2.2, x, 11.9, sz + 1, '#EEEBE4');
    box(2.4, 4, 2.6, x, 12, sz - 1.4, '#D8693A');
    box(2.5, 0.8, 2.7, x, 15.2, sz - 1.4, '#2B2B2B');
  }

  /* ═══════════ ENK 마을 (남쪽 마을) ═══════════ */
  // 강변 공원 산책로·벤치·나무
  for (let x = -170; x < RIVER.mouthX; x += 6) {
    const z = sb(x) + 4.2, a = Math.atan2(sb(x + 6) - sb(x), 6);
    box(6.3, 0.1, 2.6, x + 3, LAND_Y, z, '#D3C7AC', -a);
  }
  for (let x = -168; x < 92; x += 8 + R(0, 4)) {
    if (Math.abs(x + 40) < 8 || Math.abs(x - FOOTBRIDGE.x) < 6) continue;
    const zMin = sb(x) + 7.5, zMax = 29.5;
    if (zMax - zMin < 0.5) continue;
    tree(x, R(zMin, zMax), R(0.9, 1.25));
  }
  // 광장 + 전광판
  const PLAZA = { x: 8, z: 58 };
  box(26, 0.12, 20, PLAZA.x, LAND_Y, PLAZA.z, '#D6CCB8');
  for (let i = -2; i <= 2; i++) box(26, 0.13, 0.25, PLAZA.x, LAND_Y, PLAZA.z + i * 4, '#C5BAA4');
  cyl(3, 3.2, 0.7, 14, PLAZA.x, LAND_Y, PLAZA.z + 2, '#B8AE99'); post(PLAZA.x, PLAZA.z + 2, 3.2, 0.7);   // 분수 턱 (뛰어 올라설 수 있음)
  cyl(2.4, 2.4, 0.2, 14, PLAZA.x, LAND_Y + 0.6, PLAZA.z + 2, '#7FB6C6');
  for (const dx of [-10, 10]) for (const dz of [-6, 6]) tree(PLAZA.x + dx, PLAZA.z + dz, 0.95);
  box(0.7, 6, 0.7, PLAZA.x - 4, LAND_Y, PLAZA.z - 8, '#4A4A4A'); solid(PLAZA.x - 4, PLAZA.z - 8, 0.7, 0.8, 6);
  box(0.7, 6, 0.7, PLAZA.x + 4, LAND_Y, PLAZA.z - 8, '#4A4A4A'); solid(PLAZA.x + 4, PLAZA.z - 8, 0.7, 0.8, 6);
  box(10, 5.4, 0.8, PLAZA.x, LAND_Y + 5, PLAZA.z - 8, '#2D2F31');
  // 광장 게시판 (서쪽, 광장을 바라봄) — 평소엔 동네 알림 몇 장
  const BOARD = { x: PLAZA.x - 11.4, z: PLAZA.z - 1.5 };
  for (const dz of [-1.9, 1.9]) { box(0.22, 2.9, 0.22, BOARD.x, LAND_Y, BOARD.z + dz, '#5A4A3A'); }
  box(0.14, 1.8, 3.6, BOARD.x + 0.1, LAND_Y + 1.0, BOARD.z, '#B98E5C'); box(0.3, 0.2, 4.1, BOARD.x + 0.1, LAND_Y + 2.85, BOARD.z, '#5A4A3A');
  solid(BOARD.x, BOARD.z, 0.5, 4.1, 2.9);
  [['#F1EDE3', -1.1, 1.6, 0.7, 0.9], ['#E9D9A6', 0.1, 1.75, 0.6, 0.6], ['#DCE6EA', 1.05, 1.45, 0.75, 0.95], ['#F1EDE3', 0.0, 1.15, 0.5, 0.5]]
    .forEach(([c, dz, y, w, h]) => box(0.02, h, w, BOARD.x + 0.19, LAND_Y + y - h / 2, BOARD.z + dz, c));

  // 아파트 단지 (남서쪽)
  const APTS = [[-134, 118], [-108, 126], [-152, 104], [-82, 132]];      // 걷는 범위 밖 남서쪽 배경
  for (const [x, z] of APTS) apartment(x, z, 12 + Math.floor(R(0, 4)));
  function apartment(x, z, floors) {
    const w = 22, d = 8, fh = 2.9, h = floors * fh;
    box(w, h, d, x, LAND_Y, z, '#ECE9E2'); solid(x, z, w + 0.2, d + 0.6, h + 3.6);
    for (let f = 1; f < floors; f++) box(w - 0.6, 0.35, d + 0.5, x, LAND_Y + f * fh, z, '#C9C6BE');
    box(w - 1, h - 1.5, 0.08, x, LAND_Y + 1, z + d / 2 + 0.26, '#A8B4BC');
    box(w + 0.2, 1.2, d + 0.2, x, LAND_Y + h, z, '#7E9DB0');
    box(5, 2.4, 4, x - 5, LAND_Y + h + 1.2, z, '#D9D6CF');
  }
  // 주택 (박공지붕) — 강변길과 큰길 사이 블록
  const HOUSE_W = ['#F0E7D8', '#E8DCC8', '#F2EEE6', '#E6D3BC', '#DDE2DC'];
  const HOUSE_R = ['#B3533F', '#5A7189', '#6A8460', '#C17C4C', '#8C5A4A', '#4F6475'];
  const blocks = [
    { x1: -112, x2: -44, z1: 44, z2: 86 }, { x1: -28, x2: 30, z1: 52, z2: 86 }, { x1: 42, x2: 92, z1: 52, z2: 86 },
    // 큰길 남쪽 한 줄 — 걷는 범위의 끝이 집 담장으로 보이게
    { x1: -112, x2: -44, z1: 98, z2: 114 }, { x1: -28, x2: 30, z1: 98, z2: 114 }, { x1: 42, x2: 100, z1: 98, z2: 114 },
  ];
  for (const b of blocks) {
    for (let x = b.x1 + 5; x < b.x2 - 3; x += 10 + R(0, 2)) for (let z = b.z1 + 5; z < b.z2 - 3; z += 11 + R(0, 2)) {
      if (Math.abs(x - PLAZA.x) < 18 && Math.abs(z - PLAZA.z) < 15) continue;
      if (R() < 0.12) { tree(x, z, R(0.9, 1.2)); continue; }
      house(x + R(-1, 1), z + R(-1, 1), R() < 0.5 ? 0 : Math.PI / 2);
    }
  }
  function house(x, z, ry) {
    const w = R(5.5, 7.5), d = R(5, 6.5), h = R(3.2, 5.8);
    const wall = HOUSE_W[Math.floor(R(0, HOUSE_W.length))], roof = HOUSE_R[Math.floor(R(0, HOUSE_R.length))];
    box(w, h, d, x, LAND_Y, z, wall, ry); solid(x, z, w + 0.3, d + 0.3, h + 2, ry);
    if (R() < 0.7) gable(d + 0.8, R(1.6, 2.6), w + 0.8, x, LAND_Y + h, z, roof, ry + Math.PI / 2);
    else box(w + 0.3, 0.5, d + 0.3, x, LAND_Y + h, z, roof, ry);
    const fx = Math.sin(ry), fz = Math.cos(ry), rx = Math.cos(ry), rz = -Math.sin(ry);
    const fd = d / 2 + 0.06;
    box(1, 1.8, 0.1, x + fx * fd - rx * w * 0.22, LAND_Y, z + fz * fd - rz * w * 0.22, '#5B4A3E', ry);
    box(1.5, 1.1, 0.1, x + fx * fd + rx * w * 0.2, LAND_Y + 1.2, z + fz * fd + rz * w * 0.2, '#4C6170', ry);
    if (h > 4.4) box(w * 0.6, 0.9, 0.1, x + fx * fd, LAND_Y + h - 1.6, z + fz * fd, '#4C6170', ry);
  }
  // 강변 마을 쪽 작은 상가 줄
  for (let x = -24; x < 92; x += 9) if (Math.abs(x - PLAZA.x) > 16) {
    const h = R(5, 8);
    box(8, h, 6, x, LAND_Y, 46.5, HOUSE_W[Math.floor(R(0, 5))]); solid(x, 46.5, 8, 6.2, h);
    box(6.6, 2.1, 0.1, x, LAND_Y + 0.3, 43.45, '#4C6170');
    box(8.2, 0.4, 1.4, x, LAND_Y + 2.6, 43, HOUSE_R[Math.floor(R(0, 6))]);
    if (h > 6) box(6.6, 1, 0.1, x, LAND_Y + h - 2, 43.45, '#5B6F7D');
  }

  /* ═══════════ 멀리 산 (북·서·남) ═══════════ */
  const hills = [
    [-70, -290, 150, 40, '#7F9A70'], [70, -300, 160, 48, '#7C966D'], [-200, -230, 130, 36, '#839D72'],
    [-290, -80, 130, 42, '#7F9A70'], [-280, 90, 110, 32, '#86A075'], [190, -260, 110, 30, '#819B70'],
    [-120, -190, 80, 20, '#88A276'], [-40, 290, 140, 30, '#86A075'], [-210, 260, 120, 34, '#7F9A70'],
    [-10, -200, 70, 14, '#8BA578'], [120, -220, 70, 16, '#88A276'],
    // 먼 능선 (지평선의 빈 땅을 가린다)
    [-330, -330, 170, 52, '#8EA486'], [-150, -360, 170, 58, '#8CA384'], [30, -380, 180, 62, '#8AA182'],
    [200, -350, 150, 50, '#8EA486'], [300, -250, 120, 38, '#90A688'], [-380, -180, 150, 48, '#8EA486'],
  ];
  hills.forEach(([x, z, r, h, c], i) => hill(x, z, r, h, c, i * 7.3));
  // 산기슭 소나무
  for (let i = 0; i < 220; i++) {
    const a = R(0, Math.PI * 2), hl = hills[Math.floor(R(0, hills.length))];
    const k = R(0.2, 0.8), rr = k * hl[2];
    const x = hl[0] + Math.cos(a) * rr, z = hl[1] + Math.sin(a) * rr * 0.8;
    const y = LAND_Y - 1 + hl[3] * Math.sqrt(1 - k * k) * 0.86;
    if (z > -130 && z < 180 && x > -170) continue;
    cone(2.4, 7, 6, x, y - 1, z, R() < 0.5 ? '#4D7450' : '#5B8257');
  }
  // 마을 남쪽 끝 나무
  for (let i = 0; i < 80; i++) {                    // 남쪽·서쪽 배경 숲 (빈 땅을 가린다)
    const x = R(-178, 100), z = R(104, 176), s = R(0.9, 1.4);
    if (z < 116 && x > -120) continue;
    if (Math.abs(x + 36) < 6 || Math.abs(x - 36) < 5) continue;                 // 남쪽으로 이어지는 길 위는 비움
    if (APTS.some(([ax, az]) => Math.abs(x - ax) < 13 && Math.abs(z - az) < 6)) continue;
    tree(x, z, s);
  }
  for (let i = 0; i < 36; i++) {
    const x = R(-178, -122), z = R(42, 104), s = R(0.9, 1.4);
    if (Math.abs(z - 92) < 5 || APTS.some(([ax, az]) => Math.abs(x - ax) < 13 && Math.abs(z - az) < 6)) continue;
    tree(x, z, s);
  }
  for (let i = 0; i < 26; i++) {                    // 공장 서쪽 끝 숲
    const x = R(-150, -112), z = R(-112, -20);
    tree(x, z, R(1, 1.4));
  }

  /* ═══════════ 사람·차 (정지) ═══════════ */
  // 남쪽 강가: 강을 바라보는 주민들, 낚시꾼
  const dz = PLACES.drain;
  person(dz.x + 4, sb(dz.x + 4) + 3.2, Math.PI, { shirt: '#C9603D', pants: '#3A3F4A' });
  person(dz.x + 5.8, sb(dz.x + 6) + 3.6, Math.PI * 0.92, { shirt: '#EAE4D6', pants: '#56606E', hair: '#5A4636' }, true);
  person(-10, sb(-10) + 4, 0.5, { shirt: '#6A8B5E' });
  person(-62, sb(-62) + 4.4, -1.2, { shirt: '#B5853F' });
  person(PLAZA.x + 3, PLAZA.z + 4, 2.2, { shirt: '#4F6C8E' });
  person(PLAZA.x - 4, PLAZA.z - 1, 0.6, { shirt: '#B6503E' }, true);
  person(-60, -13, 1.57, { shirt: '#E3E0D8', hat: '#E7C43C' });
  person(PLACES.station.x + 2.4, PLACES.station.z + 2.6, 0.3, { shirt: '#E3E0D8', hat: '#F2F0EA' });
  const CAR = ['#C9503F', '#E9E6DE', '#3E5B7A', '#9AA0A4', '#2F3236', '#D9B04A'];
  const cars = [[-140, 34.5, 0], [-90, 37.5, Math.PI], [-10, 34.5, 0], [60, 37.5, Math.PI], [-36, 70, Math.PI / 2], [36, 120, -Math.PI / 2], [-100, 90.6, 0], [20, 93.4, Math.PI], [-20, -13.8, 0], [40, -16.2, Math.PI], [10, -46.8, 0]];
  for (const [x, z, ry] of cars) car(x, z, ry, CAR[Math.floor(R(0, CAR.length))]);
  // 공장 트럭
  truck(-56, -74, Math.PI / 2);

  function tree(x, z, s = 1) {
    const leaf = new T.DodecahedronGeometry(1.25 * s);
    box(0.45 * s, 1.5 * s, 0.45 * s, x, LAND_Y, z, '#7A5638'); post(x, z, 0.5 * s, 3.8 * s);
    const c = ['#4F8F4E', '#5A9B57', '#477F45', '#6BA35E'][Math.floor(R(0, 4))];
    M.add(leaf, mtx(x, LAND_Y + 2.5 * s, z, R(0, 3), R(0, 3), R(0, 3), 1, R(0.85, 1.1), 1), c); leaf.dispose();
  }
  /** 사람 (서 있음). o: 색 · hat · s 크기(아이 0.7) · armL/armR: 'down' 'up'(손 흔듦·팔 듦) 'head'(안전모를 고쳐 씀) 'fwd'(앞으로 뻗음) · bag 가방 색 */
  function person(x, z, ry, o = {}, long = false) {
    const c = Object.assign({ skin: '#F0C9A0', hair: '#2B2118', shirt: '#4E7AD4', pants: '#34405A', shoes: '#222222' }, o);
    const k = o.s || 1;
    const fx = Math.sin(ry), fz = Math.cos(ry), rx = Math.cos(ry), rz = -Math.sin(ry);
    post(x, z, 0.45 * k, 2.3 * k);
    const P = (w, h, d, ox, oy, oz, col) => box(w * k, h * k, d * k, x + (rx * ox + fx * oz) * k, LAND_Y + oy * k, z + (rz * ox + fz * oz) * k, col, ry);
    P(0.24, 0.8, 0.26, -0.15, 0.1, 0, c.pants); P(0.24, 0.8, 0.26, 0.15, 0.1, 0, c.pants);
    P(0.26, 0.14, 0.34, -0.15, 0, 0.04, c.shoes); P(0.26, 0.14, 0.34, 0.15, 0, 0.04, c.shoes);
    P(0.62, 0.74, 0.36, 0, 0.9, 0, c.shirt);
    for (const [side, mode] of [[-1, o.armL || 'down'], [1, o.armR || 'down']]) {
      if (mode === 'up') { P(0.18, 0.66, 0.2, side * 0.4, 1.6, 0, c.shirt); P(0.16, 0.18, 0.18, side * 0.4, 2.26, 0, c.skin); }
      else if (mode === 'head') { P(0.18, 0.5, 0.2, side * 0.38, 1.56, 0.06, c.shirt); P(0.16, 0.16, 0.18, side * 0.34, 2.04, 0.06, c.skin); }
      else if (mode === 'fwd') { P(0.18, 0.2, 0.62, side * 0.36, 1.38, 0.3, c.shirt); P(0.16, 0.16, 0.16, side * 0.3, 1.4, 0.66, c.skin); }
      else P(0.18, 0.62, 0.2, side * 0.4, 1.0, 0, c.shirt);
    }
    P(0.5, 0.5, 0.46, 0, 1.7, 0, c.skin);
    P(0.54, 0.16, 0.5, 0, 2.12, -0.01, c.hair);
    P(0.54, 0.34, 0.12, 0, 1.86, -0.2, c.hair);
    if (long) P(0.54, 0.5, 0.14, 0, 1.6, -0.22, c.hair);
    if (o.hat) P(0.56, 0.2, 0.54, 0, 2.18, 0, o.hat);
    if (o.bag && (o.armR || 'down') === 'down') P(0.14, 0.42, 0.52, 0.56, 0.62, 0, o.bag);
  }
  function car(x, z, ry, col) {
    box(3.6, 1.1, 1.8, x, LAND_Y + 0.3, z, col, ry); solid(x, z, 3.6, 1.8, 2.2, ry);
    box(2.0, 0.8, 1.6, x - Math.cos(ry) * 0.2, LAND_Y + 1.4, z + Math.sin(ry) * 0.2, '#3A4650', ry);
  }
  function truck(x, z, ry) {
    const fx = Math.cos(ry), fz = -Math.sin(ry);
    solid(x + fx * 0.3, z + fz * 0.3, 9, 2.4, 4.5, ry);
    box(6, 2.6, 2.4, x - fx * 1.2, LAND_Y + 0.6, z - fz * 1.2, '#2F5C7A', ry);
    box(2, 2.4, 2.4, x + fx * 3, LAND_Y + 0.6, z + fz * 3, '#E5E1D8', ry);
    cyl(0.9, 0.9, 1.6, 10, x - fx * 1.4, LAND_Y + 3.6, z - fz * 1.4, '#A9AEB2', 0, ry, Math.PI / 2);
  }

  /* ═══════════════════════════════════════════════════════════════
     마을 변형 (ch1.mjs WORLD_LAYERS) — 결정에 따라 켜고 끄는 묶음
     · 묶음마다 메시를 따로 합친다(켜진 것만 그린다). k(0~1)가 켜진 정도
     · 기본 움직임: 땅에서 솟아오르고(크레인이 선다) 가라앉는다. 현수막처럼 위를 축으로 펼쳐지는 조각도 있다
     · 강물 색·배수구 물빛·굴뚝 연기 색·크레인 팔·배는 따로 움직인다
     ═══════════════════════════════════════════════════════════════ */
  const FEAT = {};
  const featMat = new T.MeshLambertMaterial({ vertexColors: true });
  const signQueue = [];                 // 글꼴을 받은 뒤(addSigns)에 만드는 글씨판
  function feature(name, build, o = {}) {
    const F = { name, group: new T.Group(), k: 0, want: 0, wait: 0, dur: o.dur || 1.5, apply: o.apply || null, pieces: [], cur: null };
    F.group.name = 'feat:' + name;
    /** 따로 솟는 조각: pivot 높이를 축으로 위아래로 펼쳐진다. delay(0~0.6)만큼 늦게 시작 */
    F.piece = (pivot, fn, delay = 0) => {
      const mg = new Merger(), holder = new T.Group();
      holder.position.y = pivot; holder.userData = { pivot, delay };
      const m0 = M, h0 = F.cur;
      M = mg; F.cur = holder; fn(); M = m0; F.cur = h0;
      if (mg.pos.length) { const mesh = mg.build(featMat); mesh.position.y = -pivot; holder.add(mesh); }
      F.group.add(holder); F.pieces.push(holder);
      return holder;
    };
    /** 글씨판: 지금 조각에 붙는다. draw(g, w, h)는 글꼴을 받은 뒤 불린다 */
    F.text = (w, h, x, y, z, ry, px, draw, basic = false) => {
      signQueue.push({ holder: F.cur, w, h, x, y, z, ry, px, draw, basic });
    };
    const f0 = FEAT_CUR; FEAT_CUR = F;
    F.piece(0, () => build(F));
    FEAT_CUR = f0;
    F.group.visible = false;
    scene.add(F.group);
    FEAT[name] = F;
    return F;
  }
  const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  function riseApply(F) {
    for (const h of F.pieces) {
      const d = h.userData.delay || 0;
      h.scale.y = Math.max(0.001, ease((F.k - d) / (1 - d)));
    }
    F.group.visible = F.k > 0.002;
  }

  /* ── 해솔강 ── */
  const dr = PLACES.drain;
  /** 남쪽 둑 낚시꾼: 낚싯대·양동이·접이의자 */
  function fisher(x, o) {
    const z = sb(x) + 2.6;
    person(x, z, Math.PI * 1.02, Object.assign({ armL: 'fwd', armR: 'fwd' }, o));
    rod(x + 0.1, LAND_Y + 1.42, z - 0.6, x + 0.5, LAND_Y + 3.4, sb(x) - 3.2, 0.07, '#3D3226');
    rod(x + 0.5, LAND_Y + 3.4, sb(x) - 3.2, x + 0.5, 0.35, sb(x) - 3.2, 0.025, '#E8E4D8');
    cyl(0.26, 0.22, 0.46, 8, x + 0.9, LAND_Y, z + 0.4, '#3F6F8F'); post(x + 0.9, z + 0.4, 0.3, 0.46);
    box(0.5, 0.42, 0.42, x - 0.85, LAND_Y, z + 0.5, '#5B6A3E');
  }
  feature('fisherA', () => fisher(PLACES.station.x + 6, { shirt: '#3E6A84', pants: '#2F3540', hat: '#E2C66B' }));
  feature('fisherB', () => fisher(dr.x - 10, { shirt: '#B8643A', pants: '#3A3F4A', hat: '#4A5A44' }));
  feature('fisherC', () => { fisher(dr.x + 12, { shirt: '#5E7D4E', pants: '#34405A' }); fisher(dr.x + 15.5, { shirt: '#D9D2C2', pants: '#4A4A52', hat: '#3E6A84' }); });
  feature('ducks', () => {
    const at = [[-6, 3.5, 0.4], [-4.4, 4.6, 1.2], [-2.6, 2.8, -0.3], [3.5, 6.2, 2.4], [5.2, 5.2, 2.9], [9, 3, 0.9]];
    for (const [dx, dz, ry] of at) {
      const x = PLACES.station.x + dx, z = nb(x) + dz + 2;
      const fx = Math.sin(ry), fz = Math.cos(ry);
      box(0.52, 0.34, 0.86, x, 0.36, z, '#8A7556', ry);
      box(0.3, 0.3, 0.3, x + fx * 0.42, 0.62, z + fz * 0.42, '#2F6B47', ry);
      box(0.14, 0.08, 0.2, x + fx * 0.62, 0.66, z + fz * 0.62, '#E0A23A', ry);
      box(0.3, 0.1, 0.24, x - fx * 0.46, 0.56, z - fz * 0.46, '#4B4236', ry);
    }
  });
  /** 기름 무지개 얼룩 그림 (가장자리는 투명) */
  function sheenTexture(seed, blobs, w = 512, h = 256, o = {}) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    const r = rng(seed);
    const base = o.base ?? 0.42, ring = o.ring ?? 0.2, size = o.size ?? [0.1, 0.22], flat = o.flat ?? [0.35, 0.6];
    for (let i = 0; i < blobs; i++) {
      const x = r(0.14, 0.86) * w, y = r(0.25, 0.75) * h, rx = r(size[0], size[1]) * w, ry2 = Math.min(rx * r(flat[0], flat[1]), h * 0.42);
      g.save(); g.translate(x, y); g.rotate(r(-0.2, 0.2));
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
      gr.addColorStop(0, `rgba(26,24,30,${base})`); gr.addColorStop(0.75, `rgba(26,24,30,${base * 0.8})`); gr.addColorStop(1, 'rgba(26,24,30,0)');
      g.scale(1, ry2 / rx); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill(); g.scale(1, rx / ry2);
      const hue0 = r(0, 360);
      for (let k = 0; k < 7; k++) {
        const t = 0.9 - k * 0.12;
        g.strokeStyle = `hsla(${(hue0 + k * 52) % 360}, 70%, 60%, ${ring})`;
        g.lineWidth = Math.max(2, rx * 0.05);
        g.beginPath(); g.ellipse(r(-4, 4), r(-2, 2), rx * t, ry2 * t, 0, 0, Math.PI * 2); g.stroke();
      }
      g.restore();
    }
    const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding;
    return tex;
  }
  /** 강 북쪽 둑을 따라 하류로 이어지는 띠 (x0→x1, 폭 w0→w1) */
  function bandGeo(x0, x1, w0, w1, y, off = 0.2) {
    const seg = 40, pos = [], uv = [], idx = [];
    for (let i = 0; i <= seg; i++) {
      const u = i / seg, x = x0 + (x1 - x0) * u;
      const zTop = (x < RIVER.mouthX ? nb(x) : nb(RIVER.mouthX) - (x - RIVER.mouthX) * 0.1) + off;
      const width = w0 + Math.sqrt(u) * (w1 - w0);
      pos.push(x, y, zTop, x, y, zTop + width);
      uv.push(u, 1, u, 0);
      if (i < seg) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    return geo;
  }
  feature('oilspot', (F) => {
    const m = new T.Mesh(new T.PlaneGeometry(15, 6.5), new T.MeshBasicMaterial({ map: sheenTexture(5, 4, 512, 256, { base: 0.62, ring: 0.34, size: [0.16, 0.3], flat: [0.5, 0.7] }), transparent: true, depthWrite: false, fog: true }));
    m.rotation.x = -Math.PI / 2; m.position.set(dr.x + 6.5, 0.42, dr.z + 3.6); m.renderOrder = 3;
    F.cur.add(m);
  });
  feature('slick', (F) => {
    const tex = sheenTexture(8, 18, 1024, 128, { base: 0.46, ring: 0.06, size: [0.05, 0.1], flat: [0.3, 0.45] });
    const m = new T.Mesh(bandGeo(dr.x - 2, 150, 3, 12, 0.4, 0.6), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: true }));
    m.renderOrder = 3;
    F.cur.add(m);
  });
  feature('deadfish', () => {
    const fish = (x, y, z, ry) => {
      box(0.95, 0.16, 0.3, x, y, z, '#AEB4AF', ry);
      box(0.8, 0.08, 0.24, x, y + 0.16, z, '#ECEAE1', ry);
      box(0.26, 0.2, 0.06, x + Math.cos(ry) * 0.56, y + 0.02, z - Math.sin(ry) * 0.56, '#8E958F', ry);
    };
    const r = rng(41);
    for (let i = 0; i < 16; i++) { const x = dr.x + r(1, 30), z = nb(x) + r(1.2, 9); fish(x, 0.36, z, r(0, 3)); }
    for (let i = 0; i < 5; i++) { const x = dr.x + r(-12, 4), z = sb(x) - 0.2 + r(0, 0.5); fish(x, LAND_Y - 0.06, z, r(0, 3)); }
  });
  feature('deadsign', (F) => {
    const x = dr.x - 5, z = sb(dr.x - 5) + 2.1;
    box(0.16, 2.3, 0.16, x - 0.6, LAND_Y, z, '#6B5238'); box(0.16, 2.3, 0.16, x + 0.6, LAND_Y, z, '#6B5238');
    box(1.9, 1.1, 0.08, x, LAND_Y + 1.15, z, '#E9E2CF', 0.05);
    post(x, z, 0.5, 2.3);
    F.text(1.82, 1.02, x, LAND_Y + 1.7, z + 0.06, 0.05, [512, 288], (g, w, h) => {
      g.fillStyle = '#E9E2CF'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#B33A2B'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.save(); g.translate(w / 2, h / 2); g.rotate(-0.04);
      fitText(g, WORLD_SIGNS.deadFish, w * 0.88, 104, '700', '"Noto Sans KR"');
      g.fillText(WORLD_SIGNS.deadFish, 0, 4); g.restore();
      g.strokeStyle = '#B33A2B'; g.lineWidth = 5; g.strokeRect(14, 14, w - 28, h - 28);
    });
  });

  /* ── 공장: 누출(녹·증기·검은 연기) · 연구동 공사(타워 크레인·안내판) ── */
  const LEAKS = [];
  feature('leak', () => {
    const RUSTC = '#8C4A2C', STAIN = '#86583E';
    for (const x of [-44, -36, 24, 32]) {
      cyl(0.5, 0.5, 1.9, 8, x, FRONT_PIPE.y, FRONT_PIPE.z, RUSTC, 0, 0, Math.PI / 2);
      box(0.55, 3.6, 0.03, x + 0.2, FRONT_PIPE.y - 4, shedA.z + shedA.d / 2 + 0.03, STAIN);
    }
    for (const x of [-30, 6, 40]) cyl(0.78, 0.78, 2.4, 8, x, LAND_Y + 6.8, -45, RUSTC, 0, 0, Math.PI / 2);
    LEAKS.push(
      { x: -36, y: FRONT_PIPE.y + 0.3, z: FRONT_PIPE.z + 0.2, s: 0.55, rise: 5, drift: 2.2 },
      { x: 24, y: FRONT_PIPE.y + 0.3, z: FRONT_PIPE.z + 0.2, s: 0.55, rise: 5, drift: 2.2 },
      { x: -30, y: LAND_Y + 7.4, z: -45, s: 1.3, rise: 20, drift: 7 },
      { x: 6, y: LAND_Y + 7.4, z: -45, s: 1.3, rise: 20, drift: 7 },
      { x: 40, y: LAND_Y + 7.4, z: -45, s: 1.2, rise: 18, drift: 6 },
    );
  });
  // 연구동 공사장: 고로 앞 빈 마당(안길 북쪽). 공장 강변 앞에서도 크레인과 짓는 건물 윗부분이 보인다
  const LAB = { x0: 42, x1: 68, z0: -63, z1: -52, gate: [49.5, 55.5] };
  feature('lab', (F) => {
    const HO = '#E4E5E0', BAND = '#5C8A6A', CON = '#BDB8AE', COL = '#A7A298', Y = '#E0B23A';
    box(LAB.x1 - LAB.x0, 0.05, LAB.z1 - LAB.z0, (LAB.x0 + LAB.x1) / 2, LAND_Y + 0.1, (LAB.z0 + LAB.z1) / 2, '#ABA493');
    // 가림막 (남쪽 안길 쪽에 출입구)
    const wall = (x1, z1, x2, z2) => {
      const len = Math.hypot(x2 - x1, z2 - z1), ry = Math.atan2(-(z2 - z1), x2 - x1);
      box(len, 2.4, 0.16, (x1 + x2) / 2, LAND_Y, (z1 + z2) / 2, HO, ry);
      box(len, 0.36, 0.18, (x1 + x2) / 2, LAND_Y + 2.04, (z1 + z2) / 2, BAND, ry);
      solid((x1 + x2) / 2, (z1 + z2) / 2, len, 0.3, 2.4, ry);
    };
    wall(LAB.x0, LAB.z0, LAB.x1, LAB.z0); wall(LAB.x0, LAB.z0, LAB.x0, LAB.z1); wall(LAB.x1, LAB.z0, LAB.x1, LAB.z1);
    wall(LAB.x0, LAB.z1, LAB.gate[0], LAB.z1); wall(LAB.gate[1], LAB.z1, LAB.x1, LAB.z1);
    // 짓고 있는 연구동: 기둥·바닥판 3층(위층은 반만), 아래층 벽 일부, 비계
    F.piece(0, () => {
      const bx0 = 45, bx1 = 61.5, bz0 = -61, bz1 = -55, fh = 3.6;
      for (let lv = 0; lv < 3; lv++) {
        const xe = lv < 2 ? bx1 : 50.5;
        for (let x = bx0; x <= xe + 0.1; x += 5.5) for (const z of [bz0, bz1]) box(0.6, fh, 0.6, x, LAND_Y + lv * fh, z, COL);
        box(xe - bx0 + 0.8, 0.4, bz1 - bz0 + 0.8, (bx0 + xe) / 2, LAND_Y + (lv + 1) * fh - 0.4, (bz0 + bz1) / 2, CON);
      }
      box(11, 3.2, 0.25, bx0 + 5.5, LAND_Y, bz1, '#CFCBC2'); box(0.25, 3.2, 6, bx0, LAND_Y, (bz0 + bz1) / 2, '#CFCBC2');
      for (let x = bx0 + 0.6; x <= 50; x += 1.1) box(0.06, 1.2, 0.06, x, LAND_Y + 3 * fh, bz0 + 0.3, '#6E5D4E');      // 솟은 철근
      for (let x = bx0 - 0.6; x <= bx1 + 0.6; x += 2.75) box(0.1, 3 * fh + 1, 0.1, x, LAND_Y, bz1 + 1.3, '#C79A3B');    // 비계
      for (let lv = 1; lv <= 3; lv++) box(bx1 - bx0 + 1.4, 0.1, 0.1, (bx0 + bx1) / 2, LAND_Y + lv * fh - 0.2, bz1 + 1.3, '#C79A3B');
      solid((bx0 + bx1) / 2, (bz0 + bz1) / 2 + 0.6, bx1 - bx0 + 1.4, bz1 - bz0 + 2.4, 3 * fh);
    }, 0.1);
    // 타워 크레인 (노랑): 기둥 → 지브는 서쪽(공사장 위), 평형추는 동쪽
    F.piece(0, () => {
      const cx = 65, cz = -60.5, top = LAND_Y + 40;
      box(1.8, 40, 1.8, cx, LAND_Y, cz, Y); post(cx, cz, 1.4, 40);
      for (let y = 2.5; y < 40; y += 2.6) box(1.86, 0.16, 1.86, cx, LAND_Y + y, cz, '#9C7A22');
      box(2.6, 1.6, 2.6, cx, top, cz, '#C99A2E');
      box(1.7, 1.7, 1.7, cx + 0.2, top + 0.1, cz + 1.9, '#E9E6DC'); box(1.5, 0.8, 0.05, cx + 0.2, top + 0.7, cz + 2.76, '#3A4A58');   // 운전실
      box(32, 1.2, 1.3, cx - 15, top + 1.6, cz, Y);                   // 지브
      box(10, 1, 1.5, cx + 5, top + 1.6, cz, Y);                      // 평형 팔
      box(2.4, 2.2, 1.9, cx + 8.6, top - 0.6, cz, '#8E8E8A');           // 평형추
      box(1, 6, 1, cx, top + 2.8, cz, Y);                             // 꼭대기
      rod(cx, top + 8.8, cz, cx - 22, top + 2.8, cz, 0.12, '#4A4A4A');
      rod(cx, top + 8.8, cz, cx + 9.6, top + 2.6, cz, 0.12, '#4A4A4A');
      const tx = cx - 14;
      box(1.4, 0.6, 1.4, tx, top + 1.0, cz, '#5A5A5A');                // 트롤리
      rod(tx, top + 1.0, cz, tx, LAND_Y + 18.6, cz, 0.05, '#2E2E2E');
      box(0.6, 0.8, 0.6, tx, LAND_Y + 17.8, cz, '#D24B2E');             // 훅
      rod(tx, LAND_Y + 17.8, cz, tx - 2.4, LAND_Y + 16.4, cz, 0.04, '#2E2E2E'); rod(tx, LAND_Y + 17.8, cz, tx + 2.4, LAND_Y + 16.4, cz, 0.04, '#2E2E2E');
      box(6.2, 0.5, 0.5, tx, LAND_Y + 15.9, cz, '#7E5A45');             // 들어 올리는 철골
    });
    // 안내판 (출입구 옆 가림막 앞, 안길 쪽을 봄)
    F.piece(0, () => {
      const sx = 61.6, sz = LAB.z1 + 0.6;
      for (const dx of [-2.9, 2.9]) { box(0.22, 6.4, 0.22, sx + dx, LAND_Y, sz, '#5E6266'); post(sx + dx, sz, 0.2, 6.4); }
      box(6.6, 2.9, 0.12, sx, LAND_Y + 3.45, sz + 0.05, '#F3F1EA');
      F.text(6.5, 2.8, sx, LAND_Y + 4.9, sz + 0.14, 0, [1024, 442], (g, w, h) => {
        g.fillStyle = '#F3F1EA'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#2C5D45'; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 70, w, 70);
        g.fillStyle = '#1F2A30'; g.textAlign = 'center'; g.textBaseline = 'middle';
        fitText(g, WORLD_SIGNS.lab, w * 0.9, 118, '700', '"Noto Sans KR"');
        g.fillText(WORLD_SIGNS.lab, w / 2, h * 0.43);
        g.fillStyle = '#F3F1EA'; g.font = '700 40px "Noto Sans KR"'; g.fillText(WORLD_SIGNS.labOwner, w / 2, h - 34);
      });
    }, 0.35);
  }, { dur: 2.2 });

  /* ── 본사: 퇴근 줄 · 야근(불 켜진 창, 식당 게시판 쪽지) ── */
  const HQ = { x: -78, z: -32, w: 16, d: 14, floors: 8, fh: 3.2 };
  feature('leaving', () => {
    const bags = ['#3A3530', '#6B4A33', '#2F3D4C'];
    const shirts = ['#E3E0D8', '#5D7A99', '#C9BFAE', '#7E8B6E', '#D8D2C6', '#4E5D6E'];
    [[-78.2, -23.6, 0], [-77.6, -22.1, 0.1], [-78.4, -20.6, -0.05], [-77.9, -19.1, 0.05], [-80.6, -17.6, -1.5], [-83.4, -17.4, -1.6], [-75.2, -17.6, 1.55]]
      .forEach(([x, z, ry], i) => person(x, z, ry, { shirt: shirts[i % 6], pants: i % 2 ? '#2F3540' : '#454B57', bag: bags[i % 3], hair: i % 3 ? '#2B2118' : '#5A4636' }, i === 2 || i === 5));
  });
  const litMat = new T.MeshBasicMaterial({ color: lin('#FFD36E'), fog: true });
  feature('lights', (F) => {
    for (let f = 0; f < HQ.floors; f++) {
      const m = new T.Mesh(UBOX, litMat);
      m.scale.set(HQ.w + 0.16, HQ.fh * 0.5, HQ.d + 0.16);
      m.position.set(HQ.x, LAND_Y + f * HQ.fh + 1.1 + HQ.fh * 0.26, HQ.z);
      m.userData.floor = f;
      F.cur.add(m);
    }
  }, { dur: 1.6, apply(F) {
    F.group.visible = F.k > 0.002;
    for (const h of F.pieces) for (const m of h.children) if (m.userData.floor != null) m.visible = F.k * (HQ.floors + 1) > m.userData.floor + 1;
  } });
  feature('note', (F) => {
    const x = HQ.x - 14.05, z = HQ.z + 7.12;
    F.text(1.3, 0.95, x, LAND_Y + 1.72, z, 0, [512, 374], (g, w, h) => {
      g.fillStyle = '#FBF8F0'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#C24A36'; g.fillRect(w / 2 - 14, 6, 28, 26);
      g.fillStyle = '#23201B'; g.textAlign = 'center'; g.textBaseline = 'middle';
      fitText(g, WORLD_SIGNS.staffNote, w * 0.86, 78, '700', '"Noto Sans KR"');
      g.fillText(WORLD_SIGNS.staffNote, w / 2, h * 0.42);
      g.fillStyle = '#8D8676';
      for (let i = 0; i < 3; i++) g.fillRect(w * 0.16, h * 0.64 + i * 30, w * (0.68 - i * 0.14), 8);
    });
  });

  /* ── 협력업체 정문 (정문 x -82~-74, z -46) ── */
  const PG = { x: -78, z: -46 };
  const PSHIRT = ['#6F7F88', '#8A7B66', '#5D6B5A', '#7E6E62', '#69747F'];
  feature('routine', () => {
    person(-80.4, -56.6, Math.PI, { shirt: PSHIRT[0], hat: '#E7C43C' });
    person(-75.6, -53.6, Math.PI * 0.8, { shirt: PSHIRT[1], hat: '#E7C43C', armL: 'fwd', armR: 'fwd' });
    box(0.9, 0.5, 0.6, -75.6 - 0.55, LAND_Y + 1.25, -53.6 - 0.45, '#A98A5E', Math.PI * 0.8);
  });
  feature('safety', (F) => {
    const bx = -69.4, bz = -44.0, ry = 0.55;          // 정문 쪽과 안길(동쪽) 쪽에서 다 보이게 비스듬히
    const ax = Math.cos(ry), az = -Math.sin(ry), nx = Math.sin(ry), nz = Math.cos(ry);
    for (const dx of [-1.6, 1.6]) box(0.16, 2.9, 0.16, bx + ax * dx, LAND_Y, bz + az * dx, '#E8E6DF');
    box(3.5, 2.0, 0.1, bx, LAND_Y + 0.9, bz, '#F4F3EE', ry); solid(bx, bz, 3.6, 0.4, 2.9, ry);
    F.text(3.38, 1.9, bx + nx * 0.07, LAND_Y + 1.9, bz + nz * 0.07, ry, [720, 404], (g, w, h) => {
      g.fillStyle = '#F4F3EE'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#2B6447'; g.fillRect(0, 0, w, 96);
      g.fillStyle = '#FFFFFF'; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.font = '700 60px "Noto Sans KR"'; g.fillText(WORLD_SIGNS.safetyBoard, 30, 50);
      g.fillStyle = '#23201B'; g.font = '700 34px "Noto Sans KR"';
      WORLD_SIGNS.safetyRows.forEach((t, i) => {
        const y = 150 + i * 82;
        g.strokeStyle = '#2B6447'; g.lineWidth = 5; g.strokeRect(30, y - 18, 36, 36);
        g.beginPath(); g.moveTo(37, y); g.lineTo(46, y + 10); g.lineTo(62, y - 12); g.stroke();
        fitText(g, t, w - 120, 34, '700', '"Noto Sans KR"'); g.fillText(t, 84, y + 2);
      });
    });
    const HAT = '#F2C230';
    person(-71.3, -41.9, Math.PI * 0.98, { shirt: PSHIRT[0], hat: HAT });
    person(-68.4, -41.6, Math.PI * 1.06, { shirt: PSHIRT[2], hat: HAT, armR: 'head' });
    person(-69.9, -40.3, Math.PI, { shirt: PSHIRT[3], hat: HAT, armL: 'head' });
  });
  feature('protest', (F) => {
    const RED = '#B5392C';
    const shirts = PSHIRT;
    [[-86.6, -43.6, 0.1], [-84.9, -42.2, -0.1], [-83.2, -44.1, 0.05], [-81.4, -42.7, 0.2], [-76.0, -43.9, -0.15], [-74.3, -42.4, 0.1], [-72.7, -44.2, -0.05], [-85.6, -40.6, 0.25], [-73.4, -40.9, -0.3]]
      .forEach(([x, z, ry], i) => {
        const up = i % 3 === 1;
        person(x, z, ry, { shirt: shirts[i % 5], hat: i % 4 === 0 ? '#E7C43C' : null, armR: up ? 'up' : 'down', armL: i % 4 === 2 ? 'fwd' : 'down' }, i === 4);
        if (i % 4 === 2) {           // 피켓
          const fx = Math.sin(ry), fz = Math.cos(ry);
          box(0.06, 1.6, 0.06, x + fx * 0.62, LAND_Y + 1.3, z + fz * 0.62, '#6B5238');
          box(0.9, 0.62, 0.04, x + fx * 0.64, LAND_Y + 2.5, z + fz * 0.64, '#F1EDE3', ry); box(0.9, 0.14, 0.05, x + fx * 0.65, LAND_Y + 2.84, z + fz * 0.65, RED, ry);
        }
      });
    // 정문 위 · 울타리 · 작업장 동쪽 벽(안길에서 보임) 현수막 (위를 축으로 펼쳐진다)
    const banner = (x, y0, y1, z, w, ry = 0) => F.piece(y1, () => {
      box(w, y1 - y0, 0.06, x, y0, z, RED, ry);
      F.text(w - 0.1, y1 - y0 - 0.08, x + Math.sin(ry) * 0.04, (y0 + y1) / 2, z + Math.cos(ry) * 0.04, ry, [1024, Math.round(1024 * (y1 - y0) / w)], (g, cw, ch) => {
        g.fillStyle = RED; g.fillRect(0, 0, cw, ch);
        g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'middle';
        fitText(g, WORLD_SIGNS.protest, cw * 0.9, ch * 0.62, '900', '"Noto Sans KR"');
        g.fillText(WORLD_SIGNS.protest, cw / 2, ch / 2 + 2);
      });
    }, 0.25);
    banner(PG.x, LAND_Y + 2.95, LAND_Y + 4.18, PG.z + 0.53, 7.4);
    banner(-93, LAND_Y + 0.12, LAND_Y + 1.28, PG.z + 0.13, 9.6);
    banner(-71.92, LAND_Y + 4.4, LAND_Y + 6.3, -66, 12, Math.PI / 2);
  }, { dur: 1.8 });

  /* ── 출하 부두: 배·크레인 팔·매단 짐 (busy 1 ↔ few 0) ── */
  const RIG = { booms: [], trolleys: [], stays: [] };
  const rigMat = new T.MeshLambertMaterial({ color: lin('#D8693A') });
  const darkMat = new T.MeshLambertMaterial({ color: lin('#3B3B3B') });
  const wireMat = new T.MeshLambertMaterial({ color: lin('#2E2E2E') });
  for (const c of CRANES) {
    // 바다 쪽 팔: 경첩(x+6, 팔 높이 가운데)을 축으로 든다
    const boom = new T.Group();
    boom.position.set(c.x + 6, LAND_Y + 25.8, c.z);
    const arm = new T.Mesh(UBOX, rigMat); arm.scale.set(30, 1.6, 2.6); arm.position.set(15, 0, 0);
    const tip = new T.Mesh(UBOX, rigMat); tip.scale.set(1.2, 2.2, 3.0); tip.position.set(29.4, 0.3, 0);
    boom.add(arm, tip);
    arm.castShadow = tip.castShadow = true;
    scene.add(boom); RIG.booms.push(boom);
    const stay = new T.Mesh(UBOX, wireMat); scene.add(stay); RIG.stays.push({ mesh: stay, c });
    // 트롤리 + 와이어 + 집게 + 매단 짐(철판 묶음)
    const tr = new T.Group();
    const cab = new T.Mesh(UBOX, new T.MeshLambertMaterial({ color: lin('#4A5560') })); cab.scale.set(2.4, 2, 2.6); cab.position.y = -1;
    const wire = new T.Mesh(UBOX, wireMat); wire.scale.set(0.12, 1, 0.12);
    const spread = new T.Mesh(UBOX, darkMat); spread.scale.set(4.2, 0.7, 2.6);
    const load = new T.Mesh(UBOX, new T.MeshLambertMaterial({ color: lin('#8D9397') })); load.scale.set(5.4, 1.1, 2.3);
    tr.add(cab, wire, spread, load);
    tr.position.set(c.x + 18, LAND_Y + 25, c.z);
    scene.add(tr); RIG.trolleys.push({ g: tr, wire, spread, load, c });
  }
  feature('busy', (F) => {
    F.ship = F.piece(0, () => buildShip());
    truck(88.6, -38, Math.PI / 2);
    truck(80.8, -18.4, 0);
    for (let i = 0; i < 3; i++) cyl(0.95, 0.95, 1.6, 10, 78.6 + i * 2.1, LAND_Y + 0.95, -14.2, '#A9AEB2', 0, 0, Math.PI / 2);
  }, { dur: 2.8, apply(F) {
    const k = F.k;
    const tp = ease((k - 0.5) / 0.5), bp = ease(k / 0.55);
    for (const b of RIG.booms) b.rotation.z = (1 - bp) * 1.12;
    for (const t of RIG.trolleys) {
      const out = t.c.x + 3 + 15 * tp, len = 0.8 + 6.4 * tp;
      t.g.position.x = out;
      t.wire.position.y = -2 - len / 2; t.wire.scale.y = len;
      t.spread.position.y = -2 - len - 0.35;
      t.load.position.y = -2 - len - 1.25; t.load.visible = tp > 0.02; t.load.scale.y = 1.1 * Math.max(0.01, tp);
    }
    for (const s of RIG.stays) {   // A자 틀 꼭대기 → 팔 끝
      const b = RIG.booms[RIG.stays.indexOf(s)];
      const a = b.rotation.z, hx = b.position.x, hy = b.position.y;
      const ex = hx + Math.cos(a) * 28.6 - Math.sin(a) * 0.4, ey = hy + Math.sin(a) * 28.6 + Math.cos(a) * 0.4;
      const ax = s.c.x - 2, ay = LAND_Y + 31;
      const len = Math.hypot(ex - ax, ey - ay);
      s.mesh.position.set((ax + ex) / 2, (ay + ey) / 2, s.c.z);
      s.mesh.rotation.set(0, 0, Math.atan2(ey - ay, ex - ax));
      s.mesh.scale.set(len, 0.25, 0.25);
    }
    // 배: 바다로 나간다
    const away = Math.pow(1 - ease(k), 1.6);
    F.ship.position.x = away * 190; F.ship.position.z = away * 30;
    F.ship.visible = k > 0.01;
    for (const h of F.pieces) if (h !== F.ship) h.scale.y = Math.max(0.001, ease(k));
    F.group.visible = k > 0.002;
  } });

  /* ── ENK 마을 광장: 작업복 직원 · 주민 반응 · 게시판 전단 ── */
  const WORKER = { x: PLAZA.x + 5.5, z: PLAZA.z - 2.6 };
  const toward = (x, z) => Math.atan2(WORKER.x - x, WORKER.z - z);
  feature('worker', () => person(WORKER.x, WORKER.z, -Math.PI / 2 + 0.15, { shirt: '#B9C3C8', pants: '#2F3D4C', hat: '#2C4F6B', bag: '#3A3530' }));
  feature('greet', () => {
    person(PLAZA.x + 2.3, PLAZA.z - 3.6, toward(PLAZA.x + 2.3, PLAZA.z - 3.6), { shirt: '#B6503E', armR: 'up' }, true);
    person(PLAZA.x + 2.8, PLAZA.z - 0.6, toward(PLAZA.x + 2.8, PLAZA.z - 0.6), { shirt: '#6A8B5E', hair: '#BDB6AA', hat: '#8A7A66' });
    person(PLAZA.x + 3.6, PLAZA.z - 4.7, toward(PLAZA.x + 3.6, PLAZA.z - 4.7), { shirt: '#E2B340', pants: '#3E5B7A', s: 0.66, armL: 'up' });
    person(PLAZA.x + 7.8, PLAZA.z + 0.3, toward(PLAZA.x + 7.8, PLAZA.z + 0.3), { shirt: '#4F6C8E', armR: 'up' });
  });
  feature('idle', () => {
    person(PLAZA.x + 1.2, PLAZA.z - 5.2, Math.PI, { shirt: '#B6503E' }, true);
    person(PLAZA.x - 5.6, PLAZA.z + 2.4, 0.2, { shirt: '#6A8B5E', bag: '#6B4A33' });
    person(PLAZA.x + 8.2, PLAZA.z + 4.2, Math.PI / 2, { shirt: '#4F6C8E' });
  });
  feature('flyers', (F) => {
    const fx = BOARD.x + 0.2;
    const draw = (g, w, h) => {
      g.fillStyle = '#F7F5EF'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#23201B'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const [a, b] = WORLD_SIGNS.flyer;
      fitText(g, a, w * 0.84, h * 0.2, '900', '"Noto Sans KR"'); g.fillText(a, w / 2, h * 0.3);
      g.fillStyle = '#B33A2B';
      fitText(g, b, w * 0.88, h * 0.22, '900', '"Noto Sans KR"'); g.fillText(b, w / 2, h * 0.56);
      g.fillStyle = '#9C968A';
      for (let i = 0; i < 2; i++) g.fillRect(w * 0.18, h * (0.76 + i * 0.08), w * (0.64 - i * 0.18), h * 0.025);
    };
    F.text(1.2, 0.95, fx + 0.02, LAND_Y + 2.05, BOARD.z - 0.75, Math.PI / 2, [600, 475], draw);
    F.text(0.62, 0.5, fx + 0.03, LAND_Y + 1.35, BOARD.z + 0.35, Math.PI / 2 + 0.04, [400, 322], draw);
    F.text(0.62, 0.5, fx + 0.025, LAND_Y + 1.92, BOARD.z + 1.05, Math.PI / 2 - 0.05, [400, 322], draw);
    F.text(0.62, 0.5, fx + 0.03, LAND_Y + 1.3, BOARD.z - 1.3, Math.PI / 2 + 0.06, [400, 322], draw);
    person(BOARD.x + 1.9, BOARD.z - 0.8, -Math.PI / 2, { shirt: '#7E6E62', hair: '#BDB6AA' });
    person(BOARD.x + 2.3, BOARD.z + 0.9, -Math.PI / 2 - 0.25, { shirt: '#3E6A84' }, true);
  });

  /* ── 어느 변형에 어느 묶음을 켜나 (강은 물빛·배수구 물도) ── */
  const LOOKS = {
    river: {
      clear: { f: ['fisherA', 'fisherB', 'fisherC', 'ducks'], murk: 0, plume: 0 },
      clear_oilspot: { f: ['fisherA', 'ducks', 'oilspot'], murk: 0, plume: 0 },
      fake_clear: { f: ['fisherA'], murk: 0, plume: 1 },
      polluted: { f: ['deadsign'], murk: 1, plume: 1.4 },
      polluted_oil: { f: ['deadsign', 'slick', 'deadfish'], murk: 1, plume: 1.4 },
    },
    factory: { normal: { f: [] }, normal_lab: { f: ['lab'] }, leaky: { f: ['leak'] }, leaky_lab: { f: ['lab', 'leak'] } },
    office: { normal: { f: ['leaving'] }, overtime: { f: ['lights', 'note'] } },
    partner: { safe: { f: ['safety'] }, quiet: { f: ['routine'] }, protest: { f: ['protest'] } },
    port: { busy: { f: ['busy'] }, few_ships: { f: [] } },
    square: { warm: { f: ['worker', 'greet'] }, neutral: { f: ['worker', 'idle'] }, cold: { f: ['flyers'] } },
    news: Object.fromEntries([...Object.keys(WORLD_SIGNS.news), 'none'].map((k) => [k, {}])),   // 전광판 소식(1·2장)은 WORLD_SIGNS.news 표 하나에서
  };
  const LAYER_FEATS = Object.fromEntries(Object.entries(LOOKS).map(([l, vs]) => [l, [...new Set(Object.values(vs).flatMap((v) => v.f || []))]]));
  // 강물·배수구 물·뉴스: 묶음 말고 값으로 바뀐다
  const tween = (v) => ({ k: v, want: v, from: v, wait: 0, t: 1, dur: 2.4 });
  const RIVERV = { murk: tween(0), plume: tween(1) };
  const NEWS = { cur: 'none', next: null, wait: 0, tex: {}, screen: null };
  let looks = {};

  /* ── 합쳐서 한 번에 ── */
  const staticMesh = M.build(new T.MeshLambertMaterial({ vertexColors: true }));
  scene.add(staticMesh);

  /* ═══════════ 걷기 규칙 ═══════════ */
  // 충돌 상자를 8칸 격자에 나눠 담아, 한 자리를 물을 때 주변 몇 개만 본다
  const CELL = 8, cells = new Map();
  for (const o of solids) {
    const ex = o.k ? o.r : Math.abs(o.c) * o.hw + Math.abs(o.s) * o.hd;
    const ez = o.k ? o.r : Math.abs(o.s) * o.hw + Math.abs(o.c) * o.hd;
    const pad = PR + 0.1;
    for (let i = Math.floor((o.x - ex - pad) / CELL); i <= Math.floor((o.x + ex + pad) / CELL); i++)
      for (let j = Math.floor((o.z - ez - pad) / CELL); j <= Math.floor((o.z + ez + pad) / CELL); j++) {
        const key = i * 4096 + j;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(o);
      }
  }
  const EMPTY = [];
  const near = (x, z) => cells.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) || EMPTY;
  const touches = (o, x, z, pad) => {
    const dx = x - o.x, dz = z - o.z;
    if (o.k) return dx * dx + dz * dz < (o.r + pad) * (o.r + pad);
    return Math.abs(dx * o.c - dz * o.s) < o.hw + pad && Math.abs(dx * o.s + dz * o.c) < o.hd + pad;
  };
  const onBridge = (x, z) => Math.abs(x - BRIDGE.x) <= BRIDGE.half && z >= BRIDGE.z1 && z <= BRIDGE.z2;
  const onFoot = (x, z) => Math.abs(x - FOOTBRIDGE.x) <= FOOTBRIDGE.half && z >= FOOTBRIDGE.z1 && z <= FOOTBRIDGE.z2;
  /** 땅이나 다리 위인가 (강·바다·지도 밖은 아니다) */
  function onLand(x, z) {
    if (x < BOUNDS.minX || x > BOUNDS.maxX || z < BOUNDS.minZ || z > BOUNDS.maxZ) return false;
    if (onBridge(x, z) || onFoot(x, z)) return true;
    if (x <= RIVER.mouthX - 0.9 && z <= nb(x) - 0.7) return true;          // 북쪽 (공장·부두)
    if (z >= sb(Math.min(x, RIVER.mouthX + 4)) + 0.7) return true;          // 남쪽 (마을)
    return false;
  }
  /** 발이 feet 높이일 때 (x, z)에 설 수 있나 — 물·벽이면 false */
  function canStand(x, z, feet) {
    if (!onLand(x, z)) return false;
    for (const o of near(x, z)) {
      if (o.f && o.f.k < 0.5) continue;                 // 꺼진 변형 묶음은 막지 않는다
      if (feet < o.top - STEP && feet + 1.9 > o.bottom && touches(o, x, z, PR)) return false;
    }
    return true;
  }
  /** 발밑 높이: 바닥, 또는 발보다 STEP 이하로 높은 가장 높은 윗면 */
  function groundHeight(x, z, feet) {
    let g = onBridge(x, z) ? DECK : onFoot(x, z) ? DECK2 : GROUND;
    for (const o of near(x, z)) {
      if (o.f && o.f.k < 0.5) continue;
      if (o.top > g && o.top <= feet + STEP && touches(o, x, z, STAND)) g = o.top;
    }
    return g;
  }

  /* ═══════════ 물 (강 + 바다) ═══════════ */
  const water = makeWater();
  scene.add(water.near, water.far);
  /* ── 배수구에서 퍼지는 탁한 물 (양은 강 변형이 정한다: 맑음 0 · 처음 1 · 오염 1.4) ── */
  const PLUME_MAX = 1.5;
  const plume = makePlume(PLUME_MAX);
  scene.add(plume);
  // 관에서 떨어지는 물줄기와 거품
  const FALL_MURKY = lin('#A8976A'), FALL_CLEAR = lin('#C9DDDF');
  const fall = new T.Mesh(new T.BoxGeometry(0.9, 0.95, 0.35), new T.MeshLambertMaterial({ color: FALL_MURKY.clone(), transparent: true, opacity: 0.7 }));
  fall.position.set(PLACES.drain.x, 0.45, PLACES.drain.z + 1.45);
  const foam = new T.Mesh(new T.CircleGeometry(1.5, 9), new T.MeshLambertMaterial({ color: lin('#CFC29A'), transparent: true, opacity: 0.5, depthWrite: false }));
  foam.rotation.x = -Math.PI / 2; foam.position.set(PLACES.drain.x + 0.6, 0.36, PLACES.drain.z + 2.4); foam.scale.set(1.3, 0.8, 1);
  scene.add(fall, foam);
  function setPlume(a) {
    plume.visible = a > 0.01;
    plume.material.opacity = Math.min(1, a / PLUME_MAX);
    const m = Math.min(1, a);
    fall.material.color.copy(FALL_CLEAR).lerp(FALL_MURKY, m);
    foam.visible = a > 0.05; foam.material.opacity = 0.5 * m;
  }
  /* ── 간판 ── */
  const signs = [];
  /* ── 연기·구름·증기 ── */
  const smokeMats = [];
  const DARK_SMOKE = lin('#58534E');
  const smoke = makeSmoke();
  const steam = makeSteam();
  const clouds = makeClouds();

  /* ── 변형 켜고 끄기 ── */
  function applyFeat(F) { if (F.apply) F.apply(F); else riseApply(F); }
  function setTween(v, target, animate, delay = 0) {
    if (!animate) { v.k = v.want = v.from = target; v.t = 1; v.wait = 0; return; }
    if (target === v.want) return;
    v.from = v.k; v.want = target; v.t = 0; v.wait = delay;
  }
  let shownMurk = -1;
  function applyRiver() {
    const m = RIVERV.murk.k;
    if (Math.abs(m - shownMurk) > 0.004 || (m === 0) !== (shownMurk === 0)) { water.setMurk(m); shownMurk = m; }
    setPlume(RIVERV.plume.k);
  }
  function showNews(v) {
    NEWS.cur = v;
    if (NEWS.screen) NEWS.screen.material.map = NEWS.tex[v] || NEWS.tex.none;
  }
  /**
   * 마을 모습 바꾸기. map: { 층: 변형 } (ch1.mjs WORLD_LAYERS의 id·변형 이름)
   * o.animate: 바로 바꾸지 않고 움직이며 바꾼다(결재 결과) · o.delay: 그만큼(초) 기다렸다가 시작(카메라가 먼저 도착하게)
   * 돌려줌: { changed 바뀐 층, on 새로 켜진 묶음, off 꺼진 묶음 }
   */
  function setWorld(map, o = {}) {
    const animate = !!o.animate, delay = o.delay || 0;
    const changed = [], on = [], off = [];
    for (const [layer, v] of Object.entries(map)) {
      const L = LOOKS[layer]?.[v];
      if (!L) continue;
      if (looks[layer] !== v) changed.push(layer);
      looks[layer] = v;
      const want = new Set(L.f || []);
      for (const name of LAYER_FEATS[layer]) {
        const F = FEAT[name], w = want.has(name) ? 1 : 0;
        if (F.want !== w) (w ? on : off).push(name);
        F.want = w;
        if (animate) F.wait = delay;
        else { F.k = w; F.wait = 0; applyFeat(F); }
      }
      if (layer === 'river') { setTween(RIVERV.murk, L.murk, animate, delay); setTween(RIVERV.plume, L.plume, animate, delay); }
      if (layer === 'news') { if (animate && v !== NEWS.cur) { NEWS.next = v; NEWS.wait = delay + 0.6; } else { NEWS.next = null; showNews(v); } }
    }
    if (!animate) { applyRiver(); renderer.shadowMap.needsUpdate = true; }
    return { changed, on, off };
  }
  let lastWT = null;
  function stepWorld(t) {
    const dt = lastWT === null ? 0 : Math.min(0.1, Math.max(0, t - lastWT));
    lastWT = t;
    let moved = false, river = false;
    for (const F of Object.values(FEAT)) {
      if (F.k === F.want) continue;
      if (F.wait > 0) { F.wait -= dt; continue; }
      F.k = F.want > F.k ? Math.min(F.want, F.k + dt / F.dur) : Math.max(F.want, F.k - dt / F.dur);
      applyFeat(F); moved = true;
    }
    for (const v of Object.values(RIVERV)) {
      if (v.t >= 1) continue;
      if (v.wait > 0) { v.wait -= dt; continue; }
      v.t = Math.min(1, v.t + dt / v.dur);
      v.k = v.from + (v.want - v.from) * ease(v.t);
      river = true;
    }
    if (river) applyRiver();
    if (NEWS.next) { NEWS.wait -= dt; if (NEWS.wait <= 0) { showNews(NEWS.next); NEWS.next = null; } }
    if (moved && !low) renderer.shadowMap.needsUpdate = true;
  }
  setWorld(WORLD_START);
  if (opts.plume != null) { setTween(RIVERV.plume, opts.plume, false); applyRiver(); }   // 시안: 배수구 물 양을 직접

  /* ── 카메라 장면 ── */
  // 한 점을 둘레에서 천천히 오가며 본다 (폰 세로는 더 멀고 높게)
  const around = (cx, cz, ty, r, h, a0, swing, speed, fov) => (aspect, t) => {
    const tall = aspect < 1, k = tall ? 1.35 : 1;
    const a = a0 + Math.sin(t * speed) * swing;
    return { pos: [cx + Math.sin(a) * r * k, h * k, cz + Math.cos(a) * r * k], target: [cx, ty, cz], fov: tall ? fov + 12 : fov };
  };
  const SHOTS = {
    // 타이틀·역할 카드·흐름도 뒤: 마을 위를 천천히
    title: around(14, -12, 2, 190, 96, -0.55, 0.32, 0.022, 40),
    // 1장 시작: 마을을 한 바퀴 돈다
    intro: (aspect, t) => {
      const tall = aspect < 1, a = -0.5 + t * 0.045, r = tall ? 255 : 190;
      return { pos: [8 + Math.sin(a) * r, tall ? 160 : 112, -14 + Math.cos(a) * r], target: [8, 0, -14], fov: tall ? 52 : 40 };
    },
    // 결정별 뒤 장면 · 결재 결과 장면
    factory: around(14, -18, 9, 92, 36, -0.12, 0.2, 0.04, 40),
    lab: around(56, -56, 10, 66, 38, 0.1, 0.06, 0.04, 40),            // 고로 앞 연구동 공사장 (강 위 높이서, 폐수처리장 너머로)
    office: around(-84, -28, 9, 72, 30, 0.32, 0.12, 0.04, 40),        // 본사 정문·식당 쪽
    square: around(9, 56, 4, 36, 14, 0.32, 0.16, 0.04, 44),           // 광장과 전광판 (남쪽에서)
    partner: around(-79, -54, 2, 56, 46, 1.1, 0.08, 0.04, 40),        // 본사 뒤 협력업체 정문·작업장 (동남쪽 높이서 — 본사에 안 가리게)
    port: around(84, -40, 6, 96, 40, 0.78, 0.14, 0.04, 40),          // 바다 쪽에서 크레인·배를 본다
    news: around(8, 50, 9.2, 23, 10, 0.1, 0.08, 0.04, 40),          // 광장 전광판 화면 (남쪽 정면에서)
    flyer: around(-3.4, 56.5, 2.5, 16.5, 7.6, 1.36, 0.08, 0.04, 40),   // 광장 서쪽 게시판의 전단과 읽는 사람 (광장 쪽 조금 높이서)
    // ③ ENK 마을 한 장면: 남서쪽 높은 곳에서 북동쪽을 본다
    overview: (aspect) => {
      if (aspect >= 1) return { pos: [-62, 62, 150], target: [36, 10, -44], fov: 36 };
      return { pos: [-20, 175, 205], target: [40, 0, -34], fov: 55 };
    },
    // ① 강물 결정: 남쪽 강가에서 배수구 쪽을 보며 천천히 돈다
    river: (aspect, t) => {
      const d = PLACES.drain;
      const a = 0.12 + Math.sin(t * 0.045) * 0.16;        // 남쪽 강가 위에서 좌우로 천천히 오가는 궤도
      const wide = aspect >= 1;
      const r = wide ? 96 : 124;
      const cx = d.x - 4, cz = d.z - 12;
      return {
        pos: [cx + Math.sin(a) * r, wide ? 34 : 46, cz + Math.cos(a) * r],
        target: [cx, wide ? 10 : 12, cz], fov: wide ? 38 : 44,
      };
    },
  };

  let shotName = opts.shot === null ? null : (opts.shot || 'overview');   // null: 걷기 — 카메라는 밖에서 움직인다
  let blendFrom = null;                     // 장면 사이를 부드럽게 옮길 때 출발점
  const curCam = { pos: new T.Vector3(), target: new T.Vector3(), fov: 40, ok: false };
  const _tgt = new T.Vector3();
  let frame = { x: 0.5, y: 0.5 };   // 주인공 지점을 화면 어디에 둘지 (0~1)
  let snapRT = null, snapBuf = null, lastShotT = 0;   // 사진대지 사진용
  let W = 1, H = 1;
  function resize() {
    W = canvas.clientWidth || window.innerWidth; H = canvas.clientHeight || window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  }
  function applyShot(t) {
    if (!shotName) return;
    const s = SHOTS[shotName](W / H, t);
    let pos = s.pos, target = s.target, fov = s.fov;
    if (blendFrom) {
      const b = blendFrom;
      if (b.t0 === null) b.t0 = t;
      const k = ease((t - b.t0) / b.dur);
      pos = pos.map((v, i) => b.pos[i] + (v - b.pos[i]) * k);
      pos[1] += Math.sin(Math.PI * k) * b.lift;               // 먼 곳으로 옮길 땐 살짝 떠올랐다 내려간다
      target = target.map((v, i) => b.target[i] + (v - b.target[i]) * k);
      fov = b.fov + (fov - b.fov) * k;
      if (k >= 1) blendFrom = null;
    }
    camera.position.set(...pos);
    camera.lookAt(_tgt.set(...target));
    curCam.pos.copy(camera.position); curCam.target.copy(_tgt); curCam.fov = fov; curCam.ok = true;
    const sFov = fov;
    // 주인공 지점을 화면 가운데가 아닌 곳에 두기 (서류에 가리지 않게)
    const fx = frame.x, fy = frame.y;
    if (fx !== 0.5 || fy !== 0.5) {
      // 더 넓은 가상 화면의 한쪽을 잘라 보여 주면, 카메라가 보는 점이 (fx, fy)에 온다.
      // 보이는 부분의 시야각은 s.fov 그대로 되도록 전체 시야각을 키운다.
      const fw = fx < 0.5 ? 2 * W * (1 - fx) : 2 * W * fx;
      const fh = fy < 0.5 ? 2 * H * (1 - fy) : 2 * H * fy;
      camera.aspect = fw / fh;
      camera.fov = 2 * Math.atan(Math.tan((sFov * Math.PI) / 360) * (fh / H)) * (180 / Math.PI);
      camera.setViewOffset(fw, fh, fx < 0.5 ? fw - W : 0, fy < 0.5 ? fh - H : 0, W, H);
    } else {
      camera.aspect = W / H;
      camera.fov = sFov;
      camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
  }

  /** t: 진짜 시계(마을 바뀜·카메라·물결) · clk: 연도가 넘어갈 때 빨리 감는 시계 { smoke 연기·김, cloud 구름 } */
  function update(t, clk) {
    stepWorld(t);
    water.update(t);
    const ts = clk ? clk.smoke : t, tc = clk ? clk.cloud : t;
    const leak = FEAT.leak.k;
    for (const m of smokeMats) m.mat.color.copy(m.base).lerp(DARK_SMOKE, ease(leak));
    for (const p of steam) {
      if (leak < 0.01) { p.mesh.visible = false; continue; }
      const k = ((ts * p.speed + p.phase) % 1 + 1) % 1;
      p.mesh.position.set(p.x + k * p.drift * 0.6 + p.j[0] * k, p.y + k * p.rise + p.j[1] * k, p.z + k * p.drift * 0.35 + p.j[2] * k);
      const grow = k < 0.12 ? k / 0.12 : k > 0.8 ? Math.max(0, (1 - k) / 0.2) : 1;
      const s = p.size * p.sz * (0.5 + k * 2.2) * grow * ease(leak);
      p.mesh.scale.set(s, s * 0.9, s);
      p.mesh.visible = s > 0.05;
    }
    for (const p of smoke) {
      const k = ((ts * p.speed + p.phase) % 1 + 1) % 1;
      p.mesh.position.set(p.x + k * p.drift + p.j[0] * k, p.y + k * p.rise + p.j[1] * k, p.z + k * p.drift * 0.25 + p.j[2] * k);
      // 불투명 덩어리가 커지며 올라가다 끝에서 줄어 사라진다 (반투명 겹침 자국 없음)
      const grow = k < 0.1 ? k / 0.1 : k > 0.86 ? Math.max(0, (1 - k) / 0.14) : 1;
      const s = p.size * p.sz * (0.7 + k * 1.5) * grow;
      p.mesh.scale.set(s, s * 0.85, s);
      p.mesh.visible = grow > 0.45 || k < 0.5;      // 다 줄어든 작은 알갱이가 하늘에 떠 있지 않게
      p.mesh.rotation.y = k * 2 + p.phase;
    }
    for (const c of clouds) c.position.x = c.userData.x0 + ((((tc * c.userData.v) % 840) + 840) % 840);   // 되감을 때(음수)도 하늘 안에서 돈다
    for (const c of clouds) if (c.position.x > 420) c.position.x -= 840;
  }
  function render(t = 0, clk = null) {
    update(t, clk);
    lastShotT = t;
    applyShot(t);
    renderer.render(scene, camera);
  }

  /* ─────────── 만드는 함수들 ─────────── */
  function makeWater() {
    const SEA = lin('#2C7FA3'), RIV = lin('#3A8C93'), SHORE = lin('#4E9BAE'), MURK = lin('#68714E');
    const tinted = [];         // [색 속성, 처음 색, 탁해지는 정도]
    const mk = (size, seg, cx, cz) => {
      const g = new T.PlaneGeometry(size, size, seg, seg);
      g.rotateX(-Math.PI / 2);
      g.translate(cx, 0, cz);
      const flat = g.toNonIndexed(); g.dispose();
      const p = flat.attributes.position;
      const col = new Float32Array(p.count * 3);
      const wgt = new Float32Array(p.count);
      const c = new T.Color();
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i);
        const inRiver = x < RIVER.mouthX + 10 && Math.abs(z - RIVER.zc(x)) < RIVER.w(x) / 2 + 6;
        const t = Math.max(0, Math.min(1, (x - (RIVER.mouthX - 20)) / 50));
        c.copy(inRiver ? RIV : SEA).lerp(SEA, inRiver ? t : 0);
        if (!inRiver && x < 130 && x > 90) c.lerp(SHORE, 0.35 * (1 - (x - 90) / 40));
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
        // 오염: 공장 앞 강이 가장 탁하고, 상류·바다로 갈수록 옅다
        if (inRiver) wgt[i] = (1 - t * 0.85) * Math.max(0.4, Math.min(1, (x + 90) / 80));
        else if (x < 150 && Math.abs(z - RIVER.zc(RIVER.mouthX)) < 40) wgt[i] = 0.35 * Math.max(0, 1 - (x - RIVER.mouthX) / 60);
      }
      flat.setAttribute('color', new T.BufferAttribute(col, 3));
      tinted.push([flat.attributes.color, col.slice(), wgt]);
      const m = new T.Mesh(flat, new T.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 70, specular: lin('#FFE9C9') }));
      m.receiveShadow = true;
      return m;
    };
    const SEG = low ? 64 : 120, SIZE = 640, X0 = 40 - SIZE / 2, Z0 = -20 - SIZE / 2;
    const near = mk(SIZE, SEG, 40, -20);
    const far = mk(2600, 40, 200, 0);
    far.position.y = -0.25;
    // 물결 높이는 x 성분 + z 성분이라, 격자 줄마다 한 번씩만 계산해 꼭짓점에 나눠 준다.
    // 각진 물(flatShading)은 화면에서 면 방향을 구하므로 법선을 다시 계산할 필요가 없다.
    const p = near.geometry.attributes.position;
    const col = new Uint16Array(p.count), row = new Uint16Array(p.count);
    for (let i = 0; i < p.count; i++) {
      col[i] = Math.round(((p.getX(i) - X0) / SIZE) * SEG);
      row[i] = Math.round(((p.getZ(i) - Z0) / SIZE) * SEG);
    }
    const wx = new Float32Array(SEG + 1), wz = new Float32Array(SEG + 1);
    const arr = p.array;
    return {
      near, far,
      /** 강물 탁한 정도 0(맑음)~1(탁함) */
      setMurk(m) {
        for (const [attr, base, wgt] of tinted) {
          const a = attr.array;
          for (let i = 0; i < wgt.length; i++) {
            const w = wgt[i] * m, j = i * 3;
            a[j] = base[j] + (MURK.r - base[j]) * w; a[j + 1] = base[j + 1] + (MURK.g - base[j + 1]) * w; a[j + 2] = base[j + 2] + (MURK.b - base[j + 2]) * w;
          }
          attr.needsUpdate = true;
        }
      },
      update(t) {
        for (let k = 0; k <= SEG; k++) {
          const v = (k / SEG) * SIZE;
          wx[k] = Math.sin((X0 + v) * 0.21 + t * 0.9) * 0.16;
          wz[k] = Math.cos((Z0 + v) * 0.27 + t * 0.7) * 0.14;
        }
        for (let i = 0; i < p.count; i++) arr[i * 3 + 1] = wx[col[i]] + wz[row[i]];
        p.needsUpdate = true;
      },
    };
  }

  function makePlume(amount) {
    if (!amount) return null;
    const cw = 512, ch = 128;
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const g = cv.getContext('2d');
    const r = rng(77);
    // 배수구(왼쪽 위)에서 하류(오른쪽)로 퍼지며 옅어진다
    for (let i = 0; i < 260; i++) {
      const u = 0.06 + Math.pow(r(), 1.35) * 0.94;
      const spread = 0.12 + u * 0.85;
      const v = Math.abs(r() + r() - 1) * spread;
      const x = u * cw, y = v * ch;
      const rad = (12 + u * 46) * r(0.6, 1.3);
      const a = (1 - u * 0.85) * 0.26 * amount;
      const grad = g.createRadialGradient(x, y, 0, x, y, rad);
      const tone = r() < 0.5 ? '160,128,60' : '132,108,58';
      grad.addColorStop(0, `rgba(${tone},${a})`);
      grad.addColorStop(1, `rgba(${tone},0)`);
      g.fillStyle = grad; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    const tex = new T.CanvasTexture(cv);
    tex.encoding = T.sRGBEncoding;
    // 강 북쪽 절반을 따라가는 띠
    const x0 = PLACES.drain.x - 9, x1 = 150, seg = 48;
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= seg; i++) {
      const u = i / seg, x = x0 + (x1 - x0) * u;
      const zTop = (x < RIVER.mouthX ? nb(x) : nb(RIVER.mouthX) - (x - RIVER.mouthX) * 0.1) + 0.2;
      const width = 4 + Math.sqrt(u) * 26;
      pos.push(x, 0.32, zTop, x, 0.32, zTop + width);
      uv.push(u, 1, u, 0);
      if (i < seg) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: true }));
    m.renderOrder = 2;
    return m;
  }

  function makeSmoke() {
    const geo = new T.IcosahedronGeometry(1, 1);
    geo.computeVertexNormals();                // 면마다 법선 → 각진 저폴리 덩어리
    const list = [];
    const src = [
      ...stacks.map((s) => ({ x: s.x, y: LAND_Y + s.h + 1, z: s.z, c: '#CFCBC3', size: s.r * 1.3, from: s })),
      { x: -6, y: LAND_Y + 12, z: -86, c: '#F2EFEA', size: 3.2 },
      { x: F.x, y: LAND_Y + 47, z: F.z, c: '#EDEAE4', size: 2.2 },
    ];
    const r = rng(9);
    for (const s of src) {
      const mat = new T.MeshLambertMaterial({ color: lin(s.c) });
      if (stacks.includes(s.from)) smokeMats.push({ mat, base: lin(s.c) });
      for (let i = 0; i < 7; i++) {
        const mesh = new T.Mesh(geo, mat);
        mesh.castShadow = false;
        scene.add(mesh);
        // 덩어리마다 조금씩 다른 크기·방향 — 구슬 꿰듯 한 줄로 늘어서지 않게
        list.push({ mesh, x: s.x, y: s.y, z: s.z, size: s.size, sz: r(0.75, 1.3), j: [r(-5, 5), r(-3, 5), r(-6, 6)],
          phase: i / 7 + r(0, 0.06), speed: 0.035, drift: 34, rise: 16 });
      }
    }
    return list;
  }

  /** 녹슨 이음매에서 새는 증기 (변형 '누출'이 켜져 있을 때만) */
  function makeSteam() {
    const geo = new T.IcosahedronGeometry(1, 1);
    const mat = new T.MeshLambertMaterial({ color: lin('#F6F5F1') });
    const list = [];
    const r = rng(15);
    for (const s of LEAKS) {
      const n = s.s > 1 ? 11 : 8;
      for (let i = 0; i < n; i++) {
        const mesh = new T.Mesh(geo, mat);
        mesh.visible = false;
        scene.add(mesh);
        const sp = s.s * 2.2;
        list.push({ mesh, x: s.x, y: s.y, z: s.z, size: s.s, sz: r(0.75, 1.3), j: [r(-sp, sp), r(-sp * 0.5, sp), r(-sp, sp)],
          phase: i / n + r(0, 0.04), speed: s.s > 1 ? 0.1 : 0.3, drift: s.drift, rise: s.rise });
      }
    }
    return list;
  }

  function makeClouds() {
    const geo = new T.IcosahedronGeometry(1, 0);
    const mat = new T.MeshLambertMaterial({ color: lin('#FFF8EE'), transparent: true, opacity: 0.92 });
    const r = rng(31);
    const list = [];
    for (let i = 0; i < 9; i++) {
      const g = new T.Group();
      for (let j = 0; j < 4; j++) {
        const b = new T.Mesh(geo, mat);
        const s = r(8, 15);
        b.scale.set(s, s * 0.42, s * 0.7);
        b.position.set(r(-12, 12), r(-2, 2), r(-6, 6));
        g.add(b);
      }
      g.userData.x0 = r(-300, 300);
      g.userData.v = r(0.4, 0.9);
      g.position.set(g.userData.x0, r(120, 170), r(-480, -160));
      scene.add(g); list.push(g);
    }
    return list;
  }

  /** 글자 간판 — 글꼴을 다 받은 뒤에 불러야 한다 */
  function addSigns() {
    const tex = textTexture(1024, 160, (g, w, h) => {
      g.fillStyle = '#F4F2EC'; g.fillRect(0, 0, w, h);
      // 회사 표식: 해(원) + 강(가로 띠)
      const cx = 110, cy = h / 2, rr = 52;
      g.fillStyle = '#2C4F6B';
      g.beginPath(); g.arc(cx, cy, rr, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#F4F2EC';
      g.fillRect(cx - rr - 2, cy + 6, rr * 2 + 4, 9);
      g.fillRect(cx - rr - 2, cy + 24, rr * 2 + 4, 9);
      g.fillStyle = '#2C4F6B';
      g.textBaseline = 'middle';
      fitText(g, 'ML 제철 ENK 공장', w - 230, 104, '700', '"Noto Sans KR"');   // 본사 ML · 지사 ENK (2026-12-22 사용자)
      g.fillText('ML 제철 ENK 공장', 196, h / 2 + 4);
    });
    const sign = new T.Mesh(new T.PlaneGeometry(34, 5.3), new T.MeshLambertMaterial({ map: tex }));
    sign.position.set(-6, LAND_Y + 9.6, shedA.z + shedA.d / 2 + 0.3);
    sign.receiveShadow = true;
    scene.add(sign); signs.push(sign);
    // 본사 벽의 회사 표식 (해 + 강 두 줄) — 멀리서도 본사로 보이게
    const mark = textTexture(256, 256, (g, w, h) => {
      g.fillStyle = '#F4F2EC'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#2C4F6B'; g.beginPath(); g.arc(w / 2, h / 2, 104, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#F4F2EC'; g.fillRect(16, h / 2 + 12, w - 32, 18); g.fillRect(16, h / 2 + 48, w - 32, 18);
    });
    const hq = new T.Mesh(new T.PlaneGeometry(6.4, 6.4), new T.MeshLambertMaterial({ map: mark }));
    hq.position.set(-78, LAND_Y + 21.4, -32 + 7 + 0.12);
    scene.add(hq); signs.push(hq);
    // 광장 전광판 화면 (날씨 그림만)
    const scr = textTexture(512, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2E6E9E'); gr.addColorStop(1, '#1F4F78');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#FFD86B'; g.beginPath(); g.arc(150, 128, 54, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(250, 150, 40, 0, Math.PI * 2); g.arc(300, 136, 52, 0, Math.PI * 2); g.arc(354, 152, 38, 0, Math.PI * 2); g.fill();
      g.fillRect(250, 150, 104, 40);
    });
    const screen = new T.Mesh(new T.PlaneGeometry(9.2, 4.7), new T.MeshBasicMaterial({ map: scr, fog: true }));
    screen.position.set(PLAZA.x, LAND_Y + 7.7, PLAZA.z - 7.55);
    scene.add(screen);
    // 전광판 뉴스: 변형마다 한 장 (none은 날씨 그림)
    NEWS.tex.none = scr;
    for (const [v, lines] of Object.entries(WORLD_SIGNS.news)) {
      NEWS.tex[v] = textTexture(1024, 512, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#203247'); gr.addColorStop(1, '#16222F');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.fillStyle = '#C9473A'; g.fillRect(56, 70, 14, h - 140);
        g.fillStyle = '#FFFFFF'; g.textAlign = 'left'; g.textBaseline = 'middle';
        const size = Math.min(...lines.map((t) => fitText(g, t, w - 160, 118, '700')));
        g.font = `700 ${size}px "Noto Sans KR"`;
        lines.forEach((t, i) => g.fillText(t, 104, h / 2 + (i - (lines.length - 1) / 2) * size * 1.32));
      });
    }
    NEWS.screen = screen;
    showNews(NEWS.cur);
    // 변형 묶음의 글씨판 (팻말·안내판·쪽지·현수막·전단)
    for (const q of signQueue.splice(0)) {
      const tex = textTexture(q.px[0], q.px[1], q.draw);
      const mat = q.basic ? new T.MeshBasicMaterial({ map: tex, fog: true }) : new T.MeshLambertMaterial({ map: tex });
      const m = new T.Mesh(new T.PlaneGeometry(q.w, q.h), mat);
      m.position.set(q.x, q.y - (q.holder.userData.pivot || 0), q.z);
      m.rotation.y = q.ry;
      m.receiveShadow = true;
      q.holder.add(m); signs.push(m);
    }
  }

  /** 장면 하나를 w×h 캔버스로: 두 배로 그린 뒤 줄여서 계단 현상을 없앤다 (사진대지 사진·증명사진) */
  function toCanvas(scn, cam, w, h) {
    const ss = 2, W2 = w * ss, H2 = h * ss;
    if (!snapRT || snapRT.width !== W2 || snapRT.height !== H2) {
      snapRT?.dispose();
      snapRT = new T.WebGLRenderTarget(W2, H2);
      snapRT.texture.encoding = T.sRGBEncoding;
      snapBuf = new Uint8Array(W2 * H2 * 4);
    }
    renderer.setRenderTarget(snapRT);
    renderer.render(scn, cam);
    renderer.readRenderTargetPixels(snapRT, 0, 0, W2, H2, snapBuf);
    renderer.setRenderTarget(null);
    const big = document.createElement('canvas');
    big.width = W2; big.height = H2;
    const bg = big.getContext('2d'), img = bg.createImageData(W2, H2), row = W2 * 4;
    for (let y = 0; y < H2; y++) img.data.set(snapBuf.subarray((H2 - 1 - y) * row, (H2 - y) * row), y * row);   // 위아래 뒤집기
    bg.putImageData(img, 0, 0);
    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    const g = out.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(big, 0, 0, w, h);
    return out;
  }

  return {
    renderer, scene, camera, resize, render, addSigns,
    canStand, groundHeight, onLand,
    map: { solids: solids.filter((o) => !o.f), roads },            // 미니맵이 그릴 바닥 모양 (변형 묶음은 빼고)
    /** 뒤 장면 바꾸기. o.blend: 그 초 동안 지금 자리에서 부드럽게 옮겨 간다 */
    setShot(name, o = {}) {
      if (o.blend && curCam.ok && name && shotName && name !== shotName) {
        const to = SHOTS[name](W / H, 0);
        const dist = curCam.pos.distanceTo(_tgt.set(...to.pos));
        blendFrom = { pos: curCam.pos.toArray(), target: curCam.target.toArray(), fov: curCam.fov, t0: null, dur: o.blend, lift: Math.min(26, dist * 0.12) };
      } else if (name !== shotName || !o.blend) blendFrom = null;
      shotName = name;
      if (!name) { curCam.ok = false; camera.clearViewOffset(); camera.aspect = W / H; camera.updateProjectionMatrix(); }   // 걷기: 화면 자르기를 푼다
    },
    shot: () => shotName,
    /** 정해 둔 자리에서 보기 (변형 사진 모음용) */
    setView(pos, target, fov = 40) { SHOTS.view = () => ({ pos, target, fov }); blendFrom = null; shotName = 'view'; },
    setWorld,
    /** 지금 마을 모습: 층별 변형 · 묶음별 켜진 정도 · 강물·배수구 물 · 전광판 */
    worldState() {
      return {
        looks: { ...looks }, feats: Object.fromEntries(Object.entries(FEAT).map(([n, F]) => [n, Math.round(F.k * 1000) / 1000])),
        murk: Math.round(RIVERV.murk.k * 1000) / 1000, plume: Math.round(RIVERV.plume.k * 1000) / 1000, news: NEWS.cur,
        busy: !!FEAT.busy && FEAT.busy.k, settled: Object.values(FEAT).every((F) => F.k === F.want) && Object.values(RIVERV).every((v) => v.t >= 1) && !NEWS.next,
        signs: signs.length, pending: signQueue.length,
      };
    },
    /** 지금 보이는 묶음 이름들 (환경음이 고른다) */
    featsOn() { const on = new Set(); for (const [n, F] of Object.entries(FEAT)) if (F.k > 0.5) on.add(n); return on; },
    /** 카메라가 옮겨 가는 중이거나 마을이 바뀌는 중 (조용한 화면에서 덜 그릴지 정할 때) */
    busy() { return !!blendFrom || Object.values(FEAT).some((F) => F.k !== F.want) || Object.values(RIVERV).some((v) => v.t < 1) || !!NEWS.next; },
    LOOKS,
    /** 점검용: 묶음마다 켜진 정도 · 보이는지 · 그물(mesh) 수 · 장면에 붙었는지 */
    featInfo() {
      return Object.fromEntries(Object.entries(FEAT).map(([n, F]) => {
        let meshes = 0;
        F.group.traverse((o) => { if (o.isMesh) meshes++; });
        return [n, { k: F.k, visible: F.group.visible, meshes, inScene: !!F.group.parent }];
      }));
    },
    /** 점검용: 정한 시각으로 한 장 그려 화소를 읽는다 (같은 시각이면 물결·연기도 같게 그려진다) */
    readPixels(t) {
      render(t);
      const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      const buf = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
      return { w, h, buf };
    },
    /**
     * 사진 한 장: 정해 둔 장면(SHOTS)에서 지금 마을을 w×h 캔버스로 찍는다 (장 끝 사진대지).
     * 두 배로 그린 뒤 줄여서 계단 현상을 없앤다. 화면 카메라는 다음 장면 그릴 때 제자리로 돌아온다.
     */
    snapshot(name, w, h, t = 0) {
      const s = (SHOTS[name] || SHOTS.overview)(w / h, t);
      camera.position.set(...s.pos);
      camera.lookAt(_tgt.set(...s.target));
      camera.fov = s.fov; camera.aspect = w / h; camera.clearViewOffset(); camera.updateProjectionMatrix();
      const out = toCanvas(scene, camera, w, h);
      if (shotName) applyShot(lastShotT);        // 화면 카메라를 바로 되돌린다(다음 장면까지 기다리지 않게)
      return out;
    },
    /** 증명사진 한 장: 안건을 들고 온 사람(ch1.mjs from.look)을 w×h 캔버스로 (js/portrait.js) */
    portrait(look, w, h) {
      const p = portraitScene(T, look);
      const out = toCanvas(p.scene, p.camera, w, h);
      p.dispose();
      return out;
    },
    setFrame(x, y) { frame = { x, y }; },
    /** 화질 바꾸기 (느린 기기에서 js/perf.js가 낮춘다): pixelRatio 해상도 배율 · shadows 그림자 */
    setQuality({ pixelRatio, shadows }) {
      if (pixelRatio && pixelRatio !== renderer.getPixelRatio()) { renderer.setPixelRatio(pixelRatio); resize(); }
      if (shadows != null && shadows !== renderer.shadowMap.enabled) {
        renderer.shadowMap.enabled = shadows; sun.castShadow = shadows; renderer.shadowMap.needsUpdate = true;
        scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });   // 그림자 셰이더를 다시 만든다(한 번)
      }
    },
    /** 처음에 한 번: 숨어 있는 변형 묶음까지 셰이더를 미리 만들어 둔다(결재 뒤 카메라가 날 때 덜 멈칫하게) */
    warmUp() {
      const all = Object.values(FEAT), was = all.map((F) => F.group.visible);
      for (const F of all) F.group.visible = true;
      try { renderer.compile(scene, camera); } catch (e) { /* 못 해도 그만 */ }
      all.forEach((F, i) => { F.group.visible = was[i]; });
    },
    info() { return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; },
  };
}

/* ── 하늘 돔 (위: 파랑 → 지평선: 오후의 따뜻한 안개빛). 카메라를 따라다닌다 ── */
function makeSky({ top, mid, horizon }) {
  const g = new T.SphereGeometry(1300, 32, 16);
  const p = g.attributes.position;
  const cT = lin(top), cM = lin(mid), cH = lin(horizon), c = new T.Color();
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const e = p.getY(i) / 1300;                     // -1 ~ 1 (높이각)
    if (e < 0.02) c.copy(cH);
    else if (e < 0.22) c.copy(cH).lerp(cM, (e - 0.02) / 0.2);
    else c.copy(cM).lerp(cT, Math.min(1, (e - 0.22) / 0.5));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -1;
  m.onBeforeRender = (r, s, cam) => m.position.copy(cam.position);
  return m;
}
function textTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.encoding = T.sRGBEncoding;
  t.anisotropy = 4;
  return t;
}
/** 글씨가 maxW 안에 들어가도록 크기를 줄여 g.font를 맞춘다 */
function fitText(g, text, maxW, size, weight = '700', family = '"Noto Sans KR"') {
  let px = Math.round(size);
  g.font = `${weight} ${px}px ${family}`;
  while (px > 8 && g.measureText(text).width > maxW) { px -= 2; g.font = `${weight} ${px}px ${family}`; }
  return px;
}
