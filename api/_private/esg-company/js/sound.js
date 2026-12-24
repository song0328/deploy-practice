/* ═══════════════════════════════════════════════════════════════
   sound.js — 5단계 소리. 소리 파일 없이 브라우저 안에서 만든다(밖으로 요청 없음)
   · 효과음(SFX): 결재 도장 쾅·탁, 서류가 밀려옴, 볼펜 동그라미, 도장 누르는 힘, 카드 놓기, 연도 넘김,
     팀 호출음, 카메라가 날아가는 바람, 사진기 찰칵 …
   · 마을 소리(CUES): 3D 묶음(world.js feature)이 새로 생길 때 그 자리에서 나는 소리
     (크레인·사람들·뱃고동·망치·오리 …). 좋은/나쁜 결과를 알려 주는 소리는 없다 — 보이는 것에서 나는 소리만
   · 환경음(ambientMix): 지금 카메라가 보는 곳(world.shot)과 보이는 묶음으로 섞는다
     (바람·강물·공장 웅웅·김 새는 소리·사람들·구호·공사·오리·항구). 넘겨 주세요 화면에선 조용히
   · 브라우저는 사람이 한 번 누르기 전엔 소리를 막는다 → 처음 누를 때 소리 장치를 깨운다
   · 소리를 못 내는 기기·끈 상태여도 log에는 남는다(점검용). 화면이 숨으면 쉰다
   ═══════════════════════════════════════════════════════════════ */

/* ── 바탕: 되풀이해도 같은 잡음(점검 때 같은 소리가 나게) ── */
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const NOISE = new WeakMap();
/** 2초짜리 잡음(white·pink·brown). 끝과 처음이 이어지게 만들어 되풀이해도 딸깍 소리가 없다 */
function noise(ac, kind = 'white') {
  let m = NOISE.get(ac);
  if (!m) NOISE.set(ac, (m = {}));
  if (m[kind]) return m[kind];
  const sr = ac.sampleRate, len = Math.floor(sr * 2), X = Math.floor(sr * 0.05);
  const r = mulberry32(kind.length * 7919 + 13), raw = new Float32Array(len + X);
  let b = 0, p0 = 0, p1 = 0, p2 = 0;
  for (let i = 0; i < len + X; i++) {
    const w = r() * 2 - 1;
    if (kind === 'white') raw[i] = w * 0.7;
    else if (kind === 'brown') { b = (b + 0.02 * w) / 1.02; raw[i] = b * 3.5; }
    else { p0 = 0.99765 * p0 + w * 0.099046; p1 = 0.963 * p1 + w * 0.2965164; p2 = 0.57 * p2 + w * 1.0526913; raw[i] = (p0 + p1 + p2 + w * 0.1848) * 0.2; }
  }
  for (let i = 0; i < X; i++) raw[i] = raw[i] * (i / X) + raw[len + i] * (1 - i / X);   // 끝 → 처음 이음
  const buf = ac.createBuffer(1, len, sr);
  buf.getChannelData(0).set(raw.subarray(0, len));
  return (m[kind] = buf);
}
const Q0 = 0.0001;
/** 짧게 올라갔다 내려오는 크기 */
function env(p, at, a, peak, d) {
  p.setValueAtTime(Q0, at);
  p.exponentialRampToValueAtTime(Math.max(Q0 * 2, peak), at + a);
  p.exponentialRampToValueAtTime(Q0, at + a + d);
}
function filt(ac, type, f, q = 0.7) {
  const n = ac.createBiquadFilter();
  n.type = type; n.frequency.value = f; n.Q.value = q;
  return n;
}
/** 크기 조절기: 0에서 시작 (기본값 1이면 시작 시각이 한 칸 어긋날 때 첫 순간이 최대 크기로 샌다) */
function vca(ac) { const g = ac.createGain(); g.gain.value = 0; return g; }
function link(...nodes) { for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]); return nodes[nodes.length - 1]; }
/** 음 하나: 높이 f(→ f2로 미끄러짐), 크기 peak, 올라가는 때 a, 사라지는 때 d. lp: 거르기 */
function tone(ac, out, at, { type = 'sine', f, f2, glide, a = 0.004, peak, d, lp }) {
  const o = ac.createOscillator(), g = vca(ac);
  o.type = type;
  o.frequency.setValueAtTime(f, at);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + (glide ?? a + d));
  env(g.gain, at, a, peak, d);
  if (lp) link(o, filt(ac, 'lowpass', lp), g, out); else link(o, g, out);
  o.start(at); o.stop(at + a + d + 0.05);
  return g;
}
let NZ_OFF = 0;
/** 잡음 한 번: 거르는 모양 ft·높이 f(→ f2), 크기 peak */
function nz(ac, out, at, { kind = 'white', a = 0.003, peak, d, ft = 'bandpass', f = 1000, f2, q = 0.7 }) {
  const s = ac.createBufferSource(), fl = filt(ac, ft, f, q), g = vca(ac);
  s.buffer = noise(ac, kind); s.loop = true;
  if (f2) { fl.frequency.setValueAtTime(f, at); fl.frequency.exponentialRampToValueAtTime(f2, at + a + d); }
  env(g.gain, at, a, peak, d);
  link(s, fl, g, out);
  NZ_OFF = (NZ_OFF + 0.37) % 1.6;
  s.start(at, NZ_OFF); s.stop(at + a + d + 0.05);
  return g;
}
/** 크기를 빠르게 떨게(볼펜 긁기·종이 펄럭임) */
function flutter(ac, gainParam, at, dur, hz, depth) {
  const l = ac.createOscillator(), lg = vca(ac);
  l.type = 'square'; l.frequency.value = hz; lg.gain.value = depth;
  link(l, lg); lg.connect(gainParam);
  l.start(at); l.stop(at + dur);
}

/* ── 효과음: (ac, out, at, o) → 길이(초). press만 멈추개를 돌려준다 ── */
const mallet = (ac, out, at, f, peak) => {                         // 실로폰 비슷한 맑은 음 (팀 호출음)
  tone(ac, out, at, { f, a: 0.004, peak, d: 0.5 });
  tone(ac, out, at, { f: f * 4, a: 0.002, peak: peak * 0.22, d: 0.08 });
  tone(ac, out, at, { f: f * 9.8, a: 0.001, peak: peak * 0.05, d: 0.02 });
};
const bell = (ac, out, at, f, peak, d) => {                         // 작은 종 (장 시작·끝)
  tone(ac, out, at, { f, a: 0.003, peak, d });
  tone(ac, out, at, { f: f * 2.76, a: 0.002, peak: peak * 0.2, d: d * 0.35 });
  tone(ac, out, at, { f: f * 5.4, a: 0.001, peak: peak * 0.07, d: d * 0.15 });
};
const knock = (ac, out, at, peak) => {                              // 나무 두드림
  tone(ac, out, at, { f: 230, f2: 150, a: 0.002, peak, d: 0.07 });
  nz(ac, out, at, { f: 1500, q: 1.2, peak: peak * 0.6, d: 0.03 });
};
const clank = (ac, out, at, peak = 0.07) => {                       // 쇠 부딪힘 (어울리지 않는 배음)
  [[523, 0.5, 1], [1307, 0.3, 0.7], [2179, 0.18, 0.55], [3011, 0.1, 0.3]].forEach(([f, d, k]) => tone(ac, out, at, { f, a: 0.001, peak: peak * k, d }));
  nz(ac, out, at, { ft: 'highpass', f: 2000, peak: peak * 0.8, d: 0.012 });
};
const babble = (ac, out, at, dur, peak, seed) => {                  // 여럿이 웅성웅성 (말소리처럼 떨리는 잡음)
  const r = mulberry32(seed);
  for (const [f, q] of [[480, 3], [1100, 3.5], [2050, 4]]) {
    const s = ac.createBufferSource(), fl = filt(ac, 'bandpass', f, q), g = vca(ac);
    s.buffer = noise(ac, 'pink'); s.loop = true;
    g.gain.setValueAtTime(Q0, at);
    for (let t = 0; t < dur; t += 0.06) {
      const edge = Math.min(1, t / 0.25, (dur - t) / 0.3);
      g.gain.linearRampToValueAtTime(Math.max(Q0, peak * edge * (0.25 + r() * 0.75)), at + t + 0.06);
    }
    g.gain.linearRampToValueAtTime(Q0, at + dur + 0.08);
    link(s, fl, g, out);
    s.start(at, r() * 1.5); s.stop(at + dur + 0.1);
  }
};
const chantBar = (ac, out, at, peak) => {                           // "책-임-져-라" 네 박 구호 (말 없이 박자만)
  for (let i = 0; i < 4; i++) {
    const t = at + i * 0.26, last = i === 3;
    nz(ac, out, t, { kind: 'pink', f: 640 - i * 30, q: 2.4, a: 0.025, peak, d: last ? 0.32 : 0.15 });
    nz(ac, out, t, { kind: 'pink', f: 1350, q: 3, a: 0.025, peak: peak * 0.5, d: last ? 0.28 : 0.12 });
  }
};
const horn = (ac, out, at, peak) => {                               // 멀리서 뱃고동
  for (const [f, k] of [[98, 1], [147, 0.55]]) {
    const o = ac.createOscillator(), g = vca(ac);
    o.type = 'sawtooth'; o.frequency.value = f;
    g.gain.setValueAtTime(Q0, at);
    g.gain.linearRampToValueAtTime(peak * k, at + 0.25);
    g.gain.setValueAtTime(peak * k, at + 1.3);
    g.gain.exponentialRampToValueAtTime(Q0, at + 1.95);
    link(o, filt(ac, 'lowpass', 430), g, out);
    o.start(at); o.stop(at + 2);
  }
};
const quack = (ac, out, at, peak) => {                              // 오리 꽥
  for (const dt of [0, 0.21]) {
    const o = ac.createOscillator(), g = vca(ac), t = at + dt;
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(310, t); o.frequency.exponentialRampToValueAtTime(215, t + 0.12);
    env(g.gain, t, 0.012, peak, 0.12);
    for (const [f, q] of [[1050, 5], [2300, 6]]) link(o, filt(ac, 'bandpass', f, q), g);   // 옛 사파리: connect를 잇지 않는다
    g.connect(out);
    o.start(t); o.stop(t + 0.18);
  }
};
const beeps = (ac, out, at, peak) => {                              // 크레인 움직일 때 삑삑
  for (let i = 0; i < 3; i++) tone(ac, out, at + i * 0.32, { type: 'triangle', f: 1180, a: 0.004, peak, d: 0.16 });
};

export const SFX = {
  /** 결재 도장 "쾅": 낮은 몸통 + 나무 책상 + 종이 찰싹 (4단계부터 그대로) */
  slam(ac, out, at) {
    tone(ac, out, at, { f: 150, f2: 46, glide: 0.2, a: 0.004, peak: 0.7, d: 0.32 });
    tone(ac, out, at, { type: 'triangle', f: 520, f2: 360, glide: 0.05, a: 0.002, peak: 0.22, d: 0.07 });
    nz(ac, out, at, { f: 1700, q: 0.8, a: 0.002, peak: 0.6, d: 0.08 });
    return 0.4;
  },
  /** 가벼운 도장 "탁" (타이틀 「시작」·흐름도 칸) */
  stamp(ac, out, at) {
    tone(ac, out, at, { type: 'triangle', f: 300, f2: 170, a: 0.003, peak: 0.17, d: 0.12 });
    tone(ac, out, at, { f: 120, f2: 60, a: 0.003, peak: 0.16, d: 0.16 });
    nz(ac, out, at, { f: 2200, q: 0.9, peak: 0.3, d: 0.05 });
    return 0.2;
  },
  /** 아주 작은 도장 "톡" (진행 줄 도장·「그대로」 고무도장) */
  pat(ac, out, at) {
    tone(ac, out, at, { type: 'triangle', f: 420, f2: 260, a: 0.002, peak: 0.13, d: 0.07 });
    nz(ac, out, at, { f: 2600, peak: 0.12, d: 0.04 });
    return 0.1;
  },
  /** 서류가 책상 위로 밀려옴 */
  paper(ac, out, at) {
    nz(ac, out, at, { kind: 'pink', f: 3200, f2: 1100, q: 0.7, a: 0.09, peak: 0.38, d: 0.22 });
    nz(ac, out, at + 0.27, { kind: 'brown', ft: 'lowpass', f: 320, a: 0.002, peak: 0.2, d: 0.06 });
    return 0.36;
  },
  /** 카드 한 장 놓기 */
  deal(ac, out, at) {
    nz(ac, out, at, { ft: 'highpass', f: 2500, a: 0.002, peak: 0.15, d: 0.05 });
    tone(ac, out, at, { type: 'triangle', f: 1800, f2: 900, a: 0.001, peak: 0.04, d: 0.02 });
    return 0.08;
  },
  /** 볼펜으로 가·나·다에 동그라미 (0.32초 동안 그린다) */
  pen(ac, out, at) {
    const g = nz(ac, out, at, { f: 3000, f2: 4200, q: 1.6, a: 0.03, peak: 0.16, d: 0.3 });
    flutter(ac, g.gain, at, 0.34, 26, 0.07);
    return 0.36;
  },
  /** 결재 칸을 누르고 있는 동안 차오르는 힘(0.6초). 일찍 떼면 stop() */
  press(ac, out, at) {
    const o = ac.createOscillator(), g = vca(ac), s = ac.createBufferSource(), sf = filt(ac, 'lowpass', 200), sg = vca(ac);
    o.type = 'sine'; o.frequency.setValueAtTime(70, at); o.frequency.exponentialRampToValueAtTime(150, at + 0.6);
    for (const [p, peak] of [[g.gain, 0.09], [sg.gain, 0.06]]) { p.setValueAtTime(Q0, at); p.exponentialRampToValueAtTime(peak, at + 0.58); p.setTargetAtTime(Q0, at + 0.6, 0.015); }
    sf.frequency.setValueAtTime(200, at); sf.frequency.exponentialRampToValueAtTime(650, at + 0.6);
    s.buffer = noise(ac, 'brown'); s.loop = true;
    link(o, g, out); link(s, sf, sg, out);
    o.start(at); s.start(at); o.stop(at + 0.75); s.stop(at + 0.75);
    return {
      stop() {
        const t = ac.currentTime;
        for (const p of [g.gain, sg.gain]) { p.cancelScheduledValues(t); p.setTargetAtTime(Q0, t, 0.02); }
        try { o.stop(t + 0.12); s.stop(t + 0.12); } catch (e) { /* 이미 끝남 */ }
      },
    };
  },
  /** 고르지 않고 결재 칸을 눌렀을 때 "툭" */
  refuse(ac, out, at) {
    tone(ac, out, at, { f: 170, f2: 110, a: 0.004, peak: 0.2, d: 0.12 });
    nz(ac, out, at, { kind: 'brown', ft: 'lowpass', f: 500, peak: 0.12, d: 0.06 });
    return 0.15;
  },
  /** 글자 단추(다음·확인·다시 보기) */
  jelly(ac, out, at) { tone(ac, out, at, { f: 300, f2: 760, glide: 0.07, a: 0.004, peak: 0.14, d: 0.12 }); return 0.2; },   // 젤리가 통에 톡 (2026-12-24)
  fanfare(ac, out, at) { [523, 659, 784, 1047].forEach((f, i) => mallet(ac, out, at + i * 0.12, f, 0.13)); return 1; },   // 상 받는 소리
  tap(ac, out, at) {
    tone(ac, out, at, { type: 'triangle', f: 1300, f2: 800, a: 0.002, peak: 0.07, d: 0.03 });
    nz(ac, out, at, { ft: 'highpass', f: 4000, peak: 0.05, d: 0.015 });
    return 0.06;
  },
  /** 넘겨 주세요: 팀마다 다른 호출음 (o.team) */
  call(ac, out, at, o = {}) {
    const M = { ceo: [[220, 0], [330, 0.22]], env: [[587.3, 0], [880, 0.13]], hr: [[392, 0], [493.9, 0.1], [587.3, 0.2]], fin: [[659.3, 0], [523.3, 0.16]] }[o.team] || [[523.3, 0]];
    for (const [f, t] of M) mallet(ac, out, at + t, f, 0.15);
    return 0.8;
  },
  /** 넘겨 주세요 도장을 누름: 덮개 종이가 들려 올라간다 */
  lift(ac, out, at) {
    tone(ac, out, at, { f: 150, f2: 90, a: 0.003, peak: 0.12, d: 0.08 });
    nz(ac, out, at + 0.03, { kind: 'pink', f: 600, f2: 2400, q: 0.7, a: 0.05, peak: 0.09, d: 0.2 });
    return 0.3;
  },
  /** 숫자 넘김 "틱" (1장 시작: 2046 → 2027) */
  tick(ac, out, at, o = {}) {
    tone(ac, out, at, { type: 'triangle', f: 2200 + ((o.i || 0) % 3) * 140, a: 0.001, peak: 0.06, d: 0.012 });
    nz(ac, out, at, { ft: 'highpass', f: 5000, peak: 0.06, d: 0.01 });
    return 0.03;
  },
  /** 달력 한 장 넘김 (장 끝: 2027 → 2031, 한 해에 한 장) */
  flip(ac, out, at) {
    nz(ac, out, at, { kind: 'pink', f: 2500, f2: 900, q: 0.8, a: 0.01, peak: 0.32, d: 0.1 });
    tone(ac, out, at + 0.07, { type: 'triangle', f: 900, f2: 500, a: 0.001, peak: 0.06, d: 0.03 });
    return 0.14;
  },
  /** 연도가 멈춤 "쿵" */
  land(ac, out, at) {
    tone(ac, out, at, { f: 95, f2: 48, a: 0.004, peak: 0.3, d: 0.3 });
    nz(ac, out, at, { kind: 'brown', ft: 'lowpass', f: 400, peak: 0.12, d: 0.08 });
    return 0.35;
  },
  /** 작은 종: open 장 시작 · close 장 끝 (어느 조합이든 같다) */
  chime(ac, out, at, o = {}) {
    const N = o.kind === 'close' ? [[392, 0, 1.2], [523.3, 0.16, 1.2], [659.3, 0.32, 1.3], [784, 0.5, 1.9]] : [[523.3, 0, 1.2], [659.3, 0.14, 1.2], [784, 0.28, 1.5]];
    for (const [f, t, d] of N) bell(ac, out, at + t, f, 0.11, d);
    return o.kind === 'close' ? 2.4 : 1.8;
  },
  /** 카메라가 다른 곳으로 날아감 (o.dur 초) */
  whoosh(ac, out, at, o = {}) {
    const dur = o.dur || 1.4, s = ac.createBufferSource(), fl = filt(ac, 'bandpass', 280, 0.8), g = vca(ac);
    s.buffer = noise(ac, 'pink'); s.loop = true;
    fl.frequency.setValueAtTime(280, at); fl.frequency.exponentialRampToValueAtTime(1100, at + dur * 0.45); fl.frequency.exponentialRampToValueAtTime(360, at + dur);
    g.gain.setValueAtTime(Q0, at); g.gain.exponentialRampToValueAtTime(0.17, at + dur * 0.45); g.gain.exponentialRampToValueAtTime(Q0, at + dur);
    link(s, fl, g, out);
    s.start(at, 0.3); s.stop(at + dur + 0.05);
    return dur;
  },
  /** 둘러보기 시작: 눈 깜빡이는 사이 마을이 2027년으로 되감긴다 */
  rewind(ac, out, at) {
    tone(ac, out, at, { type: 'sawtooth', f: 520, f2: 110, glide: 0.45, a: 0.02, peak: 0.045, d: 0.43, lp: 900 });
    const s = ac.createBufferSource(), g = vca(ac);
    s.buffer = noise(ac, 'white'); s.loop = true;
    g.gain.setValueAtTime(Q0, at); g.gain.exponentialRampToValueAtTime(0.07, at + 0.28); g.gain.exponentialRampToValueAtTime(Q0, at + 0.34);
    link(s, filt(ac, 'highpass', 1500), g, out);
    s.start(at); s.stop(at + 0.4);
    return 0.5;
  },
  /** 사진기 찰칵 (사진대지 한 장) */
  shutter(ac, out, at) {
    nz(ac, out, at, { ft: 'highpass', f: 3000, a: 0.001, peak: 0.15, d: 0.012 });
    nz(ac, out, at + 0.05, { ft: 'highpass', f: 2600, a: 0.001, peak: 0.12, d: 0.014 });
    tone(ac, out, at + 0.012, { type: 'square', f: 140, a: 0.002, peak: 0.02, d: 0.04, lp: 900 });
    return 0.08;
  },
  /** 증명사진 클립 */
  clip(ac, out, at) {
    tone(ac, out, at, { f: 3200, a: 0.001, peak: 0.045, d: 0.04 });
    tone(ac, out, at, { f: 4700, a: 0.001, peak: 0.025, d: 0.03 });
    return 0.05;
  },
  /* ── 마을 소리 (묶음이 생길 때) ── */
  reel(ac, out, at) { for (let i = 0; i < 10; i++) nz(ac, out, at + i * 0.035, { ft: 'highpass', f: 3000, a: 0.001, peak: 0.08, d: 0.008 }); return 0.4; },
  quack(ac, out, at) { quack(ac, out, at, 0.26); return 0.45; },
  gloop(ac, out, at) { for (const t of [0, 0.17, 0.29, 0.5]) tone(ac, out, at + t, { f: 280, f2: 720, glide: 0.05, a: 0.003, peak: 0.09, d: 0.07 }); return 0.6; },
  hammer(ac, out, at) { for (const t of [0, 0.28, 0.56]) knock(ac, out, at + t, 0.15); return 0.65; },
  crane(ac, out, at) {
    tone(ac, out, at, { type: 'sawtooth', f: 70, f2: 140, glide: 1, a: 0.2, peak: 0.05, d: 0.9, lp: 520 });
    for (let t = 0; t < 1; t += 0.09) nz(ac, out, at + t, { ft: 'highpass', f: 2400, a: 0.001, peak: 0.025, d: 0.008 });
    clank(ac, out, at + 1.15, 0.07);
    return 1.7;
  },
  clank(ac, out, at) { clank(ac, out, at, 0.07); return 0.5; },
  hiss(ac, out, at) { nz(ac, out, at, { ft: 'highpass', f: 2600, a: 0.25, peak: 0.08, d: 0.9 }); return 1.2; },
  switch(ac, out, at) {
    for (const t of [0, 0.14, 0.31]) { nz(ac, out, at + t, { ft: 'highpass', f: 3000, a: 0.001, peak: 0.09, d: 0.008 }); tone(ac, out, at + t, { f: 1500, a: 0.001, peak: 0.04, d: 0.015 }); }
    return 0.35;
  },
  steps(ac, out, at) {
    for (const [t, p] of [[0, 0.26], [0.16, 0.14], [0.32, 0.26], [0.48, 0.14], [0.62, 0.26], [0.8, 0.14], [0.95, 0.24]]) nz(ac, out, at + t, { kind: 'brown', ft: 'lowpass', f: 420, a: 0.004, peak: p, d: 0.06 });
    return 1.05;
  },
  chatter(ac, out, at) { babble(ac, out, at, 0.9, 0.22, 3); return 1; },
  crowd(ac, out, at) { babble(ac, out, at, 1.6, 0.28, 5); chantBar(ac, out, at + 0.7, 0.26); return 1.9; },
  horn(ac, out, at) { horn(ac, out, at, 0.08); beeps(ac, out, at + 0.4, 0.025); return 2; },
  flutter(ac, out, at) {
    const g = nz(ac, out, at, { kind: 'pink', f: 1800, q: 1, a: 0.03, peak: 0.18, d: 0.5 });
    flutter(ac, g.gain, at, 0.55, 17, 0.08);
    return 0.6;
  },
  /** 전광판 글이 바뀜 */
  blip(ac, out, at) {
    tone(ac, out, at, { type: 'square', f: 880, a: 0.002, peak: 0.05, d: 0.05, lp: 2400 });
    tone(ac, out, at + 0.07, { type: 'square', f: 1320, a: 0.002, peak: 0.05, d: 0.07, lp: 2400 });
    return 0.16;
  },
};

/** 3D 묶음(world.js feature) → 생길 때 나는 소리. null: 소리 없음(서 있는 사람 등) */
export const CUES = {
  fisherA: 'reel', fisherB: 'reel', fisherC: 'reel', ducks: 'quack',
  oilspot: 'gloop', slick: 'gloop', deadfish: 'gloop', deadsign: 'hammer',
  leak: 'hiss', lab: 'crane',
  leaving: 'steps', lights: 'switch', note: 'pat',
  routine: 'clank', safety: 'hammer', protest: 'crowd',
  busy: 'horn',
  worker: null, greet: 'chatter', idle: null, flyers: 'flutter',
};
export const NEWS_CUE = 'blip';

/* ── 환경음 ── */
export const BED_LAYERS = ['wind', 'water', 'hum', 'hiss', 'crowd', 'chant', 'clank', 'quack', 'harbor'];
const WIDE = ['title', 'intro', 'overview'];
/**
 * 지금 화면(screen)·카메라 장면(shot)·보이는 묶음(on: Set) → 환경음 층마다 크기 0~1. 순수 계산(검사용)
 * clank·quack·harbor는 가끔 나는 소리의 잦기, 나머지는 계속 나는 소리의 크기
 */
export function ambientMix(screen, shot, on = new Set()) {
  const m = Object.fromEntries(BED_LAYERS.map((k) => [k, 0]));
  if (!shot || screen === 'handoff') return m;   // 넘겨 주세요: 3D가 없다 → 조용히
  const at = (...xs) => xs.includes(shot);
  const wide = WIDE.includes(shot);
  m.wind = wide ? 0.55 : 0.32;
  m.water = at('river') ? 0.85 : at('port') ? 0.7 : at('lab') ? 0.45 : wide ? 0.25 : at('square', 'news', 'flyer') ? 0.12 : 0.15;
  m.hum = at('factory') ? 0.75 : at('lab') ? 0.6 : at('partner') ? 0.45 : at('port', 'office') ? 0.3 : at('river') ? 0.22 : 0.15;
  if (on.has('leak')) m.hiss = at('factory', 'lab') ? 0.55 : wide || at('river') ? 0.12 : 0.06;
  if (on.has('lab')) m.clank = at('lab', 'factory') ? 0.8 : wide || at('river') ? 0.2 : 0;
  if (at('square', 'news', 'flyer')) m.crowd = on.has('greet') ? 0.6 : on.has('idle') ? 0.35 : 0.15;
  if (at('partner')) {
    if (on.has('protest')) { m.crowd = 0.55; m.chant = 0.7; }
    else if (on.has('routine')) m.clank = Math.max(m.clank, 0.5);
    else m.crowd = 0.12;
  }
  if (on.has('ducks')) m.quack = at('river') ? 0.6 : wide ? 0.12 : 0;
  if (at('port')) m.harbor = on.has('busy') ? 0.8 : 0.15;
  const scale = { decide: 0.6, advise: 0.6, roles: 0.7, recap: 0.5, flow: 0.5 }[screen] ?? 1;   // 서류가 앞에 있으면 작게
  for (const k of BED_LAYERS) m[k] = Math.round(m[k] * scale * 1000) / 1000;
  return m;
}

/** 환경음 판: 계속 나는 소리 6층(처음엔 0) + 가끔 나는 소리. step(때, 간격, mix)로 조금씩 앞을 짜 둔다 */
function createBed(ac, out, rnd) {
  const PEAK = { wind: 0.32, water: 0.26, hum: 0.2, hiss: 0.08, crowd: 0.22, chant: 0.28 };
  const L = {};
  const src = (kind, rate = 1) => { const s = ac.createBufferSource(); s.buffer = noise(ac, kind); s.loop = true; s.playbackRate.value = rate; s.start(ac.currentTime, rnd() * 1.5); return s; };
  const lane = (name) => { const g = vca(ac); g.gain.value = 0; g.connect(out); L[name] = { g, lvl: 0 }; return g; };
  { // 바람: 낮은 잡음, 거르는 높이가 천천히 떠돈다
    const g = lane('wind'), f = filt(ac, 'lowpass', 420, 0.5);
    link(src('brown'), f, g); L.wind.f = f;
  }
  { // 강물: 흐르는 소리 + 반짝이는 물방울(떨림)
    const g = lane('water'), f = filt(ac, 'lowpass', 1300, 0.4), d = vca(ac), df = filt(ac, 'bandpass', 2600, 3);
    link(src('pink'), f, g);
    d.gain.value = 0.4; link(src('white', 0.9), df, d, g); L.water.drop = d;
  }
  { // 공장 웅웅: 낮은 톱니파를 거른 것 + 한 옥타브 위 (작은 스피커에서도 들리게)
    const g = lane('hum'), f = filt(ac, 'lowpass', 230, 0.8), o1 = ac.createOscillator(), o2 = ac.createOscillator(), g2 = vca(ac);
    o1.type = 'sawtooth'; o1.frequency.value = 55; o2.type = 'sine'; o2.frequency.value = 110; g2.gain.value = 0.35;
    link(o1, f, g); link(o2, g2, g); o1.start(); o2.start();
  }
  { // 김 새는 소리
    const g = lane('hiss'), f = filt(ac, 'highpass', 2600, 0.6), m = vca(ac);
    m.gain.value = 0.7; link(src('white'), f, m, g); L.hiss.m = m;
  }
  { // 사람들 웅성웅성: 띠 셋, 띠마다 크기가 떨린다
    const g = lane('crowd'); L.crowd.bands = [];
    for (const [fq, q] of [[480, 3], [1100, 3.5], [2050, 4]]) {
      const b = vca(ac); b.gain.value = 0.3;
      link(src('pink'), filt(ac, 'bandpass', fq, q), b, g); L.crowd.bands.push(b);
    }
  }
  lane('chant');                 // 구호는 마디마다 짜 넣는다
  let nextBar = 0;
  return {
    L,
    step(now, dt, mix) {
      for (const k of Object.keys(PEAK)) {
        const want = (mix[k] || 0) * PEAK[k];
        if (Math.abs(want - L[k].lvl) > 1e-4 || k === 'chant') { L[k].g.gain.setTargetAtTime(k === 'chant' ? (want > 0 ? 1 : 0) : want, now, 0.7); L[k].lvl = want; }
      }
      if (mix.wind) L.wind.f.frequency.setTargetAtTime(260 + rnd() * 380, now, 0.8);
      if (mix.water) L.water.drop.gain.setTargetAtTime(0.15 + rnd() * 0.5, now, 0.05);
      if (mix.hiss) L.hiss.m.gain.setTargetAtTime(0.5 + rnd() * 0.5, now, 0.3);
      if (mix.crowd) for (const b of L.crowd.bands) b.gain.setTargetAtTime(0.1 + rnd() * 0.6, now, 0.06);
      if (mix.chant) {
        if (now >= nextBar - 0.05) { const t = Math.max(now, nextBar); chantBar(ac, L.chant.g, t, mix.chant * PEAK.chant * 0.5); nextBar = t + 2.3; }
      } else nextBar = 0;
      // 가끔 나는 소리: 잦기 × 간격 / 평균 사이
      if (mix.clank && rnd() < (mix.clank * dt) / 2.6) clank(ac, out, now + rnd() * 0.1, 0.05 * (0.6 + rnd() * 0.4));
      if (mix.quack && rnd() < (mix.quack * dt) / 5) quack(ac, out, now + rnd() * 0.1, 0.05);
      if (mix.harbor) {
        if (rnd() < (mix.harbor * dt) / 13) horn(ac, out, now, 0.06);
        else if (rnd() < (mix.harbor * dt) / 6) beeps(ac, out, now, 0.018);
      }
    },
  };
}

/* ── 점검용: 소리를 실제로 그려 보고 크기를 잰다 (스피커 없이) ── */
export async function renderOffline(build, sec = 1, sr = 22050) {
  const ac = new OfflineAudioContext(1, Math.ceil(sec * sr), sr);
  const out = vca(ac);
  out.gain.value = 1;
  out.connect(ac.destination);
  build(ac, out);
  const buf = await ac.startRendering();
  return buf.getChannelData(0);
}
export function levels(x, sr = 22050) {
  let peak = 0, sum = 0, last = 0;
  for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > peak) peak = a; sum += x[i] * x[i]; if (a > 0.003) last = i; }
  return { peak: Math.round(peak * 1000) / 1000, rms: Math.round(Math.sqrt(sum / x.length) * 10000) / 10000, end: Math.round((last / sr) * 100) / 100, nan: x.some((v) => !Number.isFinite(v)) };
}
/** 효과음 하나를 그려 본다 (o: 효과음 옵션) */
export const renderSfx = (name, o = {}, sec = 3) => renderOffline((ac, out) => { const r = SFX[name](ac, out, 0.02, o); if (r && r.stop) { /* press: 끝까지 */ } }, sec);
/** 환경음 판을 mix로 sec초 그려 본다 (같은 seed면 같은 소리) */
export const renderBed = (mix, sec = 4, seed = 7) => renderOffline((ac, out) => {
  const bed = createBed(ac, out, mulberry32(seed));
  for (let t = 0; t < sec; t += 0.12) bed.step(t, 0.12, mix);
}, sec);

/* ── 소리 장치 ── */
const MASTER = 0.8;
/**
 * @param o.muted  처음부터 끔 (?mute)
 * @param o.shot   () => 지금 카메라 장면 이름 · o.screen () => 지금 이야기 화면 · o.feats () => 보이는 묶음 Set
 */
export function createSound({ muted = false, shot = () => null, screen = () => '', feats = () => new Set() } = {}) {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ac = null, master = null, sfxBus = null, ambBus = null, bed = null, hidPaused = false, unlocked = false;
  const log = [];
  const api = {
    muted, log, mix: ambientMix('', null),
    /** 효과음. o.at: 몇 초 뒤 · 돌려줌: 소리를 냈으면 길이(press는 멈추개), 못 냈으면 null */
    play(name, o = {}) {
      log.push({ n: name, t: Math.round(performance.now() + (o.at || 0) * 1000), team: o.team, kind: o.kind, cue: o.cue });
      if (log.length > 600) log.splice(0, log.length - 600);
      if (!SFX[name] || !running()) return null;
      try { return SFX[name](ac, sfxBus, ac.currentTime + 0.012 + (o.at || 0), o); } catch (e) { return null; }
    },
    /** 마을 묶음이 새로 생김 → 그 자리 소리 (같은 소리는 한 번, 차례로 조금씩 늦게) */
    cues(names, delay = 0) {
      const kinds = [...new Set(names.map((n) => CUES[n]).filter(Boolean))];
      kinds.forEach((k, i) => api.play(k, { at: delay + i * 0.18, cue: true }));
      return kinds;
    },
    count: (n) => log.filter((x) => x.n === n).length,
    setMuted(b) {
      api.muted = !!b;
      if (api.muted) {
        if (ac) { master.gain.setTargetAtTime(0, ac.currentTime, 0.03); setTimeout(() => { if (api.muted && ac.state === 'running') ac.suspend(); }, 160); }
      } else {
        wake();
        if (ac) master.gain.setTargetAtTime(MASTER, ac.currentTime, 0.05);
      }
      return api.muted;
    },
    state: () => ({ ctx: ac ? ac.state : 'none', muted: api.muted, mix: { ...api.mix }, gain: master ? Math.round(master.gain.value * 1000) / 1000 : null }),
  };
  const running = () => !!ac && ac.state === 'running' && !api.muted;
  function build() {
    ac = new AC();
    master = vca(ac); master.gain.value = MASTER;
    const comp = ac.createDynamicsCompressor();             // 여러 소리가 겹쳐도 찢어지지 않게
    comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
    link(master, comp, ac.destination);
    sfxBus = vca(ac); sfxBus.gain.value = 1; sfxBus.connect(master);
    ambBus = vca(ac); ambBus.gain.value = 0.3; ambBus.connect(master);
    bed = createBed(ac, ambBus, mulberry32(11));
  }
  function wake() {
    if (!AC || api.muted) return;
    try {
      if (!ac) build();
      if (ac.state === 'suspended' && !document.hidden) ac.resume();
      if (!unlocked) {                                     // 옛 iPad: 누르는 순간 아주 짧은 소리를 한 번 내야 풀린다
        const b = ac.createBuffer(1, 1, ac.sampleRate), s = ac.createBufferSource();
        s.buffer = b; s.connect(ac.destination); s.start(0); unlocked = true;
      }
    } catch (e) { ac = null; }
  }
  for (const ev of ['pointerdown', 'touchend', 'keydown']) addEventListener(ev, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden && ac.state === 'running') { ac.suspend(); hidPaused = true; }
    else if (!document.hidden && hidPaused) { hidPaused = false; if (!api.muted) ac.resume(); }
  });
  setInterval(() => {                                      // 환경음: 보이는 곳이 바뀌면 천천히 바뀐다
    api.mix = ambientMix(screen(), shot(), feats());
    if (running()) bed.step(ac.currentTime + 0.03, 0.12, api.mix);
  }, 120);
  return api;
}
