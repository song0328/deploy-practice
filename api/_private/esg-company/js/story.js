/* ═══════════════════════════════════════════════════════════════
   story.js — 3단계: 이야기 흐름 (태블릿 1대를 돌려 쓴다)
   타이틀 → 역할(네 장 다 펼침 + 팀 목표) → 1장 시작 → [넘겨 주세요 → 결재 서류] × 4
   (대표 결재 전에 환경팀·재무팀이 자기만 보는 자료를 보고 추천 도장)
   → 2031 → 5년 동안 달라진 곳(카메라가 차례로 찾아감) → 사진대지 → 1장 흐름도
   · 글은 전부 story/ch1.mjs에서 읽는다. 여기 있는 글자는 버튼 이름, "태블릿을 넘겨 주세요",
     서류 양식 칸 이름(담당·일자·제목·결재·끝·기간·맡은 일·팀 목표·자료)뿐
   · 모양은 실제 회사 서류를 따른다: 기안문(머리 표 + 제목 줄 + 가·나·다 + 끝. + 결재란),
     팀 보고서 표, 문서철 표지, 결재 대장. 팀 색은 도장에만, 펜으로 그린 동그라미는 볼펜색
   · 소리(5단계): 화면마다 효과음을 부른다(sound.play) — 도장·볼펜·서류·카드·연도·팀 호출음·카메라 바람·사진기.
     좋은/나쁜 결과를 알리는 소리는 없다. 마을이 바뀌는 소리·환경음은 main.js가 3D를 보고 낸다
   · 저장은 5년마다 한 번(2026-12-24 사용자: "5년마다 저장하는 버튼이 있어서 학생들이 잘못 눌렀을 때 돌아갈 수 있게").
     장 마지막 화면의 「저장하기」 → 그 장 안에서 잘못 고르면 「저장한 곳으로」. 저장은 한 칸뿐이고 결재 하나씩 되돌리지는 않는다.
     새로 고치거나 창이 닫혀도 타이틀의 「저장한 곳부터 하기」로 돌아온다
     검사·개발용으로만 ?at=단계&picks=abca 로 그 차례에 바로 들어간다(화면엔 아무 표시 없음)
   ═══════════════════════════════════════════════════════════════ */
import { GAME, START, CASH, CASH_TALKER, TEAM_TALKERS, TALK_UI, ROLES, ROLE_DUTY, ROLE_KEEP, KEEP_HEAD, TEAM_GOAL, WORLD_LAYERS, WORLD_START, WORLD_SIGNS, SPOT_FACTS, apply } from '../story/ch1.mjs';
import * as C1 from '../story/ch1.mjs';
import { CASES_UI, SAVE_UI } from '../story/ch1.mjs';
import { GOALS, SECRET_UI, pctOf } from '../story/secrets.mjs';
import { BONUS, DAYS, GIVE, JELLY_UI, RANKS, START_JELLY, drawDays } from '../story/jelly.mjs';   // 5년마다 정부 지원금 (2026-12-25 사용자, 전에는 젤리 시간)
import { PICS } from '../story/pics.mjs';   // 사례 카드 그림 (2026-12-22 사용자)
import * as C2 from '../story/ch2.mjs';
import * as C3 from '../story/ch3.mjs';
import * as C4 from '../story/ch4.mjs';
import { sealSVG, stampSVG, companyMark } from './seal.js';

const KEYS = ['가', '나', '다'];
const METERS = [
  { k: 'money', label: '돈' },
  { k: 'env', label: '환경' },
  { k: 'people', label: '사람' },
  { k: 'trust', label: '신뢰' },
];
const METER_NAME = Object.fromEntries(METERS.map((m) => [m.k, m.label]));
const TEAM_ORDER = ['ceo', 'env', 'hr', 'fin'];
const INK = { ceo: '#2E2A25', env: '#2B6447', hr: '#B0532A', fin: '#2D5179' };   // 종이 위에 찍히는 팀 잉크
const CREAM = '#F3EBD9';
const OWNER = Object.fromEntries(Object.entries(ROLE_KEEP).map(([t, x]) => [x.meter, t]));   // 막대 → 그 막대를 지키는 팀
/** 「환경팀이 지킬 것」·「대표가 지킬 것」 — 받침에 맞춰 이/가 */
export function keepHead(team) {
  const w = ROLES[team], c = w.charCodeAt(w.length - 1);
  const has = c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0;
  return KEEP_HEAD.replace('{team}이', w + (has ? '이' : '가'));
}
/** 결재 서류의 「○○팀이 지킬 것」 칸: 팀 도장 · 늘 지킬 것 · 이 결재에서 볼 것 · 그 팀 막대 (2026-12-18 사용자) */
const keepHTML = (team, d, s, cls = '') => {
  const K = ROLE_KEEP[team], m = K.meter;
  return `
          <section class="keep t-${team}${cls ? ' ' + cls : ''}" data-team="${team}">
            <header class="kp-h"><span class="kp-seal">${sealSVG(team, { ink: INK[team], rough: 0.5, rotate: -4, seed: 41 })}</span><b>${esc(keepHead(team))}</b>${peekBtn(team)}</header>
            ${cls === 'in-ask' ? '' : `<p class="kp-t">${esc(K.text)}</p>`}
            ${d?.keep?.[team] ? `<p class="kp-d">${esc(d.keep[team])}</p>` : ''}
            ${cls === 'in-ask' ? '' : `<span class="kp-m"><em>${METER_NAME[m]}</em>${miniBar(m, s[m], TEAM_GOAL.lines[m])}</span>`}
          </section>`;
};
const HOLD = 600;                       // 도장: 이만큼 누르고 있어야 한다(실수로 눌리지 않게)
const SAVE_KEY = 'company20.save.v1';
const OLD_SAVE_KEY = 'esg-company.save.v1';   // 예전 판이 남긴 저장 — 처음 열 때 지운다
/* ── 장(章) 목록 (2026-12-10 사용자: 2단계 설계 + 장마다 결산 보고서) ──
   1장 story/ch1.js · 2장 story/ch2.js. 지표·통장 규칙(CASH)·마을 규칙(WORLD_LAYERS)은 1장 파일 것을 이어 쓴다.
   picks는 결정 id로 모든 장을 한 곳에 담는다 */
export const CHAPTERS = [
  { ...C1.CHAPTER, tour: C1.TOUR, recap: C1.RECAP, waits: C1.WORLD_WAITS, ahead: C1.AHEAD, cases: C1.CASES },
  { ...C2.CHAPTER, tour: C2.TOUR, recap: C2.RECAP, waits: C2.WORLD_WAITS, ahead: C2.AHEAD, cases: C2.CASES },
  { ...C3.CHAPTER, tour: C3.TOUR, recap: C3.RECAP, waits: C3.WORLD_WAITS, ahead: C3.AHEAD, compare: C3.COMPARE, cases: C3.CASES },
  { ...C4.CHAPTER, tour: C4.TOUR, recap: C4.RECAP, waits: C4.WORLD_WAITS, ahead: C4.AHEAD, compare: C4.COMPARE, ending: C4.ENDING, cases: C4.CASES },
].map((c, ci) => {
  const [no, ...rest] = c.title.split(' · ');
  const [y0, y1] = c.years.split(/[–-]/).map(Number);
  return { ...c, ci, no, name: rest.join(' · '), y0, y1 };
});
const DECISIONS = CHAPTERS.flatMap((c) => c.decisions.map((d) => Object.assign(d, { ci: c.ci })));   // 모든 장의 결정, 차례대로
/** 글·숫자 대신 (f) => … 로 쓴 칸 (2장 상황 글·돈) */
const val = (x, f) => (typeof x === 'function' ? x(f) : x);
const yearOf = (d) => parseInt(d.doc.date, 10);
/** 장 쪽지 글 틀(둘러보기 한 줄 등)은 1장 것을 같이 쓴다 */
const TOUR = C1.TOUR;

/** 글 속 곧은 따옴표 "…" 를 둥근 따옴표 “…” 로 (서류 글씨답게) */
export const curly = (s) => String(s).replace(/"([^"]*)"/g, '“$1”');
/** 문장마다 한 덩어리(좁은 화면에서 문장 사이에서만 줄이 넘어가게) */
// 뒤돌아보기 정규식(?<=)은 iPadOS 16.4 미만에서 파일 전체가 안 읽혀 빈 화면이 된다 — 쓰지 않는다
const sentences = (s) => String(s).replace(/([.?!])\s+/g, '$1\n').split('\n').map((x) => `<span class="sent">${esc(x)}</span>`).join(' ');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ARROW = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13M11.5 5.5 16 10l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
const nextBtn = (cls = '') => `<button class="next ${cls}" type="button"><span>다음</span>${ARROW}</button>`;
const PEN = '#2A3A86';                  // 볼펜 잉크(고른 줄 동그라미, 흐름도 선)

/* 2027-01-01 사용자(학교에서 돌려 본 뒤): "한명씩 태블릿을 전달하는 형식이잖아. 그러다 보니 전체적으로 봐야하는 보고서 부분이 너무 길어져서 실제사례같은 것은 빼고 전체적으로 같이 보는 장면을 줄여야할것 같아"
   → 장 끝에 다 같이 보는 화면: 끝 연도 → 둘러보기(두 곳) → 한 장 보고서 → 정부 지원금. 사진대지·결재 대장·실제 사례는 ?full 로만(예전 긴 판 — 검사와, 다시 켤 때를 위해) */
const FULL = typeof location !== 'undefined' && new URLSearchParams(location.search).has('full');
const TOUR_MAX = 2;
/* ── 진행 순서(긴 판): 역할 → 비밀 목표 → 장마다 [시작 → (넘겨 주세요 → 결재) × 4 → 끝 연도 → 둘러보기 → 사진대지 → 결재 대장 → 결산 보고서 → 정부 지원금 → 진짜 세상에서는(실제 사례 카드)] ── */
export function buildSteps(full = FULL) {
  const st = [{ t: 'roles', ch: 0 }, { t: 'secret', ch: 0 }];   // secret: 팀마다 비밀 목표 봉투 (2026-12-21 사용자)
  for (const C of CHAPTERS) {
    st.push({ t: 'intro', ch: C.ci });
    for (const d of C.decisions) {
      const di = DECISIONS.indexOf(d);
      for (const a of d.advisors || []) {
        st.push({ t: 'handoff', team: a, di, ch: C.ci, advise: true });
        st.push({ t: 'advise', team: a, di, ch: C.ci });
      }
      st.push({ t: 'handoff', team: d.role, di, ch: C.ci });
      st.push({ t: 'decide', team: d.role, di, ch: C.ci });
    }
    for (const t of full ? ['outro', 'tour', 'recap', 'flow', 'report'] : ['outro', 'tour', 'report']) st.push({ t, ch: C.ci });
    st.push({ t: 'jelly', ch: C.ci });   // 2026-12-24 사용자: 5년이 끝날 때마다 선생님께 정부 지원금(간식)을 받거나 돌려드린다
    if (full && (C.cases || []).length) st.push({ t: 'cases', ch: C.ci });   // 2026-12-20 사용자: 결산 보고서 다음에 뒤집힌 카드 → 눌러 보고 확인
  }
  st.push({ t: 'ending', ch: CHAPTERS.length - 1 });   // 20년 마지막 결산: 팀 목표 판정
  return st;
}
export const STEPS = buildSteps();
const lastCh = (picks) => Math.max(0, ...DECISIONS.filter((d) => d.id in picks).map((d) => d.ci));

/** 고른 것들로 지표·표식 (upto장까지만. -1이면 처음)
 *  돈 막대(money)는 선택지 effect.money를 쓰지 않고 실제 회사 돈(money())에서 계산한다 — moneyMeterOf
 *  (2026-12-13 사용자: 4장을 만들 때 돈 막대를 통장에 맞추기로. ESG를 꾸준히 한 회사가 통장은 튼튼한데 막대만 0 근처였다)
 *  now: 장을 다 골랐어도 장 끝 장사(closeYears) 전, 마지막 결재 바로 뒤 돈으로 (결재 서류에서 막대가 움직일 때) */
export function computeState(picks, upto = CHAPTERS.length - 1, now = false) {
  let s = { ...START };
  const f = new Set();
  for (const d of DECISIONS) {
    if (d.ci > upto) break;
    const o = d.options.find((x) => x.id === picks[d.id]);
    if (!o) continue;
    s = apply(s, o.effect);
    o.flags.forEach((x) => f.add(x));
  }
  s.money = moneyMeterOf(picks, upto, now);
  return { s, f };
}

/* ── 돈 막대 (0~100) ──
   회사 돈 점수 = (통장 − 처음 통장) − ½ × (빌린 돈 − 처음 빌린 돈) + 3 × (올해 남을 돈 − 처음 1년에 남던 돈)
   막대 = 처음 막대(60) + 점수 ÷ 20. 처음(통장 400억 · 빌린 돈 1,000억 · 1년 60억)이면 60.
   돈을 쓰면 바로 내려가고(통장·빚), 해 둔 일이 해마다 돈을 벌어 주면 통장에 쌓이면서 다시 오른다.
   빌린 돈은 반만 센다 — 빌린 이자는 이미 「올해 남을 돈」에서 빠지고, 설비를 사려고 빌린 돈은 설비가 남는다.
   올해 남을 돈은 3년 치만, 그것도 결재한 그해 것만 센다 — 더 멀리 세면 큰 투자가 고르는 순간부터 ▲로 보여서 망설일 까닭이 없어진다. 내년부터 드는 돈(탄소값 등)은 다음 서류부터 통장으로 보인다
   (2026-12-13 세 길 검사. 숫자를 바꾸면 COMPARE와 같이 다시 볼 것) */
const MM = { debt: 0.5, years: 3, k: 20 };
const moneyScore = (p) => (p.cash - CASH.start) - MM.debt * (p.debt - CASH.debt) + MM.years * (p.ahead - CASH.yearly);
export const meterOf = (p) => Math.max(0, Math.min(100, Math.round(START.money + moneyScore(p) / MM.k)));
function moneyMeterOf(picks, upto, now) {
  const M = money(picks);
  for (let ci = Math.min(upto, CHAPTERS.length - 1); ci >= 0; ci--) {
    const ds = CHAPTERS[ci].decisions.filter((d) => M.after[d.id]);
    if (M.ends[ci] && !(now && ci === upto)) return meterOf(M.ends[ci].end);
    if (ds.length) return meterOf(M.after[ds[ds.length - 1].id]);
  }
  return START.money;
}
/** 우리 회사 20년 점수 (story/ch4.js SCORE): 막대 점수 + 정직. 돌려줌 { total, max, parts[{label, pts, max, v}], honest{pts, max, minus[{k, pts, late}]} } */
export function scoreOf(picks) {
  const SC = C4.SCORE;
  const { f } = computeState(picks);
  const marks = CHAPTERS.map((c) => computeState(picks, c.ci).s);      // 장 끝 결산마다(2031·2036·2041·2046) 막대
  const parts = SC.parts.map((p) => { const v = marks.reduce((n, m) => n + m[p.k], 0); return { ...p, v, pts: Math.min(p.max, Math.round(v / (p.div * marks.length))) }; });
  const H = SC.honest;
  const minus = H.items.filter((x) => f.has(x.flag)).map((x) => { const late = (x.clear || []).some((c) => f.has(c)); return { k: x.k, late, pts: late ? H.late : H.minus }; });
  const honest = { pts: Math.max(0, H.max - minus.reduce((n, x) => n + x.pts, 0)), max: H.max, minus };
  const total = parts.reduce((n, p) => n + p.pts, 0) + honest.pts;
  return { total, max: parts.reduce((n, p) => n + p.max, 0) + H.max, parts, honest };
}
/** 결재 서류: 아무것도 안 고르면(base만) · 이 선택지를 고르면 — 통장·빚·올해 남을 돈 (돈 막대와 ▲▼에 쓴다) */
function peek(d, at, o) {
  let cash = at.cash + (val((d.money || {}).base, at.f) || 0) + (o ? val(o.won, at.f) || 0 : 0), debt = at.debt;
  if (cash < CASH.safe) { debt += CASH.safe - cash; cash = CASH.safe; }
  const f = o ? new Set([...at.f, ...o.flags]) : at.f;
  const ahead = CASH.yearly - Math.round((debt - CASH.debt) * CASH.rate) + flowsAt(f, yearOf(d)).reduce((n, x) => n + x.won, 0);
  return { cash, debt, ahead };
}
/** 이 선택지가 돈 막대를 올리나 내리나 (base만일 때와 비교. 5억 원보다 작으면 안 움직인 것으로) */
const moneyDir = (d, at, o) => { const x = moneyScore(peek(d, at, o)) - moneyScore(peek(d, at, null)); return Math.abs(x) < 5 ? null : x > 0 ? 'up' : 'down'; };

/* ── 회사 돈(억 원) ──
   장마다: 결재마다 [그 사이 장사(sinceYears) → 서류를 편다 → base + 고른 선택지 won] → 장 끝까지 장사(closeYears)
   해마다 남는 돈 = CASH.yearly − 새로 빌린 돈 이자 ± CASH.flows(표식에 따라). 통장이 안전선 아래면 그때마다 빌려서 안전선까지 */
// when: (f) => 참일 때만 · won: 숫자 대신 (f) => 숫자도 된다(4장: 남은 탄소값이 길마다 달라서)
const flowsAt = (f, y) => CASH.flows.filter((x) => f.has(x.flag) && (x.from == null || y >= x.from) && (x.to == null || y <= x.to)
  && (x.need || []).every((n) => f.has(n)) && !(x.stop || []).some((n) => f.has(n)) && (!x.when || x.when(f)))
  .map((x) => (typeof x.won === 'function' ? { ...x, won: x.won(f) } : x)).filter((x) => x.won);
/** 서류 줄의 when: 표식 이름 하나, 또는 (f) => 참/거짓 */
const rowOn = (r, f) => !r.when || (typeof r.when === 'function' ? r.when(f) : f.has(r.when));
const owesOf = (f) => CASH.owes.filter((x) => f.has(x.flag) && !x.clear.some((c) => f.has(c)));
/**
 * 돌려줌: at[결정 id] 서류를 펼친 때 { cash, debt, extra, yearly, f, since{net, extra, parts} }
 *         after[결정 id] { raw 고른 직후 통장, borrow 빌린 돈, cash, debt } · ends[장] { start, end, close } (다 고른 장만)
 */
export function money(picks) {
  let cash = CASH.start, debt = CASH.debt;
  const f = new Set(), assets = [], at = {}, after = {}, ends = [];
  const extra = () => Math.round((debt - CASH.debt) * CASH.rate);
  const yearly = (y) => CASH.yearly - extra() + flowsAt(f, y).reduce((n, x) => n + x.won, 0);
  const borrow = () => { const b = Math.max(0, CASH.safe - cash); debt += b; cash += b; return b; };
  const runYears = (years) => {
    let net = 0, ex = 0;
    const parts = new Map();
    for (const y of years) {
      ex += extra();
      for (const x of flowsAt(f, y)) parts.set(x.k, (parts.get(x.k) || 0) + x.won);
      const n = yearly(y);
      cash += n; net += n;
      borrow();
    }
    return { net, extra: ex, parts: [...parts] };
  };
  // ahead: 돈 막대에 쓰는 「올해 남을 돈」(결재한 그해). 장 끝(end)은 그다음 해
  const snap = (y, ay = y) => ({ cash, debt, extra: extra(), yearly: yearly(y), ahead: yearly(ay), assets: assets.slice(), owes: owesOf(f), f: new Set(f) });
  for (const C of CHAPTERS) {
    const start = snap(C.y0);
    let done = true;
    for (const d of C.decisions) {
      const m = d.money || {};
      const since = m.sinceYears ? runYears(m.sinceYears) : null;
      at[d.id] = { ...snap(yearOf(d)), since };
      const o = d.options.find((x) => x.id === picks[d.id]);
      if (!o) { done = false; break; }
      const w = val(o.won, f) || 0;
      cash += (val(m.base, f) || 0) + w;
      const raw = cash, b = borrow();
      after[d.id] = { raw, borrow: b, cash, debt };
      if (o.asset) assets.push({ k: o.asset, won: val(o.assetWon, f) ?? -w, d, o });
      o.flags.forEach((x) => f.add(x));
      after[d.id].ahead = yearly(yearOf(d));
    }
    if (!done) break;
    const close = runYears(C.closeYears);
    ends[C.ci] = { start, end: snap(C.y1 + 1, C.y1 + 1), close };
  }
  return { at, after, ends };
}
/** 장 끝 돈(end)에서 지금 표식 그대로 n년 더 가면: 해마다 남는 돈(새로 빌린 이자는 다시 계산) → 안전선 아래면 빌린다 */
export function project(end, n) {
  const ex = (d) => Math.round((d - CASH.debt) * CASH.rate);
  const base = end.yearly + ex(end.debt);
  let cash = end.cash, debt = end.debt;
  for (let i = 0; i < n; i++) {
    cash += base - ex(debt);
    if (cash < CASH.safe) { debt += CASH.safe - cash; cash = CASH.safe; }
  }
  return { cash, debt };
}
/** di번째 결정 서류를 펼친 때의 회사 돈 */
export const cashOf = (di, picks) => money(picks).at[DECISIONS[di].id];
/** 이 선택지를 고르면: 통장이 얼마가 되고(raw), 안전선까지 얼마를 빌려야 하나(borrow) */
export function cashAfter(d, at, o) {
  const raw = at.cash + (val((d.money || {}).base, at.f) || 0) + (val(o.won, at.f) || 0);
  return { raw, borrow: Math.max(0, CASH.safe - raw) };
}
/** 억 원 숫자: 1070 → "1,070억 원" */
const won = (n, unit = '억 원') => `${n < 0 ? '−' : ''}${Math.abs(Math.round(n)).toLocaleString('ko-KR')}${unit}`;
/** 받침이 있으면 a, 없으면 b ("신제품 개발" → 은, "직원 보너스" → 는) */
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c <= 11171 && c % 28 ? a : b; };
/** 글틀 채우기: "{k}({won})" + { k, won } — 값은 이미 화면에 넣을 수 있게 다듬은 것 */
const fill = (tpl, v) => tpl.replace(/\{([^}]+)\}/g, (_, k) => v[k] ?? '');
/** 하려던 일(money.plan): 통장이 raw가 되면 할 수 있나 — 안전선 위로 남는 돈(spare)이 plan.won 이상이면 ok */
export function planOf(d, raw) {
  const p = (d.money || {}).plan;
  if (!p) return null;
  const spare = raw - CASH.safe;
  return { p, spare, ok: spare >= p.won };
}
/** 선택지 돈 줄 셋째 줄 글(태그 없이): "그러면 신제품 개발(50억 원)은 어렵다 · 안전선 위로 40억 원뿐" */
export function planText(d, raw, wrap = (s) => s) {
  const pl = planOf(d, raw);
  if (!pl) return '';
  const P = CASH.plan, v = { k: wrap(pl.p.k), won: won(pl.p.won), 은: josa(pl.p.k, '은', '는'), spare: won(Math.max(0, pl.spare)) };
  return fill(esc(pl.ok ? P.ok : P.no), v) + (!pl.ok && pl.spare >= 0 ? ` · ${fill(esc(pl.spare > 0 ? P.spare : P.none), v)}` : '');
}
/** 통장 막대: 안전선 눈금 + 지금 돈 */
const cashBar = (v) => `<span class="cash-bar${v < CASH.safe ? ' low' : ''}" style="--v:${Math.max(0, Math.min(1, v / CASH.scale)).toFixed(3)};--safe:${(CASH.safe / CASH.scale).toFixed(3)}"><b></b><i></i></span>`;
/** 그 사이 장사 한 줄: "56억 원이 남았다 (새로 빌린 돈 이자 −4억 원 · 수소 연구비 −25억 원)" */
function sinceText(sn) {
  const parts = [...(sn.extra ? [['새로 빌린 돈 이자', -sn.extra]] : []), ...sn.parts]
    .map(([k, v]) => `${k} ${v > 0 ? '+' : '−'}${won(Math.abs(v))}`);
  return `${won(Math.abs(sn.net))}이 ${sn.net >= 0 ? '남았다' : '모자랐다'}${parts.length ? ` (${parts.join(' · ')})` : ''}`;
}

/* ── 3D 마을 ── */
/** ci장 끝 마을 (ci가 -1이면 2027년 처음 모습) */
export function worldEndOf(picks, ci) {
  if (ci < 0) return { ...WORLD_START };
  const { s, f } = computeState(picks, ci);
  return Object.fromEntries(WORLD_LAYERS.map((l) => [l.id, l.pick(s, f)]));
}
/** ci장을 하는 동안의 마을: 앞 장 끝 모습에서, 층마다 기다리는 그 장 결정이 다 끝났으면 바뀐 모습 */
export function worldOf(picks, ci = lastCh(picks)) {
  const start = worldEndOf(picks, ci - 1);
  const { s, f } = computeState(picks, ci);
  const waits = CHAPTERS[ci].waits || {};
  return Object.fromEntries(WORLD_LAYERS.map((l) => [l.id, (waits[l.id] || []).every((id) => id in picks) ? l.pick(s, f) : start[l.id]]));
}
/** 결재 직후 카메라가 보러 갈 곳: 바뀐 층 중 가장 눈에 띄는 곳 (없으면 null = 서류 장면 그대로) */
export function focusOf(before, after) {
  const ch = (k) => before[k] !== after[k];
  if (ch('factory') && /lab/.test(after.factory) && !/lab/.test(before.factory)) return 'lab';
  for (const [k, shot] of [['factory', 'factory'], ['office', 'office'], ['river', 'river'], ['partner', 'partner'], ['port', 'port'], ['square', 'square'], ['news', 'square']]) if (ch(k)) return shot;
  return null;
}
const chosenIn = (ci, picks) => CHAPTERS[ci].decisions
  .map((d) => { const i = d.options.findIndex((o) => o.id === picks[d.id]); return { d, o: d.options[i], i }; }).filter((x) => x.o);
/**
 * 사진대지 한 칸의 "결재": 그 장 결정 가운데, 다르게 골랐다면 이 장소 모습이 달라졌을 결정들 (다 고른 뒤에 쓴다)
 * 돌려줌: [{ d, o, i }] — d 결정, o 고른 선택지, i 가·나·다 순서
 */
export function causesOf(layerId, picks, ci = 0) {
  const L = WORLD_LAYERS.find((l) => l.id === layerId);
  const look = (p) => { const { s, f } = computeState(p, ci); return L.pick(s, f); };
  const now = look(picks);
  return chosenIn(ci, picks).filter(({ d }) => d.options.some((o) => o.id !== picks[d.id] && look({ ...picks, [d.id]: o.id }) !== now));
}
/**
 * 둘러보기: 그 장 처음 모습(앞 장 끝)과 달라진 곳만, 그 장 TOUR.stops 순서대로 (다 고른 뒤에 쓴다)
 * 돌려줌: [{ p 들를 곳, part 그곳의 끝 부분, c 쪽지 글(change[part]), why 그렇게 만든 그 장 결정들 [{d, o, i}] }]
 *  why — c.why: 그 표식(flags)을 단 선택지 · c.meter: 그 막대를 장 처음에서 움직인 쪽으로 같이 움직인 선택지
 */
export function tourOf(picks, ci = 0) {
  const base = worldEndOf(picks, ci - 1), fin = worldEndOf(picks, ci);
  const s0 = computeState(picks, ci - 1).s, { s } = computeState(picks, ci);
  const partOf = (p, v) => (p.part ? p.part(v) : v);
  const chosen = chosenIn(ci, picks);
  return CHAPTERS[ci].tour.stops.filter((p) => partOf(p, fin[p.layer]) !== partOf(p, base[p.layer]) && p.change[partOf(p, fin[p.layer])]).map((p) => {
    const part = partOf(p, fin[p.layer]), c = p.change[part];
    const sign = c.meter ? Math.sign(s[c.meter] - s0[c.meter]) : 0;
    const why = chosen.filter(({ o }) => (c.why ? c.why.some((x) => o.flags.includes(x)) : sign !== 0 && Math.sign(o.effect[c.meter] || 0) === sign));
    return { p, part, v: fin[p.layer], c, why };
  });
}
/** 짧은 둘러보기: 달라진 곳 가운데 두 곳. 눈에 보이는 곳(막대로 바뀌는 광장 말고) 먼저, 여러 결정이 모인 곳 먼저. 도는 차례는 그대로 */
export function tourPick(stops, max = TOUR_MAX) {
  const score = (x) => (x.c.meter ? 0 : 10) + x.why.length;
  const keep = new Set([...stops].sort((a, b) => score(b) - score(a)).slice(0, max));
  return stops.filter((x) => keep.has(x));
}
/** 둘러보기 쪽지 한 줄: "인사팀의 「밝히고 고치기」 결정" (2026-12-06 사용자: "골라서로 말고 명사로 끝내자") */
export const tourLine = (team, o) => TOUR.line.replace('{team}', ROLES[team]).replace('{opt}', o.short);
/** 추천 도장 자리: 결정마다 팀마다 (2장에도 대표 앞 추천이 있다) */
const rk = (d, team) => `${d.id}:${team}`;
export const teamCode = (picks) => DECISIONS.map((d) => KEYS[d.options.findIndex((o) => o.id === picks[d.id])] || '·').join('');

/* ── 팀마다 비밀 목표 (story/secrets.js) ── goals = { ceo: 0~2, env, hr, fin } 팀마다 뽑힌 것 */
const drawGoals = () => Object.fromEntries(TEAM_ORDER.map((t) => [t, Math.floor(Math.random() * GOALS[t].length)]));
const goalOf = (goals, team) => GOALS[team][goals?.[team] ?? 0];
/** 이 장 5년 동안 이 팀의 비밀 목표: { pct, now } — 장을 다 고르기 전이면 null */
export function secretAt(picks, goals, team, ci) {
  const E = money(picks).ends[ci];
  if (!E) return null;
  const fx = chosenIn(ci, picks).map(({ o }) => o.effect), n = (k, g) => fx.filter((e) => (e[k] || 0) * g > 0).length;
  const { p, now } = goalOf(goals, team).test({
    s0: computeState(picks, ci - 1).s, s: computeState(picks, ci).s, won,
    borrowed: E.end.debt - E.start.debt, cash: E.end.cash, yearly: E.end.yearly, up: (k) => n(k, 1), down: (k) => n(k, -1),
  });
  return { pct: pctOf(p), now };
}
/* ── 정부 지원금 (story/jelly.js — 코드 이름은 젤리 그대로) ── S.jelly.start 시작 지원금 · .adj 손으로 맞춘 것(잘못 셌을 때) · .rank 마지막 등수 젤리 { goal, i } · [장] = { goal: 보너스 개수, day: 그날 개수(−1도), open: 달력을 넘겼나, check: 막대를 봤나 } */
const jellySum = (J) => Math.max(0, Object.values(J).reduce((n, x) => n + (x.goal || 0) + (x.day || 0), 0));
/** 꽃가루: 위에서 n장이 나풀나풀 떨어지고 저절로 사라진다 (종이 밖에 있어 저장 그림에는 안 찍힌다) */
const CONFETTI_INK = ['#C0392B', '#E09A2B', '#3F7F5A', '#3B6EA5', '#8A5BB0', '#F4EDDC'];
function confetti(host, n, wait = 0) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = (a, b) => a + Math.random() * (b - a), box = document.createElement('div');
  box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = Array.from({ length: n }, (_, i) => `<i style="left:${r(1, 98).toFixed(1)}%;width:${r(8, 13).toFixed(0)}px;height:${r(11, 18).toFixed(0)}px;background:${CONFETTI_INK[i % CONFETTI_INK.length]};--x:${r(-90, 90).toFixed(0)}px;--r:${r(300, 900).toFixed(0)}deg;--y:${r(180, 900).toFixed(0)}deg;animation-duration:${r(2.4, 4.2).toFixed(2)}s;animation-delay:${(wait + r(0, 1.1)).toFixed(2)}s"></i>`).join('');
  host.appendChild(box);
  setTimeout(() => box.remove(), (wait + 5.6) * 1000);
}
/** 개수 + 맞추는 단추(− ＋). 저장 그림에는 단추가 안 찍힌다 */
const jellyCount = (n) => `<span class="jl-step"><button type="button" data-step="-1" aria-label="지원금 하나 빼기" data-html2canvas-ignore${n ? '' : ' disabled'}>−</button><strong>${n}${esc(JELLY_UI.unit)}</strong><button type="button" data-step="1" aria-label="지원금 하나 더하기" data-html2canvas-ignore>+</button></span>`;
/** 지원금 동전 하나 (= 간식 1개) */
const jellyBean = (i, cls = '') => `<svg class="jb${cls}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.2" fill="#E3AE3C" stroke="#2B2722" stroke-width="1.6"/><circle cx="12" cy="12" r="7.4" fill="none" stroke="#8A6215" stroke-width="1.1"/><path d="M7.2 8.4l2.2 7.4L12 9.4l2.600 6.400 2.200-7.400M6.800 11.800h10.400" fill="none" stroke="#2B2722" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const jellyRow = (n, added = 0) => Array.from({ length: n }, (_, i) => jellyBean(i, i >= n - added ? ' new' : '')).join('');
/** 누르고 있는 동안만 비밀 목표가 보이는 단추 (js 아래 watchPeek). ch를 주면 그 5년에 어땠는지도 */
const peekBtn = (team, ch = null) => `<button class="sg-peek sg-btn" type="button" data-team="${team}"${ch == null ? '' : ` data-ch="${ch}"`}>${esc(SECRET_UI.peek)}</button>`;
const pctBar = (pct, team) => `<span class="sg-bar t-${team}"><b style="width:${pct}%"></b></span>`;

/** 막대가 오를지(up) 내릴지(down). 얼마나는 안 알려 준다
    (2026-12-05 사용자 결정: 중학생이 알아보기 쉽게 선택지마다 ▲▼, 고른 줄은 위 막대에도) */
function dotsFor(option, mdir) {
  const d = {};
  for (const [k, v] of Object.entries(option?.effect || {})) if (v && k !== 'money') d[k] = v > 0 ? 'up' : 'down';
  if (mdir) d.money = mdir;               // 돈은 effect가 아니라 실제 통장으로 (moneyDir)
  return d;
}
/** 선택지 줄 아래: 움직일 막대 이름 + ▲▼ (막대 순서대로, 막대 색) */
/** 검사용: 이 서류(at = 펼친 때 통장)에서 선택지 하나가 움직일 막대 { 막대: 'up'|'down' } — 서류·결산 보고서의 ▲▼와 같은 계산 */
export const optionDots = (d, at, o) => dotsFor(o, at && moneyDir(d, at, o));
/** 검사용: 서류를 펼친 때 돈 막대(올해 장사 base까지 — 결재 서류 첫 모습) */
export const docMeter = (d, at) => meterOf(peek(d, at, null));
const fxRow = (option, mdir) => {
  const d = dotsFor(option, mdir);
  return `<span class="fx">${METERS.filter((m) => d[m.k]).map((m) => `<span class="fx-i fx-${d[m.k]}" data-k="${m.k}">${m.label}<i></i></span>`).join('')}</span>`;
};
/** 상황 글: 따옴표 속 말은 목소리처럼 따로, 나머지는 설명 — 순서는 그대로 */
function situationHTML(text) {
  const out = [];
  let last = 0;
  for (const m of text.matchAll(/"([^"]+)"/g)) {
    const before = text.slice(last, m.index).trim();
    if (before) out.push(`<p class="situ">${esc(before)}</p>`);
    out.push(`<p class="voice">“${esc(m[1])}”</p>`);
    last = m.index + m[0].length;
  }
  const tail = text.slice(last).trim();
  if (tail) out.push(`<p class="situ">${esc(tail)}</p>`);
  return out.join('');
}
const meterRow = (s, dots = {}, mine = null) => METERS.map((m) => `
    <div class="meter${OWNER[m.k] === mine ? ' mine' : ''}" data-k="${m.k}" style="--v:${(s[m.k] / 100).toFixed(3)};--line:${TEAM_GOAL.lines[m.k] / 100}">
      <span class="m-dot ${dots[m.k] ? 'm-dot--' + dots[m.k] : ''}"></span>
      <span class="m-label">${OWNER[m.k] === mine ? `<span class="m-seal">${sealSVG(mine, { ink: INK[mine], rough: 0.4, seed: 51 })}</span>` : ''}${m.label}</span>
      <span class="m-bar"><i class="m-ghost"></i><b></b></span>
    </div>`).join('');
/** 서류 전에 사람이 말로 알려 주는 줄들 (결정의 talk, 2026-12-22 사용자) → [{ who: {name, who, look}, key, html, bar }]
    결재 서류: 상황(story) → 회계 담당 돈 얘기(통장 첫 줄 + cash + 하려던 일) → end
    추천 서류(team): 상황(story) → 그 팀 자료 얘기(briefs[team].talk, 재무팀이면 하려던 일도) → 「○○팀은 대표님께 무엇을 추천할까요?」
    숫자 자리는 통장 계산(at)으로 채우고 굵게. 줄마다 when(결정 표식, '!표식', 함수)이 맞을 때만 */
export function talkLines(d, at, team = null) {
  const m = d.money || {}, f = at.f, base = val(m.base, f) || 0;
  const v = { cash: won(at.cash), safe: won(CASH.safe), noCut: won(at.cash + base), gap: won(-base), yearly: won(at.yearly),
    debt: won(at.debt), interest: won(CASH.interest + at.extra), planK: m.plan?.k || '', planWon: m.plan ? won(m.plan.won) : '', net: at.since ? won(Math.abs(at.since.net)) : '' };
  const bars = { cash: at.cash, noCut: at.cash + base };
  const on = (x) => !x.when || (typeof x.when === 'function' ? x.when(f) : x.when[0] === '!' ? !f.has(x.when.slice(1)) : f.has(x.when));
  const line = (key, x) => {
    const t = typeof x === 'string' ? { t: x } : x;
    if (!on(t)) return [];
    const who = key === 'from' ? d.from : key === 'cash' ? CASH_TALKER : TEAM_TALKERS[key];
    return [{ who, key, html: esc(val(t.t, f)).replace(/\{(\w+)\}/g, (_, k) => `<b>${esc(v[k] ?? '')}</b>`), bar: t.bar ? bars[t.bar] : null }];
  };
  const T = d.talk;
  const out = T.story.flatMap((g) => g.say.flatMap((x) => line(g.who, x)));
  const planLine = m.plan ? [TALK_UI.plan] : [];
  if (team) {
    const b = d.briefs[team];
    const cashBrief = b.rows.some((r) => r.cash);
    out.push(...[...(b.talk || []), ...(cashBrief ? planLine : [])].flatMap((x) => line(team, x)));
    out.push(...line(team, fill(TALK_UI.advise, { team: ROLES[team] })));
  } else {
    const first = m.since && at.since
      ? fill(TALK_UI.since, { since: m.since, net: '{net}', how: TALK_UI.how[at.since.net >= 0 ? 0 : 1], cash: '{cash}' })
      : TALK_UI.open;
    out.push(...[{ t: first, bar: 'cash' }, ...T.cash, ...planLine].flatMap((x) => line('cash', x)));
    out.push(...line(T.end.who, T.end.t));
  }
  return out;
}
/** 안건을 들고 온 사람: 서류에 클립으로 꽂는 증명사진(사진은 mount 뒤에 portrait()로 채운다) */
const idpHTML = (d) => (d.from ? `
          <figure class="idp"><span class="idp-ph"></span><figcaption><b>${esc(d.from.name)}</b><small>${esc(d.from.who)}</small></figcaption><span class="clip" aria-hidden="true"></span></figure>` : '');
const miniBar = (k, v, line) => `<span class="mini-bar" data-k="${k}" style="--v:${(v / 100).toFixed(3)}${line != null ? `;--line:${line / 100}` : ''}"><b></b>${line != null ? '<i></i>' : ''}</span>`;

/* ── 개발·검사용 바로 가기: ?at=단계&picks=abca (결정 순서대로 a·b·c, 모르는 글자는 안 고른 것) ── */
function picksFromCode(code) {
  const picks = {};
  DECISIONS.forEach((d, i) => { const v = String(code || '').toLowerCase()[i]; if (d.options.some((x) => x.id === v)) picks[d.id] = v; });
  return picks;
}
/** 아직 안 고른 결정을 건너뛰어 갈 수는 없다: i가 그 결정 서류보다 뒤면 그 결정의 첫 차례(넘겨 주세요)로
    (2026-12-06 폰: 환경팀 결정을 건너뛴 채 둘러보기에 들어가 마지막 「확인」에서 멈췄다) */
function reachable(i, picks) {
  const need = STEPS.findIndex((st) => st.t === 'decide' && !(DECISIONS[st.di].id in picks));
  return need >= 0 && i > need ? STEPS.findIndex((st) => st.di === STEPS[need].di) : i;
}

/* 손가락이 닿은·뗀 실제 때(이벤트 시각). 화면이 잠깐 버벅여 이벤트 처리가 늦어도
   짧게 누른 것이 길게 누른 것으로 세어지지 않게. 옛 브라우저(시각이 0이거나 다른 기준)면 지금 시각 */
const evTime = (e) => {
  const now = performance.now();
  return e.timeStamp > 0 && e.timeStamp <= now + 50 ? e.timeStamp : now;
};

/* ── 누르고 있기: ms 동안 떼지 않으면 onDone. 일찍 떼면 onCancel ──
   떼었을 때는 실제로 닿은·뗀 시각으로 판정하고, 떼지 않아 저절로 찍히는 시계는 누름을 처리한 때부터 잰다
   (화면이 버벅여 손가락 뗀 것이 늦게 도착해도 짧은 누름이 찍히지 않게) */
function holdable(el, { ms = HOLD, can = () => true, onRefuse, onStart, onProgress, onCancel, onDone }) {
  let id = null, t0 = 0, tDown = 0, raf = 0, done = false;
  const finish = () => { if (done) return; done = true; id = null; cancelAnimationFrame(raf); onDone(); };
  const tick = () => {
    if (id === null || done) return;
    const p = Math.min(1, (performance.now() - t0) / ms);
    onProgress?.(p);
    if (p >= 1) finish(); else raf = requestAnimationFrame(tick);
  };
  el.addEventListener('pointerdown', (e) => {
    if (done || id !== null) return;
    e.preventDefault();
    if (!can()) { onRefuse?.(); return; }
    id = e.pointerId; t0 = performance.now(); tDown = evTime(e);
    try { el.setPointerCapture(id); } catch (err) { /* 무시 */ }
    onStart?.(); raf = requestAnimationFrame(tick);
  });
  const end = (e) => {
    if (id === null || e.pointerId !== id || done) return;
    if (evTime(e) - tDown >= ms) { finish(); return; }
    id = null; cancelAnimationFrame(raf); onCancel?.();
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('lostpointercapture', end);
}

/**
 * @param {object} o
 *   ui        이야기 화면을 넣을 곳
 *   setScene  (name, frame, {blend}) 뒤 3D 카메라 장면 · frame: (w,h) => [x,y] 주인공 자리 · blend: 그 초 동안 옮겨 감
 *   world     (map, {animate, delay}) 3D 마을 모습 바꾸기 → { changed, on, off }
 *   placeOf   (shot) 그 장면이 보여 주는 장소 이름 (결재 뒤 카메라가 옮겨 가면 아래 장소 이름도 바꾼다)
 *   snap      사진대지 사진 · portrait 증명사진 · sound 소리(js/sound.js, play(이름, {at…})) · lapse(ms, 방향) 연도가 넘어갈 때 구름·연기 빨리 감기 (없어도 돈다)
 */
/* ═══════════ 마지막 결산 → PNG (2026-12-20 사용자: "마지막 결산은 png 파일로 저장할 수 있도록 해 줘") ═══════════
   html2canvas(cdnjs)로 결산 종이만 그린다. 복제본에서는 높이 제한·스크롤·움직임·단추를 빼고, 태블릿 가로 폭으로 펼친다
   (폰에서 눌러도 같은 모양의 그림). 저장은 아티팩트 downloads 기능 — 그게 안 되는 화면이면 그림을 띄워 길게 눌러 저장하게 한다 */
const H2C_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
let h2cP = null, dlP = null;
const loadH2C = () => h2cP || (h2cP = new Promise((ok, no) => {
  if (window.html2canvas) return ok(window.html2canvas);
  const sc = document.createElement('script');
  sc.src = H2C_SRC; sc.async = true;
  sc.onload = () => (window.html2canvas ? ok(window.html2canvas) : no(new Error('html2canvas')));
  sc.onerror = () => { h2cP = null; no(new Error('html2canvas')); };
  document.head.appendChild(sc);
}));
/** downloads 기능: 마지막 결산이 뜰 때 미리 물어 둔다(답이 늦을 수 있어서). 없으면 null */
const downloadsP = () => dlP || (dlP = (async () => { try { return (await window.claude?.use?.('downloads')) || null; } catch (e) { return null; } })());
const within = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);
async function drawPaper(paper) {
  const h2c = await loadH2C();
  if (document.fonts?.ready) await document.fonts.ready;
  return h2c(paper, {
    scale: 2, useCORS: true, logging: false, backgroundColor: '#F4EDDC',
    windowWidth: 1280, windowHeight: 900,
    onclone: (doc) => {
      const st = doc.createElement('style');
      st.textContent = `*, *::before, *::after { animation: none !important; transition: none !important; }
        .report.ending { position: relative !important; left: 0 !important; top: 0 !important; transform: none !important; width: 1120px !important;
          max-height: none !important; height: auto !important; overflow: visible !important; box-shadow: none !important; }
        .report.ending .report-foot { display: none !important; }
        .report.ending .en-verdict { transform: rotate(-1.2deg) !important; }`;
      doc.head.appendChild(st);
      doc.querySelector('.report.ending')?.classList.remove('short');   // 저장 그림에는 자세한 내용까지
    },
  });
}
function showPNG(blob, filename) {
  const url = URL.createObjectURL(blob);
  const box = document.createElement('div');
  box.className = 'png-view';
  box.innerHTML = `<div class="pv-card paper"><p class="pv-t">태블릿은 그림을 길게 눌러서, 컴퓨터는 마우스 오른쪽 단추를 눌러서 저장하세요</p>
    <div class="pv-img"><img alt="20년 마지막 결산"></div><button class="fa" type="button">닫기</button></div>`;
  box.querySelector('img').src = url;
  box.querySelector('img').title = filename;
  const close = () => { box.remove(); URL.revokeObjectURL(url); };
  box.querySelector('button').addEventListener('click', close);
  box.addEventListener('click', (e) => { if (e.target === box) close(); });
  document.body.appendChild(box);
}
async function saveEndingPNG(paper, filename, btn) {
  if (!paper || btn.disabled) return;
  const label = btn.textContent;
  const done = (t) => { btn.textContent = t; setTimeout(() => { btn.textContent = label; btn.disabled = false; }, 1800); };
  btn.disabled = true; btn.textContent = '그리는 중…';
  let blob;
  try {
    const canvas = await drawPaper(paper);
    blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
    if (!blob) throw new Error('blob');
  } catch (e) { done('그리지 못했어요'); return; }
  const dl = await within(downloadsP(), 2500);
  if (dl) {
    try { await dl.save({ filename, data: blob }); done('저장했어요'); return; }
    catch (e) { if (e?.code === 'declined' || e?.code === 'rate_limited') { btn.textContent = label; btn.disabled = false; return; } }
  }
  btn.textContent = label; btn.disabled = false;
  showPNG(blob, filename);
}

export function createStory({ ui, setScene, world = () => ({}), placeOf = () => '', snap = null, portrait = null, sound = null, lapse = null }) {
  const sfx = (n, o) => (sound && sound.play ? sound.play(n, o) : null);
  let S = fresh();
  let onScreen = null;          // 지금 화면 이름
  let mountedAt = 0;            // 지금 화면이 뜬 때 (점검용)
  const idpCache = new Map();   // 증명사진(결정마다 한 장)

  function fresh() {
    return { v: 1, step: 0, picks: {}, recs: {}, cases: {}, goals: drawGoals(), seen: {}, days: drawDays(), jelly: { start: { goal: START_JELLY } } };   // cases[장] = 카드마다 0 뒤집힌 채 · 1 펼침 · 2 확인 (이번 판에서만, 보고서를 다시 봐도 남는다)
  }

  function mount(name, cls, html) {
    mountedAt = performance.now();
    ui.innerHTML = `<section class="scr scr-${name} ${cls}">${html}</section>`;
    onScreen = name;
    document.body.dataset.screen = name;
    return ui.firstElementChild;
  }
  /** 태블릿 가로: 서류가 화면보다 길면(2장처럼 글이 많은 서류) 오른쪽 가운데를 기준으로 조금 줄여 한 화면에 넣는다. 0.8배보다 작게는 안 줄인다 */
  function fitDoc() {
    const el = ui.querySelector('.scr-decide .sheets, .scr-advise .doc');
    if (!el) return;
    el.style.removeProperty('--fit');
    if (!matchMedia('(min-aspect-ratio: 1/1)').matches) return;
    const k = Math.max(0.8, Math.min(1, (innerHeight - 16) / el.offsetHeight));
    el.style.setProperty('--fit', k.toFixed(3));   // 낮은 화면은 css 기본이 0.88배라 1배도 적어 둔다
  }
  function go(i) {
    i = reachable(i, S.picks);
    S.step = i;
    const st = STEPS[i];
    const from = onScreen;
    ({ roles: showRoles, secret: showSecret, intro: showIntro, handoff: showHandoff, advise: showDoc, decide: showDoc, outro: showOutro, tour: showTour, recap: showRecap, flow: showFlow, report: showReport, jelly: showJelly, cases: showCases, ending: showEnding })[st.t](st, from);
    if (st.t !== 'tour') world(worldOf(S.picks, st.ch));   // 화면이 고른 것을 정리한 뒤의 마을 모습 (되돌아온 서류는 고르기 전 모습). 둘러보기는 스스로 바꾼다
  }
  const advance = () => go(S.step + 1);

  /* ═══════════ 저장 (2026-12-24 사용자) ═══════════
     save = { v, at 저장한 때, ch 이 장의 시작으로 돌아간다(장 수면 마지막 결산), S 그때까지 고른 것 }. 한 칸뿐 — 다음 5년을 저장하면 앞의 것은 지워진다.
     1장 시작은 저절로 저장한다(첫 5년에 잘못 눌러도 돌아갈 곳). 브라우저 저장이 막혀 있으면 이번 판 동안만 기억한다 */
  let save = null;
  const LAST = CHAPTERS.length;
  const before = (ch) => DECISIONS.filter((d) => d.ci < ch);
  const saveYear = (ch) => (ch ? CHAPTERS[ch - 1].y1 : CHAPTERS[0].y0);
  function keepSave(ch, store = true) {
    const ids = before(ch).map((d) => d.id), own = (o, id) => Object.fromEntries(Object.entries(o).filter(([k]) => ids.includes(id(k))));
    save = JSON.parse(JSON.stringify({ v: 1, at: Date.now(), ch, S: { picks: own(S.picks, (k) => k), recs: own(S.recs, (k) => k.split(':')[0]), cases: S.cases, goals: S.goals, seen: S.seen, days: S.days, jelly: S.jelly } }));
    if (store) try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* 막혀도 이번 판에는 save가 있다 */ }
  }
  /** 브라우저에 남은 저장. 게임이 바뀌어 맞지 않으면 없는 것으로 */
  function readSave() {
    try {
      const x = JSON.parse(localStorage.getItem(SAVE_KEY)), Z = x.S;
      const ok = x.v === 1 && Number.isInteger(x.ch) && x.ch >= 0 && x.ch <= LAST && Number.isFinite(x.at)
        && before(x.ch).every((d) => d.options.some((o) => o.id === Z.picks[d.id]))
        && TEAM_ORDER.every((t) => GOALS[t][Z.goals[t]])
        && Z.days.length === LAST && Z.days.every((d) => DAYS[d.meter][d.i])
        && Object.values(Z.jelly).every((j) => Number.isInteger(j.goal || 0) && Number.isInteger(j.day || 0))
        && [Z.recs, Z.cases, Z.seen].every((o) => o && typeof o === 'object');
      return ok ? x : null;
    } catch (e) { return null; }
  }
  function loadSave() {
    S = { ...fresh(), ...JSON.parse(JSON.stringify(save.S)) };
    go(save.ch < LAST ? STEPS.findIndex((x) => x.t === 'intro' && x.ch === save.ch) : STEPS.length - 1);
  }
  /** 저장한 뒤 이 장에서 고른 결재 수 (추천만 했어도 돌아갈 것이 있다) */
  const sinceSave = () => (save ? DECISIONS.filter((d) => d.ci >= save.ch && (d.id in S.picks || Object.keys(S.recs).some((k) => k.startsWith(d.id + ':')))).length : 0);
  const backBtn = (cls) => (sinceSave() ? `<button class="${cls}" data-act="back" type="button">${esc(SAVE_UI.back)}</button>` : '');
  /** 「저장한 곳으로」를 누르면 한 번 더 묻는다 */
  function watchBack(el) {
    el.querySelector('[data-act="back"]')?.addEventListener('click', () => {
      sfx('tap');
      const n = DECISIONS.filter((d) => d.ci >= save.ch && d.id in S.picks).length;
      const box = document.createElement('div');
      box.className = 'png-view back-view';
      box.innerHTML = `<div class="bk-card paper" role="dialog" aria-modal="true"><h2>${esc(fill(save.ch ? SAVE_UI.ask : SAVE_UI.askFirst, { y: saveYear(save.ch) }))}</h2>
        <p>${esc(n ? fill(SAVE_UI.lose, { n }) : SAVE_UI.loseNone)}</p><p>${esc(SAVE_UI.keep)}</p>
        <div class="flow-acts"><button class="fa" data-b="go" type="button">${esc(SAVE_UI.go)}</button><button class="fa fa-next" data-b="no" type="button">${esc(SAVE_UI.stay)}</button></div></div>`;
      const born = performance.now();
      box.addEventListener('click', (e) => {
        const b = e.target.closest('[data-b]');
        if (performance.now() - born < 450 || (!b && e.target !== box)) return;
        box.remove();
        if (b?.dataset.b === 'go') { sfx('rewind'); loadSave(); } else sfx('tap');
      });
      document.body.appendChild(box);
    });
  }

  /* ═══════════ 타이틀 ═══════════ */
  const whenText = (ms) => {
    const d = new Date(ms), hm = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
    return d.toDateString() === new Date().toDateString() ? hm : `${d.getMonth() + 1}월 ${d.getDate()}일 ${hm}`;
  };
  function showTitle() {
    const got = readSave(), old = got && got.ch > 0 ? got : null;   // 첫 5년을 못 마친 판은 「시작」으로
    setScene('title', (w, h) => (w > h ? [0.64, 0.52] : [0.5, 0.66]));
    const el = mount('title', '', `
      <div class="title-card paper">
        <div class="org">${companyMark('#2C4F6B')}<span>ML 제철</span></div>
        <h1>${esc(GAME.title)}</h1>
        <dl class="tc-row"><dt>기간</dt><dd class="tc-sub">${esc(GAME.sub)}</dd></dl>
        <div class="tc-actions">
          <button class="btn-seal" data-act="new" type="button"><span>시작</span></button>
          ${old ? `<button class="tc-load" data-act="load" type="button"><b>${esc(SAVE_UI.load)}</b>${SAVE_UI.when.map((x) => `<span>${esc(fill(x, { y: saveYear(old.ch), t: whenText(old.at) }))}</span>`).join('')}</button>` : ''}
        </div>
      </div>`);
    el.querySelector('[data-act="load"]')?.addEventListener('click', () => { sfx('stamp'); save = old; loadSave(); });
    world(worldOf({}, 0));
    el.querySelector('[data-act="new"]').addEventListener('click', () => { sfx('stamp'); S = fresh(); go(0); });
  }

  /* ═══════════ 역할: 네 장을 다 펼쳐 놓는다(한 팀 — 가릴 것이 없다) + 팀 목표 ═══════════
     누가 어느 역할을 맡을지는 네 사람이 화면을 보며 정한다. 다음은 카드가 다 놓인 뒤에 */
  function showRoles() {
    setScene('title', (w, h) => (w > h ? [0.5, 0.3] : [0.5, 0.2]));
    const cards = TEAM_ORDER.map((team, i) => `
      <div class="card paper t-${team}" style="--i:${i}">
        <span class="f-top"><span class="f-seal">${sealSVG(team, { ink: INK[team], rough: 0.55, rotate: -6, seed: 4 + i })}</span><span class="f-role">${esc(ROLES[team])}</span></span>
        <span class="f-rule"></span>
        <span class="f-duty-h">맡은 일</span>
        <span class="f-duty">${esc(ROLE_DUTY[team])}</span>
        <span class="f-keep-h">꼭 지킬 것</span>
        <span class="f-keep">${esc(ROLE_KEEP[team].text)}</span>
        <span class="f-meter"><em>${METER_NAME[ROLE_KEEP[team].meter]}</em>${miniBar(ROLE_KEEP[team].meter, START[ROLE_KEEP[team].meter], TEAM_GOAL.lines[ROLE_KEEP[team].meter])}</span>
      </div>`).join('');
    const goal = `
      <div class="goal paper">
        <div class="goal-l"><span class="goal-h">팀 목표</span><p class="goal-t">${esc(TEAM_GOAL.text)}</p></div>
      </div>`;
    const el = mount('roles', '', `<div class="shade"></div><div class="roles-wrap"><div class="cards">${cards}</div>${goal}</div>${nextBtn('roles-next')}`);
    TEAM_ORDER.forEach((_, i) => sfx('deal', { at: 0.06 + i * 0.11 }));   // 카드가 한 장씩 놓인다(dealIn과 같은 박자)
    sfx('paper', { at: 0.5 });
    const born = performance.now();
    el.querySelector('.next').addEventListener('click', () => {
      if (performance.now() - born < 700) return;          // 타이틀에서 누른 손가락이 바로 넘기지 않게
      sfx('tap');
      advance();
    });
  }

  /* ═══════════ 비밀 목표: 팀마다 봉투 하나. 누르고 있는 동안만 보인다 (2026-12-21 사용자) ═══════════
     네 팀이 다 봐야 다음 단추가 나온다. 결재 서류·결산 보고서에서도 같은 방법으로 다시 볼 수 있다(watchPeek) */
  function showSecret() {
    setScene('title', (w, h) => (w > h ? [0.5, 0.3] : [0.5, 0.2]));
    const seenAll = () => TEAM_ORDER.every((t) => S.seen[t]);
    const el = mount('secret', '', `<div class="shade"></div>
      <div class="sg-wrap">
        <header class="sg-head paper"><h1>${esc(SECRET_UI.title)}</h1><p>${esc(SECRET_UI.how)}</p><p>${esc(SECRET_UI.rule)}</p><p class="sg-jelly">${jellyBean(0)}${esc(fill(JELLY_UI.start, { n: START_JELLY }))}</p></header>
        <div class="sgs">${TEAM_ORDER.map((t, i) => `
          <button class="sg sg-peek t-${t}${S.seen[t] ? ' seen' : ''}" type="button" data-team="${t}" style="--i:${i}">
            <span class="sg-flap"></span>
            <span class="sg-seal">${sealSVG(t, { ink: INK[t], rough: 0.55, rotate: -6, seed: 74 + i })}</span>
            <b>${esc(ROLES[t])}</b><span class="sg-st">${esc(S.seen[t] ? SECRET_UI.seen : SECRET_UI.hold)}</span>
          </button>`).join('')}</div>
      </div>${nextBtn('roles-next')}`);
    TEAM_ORDER.forEach((_, i) => sfx('deal', { at: 0.06 + i * 0.11 }));
    const next = el.querySelector('.next');
    next.hidden = !seenAll();
    el.querySelectorAll('.sg').forEach((b) => b.addEventListener('peeked', () => {
      S.seen[b.dataset.team] = true;
      b.classList.add('seen');
      b.querySelector('.sg-st').textContent = SECRET_UI.seen;
      next.hidden = !seenAll();
    }));
    next.addEventListener('click', () => { sfx('tap'); keepSave(0); advance(); });
  }
  /** 비밀 목표 단추(.sg-peek): 누르는 동안 가운데에 쪽지가 뜨고 떼면 사라진다. PEEK_READ 넘게 봤으면 'peeked' */
  const PEEK_READ = 900;
  (function watchPeek() {
    let btn = null, pop = null, t0 = 0;
    const hide = () => {
      if (!btn) return;
      const b = btn; btn = null;
      pop.remove(); pop = null;
      b.classList.remove('on');
      if (performance.now() - t0 >= PEEK_READ) b.dispatchEvent(new Event('peeked'));
    };
    const show = (b) => {
      if (btn) return;
      btn = b; t0 = performance.now(); b.classList.add('on');
      const team = b.dataset.team, g = goalOf(S.goals, team);
      const r = b.dataset.ch ? secretAt(S.picks, S.goals, team, Number(b.dataset.ch)) : null;
      pop = document.createElement('div');
      pop.className = `sg-pop t-${team}`;
      pop.innerHTML = `<div class="sg-note paper"><span class="sg-seal">${sealSVG(team, { ink: INK[team], rough: 0.5, rotate: -6, seed: 78 })}</span>
        <p class="sg-only">${esc(fill(SECRET_UI.only, { team: ROLES[team] }))}</p><h2>${esc(g.k)}</h2><p class="sg-text">${esc(g.text)}</p>
        ${r ? `<p class="sg-now"><b>${esc(SECRET_UI.now)}</b> ${esc(r.now)}</p>` : ''}</div>`;
      ui.firstElementChild.appendChild(pop);
      sfx('lift');
    };
    const at = (e) => e.target.closest?.('.sg-peek');
    ui.addEventListener('pointerdown', (e) => { const b = at(e); if (b && e.button === 0) { e.preventDefault(); show(b); } });
    ui.addEventListener('contextmenu', (e) => { if (btn || at(e)) e.preventDefault(); });
    ui.addEventListener('keydown', (e) => { const b = at(e); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); show(b); } });
    for (const ev of ['pointerup', 'pointercancel', 'keyup', 'blur']) addEventListener(ev, hide);
  })();

  /* ═══════════ 연도 굴리기 ═══════════ */
  function rollYear(el, from, to, ms, onEnd, onTick) {
    const t0 = performance.now();
    const ease = (k) => 1 - Math.pow(1 - k, 3);
    let shown = String(from), n = 0;
    const tick = () => {
      if (!el.isConnected) return;
      const k = Math.min(1, (performance.now() - t0) / ms);
      const v = String(Math.round(from + (to - from) * ease(k)));
      if (v !== shown) { shown = v; onTick?.(n++); }       // 숫자가 바뀔 때마다 "틱"
      el.textContent = v;
      if (k < 1) requestAnimationFrame(tick); else { el.classList.add('landed'); onEnd?.(); }
    };
    requestAnimationFrame(tick);
  }

  /* ═══════════ 1장 시작 ═══════════ */
  function showIntro(st) {
    const C = CHAPTERS[st.ch];
    setScene('intro', (w, h) => (w > h ? [0.62, 0.5] : [0.5, 0.36]));
    const y0 = C.y0, yFrom = st.ch ? CHAPTERS[st.ch - 1].y1 : CHAPTERS[CHAPTERS.length - 1].y1;   // 1장은 20년 뒤에서 되감고, 2장부터는 앞 장 끝에서 넘어간다
    const el = mount('intro', '', `
      <div class="shade"></div>
      <div class="year" aria-hidden="true">${yFrom}</div>
      <div class="chap-card paper">
        <div class="cc-head"><span class="cc-no">${esc(C.no)}</span><span class="cc-years">${esc(C.years)}</span></div>
        <h1>${esc(C.name)}</h1>
        <p class="cc-text">${esc(C.intro)}</p>
        <div class="cc-foot">${nextBtn()}</div>
      </div>`);
    lapse?.(1500, st.ch ? 1 : -1);                         // 1장: 20년 뒤에서 2027년으로 되감는다 · 2장부터: 앞으로
    rollYear(el.querySelector('.year'), yFrom, y0, 1500, () => {
      el.classList.add('ready');
      sfx('land'); sfx('chime', { kind: 'open', at: 0.12 });
    }, (i) => sfx('tick', { i }));
    el.querySelector('.next').addEventListener('click', () => { sfx('tap'); advance(); });
  }

  /* ═══════════ 넘겨 주세요 ═══════════ */
  function showHandoff(st) {
    const team = st.team;
    setScene(DECISIONS[st.di].doc.shot, () => [0.5, 0.5]);
    const C = CHAPTERS[st.ch], li = C.decisions.indexOf(DECISIONS[st.di]);   // 진행 줄은 이 장 결정만
    // 이 결정의 첫 「넘겨 주세요」면, 방금 끝난 결정의 도장이 진행 줄에 쿡 찍힌다
    const fresh = S.step === STEPS.findIndex((x) => x.t === 'handoff' && x.di === st.di) ? li - 1 : -1;
    const route = C.decisions.map((d, i) => {
      const step = i < li
        ? `<span class="step${i === fresh ? ' fresh' : ''}">${sealSVG(d.role, { ink: CREAM, rough: 0.8, rotate: -5 + i * 3, seed: 9 + i })}</span>`
        : i === li
          ? `<span class="step now"></span>`
          : `<span class="step later">${sealSVG(d.role, { ink: CREAM, rough: 0.3, seed: 9 + i })}</span>`;
      return (i ? '<span class="line"></span>' : '') + step;
    }).join('');
    const el = mount('handoff', `t-${team}${st.advise ? ' is-advise' : ''}`, `
      <div class="chap"><b>${esc(C.no)}</b><span>${esc(C.name)}</span></div>
      <button class="big" type="button" aria-label="${esc(ROLES[team])}"><span class="echo"></span><span class="echo"></span><span class="press">${sealSVG(team, { ink: CREAM, rough: 0.75, rotate: -7, seed: 2 })}</span></button>
      <div class="who"><h1>${esc(ROLES[team])}</h1><p>태블릿을 넘겨 주세요</p>
        <div class="who-keep"><b>${esc(keepHead(team))}</b><span>${esc(ROLE_KEEP[team].text)}</span></div></div>
      <div class="route">${route}</div>${backBtn('back-chip')}`);
    watchBack(el);
    sfx('call', { team, at: 0.22 });                       // 팀마다 다른 호출음
    if (fresh >= 0) sfx('pat', { at: 0.62 });
    const big = el.querySelector('.big');
    const born = performance.now();
    let leaving = false;
    big.addEventListener('click', () => {
      if (performance.now() - born < 450) return;          // 앞 화면에서 누른 손가락이 바로 넘기지 않게
      if (leaving) return;                                 // 두 번 눌러도 한 번만 (2026-12-06 폰: 두 번 눌려 다음 결정 서류를 건너뜀)
      leaving = true;
      sfx('lift');
      el.classList.add('leaving');
      setTimeout(() => { if (el.isConnected) advance(); }, 260);
    });
  }

  /* ═══════════ 결재 서류 (결정 · 추천) ═══════════ */
  /** 말하기: 화면 아래 말풍선에 한 줄씩. 아무 데나 누르면 다음 줄(뜨고 0.35초 안에 누른 건 무시), 끝나면 서류가 들어온다.
      서류 왼쪽 아래 말풍선 단추로 처음부터 다시 듣는다 (2026-12-22 사용자) */
  const faceCache = new Map();
  let talkNow = null;                                   // 점검용: 지금 서류의 말 줄 [{ who, text, bar }]
  const SKIP_TALK = typeof location !== 'undefined' && new URLSearchParams(location.search).has('talked');   // 검사·개발용 ?talked: 말을 다 들은 채로 서류부터
  function runTalk(el, lines, onDone) {
    talkNow = lines.map((L) => ({ who: L.who.name, key: L.key, text: L.html.replace(/<[^>]+>/g, ''), bar: L.bar }));
    const box = el.querySelector('.talk'), again = el.querySelector('.talk-again');
    const face = box.querySelector('.tk-ph'), who = box.querySelector('.tk-who'), say = box.querySelector('.tk-say'), bar = box.querySelector('.tk-bar');
    let i = -1, shownAt = 0, last = null, first = true;
    const faceOf = (w) => {
      if (!portrait) return null;
      if (!faceCache.has(w.name)) faceCache.set(w.name, portrait(w.look, 240, 320));
      return faceCache.get(w.name);
    };
    function show(k) {
      i = k; shownAt = performance.now(); box.dataset.i = String(k);
      const L = lines[i];
      if (L.who !== last) {                              // 말하는 사람이 바뀌면 얼굴이 새로 올라온다
        last = L.who;
        who.querySelector('b').textContent = L.who.name; who.querySelector('small').textContent = L.who.who;
        face.replaceChildren(...[faceOf(L.who)].filter(Boolean));
        box.dataset.who = L.key;
        box.classList.remove('swap'); void box.offsetWidth; box.classList.add('swap');
        sfx('paper');
      } else sfx('tap');
      say.innerHTML = L.html;
      bar.innerHTML = L.bar != null ? `${cashBar(L.bar)}<strong>${won(L.bar)}</strong>` : '';
      bar.hidden = L.bar == null;
      say.classList.remove('in'); void say.offsetWidth; say.classList.add('in');
      box.classList.toggle('is-last', i === lines.length - 1);
    }
    function open() {
      el.classList.add('talking'); el.classList.remove('talked');
      box.hidden = false; last = null; show(0);
    }
    function close() {
      el.classList.remove('talking'); el.classList.add('talked');
      box.hidden = true;
      sfx('paper');                                      // 서류가 밀려 들어온다
      if (first && el.querySelector('.idp-ph')) sfx('clip', { at: 0.62 });
      first = false;
      fitDoc();
      onDone?.();
    }
    box.addEventListener('click', () => {
      if (performance.now() - shownAt < 350) return;
      if (i < lines.length - 1) show(i + 1); else close();
    });
    again.addEventListener('click', () => { if (!el.classList.contains('done')) open(); });
    if (SKIP_TALK) { el.classList.add('talked'); box.hidden = true; first = false; fitDoc(); onDone?.(); return; }
    open();
  }

  function showDoc(st) {
    talkNow = null;
    const d = DECISIONS[st.di];
    const advise = st.t === 'advise';
    const team = st.team;                               // 도장 찍는 팀
    const ink = INK[team];
    const already = advise ? S.recs[rk(d, team)] : S.picks[d.id];   // 되돌아온 경우(새로고침 등)는 다시 고를 수 있게 비워 둔다
    if (already) { if (advise) delete S.recs[rk(d, team)]; else delete S.picks[d.id]; }
    const { s, f } = computeState(S.picks, st.ch, true);
    const at = cashOf(st.di, S.picks);                  // 이 서류를 펼친 때의 회사 돈
    s.money = meterOf(peek(d, at, null));               // 돈 막대: 서류를 펼친 지금 (올해 장사 base까지)
    const mdirs = Object.fromEntries(d.options.map((o) => [o.id, moneyDir(d, at, o)]));
    const recs = advise ? {} : Object.fromEntries((d.advisors || []).map((a) => [a, S.recs[rk(d, a)]]).filter(([, v]) => v));
    const chain = d.advisors ? [...d.advisors, d.role] : [team];   // 결재란 칸 순서(추천 팀 → 결정 팀)
    const shot = d.doc.shot;
    const talk = d.talk ? talkLines(d, at, advise ? team : null) : null;   // 서류 전에 사람이 말로 (2026-12-22 사용자) — 이때 왼쪽 판(지킬 것·지금 회사 돈·팀 자료)은 없다
    const docFrame = (w, h) => (w > h ? [advise ? 0.5 : 0.28, 0.5] : [0.5, 0.19]);
    const talkFrame = (w, h) => (w > h ? [0.5, 0.36] : [0.5, 0.26]);
    setScene(shot, talk ? talkFrame : docFrame);

    const postits = (oid) => Object.entries(recs).filter(([, v]) => v === oid)
      .map(([a]) => `<span class="postit t-${a}" title="${esc(ROLES[a])}">${sealSVG(a, { ink: INK[a], rough: 0.5, seed: 21 })}</span>`).join('');
    const wonRow = (o) => {
      if (o.won == null) return '';
      const { raw, borrow } = cashAfter(d, at, o);
      const P = CASH.plan, pl = planOf(d, raw);
      // 통장 지금 → 고른 뒤 남는 돈, 안전선 아래면 빌릴 돈, 그리고 그 돈으로 하려던 일을 할 수 있나 (2026-12-10 사용자)
      return `<span class="won${borrow ? ' is-low' : ''}"><span class="won-c">${esc(val(o.cost, at.f) || '')}</span>`
        + `<span class="won-t">${esc(fill((d.money || {}).yearEnd ? P.yearEnd : P.now, { now: won(at.cash, '억') }))} <b>${won(raw)}</b> ${esc(P.left)}</span>`
        + `${borrow ? `<span class="won-w">안전선 아래 · ${won(borrow)} 빌려야 한다</span>` : ''}`
        + `${pl ? `<span class="won-p${pl.ok ? ' ok' : ''}">${planText(d, raw, (k) => `<b>${esc(k)}</b>`)}</span>` : ''}</span>`;
    };
    const opts = d.options.map((o, i) => `
        <li class="opt" data-o="${o.id}">
          <button type="button" class="opt-b">
            <span class="key"><i>${KEYS[i]}</i><svg class="circle" viewBox="0 0 60 60" aria-hidden="true"><path d="M33 7 C18 5 7 15 7 30 C7 45 18 54 31 54 C45 54 54 44 54 30 C54 18 46 9 30 8.5 C26 8.4 23 9.5 21 10.5" fill="none" stroke="${PEN}" stroke-width="2.4" stroke-linecap="round" pathLength="1"/></svg></span>
            <span class="txt"><strong>${esc(o.label)}</strong><span class="sub">${fxRow(o, mdirs[o.id])}${o.hint ? `<small>${esc(o.hint)}</small>` : ''}</span>${wonRow(o)}</span>
            <span class="postits">${postits(o.id)}</span>
          </button>
        </li>`).join('');

    // 지금 회사 돈: 결정 서류에만(추천 서류는 재무팀 자료가 따로 있다). 폰은 서류 안, 태블릿 가로는 막대 아래 왼쪽에 따로 한 장
    let ledger = '', ledgerInner = '';
    if (d.money && !advise) {
      const m = d.money;
      const rows = [
        ...(m.since && at.since ? [{ k: m.since, v: sinceText(at.since) }] : []),
        ...(m.rows || []).filter((r) => rowOn(r, f)).map((r) => ({ ...r, v: val(r.v, f) })),
        { k: '빌린 돈', v: `${won(at.debt)}. 이자만 1년에 ${won(CASH.interest + at.extra)}` },
        ...(m.plan ? [{ k: CASH.plan.row, v: fill(CASH.plan.rowText, { k: m.plan.k, what: m.plan.what, won: won(m.plan.won) }) }] : []),
      ];
      ledgerInner = `
            <div class="cash-bank"><span class="cb-k">지금 회사 통장</span>${cashBar(at.cash)}<strong class="cb-n">${won(at.cash)}</strong></div>
            <p class="cash-safe"><span class="cs-mark" aria-hidden="true"></span>안전선 ${won(CASH.safe)} · ${esc(CASH.safeNote)}. 이 아래로 내려가면 은행에서 빌려야 한다</p>
            <dl class="cash-rows">${rows.map((r) => `<div class="cr"><dt>${esc(r.k)}</dt><dd>${esc(r.v)}</dd></div>`).join('')}</dl>`;
      ledger = `
          <section class="cash in-doc">${ledgerInner}
          </section>`;
    }

    let brief = '';
    if (advise && !talk) {
      const b = d.briefs[team];
      const planRow = b.rows.some((r) => r.cash) && d.money?.plan   // 돈 자료(통장 줄이 있는 자료)에는 서류 선택지가 말하는 「하려던 일」도
        ? [{ k: CASH.plan.row, v: fill(CASH.plan.rowText, { k: d.money.plan.k, what: d.money.plan.what, won: won(d.money.plan.won) }) }] : [];
      const rows = [...b.rows.filter((r) => rowOn(r, f)).map((r) => ({ ...r, v: val(r.v, f) })), ...planRow].map((r) => `
          <div class="br"><dt>${esc(r.k)}</dt><dd>${r.yearly ? `${won(at.yearly)}쯤. 이자 내고 남는 돈이 이것뿐이다` : r.debt ? `${won(at.debt)}. 이자만 1년에 ${won(CASH.interest + at.extra)}` : r.cash ? `<span class="br-cash">${cashBar(at.cash)}<b>${won(at.cash)}</b><small>안전선 ${won(CASH.safe)}</small></span>` : r.meter ? `<span class="br-meter"><em>${METER_NAME[r.meter]}</em>${miniBar(r.meter, s[r.meter])}</span>` : esc(r.v)}</dd></div>`).join('');
      brief = `
      <article class="brief paper t-${team}">
        <span class="clip" aria-hidden="true"></span>
        <header class="brief-head"><span class="bh-seal">${sealSVG(team, { ink: INK[team], rough: 0.5, seed: 31 })}</span><span class="bh-t"><small>${esc(ROLES[team])} 자료</small><b>${esc(b.title)}</b></span></header>
        <dl class="brief-rows">${rows}</dl>
      </article>`;
    }

    const el = mount(advise ? 'advise' : 'decide', `t-${team}`, `
      <div class="shade"></div>
      <header class="meters paper">${meterRow(s, {}, team)}</header>
      ${advise ? '' : `<div class="place"><strong>${esc(d.doc.place[0])}</strong><span>${esc(d.doc.place[1] || '')}</span></div>`}
      ${advise || talk ? '' : `<div class="lstack">${`<aside class="keep-card paper">${keepHTML(team, d, s)}</aside>`}${ledgerInner ? `<aside class="ledger paper"><header class="lg-h"><b>지금 회사 돈</b><time>${esc(d.doc.date)}</time></header><div class="cash">${ledgerInner}</div></aside>` : ''}</div>`}
      <div class="sheets">
      ${brief}
      <article class="doc paper" style="--tink:${ink}">
        <div class="doc-in">
          <header class="doc-head">
            <div class="org">${companyMark('#2C4F6B')}<span>ML 제철</span></div>
            <dl class="meta"><dt>담당</dt><dd class="m-team">${esc(ROLES[d.role])}</dd><dt>일자</dt><dd><time>${esc(d.doc.date)}</time></dd></dl>
          </header>
          <div class="subj"><span class="subj-k">제목</span><h1 class="doc-title">${esc(d.doc.title)}</h1></div>${idpHTML(d)}
          ${talk ? (advise ? '' : `<div class="cash-bank mini"><span class="cb-k">지금 회사 통장</span>${cashBar(at.cash)}<strong class="cb-n">${won(at.cash)}</strong></div>${keepHTML(team, d, s, 'in-ask')}`)
    : `${situationHTML(val(d.situation, f))}${ledger}${advise ? '' : keepHTML(team, d, s, 'in-doc')}`}
          ${advise ? `${keepHTML(team, d, s, 'in-ask')}<p class="ask">${esc(d.advisorPrompt[team])}</p>` : ''}
          <ol class="opts">${opts}
          </ol>
          <div class="result" hidden><p></p><div class="result-won"></div></div>
          <div class="sign">
            <div class="sign-l"><span class="end">끝.</span><span class="sign-next">${nextBtn()}</span></div>
            <div class="kyul-tbl">
              <span class="kt-k" aria-hidden="true"><b>결</b><b>재</b></span>${chain.map((tm) => tm === team ? `
              <div class="kyul idle" role="button" aria-label="${esc(ROLES[team])} 도장">
                <span class="kyul-h">${esc(ROLES[team])}</span>
                <span class="kyul-cell">
                  <span class="ghost">${sealSVG(team, { ink, mode: 'ghost', rough: 0.4 })}</span>
                  <span class="ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" pathLength="1"/></svg></span>
                  <span class="imprint"></span>
                  <span class="lift">${stampSVG(team)}</span>
                </span>
              </div>` : `
              <span class="kj"><span class="kj-h">${esc(ROLES[tm])}</span><span class="kj-cell">${S.recs[rk(d, tm)] ? sealSVG(tm, { ink: INK[tm], rough: 0.6, rotate: tm === 'env' ? -9 : 6, seed: 70 + chain.indexOf(tm) }) : ''}</span></span>`).join('')}
            </div>
          </div>
        </div>
      </article>
      </div>
      ${talk ? `<div class="talk" role="button" aria-label="다음 말">
        <div class="tk-box paper"><figure class="tk-face"><span class="tk-ph"></span></figure><header class="tk-who"><b></b><small></small></header><p class="tk-say"></p><div class="tk-bar"></div><span class="tk-more" aria-hidden="true"></span></div>
      </div>
      <button type="button" class="talk-again paper" aria-label="다시 듣기"><svg viewBox="0 0 40 36" aria-hidden="true"><path d="M6 5h28a3 3 0 0 1 3 3v15a3 3 0 0 1-3 3H17l-7 6v-6H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><circle cx="13" cy="15.5" r="2" fill="currentColor"/><circle cx="20" cy="15.5" r="2" fill="currentColor"/><circle cx="27" cy="15.5" r="2" fill="currentColor"/></svg></button>` : ''}`);

    if (talk) runTalk(el, talk, () => { setScene(shot, docFrame, { blend: 0.9 }); });
    else sfx('paper');                                  // 서류가 밀려 들어온다
    if (advise && !talk) sfx('paper', { at: 0.08 });   // 팀 자료도
    const doc = el.querySelector('.doc');
    const ph = el.querySelector('.idp-ph');
    if (ph && !talk) sfx('clip', { at: 0.62 });         // 증명사진 클립 (말이 있으면 말이 끝나고 서류가 들어올 때)
    if (ph && portrait) {                                // 사람마다 한 번만 찍어 두고 다시 쓴다
      if (!idpCache.has(d.id)) idpCache.set(d.id, portrait(d.from.look, 156, 208));
      ph.append(idpCache.get(d.id));
    }
    if (!talk) fitDoc();
    const kyul = el.querySelector('.kyul');
    const ring = el.querySelector('.ring');
    const next = el.querySelector('.sign-next .next');
    next.hidden = true;
    let pick = null, committed = false;

    el.querySelectorAll('.opt').forEach((li) => li.querySelector('.opt-b').addEventListener('click', () => {
      if (committed) return;
      pick = d.options.find((o) => o.id === li.dataset.o);
      sfx('pen');                                       // 볼펜 동그라미
      el.querySelectorAll('.opt').forEach((x) => x.classList.toggle('is-picked', x === li));
      const dots = dotsFor(pick, mdirs[pick.id]);
      el.querySelectorAll('.meter').forEach((m) => {
        const dot = m.querySelector('.m-dot');
        dot.className = 'm-dot' + (dots[m.dataset.k] ? ' m-dot--' + dots[m.dataset.k] : '');
      });
      kyul.classList.remove('idle');
    }));

    let press = null;                                   // 누르는 동안 차오르는 소리
    holdable(kyul, {                                    // 결재 칸 전체가 누를 곳(손가락이 도장보다 크다)
      can: () => !!pick && !committed,
      onRefuse: () => { if (!pick) { sfx('refuse'); const o = el.querySelector('.opts'); o.classList.remove('nudge'); void o.offsetWidth; o.classList.add('nudge'); } },
      onStart: () => { kyul.classList.add('pressing'); press = sfx('press'); },
      onProgress: (p) => ring.style.setProperty('--p', p.toFixed(3)),
      onCancel: () => { kyul.classList.remove('pressing'); ring.style.setProperty('--p', 0); press?.stop?.(); press = null; },
      onDone: () => { press = null; commit(); },
    });

    function commit() {
      committed = true;
      sfx('slam');                                       // 쾅
      kyul.classList.remove('pressing');
      kyul.classList.add('stamped');
      el.querySelector('.imprint').innerHTML = sealSVG(team, { ink, rough: 0.7, rotate: -8 + st.di * 5, seed: 40 + st.di });
      doc.classList.add('jolt');
      el.classList.add('done');
      if (advise) {
        S.recs[rk(d, team)] = pick.id;
        const li = el.querySelector(`.opt[data-o="${pick.id}"] .postits`);
        li.insertAdjacentHTML('beforeend', `<span class="postit t-${team} fresh">${sealSVG(team, { ink, rough: 0.5, seed: 21 })}</span>`);
      } else {
        const before = worldOf(S.picks, st.ch);
        S.picks[d.id] = pick.id;
        const after = worldOf(S.picks, st.ch);
        const focus = focusOf(before, after);
        // 도장 → 카메라가 바뀐 곳으로 날아가고(1.4초), 도착할 즈음 마을이 바뀐다(크레인이 올라가고 현수막이 펼쳐진다)
        const moves = !!focus && focus !== shot;
        setTimeout(() => {
          if (!el.isConnected) return;
          if (moves) {
            setScene(focus, (w, h) => (w > h ? [0.28, 0.5] : [0.5, 0.19]), { blend: 1.4 });
            sfx('whoosh', { dur: 1.4 });
            const pl = el.querySelector('.place'), name = placeOf(focus);
            if (pl && name) {                         // 아래 장소 이름도 카메라를 따라 바뀐다
              pl.classList.add('swap');
              setTimeout(() => { pl.innerHTML = `<strong>${esc(name)}</strong>`; pl.classList.remove('swap'); }, 700);
            }
          }
          world(after, { animate: true, delay: moves ? 1.0 : 0.3 });
        }, 520);
        const ns = computeState(S.picks, st.ch, true).s;
        setTimeout(() => {
          el.querySelectorAll('.meter').forEach((m) => {
            m.style.setProperty('--v', (ns[m.dataset.k] / 100).toFixed(3));
            const a = s[m.dataset.k], b = ns[m.dataset.k], g = m.querySelector('.m-ghost');   // 잃은 칸은 빗금으로 남고, 얻은 칸은 한 번 빛난다
            if (g && a !== b) { g.style.left = `${Math.min(a, b)}%`; g.style.width = `${Math.abs(b - a)}%`; g.className = `m-ghost ${b < a ? 'lost' : 'gain'}`; }
            m.classList.toggle('moved', ns[m.dataset.k] !== s[m.dataset.k]);
            m.querySelector('.m-dot').className = 'm-dot';
          });
          const r = el.querySelector('.result');
          r.querySelector('p').textContent = curly(pick.result);
          if (pick.won != null) {
            const { raw, borrow } = cashAfter(d, at, pick);
            el.querySelectorAll('.cash-bank').forEach((cb) => {      // 서류 안·왼쪽 한 장 둘 다
              const bar = cb.querySelector('.cash-bar');
              bar.style.setProperty('--v', Math.max(0, Math.min(1, raw / CASH.scale)).toFixed(3));
              bar.classList.toggle('low', raw < CASH.safe);
              cb.querySelector('.cb-n').textContent = won(raw);
              cb.classList.add('moved');
            });
            r.querySelector('.result-won').textContent = borrow
              ? `통장이 ${won(raw)}으로 안전선 아래가 됐다. 은행에서 ${won(borrow)}을 빌렸다. 빌린 돈은 ${won(at.debt + borrow)}, 이자는 1년에 ${won(Math.round(borrow * CASH.rate))} 더 나간다.`
              : `통장에 ${won(raw)}이 남았다.`;
          }
          r.hidden = false;
        }, 420);
      }
      S.step += 1;                                       // 「다음」은 다음 차례로
      setTimeout(() => { next.hidden = false; }, advise ? 500 : 900);
    }
    next.addEventListener('click', () => { sfx('tap'); go(S.step); });
  }

  /* ═══════════ 장 끝: 2031 ═══════════ */
  function showOutro(st) {
    const C = CHAPTERS[st.ch];
    setScene('overview', () => [0.5, 0.5]);
    const { y0, y1 } = C;
    const el = mount('outro', '', `
      <div class="shade"></div>
      <div class="year" aria-hidden="true">${y0}</div>
      <div class="outro-card paper">
        <p>${sentences(C.outro)}</p>
        ${nextBtn()}
      </div>${backBtn('back-chip')}`);
    watchBack(el);
    lapse?.(1800, 1);                                      // 다섯 해가 지나간다: 구름·연기가 빨리 흐르다 제 빠르기로
    rollYear(el.querySelector('.year'), y0, y1, 1800, () => {
      el.classList.add('ready');
      sfx('land'); sfx('chime', { kind: 'close', at: 0.12 });
    }, () => sfx('flip'));                                 // 한 해에 달력 한 장
    el.querySelector('.next').addEventListener('click', () => { sfx('tap'); advance(); });
  }

  /* ═══════════ 5년 동안 달라진 곳: 카메라가 달라진 곳을 차례로 찾아간다 (학생은 걷지 않는다) ═══════════
     (2026-12-06 사용자 결정: "직접 이동하게 하지 말고, 바뀐 게 있으면 자동으로 카메라 시선 이동해서
      ~부분엔 ~ 때문에 ~ 이렇게 바뀌었다. 확인 누르면 또 시선 이동해서 ~. 직접 이동 빼고")
     눈 깜빡임(어둡게) 동안 마을을 2027년 처음 모습으로 돌려 두고 → 한 곳마다: 카메라가 날아가고 →
     도착하면 그곳만 2031년 모습으로 바뀌고 → 쪽지(장소 · 고른 팀과 선택지 · 바뀐 모습) → 「확인」 → 다음 곳.
     마지막 「확인」이면 마을은 2031년 모습 그대로 사진대지로 */
  const TOUR_FRAME = (w, h) => (w > h ? [0.33, 0.5] : [0.5, 0.27]);   // 쪽지가 태블릿은 오른쪽, 폰은 아래
  const TOUR_BLINK = 320;      // 어두워지는 데 걸리는 때 (이때 마을을 처음 모습으로 돌린다)
  function showTour(st) {
    const C = CHAPTERS[st.ch], TR = C.tour;
    const base = worldEndOf(S.picks, st.ch - 1);               // 이 장 처음 모습 (1장은 2027년, 2장은 1장 끝)
    const stops = FULL ? tourOf(S.picks, st.ch) : tourPick(tourOf(S.picks, st.ch));
    const { s } = computeState(S.picks, st.ch);
    const dots = stops.length > 1 ? `<span class="tw-dots">${stops.map(() => '<i></i>').join('')}</span>` : '';
    const el = mount('tour', '', `
      <div class="tw-veil"></div>
      <aside class="tw-card paper" aria-live="polite">
        <header class="tw-h"><span class="tw-k">${esc(TR.title)}</span>${dots}</header>
        <h2 class="tw-place"></h2>
        <ul class="tw-why"></ul>
        <p class="tw-text"></p>
        <div class="tw-m" hidden></div>
        <div class="tw-foot"><button class="next tw-ok" type="button"><span>${esc(TR.ok)}</span>${ARROW}</button></div>
      </aside>`);
    const card = el.querySelector('.tw-card');
    const ok = el.querySelector('.tw-ok');
    const cur = { ...base };
    let k = -1, ready = false;
    const later = (ms, fn) => setTimeout(() => { if (el.isConnected) fn(); }, ms);

    function fill(x) {
      card.dataset.id = x ? x.p.id : 'none';
      card.dataset.part = x ? x.part : '';
      el.querySelector('.tw-place').textContent = x ? x.p.name : '';
      el.querySelector('.tw-place').hidden = !x;
      el.querySelector('.tw-why').innerHTML = x ? x.why.map((w, n) => {
        const team = w.d.role;
        return `<li class="t-${team}" data-d="${w.d.id}" data-o="${w.o.id}"><span class="tw-seal">${sealSVG(team, { ink: INK[team], rough: 0.55, rotate: -8 + n * 5, seed: 70 + n })}</span><span class="tw-l">${esc(tourLine(team, w.o))}</span></li>`;
      }).join('') : '';
      el.querySelector('.tw-text').innerHTML = sentences(curly(x ? x.c.text : TR.none));
      const m = el.querySelector('.tw-m');
      m.hidden = !(x && x.c.meter);
      m.innerHTML = x && x.c.meter ? `<em>${METER_NAME[x.c.meter]}</em>${miniBar(x.c.meter, s[x.c.meter], TEAM_GOAL.lines[x.c.meter])}` : '';
      el.querySelectorAll('.tw-dots i').forEach((d, n) => { d.classList.toggle('on', n === k); d.classList.toggle('past', n < k); });
    }
    function showCard(x) {
      fill(x);
      card.classList.add('in');
      sfx('paper');
      el.dataset.at = x ? x.p.id : 'none';
      later(450, () => { ready = true; el.dataset.ready = '1'; });   // 카메라가 막 닿았을 때 누른 손가락이 바로 넘기지 않게
    }
    function visit(n) {
      k = n;
      ready = false; delete el.dataset.ready;
      card.classList.remove('in');
      const x = stops[n], first = n === 0;
      if (!first) sfx('whoosh', { dur: 1.4 });
      if (!x) {                                                  // 달라진 곳이 하나도 없는 조합: 마을 한 장면 + 한 줄
        setScene('overview', TOUR_FRAME, first ? undefined : { blend: 1.4 });
        later(first ? 900 : 1700, () => showCard(null));
        return;
      }
      setScene(x.p.shot(x.v), TOUR_FRAME, first ? undefined : { blend: 1.4 });
      const val = x.p.set ? x.p.set(cur[x.p.layer], x.v) : x.v;   // 쪽지와 같은 계산(tourOf)으로
      cur[x.p.layer] = val;
      el.dataset.flying = x.p.id;
      world({ [x.p.layer]: val }, { animate: true, delay: first ? 0.9 : 1.25 });   // 카메라가 닿을 즈음 그곳만 2031년으로
      later(first ? 1600 : 2100, () => showCard(x));
    }
    ok.addEventListener('click', () => {
      if (!ready) return;
      ready = false;
      sfx('tap');
      if (k + 1 < Math.max(1, stops.length)) visit(k + 1);
      else advance();
    });
    sfx('rewind');                                               // 눈 깜빡이는 사이 2027년으로 되감긴다
    later(TOUR_BLINK, () => {                                    // 깜빡이는 사이 마을을 2027년으로 되돌리고 첫 곳으로
      world(base);
      visit(0);
    });
  }

  /* ═══════════ 사진대지 "5년 뒤 ENK 마을": 장소마다 2027 → 2031 사진 + 보이는 사실 + 그 모습을 만든 결재 ═══════════ */
  // (Frostpunk 끝 화면·Headliner 귀갓길처럼 "내 결정 → 마을 모습"을 한 장에서 잇는다. 사진은 지금 3D에서 바로 찍는다)
  function showRecap(st) {
    const C = CHAPTERS[st.ch], RECAP = C.recap;
    setScene('title', () => [0.5, 0.5]);
    const { s } = computeState(S.picks, st.ch);
    const final = worldEndOf(S.picks, st.ch), base = worldEndOf(S.picks, st.ch - 1);
    const yWas = st.ch ? CHAPTERS[st.ch - 1].y1 : C.y0;
    const cards = RECAP.places.map((p, i) => {
      const v = final[p.layer];
      const fact = SPOT_FACTS[p.fact].lines[v];
      const news = p.news && WORLD_SIGNS.news[final.news] ? WORLD_SIGNS.news[final.news].join(' ') : '';
      const same = v === base[p.layer];
      const cause = p.meter
        ? `<span class="cz-m"><em>${METER_NAME[p.meter]}</em>${miniBar(p.meter, s[p.meter], TEAM_GOAL.lines[p.meter])}</span>`
        : causesOf(p.layer, S.picks, st.ch).map((c) => `<span class="cz t-${c.d.role}">${sealSVG(c.d.role, { ink: INK[c.d.role], rough: 0.5, seed: 80 + i })}<span>${KEYS[c.i]}. ${esc(c.o.short)}</span></span>`).join('') || '<span class="cz-none">—</span>';
      return `
        <figure class="pc${same ? ' same' : ''}" data-id="${p.id}" data-v="${v}" style="--i:${i}">
          <div class="ph">
            <span class="ph-now"></span><b class="ph-y">${C.y1}</b>
            <span class="ph-was"><b class="ph-y">${yWas}</b></span>
            ${same ? `<span class="ph-same">${esc(RECAP.same)}</span>` : ''}
          </div>
          <dl class="pt">
            <div class="pt-r pt-where"><dt>위치</dt><dd>${esc(p.name)}</dd></div>
            <div class="pt-r pt-what"><dt>내용</dt><dd>${esc(fact)}${news ? ` <span class="pt-news">${esc(RECAP.newsLabel)} ${esc(curly(`"${news}"`))}</span>` : ''}</dd></div>
            <div class="pt-r pt-why"><dt>${p.meter ? '막대' : '결재'}</dt><dd>${cause}</dd></div>
          </dl>
        </figure>`;
    }).join('');
    const el = mount('recap', '', `
      <div class="shade"></div>
      <article class="recap paper">
        <header class="flow-head">
          <div class="org">${companyMark('#2C4F6B')}<span>ML 제철</span></div>
          <div class="fh-t"><span class="fh-no">사진대지</span><h1>${esc(RECAP.title)}</h1><span class="fh-y">${esc(C.years)}</span></div>
        </header>
        <div class="pgrid">${cards}</div>
        <footer class="recap-foot">${nextBtn()}</footer>
      </article>`);
    requestAnimationFrame(() => el.classList.add('drawn'));
    sfx('paper');
    el.querySelector('.next').addEventListener('click', () => { sfx('tap'); advance(); });
    if (!snap) return;
    // 사진: 2027년은 처음 모습으로 잠깐 바꿔 한꺼번에(화면에 안 보이게) · 2031년은 한 장씩 차례로 "현상"된다
    const figs = [...el.querySelectorAll('.pc')];
    const shots = RECAP.places.map((p) => p.shot(final[p.layer]));
    snap(shots.map((shot) => ({ shot, w: 240, h: 135 })), base).forEach((c, i) => figs[i].querySelector('.ph-was').prepend(c));
    let k = 0;
    const next = () => {
      if (!el.isConnected || k >= figs.length) { if (el.isConnected) el.dataset.photos = 'done'; return; }
      const [c] = snap([{ shot: shots[k], w: 560, h: 315 }], final);
      figs[k].querySelector('.ph-now').append(c);
      figs[k].classList.add('dev');
      sfx('shutter');                                  // 찰칵
      if (figs[k].classList.contains('same')) sfx('pat', { at: 1.1 });   // 「그대로」 고무도장
      k++;
      setTimeout(() => requestAnimationFrame(next), 90);
    };
    setTimeout(() => requestAnimationFrame(next), 260);
  }

  /* ═══════════ 1장 흐름도(결재 대장): 고른 칸마다 결정한 팀의 도장 (팀 코드는 2026-12-06 사용자 요청으로 뺌) ═══════════ */
  function showFlow(st) {
    const C = CHAPTERS[st.ch];
    setScene('title', () => [0.5, 0.5]);
    const { s } = computeState(S.picks, st.ch);
    const rows = C.decisions.map((d, di) => {
      const cells = d.options.map((o, i) => {
        const on = S.picks[d.id] === o.id;
        const recs = (d.advisors || []).filter((a) => S.recs[rk(d, a)] === o.id)
          .map((a) => `<span class="fr t-${a}">${sealSVG(a, { ink: INK[a], rough: 0.4, seed: 51 })}</span>`).join('');
        const stamp = on ? `<span class="c-seal">${sealSVG(d.role, { ink: INK[d.role], rough: 0.7, rotate: -10 + di * 6, seed: 60 + di })}</span>` : '';
        return `<div class="cell${on ? ' on' : ''}" data-o="${o.id}"><span class="ck">${KEYS[i]}</span><span class="cl">${esc(o.short)}</span>${recs ? `<span class="frs">${recs}</span>` : ''}${stamp}</div>`;
      }).join('');
      return `<div class="row" data-d="${d.id}" style="--i:${di}">
          <div class="rh"><small>${esc(d.doc.date)}</small><span class="rh-t">${esc(d.doc.title)}</span></div>
          ${cells}
        </div>`;
    }).join('');
    const el = mount('flow', '', `
      <div class="shade"></div>
      <article class="flow paper">
        <header class="flow-head">
          <div class="org">${companyMark('#2C4F6B')}<span>ML 제철</span></div>
          <div class="fh-t"><span class="fh-no">${esc(C.no)}</span><h1>${esc(C.name)}</h1><span class="fh-y">${esc(C.years)}</span></div>
        </header>
        <div class="grid">${rows}</div>
        <footer class="flow-foot">
          <div class="fmeters">${METERS.map((m) => `<span class="fm${s[m.k] >= TEAM_GOAL.lines[m.k] ? ' over' : ''}"><em>${m.label}</em>${miniBar(m.k, s[m.k], TEAM_GOAL.lines[m.k])}</span>`).join('')}</div>
          <div class="flow-acts">
            ${backBtn('fa')}
            <button class="fa" data-act="tour" type="button">${esc(C.tour.again)}</button>
            <button class="fa fa-next" data-act="next" type="button">결산 보고서 ${ARROW}</button>
          </div>
        </footer>
      </article>`);
    requestAnimationFrame(() => el.classList.add('drawn'));      // 고른 칸에 도장이 위에서부터 차례로 찍힌다
    sfx('paper');
    C.decisions.forEach((d, di) => { if (S.picks[d.id]) sfx('stamp', { at: 0.3 + di * 0.28 }); });   // 칸마다 "탁" (CSS 도장과 같은 박자)
    watchBack(el);
    el.querySelector('[data-act="tour"]').addEventListener('click', () => { sfx('tap'); go(STEPS.findIndex((x) => x.t === 'tour' && x.ch === st.ch)); });
    el.querySelector('[data-act="next"]').addEventListener('click', () => { sfx('tap'); advance(); });
  }

  /** 한 장 보고서 ↔ 자세히 보기 (누를 때만 길어진다) */
  const MORE_BTN = '<button class="fa" data-act="more" type="button">자세히 보기</button>';
  function watchMore(el) {
    const b = el.querySelector('[data-act="more"]'), P = el.querySelector('.report');
    b?.addEventListener('click', () => {
      sfx('tap');
      b.textContent = P.classList.toggle('short') ? '자세히 보기' : '짧게 보기';
      P.scrollTop = 0;
    });
  }

  /* ═══════════ 결산 보고서: 장 끝마다 (2026-12-10 사용자) ═══════════
     "회사의 결정으로 어떤 내용이 바뀌고, 시작과 5년 이후의 자산의 변화, 회사 이미지 등 esg 요소를 넣은 보고서"
     ① 회사 돈과 재산: 장 처음 ↔ 장 끝 (통장·빌린 돈·이자·해마다 남는 돈·새 설비·갚아야 할 일)
     ② ESG 성적표: 환경(E)·사람(S)·신뢰(G) 막대 처음 → 끝, 등급, 회사 이미지(광장 반응·전광판)
     ③ 팀별 결과보고: 팀마다 맡은 막대 처음 → 끝 · 고른 것 · 막대 · 결과 · 비밀 목표를 얼마나 이뤘나 (2026-12-21 사용자)
     ④ 앞으로 돌아올 일 */
  function showReport(st) {
    const C = CHAPTERS[st.ch];
    setScene('title', () => [0.5, 0.5]);
    const M = money(S.picks), E = M.ends[st.ch];
    const s0 = computeState(S.picks, st.ch - 1).s, { s, f } = computeState(S.picks, st.ch);
    const final = worldEndOf(S.picks, st.ch);
    const yStart = C.y0, yEnd = C.y1;
    if (!E) { go(STEPS.findIndex((x) => x.t === 'outro' && x.ch === st.ch)); return; }
    const a = E.start, b = E.end;
    const delta = (x, y, good = 1) => {
      const d = y - x;
      if (!d) return '<span class="rp-d same">그대로</span>';
      return `<span class="rp-d ${d * good > 0 ? 'up' : 'down'}">${d > 0 ? '+' : '−'}${won(Math.abs(d))}</span>`;
    };
    const newAssets = b.assets.filter((x) => x.d.ci === st.ch);
    const moneyRows = [
      ['회사 통장', won(a.cash), won(b.cash), delta(a.cash, b.cash)],
      ['빌린 돈', won(a.debt), won(b.debt), delta(a.debt, b.debt, -1)],
      ['1년 이자', won(CASH.interest + a.extra), won(CASH.interest + b.extra), delta(CASH.interest + a.extra, CASH.interest + b.extra, -1)],
      ['보통 해에 남는 돈', won(a.yearly), won(b.yearly), delta(a.yearly, b.yearly)],
    ].map(([k, x, y, d]) => `<tr${k === '1년 이자' ? ' class="xtra"' : ''}><th scope="row">${k}</th><td>${x}</td><td><b>${y}</b></td><td>${d}</td></tr>`).join('');
    const assetList = newAssets.length
      ? newAssets.map((x) => `<li><span>${esc(x.k)}</span><b>${won(x.won)}</b></li>`).join('')
      : '<li class="none">새로 들인 설비가 없다</li>';
    const owes = b.owes.length ? b.owes.map((x) => `<li><span>${esc(x.k)}</span><b>${won(x.won)}</b></li>`).join('') : '';
    const flowList = flowsAt(b.f, yEnd + 1).map((x) => `<li><span>${esc(x.k)}</span><b class="${x.won > 0 ? 'up' : 'down'}">${x.won > 0 ? '+' : '−'}${won(Math.abs(x.won))}</b></li>`).join('');
    const grade = (v) => (v >= 70 ? 'A' : v >= 55 ? 'B' : v >= 40 ? 'C' : 'D');
    const ESG = [
      { k: 'env', e: 'E', name: '환경', what: '강물·연기·탄소' },
      { k: 'people', e: 'S', name: '사람(사회)', what: '직원·협력업체 안전, 일자리' },
      { k: 'trust', e: 'G', name: '신뢰(지배구조)', what: '정직하게 밝히고 약속을 지키는지' },
    ].map((x) => `
          <div class="esg-r" data-k="${x.k}">
            <span class="esg-e">${x.e}</span>
            <span class="esg-n"><b>${x.name}</b></span>
            <span class="esg-bar">${miniBar(x.k, s[x.k], TEAM_GOAL.lines[x.k])}</span>
            <span class="esg-v"><em>${s0[x.k]} → ${s[x.k]}</em><i class="g-${grade(s[x.k])}">${grade(s[x.k])}</i></span>
          </div>`).join('');
    const image = s.trust >= 65 ? '믿음직한 회사' : s.trust >= 50 ? '그저 그런 회사' : '못 믿을 회사';
    const sq = SPOT_FACTS.square.lines[final.square] || '';
    const news = WORLD_SIGNS.news[final.news] ? curly(`"${WORLD_SIGNS.news[final.news].join(' ')}"`) : '';
    const chosen = chosenIn(st.ch, S.picks);
    const changes = chosen.map(({ d, o, i }) => {
      const mk = ROLE_KEEP[d.role].meter, sec = secretAt(S.picks, S.goals, d.role, st.ch);
      return `
          <li class="t-${d.role}">
            <span class="ch-seal">${sealSVG(d.role, { ink: INK[d.role], rough: 0.55, seed: 90 + i })}</span>
            <div class="ch-b">
              <div class="tr-h"><b>${esc(ROLES[d.role])}</b><span>${METER_NAME[mk]} ${s0[mk]} → ${s[mk]}</span></div>
              <div class="ch-h"><b>${KEYS[i]}. ${esc(o.short)}</b></div>
              <div class="ch-fx">${fxRow(o, M.at[d.id] && moneyDir(d, M.at[d.id], o))}</div>
              <p>${esc(curly(o.result))}</p>
              <div class="tr-s"><span class="tr-l">${esc(SECRET_UI.name)}</span>${pctBar(sec.pct, d.role)}<b>${sec.pct}%</b>${peekBtn(d.role, st.ch)}</div>
            </div>
          </li>`;
    }).join('');
    const ahead = (C.ahead || []).filter((x) => x.when(f)).map((x) => `<li>${esc(x.text)}</li>`).join('');
    const nextC = CHAPTERS[st.ch + 1];
    // ⑤ 다른 길을 갔다면 (3장부터 — story/ch3.js COMPARE): 같은 해들을 세 길로 다시 계산해 우리 회사와 나란히
    const CP = C.compare;
    let compare = '';
    if (CP) {
      const cols = [{ k: '우리 회사', what: '', picks: S.picks, us: true }, ...CP.paths.map((p) => ({ ...p, picks: picksFromCode(p.picks) }))].map((c) => {
        const e = money(c.picks).ends[st.ch]?.end;
        return e && { ...c, e, s: computeState(c.picks, st.ch).s, later: project(e, 5) };
      }).filter(Boolean);
      const R = CP.rows;
      const tr = (k, cell) => `<tr><th scope="row">${esc(k)}</th>${cols.map((c) => `<td${c.us ? ' class="us"' : ''}>${cell(c)}</td>`).join('')}</tr>`;
      const gradeCell = (c) => ['env', 'people', 'trust'].map((k, i) => `<i class="g-${grade(c.s[k])}" title="${'ESG'[i]} ${c.s[k]}">${grade(c.s[k])}</i>`).join('');
      compare = `
          <section class="rp-sec rp-compare">
            <h2><span>${ahead ? 5 : 4}</span>${esc(CP.title)}</h2>
            <div class="cp-wrap"><table class="rp-tbl cp-tbl">
              <thead><tr><th></th>${cols.map((c) => `<th${c.us ? ' class="us"' : ''}><b>${esc(c.k)}</b></th>`).join('')}</tr></thead>
              <tbody>
                ${tr(R.cash, (c) => won(c.e.cash))}
                ${tr(R.debt, (c) => won(c.e.debt))}
                ${tr(R.yearly, (c) => `<span class="${c.e.yearly < 0 ? 'neg' : ''}">${won(c.e.yearly)}</span>`)}
                ${tr(R.later, (c) => `<b>${won(c.later.debt)}</b>`)}
                ${tr('ESG 등급', (c) => `<span class="cp-g">${gradeCell(c)}</span>`)}
                ${R.goal ? tr(R.goal, (c) => { const n = METERS.filter((m) => c.s[m.k] >= TEAM_GOAL.lines[m.k]).length; return `<b class="${n === METERS.length ? '' : 'neg'}">${n} / ${METERS.length}</b>`; }) : ''}
              </tbody>
            </table></div>
            ${CP.lesson ? `<p class="cp-lesson">${esc(CP.lesson)}</p>` : ''}
          </section>`;
    }
    const el = mount('report', '', `
      <div class="shade"></div>
      <article class="report paper${FULL ? '' : ' short'}">
        <header class="flow-head">
          <div class="org">${companyMark('#2C4F6B')}<span>ML 제철</span></div>
          <div class="fh-t"><span class="fh-no">${esc(C.no)} 결산 보고서</span><h1>${yStart}년과 ${yEnd}년, 무엇이 달라졌나</h1></div>
        </header>
        <div class="rp-grid">
          <section class="rp-sec rp-money">
            <h2><span>1</span>회사 돈과 재산</h2>
            <table class="rp-tbl">
              <thead><tr><th></th><th>${yStart}년 처음</th><th>${yEnd}년 끝</th><th>달라진 것</th></tr></thead>
              <tbody>${moneyRows}</tbody>
            </table>
            <div class="rp-lists">
              <div><h3>${C.no}에 새로 들인 설비</h3><ul class="rp-ul">${assetList}</ul></div>
              ${owes ? `<div><h3>아직 갚아야 할 일</h3><ul class="rp-ul owe">${owes}</ul></div>` : ''}
              ${flowList ? `<div><h3>해마다 늘고 주는 돈</h3><ul class="rp-ul">${flowList}</ul></div>` : ''}
            </div>
          </section>
          <section class="rp-sec rp-esg">
            <h2><span>2</span>ESG 성적표</h2>
            <div class="esg">${ESG}</div>
            <div class="rp-image">
              <div class="ri-h"><span>회사 이미지</span><b>${image}</b></div>
              <p>${esc(sq)}</p>
              ${news ? `<p class="ri-news">${esc(news)}</p>` : ''}
            </div>
          </section>
          <section class="rp-sec rp-changes">
            <h2><span>3</span>${esc(SECRET_UI.report)}</h2>
            <ol class="rp-ch">${changes}</ol>
          </section>
          ${ahead ? `<section class="rp-sec rp-ahead">
            <h2><span>4</span>앞으로 돌아올 일</h2>
            <ul class="rp-ul dot">${ahead}</ul>
          </section>` : ''}${compare}
        </div>
        <footer class="flow-foot report-foot">
          <div class="flow-acts">
 ${FULL ? '' : MORE_BTN}
            <button class="fa" data-act="home" type="button">처음으로</button>
            <button class="fa fa-next" data-act="next" type="button">${STEPS[S.step + 1]?.t === 'jelly' ? esc(JELLY_UI.button) : nextC ? `${esc(nextC.no)} 시작` : esc(C.ending.button)} ${ARROW}</button>
          </div>
        </footer>
      </article>`);
    requestAnimationFrame(() => el.classList.add('drawn'));
    sfx('paper');
    watchMore(el);
    el.querySelector('[data-act="home"]').addEventListener('click', () => { sfx('tap'); showTitle(); });
    el.querySelector('[data-act="next"]')?.addEventListener('click', () => { sfx('stamp'); advance(); });
  }

  /* ═══════════ 정부 지원금: 결산 보고서 다음 (story/jelly.js, 2026-12-25 사용자) ═══════════
     왼쪽: 비밀 목표를 100% 이룬 팀 수로 보너스(활동 없이 받는다, 0개면 누를 것 없음)
     오른쪽: 달력을 넘긴다 → 무슨 날 → 막대 보기 → 다 같이 하는 활동 하나 → 선 이상이면 「받았다」나 「이번에는 못 받았다」, 아니면 1개 돌려드리기
     둘 다 끝나야 다음 단추가 나온다. 한 일은 이번 판 동안 남아서 보고서를 다시 보고 와도 두 번 받지 못한다 */
  /** 잘못 셌을 때 손으로 맞추기 (0개 아래로는 안 내려간다) */
  function stepJelly(d) {
    if (d < 0 && !jellySum(S.jelly)) return;
    S.jelly.adj = { goal: (S.jelly.adj?.goal || 0) + d };
    sfx(d > 0 ? 'jelly' : 'tap');
  }
  function showJelly(st) {
    const C = CHAPTERS[st.ch], E = money(S.picks).ends[st.ch], U = JELLY_UI;
    if (!E) { go(STEPS.findIndex((x) => x.t === 'outro' && x.ch === st.ch)); return; }
    setScene('title', () => [0.5, 0.5]);
    S.jelly[st.ch] = S.jelly[st.ch] || {};
    const J = S.jelly[st.ch], day = S.days[st.ch], D = DAYS[day.meter][day.i];
    const { s } = computeState(S.picks, st.ch), v = s[day.meter], line = TEAM_GOAL.lines[day.meter], ok = v >= line;
    const pcts = TEAM_ORDER.map((t) => secretAt(S.picks, S.goals, t, st.ch).pct), teams = pcts.filter((x) => x === 100).length;
    const B = BONUS.find((x) => teams >= x.min), lastCh_ = st.ch === CHAPTERS.length - 1;
    const V = { co: C1.COMPANY.name, cash: won(E.end.cash), n: teams, meter: METER_NAME[day.meter], line };
    const T = (x) => esc(fill(x, V));
    const todo = (L) => `<ol class="jl-todo">${L.map((x) => `<li>${T(x)}</li>`).join('')}</ol>`;
    const act = (key, label, done) => (done ? `<p class="jl-done"><span class="cz-box">${CHECK}</span>${esc(label)}</p>` : `<button class="fa fa-next jl-act" data-j="${key}" type="button">${esc(label)}</button>`);
    /** 받는 칸: 「받았다」 옆에 「소리가 작아서 못 받았다」(0개). 고른 뒤에는 한 일만 남는다 */
    const shout = (key, n, got) => (got != null ? act(key, got ? fill(U.get, { n: got }) : U.quiet, true)
      : `<div class="jl-acts"><button class="fa jl-act" data-j="${key}0" type="button">${esc(U.quiet)}</button>${act(key, fill(U.get, { n }), false)}</div>`);
    const el = mount('jelly', 'scr-report', `
      <div class="shade"></div>
      <article class="report jl-sheet paper">
        <header class="flow-head">
          <div class="org">${companyMark('#2C4F6B')}<span>${esc(C1.COMPANY.name)}</span></div>
          <div class="fh-t"><span class="fh-no">${C.y1}년 ${esc(C.no)} 끝</span><h1>${esc(U.title)}</h1></div>
        </header>
        <p class="jl-why">${sentences(U.why)}</p>
        <p class="jl-loud">${sentences(U.loud)}</p>
        <div class="jl-jar"></div>
        <div class="jl-two"><section class="jl-c jl-goal"></section><section class="jl-c jl-day"></section></div>
        <footer class="flow-foot report-foot">
          <div class="flow-acts">
            <button class="fa" data-act="report" type="button">${esc(CASES_UI.report)}</button>
            <button class="fa fa-next" data-act="next" type="button" hidden>${STEPS[S.step + 1]?.t === 'cases' ? esc(CASES_UI.button) : esc(C.ending ? C.ending.button : `${CHAPTERS[st.ch + 1].no} 시작`)} ${ARROW}</button>
          </div>
        </footer>
      </article>`);
    const jar = el.querySelector('.jl-jar'), goalC = el.querySelector('.jl-goal'), dayC = el.querySelector('.jl-day'), next = el.querySelector('[data-act="next"]');
    const total = () => jellySum(S.jelly);
    let shownAt = performance.now(), wait = 700;                       // 화면이 바뀐 바로 뒤 두 번 눌린 것은 안 센다
    const drawJar = (added = 0) => {
      jar.innerHTML = `<b>${esc(U.have)}</b><span class="jl-row">${jellyRow(total(), added)}</span>${jellyCount(total())}<em>${esc(U.keep)}</em>`;
      next.hidden = !(J.goal != null && J.day != null);
    };
    const drawGoal = (anim) => {
      goalC.className = `jl-c jl-goal${anim ? ' in' : ''}${J.goal != null ? ' done' : ''}`;
      goalC.innerHTML = `<h2>${esc(U.bonus)}</h2>
        <div class="jl-teams">${TEAM_ORDER.map((t, i) => `<div class="jl-t t-${t}${pcts[i] === 100 ? ' ok' : ''}" style="--i:${i}"><span class="sg-seal">${sealSVG(t, { ink: INK[t], rough: 0.5, seed: 91 + i })}</span><b>${pcts[i]}%</b></div>`).join('')}</div>
        <p class="jl-k${B.jelly ? ' good' : ''}">${T(teams ? B.k : B.none || B.k)}</p>
        ${todo(lastCh_ && B.last ? B.last : B.todo)}
        ${B.jelly ? act('goal', fill(U.get, { n: B.jelly }), J.goal != null) : ''}`;
    };
    const drawDay = (anim) => {
      const locked = J.goal == null, give = J.day != null ? -J.day : Math.min(GIVE, total()), K = D.ok;
      dayC.className = `jl-c jl-day${locked ? ' locked' : ''}${anim ? ' ' + anim : ''}${J.day != null ? ' done' : ''}${J.open ? ' open' : ''}`;
      if (!J.open) {
        dayC.innerHTML = `<h2>${esc(U.day)}</h2><button class="jl-cal" type="button" data-j="open"${locked ? ' disabled' : ''}><i></i><b>?</b><span>${esc(U.flip)}</span></button>`;
        return;
      }
      const done = J.day != null;
      dayC.innerHTML = `<h2>${esc(U.day)}</h2>
        <div class="jl-page"><i></i><span>${esc(D.date)}</span><b>${esc(D.k)}</b>${anim === 'flip' ? '<div class="jl-tear"><i></i><b>?</b></div>' : ''}</div>
        <p class="jl-rule">${sentences(fill(U.rule, V))}</p>
        ${J.check ? `<div class="jl-bar"><em>${METER_NAME[day.meter]}</em>${miniBar(day.meter, v, line)}<b>${v}</b><strong class="${ok ? 'ok' : 'no'}">${esc(ok ? U.over : U.under)}</strong></div>
        <div class="jl-res">${todo(ok ? K.todo : give ? D.no : [D.no[0], U.empty])}
        ${ok ? shout('day', K.n, J.day) : act('day', give ? fill(U.give, { n: give }) : U.shout, done)}</div>`
    : `<button class="fa fa-next jl-act" data-j="check" type="button">${esc(U.check)}</button>`}`;
    };
    const first = J.goal == null;
    if (!B.jelly) J.goal = 0;                                          // 받을 것이 없으면 누를 것도 없이 바로 달력으로
    drawJar(); drawGoal(first); drawDay(first && !B.jelly ? 'ready' : undefined);
    requestAnimationFrame(() => el.classList.add('drawn'));
    sfx('paper');
    if (first) { TEAM_ORDER.forEach((_, i) => sfx('stamp', { at: 0.5 + i * 0.3 })); if (teams === 4) sfx('fanfare', { at: 1.8 }); wait = 1700; }
    const see = (n) => { const r = n.getBoundingClientRect(), R = n.closest('.report').getBoundingClientRect(); if (r.bottom > R.bottom || r.top < R.top) n.scrollIntoView({ block: 'nearest' }); };
    jar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-step]');
      if (b) { stepJelly(Number(b.dataset.step)); drawJar(b.dataset.step === '1' ? 1 : 0); }
    });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-j]');
      if (!b || b.disabled || performance.now() - shownAt < wait) return;
      const j = b.dataset.j;
      shownAt = performance.now(); wait = 700;
      if (j === 'goal' && J.goal == null) {
        J.goal = B.jelly; drawGoal(); drawDay('ready'); drawJar(J.goal);
        sfx('pen'); for (let i = 0; i < J.goal; i++) sfx('jelly', { at: 0.15 + i * 0.13 });
        see(dayC);
      } else if (j === 'open' && J.goal != null) {
        J.open = true; drawDay('flip'); sfx('flip'); see(dayC);
      } else if (j === 'check' && J.open) {
        J.check = true; drawDay('check'); wait = 1800;
        sfx('whoosh'); sfx('stamp', { at: 1.15 }); if (ok) sfx('fanfare', { at: 1.35 });
        see(dayC);
      } else if ((j === 'day' || j === 'day0') && J.check && J.day == null) {
        J.day = j === 'day0' ? 0 : ok ? D.ok.n : -Math.min(GIVE, total());
        drawDay(); drawJar(Math.max(0, J.day));
        sfx('pen'); for (let i = 0; i < Math.abs(J.day); i++) sfx('jelly', { at: 0.15 + i * 0.13 });
        see(next);
      }
    });
    el.querySelector('[data-act="report"]').addEventListener('click', () => { sfx('tap'); go(STEPS.findIndex((x) => x.t === 'report' && x.ch === st.ch)); });
    next.addEventListener('click', () => { if (next.hidden) return; sfx('stamp'); advance(); });
  }

  /* ═══════════ 진짜 세상에서는: 결산 보고서 다음 — 이 장 결재와 닮은 실제 일 (story/ch*.mjs CASES, 글은 ch1 CASES_UI) ═══════════
     2026-12-20 사용자: "카드의 뒷면만 보이는 카드를 두고 클릭하면 그 실제사례가 보여지도록 … 체크 버튼을 눌러 확인하는 절차"
     카드는 뒤집힌 채 놓이고(뒷면이 차례로 살짝 들썩) → 누르면 뒤집혀 사례 → 「확인」 칸 → 볼펜 체크.
     「확인」은 뒤집히고 CASE_READ 안에는 안 먹는다(읽기 전에 넘기지 않게) — 손가락을 뗀 실제 때로 잰다(화면이 버벅여 늦게 처리돼도).
     다 확인하면 다음 장 단추가 나온다.
     확인한 것은 이번 판 동안 남는다(결산 보고서를 다시 보고 와도). 좋다·나쁘다 소리 없음: 카드 놓기·뒤집기·볼펜뿐 */
  const CASE_READ = 900;
  const CHECK = '<svg viewBox="0 0 36 34" aria-hidden="true"><path d="M7 18.5 14 26.5 30 6" pathLength="1"/></svg>';
  function showCases(st) {
    const C = CHAPTERS[st.ch], L = C.cases || [];
    if (!L.length) { advance(); return; }
    setScene('title', () => [0.5, 0.5]);
    const mark = (S.cases[st.ch] = S.cases[st.ch] || L.map(() => 0));
    const all = () => mark.every((m) => m === 2);
    const saved = () => save?.ch === st.ch + 1;              // 5년이 끝났으니 저장하고 나서 다음 장으로 (2026-12-24 사용자)
    const nextC = CHAPTERS[st.ch + 1];
    const cards = L.map((x, i) => `
          <li class="cz${mark[i] ? ' open still' : ''}${mark[i] === 2 ? ' done' : ''}" style="--i:${i}" data-i="${i}">
            <div class="cz-in">
              <button class="cz-b" type="button"${mark[i] ? ' tabindex="-1"' : ''}>
                <span class="cz-frame"></span>
                <span class="cz-tag"><b>${i + 1}</b><span>${esc(CASES_UI.back)}</span></span>
              </button>
              <div class="cz-f">
                ${PICS[x.pic] ? `<span class="cz-pic">${PICS[x.pic]}</span>` : ''}
                <span class="cz-w">${esc(x.when)}</span>
                <b class="cz-k">${esc(curly(x.k))}</b>
                <p class="cz-v">${esc(curly(x.v))}</p>
                <button class="cz-ok" type="button" aria-pressed="${mark[i] === 2}"><span class="cz-box">${CHECK}</span>${esc(CASES_UI.check)}</button>
              </div>
            </div>
          </li>`).join('');
    const el = mount('cases', 'scr-report', `
      <div class="shade"></div>
      <article class="report cz-sheet paper${all() ? ' all' : ''}">
        <header class="flow-head">
          <div class="org">${companyMark('#2C4F6B')}<span>ML 제철</span></div>
          <div class="fh-t"><span class="fh-no">${esc(C.no)} ${esc(CASES_UI.no)}</span><h1>${esc(CASES_UI.title)}</h1></div>
        </header>
        <ol class="czs" style="--n:${L.length}">${cards}</ol>
        <footer class="flow-foot report-foot">
          <div class="flow-acts">
            <button class="fa" data-act="report" type="button">${esc(CASES_UI.report)}</button>
            <button class="fa fa-next fa-save" data-act="save" type="button"${all() && !saved() ? '' : ' hidden'}>${esc(SAVE_UI.save)}</button>
            <p class="sv-done"${saved() ? '' : ' hidden'}><span class="cz-box">${CHECK}</span>${esc(fill(SAVE_UI.done, { y: C.y1 }))}</p>
            <button class="fa fa-next" data-act="next" type="button"${all() && saved() ? '' : ' hidden'}>${nextC ? `${esc(nextC.no)} 시작` : esc(C.ending.button)} ${ARROW}</button>
          </div>
        </footer>
      </article>`);
    requestAnimationFrame(() => el.classList.add('drawn'));
    sfx('paper');
    mark.forEach((m, i) => { if (!m) sfx('deal', { at: 0.14 + i * 0.11 }); });   // 뒤집힌 카드가 한 장씩 놓인다(dealIn과 같은 박자)
    const sheet = el.querySelector('.cz-sheet'), next = el.querySelector('[data-act="next"]'), sv = el.querySelector('[data-act="save"]');
    const openedAt = [];
    const upAt = (btn) => { let t = null; btn.addEventListener('pointerup', (e) => { t = evTime(e); }); return (e) => { const x = t ?? evTime(e); t = null; return x; }; };
    el.querySelectorAll('.cz').forEach((li) => {
      const i = Number(li.dataset.i), back = li.querySelector('.cz-b'), ok = li.querySelector('.cz-ok');
      const backAt = upAt(back), okAt = upAt(ok);
      back.addEventListener('click', (e) => {
        const at = backAt(e);
        if (mark[i]) return;
        mark[i] = 1; openedAt[i] = at;
        back.tabIndex = -1;
        li.classList.add('open');
        sfx('flip');
      });
      ok.addEventListener('click', (e) => {
        if (mark[i] !== 1 || okAt(e) - (openedAt[i] ?? -1e9) < CASE_READ) return;
        mark[i] = 2;
        li.classList.add('done'); ok.setAttribute('aria-pressed', 'true');
        sfx('pen');
        if (!all()) return;
        const go1 = saved() ? next : sv;
        go1.hidden = false; sheet.classList.add('all');
        // 다음 장 단추가 화면 밖(폰에서 위 카드부터 확인했을 때)이면 그쪽으로 밀어 보여 준다
        const R = sheet.getBoundingClientRect(), b = go1.getBoundingClientRect();
        if (b.bottom > R.bottom || b.top < R.top) go1.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      });
    });
    el.querySelector('[data-act="report"]').addEventListener('click', () => { sfx('tap'); go(STEPS.findIndex((x) => x.t === 'report' && x.ch === st.ch)); });
    let savedAt = 0;
    sv.addEventListener('click', () => {
      if (!all() || saved()) return;
      keepSave(st.ch + 1); savedAt = performance.now();
      sfx('stamp');
      sv.hidden = true; next.hidden = false; el.querySelector('.sv-done').hidden = false;
      const R = sheet.getBoundingClientRect(), b = next.getBoundingClientRect();
      if (b.bottom > R.bottom || b.top < R.top) next.scrollIntoView({ block: 'nearest' });   // 폰: 「저장했다」 한 줄이 생겨 다음 단추가 아래로 밀린다
    });
    next.addEventListener('click', () => { if (!all() || !saved() || performance.now() - savedAt < 500) return; sfx('stamp'); advance(); });
  }

  /* ═══════════ 20년 마지막 결산: 팀 목표 판정 (4장 결산 보고서 다음, story/ch4.js ENDING) ═══════════
     ① 팀 목표: 네 막대가 선 위인가 → 지켰다 / 다 못 지켰다
     ② 20년 동안 막대: 2027 · 2031 · 2036 · 2041 · 2046
     ③ 20년 동안 회사 돈: 2027년 처음 ↔ 2046년 끝
     ④ 비밀 목표 공개: 팀마다 무엇이었고 얼마나 이뤘나 (story/secrets.js)
     ⑤ 20년이 알려 준 것: 세 줄 + 마지막 한 줄 */
  function showEnding(st) {
    const C = CHAPTERS[st.ch], EN = C.ending;
    const M = money(S.picks), E = M.ends[st.ch];
    if (!E) { go(STEPS.findIndex((x) => x.t === 'outro' && x.ch === st.ch)); return; }
    setScene('title', () => [0.5, 0.5]);
    const { s } = computeState(S.picks, st.ch);
    const okOf = (k) => s[k] >= TEAM_GOAL.lines[k];
    const nOk = METERS.filter((m) => okOf(m.k)).length, pass = nOk === METERS.length;
    const goalRows = METERS.map((m) => `
          <div class="eg-r${okOf(m.k) ? ' ok' : ' no'}" data-k="${m.k}">
            <span class="eg-n"><span class="eg-seal">${sealSVG(OWNER[m.k], { ink: INK[OWNER[m.k]], rough: 0.5, seed: 61 })}</span>${m.label}</span>
            <span class="eg-bar">${miniBar(m.k, s[m.k], TEAM_GOAL.lines[m.k])}</span>
            <span class="eg-v">${s[m.k]}</span>
            <span class="eg-ok">${okOf(m.k) ? EN.over : EN.under}</span>
          </div>`).join('');
    const marks = [{ y: CHAPTERS[0].y0, s: START }, ...CHAPTERS.map((c) => ({ y: c.y1, s: computeState(S.picks, c.ci).s }))];
    const timeline = `
            <table class="rp-tbl en-tl">
              <thead><tr><th></th>${marks.map((x) => `<th>${x.y}</th>`).join('')}</tr></thead>
              <tbody>${METERS.map((m) => `<tr><th scope="row">${m.label}</th>${marks.map((x) => `<td class="${x.s[m.k] >= TEAM_GOAL.lines[m.k] ? 'over' : 'under'}">${x.s[m.k]}</td>`).join('')}</tr>`).join('')}</tbody>
            </table>`;
    const a = M.ends[0].start, b = E.end;
    const moneyRows = [
      ['회사 통장', a.cash, b.cash, 1],
      ['빌린 돈', a.debt, b.debt, -1],
      ['보통 해에 남는 돈', a.yearly, b.yearly, 1],
    ].map(([k, x, y, good]) => { const d = y - x; return `<tr><th scope="row">${k}</th><td>${won(x)}</td><td><b class="${k === '보통 해에 남는 돈' && y < 0 ? 'neg' : ''}">${won(y)}</b></td><td>${d ? `<span class="rp-d ${d * good > 0 ? 'up' : 'down'}">${d > 0 ? '+' : '−'}${won(Math.abs(d))}</span>` : '<span class="rp-d same">그대로</span>'}</td></tr>`; }).join('');
    // ⓪ 우리 회사 20년 점수 (story/ch4.js SCORE) — 여러 팀이 견줄 숫자. 같은 규칙으로 센 세 길도 아래 한 줄로
    downloadsP(); loadH2C().catch(() => {});
    const SC = C4.SCORE, sco = scoreOf(S.picks);
    const scParts = [...sco.parts.map((p) => ({ label: p.label, k: p.k, pts: p.pts, max: p.max })), { label: SC.honest.label, k: 'honest', pts: sco.honest.pts, max: sco.honest.max }]
      .map((p) => `<div class="sc-p" data-k="${p.k}"><span class="sc-l">${esc(p.label)}</span><b>${p.pts}<i>/${p.max}</i></b></div>`).join('');
    // 우리 팀 칭호 (story/ch4.js TITLE): 위에서부터 처음 맞는 하나
    const lines = TEAM_GOAL.lines;
    const best = ['people', 'env', 'trust'].filter((k) => s[k] >= lines[k])
      .map((k) => { const p = sco.parts.find((x) => x.k === k); return { k, r: p.pts / p.max }; })
      .sort((x, y) => y.r - x.r)[0]?.k || null;
    const TT = C4.TITLE.list.find((t) => t.when({ s, line: lines, pass, debt: E.end.debt, sco, best, fakes: sco.honest.minus.filter((m) => !m.late).length }));
    const enJelly = () => { const n = jellySum(S.jelly); return `<b>${esc(JELLY_UI.end)}</b><span class="jl-row">${jellyRow(n)}</span>${jellyCount(n)}${S.jelly.rank ? `<em>${esc(JELLY_UI.share)}</em>` : ''}${n ? `<p>${esc(JELLY_UI.endWhy)}</p>` : ''}`; };
    // 다른 회사와 점수 비교 → 등수 지원금. 잘못 누르면 「다시 고르기」. 저장 그림에는 1~3등만 찍힌다
    const enRank = () => {
      const U = JELLY_UI, R = S.jelly.rank && RANKS[S.jelly.rank.i];
      if (!R) return `<div class="er-t"><b>${esc(U.rank)}</b><p>${esc(U.rankHow)}</p></div><div class="er-b">${RANKS.map((x, i) => `<button class="er-k" type="button" data-rank="${i}"><b>${esc(x.k)}</b>${x.n ? `<span>${Array.from({ length: x.n }, (_, j) => jellyBean(j)).join('')}</span>` : ''}</button>`).join('')}</div>`;
      return `<div class="er-t"><b>${esc(fill(R.n ? U.rankWon : U.rankAll, R))}</b><p>${esc(fill(R.n ? U.rankGot : U.rankClap, R))}</p></div><button class="fa er-re" type="button" data-rank="re" data-html2canvas-ignore>${esc(U.rankAgain)}</button>`;
    };
    const rankIgnore = (n) => n.toggleAttribute('data-html2canvas-ignore', !(S.jelly.rank && S.jelly.rank.goal));
    // 비밀 목표 공개: 5년마다 이룬 정도 네 번과 그 평균
    const secretRows = TEAM_ORDER.map((t) => {
      const g = goalOf(S.goals, t), r = CHAPTERS.map((c) => secretAt(S.picks, S.goals, t, c.ci).pct);
      const avg = Math.floor(r.reduce((n, x) => n + x, 0) / r.length), v = SECRET_UI.verdicts.find((x) => avg >= x.min);
      return `
            <li class="es t-${t}">
              <span class="es-seal">${sealSVG(t, { ink: INK[t], rough: 0.5, seed: 84 })}</span>
              <div class="es-g"><b>${esc(ROLES[t])} · ${esc(g.k)}</b><p>${esc(g.text)}</p></div>
              <ol class="es-y">${r.map((x, i) => `<li><span>${CHAPTERS[i].y1}</span><b>${x}%</b></li>`).join('')}</ol>
              <div class="es-v ${v.c}"><b>${avg}%</b><span>${esc(v.k)}</span></div>
            </li>`;
    }).join('');
    const el = mount('ending', 'scr-report', `
      <div class="shade"></div>
      <article class="report ending paper${FULL ? '' : ' short'}">
        <header class="flow-head">
          <div class="org">${companyMark('#2C4F6B')}<span>ML 제철</span></div>
          <div class="fh-t"><span class="fh-no">${esc(EN.no)}</span><h1>${esc(EN.title)}</h1></div>
        </header>
        <div class="rp-grid">
          <section class="rp-sec en-score">
            <h2><span>1</span>${esc(SC.title)}</h2>
            <div class="sc-row">
              <div class="sc-total"><b>${sco.total}</b><span>${esc(SC.unit)}</span></div>
              <div class="sc-parts">${scParts}</div>
            </div>
            <div class="en-title"><span class="et-l">${esc(C4.TITLE.label)}</span><b>${esc(TT.k)}</b><span class="et-why">${esc(TT.why)}</span></div>
            <div class="en-rank">${enRank()}</div>
            <div class="en-jelly">${enJelly()}</div>
          </section>
          <section class="rp-sec en-goal">
            <h2><span>2</span>팀 목표</h2>
            <p class="en-goal-t">${esc(TEAM_GOAL.text)}</p>
            <div class="eg">${goalRows}</div>
            <div class="en-verdict ${pass ? 'pass' : 'fail'}"><b>${esc(pass ? EN.pass : EN.fail)}</b></div>
          </section>
          <section class="rp-sec en-line">
            <h2><span>3</span>${esc(EN.timelineTitle)}</h2>
            ${timeline}
            <h3 class="en-h3">20년 동안 회사 돈</h3>
            <table class="rp-tbl">
              <thead><tr><th></th><th>${CHAPTERS[0].y0}년 처음</th><th>${C.y1}년 끝</th><th>달라진 것</th></tr></thead>
              <tbody>${moneyRows}</tbody>
            </table>
          </section>
          <section class="rp-sec en-secret">
            <h2><span>4</span>${esc(SECRET_UI.reveal)}</h2>
            <ul class="ess">${secretRows}</ul>
          </section>
          <section class="rp-sec en-lessons">
            <h2><span>5</span>${esc(EN.lessonsTitle)}</h2>
            <ol class="en-ls">${EN.lessons.map((x) => `<li><b>${esc(x.k)}</b><span>${esc(x.v)}</span></li>`).join('')}</ol>
            <p class="en-last">${esc(EN.last)}</p>
          </section>
        </div>
        <footer class="flow-foot report-foot">
          <div class="flow-acts">
            ${FULL ? '<button class="fa" data-act="report" type="button">결산 보고서 다시 보기</button>' : MORE_BTN}
            <button class="fa fa-png" data-act="png" type="button">그림으로 저장</button>
            <button class="fa fa-next" data-act="home" type="button">처음으로 ${ARROW}</button>
          </div>
        </footer>
      </article>`);
    requestAnimationFrame(() => el.classList.add('drawn'));
    sfx('paper'); sfx('stamp', { at: 0.9 });
    if (!S.jelly.rank) { confetti(el, 46, 0.5); sfx('fanfare', { at: 1.2 }); }   // 점수가 나올 때 꽃가루 (등수를 고른 뒤 다시 보면 안 뿌린다)
    el.querySelector('[data-act="report"]')?.addEventListener('click', () => { sfx('tap'); go(STEPS.findIndex((x) => x.t === 'report' && x.ch === st.ch)); });
    watchMore(el);
    el.querySelector('[data-act="home"]').addEventListener('click', () => { sfx('tap'); showTitle(); });
    const pngBtn = el.querySelector('[data-act="png"]');
    const ej = el.querySelector('.en-jelly');
    ej.addEventListener('click', (e) => { const b = e.target.closest('[data-step]'); if (b) { stepJelly(Number(b.dataset.step)); ej.innerHTML = enJelly(); } });
    const er = el.querySelector('.en-rank');
    let rankAt = 0;                                             // 두 번 눌린 것은 안 센다
    rankIgnore(er);
    er.addEventListener('click', (e) => {
      const b = e.target.closest('[data-rank]');
      if (!b || performance.now() - rankAt < 500) return;
      rankAt = performance.now();
      const R = RANKS[b.dataset.rank];
      if (R) { S.jelly.rank = { goal: R.n, i: Number(b.dataset.rank) }; sfx('stamp'); } else { delete S.jelly.rank; sfx('tap'); }
      er.innerHTML = enRank(); ej.innerHTML = enJelly(); rankIgnore(er);
      er.classList.toggle('won', !!R);
      if (!R) return;
      if (R.n) sfx('fanfare', { at: 0.2 });
      for (let i = 0; i < R.n; i++) sfx('jelly', { at: 0.5 + i * 0.13 });
      confetti(el, R.n ? 16 + R.n * 18 : 16);
    });
    pngBtn.addEventListener('click', () => { sfx('tap'); saveEndingPNG(el.querySelector('.report'), `ML제철_20년결산_${TT.k.replace(/\s+/g, '')}_${sco.total}점.png`, pngBtn); });
  }

  return {
    /** jump: 검사·개발용 { at: 차례, picks: 'abca' } — 없으면 타이틀 */
    start(jump) {
      try { localStorage.removeItem(OLD_SAVE_KEY); } catch (e) { /* 막혀도 그만 */ }
      if (!jump || !Number.isFinite(jump.at)) return showTitle();
      S = { ...fresh(), picks: picksFromCode(jump.picks) };
      const g = new URLSearchParams(location.search).get('goals');   // ?goals=0120 대표·환경·인사·재무 순서로 몇 번째 비밀 목표
      if (g) TEAM_ORDER.forEach((t, i) => { S.goals[t] = Math.min(GOALS[t].length - 1, Number(g[i]) || 0); });
      // ?days=people0,env1,trust0,env0 장마다 무슨 날 · ?jelly=7 지금까지 받은 지원금
      const q = new URLSearchParams(location.search), dy = q.get('days');
      if (dy) dy.split(',').forEach((x, i) => { const m = x.slice(0, -1); if (DAYS[m] && i < S.days.length) S.days[i] = { meter: m, i: Number(x.slice(-1)) % DAYS[m].length }; });
      if (q.get('jelly')) S.jelly = { start: { goal: Math.max(0, Number(q.get('jelly')) || 0) } };
      const at = Math.max(0, Math.min(STEPS.length - 1, Math.trunc(jump.at)));
      keepSave(STEPS[at].ch, false);                       // 검사용: 그 장 시작에 저장한 것으로(브라우저에는 안 남긴다)
      go(at);
    },
    resize() { if (onScreen === 'decide' || onScreen === 'advise') fitDoc(); },
    /** 점검용: 지금 상태 */
    state() {
      const { s, f } = computeState(S.picks);
      return { money: money(S.picks), screen: onScreen, step: S.step, kind: STEPS[S.step]?.t, picks: { ...S.picks }, recs: { ...S.recs }, meters: s, flags: [...f], code: teamCode(S.picks), mountedAt, talk: talkNow };
    },
  };
}
