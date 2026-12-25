// 「20년 회사」 1장 데이터 — 2027~2031 「흔들리는 첫 5년」
// 게임 화면과 검사 스크립트가 같은 이 파일을 읽는다. 결과는 전부 여기서 미리 정해진다(AI 생성·무작위 없음).
//
// 지표 4개 (0~100):  money 돈(자금) · env 환경(E) · people 사람(S) · trust 신뢰(G)   — 화면 이름은 js/story.js METERS
// flags: 이후 장에서 "그때 그 결정"을 불러오는 표식

export const START = { money: 60, env: 40, people: 50, trust: 50 };

/** 4장: 아직 해마다 내는 탄소값(억 원) — 석탄 가마를 다 끄면 이만큼 안 낸다. 수소 공장 길은 탄소값 줄이 없다 */
export const taxLeft = (f) => (f.has('carbon_pay') ? (f.has('shut_all') ? 0 : f.has('shut_step') ? 65 : 100)
  : f.has('eaf_half') ? (f.has('shut_all') ? 0 : f.has('shut_step') ? 30 : 50) : 0);

// 회사 돈 — 실제 숫자(억 원). 막대(money)와 따로, 결재 서류에 「지금 회사 돈」 칸과 선택지마다 「통장 ○○억 → ○○억」으로 보인다.
// (2026-12-10 사용자: "esg를 실천하려고 해도 유보금이 부족하거나 시설비가 많이 들 때는 망설이게 되잖아.
//  현재 회사 재무가 이러이러해서 현실적으로 어렵다는 걸 잘 표현해 줘. esg 선택이 아니더라도 누가 봐도 그렇게 결정할 수밖에 없도록")
// 계산(js/story.js cashOf): 결정마다  통장 = 앞 결정 뒤 통장 + 그 사이 1년 장사(since) → 이 결정의 base + 고른 선택지 won
//   고른 뒤 통장이 안전선(safe) 아래면 모자란 만큼 은행에서 빌려 안전선까지 채운다 → 빌린 돈이 늘고, 다음 해 남는 돈에서 그 이자를 뺀다
export const CASH = {
  start: 400,          // 2027년 가을 회사 통장
  safe: 300,           // 안전선: 이 아래로 내려가면 월급날이 걱정된다
  safeNote: '직원 월급과 재료값 두 달 치',
  debt: 1000,          // 처음부터 빌린 돈
  interest: 50,        // 그 이자(1년)
  rate: 0.05,          // 새로 빌리는 돈의 이자(1년)
  yearly: 60,          // 경기가 조금 풀린 뒤 1년 장사로 남는 돈(이자 50억 원 내고 난 뒤)
  scale: 500,          // 통장 막대 끝 = 500억 원
  // 해마다 남는 돈에 더하고 빼는 것: 그 표식(flag)이 있으면 from~to 해 동안 (2장 표식도 여기)
  flows: [
    { flag: 'carbon_plan', from: 2031, to: 2034, won: -25, k: '수소 연구비' },
    { flag: 'customer_lost', from: 2031, won: -20, k: '값을 깎아 준 새 손님' },
    { flag: 'furnace_new', from: 2033, won: +10, k: '새 가마 연료 절약' },
    { flag: 'furnace_wait', from: 2033, won: -20, k: '낡은 가마 고장' },
    { flag: 'hire_more', from: 2033, won: -20, k: '늘어난 월급' },
    { flag: 'robots', from: 2033, won: +30, k: '로봇이 아낀 월급' },
    { flag: 'overtime_more', from: 2033, won: -10, k: '야근 수당' },
    { flag: 'dust_fine', from: 2035, won: -15, k: '굴뚝 먼지 벌금' },
    { flag: 'eaf_half', from: 2036, won: -30, k: '탄소값(절반)' },
    { flag: 'carbon_pay', from: 2036, won: -60, k: '탄소값' },
    // 3장 (story/ch3.js) — 해 둔 ESG가 돌아오고, 미룬 비용이 온다. need: 이 표식도 다 있어야 · stop: 이 표식이 하나라도 있으면 안 셈
    { flag: 'hydrogen_build', from: 2037, won: +40, k: '탄소 적은 철에 붙는 웃돈' },
    { flag: 'eaf_half', from: 2037, won: +20, k: '탄소 적은 철에 붙는 웃돈(절반)' },
    { flag: 'carbon_pay', from: 2038, won: -40, k: '오른 탄소값', stop: ['shut_all'] },
    { flag: 'eaf_half', from: 2038, won: -20, k: '오른 탄소값(절반)', stop: ['shut_all'] },
    { flag: 'shut_all', need: ['carbon_pay'], from: 2041, won: +60, k: '석탄 가마를 꺼서 안 내는 탄소값' },
    { flag: 'shut_all', need: ['eaf_half'], from: 2041, won: +30, k: '석탄 가마를 꺼서 안 내는 탄소값' },
    { flag: 'shut_step', need: ['carbon_pay'], from: 2041, won: +35, k: '가마 하나를 꺼서 덜 내는 탄소값' },
    { flag: 'shut_step', need: ['eaf_half'], from: 2041, won: +20, k: '가마 하나를 꺼서 덜 내는 탄소값' },
    { flag: 'hire_more', from: 2037, won: +15, k: '손에 익은 직원(불량이 준다)' },
    { flag: 'overtime_more', from: 2037, won: -15, k: '그만두는 직원(다시 뽑는 비용)' },
    { flag: 'furnace_patch', from: 2038, won: -15, k: '고친 가마 다시 고장' },
    { flag: 'green_ad', from: 2037, to: 2037, won: +30, k: '큰 광고로 는 주문' },
    { flag: 'green_ad', from: 2038, won: -40, k: '과장 광고가 들통나 끊긴 주문' },
    { flag: 'honest_report', from: 2038, won: +20, k: 'ESG 보고서를 믿는 손님' },
    { flag: 'no_report', from: 2038, won: -15, k: 'ESG 자료가 없어 준 주문' },
    { flag: 'suppliers_cut', from: 2039, won: -10, k: '비싼 외국 협력업체' },
    { flag: 'suppliers_ignore', from: 2039, won: -40, k: '줄어든 외국 주문' },
    { flag: 'suppliers_help', from: 2039, to: 2041, won: -10, k: '협력업체 지원' },
    { flag: 'river_yearly', from: 2040, won: -10, k: '해솔강 가꾸기' },
    { flag: 'park_big', from: 2040, won: -10, k: '생태공원 관리비' },
    { flag: 'shut_step', from: 2041, won: -10, k: '직원 새 일 교육' },
    { flag: 'shut_all', from: 2041, to: 2042, won: -20, k: '새 설비가 손에 안 익어 생긴 불량' },
    // 4장 (story/ch4.js) — 은행·일할 사람·석탄 마감·다음 약속
    { flag: 'green_bond', from: 2042, won: +30, k: '녹색 채권으로 덜 내는 이자' },
    { flag: 'rating_fake', from: 2042, to: 2043, won: +30, k: '꾸민 등급으로 싸진 이자' },
    { flag: 'rating_fake', from: 2044, won: -50, k: '꾸민 등급이 들통나 오른 이자·끊긴 주문' },
    { flag: 'bond_none', from: 2043, won: -10, k: 'ESG 성적이 없어 오른 이자' },
    { flag: 'staff_outsource', from: 2043, won: -30, k: '외국 업체 운영비' },
    { flag: 'staff_pay', from: 2043, won: -40, k: '크게 올린 월급' },
    { flag: 'staff_school', from: 2043, to: 2044, won: -10, k: '기술 교실' },
    { flag: 'staff_school', from: 2045, won: +20, k: '손에 익은 새 공장(불량이 준다)' },
    { flag: 'coal_h2', from: 2045, won: (f) => taxLeft(f), k: '석탄 가마를 다 꺼서 안 내는 탄소값' },
    { flag: 'coal_eaf', from: 2045, won: (f) => Math.round(taxLeft(f) / 2), k: '전기로로 바꿔 덜 내는 탄소값' },
    { flag: 'coal_import', from: 2045, won: (f) => taxLeft(f), k: '우리 굴뚝을 꺼서 안 내는 탄소값' },
    { flag: 'coal_h2', from: 2045, won: +30, k: '탄소 0 철에 붙는 웃돈' },
    { flag: 'coal_eaf', from: 2045, won: +10, k: '탄소 적은 철에 붙는 웃돈' },
    { flag: 'coal_import', from: 2045, won: -40, k: '비싼 외국 쇳물' },
    { flag: 'coal_import', from: 2046, won: -60, k: '들여온 쇳물에 붙은 탄소값' },
    { flag: 'promise_all', from: 2046, won: -20, k: '서두른 설비 불량' },
    { flag: 'promise_steady', from: 2046, won: -10, k: '해마다 바꾸는 설비' },
    { flag: 'promise_steady', from: 2046, won: +20, k: '약속을 믿는 손님' },
    { flag: 'promise_none', from: 2046, won: -20, k: 'ESG 약속이 없어 준 주문' },
  ],
  // 선택지 돈 줄 (js/story.js wonRow) — 「통장 400억 → 380억 원 남는다」 + 그 돈으로 하려던 일을 할 수 있나
  // (2026-12-10 사용자: "현재 가지고 있는 금액이 예를 들면 400억인데 공장의 기계를 고치면 170억이 남는다.
  //  그럴 경우 신제품 개발이 힘들다는 식의 결정을 망설이게 되는 상황을 주었으면 좋겠어.")
  // 결정마다 money.plan { k 하려던 일, won 드는 돈, what 무엇인지 }: 고른 뒤 안전선 위로 남는 돈(통장 − 안전선)이 won 이상이면 ok, 아니면 no.
  // 보여 주기만 한다 — 회사 돈 계산(money)에는 안 들어간다. 값은 선택지끼리 갈리게 정했다(길마다 할 수 있는 선택지와 없는 선택지가 섞이게).
  plan: {
    now: '통장 {now} →',          // 서류를 펼친 때 통장
    yearEnd: '통장 {now} → 연말',  // base가 올해 장사인 결정(yearEnd)
    left: '남는다',
    ok: '그러면 {k}({won})도 할 수 있다',
    no: '그러면 {k}({won}){은} 어렵다',
    spare: '안전선 위로 {spare}뿐',     // no이고 빌리지 않을 때 덧붙임
    none: '안전선 위로 남는 돈이 없다', // 딱 안전선일 때
    row: '하려던 일',                    // 「지금 회사 돈」 칸의 줄 이름
    rowText: '{k}({won}). {what}. 안전선 위로 남는 돈으로만 할 수 있다',
  },
  // 아직 갚을 일: 그 표식이 있고 clear 표식이 없으면 결산 보고서 「갚아야 할 일」에 나온다
  owes: [
    { flag: 'repair_skipped', clear: ['furnace_new', 'furnace_patch'], k: '미뤄 둔 기계 수리비', won: 100 },
  ],
};

// 타이틀 화면 (문서철 표지: 제목과 기간)
export const GAME = { title: '20년 회사', sub: '2027–2046' };

export const COMPANY = {
  name: 'ML 제철',          // 가상의 회사 (2026-12-10 사용자: 해솔제철 → ML 제철)
  town: 'ENK 마을',            // 가상의 바닷가 철강 도시
  river: '해솔강',
};

export const ROLES = {
  ceo: '대표',
  env: '환경팀',
  hr: '인사팀',
  fin: '재무팀',
};

// 역할 카드 앞면에 적는 맡은 일
// (2026-12-05 사용자: "중학생들이 하기엔 어렵다" → 화면 글은 중1 눈높이, 짧은 문장, 어른 회사 말은 풀어 쓴다)
export const ROLE_DUTY = {
  ceo: '회사가 갈 길, 팀끼리 생각이 다를 때 정하기',
  env: '공장 연기, 더러운 물, 기계',
  hr: '직원 안전, 새 직원 뽑기, 협력업체',
  fin: '회사 돈, 아끼기, 쓰기',
};

// 팀 목표 — 네 사람이 한 팀으로 같이 지킨다(서로 겨루지 않는다). 막대마다 이 선 위로 끝내기. 판정은 4장 끝에서(js/story.js showEnding).
// 돈 막대는 선택지 effect.money가 아니라 실제 회사 돈(통장·빌린 돈·해마다 남는 돈)으로 정해진다 — js/story.js meterOf (2026-12-13)
// (2026-12-05 사용자 결정: 역할별 비밀 목표 → 공개된 팀 목표 하나. 2026-12-21부터는 팀마다 비밀 목표도 같이 — story/secrets.js)
/* 팀마다 꼭 지킬 것 (2026-12-18 사용자: "각 부서마다 꼭 지켜야 하는 것이 있잖아 … 그 부서의 결재 단계에서는
   무엇보다 역할에 충실한 결재를 할 수 있도록. ESG 좋은 거 누가 모르나? 학생들도 좋은 건 아니까 회사 생각 안 하고
   무조건 좋은 것만 취하려고 할 거거든")
   meter: 그 팀이 지키는 막대 — 팀 목표의 네 선이 곧 네 팀의 선이다. 역할 카드·넘겨 주세요·결재 서류에 나온다 */
/** 결정마다 회사 돈을 말로 알려 주는 사람 (결정의 talk에서 who: 'cash', 2026-12-22 사용자). 가상 인물 */
export const CASH_TALKER = { name: '한소미', who: '재무팀 회계 담당', look: { skin: '#EDC9A6', hair: '#2A1F19', style: 'bob', glasses: false, jacket: '#7A5A48', shirt: '#F3EEE4', tie: null, brows: 'flat', mouth: 'smile' } };

/** 팀 자료를 말로 알려 주는 사람(추천 서류 전, 2026-12-22 사용자). 재무팀 자료는 회계 담당이. 가상 인물 */
export const TEAM_TALKERS = {
  env: { name: '이하늘', who: '환경팀 대리', look: { skin: '#E6BE96', hair: '#3A2A1E', style: 'bun', glasses: true, jacket: '#4E6B4A', shirt: '#EEF0E6', tie: null, brows: 'flat', mouth: 'flat' } },
  hr: { name: '문지호', who: '인사팀 대리', look: { skin: '#DDAF86', hair: '#1D1712', style: 'crop', glasses: false, jacket: '#8A5A3C', shirt: '#F1ECE2', tie: '#3F4A5C', brows: 'flat', mouth: 'smile' } },
  fin: CASH_TALKER,
};
/** 말하기 글틀: open/since 돈 얘기 첫 줄(통장 막대와 함께) · plan 돈 얘기 끝 줄 · advise 추천 서류 앞 마지막 줄 */
export const TALK_UI = {
  open: '지금 회사 통장에는 {cash}이 있어요.',
  since: '{since}로 {net}이 {how}. 그래서 지금 회사 통장에는 {cash}이 있어요.',
  how: ['남았어요', '모자랐어요'],
  plan: '원래 올해는 {planK}에 {planWon}을 쓰려고 했어요. 안전선 {safe} 위로 남는 돈으로만 할 수 있어요.',
  advise: '{team}은 대표님께 무엇을 추천할까요?',
};

export const ROLE_KEEP = {
  ceo: { meter: 'trust', text: '회사 전체를 본다. 네 팀 말을 다 듣고, 20년 뒤에도 믿을 수 있는 회사로' },
  env: { meter: 'env', text: '우리 공장이 만드는 연기와 더러운 물은, 돈이 들어도 미리 막는다' },
  hr: { meter: 'people', text: '일하는 사람이 다치지 않고, 지치지 않고, 일자리를 잃지 않게' },
  fin: { meter: 'money', text: '돈을 함부로 쓰지 않는다. 통장이 안전선 아래로 내려가지 않게' },
};
export const KEEP_HEAD = '{team}이 지킬 것';
export const TEAM_GOAL = {
  text: '20년 동안 ML 제철을 지키고, 네 팀이 저마다 맡은 막대를 선 위로 끝내기',
  lines: { money: 50, env: 60, people: 60, trust: 50 },
  check: (s) => s.money >= 50 && s.env >= 60 && s.people >= 60 && s.trust >= 50,
};

export const CHAPTER = {
  id: 1,
  title: '1장 · 흔들리는 첫 5년',
  years: '2027–2031',
  from: 2027,
  closeYears: [2030, 2031],   // 마지막 결재(2030 가을) 뒤 장 끝까지 장사한 해 — 결산 보고서의 「5년 뒤」 돈에 들어간다
  intro: '바닷가 ENK 마을에 공장을 둔 회사, ML 제철. 오늘부터 너희 네 명이 이 회사를 이끈다. 첫 5년은 쉽지 않다.',
  outro: '2031년 겨울. 다섯 해가 지났다.',
  // 결재 서류 머리: title 서류 제목 · date 날짜 · place 3D 쪽 장소 이름 · shot 뒤에 비출 3D 장면
  // from: 이 안건을 들고 온 사람(가상의 인물). 서류에 증명사진으로 붙는다. look은 js/portrait.js가 블록 얼굴로 찍는다
  // 선택지 effect는 화면에서 막대마다 ▲▼로만 보인다(얼마나는 안 보임). hint는 화살표로 안 보이는 것만 짧게(돈 얘기는 빼고 — 돈은 아래 줄에 숫자로).
  // money: 서류의 「지금 회사 돈」 칸 · 선택지 won: 고르면 통장이 얼마나 변하나(억 원) · cost: 그 돈이 어디에 드나 (CASH 설명 참고)
  decisions: [
    {
      id: 'c1_cut',
      role: 'fin',
      // 그 팀이 이 결재에서 먼저 볼 것 — 서류 「○○팀이 지킬 것」 칸 (2026-12-18 사용자: 부서 역할에 충실한 결재)
      keep: { fin: '물건이 덜 팔린 해다. 어디를 줄여야 올해 통장을 가장 많이 지킬까' },
      doc: { title: '물건이 덜 팔린다, 어디서 아낄까', date: '2027년 가을', place: ['ENK 공장', '쇳물 만드는 공장 앞'], shot: 'factory' },
      from: { name: '도윤재', who: '영업팀 과장', look: { skin: '#E9C39C', hair: '#231A14', style: 'short', glasses: true, jacket: '#2F3B52', shirt: '#EEF0F2', tie: '#8E3B36', brows: 'worried', mouth: 'down' } },
      situation: '경기가 나빠져서 철이 덜 팔린다. 회사에 들어오는 돈이 확 줄었다. 올해 어딘가에서 돈을 아껴야 한다. 어디를 줄일까?',
      // 지금 회사 돈 칸: 통장·빌린 돈은 화면이 계산해서 넣고, 여기 줄은 그 아래에 붙는다
      // base: 아무것도 안 고르면 올해 통장이 이만큼 변한다(올해 적자)
      // 서류 전에 사람이 말로 (2026-12-22 사용자) — story 상황 · cash 회계 담당 돈 얘기(첫 줄 통장과 끝 줄 하려던 일은 화면이 붙인다) · end 마지막 한 줄
      talk: {
        story: [
          { who: 'from', say: ['큰일이에요. 경기가 나빠져서 우리 철이 덜 팔려요.', '올해 회사에 들어오는 돈이 확 줄었어요. 어딘가에서 돈을 아껴야 해요.'] },
        ],
        cash: [
          '그런데 {safe}은 늘 남겨 둬야 해요. 직원 월급과 재료값 두 달 치거든요. 그 아래로 내려가면 은행에서 빌려야 해요.',
          { t: '올해는 철이 덜 팔려서 {gap}이 모자라요. 아무것도 안 줄이면 연말 통장이 {noCut}, 안전선 아래예요.', bar: 'noCut' },
          '게다가 이미 빌린 돈이 {debt}이에요. 이자만 1년에 {interest}씩 나가요.',
        ],
        end: { who: 'from', t: '어디를 줄일지 재무팀이 정해 주세요.' },
      },
      money: {
        base: -120, yearEnd: true,   // 선택지 돈 줄을 「통장 400억 → 연말 ○○억 원」으로 (올해 적자를 안고 아끼는 결정이라)
        plan: { k: '신제품 개발', won: 50, what: '자동차에 쓰는 가볍고 단단한 철판 만들기' },
        rows: [
          { k: '올해 장사', v: '철이 덜 팔려서 120억 원이 모자란다' },
          { k: '안 줄이면', v: '연말 통장 280억 원. 안전선 아래로 내려간다' },
        ],
      },
      options: [
        { id: 'a', label: '공장 기계 고치는 돈을 줄인다', short: '수리비 줄이기', hint: '낡은 기계는 그대로 쓴다',
          won: +100, cost: '100억 원 아낌',
          effect: { money: +15, env: -5 }, flags: ['repair_skipped'],
          result: '기계 수리가 내년으로 밀렸다. 낡은 관 몇 군데에서 김이 샌다는 말이 들린다.' },
        { id: 'b', label: '새 직원을 뽑지 않는다', short: '새 직원 안 뽑기', hint: '일할 사람이 모자란다',
          won: +60, cost: '60억 원 아낌',
          effect: { money: +10, people: -10 }, flags: ['hiring_frozen'],
          result: '빈자리 일을 지금 직원들이 나눠서 한다. 사무실 불이 밤늦게까지 켜져 있다.' },
        { id: 'c', label: '광고와 축제 후원을 줄인다', short: '광고비 줄이기', hint: '',
          won: +15, cost: '15억 원 아낌',
          effect: { money: +5 }, flags: ['ads_cut'],
          result: '올해는 ENK 마을 축제를 돕지 않았다. 크게 달라진 건 없어 보인다.' },
      ],
    },
    {
      id: 'c1_water',
      role: 'env',
      // 그 팀이 이 결재에서 먼저 볼 것 — 서류 「○○팀이 지킬 것」 칸 (2026-12-18 사용자: 부서 역할에 충실한 결재)
      keep: { env: '강을 더럽히는 게 우리 공장이라면, 돈이 들어도 지금 막아야 한다' },
      doc: { title: '해솔강 물 색이 이상하다는 신고', date: '2028년 봄', place: ['해솔강', '공장 아래쪽 배수구 앞'], shot: 'river' },
      from: { name: '윤봉례', who: 'ENK 마을 주민', look: { skin: '#DDB28A', hair: '#B9B4AC', style: 'perm', hat: 'bucket', hatColor: '#8C8A5E', jacket: '#6E7A4E', shirt: '#D9CFB8', brows: 'worried', mouth: 'down', lines: true } },
      situation: '"공장 쪽 강물 색이 이상해요." 주민 신고가 들어왔다. 알아보니 공장에서 나가는 물을 깨끗하게 거르지 못하고 있었다.',
      // 서류 전에 사람이 말로 (2026-12-22 사용자) — story 상황 · cash 회계 담당 돈 얘기(첫 줄 통장과 끝 줄 하려던 일은 화면이 붙인다) · end 마지막 한 줄
      talk: {
        story: [
          { who: 'from', say: ['공장 쪽 강물 색이 이상해요. 무슨 일인가요?'] },
          { who: 'env', say: ['알아보니 공장에서 나가는 물을 깨끗하게 거르지 못하고 있었어요.'] },
        ],
        cash: [
          '올해는 경기가 조금 풀렸어요. 1년에 60억 원쯤 남을 것 같아요.',
          '물을 거르는 기계는 150억 원이에요. 2년 반 동안 남길 돈을 한 번에 다 써야 해요. 이 기계는 돈을 벌어 주지 않아요.',
          { when: 'repair_skipped', t: '작년에 미룬 기계 수리비 100억 원도 언젠가 내야 해요.' },
        ],
        end: { who: 'env', t: '어떻게 할지 환경팀이 정해 주세요.' },
      },
      money: {
        plan: { k: '외국 영업', won: 40, what: '철을 사 줄 손님을 다른 나라에서 새로 찾기' },
        rows: [
          { k: '올해 장사', v: '경기가 조금 풀렸다. 1년에 60억 원쯤 남을 것 같다' },
          { k: '거르는 기계', v: '150억 원. 2년 반 동안 남길 돈을 한 번에 다 써야 한다. 이 기계는 돈을 벌어 주지 않는다' },
          { k: '미뤄 둔 수리비', v: '작년에 미룬 기계 수리비 100억 원도 언젠가 내야 한다', when: 'repair_skipped' },
        ],
      },
      options: [
        { id: 'a', label: '물을 거르는 기계를 새로 들인다', short: '거르는 기계', hint: '',
          won: -150, cost: '기계값 150억 원', asset: '물 거르는 기계',
          effect: { money: -15, env: +15, trust: +5 }, flags: ['water_fixed'],
          result: '새 기계 공사가 시작됐다. 1년 뒤 강물 색이 돌아왔다.' },
        { id: 'b', label: '검사하는 날에만 기계를 세게 돌린다', short: '검사하는 날만', hint: '검사는 통과한다',
          won: -5, cost: '약품값·전기값 5억 원',
          effect: { money: -3, env: -5, trust: +5 }, flags: ['water_faked', 'greenwash'],
          result: '시청 검사를 통과했다. "문제없음"이라는 결과가 나왔다.' },
        { id: 'c', label: '주민 설명회만 열고 지켜본다', short: '설명회만', hint: '',
          won: 0, cost: '돈이 거의 안 든다',
          effect: { env: -10, trust: -5 }, flags: ['water_ignored'],
          result: '설명회는 시끄럽게 끝났다. 강가 낚시꾼이 줄었다.' },
      ],
    },
    {
      id: 'c1_accident',
      role: 'hr',
      // 그 팀이 이 결재에서 먼저 볼 것 — 서류 「○○팀이 지킬 것」 칸 (2026-12-18 사용자: 부서 역할에 충실한 결재)
      keep: { hr: '다친 사람과 같이 일하는 사람들이 먼저. 같은 사고가 다시 나지 않게' },
      doc: { title: '협력업체 직원이 일하다 다침', date: '2029년 여름', place: ['협력업체', '정문 앞 작업장'], shot: 'partner' },
      from: { name: '최강호', who: '해솔정비 반장', look: { skin: '#D7A77E', hair: '#1E1813', style: 'crop', hat: 'helmet', hatColor: '#E2B33A', jacket: '#56606A', shirt: '#56606A', stripe: '#D9DDD8', brows: 'stern', mouth: 'flat', stubble: true } },
      situation: '우리 공장 안에서 함께 일하는 작은 회사를 협력업체라고 한다. 그 회사 직원이 일하다가 다쳤다. 우리 회사는 어떻게 할까?',
      // 서류 전에 사람이 말로 (2026-12-22 사용자) — story 상황 · cash 회계 담당 돈 얘기(첫 줄 통장과 끝 줄 하려던 일은 화면이 붙인다) · end 마지막 한 줄
      talk: {
        story: [
          { who: 'hr', say: ['우리 공장 안에서 함께 일하는 작은 회사를 협력업체라고 해요.'] },
          { who: 'from', say: ['우리 해솔정비 직원이 일하다가 다쳤습니다.', 'ML 제철은 어떻게 하실 겁니까?'] },
        ],
        cash: [
          '공장 전체에 안전 설비를 하면 40억 원이 들어요.',
          '공사하는 2주 동안 공장 한쪽을 멈춰야 해서, 20억 원어치를 못 팔아요.',
          { when: 'repair_skipped', t: '2027년에 미룬 기계 수리비 100억 원도 아직 남아 있어요.' },
        ],
        end: { who: 'hr', t: '우리 회사가 어떻게 할지 인사팀이 정해 주세요.' },
      },
      money: {
        plan: { k: '직원 보너스', won: 50, what: '한 해 동안 고생한 직원 모두에게 주는 돈' },
        since: '2028년 장사', sinceYears: [2028],   // 앞 결정 뒤 그해 장사로 남은 돈(CASH.yearly − 새로 빌린 돈 이자 ± flows)이 통장에 들어온 다음이다
        rows: [
          { k: '안전 공사', v: '공장 전체 안전 설비 40억 원. 공사하는 2주 동안 공장 한쪽을 멈춰야 해서 20억 원어치를 못 판다' },
          { k: '미뤄 둔 수리비', v: '2027년에 미룬 기계 수리비 100억 원이 아직 남아 있다', when: 'repair_skipped' },
        ],
      },
      options: [
        { id: 'a', label: '잘못을 다 밝히고, 안전 규칙을 같이 고친다', short: '밝히고 고치기', hint: '우리 회사 실수도 드러난다',
          won: -60, cost: '안전 설비 40억 원 + 공장 멈춤 20억 원', asset: '공장 안전 설비', assetWon: 40,
          effect: { money: -5, people: +10, trust: +10 }, flags: ['safety_open'],
          result: '협력업체와 함께 안전 규칙을 고쳤다. 정문 앞에 새 안전 게시판이 섰다.' },
        { id: 'b', label: '치료비는 주고 조용히 넘어간다', short: '조용히 넘어가기', hint: '시끄럽지 않게 끝난다',
          won: -3, cost: '치료비 3억 원',
          effect: { money: -5 }, flags: ['safety_quiet'],
          result: '다친 직원은 치료비를 받았다. 무엇이 문제였는지는 아무도 정리하지 않았다.' },
        { id: 'c', label: '"그 회사 잘못"이라고 선을 긋는다', short: '협력업체 탓', hint: '',
          won: 0, cost: '우리 돈은 안 든다',
          effect: { people: -10, trust: -10 }, flags: ['blame_partner'],
          result: '협력업체 정문 앞에 현수막이 걸렸다.' },
      ],
    },
    {
      id: 'c1_customer',
      role: 'ceo',
      // 그 팀이 이 결재에서 먼저 볼 것 — 서류 「○○팀이 지킬 것」 칸 (2026-12-18 사용자: 부서 역할에 충실한 결재)
      keep: { ceo: '환경팀과 재무팀 추천이 다를 수 있다. 돈도, 손님의 믿음도 잃으면 안 된다', env: '우리 공장 탄소를 실제로 줄이는 길을 대표에게 말한다', fin: '이 결정으로 통장이 얼마나 줄어드는지, 빌려야 하는지 대표에게 말한다' },
      doc: { title: '외국 손님의 탄소 숫자 요청', date: '2030년 가을', place: ['출하 부두', '철을 싣는 배 앞'], shot: 'port' },
      from: { name: '엘레나 포크트', who: '노르강철 구매 담당', look: { skin: '#F1D2BC', hair: '#C9A15E', style: 'bun', jacket: '#3D4148', shirt: '#CFDCEA', brows: 'flat', mouth: 'flat' } },
      // 대표 결정 전에 두 팀이 각자 추천을 한 번씩 누른다(태블릿을 넘겨서). 엔딩에서 "대표는 ○○팀 의견을 따랐다"로 쓰인다.
      advisors: ['env', 'fin'],
      situation: '우리 철을 가장 많이 사 가는 외국 회사에서 연락이 왔다. "탄소가 얼마나 나오는지, 어떻게 줄일지 알려 주세요. 안 그러면 2031년부터 덜 살게요."',
      // 서류 전에 사람이 말로 (2026-12-22 사용자) — story 상황 · cash 회계 담당 돈 얘기(첫 줄 통장과 끝 줄 하려던 일은 화면이 붙인다) · end 마지막 한 줄
      talk: {
        story: [
          { who: 'from', say: ['우리 회사는 ML 제철 철을 가장 많이 사 가요.', '철을 만들 때 탄소가 얼마나 나오는지, 어떻게 줄일지 알려 주세요.', '안 그러면 2031년부터 덜 살게요.'] },
        ],
        cash: [
          '이 손님 주문은 1년에 800억 원어치예요. 우리가 파는 철의 3분의 1이에요.',
          { when: 'repair_skipped', t: '2027년에 미룬 기계 수리비 100억 원도 아직 남아 있어요.' },
        ],
        end: { who: 'cash', t: '환경팀과 재무팀 추천을 보고, 대표님이 정해 주세요.' },
      },
      money: {
        plan: { k: '부두 크레인', won: 80, what: '철을 배에 더 빨리 싣는 새 크레인' },
        since: '2029년 장사', sinceYears: [2029],
        rows: [
          { k: '미뤄 둔 수리비', v: '2027년에 미룬 기계 수리비 100억 원이 아직 남아 있다', when: 'repair_skipped' },
        ],
      },
      advisorPrompt: {
        env: '환경팀은 대표에게 무엇을 추천할까?',
        fin: '재무팀은 대표에게 무엇을 추천할까?',
      },
      // 추천하기 전에 그 팀만 보는 자료 한 장. 대표는 못 본다 → 말로 설득해야 한다.
      // title: 자료 제목(머리의 "○○팀 자료"는 화면이 붙인다)
      // when: 그 표식이 있을 때만 나오는 줄 · meter: 숫자 없이 지금 지표 막대만
      briefs: {
        env: {
          title: '우리 공장 탄소',
          talk: [
            '우리 공장은 철 1톤을 만들 때 다른 철강 회사보다 탄소가 10% 더 나와요.',
            '크게 줄이려면 수소로 철을 만들어야 해요. 아직 연구 중이고 5년 넘게 걸려요.',
            '좋은 숫자만 골라 보내면 지금은 괜찮아 보여요. 하지만 직접 재 보면 들킬 수 있어요.',
            { when: 'water_fixed', t: '해솔강은 새 기계를 들인 뒤로 늘 깨끗해요.' },
            { when: 'water_faked', t: '해솔강은 검사하는 날만 깨끗해요. 다른 날은 더러워요.' },
            { when: 'water_ignored', t: '해솔강은 더러운 날이 계속되고 있어요.' },
          ],
          rows: [
            { k: '철 1톤을 만들 때', v: '다른 철강 회사보다 탄소가 10% 더 나온다' },
            { k: '크게 줄이는 방법', v: '수소로 철 만들기. 아직 연구 중이고 5년 넘게 걸린다' },
            { k: '좋은 숫자만 보내면', v: '지금은 괜찮아 보인다. 직접 재 보면 들킬 수 있다' },
            { k: '해솔강 검사', v: '새 기계를 들인 뒤로 늘 깨끗하다', when: 'water_fixed' },
            { k: '해솔강 검사', v: '검사하는 날만 깨끗하다. 다른 날은 더럽다', when: 'water_faked' },
            { k: '해솔강 검사', v: '더러운 날이 계속된다', when: 'water_ignored' },
          ],
        },
        fin: {
          title: '앞으로 5년 회사 돈',
          talk: [
            { t: '지금 회사 통장에는 {cash}이 있어요. 1년에 남는 돈은 {yearly}쯤이에요.', bar: 'cash' },
            '이 손님 주문은 1년에 800억 원어치예요. 우리가 파는 철의 3분의 1이에요.',
            '줄이는 계획을 세우면 5년 동안 연구비 200억 원이 들어요. 올해 연구동 짓는 데 100억 원, 그 뒤 해마다 25억 원이요.',
            '그 돈은 빨라야 10년 뒤에 돌아와요. 그 전에는 나가기만 해요.',
            '거절하면 새 손님을 찾는 동안 1년에 80억 원을 덜 벌어요.',
            '좋은 숫자만 보내면 지금은 0원이에요. 하지만 들키면 800억 원어치 주문이 한꺼번에 끊겨요.',
            { when: 'repair_skipped', t: '2027년에 미룬 수리비 100억 원도 아직 남아 있어요.' },
          ],
          rows: [
            { k: '지금 회사 통장', cash: true },
            { k: '1년에 남는 돈', yearly: true },   // 이자 내고 1년 장사로 남는 돈(새로 빌린 돈이 있으면 그만큼 줄어든다)
            { k: '이 손님의 주문', v: '1년에 800억 원어치. 우리 회사가 파는 철의 3분의 1' },
            { k: '줄이는 계획 연구비', v: '5년 동안 200억 원. 올해 연구동 짓는 데 100억 원, 그 뒤 해마다 25억 원' },
            { k: '연구비가 돌아오는 때', v: '빨라야 10년 뒤. 그 전에는 나가기만 한다' },
            { k: '거절하면', v: '새 손님을 찾는 동안 1년에 80억 원을 덜 번다' },
            { k: '좋은 숫자만 보내면', v: '지금은 0원. 들키면 800억 원어치 주문이 한꺼번에 끊긴다' },
            { k: '미뤄 둔 기계 수리', v: '2027년에 미룬 수리비 100억 원이 아직 남아 있다', when: 'repair_skipped' },
          ],
        },
      },
      options: [
        { id: 'a', label: '솔직하게 보여 주고, 줄이는 계획을 세운다', short: '솔직하게, 줄이는 계획', hint: '지금 숫자는 나빠 보인다',
          won: -100, cost: '올해 연구동 100억 원, 그 뒤 해마다 25억 원', asset: '수소 연구동',
          effect: { money: -15, env: +5, trust: +15 }, flags: ['carbon_plan'],
          result: '수소로 철을 만드는 연구를 시작했다. 공장 안쪽에 연구동 공사 팻말이 섰다.' },
        { id: 'b', label: '좋아 보이는 숫자만 골라서 보낸다', short: '좋은 숫자만', hint: '당장은 좋아 보인다',
          won: 0, cost: '지금은 0원',
          effect: { trust: +5 }, flags: ['carbon_faked', 'greenwash'],
          result: '외국 회사는 "좋습니다"라고 답했다. 다시 확인하는 건 몇 년 뒤다.' },
        { id: 'c', label: '거절하고 다른 손님을 찾는다', short: '거절', hint: '',
          won: -80, cost: '새 손님 찾는 동안 80억 원 덜 번다',
          effect: { money: -10 }, flags: ['customer_lost'],
          result: '주문이 줄었다. 영업팀이 새 손님을 찾아 바쁘게 뛰어다닌다.' },
      ],
    },
  ],
};

// ─────────────────────────────────────────────────────────────
// 1장 끝 3D 둘러보기 — 마을 모습은 아래 규칙으로만 정해진다.
// 장면마다 변형이 몇 개로 정해져 있어서, 81가지 조합이 모두 이 변형들 중 하나로 떨어진다.
// ─────────────────────────────────────────────────────────────
export const WORLD_LAYERS = [
  {
    id: 'river', place: '해솔강 (공장 하류)',
    pick: (s, f) => f.has('river_yearly') || f.has('park_big') ? 'clear'   // 3장: 해솔강 가꾸기·생태공원
                  : f.has('water_fixed') ? (f.has('repair_skipped') ? 'clear_oilspot' : 'clear')
                  : f.has('water_faked') ? 'fake_clear'
                  : (f.has('repair_skipped') ? 'polluted_oil' : 'polluted'),
    variants: {
      clear:         '맑은 강. 낚시꾼과 오리가 돌아왔다.',
      clear_oilspot: '대체로 맑지만, 공장 배관 아래쪽에 기름 얼룩이 떠 있다.',
      fake_clear:    '측정소 바로 앞은 맑다. 그런데 100m 아래 배수구 쪽은 뿌옇다. (걸어가 본 사람만 안다)',
      polluted:      '탁한 강. "물고기가 죽어요" 팻말. 낚시꾼이 없다.',
      polluted_oil:  '탁한 강에 기름띠까지. 죽은 물고기가 떠 있다.',
    },
  },
  {
    id: 'factory', place: 'ENK 공장',
    // 2장: 새 가마·고친 곳만이면 새던 관이 멈추고, 그냥 쓰기·먼지 벌금이면 샌다 · 연구동은 수소 공장을 지으면 남고, 안 짓기로 하면 정리된다
    // 3장: 석탄 가마를 끄면(한꺼번에·하나씩) 새던 관이 멈추고 새 공장 공사(크레인)가 선다. 버티면 낡은 가마가 샌다(수소 공장이 없을 때)
    // 4장: 석탄 가마를 다 끄면(수소 설비·전기로·외국 쇳물) 새는 관이 멈춘다. 크레인은 수소 설비·전기로 공사일 때만
    pick: (s, f) => ['coal_h2', 'coal_eaf', 'coal_import'].some((x) => f.has(x))
                  ? 'normal' + (f.has('coal_h2') || f.has('coal_eaf') ? '_lab' : '')
                  : ((((f.has('repair_skipped') && !f.has('furnace_new') && !f.has('furnace_patch')) || f.has('furnace_wait') || f.has('dust_fine'))
                    && !f.has('shut_all') && !f.has('shut_step')) || (f.has('shut_late') && !f.has('hydrogen_build')) ? 'leaky' : 'normal')
                  + (f.has('hydrogen_build') || f.has('shut_all') || f.has('shut_step') || (f.has('carbon_plan') && !f.has('eaf_half') && !f.has('carbon_pay')) ? '_lab' : ''),
    variants: {
      normal:      '회색 연기가 나는 평범한 공장.',
      normal_lab:  '공장 옆에 수소 연구동 공사가 한창이다. 크레인과 "수소 제철 연구동 공사" 팻말.',
      leaky:       '녹슨 배관에서 증기가 샌다. 굴뚝 연기가 검다.',
      leaky_lab:   '연구동 공사는 한창인데, 바로 옆 배관에서는 증기가 샌다.',
    },
  },
  {
    id: 'office', place: '본사 사무실 · 직원 식당',
    pick: (s, f) => ((f.has('hiring_frozen') && !f.has('hire_more') && !f.has('robots')) || f.has('overtime_more'))
                  && !f.has('staff_school') && !f.has('staff_pay') ? 'overtime' : 'normal',   // 4장: 기술 교실·월급 올려 데려오기면 사람이 찬다
    variants: {
      normal:   '퇴근 시간에 직원들이 줄지어 나간다.',
      overtime: '밤 10시인데 사무실 불이 다 켜져 있다. 식당 게시판에 "인원 충원 요청" 쪽지.',
    },
  },
  {
    id: 'partner', place: '협력업체 정문',
    // 3장: 협력업체와 같이 바꾸면 새 게시판, 계약을 끊으면 현수막
    pick: (s, f) => f.has('coal_import') ? 'protest'   // 4장: 외국 쇳물로 가마를 끄면 협력업체 일감이 끊긴다
                  : f.has('suppliers_help') ? 'safe' : f.has('suppliers_cut') ? 'protest'
                  : f.has('safety_open') ? 'safe' : f.has('blame_partner') ? 'protest' : 'quiet',
    variants: {
      safe:    '새 안전 게시판 앞에서 직원들이 안전모를 고쳐 쓴다.',
      quiet:   '평소와 같다. 사고 난 작업장은 그대로 쓰고 있다.',
      protest: '"책임 떠넘기지 마라" 현수막. 직원들이 정문 앞에 모여 있다.',
    },
  },
  {
    id: 'port', place: '출하 부두',
    // 3장: 과장 광고가 들통나거나 손님 요구를 못 들은 척하면 주문이 줄고, 솔직한 보고서·협력업체와 같이 바꾸기면 손님이 돌아온다
    pick: (s, f) => (f.has('green_ad') || f.has('suppliers_ignore') || f.has('rating_fake')   // 4장: 꾸민 등급이 들통나면 주문이 준다
                  || (f.has('customer_lost') && !f.has('hydrogen_build') && !f.has('honest_report') && !f.has('suppliers_help'))) ? 'few_ships' : 'busy',
    variants: {
      busy:      '수출선에 철판이 실린다.',
      few_ships: '부두가 한산하다. 크레인 두 대가 멈춰 있다.',
    },
  },
  {
    id: 'square', place: 'ENK 마을 광장 (주민 반응)',
    pick: (s) => s.trust >= 65 ? 'warm' : s.trust >= 50 ? 'neutral' : 'cold',
    variants: {
      warm:    '주민들이 ML 제철 작업복을 보고 인사한다.',
      neutral: '주민들은 별 관심이 없다.',
      cold:    '광장 게시판에 ML 제철을 비판하는 전단이 붙어 있다.',
    },
  },
  {
    id: 'news', place: '광장 전광판 뉴스',
    // 2장에 들어서면(가마 결정 표식이 있으면) 2장 소식만 — 5년 전 뉴스가 계속 나오지 않게
    pick: (s, f) => ['green_bond', 'rating_fake', 'bond_none'].some((x) => f.has(x)) ? (   // 4장 소식
                    f.has('rating_fake') ? 'ratingfake'
                  : f.has('coal_import') ? 'import'
                  : f.has('promise_all') ? 'allin'
                  : f.has('promise_steady') ? 'netzero'
                  : f.has('coal_h2') || f.has('coal_eaf') ? 'lastcoal'
                  : f.has('staff_outsource') ? 'outsource'
                  : f.has('staff_school') ? 'school'
                  : f.has('green_bond') ? 'greenbond'
                  : 'none')
                  : ['green_ad', 'honest_report', 'no_report'].some((x) => f.has(x)) ? (   // 3장 소식
                    f.has('green_ad') ? 'bigad'
                  : f.has('shut_all') ? 'shutall'
                  : f.has('suppliers_cut') ? 'cutpartners'
                  : f.has('shut_step') ? 'shutstep'
                  : f.has('honest_report') ? 'report'
                  : f.has('park_big') ? 'park'
                  : f.has('suppliers_help') ? 'partners'
                  : f.has('shut_late') ? 'shutlate'
                  : 'none')
                  : ['furnace_new', 'furnace_patch', 'furnace_wait'].some((x) => f.has(x)) ? (
                    f.has('hydrogen_build') ? 'green'
                  : f.has('dust_fine') ? 'dust'
                  : f.has('robots') ? 'robots'
                  : f.has('furnace_wait') ? 'breakdown'
                  : f.has('eaf_half') ? 'eaf'
                  : f.has('dust_best') ? 'clean'
                  : f.has('hire_more') ? 'hiring'
                  : f.has('carbon_pay') ? 'carbonpay'
                  : 'none')
                  : f.has('carbon_plan') ? 'hydrogen'
                  : f.has('water_ignored') ? 'river'
                  : f.has('blame_partner') ? 'accident'
                  : f.has('customer_lost') ? 'orders'
                  : 'none',
    variants: {
      hydrogen: '"ML 제철, 수소 제철 연구 시작"',
      river:    '"해솔강 물 더러워져… 주민 화났다"',
      accident: '"협력업체 사고, 누구 책임?"',
      orders:   '"ML 제철 외국 주문 줄어"',
      green:     '"ML 제철, 수소 제철 공장 짓는다"',
      dust:      '"굴뚝 먼지 벌금 내는 ML 제철"',
      robots:    '"ML 제철, 로봇 들이고 채용 멈춰"',
      breakdown: '"ML 제철 가마 또 고장"',
      eaf:       '"ML 제철, 전기로로 탄소 절반"',
      clean:     '"ML 제철 굴뚝 먼지 확 줄었다"',
      hiring:    '"ML 제철 새 직원 50명 뽑아"',
      carbonpay: '"ML 제철, 탄소값 내며 지금처럼"',
      bigad:       '"ML 제철 \'탄소 없는 철\' 광고, 과장 논란"',
      shutall:     '"석탄 가마 한꺼번에 끈 ML 제철, 직원 800명 어디로"',
      cutpartners: '"협력업체 계약 끊은 ML 제철"',
      shutstep:    '"ML 제철, 석탄 가마 하나씩 끄고 직원은 새 공장으로"',
      report:      '"약점까지 밝힌 ML 제철 ESG 보고서"',
      park:        '"해솔강 생태공원 문 열어"',
      partners:    '"ML 제철, 협력업체와 함께 탄소 줄인다"',
      shutlate:    '"ML 제철, 석탄 가마 2046년까지 그대로"',
      ratingfake:  '"ESG 등급 꾸민 ML 제철, 들통"',
      import:      '"굴뚝은 껐지만 쇳물은 외국에서… 탄소 떠넘기기 논란"',
      allin:       '"ML 제철, 공장 한꺼번에 바꿔 2047년 탄소 0"',
      netzero:     '"ML 제철, 2050년 탄소 0 약속하고 해마다 숫자 공개"',
      lastcoal:    '"ML 제철 마지막 석탄 가마 꺼져"',
      outsource:   '"ML 제철 새 공장, 외국 업체가 맡는다"',
      school:      '"해솔공고에 ML 제철 기술 교실"',
      greenbond:   '"ML 제철 녹색 채권 받았다"',
      none:     '(ML 제철 관련 뉴스 없음 — 날씨 예보만 나온다)',
    },
  },
];

// 그 층을 정하는 결정이 아직이면 마을은 처음 모습 그대로다 (이야기 중 결재 결과 연출에 쓴다).
// waits: 이 결정들이 다 끝나야 pick()으로 바뀐다 — 강물은 폐수 결정 전에는 처음 그대로(배수구 쪽만 뿌옇다)
export const WORLD_START = { river: 'fake_clear', factory: 'normal', office: 'normal', partner: 'quiet', port: 'busy', square: 'neutral', news: 'none' };
export const WORLD_WAITS = {
  river: ['c1_water'], factory: ['c1_cut'], office: ['c1_cut'], partner: ['c1_accident'], port: ['c1_customer'],
  square: ['c1_cut', 'c1_water', 'c1_accident', 'c1_customer'], news: [],
};

// 3D 마을 안에 적힌 글씨 (팻말·현수막·쪽지·게시판·전광판). 그 변형이 켜져 있을 때만 보인다.
export const WORLD_SIGNS = {
  deadFish: '물고기가 죽어요',                // 강 남쪽 둑 손팻말 (river: polluted, polluted_oil)
  lab: '수소 제철 연구동 공사',              // 공사장 안내판 (factory: *_lab)
  labOwner: 'ML 연구소',
  staffNote: '인원 충원 요청',                // 직원 식당 게시판 쪽지 (office: overtime)
  safetyBoard: '안전 수칙',                   // 협력업체 정문 앞 새 게시판 (partner: safe)
  safetyRows: ['일하기 전 안전모 확인', '높은 곳은 혼자 일하지 않기', '위험하면 바로 멈추기'],
  protest: '책임 떠넘기지 마라',              // 협력업체 정문 현수막 (partner: protest)
  flyer: ['ML 제철은', '주민에게 답하라'],    // 광장 게시판 전단 (square: cold)
  news: {                                     // 광장 전광판 (news: none은 날씨 그림만)
    hydrogen: ['ML 제철,', '수소 제철 연구 시작'],
    river: ['해솔강 물 더러워져', '주민들 화났다'],
    accident: ['협력업체 사고,', '누구 책임?'],
    orders: ['ML 제철', '외국 주문 줄어'],
    // 2장 (world.js가 이 표로 전광판 그림을 만든다)
    green: ['ML 제철,', '수소 제철 공장 짓는다'],
    dust: ['굴뚝 먼지 벌금 내는', 'ML 제철'],
    robots: ['ML 제철, 로봇 들이고', '채용 멈춰'],
    breakdown: ['ML 제철', '가마 또 고장'],
    eaf: ['ML 제철, 전기로로', '탄소 절반'],
    clean: ['ML 제철', '굴뚝 먼지 확 줄었다'],
    hiring: ['ML 제철', '새 직원 50명 뽑아'],
    carbonpay: ['ML 제철,', '탄소값 내며 지금처럼'],
    // 3장
    bigad: ['\'탄소 없는 철\' 광고', '과장 논란'],
    shutall: ['석탄 가마 한꺼번에 꺼', '직원 800명 어디로'],
    cutpartners: ['ML 제철,', '협력업체 계약 끊어'],
    shutstep: ['석탄 가마 하나씩,', '직원은 새 공장으로'],
    report: ['약점까지 밝힌', 'ML 제철 ESG 보고서'],
    park: ['해솔강 생태공원', '문 열어'],
    partners: ['ML 제철, 협력업체와', '함께 탄소 줄인다'],
    shutlate: ['ML 제철, 석탄 가마', '2046년까지 그대로'],
    // 4장
    ratingfake: ['ESG 등급 꾸민', 'ML 제철, 들통'],
    import: ['굴뚝은 껐지만 쇳물은 외국에서', '탄소 떠넘기기 논란'],
    allin: ['공장 한꺼번에 바꿔', '2047년 탄소 0'],
    netzero: ['2050년 탄소 0 약속,', '해마다 숫자 공개'],
    lastcoal: ['ML 제철', '마지막 석탄 가마 꺼져'],
    outsource: ['ML 제철 새 공장,', '외국 업체가 맡는다'],
    school: ['해솔공고에', 'ML 제철 기술 교실'],
    greenbond: ['ML 제철', '녹색 채권 받았다'],
  },
};

// 장소에서 눈에 보이는 것 한 줄 — 보이는 사실만 (이유·교훈 없음). 사진대지 「내용」 칸과 ?walk&picks 걷기 이름표에 쓴다
export const SPOT_FACTS = {
  factory: { layer: 'factory', lines: {
    normal: '굴뚝에서 회색 연기가 나온다.',
    normal_lab: '공장 안쪽에 연구동 공사 크레인이 서 있다.',
    leaky: '공장 관에서 하얀 김이 샌다. 굴뚝 연기가 검다.',
    leaky_lab: '공장 관에서 김이 샌다. 안쪽에 연구동 공사 크레인이 서 있다.',
  } },
  office: { layer: 'office', lines: {
    normal: '직원들이 줄지어 퇴근한다.',
    overtime: '사무실 불이 다 켜져 있다. 식당 게시판에 쪽지가 붙어 있다.',
  } },
  partner: { layer: 'partner', lines: {
    safe: '정문 앞에 새 안전 게시판이 섰다.',
    quiet: '작업장은 전과 똑같이 돌아간다.',
    protest: '정문에 현수막이 걸렸다. 직원들이 모여 있다.',
  } },
  station: { layer: 'river', lines: {
    clear: '측정소 앞 물이 맑다. 오리가 떠 있다.',
    clear_oilspot: '측정소 앞 물이 맑다.',
    fake_clear: '측정소 앞 물이 맑다.',
    polluted: '측정소 앞 물이 탁하다.',
    polluted_oil: '측정소 앞 물이 탁하다.',
  } },
  drain: { layer: 'river', lines: {
    clear: '배수구 앞 물이 맑다. 건너편에 낚시꾼이 있다.',
    clear_oilspot: '배수구 아래에 기름 얼룩이 떠 있다.',
    fake_clear: '배수구 쪽 물이 뿌옇다.',
    polluted: '물이 탁하다. 건너편 둑에 팻말이 서 있다.',
    polluted_oil: '기름띠 사이로 죽은 물고기가 떠 있다.',
  } },
  port: { layer: 'port', lines: {
    busy: '수출선에 철판을 싣고 있다.',
    few_ships: '부두가 한산하다. 크레인 두 대가 멈춰 있다.',
  } },
  square: { layer: 'square', lines: {
    warm: '주민들이 작업복 입은 직원에게 인사한다.',
    neutral: '주민들은 제 갈 길을 간다.',
    cold: '게시판에 ML 제철을 비판하는 전단이 붙어 있다.',
  } },
};

// 1장 끝 둘러보기 "5년 동안 달라진 곳" — 학생이 걷지 않는다.
// (2026-12-06 사용자: "직접 이동하게 하지 말고, 바뀐 게 있으면 자동으로 카메라 시선 이동해서 ~부분엔 ~ 때문에 ~ 이렇게 바뀌었다.
//  확인 누르면 또 시선 이동해서 ~. 직접 이동 빼고")
// 2031 화면 다음에 마을을 2027년 처음 모습(WORLD_START)으로 돌려 두고, stops 순서대로 "처음과 달라진 곳"만 찾아간다.
// 한 곳마다: 카메라가 날아가고 → 그곳만 2031년 모습으로 바뀌고 → 쪽지에 장소 · 그렇게 만든 결정 · 바뀐 모습 → 「확인」 → 다음 곳.
//   layer  WORLD_LAYERS 층 · part  그 층에서 이 곳이 보는 부분(공장은 새는 관과 연구동을 따로 찾아간다) · shot  카메라 장면
//   change[부분]: text  2027년에서 무엇이 달라졌는지 · why  그렇게 만든 선택지의 표식(flags) — 그 표식을 단 선택지를 고른 팀이 쪽지에 나온다
//                 meter  여러 결정이 쌓인 막대(광장 = 신뢰): 그 막대를 같은 쪽으로 움직인 선택지가 나온다
// 처음 모습과 같은 부분은 찾아가지 않으므로 change에 없다. 쪽지 문장: "재무팀이 「수리비 줄이기」를 고르고, 대표가 「…」를 골라서" + text
export const TOUR = {
  title: '5년 동안 달라진 곳',      // 쪽지 머리
  ok: '확인',
  again: '다시 보기',                 // 흐름도에서 둘러보기를 한 번 더
  line: '{team}의 「{opt}」 결정',   // 쪽지에 그 모습을 만든 결정 한 줄씩 (명사로 끝낸다 — 2026-12-06 사용자)
  none: '5년이 지났지만, ENK 마을은 겉으로 보기에 2027년과 똑같다.',   // 달라진 곳이 하나도 없는 조합
  stops: [
    { id: 'office', layer: 'office', name: 'ML 본사', shot: () => 'office', change: {
      overtime: { why: ['hiring_frozen'], text: '밤늦게까지 사무실 불이 꺼지지 않는다. 식당 게시판에 "인원 충원 요청" 쪽지가 붙었다.' },
    } },
    { id: 'partner', layer: 'partner', name: '협력업체', shot: () => 'partner', change: {
      safe: { why: ['safety_open'], text: '정문 앞에 새 안전 게시판이 섰다. 직원들이 안전모를 고쳐 쓴다.' },
      protest: { why: ['blame_partner'], text: '정문에 "책임 떠넘기지 마라" 현수막이 걸렸다. 직원들이 정문 앞에 모였다.' },
    } },
    { id: 'factory', layer: 'factory', name: 'ENK 공장', shot: () => 'factory',
      part: (v) => (v.startsWith('leaky') ? 'leaky' : 'normal'),
      set: (cur, fin) => (fin.startsWith('leaky') ? 'leaky' : 'normal') + (cur.endsWith('_lab') ? '_lab' : ''),
      change: {
        leaky: { why: ['repair_skipped'], text: '낡은 관에서 하얀 김이 새기 시작했다. 굴뚝 연기도 검게 바뀌었다.' },
      } },
    { id: 'lab', layer: 'factory', name: '연구동 공사장', shot: () => 'lab',
      part: (v) => (v.endsWith('_lab') ? 'lab' : 'none'),
      set: (cur, fin) => cur.replace(/_lab$/, '') + (fin.endsWith('_lab') ? '_lab' : ''),
      change: {
        lab: { why: ['carbon_plan'], text: '공장 안쪽에서 수소로 철을 만드는 연구동 공사가 시작됐다. 큰 크레인이 섰다.' },
      } },
    { id: 'drain', layer: 'river', name: '해솔강 배수구', shot: () => 'river', change: {
      clear: { why: ['water_fixed'], text: '뿌옇던 배수구 물이 맑아졌다. 낚시꾼과 오리가 돌아왔다.' },
      clear_oilspot: { why: ['repair_skipped', 'water_fixed'], text: '배수구 아래에 기름 얼룩이 떴지만, 뿌옇던 물은 맑아졌다.' },
      polluted: { why: ['water_ignored'], text: '강물 전체가 탁해졌다. 건너편 둑에 "물고기가 죽어요" 팻말이 섰다.' },
      polluted_oil: { why: ['repair_skipped', 'water_ignored'], text: '기름띠가 떴고, 강물 전체가 탁해졌다. 죽은 물고기가 떠 있다.' },
    } },
    { id: 'port', layer: 'port', name: '출하 부두', shot: () => 'port', change: {
      few_ships: { why: ['customer_lost'], text: '부두가 한산해졌다. 크레인 두 대가 멈춰 섰다.' },
    } },
    { id: 'square', layer: 'square', name: 'ENK 마을 광장', shot: (v) => (v === 'cold' ? 'flyer' : 'square'), change: {
      warm: { meter: 'trust', text: 'ML 제철을 믿는 마음이 커졌다. 주민들이 작업복을 보면 먼저 인사한다.' },
      cold: { meter: 'trust', text: 'ML 제철을 믿는 마음이 줄었다. 광장 게시판에 ML 제철을 비판하는 전단이 붙었다.' },
    } },
    { id: 'news', layer: 'news', name: '광장 전광판', shot: () => 'news', change: {
      hydrogen: { why: ['carbon_plan'], text: '전광판에 "ML 제철, 수소 제철 연구 시작" 뉴스가 나온다.' },
      river: { why: ['water_ignored'], text: '전광판에 "해솔강 물 더러워져 주민들 화났다" 뉴스가 나온다.' },
      accident: { why: ['blame_partner'], text: '전광판에 "협력업체 사고, 누구 책임?" 뉴스가 나온다.' },
      orders: { why: ['customer_lost'], text: '전광판에 "ML 제철 외국 주문 줄어" 뉴스가 나온다.' },
    } },
  ],
};

// 1장 끝 사진대지 "5년 뒤 ENK 마을" — 둘러보기 다음, 흐름도 앞.
// 장소마다 2027년(처음 모습)·2031년 사진을 3D에서 찍어 나란히 두고, 아래에 보이는 사실(SPOT_FACTS 그대로)과
// 그 모습을 만든 결재(그 결정을 다르게 했으면 사진이 달라졌을 결정)를 붙인다. 이유·교훈 글은 쓰지 않는다.
// shot: 그 변형일 때 찍을 3D 장면 · meter: 결재 대신 그 막대를 보여 준다(여러 결정이 쌓인 결과)
export const RECAP = {
  title: '5년 뒤 ENK 마을',
  same: '그대로',            // 2027년과 같은 모습인 칸에 찍는 고무도장
  newsLabel: '전광판',
  places: [
    { id: 'factory', layer: 'factory', name: 'ENK 공장', fact: 'factory', shot: () => 'factory' },   // 연구동 크레인도 이 구도에 보인다
    { id: 'office', layer: 'office', name: 'ML 본사', fact: 'office', shot: () => 'office' },
    { id: 'drain', layer: 'river', name: '해솔강 배수구', fact: 'drain', shot: () => 'river' },
    { id: 'partner', layer: 'partner', name: '협력업체', fact: 'partner', shot: () => 'partner' },
    { id: 'port', layer: 'port', name: '출하 부두', fact: 'port', shot: () => 'port' },
    { id: 'square', layer: 'square', name: 'ENK 마을 광장', fact: 'square', shot: () => 'square', meter: 'trust', news: true },
  ],
};

// 결산 보고서 「앞으로 돌아올 일」: 이 장 표식 때문에 다음 장에 생기는 일 (중1 눈높이, 2장 story/ch2.js에 실제로 나온다)
export const AHEAD = [
  { when: (f) => f.has('repair_skipped'), text: '미뤄 둔 기계 수리비 100억 원이 2장에서 돌아온다' },
  { when: (f) => f.has('hiring_frozen'), text: '지친 직원들이 하나둘 회사를 떠난다' },
  { when: (f) => f.has('blame_partner'), text: '해솔정비가 다시 계약하지 않겠다고 한다' },
  { when: (f) => f.has('customer_lost'), text: '새 손님은 값을 깎아 달라고 한다. 해마다 20억 원을 덜 번다' },
  { when: (f) => f.has('carbon_plan'), text: '수소 연구비가 해마다 25억 원씩 나간다. 2035년에 수소 공장을 지을지 정한다' },
  { when: (f) => f.has('water_faked'), text: '검사하는 날만 깨끗한 강물. 누군가 몰래 재 볼지도 모른다' },
  { when: (f) => f.has('carbon_faked'), text: '외국 손님에게 보낸 좋은 숫자. 언젠가 다시 확인한다' },
];

// 2장 이후에 다시 돌아올 결과 — 개발용 목록 (실제 화면은 위 AHEAD와 story/ch2.js)
export const DELAYED = [
  { when: (f) => f.has('repair_skipped') && !f.has('safety_open'), chapter: 2, what: '밀린 보수 + 정리 안 된 안전 문제 → 큰 설비 사고' },
  { when: (f) => f.has('water_faked'),   chapter: 3, what: '환경단체가 하류 배수구 수질을 몰래 측정 → 언론 보도' },
  { when: (f) => f.has('carbon_faked'),  chapter: 3, what: '고객사 제3자 검증에서 숫자가 들통 → 계약 해지' },
  { when: (f) => f.has('carbon_plan'),   chapter: 2, what: '수소 설비로 완전히 바꿀지 큰 갈림길이 열림 (대표)' },
  { when: (f) => f.has('hiring_frozen'), chapter: 2, what: '지친 직원들의 이직이 늘어남 (인사팀)' },
  { when: (f) => f.has('blame_partner'), chapter: 2, what: '협력업체가 재계약을 거부' },
  { when: (f) => f.has('customer_lost'), chapter: 2, what: '새 고객은 찾았지만 값을 낮춰야 함 (재무팀)' },
];

// 지표 계산 (0~100으로 자름)
export function apply(state, effect) {
  const s = { ...state };
  for (const k of Object.keys(effect)) s[k] = Math.max(0, Math.min(100, s[k] + effect[k]));
  return s;
}

// 진짜 세상에서는 — 결산 보고서 다음 화면의 실제 사례 카드 (2026-12-20 사용자: "실제 사례를 보여주는 거 좋다")
// 이 장의 결재와 닮은 실제 일만, 널리 알려진 사실로. 숫자는 어림(넘게·쯤)으로 쓴다
// 2026-12-20 사용자: "결과보고서 이후 화면에 카드의 뒷면만 보이는 카드를 두고 클릭하면 그 실제사례가 보여지도록 만들고
//   실제사례를 보고 체크 버튼을 눌러 확인하는 절차를 거쳤으면 좋겠어"
//   → js/story.js showCases: 카드가 뒤집힌 채 놓이고, 누르면 뒤집혀 사례가 보인다. 「확인」 칸을 누르면 볼펜 체크.
//     장마다 카드를 다 확인해야 다음 장(4장은 마지막 결산) 단추가 나온다. 2~4장 카드는 그 장 파일의 CASES
export const CASES_UI = {
  button: '진짜 세상에서는',            // 결산 보고서 아래 단추 (이 화면으로)
  no: '진짜 세상에서는',                // 머리: "1장 진짜 세상에서는"
  title: '우리 결재와 닮은 실제 일',
  back: '실제 사례',                    // 카드 뒷면
  check: '확인',                        // 카드 앞면 아래 확인 칸
  report: '결산 보고서 다시 보기',
};
/** 5년마다 저장 (2026-12-24 사용자). {y} 저장한 해 · {n} 지워지는 결재 수 · {t} 저장한 시각 */
export const SAVE_UI = {
  save: '저장하기',
  done: '{y}년까지 저장했다',
  back: '저장한 곳으로',
  ask: '{y}년 끝으로 돌아갈까?',
  askFirst: '{y}년 처음으로 돌아갈까?',
  lose: '저장한 뒤에 고른 결재 {n}개가 지워진다.',
  loseNone: '저장한 뒤에 한 추천이 지워진다.',
  keep: '비밀 목표와 모은 지원금은 그대로다.',
  go: '돌아간다',
  stay: '계속한다',
  load: '저장한 곳부터 하기',
  when: ['{y}년까지 했다', '{t} 저장'],
};
export const CASES = [
  { pic: 'fake_car', k: '배출가스 숫자를 꾸민 자동차 회사', when: '2015년 · 독일 폭스바겐',
    v: '검사받을 때만 배출가스를 줄이는 프로그램을 차 1,100만 대에 몰래 넣었다. 들킨 뒤 벌금과 배상, 리콜에 40조 원 넘게 들었다.' },
  { pic: 'helmet_law', k: '일하다 사람이 숨지면 대표도 책임진다', when: '2022년 · 한국 중대재해처벌법',
    v: '안전 관리를 소홀히 해 일하던 사람이 숨지면 회사 대표도 처벌받을 수 있게 됐다. 협력업체 직원이 다쳐도, 그 일터를 실제로 관리한 회사가 책임을 진다.' },
  { pic: 'steel_ship', k: '철을 팔려면 탄소 숫자부터', when: '2023년 · 유럽연합 탄소국경조정제도',
    v: '유럽연합에 철을 파는 회사는 그 철을 만들며 나온 탄소 숫자를 내야 한다. 2026년부터는 그 탄소만큼 돈도 낸다.' },
];
