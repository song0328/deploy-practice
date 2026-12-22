// 「20년 회사」 2장 데이터 — 2031~2035 「큰 갈림길」
// (2026-12-10 사용자: "이름을 enk 제철로 바꿔 주고 2단계를 설계해 줘. 1단계가 끝날 때마다 회사의 결정으로 어떤 내용이 바뀌고
//  시작과 5년 이후의 자산의 변화, 회사 이미지 등 esg 요소를 넣은 보고서가 나와서 확인이 가능하면 좋겠어")
// 1장과 같은 틀: 결정 4개(재무 → 인사 → 환경 → 대표, 대표 앞에 환경·재무 추천), 결재 서류마다 「지금 회사 돈」.
// 1장에서 고른 것(flags)에 따라 상황 글·돈이 달라진다 — situation·won·cost·base는 글/숫자 대신 (f) => … 로 쓸 수 있다.
// 지표·돈 모델·마을 규칙(WORLD_LAYERS)·통장 규칙(CASH)은 story/ch1.js 것을 그대로 이어 쓴다.

export const CHAPTER = {
  id: 2,
  title: '2장 · 큰 갈림길',
  years: '2031–2035',
  from: 2031,
  closeYears: [2034, 2035],
  intro: '다시 다섯 해. 2030년대가 시작됐다. 낡은 기계, 지친 사람들, 더 엄해진 법. 이번에는 큰돈이 드는 결정이 기다린다.',
  outro: '2035년 겨울. 열 해가 지났다.',
  decisions: [
    {
      id: 'c2_furnace',
      role: 'fin',
      // 그 팀이 이 결재에서 먼저 볼 것 — 서류 「○○팀이 지킬 것」 칸 (2026-12-18 사용자: 부서 역할에 충실한 결재)
      keep: { fin: '새 가마는 큰돈이다. 빌린다면 이자까지 갚을 수 있을까' },
      doc: { title: '낡은 가마, 바꿀까 버틸까', date: '2031년 봄', place: ['ENK 공장', '쇳물 만드는 큰 가마 앞'], shot: 'factory' },
      from: { name: '박태수', who: '설비팀 부장', look: { skin: '#D9A97F', hair: '#3A332C', style: 'crop', hat: 'helmet', hatColor: '#F0F0EA', jacket: '#4E5966', shirt: '#4E5966', stripe: '#D9DDD8', brows: 'stern', mouth: 'down', lines: true } },
      situation: (f) => f.has('repair_skipped')
        ? '2026년에 미뤄 둔 기계 수리를 아직 못 했다. 지난겨울에는 낡은 관이 터져서 공장이 사흘 멈췄다. 쇳물 만드는 큰 가마도 30년이 넘어 여기저기 금이 갔다. 이번에는 어떻게 할까?'
        : '쇳물 만드는 큰 가마가 30년이 넘었다. 여기저기 금이 가서 고치거나 바꿔야 한다. 이번에는 어떻게 할까?',
      // 서류 전에 사람이 말로 (2026-12-22 사용자) — story 상황 · cash 회계 담당 돈 얘기(첫 줄 통장과 끝 줄 하려던 일은 화면이 붙인다) · end 마지막 한 줄
      talk: {
        story: [
          { who: 'from', say: [
            { when: 'repair_skipped', t: '2026년에 미뤄 둔 기계 수리를 아직 못 했어요. 지난겨울에는 낡은 관이 터져서 공장이 사흘 멈췄어요.' },
            '쇳물 만드는 큰 가마가 30년이 넘었어요. 여기저기 금이 가서 고치거나 바꿔야 해요.',
          ] },
        ],
        cash: [
          '큰 가마를 새것으로 바꾸면 200억 원, 고장 난 곳만 고치면 60억 원이에요.',
          { when: 'repair_skipped', t: '2026년에 미룬 수리비 100억 원도 이번에 같이 내야 해요.' },
          '그냥 두면 고장이 잦아져서 해마다 20억 원어치를 못 팔아요.',
        ],
        end: { who: 'from', t: '이번에는 어떻게 할지 재무팀이 정해 주세요.' },
      },
      money: {
        plan: { k: '빌린 돈 갚기', won: 80, what: '먼저 갚으면 이자가 1년에 4억 원 준다' },
        rows: [
          { k: '큰 가마', v: '새것으로 바꾸면 200억 원. 고장 난 곳만 고치면 60억 원' },
          { k: '미뤄 둔 수리비', v: '2026년에 미룬 100억 원도 이번에 같이 내야 한다', when: 'repair_skipped' },
          { k: '그냥 두면', v: '고장이 잦아져서 해마다 20억 원어치를 못 판다' },
        ],
      },
      options: [
        { id: 'a', label: '큰 가마를 새것으로 바꾼다', short: '새 가마', hint: '연료가 덜 들고 연기도 줄어든다',
          won: (f) => (f.has('repair_skipped') ? -300 : -200),
          cost: (f) => (f.has('repair_skipped') ? '새 가마 200억 원 + 밀린 수리비 100억 원' : '새 가마 200억 원'),
          asset: '새 가마', assetWon: 200,
          effect: { money: -10, env: +10, people: +5 }, flags: ['furnace_new'],
          result: '공장 한가운데에 새 가마가 섰다. 새던 관도 다 갈았다.' },
        { id: 'b', label: '고장 난 곳만 고친다', short: '고친 곳만', hint: '몇 년은 버틴다',
          won: (f) => (f.has('repair_skipped') ? -160 : -60),
          cost: (f) => (f.has('repair_skipped') ? '수리비 60억 원 + 밀린 수리비 100억 원' : '수리비 60억 원'),
          effect: { money: -5 }, flags: ['furnace_patch'],
          result: '금 간 곳을 메웠다. 당분간은 괜찮아 보인다.' },
        { id: 'c', label: '1년 더 그냥 쓴다', short: '그냥 쓰기', hint: '고장이 잦아진다',
          won: 0, cost: '지금은 0원. 그 뒤 해마다 20억 원어치를 못 판다',
          effect: { money: +5, env: -10, people: -5 }, flags: ['furnace_wait'],
          result: '가마는 그대로다. 관에서 김이 새는 날이 늘었다.' },
      ],
    },
    {
      id: 'c2_staff',
      role: 'hr',
      // 그 팀이 이 결재에서 먼저 볼 것 — 서류 「○○팀이 지킬 것」 칸 (2026-12-18 사용자: 부서 역할에 충실한 결재)
      keep: { hr: '남은 직원이 지쳐 쓰러지지 않고, 일할 사람이 모자라지 않게' },
      doc: { title: '일할 사람이 모자란다', date: '2032년 봄', place: ['ML 본사', '직원 식당 앞'], shot: 'office' },
      from: { name: '한미숙', who: '생산팀 반장', look: { skin: '#E3B590', hair: '#2A211B', style: 'bob', hat: 'helmet', hatColor: '#E2B33A', jacket: '#5C6670', shirt: '#5C6670', stripe: '#D9DDD8', brows: 'worried', mouth: 'flat' } },
      situation: (f) => f.has('hiring_frozen')
        ? '몇 년째 새 직원을 안 뽑았다. 지친 직원들이 하나둘 회사를 떠난다. 올해만 30명이 그만뒀다. 일할 사람을 어떻게 채울까?'
        : '오래 일한 직원들이 한꺼번에 은퇴한다. 올해만 30명이 나간다. 일할 사람을 어떻게 채울까?',
      // 서류 전에 사람이 말로 (2026-12-22 사용자) — story 상황 · cash 회계 담당 돈 얘기(첫 줄 통장과 끝 줄 하려던 일은 화면이 붙인다) · end 마지막 한 줄
      talk: {
        story: [
          { who: 'from', say: [
            { when: 'hiring_frozen', t: '몇 년째 새 직원을 안 뽑았어요. 지친 직원들이 하나둘 회사를 떠나요. 올해만 30명이 그만뒀어요.' },
            { when: '!hiring_frozen', t: '오래 일한 직원들이 한꺼번에 은퇴해요. 올해만 30명이 나가요.' },
            '일할 사람이 모자라요. 이대로는 공장이 못 버텨요.',
          ] },
        ],
        cash: [
          { when: 'blame_partner', t: '해솔정비가 다시 계약하지 않겠대요. 새 정비 회사를 찾느라 15억 원이 더 들어요.' },
          '로봇을 들이면 120억 원이에요. 대신 월급이 해마다 30억 원 줄어서 4년이면 본전이에요.',
        ],
        end: { who: 'hr', t: '일할 사람을 어떻게 채울지 인사팀이 정해 주세요.' },
      },
      money: {
        plan: { k: '직원 기숙사', won: 50, what: '멀리서 온 직원들이 사는 낡은 집 고치기' },
        since: '2031년 장사', sinceYears: [2031],
        base: (f) => (f.has('blame_partner') ? -15 : 0),
        rows: [
          { k: '협력업체', v: '해솔정비가 다시 계약하지 않겠다고 한다. 새 정비 회사를 찾느라 15억 원이 더 든다', when: 'blame_partner' },
          { k: '로봇', v: '120억 원. 대신 월급이 해마다 30억 원 줄어서 4년이면 본전이다' },
        ],
      },
      options: [
        { id: 'a', label: '새 직원 50명을 뽑아서 가르친다', short: '새 직원 뽑기', hint: '일이 손에 익기까지 1년 걸린다',
          won: -10, cost: '교육비 10억 원. 그 뒤 월급이 해마다 20억 원 늘어난다',
          effect: { money: -5, people: +15, trust: +5 }, flags: ['hire_more'],
          result: '새 작업복을 입은 직원 50명이 들어왔다. 식당이 다시 북적인다.' },
        { id: 'b', label: '로봇을 들이고 사람은 안 뽑는다', short: '로봇 들이기', hint: '남은 직원들은 일자리가 불안하다',
          won: -120, cost: '로봇 120억 원. 그 뒤 월급이 해마다 30억 원 줄어든다', asset: '로봇 설비',
          effect: { money: -5, people: -10 }, flags: ['robots'],
          result: '공장 안에 로봇 팔이 줄지어 섰다. 빈자리는 채우지 않았다.' },
        { id: 'c', label: '남은 직원들이 더 일한다', short: '야근 늘리기', hint: '사람들이 더 지친다',
          won: 0, cost: '지금은 0원. 야근 수당이 해마다 10억 원 든다',
          effect: { people: -15, trust: -5 }, flags: ['overtime_more'],
          result: '밤늦게까지 사무실과 공장 불이 켜져 있다.' },
      ],
    },
    {
      id: 'c2_dust',
      role: 'env',
      // 그 팀이 이 결재에서 먼저 볼 것 — 서류 「○○팀이 지킬 것」 칸 (2026-12-18 사용자: 부서 역할에 충실한 결재)
      keep: { env: '굴뚝 먼지는 ENK 마을 사람들이 마시는 공기다. 마을 공기를 지킨다' },
      doc: { title: '굴뚝 먼지 기준이 엄해졌다', date: '2033년 여름', place: ['ENK 공장', '굴뚝이 보이는 강가'], shot: 'factory' },
      from: { name: '정다은', who: '해솔초 학부모회장', look: { skin: '#EDC7A4', hair: '#4A3426', style: 'bun', jacket: '#8C5A6E', shirt: '#EFE6DA', brows: 'worried', mouth: 'down' } },
      situation: '"아이들이 기침을 해요." 나라에서 공장 굴뚝 먼지 기준을 더 엄하게 바꿨다. 지금 우리 굴뚝은 새 기준을 넘는다. 어떻게 할까?',
      // 서류 전에 사람이 말로 (2026-12-22 사용자) — story 상황 · cash 회계 담당 돈 얘기(첫 줄 통장과 끝 줄 하려던 일은 화면이 붙인다) · end 마지막 한 줄
      talk: {
        story: [
          { who: 'from', say: ['아이들이 기침을 해요. 공장 굴뚝 먼지 때문이 아닐까요?'] },
          { who: 'env', say: ['나라에서 굴뚝 먼지 기준을 더 엄하게 바꿨어요. 지금 우리 굴뚝은 새 기준을 넘어요.'] },
        ],
        cash: [
          '새 기준은 2034년부터예요. 못 지키면 해마다 벌금 15억 원을 내야 해요.',
          '먼지 거르는 장치는 가장 좋은 것이 180억 원, 기준만 맞추는 것이 70억 원이에요.',
          { when: 'furnace_new', t: '새 가마라서 먼지가 덜 나와요. 그래서 장치 값이 20~30억 원 싸져요.' },
        ],
        end: { who: 'env', t: '어떻게 할지 환경팀이 정해 주세요.' },
      },
      money: {
        plan: { k: '새 철판 개발', won: 50, what: '배를 만드는 두꺼운 철판 만들기' },
        since: '2032년 장사', sinceYears: [2032],
        rows: [
          { k: '새 기준', v: '2034년부터. 못 지키면 해마다 벌금 15억 원' },
          { k: '먼지 거르는 장치', v: '가장 좋은 것은 180억 원, 기준만 맞추는 것은 70억 원' },
          { k: '새 가마 덕분', v: '새 가마라서 먼지가 덜 나온다. 장치 값이 20~30억 원 싸진다', when: 'furnace_new' },
        ],
      },
      options: [
        { id: 'a', label: '가장 좋은 먼지 거르는 장치를 단다', short: '가장 좋은 장치', hint: '기준보다 훨씬 깨끗해진다',
          won: (f) => (f.has('furnace_new') ? -150 : -180), cost: (f) => (f.has('furnace_new') ? '장치 150억 원' : '장치 180억 원'), asset: '먼지 거르는 장치(가장 좋은 것)',
          effect: { money: -5, env: +15, trust: +5 }, flags: ['dust_best'],
          result: '굴뚝 위 연기가 거의 안 보인다. 광장 빨래가 하얗게 마른다.' },
        { id: 'b', label: '기준에 딱 맞는 장치만 단다', short: '기준만 맞추기', hint: '바람 부는 날엔 먼지가 날린다',
          won: (f) => (f.has('furnace_new') ? -50 : -70), cost: (f) => (f.has('furnace_new') ? '장치 50억 원' : '장치 70억 원'), asset: '먼지 거르는 장치',
          effect: { money: -3, env: +5 }, flags: ['dust_min'],
          result: '검사는 통과했다. 바람 부는 날엔 아직 먼지 냄새가 난다.' },
        { id: 'c', label: '벌금을 내고 지금처럼 돌린다', short: '벌금 내기', hint: '',
          won: 0, cost: '지금은 0원. 2034년부터 해마다 벌금 15억 원',
          effect: { env: -10, trust: -10 }, flags: ['dust_fine'],
          result: '굴뚝 연기는 그대로다. 학부모회가 시청 앞에 모였다.' },
      ],
    },
    {
      id: 'c2_steel',
      role: 'ceo',
      // 그 팀이 이 결재에서 먼저 볼 것 — 서류 「○○팀이 지킬 것」 칸 (2026-12-18 사용자: 부서 역할에 충실한 결재)
      keep: { ceo: '20년 뒤에도 우리 철을 사 줄까. 두 팀 추천과 통장을 같이 본다', env: '탄소를 가장 많이 줄이는 길을 대표에게 말한다', fin: '공장 짓는 돈과 빌릴 돈, 이자를 대표에게 말한다' },
      doc: { title: '철 만드는 방법을 바꿀까', date: '2034년 가을', place: ['ENK 공장', '연구동 공사장 앞'], shot: 'lab' },
      from: { name: '오세진', who: '정부 탄소 담당', look: { skin: '#E6BD98', hair: '#1D1915', style: 'short', glasses: true, jacket: '#2E3440', shirt: '#E9EEF2', tie: '#3C5A7A', brows: 'flat', mouth: 'flat' } },
      advisors: ['env', 'fin'],
      situation: (f) => (f.has('carbon_plan') ? '2029년부터 해 온 수소 연구가 거의 끝났다. ' : '')
        + '정부에서 연락이 왔다. "2035년부터 철을 만들 때 나오는 탄소에 값을 매깁니다." 지금처럼 만들면 해마다 탄소값 60억 원을 내야 한다. 철 만드는 방법을 바꿀까?',
      advisorPrompt: {
        env: '환경팀은 대표에게 무엇을 추천할까?',
        fin: '재무팀은 대표에게 무엇을 추천할까?',
      },
      // 서류 전에 사람이 말로 (2026-12-22 사용자) — story 상황 · cash 회계 담당 돈 얘기(첫 줄 통장과 끝 줄 하려던 일은 화면이 붙인다) · end 마지막 한 줄
      talk: {
        story: [
          { who: 'env', say: [{ when: 'carbon_plan', t: '2029년부터 해 온 수소 연구가 거의 끝났어요.' }] },
          { who: 'from', say: ['2035년부터 철을 만들 때 나오는 탄소에 값을 매깁니다.', '지금처럼 만들면 해마다 탄소값 60억 원을 내셔야 해요.'] },
        ],
        cash: [
          { when: 'carbon_plan', t: '그동안 연구해 둔 덕분에 수소 공장 값이 200억 원 싸요.' },
          '빌린 돈은 {debt}이에요. 이자만 1년에 {interest}씩 나가요.',
        ],
        end: { who: 'cash', t: '환경팀과 재무팀 추천을 보고, 대표님이 정해 주세요.' },
      },
      money: {
        plan: { k: '월급 올리기', won: 50, what: '물건값이 올라서 직원 월급을 조금 올려 주기' },
        since: '2033년 장사', sinceYears: [2033],
        rows: [
          { k: '탄소값', v: '지금 방식 그대로면 2035년부터 해마다 60억 원' },
          { k: '수소 연구', v: '그동안 연구해 둔 덕분에 수소 공장 값이 200억 원 싸다', when: 'carbon_plan' },
        ],
      },
      briefs: {
        env: {
          title: '탄소를 줄이는 길',
          talk: [
            '탄소를 줄이는 길은 두 가지예요.',
            '수소로 철을 만들면 탄소가 거의 안 나와요. 대신 공장을 새로 지어야 해요.',
            '전기로는 고철을 녹여 철을 만들어요. 탄소가 절반으로 줄어요.',
            '지금 그대로면 탄소가 그대로 나와요. ENK 마을 공기도 그대로고요.',
            { when: 'carbon_faked', t: '2029년에 보낸 숫자는 좋게 꾸민 숫자였어요. 수소로 바꾸면 그 숫자가 진짜가 돼요.' },
            { when: 'carbon_plan', t: '5년 동안 연구해 둬서 바로 공장을 지을 수 있어요.' },
            { when: 'water_faked', t: '해솔강은 아직도 검사하는 날만 깨끗해요.' },
          ],
          rows: [
            { k: '수소로 철 만들기', v: '탄소가 거의 안 나온다. 공장을 새로 지어야 한다' },
            { k: '전기로', v: '고철을 녹여 철을 만든다. 탄소가 절반으로 준다' },
            { k: '지금 그대로', v: '탄소가 그대로 나온다. ENK 마을 공기도 그대로다' },
            { k: '2029년에 보낸 숫자', v: '좋게 꾸민 숫자였다. 수소로 바꾸면 그 숫자가 진짜가 된다', when: 'carbon_faked' },
            { k: '수소 연구', v: '5년 동안 연구해서 바로 공장을 지을 수 있다', when: 'carbon_plan' },
            { k: '해솔강', v: '아직도 검사하는 날만 깨끗하다', when: 'water_faked' },
          ],
        },
        fin: {
          title: '큰 공장을 지을 돈',
          talk: [
            { t: '지금 회사 통장에는 {cash}이 있어요. 1년에 남는 돈은 {yearly}쯤이에요.', bar: 'cash' },
            '빌린 돈은 {debt}이에요.',
            { when: '!carbon_plan', t: '수소 공장은 나라 지원금을 빼고도 600억 원이에요.' },
            { when: 'carbon_plan', t: '수소 공장은 원래 600억 원인데, 연구해 둔 덕분에 400억 원이에요.' },
            '탄소값을 안 내고 외국 손님이 웃돈을 줘도, 그 돈이 돌아오려면 15년쯤 걸려요.',
            '전기로로 절반만 바꾸면 300억 원이에요. 탄소값이 해마다 30억 원으로 줄어서 10년이면 본전이에요.',
            '그대로 두면 지금은 0원이에요. 하지만 해마다 60억 원씩, 10년이면 600억 원이에요.',
          ],
          rows: [
            { k: '지금 회사 통장', cash: true },
            { k: '1년에 남는 돈', yearly: true },
            { k: '지금 빌린 돈', debt: true },
            { k: '수소 공장', v: '600억 원 (나라 지원금을 빼고). 연구해 둔 덕분에 400억 원', },
            { k: '돈이 돌아오는 때', v: '탄소값을 안 내고, 외국 손님이 웃돈을 준다. 그래도 15년쯤 걸린다' },
            { k: '전기로 절반', v: '300억 원. 탄소값이 해마다 30억 원으로 준다. 10년이면 본전' },
            { k: '그대로 두면', v: '지금은 0원. 해마다 60억 원씩, 10년이면 600억 원' },
          ],
        },
      },
      options: [
        { id: 'a', label: '수소로 철 만드는 공장을 짓는다', short: '수소 공장', hint: '탄소가 거의 안 나온다',
          won: (f) => (f.has('carbon_plan') ? -400 : -600),
          cost: (f) => (f.has('carbon_plan') ? '공장 400억 원 (연구 덕분에 200억 원 덜 든다)' : '공장 600억 원 (나라 지원금을 빼고)'),
          asset: '수소 제철 공장',
          effect: { money: -10, env: +20, trust: +10 }, flags: ['hydrogen_build'],
          result: '공장 안쪽에 수소 제철 공장 공사가 시작됐다. 큰 크레인이 다시 섰다.' },
        { id: 'b', label: '전기로를 들여 절반만 바꾼다', short: '전기로 절반', hint: '탄소가 절반으로 준다',
          won: -300, cost: '전기로 300억 원. 그 뒤 탄소값 해마다 30억 원', asset: '전기로',
          effect: { money: -5, env: +10, trust: +5 }, flags: ['eaf_half'],
          result: '공장 한쪽에 고철을 녹이는 전기로가 들어섰다.' },
        { id: 'c', label: '지금처럼 만들고 탄소값을 낸다', short: '탄소값 내기', hint: '',
          won: 0, cost: '지금은 0원. 2035년부터 해마다 60억 원',
          effect: { money: -5, env: -5, trust: -5 }, flags: ['carbon_pay'],
          result: '공장은 그대로 돌아간다. 재무팀 달력에 "탄소값 내는 날"이 생겼다.' },
      ],
    },
  ],
};

// 2장 마을: 1장 끝 모습에서 시작한다. 광장(신뢰)만 2장 결재가 다 끝난 뒤 바뀐다 — 나머지는 표식이 생기는 대로
export const WORLD_WAITS = { square: ['c2_furnace', 'c2_staff', 'c2_dust', 'c2_steel'] };

// 2장 끝 둘러보기 "5년 동안 달라진 곳" — 2030년 모습(1장 끝)과 달라진 곳만 (틀은 ch1.js TOUR 설명 그대로)
export const TOUR = {
  title: '5년 동안 달라진 곳',
  ok: '확인',
  again: '다시 보기',
  line: '{team}의 「{opt}」 결정',
  none: '5년이 지났지만, ENK 마을은 겉으로 보기에 2030년과 똑같다.',
  stops: [
    { id: 'office', layer: 'office', name: 'ML 본사', shot: () => 'office', change: {
      overtime: { why: ['overtime_more'], text: '밤늦게까지 사무실 불이 꺼지지 않는다. 식당 게시판에 "인원 충원 요청" 쪽지가 붙었다.' },
      normal: { why: ['hire_more', 'robots'], text: '밤늦게까지 켜져 있던 사무실 불이 꺼졌다. 직원들이 제때 퇴근한다.' },
    } },
    { id: 'factory', layer: 'factory', name: 'ENK 공장', shot: () => 'factory',
      part: (v) => (v.startsWith('leaky') ? 'leaky' : 'normal'),
      set: (cur, fin) => (fin.startsWith('leaky') ? 'leaky' : 'normal') + (cur.endsWith('_lab') ? '_lab' : ''),
      change: {
        leaky: { why: ['furnace_wait', 'dust_fine'], text: '관에서 하얀 김이 새고, 굴뚝 연기가 검어졌다.' },
        normal: { why: ['furnace_new', 'furnace_patch', 'dust_best', 'dust_min'], text: '새던 관을 고쳐서 김이 멈췄다. 굴뚝 연기도 옅어졌다.' },
      } },
    { id: 'lab', layer: 'factory', name: '연구동 공사장', shot: () => 'lab',
      part: (v) => (v.endsWith('_lab') ? 'lab' : 'none'),
      set: (cur, fin) => cur.replace(/_lab$/, '') + (fin.endsWith('_lab') ? '_lab' : ''),
      change: {
        lab: { why: ['hydrogen_build'], text: '공장 안쪽에서 수소 제철 공장 공사가 시작됐다. 큰 크레인이 섰다.' },
        none: { why: ['eaf_half', 'carbon_pay'], text: '연구동 공사장이 정리됐다. 수소 공장은 짓지 않기로 했다.' },
      } },
    { id: 'port', layer: 'port', name: '출하 부두', shot: () => 'port', change: {
      busy: { why: ['hydrogen_build'], text: '수소로 만든 철을 사려는 배가 다시 들어온다.' },
    } },
    { id: 'square', layer: 'square', name: 'ENK 마을 광장', shot: (v) => (v === 'cold' ? 'flyer' : 'square'), change: {
      warm: { meter: 'trust', text: 'ML 제철을 믿는 마음이 커졌다. 주민들이 작업복을 보면 먼저 인사한다.' },
      neutral: { meter: 'trust', text: '주민들의 마음이 예전 같지 않다. 반기지도, 미워하지도 않는다.' },
      cold: { meter: 'trust', text: 'ML 제철을 믿는 마음이 줄었다. 광장 게시판에 ML 제철을 비판하는 전단이 붙었다.' },
    } },
    { id: 'news', layer: 'news', name: '광장 전광판', shot: () => 'news', change: {
      green: { why: ['hydrogen_build'], text: '전광판에 "ML 제철, 수소 제철 공장 짓는다" 뉴스가 나온다.' },
      dust: { why: ['dust_fine'], text: '전광판에 "굴뚝 먼지 벌금 내는 ML 제철" 뉴스가 나온다.' },
      robots: { why: ['robots'], text: '전광판에 "ML 제철, 로봇 들이고 채용 멈춰" 뉴스가 나온다.' },
      breakdown: { why: ['furnace_wait'], text: '전광판에 "ML 제철 가마 또 고장" 뉴스가 나온다.' },
      eaf: { why: ['eaf_half'], text: '전광판에 "ML 제철, 전기로로 탄소 절반" 뉴스가 나온다.' },
      clean: { why: ['dust_best'], text: '전광판에 "ML 제철 굴뚝 먼지 확 줄었다" 뉴스가 나온다.' },
      hiring: { why: ['hire_more'], text: '전광판에 "ML 제철 새 직원 50명 뽑아" 뉴스가 나온다.' },
      carbonpay: { why: ['carbon_pay'], text: '전광판에 "ML 제철, 탄소값 내며 지금처럼" 뉴스가 나온다.' },
      none: { why: [], text: '전광판에서 ML 제철 소식이 사라졌다. 날씨 예보만 나온다.' },
    } },
  ],
};

// 2장 끝 사진대지 "10년 뒤 ENK 마을" — 2030 → 2035 (틀은 ch1.js RECAP 그대로)
export const RECAP = {
  title: '10년 뒤 ENK 마을',
  same: '그대로',
  newsLabel: '전광판',
  places: [
    { id: 'factory', layer: 'factory', name: 'ENK 공장', fact: 'factory', shot: () => 'factory' },
    { id: 'office', layer: 'office', name: 'ML 본사', fact: 'office', shot: () => 'office' },
    { id: 'drain', layer: 'river', name: '해솔강 배수구', fact: 'drain', shot: () => 'river' },
    { id: 'partner', layer: 'partner', name: '협력업체', fact: 'partner', shot: () => 'partner' },
    { id: 'port', layer: 'port', name: '출하 부두', fact: 'port', shot: () => 'port' },
    { id: 'square', layer: 'square', name: 'ENK 마을 광장', fact: 'square', shot: () => 'square', meter: 'trust', news: true },
  ],
};

// 결산 보고서 「앞으로 돌아올 일」 (3장은 아직 없다 — 지금은 보고서에만)
export const AHEAD = [
  { when: (f) => f.has('carbon_pay'), text: '2035년부터 탄소값이 해마다 60억 원씩 나간다' },
  { when: (f) => f.has('eaf_half'), text: '탄소값이 해마다 30억 원씩 나간다. 나머지 절반은 언젠가 바꿔야 한다' },
  { when: (f) => f.has('hydrogen_build'), text: '수소 공장이 다 지어지면 탄소값을 안 낸다. 그때까지 늘어난 빚을 갚아야 한다' },
  { when: (f) => f.has('furnace_wait'), text: '낡은 가마 고장이 계속된다. 해마다 20억 원어치를 못 판다' },
  { when: (f) => f.has('dust_fine'), text: '해마다 굴뚝 먼지 벌금 15억 원을 낸다' },
  { when: (f) => f.has('robots'), text: '로봇 덕분에 해마다 월급 30억 원을 아낀다. 직원 수는 줄었다' },
  { when: (f) => f.has('water_faked'), text: '검사하는 날만 깨끗한 강물. 환경단체가 몰래 재 보려 한다' },
  { when: (f) => f.has('carbon_faked') && !f.has('hydrogen_build'), text: '외국 손님이 2029년 숫자를 다시 확인하겠다고 한다' },
];

// 진짜 세상에서는 — 결산 보고서 맨 아래 실제 사례 카드 (2026-12-20 사용자: "실제 사례를 보여주는 거 좋다")
export const CASES = [
  { pic: 'winter_plant', k: '먼지가 심한 겨울엔 석탄을 덜 땐다', when: '2019년부터 · 한국 미세먼지 계절관리제',
    v: '해마다 12월부터 3월까지 석탄 발전소 일부를 멈추거나 덜 돌리고, 먼지를 많이 내는 공장을 더 엄하게 살핀다.' },
  { pic: 'hydrogen_steel', k: '석탄 대신 수소로 만든 철', when: '2021년 · 스웨덴 하이브리트',
    v: '스웨덴의 철강·광산·전기 회사들이 함께 석탄 없이 수소로 만든 철을 처음 내놓았고, 자동차 회사 볼보가 이 철로 차를 만들었다. 한국의 포스코도 수소로 철을 만드는 기술을 개발하고 있다.' },
];
