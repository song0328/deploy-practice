/* ═══════════════════════════════════════════════════════════════
   main.js — 3D ENK 마을 하나를 띄우고, 그 위에서 이야기(js/story.js)를 돌린다. ?walk 일 때만 걷기(js/walk.js)
   · 주소 뒤에:  ?low  저사양(그림자·계단 보정 끔, 해상도 1배, 물결 격자 줄임)
                 ?device=phone|tablet|pc  기기 배치를 직접 고름
                 ?walk  이야기 없이 바로 걷기 (2단계 화면 · 걷기 검사용)
                 ?walk&picks=abca  고른 것(1장 결정 순서대로 a·b·c)대로 바뀐 마을을 걷기 (장소 한 줄도 뜸)
                 ?at=15&picks=abca  이야기를 그 차례(story.js STEPS 번호)부터, 그 고른 것으로 (검사·개발용)
                 ?mute  소리를 끈 채로 시작 (오른쪽 위 소리 단추로도 끄고 켠다)
                 ?fixedq  화질을 자동으로 낮추지 않음 (검사 사진용) · ?lag=40  한 판마다 40ms 늦춤 (느린 기기 흉내, 검사용)
   · 저사양(5단계): 느리면 해상도 → 그림자 순으로 한 단계씩 낮춘다(js/perf.js, 다시 올리지 않음).
     조용한 서류 화면(카메라·마을이 멈춰 있을 때)은 3D를 한 판 걸러 그린다. 넘겨 주세요 화면은 안 그린다
   · 5년 뒤 둘러보기는 학생이 걷지 않는다: 카메라가 달라진 곳을 차례로 찾아간다(story.js showTour)
     (2026-12-06 사용자 결정: "직접 이동 빼고". 걷기는 개발·검사용 ?walk 로만 남는다)
   · 점검용: window.Haesol (걷기) · window.Story (이야기 상태)
   ═══════════════════════════════════════════════════════════════ */
import { createHaesol, SPOTS, SPAWN, EYE, BOUNDS } from './world.js';
import { createWalker, detectDevice, WALK_CFG, DEVICE_MAP } from './walk.js';
import { createStory, worldOf } from './story.js';
import { CHAPTER, SPOT_FACTS } from '../story/ch1.mjs';
import { createSound, NEWS_CUE } from './sound.js';
import { createGovernor, qualityLevels } from './perf.js';

const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
const LOW = q.has('low');
const FIXEDQ = q.has('fixedq');
const LAG = Math.max(0, Number(q.get('lag')) || 0);
const WALK_ONLY = q.has('walk');
const { device, touch } = detectDevice(q);
document.body.classList.add('dev-' + device);
if (touch) document.body.classList.add('touch');
if (LOW) document.body.classList.add('low');

await document.fonts.ready;
try {
  await Promise.all([
    document.fonts.load('700 64px "Noto Sans KR"'), document.fonts.load('500 16px "Noto Sans KR"'),
    document.fonts.load('700 20px "Noto Serif KR"'), document.fonts.load('900 20px "Noto Serif KR"'),
  ]);
} catch (e) { /* 글꼴이 없어도 마을은 그린다 */ }

const canvas = $('stage');
const world = createHaesol(canvas, {
  shot: WALK_ONLY ? null : 'title', low: LOW,
  maxPixelRatio: touch ? 1.25 : 2,                // 놀이도시와 같은 상한 (터치 1.25 / PC 2)
});
world.addSigns();
world.warmUp();                                    // 숨은 변형 묶음까지 셰이더를 미리 (결재 뒤 처음 바뀔 때 덜 멈칫하게)
world.camera.near = 0.15;                          // 벽에 바짝 붙어도 벽이 잘려 보이지 않게
const walker = createWalker(world, { device, touch, $ });
// 느린 기기면 화질을 한 단계씩 낮춘다 (이야기에서만 — 걷기 검사는 화질을 그대로 본다)
const gov = WALK_ONLY || FIXEDQ ? null : createGovernor({
  levels: qualityLevels(world.renderer.getPixelRatio(), world.renderer.shadowMap.enabled),
  apply: (lv) => world.setQuality(lv),
});
gov?.hold(2500);                                   // 처음 몇 초(셰이더·글꼴 준비)는 재지 않는다

// 장소 이름표 아래 한 줄: 지금 마을 모습에서 눈에 보이는 것만 (이야기로 마을이 바뀌었거나 ?picks 로 정했을 때)
const PICKS = (q.get('picks') || '').toLowerCase();
const showFacts = !WALK_ONLY || !!PICKS;
if (WALK_ONLY && PICKS) {
  const picks = {};
  CHAPTER.decisions.forEach((d, i) => { if (d.options.some((o) => o.id === PICKS[i])) picks[d.id] = PICKS[i]; });
  world.setWorld(worldOf(picks));
}
if (showFacts) walker.setFacts((spot) => {
  const sf = SPOT_FACTS[spot.id];
  return sf ? sf.lines[world.worldState().looks[sf.layer]] || '' : '';
});

// 소리: 효과음은 이야기가 부르고, 환경음은 지금 카메라가 보는 곳과 보이는 묶음으로 저절로 섞인다
const sound = createSound({
  muted: q.has('mute'),
  shot: () => (scene === 'story' ? world.shot() : null),
  screen: () => document.body.dataset.screen || '',
  feats: () => world.featsOn(),
});
const sndBtn = $('sndBtn');
const showSnd = () => { sndBtn.setAttribute('aria-pressed', String(!sound.muted)); sndBtn.classList.toggle('off', sound.muted); };
sndBtn.addEventListener('click', () => { sound.setMuted(!sound.muted); showSnd(); if (!sound.muted) sound.play('tap'); });
showSnd();
let story = null;                                  // 아래에서 만든다
const scene = WALK_ONLY ? 'walk' : 'story';
let sceneFrame = () => [0.5, 0.5];                 // 이야기 화면: 3D 주인공을 화면 어디에 둘지
walker.setActive(WALK_ONLY);

function resize() {
  world.resize();
  if (scene === 'walk') {
    world.camera.fov = DEVICE_MAP[device].fov;
    world.camera.updateProjectionMatrix();
  } else {
    world.setFrame(...sceneFrame(innerWidth, innerHeight));
  }
  walker.resize();
  story?.resize();
}

/* ── 렌더 루프 ── */
const T0 = 18;                                     // 물결·연기 시계의 시작점 (시안과 같은 오후)
let last = performance.now(), offset = 0;          // offset: 점검용 step()이 앞당긴 시간
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
// 빨리 감는 시계: 연도가 넘어갈 때만 구름·연기가 빨라졌다 제 빠르기로 (숫자 넘어가는 빠르기 1 − (1 − k)³ 를 따른다)
let LAPSE = null;
const clk = { cloud: T0, smoke: T0, speed: 1 };
function lapseSpeed(now) {
  if (!LAPSE) return 1;
  const k = (now - LAPSE.t0) / LAPSE.ms;
  if (k >= 1) { LAPSE = null; return 1; }
  return 1 + LAPSE.peak * 3 * (1 - Math.max(0, k)) ** 2;
}

function advance(dt, now) {
  if (scene === 'walk') walker.update(dt, now);
}

story = WALK_ONLY ? null : createStory({
  ui: $('ui'),
  setScene(name, frame, o) {
    sceneFrame = frame;
    world.setShot(name, o);
    world.setFrame(...frame(innerWidth, innerHeight));
  },
  world(map, o = {}) {                             // 움직이며 바뀌면 새로 생긴 묶음마다 그 자리 소리
    const r = world.setWorld(map, o);
    if (o.animate) {
      sound.cues(r.on, o.delay || 0);
      if (r.changed.includes('news')) sound.play(NEWS_CUE, { at: (o.delay || 0) + 0.6, cue: true });
    }
    return r;
  },
  placeOf: (shot) => SPOTS.find((p) => p.id === ({ lab: 'factory', river: 'drain' }[shot] || shot))?.name || '',
  portrait: (look, w, h) => world.portrait(look, w, h),
  sound,
  /** 연도가 넘어가는 동안 구름·연기만 빨리 감는다(ms 동안, dir 1 앞으로 · −1 되감기). 카메라는 그대로 */
  lapse(ms, dir) { if (!REDUCED) LAPSE = { t0: performance.now() + offset, ms, peak: dir > 0 ? 55 : -40 }; },
  /** 사진대지 사진: list [{shot, w, h}] → 캔버스들. map을 주면 그 마을 모습으로 찍고 지금 모습으로 되돌린다 */
  snap(list, map) {
    gov?.hold(900);                                // 사진 찍는 판은 느린 게 당연 — 재지 않는다
    const keep = { ...world.worldState().looks };
    const swap = map && Object.keys(map).some((k) => map[k] !== keep[k]);
    if (swap) world.setWorld(map);
    const out = list.map((o) => world.snapshot(o.shot, o.w, o.h, 0));
    if (swap) world.setWorld(keep);
    return out;
  },
});

addEventListener('resize', resize);
resize();

if (WALK_ONLY) { document.body.classList.add('scene-walk'); walker.begin(last); }
else story.start(q.has('at') ? { at: Number(q.get('at')), picks: PICKS } : null);   // 진행은 저장하지 않는다 — ?at 은 검사·개발용

const CALM = new Set(['title', 'roles', 'decide', 'advise', 'recap', 'flow', 'report']);   // 3D가 서류 뒤에서 천천히만 도는 화면
let rendered = false, lastScreen = '';
const frames = { raf: 0, render: 0 };              // 점검용: 판 수 · 3D를 실제로 그린 판 수
function tick(real) {
  requestAnimationFrame(tick);
  frames.raf++;
  if (LAG) { const e = performance.now() + LAG; while (performance.now() < e) { /* 느린 기기 흉내(검사용) */ } }
  const now = real + offset;
  const raw = now - last;
  const dt = Math.min(Math.max(raw / 1000, 0), 0.05);
  last = now;
  advance(dt, now);
  const sp = lapseSpeed(now);
  clk.speed = sp;
  clk.cloud += dt * sp;
  clk.smoke += dt * Math.max(-24, Math.min(24, sp));   // 연기는 너무 빠르면 깜빡여 보인다
  const scr = document.body.dataset.screen || '';
  if (scr !== lastScreen) { lastScreen = scr; gov?.hold(1200, now); }   // 화면이 막 바뀐 판은 재지 않는다
  // 넘겨 주세요 화면은 3D를 다 가린다 → 그리지 않고 쉰다(태블릿 배터리·열)
  if (scr === 'handoff') { rendered = false; return; }
  // 조용한 서류 화면(카메라도 마을도 멈춰 있음)은 한 판 걸러 그린다 — 배터리·열, 서류 움직임에 손이 더 간다
  const calm = scene === 'story' && CALM.has(scr) && !world.busy() && !LAPSE;
  if (calm && rendered) { rendered = false; return; }
  if (!calm && rendered) gov?.sample(raw, now);    // 이어서 그린 판 사이만 잰다
  world.render(T0 + now / 1000, clk);
  frames.render++;
  rendered = true;
}
requestAnimationFrame(tick);

/* ── 점검용 창구 (콘솔에서 Haesol / Story 로 상태를 본다) ── */
window.Haesol = {
  world, walker, device, touch, low: LOW, SPOTS, SPAWN, EYE, BOUNDS, WALK_CFG,
  scene: () => scene,
  slams: () => sound.count('slam'),
  sound,
  lapse: () => ({ ...clk, on: !!LAPSE }),
  frames: () => ({ ...frames }),
  step(frames = 1, dt = 1 / 60) {
    for (let i = 0; i < frames; i++) {
      offset += dt * 1000; last += dt * 1000;
      advance(dt, last);
    }
    return this.state();
  },
  state() {
    const w = walker.walk;
    return {
      mode: walker.S.mode, walking: walker.S.walking, mapOpen: walker.S.mapOpen,
      x: w.pos.x, y: w.pos.y, z: w.pos.z, feet: w.pos.y - EYE, yaw: w.yaw, pitch: w.pitch, vy: w.vy,
      here: walker.S.here ? walker.S.here.id : null, visited: [...walker.S.visited],
      stick: { ...w.stick },
    };
  },
  teleport(x, z, yaw = walker.walk.yaw) {
    const w = walker.walk;
    w.pos.set(x, world.groundHeight(x, z, 0) + EYE, z); w.yaw = yaw; w.vy = 0; w.turnTo = null;
    return this.state();
  },
  keys(map) { Object.assign(walker.walk.keys, map); },
  canStand: (x, z, feet) => world.canStand(x, z, feet),
  groundHeight: (x, z, feet) => world.groundHeight(x, z, feet),
  info: () => ({ ...world.info(), pixelRatio: world.renderer.getPixelRatio(), shadows: world.renderer.shadowMap.enabled, fov: world.camera.fov, quality: gov ? { level: gov.level, changes: gov.changes.slice() } : null }),
};
if (story) window.Story = story;
requestAnimationFrame(() => requestAnimationFrame(() => { document.documentElement.dataset.ready = '1'; }));
