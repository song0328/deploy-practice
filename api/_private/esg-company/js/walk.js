/* ═══════════════════════════════════════════════════════════════
   walk.js — ENK 마을 걷기: 1인칭 걷기 · 떠다니는 조이스틱 · 둘러보기 · 점프
             · 조망 전환 · 미니맵 · 장소 이름표
   · 놀이도시 js/explore.js를 옮겨 와 고침. 걷기 수치와 조작 규칙은 같다(WALK_CFG)
   · 화면에 설명 글을 띄우지 않는다 — 장소 이름표와 지도 위 장소 이름만
   ═══════════════════════════════════════════════════════════════ */
import { SPOTS, SPAWN, EYE, BOUNDS, RIVER, BRIDGE, FOOTBRIDGE, nb, sb } from './world.js';

const T = window.THREE;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (t) => t * t * (3 - 2 * t);

export const WALK_CFG = {
  walk: 12, run: 14,              // 맵 단위/초 (걷기, 질주)
  jump: 5.6, airJump: 5.2,        // 첫 점프·공중 재점프 수직 속도
  air: 0.6,                       // 공중 이동 배율
  gravity: 16, eye: EYE,          // 중력, 눈높이
  look: 0.0024, drag: 0.004,      // 마우스 잠금 감도, 끌기 감도
};
/** 기기별 시야각과 조이스틱 반지름(px) — 놀이도시와 같은 값 */
export const DEVICE_MAP = {
  phone: { fov: 70, joyR: 52 },
  tablet: { fov: 58, joyR: 72 },
  pc: { fov: 55, joyR: 58 },
};
/** 기기 판단: 주소의 ?device=phone|tablet|pc, 없으면 화면으로 */
export function detectDevice(q = new URLSearchParams(location.search)) {
  let touch = matchMedia('(pointer: coarse)').matches;
  const asked = q.get('device');
  const auto = touch
    ? (Math.min(screen.width, screen.height) < 600 ? 'phone' : 'tablet')
    : (innerWidth < 640 ? 'phone' : innerWidth <= 1024 ? 'tablet' : 'pc');
  const device = DEVICE_MAP[asked] ? asked : auto;
  if (device !== 'pc') touch = true;          // 폰·태블릿 배치는 늘 터치 조작
  return { device, touch };
}

/* 지도 색 — 1단계에서 고른 따뜻한 종이 서류(①A) 톤 */
const MAPC = {
  land: '#EFE6D3', yard: '#E2D7C1', water: '#A9C1C8', waterEdge: '#86A3AD',
  side: '#DCD0B8', road: '#C9BB9F', build: '#B2A790', tall: '#9C907A', fence: '#8C8270',
  tree: '#A8B78D', ink: '#23201B', paper: '#F3EBDC', seal: '#B4523A',
};

export function createWalker(world, { device, touch, $ = (id) => document.getElementById(id) }) {
  const camera = world.camera, canvas = world.renderer.domElement;
  const CFG = DEVICE_MAP[device];
  camera.fov = CFG.fov; camera.updateProjectionMatrix();

  // 조망: 남서쪽 위에서 공장·강·마을을 한눈에 (폰 세로는 더 멀리)
  const HOME = { theta: -0.47, phi: 0.64, dist: device === 'phone' ? 290 : 205, x: 6, y: 2, z: -14 };
  const orbit = { theta: HOME.theta, phi: HOME.phi, dist: HOME.dist, target: new T.Vector3(HOME.x, HOME.y, HOME.z) };
  const walk = {
    pos: new T.Vector3(SPAWN.x, world.groundHeight(SPAWN.x, SPAWN.z, 0) + EYE, SPAWN.z),
    yaw: SPAWN.yaw, pitch: -0.05, vy: 0, keys: {}, jumps: 0, bob: 0, turnTo: null, stick: { x: 0, y: 0 },
  };
  const S = { mode: 'orbit', walking: false, here: null, visited: new Set(), mapOpen: false, active: true };   // active: 이야기 화면 중엔 꺼 둔다

  /* ═══════════ 조망 카메라 ═══════════ */
  let trip = null;
  function applyOrbit() {
    const { theta, phi, dist, target } = orbit;
    camera.position.set(
      target.x + dist * Math.cos(phi) * Math.sin(theta),
      target.y + dist * Math.sin(phi),
      target.z + dist * Math.cos(phi) * Math.cos(theta));
    camera.lookAt(target);
  }
  function clampOrbit() {
    orbit.phi = clamp(orbit.phi, 0.22, 1.35);
    orbit.dist = clamp(orbit.dist, 26, 380);
    orbit.target.x = clamp(orbit.target.x, BOUNDS.minX + 10, BOUNDS.maxX);
    orbit.target.z = clamp(orbit.target.z, BOUNDS.minZ + 4, BOUNDS.maxZ - 10);
  }
  function panMap(dx, dy) {
    const scale = (2 * orbit.dist * Math.tan((camera.fov * Math.PI) / 360)) / innerHeight;
    const c = Math.cos(orbit.theta), s = Math.sin(orbit.theta);
    orbit.target.x += (-dx * c - dy * s) * scale;
    orbit.target.z += (dx * s - dy * c) * scale;
    clampOrbit();
  }
  function focusMap(view, now) {
    const to = { theta: view.theta ?? orbit.theta, phi: view.phi ?? 0.8, dist: view.dist, x: view.x, y: view.y ?? 2, z: view.z };
    trip = { at: now, from: { theta: orbit.theta, phi: orbit.phi, dist: orbit.dist, x: orbit.target.x, y: orbit.target.y, z: orbit.target.z }, to };
  }
  function updateTrip(now) {
    if (!trip) return;
    const t = Math.min(1, (now - trip.at) / 700), k = smooth(t), { from, to } = trip;
    for (const key of ['theta', 'phi', 'dist']) orbit[key] = from[key] + (to[key] - from[key]) * k;
    orbit.target.set(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k, from.z + (to.z - from.z) * k);
    if (t === 1) trip = null;
  }

  /* ═══════════ 카메라 부드러운 전환 ═══════════ */
  const blend = { on: false, at: 0, dur: 0.6, pos: new T.Vector3(), quat: new T.Quaternion() };
  const _q = new T.Quaternion();
  function startBlend(dur, now) {
    blend.on = true; blend.at = now; blend.dur = dur;
    blend.pos.copy(camera.position); blend.quat.copy(camera.quaternion);
  }
  function applyBlend(now) {
    if (!blend.on) return;
    const k = smooth(Math.min(1, (now - blend.at) / 1000 / blend.dur));
    camera.position.lerpVectors(blend.pos, camera.position, k);
    _q.copy(blend.quat).slerp(camera.quaternion, k);
    camera.quaternion.copy(_q);
    if (k >= 1) blend.on = false;
  }

  /* ═══════════ 손가락·마우스 ═══════════ */
  const pointers = new Map();
  let gesture = null, downAt = null, clock = 0;
  const readGesture = () => {
    const p = [...pointers.values()];
    if (!p.length) return null;
    return {
      x: p.reduce((s, v) => s + v.x, 0) / p.length, y: p.reduce((s, v) => s + v.y, 0) / p.length,
      distance: p.length > 1 ? Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y) : 0, count: p.length,
    };
  };
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // 떠다니는 조이스틱: 화면 왼쪽 아무 데나 누르면 그 자리에 생긴다. 끝까지 밀면 질주
  const JOY_R = CFG.joyR;
  document.documentElement.style.setProperty('--joy', JOY_R * 2 + 16 + 'px');
  const joy = { id: null, ox: 0, oy: 0, el: $('joy'), knob: $('joyKnob') };
  function joyStart(e) {
    joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY;
    joy.el.style.left = joy.ox + 'px'; joy.el.style.top = joy.oy + 'px';
    joy.knob.style.transform = 'translate(-50%,-50%)';
    joy.el.hidden = false;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* 합성 이벤트 */ }
  }
  function joyMove(e) {
    let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy;
    const d = Math.hypot(dx, dy);
    if (d > JOY_R) { dx *= JOY_R / d; dy *= JOY_R / d; }
    joy.knob.style.transform = `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px))`;
    const m = Math.min(1, d / JOY_R), dead = 0.12, len = Math.max(Math.hypot(dx, dy), 1e-6);
    walk.stick.x = m < dead ? 0 : (dx / len) * (m - dead) / (1 - dead);
    walk.stick.y = m < dead ? 0 : (-dy / len) * (m - dead) / (1 - dead);
    joy.el.classList.toggle('run', m > 0.94);
  }
  function joyEnd() {
    if (joy.id === null) return;
    try { if (canvas.hasPointerCapture(joy.id)) canvas.releasePointerCapture(joy.id); } catch (err) { /* 무시 */ }
    joy.id = null; walk.stick.x = walk.stick.y = 0;
    joy.el.hidden = true; joy.el.classList.remove('run');
  }

  // 노트북으로 잘못 알아본 태블릿(키보드·트랙패드를 단 iPad, '데스크톱 사이트' 모드 등)도 손가락이 닿는 순간 터치 조작으로
  function becomeTouch() {
    touch = true;
    document.body.classList.add('touch');
    if (document.pointerLockElement === canvas) document.exitPointerLock?.();
    refreshUi();
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!S.active || S.mapOpen || ![0, 1, 2].includes(e.button)) return;
    if (e.pointerType === 'touch' && !touch) becomeTouch();
    trip = null;
    if (S.walking && (e.pointerType === 'touch' || device !== 'pc') && joy.id === null && e.clientX < innerWidth * 0.45) { joyStart(e); return; }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button !== 0 || e.shiftKey });
    downAt = { x: e.clientX, y: e.clientY, t: performance.now() };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* 합성 이벤트 */ }
    gesture = readGesture();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId === joy.id) { joyMove(e); return; }
    if (S.walking && document.pointerLockElement === canvas) {
      walk.yaw -= e.movementX * WALK_CFG.look;
      walk.pitch = clamp(walk.pitch - e.movementY * WALK_CFG.look, -1.15, 1.15);
      walk.turnTo = null;
      return;
    }
    const p = pointers.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    const next = readGesture();
    if (gesture && next.count === gesture.count) {
      const dx = next.x - gesture.x, dy = next.y - gesture.y;
      if (S.walking) {
        const sens = e.pointerType === 'touch' ? WALK_CFG.drag * 1.3 : WALK_CFG.drag;
        walk.yaw -= dx * sens;
        walk.pitch = clamp(walk.pitch - dy * sens, -1.15, 1.15);
        walk.turnTo = null;
      } else if (next.count > 1) {
        panMap(dx, dy);
        if (gesture.distance > 8 && next.distance > 8) orbit.dist *= gesture.distance / next.distance;
        clampOrbit();
      } else if (p.pan || e.shiftKey) panMap(dx, dy);
      else { orbit.theta -= dx * 0.005; orbit.phi += dy * 0.004; clampOrbit(); }
    }
    gesture = next;
  });
  function releasePointer(e) {
    if (e.pointerId === joy.id) { joyEnd(); return; }
    pointers.delete(e.pointerId);
    gesture = readGesture();
    try { if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    // 노트북: 걷는 중 화면을 클릭(끌지 않음)하면 마우스를 잠근다
    if (e.type === 'pointerup' && downAt && S.walking && !touch && document.pointerLockElement !== canvas &&
        Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) < 5 && performance.now() - downAt.t < 350) requestLock();
    downAt = null;
  }
  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);
  canvas.addEventListener('lostpointercapture', (e) => { if (e.pointerId === joy.id) joyEnd(); pointers.delete(e.pointerId); gesture = readGesture(); });
  canvas.addEventListener('wheel', (e) => {
    if (!S.active || S.walking) return;
    e.preventDefault();
    trip = null;
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
    orbit.dist *= Math.exp(clamp(delta, -300, 300) * 0.0015);
    clampOrbit();
  }, { passive: false });

  let lockBlocked = false;
  function requestLock() {
    if (touch || lockBlocked || !canvas.requestPointerLock) return;
    try {
      const r = canvas.requestPointerLock();
      if (r && r.catch) r.catch(() => { lockBlocked = true; });
    } catch (err) { lockBlocked = true; }
  }
  document.addEventListener('pointerlockerror', () => { lockBlocked = true; });
  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === canvas;
    canvas.classList.toggle('locked', locked);
    if (!locked) clearMovement();            // Esc: 마우스만 풀고 걷기는 그대로
  });

  /* ═══════════ 키보드 ═══════════ */
  const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight']);
  addEventListener('keydown', (e) => {
    if (!S.active) return;
    if (e.code === 'Escape') { if (S.mapOpen) setMapOpen(false); return; }
    if (e.code === 'KeyM' && !e.repeat) { toggleView(); return; }
    if (S.walking && !S.mapOpen && MOVE_KEYS.has(e.code)) {
      e.preventDefault();
      walk.keys[e.code] = true;
      if (e.code === 'Space' && !e.repeat) jump();
    }
  });
  addEventListener('keyup', (e) => { walk.keys[e.code] = false; });
  function clearMovement() { walk.keys = {}; pointers.clear(); gesture = null; joyEnd(); }
  addEventListener('blur', clearMovement);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearMovement(); });

  /* ═══════════ 걷기 ↔ 조망 ═══════════ */
  function enterWalk(blendSec = 0.55) {
    trip = null; setMapOpen(false); clearMovement(); keepClear();
    if (blendSec) startBlend(blendSec, clock);
    S.walking = true; S.mode = 'walk'; S.here = undefined;
    document.activeElement?.blur?.();
    document.body.classList.add('walking');
    refreshUi();
  }
  function exitWalk() {
    S.walking = false; S.mode = 'orbit'; clearMovement(); walk.vy = 0;
    walk.pos.y = world.groundHeight(walk.pos.x, walk.pos.z, walk.pos.y - EYE) + EYE;
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    document.body.classList.remove('walking');
    // 걷던 자리를 내려다보게
    orbit.target.set(walk.pos.x, 2, walk.pos.z);
    orbit.theta = walk.yaw; orbit.dist = Math.max(orbit.dist, 90); orbit.phi = Math.max(orbit.phi, 0.7);
    clampOrbit();
    startBlend(0.6, clock);
    setMapOpen(false); setPlace(null);
    refreshUi();
  }
  const toggleView = () => (S.walking ? exitWalk() : enterWalk());
  $('viewBtn').addEventListener('click', toggleView);
  $('jumpBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); if (S.walking) jump(); });

  /* ═══════════ 걷기 물리 (놀이도시 규칙 그대로) ═══════════ */
  function keepClear() {
    const feet = walk.pos.y - EYE;
    if (world.canStand(walk.pos.x, walk.pos.z, feet)) return;
    let safe = { x: SPAWN.x, z: SPAWN.z };
    search: for (let radius = 0.5; radius <= 14; radius += 0.5) {
      for (let a = 0; a < 16; a++) {
        const h = walk.yaw + (a * Math.PI) / 8;
        const x = walk.pos.x - Math.sin(h) * radius, z = walk.pos.z - Math.cos(h) * radius;
        if (world.canStand(x, z, world.groundHeight(x, z, 0))) { safe = { x, z }; break search; }
      }
    }
    walk.pos.set(safe.x, world.groundHeight(safe.x, safe.z, 0) + EYE, safe.z);
    walk.vy = 0;
  }
  function jump() {
    const floor = world.groundHeight(walk.pos.x, walk.pos.z, walk.pos.y - EYE) + EYE + 0.02;
    if (walk.pos.y <= floor) { walk.vy = WALK_CFG.jump; walk.jumps = 1; }
    else if (walk.jumps === 1) { walk.vy = WALK_CFG.airJump; walk.jumps = 2; }
  }
  function stepWalk(dt) {
    const key = walk.keys;
    let forward = Number(!!(key.KeyW || key.ArrowUp)) - Number(!!(key.KeyS || key.ArrowDown));
    let right = Number(!!(key.KeyD || key.ArrowRight)) - Number(!!(key.KeyA || key.ArrowLeft));
    const length = Math.hypot(forward, right) || 1;
    forward /= length; right /= length;                         // 대각선 속도 정규화
    let speed = (key.ShiftLeft || key.ShiftRight) ? WALK_CFG.run : WALK_CFG.walk;
    const sm = Math.hypot(walk.stick.x, walk.stick.y);
    if (sm > 0 && !forward && !right) {
      forward = walk.stick.y; right = walk.stick.x;
      if (sm > 1) { forward /= sm; right /= sm; }
      speed = sm > 0.92 ? WALK_CFG.run : WALK_CFG.walk;
    }
    const feet0 = walk.pos.y - EYE;
    const airborne = walk.pos.y > world.groundHeight(walk.pos.x, walk.pos.z, feet0) + EYE + 0.01;
    if (airborne) speed *= WALK_CFG.air;
    const dx = (-Math.sin(walk.yaw) * forward + Math.cos(walk.yaw) * right) * speed * dt;
    const dz = (-Math.cos(walk.yaw) * forward - Math.sin(walk.yaw) * right) * speed * dt;
    if (world.canStand(walk.pos.x + dx, walk.pos.z, feet0)) walk.pos.x += dx;   // X, Z 따로 → 벽을 따라 미끄러진다
    if (world.canStand(walk.pos.x, walk.pos.z + dz, feet0)) walk.pos.z += dz;
    const floor = world.groundHeight(walk.pos.x, walk.pos.z, walk.pos.y - EYE) + EYE;
    walk.pos.y += walk.vy * dt - 7 * dt * dt;
    walk.vy -= WALK_CFG.gravity * dt;
    if (walk.pos.y <= floor) {
      walk.pos.y = floor; walk.vy = 0; walk.jumps = 0;
      walk.bob = (forward || right) ? walk.bob + dt * (speed === WALK_CFG.run ? 16 : 10) : 0;
    } else if (walk.jumps === 0 && walk.pos.y > floor + 0.05) {
      walk.jumps = 1;                 // 턱에서 걸어 내려가도 공중 재점프 한 번은 남긴다
    }
  }
  function turnToward(dt) {
    if (walk.turnTo === null) return;
    let d = walk.turnTo - walk.yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    if (Math.abs(d) < 0.01) { walk.yaw = walk.turnTo; walk.turnTo = null; return; }
    walk.yaw += d * Math.min(1, dt * 7);
    walk.pitch *= 1 - Math.min(1, dt * 4);
  }
  function placeWalkCamera() {
    camera.position.copy(walk.pos);
    const bob = walk.bob ? Math.sin(walk.bob) * 0.12 : 0;
    camera.position.y += bob;
    camera.lookAt(walk.pos.x - Math.sin(walk.yaw), walk.pos.y + Math.tan(walk.pitch) + bob, walk.pos.z - Math.cos(walk.yaw));
  }

  /* ═══════════ 장소 이름표 ═══════════ */
  const tag = $('placeTag'), tagName = $('placeName'), tagFact = $('placeFact');
  let factOf = null;                                   // (장소) => 지금 마을 모습에서 눈에 보이는 한 줄 (이야기 · ?picks 때만)
  let onPlace = null;                                  // (장소) => 걷다가 장소에 들어선 순간 (이야기: 현장 수첩 도장)
  let marked = null;                                   // (장소 id) => 도장 찍힌 곳인지 (미니맵 점을 인주색으로)
  function setPlace(spot) {
    if (spot === S.here) return;
    S.here = spot;
    if (spot) { S.visited.add(spot.id); tagName.textContent = spot.name; if (tagFact) tagFact.textContent = factOf?.(spot) || ''; }
    tag.classList.toggle('on', !!spot);
    if (spot && S.walking && S.active) onPlace?.(spot);
  }
  function checkPlace() {
    let best = null, bd = Infinity;
    for (const s of SPOTS) {
      const d = Math.hypot(walk.pos.x - s.x, walk.pos.z - s.z);
      if (d < s.r && d < bd) { bd = d; best = s; }
    }
    setPlace(best);
  }

  /* ═══════════ 미니맵 (종이 지도) ═══════════ */
  const MAP = { x0: BOUNDS.minX - 4, x1: BOUNDS.maxX + 6, z0: BOUNDS.minZ - 4, z1: BOUNDS.maxZ + 4, s: 3 };
  let base = null, baseDirty = false, lastPaint = -1e9;
  function paintBase() {
    const c = document.createElement('canvas');
    c.width = Math.round((MAP.x1 - MAP.x0) * MAP.s); c.height = Math.round((MAP.z1 - MAP.z0) * MAP.s);
    const g = c.getContext('2d');
    g.setTransform(MAP.s, 0, 0, MAP.s, -MAP.x0 * MAP.s, -MAP.z0 * MAP.s);   // 이제부터 월드 좌표
    g.fillStyle = MAPC.land; g.fillRect(MAP.x0, MAP.z0, MAP.x1 - MAP.x0, MAP.z1 - MAP.z0);
    g.fillStyle = MAPC.yard; g.fillRect(-80, -124, 176, 104); g.fillRect(58, -76, 40, 60);
    // 강과 바다
    g.beginPath();
    for (let x = MAP.x0 - 2; x <= RIVER.mouthX; x += 2) g.lineTo(x, nb(x));
    g.lineTo(RIVER.mouthX, MAP.z0 - 2); g.lineTo(MAP.x1 + 2, MAP.z0 - 2);
    for (let x = MAP.x1 + 2; x >= MAP.x0 - 2; x -= 2) g.lineTo(x, sb(Math.min(x, RIVER.mouthX + 4)));
    g.closePath();
    g.fillStyle = MAPC.water; g.fill();
    g.strokeStyle = MAPC.waterEdge; g.lineWidth = 0.6; g.stroke();
    // 길
    g.lineCap = 'butt';
    for (const [x1, z1, x2, z2, w] of world.map.roads) {
      g.strokeStyle = MAPC.side; g.lineWidth = w + 3.2;
      g.beginPath(); g.moveTo(x1, z1); g.lineTo(x2, z2); g.stroke();
    }
    for (const [x1, z1, x2, z2, w] of world.map.roads) {
      g.strokeStyle = MAPC.road; g.lineWidth = w;
      g.beginPath(); g.moveTo(x1, z1); g.lineTo(x2, z2); g.stroke();
    }
    g.fillStyle = MAPC.road; g.fillRect(BRIDGE.x - 4.6, BRIDGE.z1, 9.2, BRIDGE.z2 - BRIDGE.z1);
    g.fillStyle = '#B79B76'; g.fillRect(FOOTBRIDGE.x - 2.1, FOOTBRIDGE.z1, 4.2, FOOTBRIDGE.z2 - FOOTBRIDGE.z1);
    // 건물·울타리·나무
    for (const o of world.map.solids) {
      const h = o.top - o.bottom;
      if (o.k) {
        if (o.r >= 1.6 && h > 2.5) { g.fillStyle = h > 12 ? MAPC.tall : MAPC.build; g.beginPath(); g.arc(o.x, o.z, o.r, 0, Math.PI * 2); g.fill(); }
        else if (o.r > 0.46 && o.r < 1.4 && h > 3) { g.fillStyle = MAPC.tree; g.beginPath(); g.arc(o.x, o.z, o.r * 1.9, 0, Math.PI * 2); g.fill(); }
        continue;
      }
      const thin = Math.min(o.hw, o.hd) < 0.3;
      if (!thin && h < 2.5) continue;                       // 차·낮은 더미는 그리지 않는다
      g.save(); g.translate(o.x, o.z); g.rotate(-Math.atan2(o.s, o.c));
      if (thin) { g.fillStyle = MAPC.fence; g.fillRect(-o.hw, -Math.max(o.hd, 0.25), o.hw * 2, Math.max(o.hd, 0.25) * 2); }
      else { g.fillStyle = h > 12 ? MAPC.tall : MAPC.build; g.fillRect(-o.hw, -o.hd, o.hw * 2, o.hd * 2); }
      g.restore();
    }
    base = c; baseDirty = false;
  }

  const mini = $('miniMap'), mctx = mini.getContext('2d');
  const big = $('bigMap'), bctx = big.getContext('2d'), mapLayer = $('mapLayer');
  document.documentElement.style.setProperty('--map-ratio', String((MAP.x1 - MAP.x0) / (MAP.z1 - MAP.z0)));
  let miniView = { cx: 0, cz: 0, w: 1, h: 1, px: 1 };       // 작은 지도가 보여 주는 월드 범위
  const sizes = new Map();                                    // 캔버스 크기는 화면이 바뀔 때만 다시 잰다
  function sizeCanvas(cv) {
    if (sizes.has(cv)) return sizes.get(cv);
    const r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const out = { w, h, dpr };
    if (r.width > 0) sizes.set(cv, out);
    return out;
  }
  function drawArrow(g, x, y, yaw, size) {
    g.save(); g.translate(x, y); g.rotate(-yaw);              // 위쪽이 북쪽(-z), yaw 0이면 위를 본다
    g.fillStyle = MAPC.seal; g.strokeStyle = MAPC.paper; g.lineWidth = size * 0.22; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(0, -size); g.lineTo(size * 0.68, size * 0.72); g.lineTo(0, size * 0.34); g.lineTo(-size * 0.68, size * 0.72); g.closePath();
    g.stroke(); g.fill(); g.restore();
  }
  function drawSpot(g, x, y, s, r) {
    const seen = marked ? marked(s.id) : S.visited.has(s.id);
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = seen ? (marked ? MAPC.seal : MAPC.ink) : MAPC.paper; g.fill();
    g.lineWidth = r * 0.42; g.strokeStyle = MAPC.ink; g.stroke();
  }
  function paintMini() {
    if (!base || baseDirty) paintBase();
    const { w, h, dpr } = sizeCanvas(mini);
    const span = device === 'phone' ? 120 : 140;             // 가로로 보이는 월드 길이
    const px = w / span, spanZ = h / px;
    const cx = S.walking ? walk.pos.x : orbit.target.x, cz = S.walking ? walk.pos.z : orbit.target.z;
    miniView = { cx, cz, w: span, h: spanZ, px };
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.fillStyle = MAPC.land; mctx.fillRect(0, 0, w, h);
    const sx = (cx - span / 2 - MAP.x0) * MAP.s, sy = (cz - spanZ / 2 - MAP.z0) * MAP.s;
    mctx.imageSmoothingEnabled = true;
    mctx.drawImage(base, sx, sy, span * MAP.s, spanZ * MAP.s, 0, 0, w, h);
    // 장소: 보이면 그 자리에, 밖이면 가장자리에 작은 점
    const pad = 7 * dpr;
    for (const s of SPOTS) {
      let x = (s.x - cx) * px + w / 2, y = (s.z - cz) * px + h / 2;
      const out = x < pad || x > w - pad || y < pad || y > h - pad;
      if (out) {
        x = clamp(x, pad, w - pad); y = clamp(y, pad, h - pad);
        mctx.globalAlpha = 0.7; drawSpot(mctx, x, y, s, 2.6 * dpr); mctx.globalAlpha = 1;
      } else drawSpot(mctx, x, y, s, 4.2 * dpr);
    }
    if (S.walking) drawArrow(mctx, w / 2, h / 2, walk.yaw, 8 * dpr);
    else {
      mctx.strokeStyle = MAPC.seal; mctx.lineWidth = 2 * dpr;
      mctx.beginPath(); mctx.arc(w / 2, h / 2, 6 * dpr, 0, Math.PI * 2); mctx.stroke();
    }
  }
  // 펼친 지도: 지도 전체 + 장소 이름(명조)
  let bigView = { ox: 0, oy: 0, px: 1 };
  function paintBig() {
    if (!base || baseDirty) paintBase();
    const { w, h, dpr } = sizeCanvas(big);
    const px = Math.min(w / (MAP.x1 - MAP.x0), h / (MAP.z1 - MAP.z0));
    const ox = (w - (MAP.x1 - MAP.x0) * px) / 2, oy = (h - (MAP.z1 - MAP.z0) * px) / 2;
    bigView = { ox, oy, px };
    const P = (x, z) => [ox + (x - MAP.x0) * px, oy + (z - MAP.z0) * px];
    bctx.setTransform(1, 0, 0, 1, 0, 0);
    bctx.fillStyle = MAPC.land; bctx.fillRect(0, 0, w, h);
    bctx.drawImage(base, ox, oy, (MAP.x1 - MAP.x0) * px, (MAP.z1 - MAP.z0) * px);
    // 강 이름
    bctx.font = `700 ${Math.round(13 * dpr)}px "Noto Serif KR", serif`;
    bctx.textAlign = 'center'; bctx.textBaseline = 'middle';
    bctx.fillStyle = '#4F6D78';
    const [rx, ry] = P(-96, RIVER.zc(-96) + 1);
    bctx.save(); bctx.translate(rx, ry); bctx.rotate(Math.atan2(RIVER.zc(-88) - RIVER.zc(-104), 16));
    bctx.fillText('해 솔 강', 0, 0); bctx.restore();
    // 장소 점과 이름
    const fs = Math.round(clamp(px * 3.4, 12 * dpr, 16 * dpr));
    bctx.font = `700 ${fs}px "Noto Serif KR", serif`;
    for (const s of SPOTS) {
      const [x, y] = P(s.x, s.z);
      drawSpot(bctx, x, y, s, 5 * dpr);
      const below = s.id === 'station' || s.id === 'drain' || s.id === 'square';
      const ty = below ? y + 15 * dpr : y - 15 * dpr;
      bctx.lineWidth = 4 * dpr; bctx.strokeStyle = 'rgba(243,235,220,.92)'; bctx.lineJoin = 'round';
      bctx.strokeText(s.short, x, ty);
      bctx.fillStyle = MAPC.ink; bctx.fillText(s.short, x, ty);
    }
    const [mx, my] = P(S.walking ? walk.pos.x : orbit.target.x, S.walking ? walk.pos.z : orbit.target.z);
    if (S.walking) drawArrow(bctx, mx, my, walk.yaw, 10 * dpr);
    else { bctx.strokeStyle = MAPC.seal; bctx.lineWidth = 2.4 * dpr; bctx.beginPath(); bctx.arc(mx, my, 8 * dpr, 0, Math.PI * 2); bctx.stroke(); }
  }
  function setMapOpen(v) {
    if (S.mapOpen === v) return;
    S.mapOpen = v;
    mapLayer.hidden = !v;
    document.body.classList.toggle('map-open', v);
    if (v) { clearMovement(); if (document.pointerLockElement === canvas) document.exitPointerLock(); sizes.delete(big); paintBig(); }
  }
  // 작은 지도를 누르면 펼친다. 펼친 지도의 한 곳을 누르면 그쪽을 보고(걷기) 또는 그리로 날아가고(조망) 접는다
  mini.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); setMapOpen(true); });
  big.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    const r = big.getBoundingClientRect(), dpr = big.width / r.width;
    const x = MAP.x0 + ((e.clientX - r.left) * dpr - bigView.ox) / bigView.px;
    const z = MAP.z0 + ((e.clientY - r.top) * dpr - bigView.oy) / bigView.px;
    pointAt(x, z);
    setMapOpen(false);
  });
  mapLayer.addEventListener('pointerdown', (e) => { if (e.target === mapLayer) setMapOpen(false); });
  function pointAt(x, z) {
    if (S.walking) {
      const dx = x - walk.pos.x, dz = z - walk.pos.z;
      if (Math.hypot(dx, dz) > 1) {
        const want = Math.atan2(-dx, -dz);
        walk.turnTo = walk.yaw + Math.atan2(Math.sin(want - walk.yaw), Math.cos(want - walk.yaw));
      }
    } else {
      focusMap({ x: clamp(x, BOUNDS.minX + 10, BOUNDS.maxX), z: clamp(z, BOUNDS.minZ + 4, BOUNDS.maxZ - 10), dist: 90 }, clock);
    }
  }

  /* ═══════════ 화면 요소 ═══════════ */
  function refreshUi() {
    $('jumpBtn').hidden = !(S.walking && touch);
    $('crosshair').hidden = !S.walking;
    if (!S.walking) joyEnd();
  }

  /* ═══════════ 프레임 ═══════════ */
  function update(dt, now) {
    clock = now;
    if (S.walking) {
      if (!S.mapOpen) stepWalk(dt);
      turnToward(dt);
      placeWalkCamera();
      checkPlace();
    } else {
      updateTrip(now);
      applyOrbit();
    }
    applyBlend(now);
    if (now - lastPaint > (S.walking ? 66 : 40)) { paintMini(); lastPaint = now; }
    if (S.mapOpen && S.walking && walk.turnTo !== null) paintBig();
  }

  /** 첫 화면: 하늘에서 내려와 강변에 선다 · o.here: 카메라가 이미 걷는 눈높이에 와 있다(드론 비행 끝) → 그 자리에서 바로 */
  function begin(now = 0, o = {}) {
    clock = now;
    if (o.here) { enterWalk(0); placeWalkCamera(); return; }
    applyOrbit();
    enterWalk(1.3);
  }
  /** 강변 처음 자리로 (드론이 내려앉을 곳) */
  function reset() {
    walk.pos.set(SPAWN.x, world.groundHeight(SPAWN.x, SPAWN.z, 0) + EYE, SPAWN.z);
    walk.yaw = SPAWN.yaw; walk.pitch = -0.05; walk.vy = 0; walk.turnTo = null; walk.bob = 0;
  }
  /** 걷는 눈이 보는 곳 (드론이 마지막에 맞출 시선) */
  const eyeTarget = (d = 40) => new T.Vector3(walk.pos.x - Math.sin(walk.yaw) * d, walk.pos.y + Math.tan(walk.pitch) * d, walk.pos.z - Math.cos(walk.yaw) * d);

  /** 이야기 화면으로 갈 때 끄고, 걷기로 돌아올 때 켠다 */
  function setActive(v) {
    S.active = v;
    if (!v) {
      clearMovement(); setMapOpen(false); setPlace(null);
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      S.walking = false; S.mode = 'orbit';
      document.body.classList.remove('walking');
      refreshUi();
    }
  }

  return {
    S, walk, orbit, HOME, update, begin, reset, eyeTarget, setActive, setFacts(fn) { factOf = fn; }, setOnPlace(fn) { onPlace = fn; }, setMarked(fn) { marked = fn; sizes.clear(); lastPaint = -1e9; }, enterWalk, exitWalk, toggleView, jump, setMapOpen, pointAt, keepClear,
    paintMini, miniView: () => miniView,
    resize() { sizes.clear(); if (S.mapOpen) paintBig(); lastPaint = -1e9; },
  };
}
