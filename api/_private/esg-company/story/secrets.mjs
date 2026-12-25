// 「20년 회사」 팀마다 비밀 목표 (2026-12-21 사용자: "시작할 때 팀은 그 팀만의 비밀 목표를 보여 준다.
//  5년의 결과보고서에서 각 팀의 결과보고도 보여 주며 팀의 비밀 목표를 얼마나 이루는지도 보여 줬으면 좋겠어")
//  2026-12-05에는 비밀 목표를 빼고 공개된 팀 목표 하나로 정했었다. 지금은 둘 다 쓴다:
//   팀 목표(ch1.js TEAM_GOAL) = 네 팀이 함께 · 비밀 목표 = 팀마다 따로, 시작할 때 셋 가운데 하나를 뽑는다(판마다 다르다).
//  · 5년마다 센다. test(c) → { p: 0~1 얼마나 이뤘나, now: 이번 5년에 실제로 어땠나(그 팀만 본다) }
//  · 화면에는 달성률(%)만 모두에게 보이고, 목표 글은 봉투를 누르고 있는 동안만 보인다. 마지막 결산에서 다 공개한다.
//  · 20년 점수(ch4.js SCORE)에는 넣지 않는다 — 어떤 목표를 뽑았느냐로 회사 점수가 갈리면 안 된다.
//  c = { s0, s: 5년 전·지금 막대, borrowed: 5년 동안 새로 빌린 돈, cash: 통장, yearly: 보통 해에 남는 돈,
//        up(k), down(k): 이번 5년 결재 넷 가운데 그 막대가 ▲·▼인 것의 수, won(n): "382억 원" }
//  목표 숫자는 세 길과 무작위 4천 판으로 재서 정했다(tools/stats). 결재 숫자를 바꾸면 다시 잴 것.
const clamp = (x) => Math.max(0, Math.min(1, x));
const NAME = { money: '돈', env: '환경', people: '사람', trust: '신뢰' };
/** 그 막대가 ▼인 결재가 없으면 다 이룬 것, 하나면 절반, 둘이면 0 */
const noDown = (k) => (c) => { const n = c.down(k); return { p: 1 - n / 2, now: n ? `${NAME[k]} ▼ 결재가 ${n}번 나왔다` : `${NAME[k]} ▼ 결재가 없었다` }; };
/** 그 막대를 5년 전보다 n 넘게 올리기. 90을 넘기면 이룬 것 */
const climb = (k, n) => (c) => ({ p: c.s[k] >= 90 ? 1 : (c.s[k] - c.s0[k]) / n, now: `${NAME[k]} 막대 ${c.s0[k]} → ${c.s[k]}` });

export const GOALS = {
  ceo: [
    { k: '한 번도 잃지 않는 믿음', text: '신뢰 ▼ 결재가 한 번도 나오지 않게 한다', test: noDown('trust') },
    { k: '기울지 않는 배', text: '5년이 끝날 때 네 막대가 모두 40 이상이게 한다',
      test: (c) => { const low = Object.keys(NAME).sort((a, b) => c.s[a] - c.s[b])[0]; return { p: c.s[low] / 40, now: `가장 낮은 막대는 ${NAME[low]} ${c.s[low]}` }; } },
    { k: '함께 오르는 계단', text: '네 막대 가운데 세 개 이상을 5년 전보다 올린다. 90을 넘긴 막대는 오른 것으로 친다',
      test: (c) => { const n = Object.keys(NAME).filter((k) => c.s[k] >= 90 || c.s[k] > c.s0[k]).length; return { p: n / 3, now: `오른 막대 ${n}개` }; } },
  ],
  env: [
    { k: '맑은 하늘 두 번', text: '환경 ▲ 결재가 5년마다 두 번 이상 나오게 한다', test: (c) => ({ p: c.up('env') / 2, now: `환경 ▲ 결재가 ${c.up('env')}번 나왔다` }) },
    { k: '더럽히지 않기', text: '환경 ▼ 결재가 한 번도 나오지 않게 한다', test: noDown('env') },
    { k: '초록 계단', text: '환경 막대를 5년마다 15 이상 올린다. 90을 넘기면 성공이다', test: climb('env', 15) },
  ],
  hr: [
    { k: '우는 사람 없이', text: '사람 ▼ 결재가 한 번도 나오지 않게 한다', test: noDown('people') },
    { k: '사람 계단', text: '사람 막대를 5년마다 10 이상 올린다. 90을 넘기면 성공이다', test: climb('people', 10) },
    { k: '사람이 먼저', text: '5년이 끝날 때 사람 막대를 50 이상으로, 네 막대 가운데 2등 안에 들게 한다',
      test: (c) => { const r = 1 + Object.keys(NAME).filter((k) => c.s[k] > c.s.people).length; return { p: (r <= 2 ? 1 : r === 3 ? 0.5 : 0) * Math.min(1, c.s.people / 50), now: `사람 막대 ${c.s.people}, 네 막대 가운데 ${r}등` }; } },
  ],
  fin: [
    { k: '빚 문지기', text: '5년 동안 새로 빌리는 돈을 250억 원 안으로 막는다', test: (c) => ({ p: 1 - (c.borrowed - 250) / 400, now: c.borrowed ? `새로 빌린 돈 ${c.won(c.borrowed)}` : '새로 빌린 돈이 없다' }) },
    { k: '든든한 금고', text: '5년이 끝날 때 통장에 400억 원 이상 남긴다', test: (c) => ({ p: (c.cash - 300) / 100, now: `통장에 ${c.won(c.cash)} 남았다` }) },
    { k: '해마다 버는 회사', text: '보통 해에 50억 원 이상 남는 회사로 만든다', test: (c) => ({ p: c.yearly / 50, now: `보통 해에 ${c.won(c.yearly)} 남는다` }) },
  ],
};
/** 이룬 정도(0~100). 다 이루기 전에는 100으로 올려 적지 않는다 */
export const pctOf = (p) => (p >= 1 ? 100 : Math.min(99, Math.round(clamp(p) * 100)));

export const SECRET_UI = {
  title: '팀마다 비밀 목표가 하나씩 있다',
  how: '한 팀씩 태블릿을 들고, 우리 팀 봉투를 꾹 누른다. 손을 떼면 닫힌다.',
  rule: '다른 팀에게는 말하지 않는다. 5년마다 이룬 팀이 많으면 정부 지원금을 받는다.',
  hold: '꾹 눌러 보기',
  seen: '봤다',
  only: '{team}만 보세요',
  name: '비밀 목표',
  peek: '비밀 목표 보기',
  report: '팀별 결과보고',
  now: '이번 5년',
  reveal: '비밀 목표 공개',
  avg: '20년',
  // 마지막 결산: 5년마다 이룬 정도 네 번의 평균으로
  verdicts: [{ min: 90, k: '이뤘다', c: 'yes' }, { min: 60, k: '거의 이뤘다', c: 'near' }, { min: 0, k: '못 이뤘다', c: 'no' }],
};
