// 「20년 회사」 3장 데이터 — 2037~2041 「돌아오는 것들」
// (2026-12-12 사용자: "이런 딜레마에서 무리하게 esg로 가는 길이 꼭 정답은 아니라는 느낌의 문제들도 있으면 좋겠고
//  결국은 esg로 가야 맞는 거긴 하니까 그런 결론으로 학생들이 납득 가능하게 가도록 만들어 줘. 3단계 해 줘")
// 이 장이 하는 일 두 가지
//  ① ESG처럼 보이는 길이 늘 맞지는 않다 — 결정마다 '가장 ESG 같아 보이는 선택지'에 함정이 하나씩 있다
//     · 광고: "탄소 없는 철" 큰 광고는 ESG처럼 보이지만 과장(그린워싱)이다 → 솔직한 보고서가 낫다
//     · 협력업체: 기준 못 맞추는 작은 회사를 끊으면 E 숫자는 가장 빨리 맞지만 S(일자리)가 무너진다 → 같이 바꾸기
//     · 생태공원: 통장 형편보다 큰 기부는 빚과 월급 동결로 돌아온다 → 해마다 조금씩
//     · 석탄 가마: 한꺼번에 끄면 E는 가장 좋지만 직원 800명이 갈 곳이 없다 → 하나씩, 직원과 같이
//     가장 좋은 선택지가 늘 같은 자리(가·나·다)에 오지 않게 섞었다.
//  ② 그래도 결국 ESG가 맞다 — 1·2장에서 해 둔 ESG가 이 장부터 돈으로 돌아오고(웃돈·덜 내는 탄소값·손에 익은 직원),
//     미뤄 둔 길에는 비용이 한꺼번에 온다(오른 탄소값·끊긴 주문·그만두는 직원). 숫자는 story/ch1.js CASH.flows.
//     결산 보고서에는 「다른 길을 갔다면」(COMPARE)으로 같은 15년을 세 길로 다시 계산해 나란히 보여 준다.
// 틀은 ch2.js와 같다: situation·won·cost·base는 (f) => … 로 쓸 수 있다.

const faked = (f) => f.has('water_faked') || f.has('carbon_faked');
/** 석탄 가마를 바꾸는 값: 수소 공장이 있으면 가장 싸고, 전기로가 절반이면 그다음, 아무것도 없으면 가장 비싸다 */
const shutCost = (f, h, e, n) => (f.has('hydrogen_build') ? h : f.has('eaf_half') ? e : n);

export const CHAPTER = {
  id: 3,
  title: '3장 · 돌아오는 것들',
  years: '2037–2041',
  from: 2037,
  closeYears: [2040, 2041],
  intro: '2037년. 열 해 전에 한 결정들이 이제 돌아온다. 좋은 일도, 나쁜 일도. 그리고 이번에는 착해 보이는 길이 늘 맞는 길은 아니다.',
  outro: '2041년 겨울. 열다섯 해가 지났다.',
  decisions: [
    {
      id: 'c3_ad',
      role: 'env',
      // 그 팀이 이 결재에서 먼저 볼 것 — 서류 「○○팀이 지킬 것」 칸 (2026-12-18 사용자: 부서 역할에 충실한 결재)
      keep: { env: '환경 숫자를 가장 잘 아는 팀은 환경팀이다. 그 숫자를 세상에 어떻게 보일까' },
      doc: { title: 'ESG 성적, 어떻게 알릴까', date: '2037년 봄', place: ['ENK 마을 광장', '광장 전광판 앞'], shot: 'news' },
      from: { name: '윤가람', who: '광고 회사 팀장', look: { skin: '#EBC6A0', hair: '#5A3A28', style: 'perm', jacket: '#B8463A', shirt: '#F4EFE6', brows: 'flat', mouth: 'smile' } },
      situation: (f) => '외국 손님과 투자자들이 회사마다 ESG 성적을 따지기 시작했다. 광고 회사 팀장이 찾아왔다. "\'탄소 없는 철, ML 제철\' 광고를 크게 하면 주문이 확 늘 거예요." '
        + (f.has('hydrogen_build') ? '그런데 우리 철은 아직 절반 넘게 석탄 가마에서 나온다. ' : '그런데 우리 공장은 아직 석탄으로 철을 만든다. ')
        + '어떻게 알릴까?',
      // 서류 전에 사람이 말로 (2026-12-22 사용자) — story 상황 · cash 회계 담당 돈 얘기(첫 줄 통장과 끝 줄 하려던 일은 화면이 붙인다) · end 마지막 한 줄
      talk: {
        story: [
          { who: 'from', say: ['요즘 외국 손님과 투자자들이 회사마다 ESG 성적을 따져요.', '「탄소 없는 철, ML 제철」 광고를 크게 하면 주문이 확 늘 거예요.'] },
          { who: 'env', say: [
            { when: 'hydrogen_build', t: '그런데 우리 철은 아직 절반 넘게 석탄 가마에서 나와요.' },
            { when: '!hydrogen_build', t: '그런데 우리 공장은 아직 석탄으로 철을 만들어요.' },
          ] },
        ],
        cash: [
          '큰 광고는 40억 원이에요. 광고 회사 말로는 첫해에 주문이 늘어 30억 원을 더 번대요.',
          '외국 손님은 ESG 자료를 안 내는 회사와는 거래를 줄이겠대요.',
          { when: 'water_faked', t: '2028년 강물 검사는 꾸민 숫자예요. 솔직하게 쓰면 벌금 50억 원을 내야 해요.' },
          { when: 'carbon_faked', t: '2030년에 보낸 탄소 숫자도 좋게 꾸민 거예요. 솔직하게 쓰면 그것도 밝혀야 해요.' },
        ],
        end: { who: 'env', t: '우리 회사를 어떻게 알릴지 환경팀이 정해 주세요.' },
      },
      money: {
        plan: { k: '새 철판 연구소', won: 100, what: '전기차에 쓰는 가볍고 단단한 철판을 연구할 곳' },
        rows: [
          { k: '광고 회사 말', v: '큰 광고 40억 원. 첫해 주문이 늘어 30억 원을 더 번다' },
          { k: '외국 손님', v: 'ESG 자료를 안 내는 회사와는 거래를 줄이겠다고 한다' },
          { k: '예전 강물 숫자', v: '2028년 강물 검사는 꾸민 숫자다. 솔직하게 쓰면 벌금 50억 원을 내야 한다', when: 'water_faked' },
          { k: '예전 탄소 숫자', v: '2030년에 보낸 탄소 숫자는 좋게 꾸민 것이다. 솔직하게 쓰면 그것도 밝혀야 한다', when: 'carbon_faked' },
        ],
      },
      options: [
        { id: 'a', label: '"탄소 없는 철" 광고를 크게 한다', short: '큰 광고', hint: '처음 한 해는 주문이 는다',
          won: -40, cost: '광고비 40억 원. 첫해 30억 원 더 번다',
          effect: { money: +5, trust: -15 }, flags: ['green_ad', 'greenwash'],
          result: '광고가 온 나라에 나왔다. 1년 뒤, 환경단체가 "광고와 숫자가 다르다"고 발표했다.' },
        { id: 'b', label: '한 일과 못 한 일을 다 적은 ESG 보고서를 낸다', short: '솔직한 보고서', hint: '우리 약점도 다 드러난다',
          won: (f) => (faked(f) ? -60 : -10),
          cost: (f) => (faked(f) ? '보고서 10억 원 + 꾸민 숫자를 밝히고 낸 벌금 50억 원' : '보고서 만드는 데 10억 원'),
          effect: { env: +5, trust: +15 }, flags: ['honest_report'],
          result: '보고서에 "아직 못 한 일" 쪽이 더 길었다. 외국 손님이 "이 회사 숫자는 믿을 수 있다"고 답장을 보냈다.' },
        { id: 'c', label: '아무것도 하지 않는다', short: '가만히 있기', hint: '',
          won: 0, cost: '지금은 0원. ESG 자료가 없어 해마다 15억 원어치 주문이 준다',
          effect: { money: -5, trust: -5 }, flags: ['no_report'],
          result: '광고도 보고서도 없다. 외국 손님의 메일에 답하지 못했다.' },
      ],
    },
    {
      id: 'c3_supplier',
      role: 'hr',
      // 그 팀이 이 결재에서 먼저 볼 것 — 서류 「○○팀이 지킬 것」 칸 (2026-12-18 사용자: 부서 역할에 충실한 결재)
      keep: { hr: '협력업체 직원도 우리 공장에서 같이 일하는 사람이다. 그 일자리도 본다' },
      doc: { title: '협력업체도 탄소를 줄이라는데', date: '2038년 봄', place: ['협력업체', '해솔정비 정문 앞'], shot: 'partner' },
      from: { name: '마르타 쇤', who: '외국 자동차 회사 구매 담당', look: { skin: '#F1D3BC', hair: '#C9A15E', style: 'bob', glasses: true, jacket: '#3D4A5C', shirt: '#F2F0EA', brows: 'flat', mouth: 'flat' } },
      situation: (f) => '가장 큰 외국 손님이 새 규칙을 보냈다. "2041년까지 협력업체까지 모두 탄소를 줄이세요. 못 하면 주문을 줄입니다." '
        + 'ENK 마을의 작은 협력업체 20곳, 직원 600명은 그럴 돈이 없다. '
        + (f.has('blame_partner') ? '해솔정비와는 사고 뒤로 아직 사이가 나쁘다. ' : f.has('safety_open') ? '해솔정비와는 안전 규칙을 같이 고친 뒤로 사이가 좋다. ' : '')
        + '어떻게 할까?',
      // 서류 전에 사람이 말로 (2026-12-22 사용자) — story 상황 · cash 회계 담당 돈 얘기(첫 줄 통장과 끝 줄 하려던 일은 화면이 붙인다) · end 마지막 한 줄
      talk: {
        story: [
          { who: 'from', say: ['2041년까지 협력업체까지 모두 탄소를 줄이세요.', '못 하면 주문을 줄이겠습니다.'] },
          { who: 'hr', say: [
            'ENK 마을의 작은 협력업체 20곳, 직원 600명은 그럴 돈이 없어요.',
            { when: 'blame_partner', t: '해솔정비와는 사고 뒤로 아직 사이가 나빠요.' },
            { when: 'safety_open', t: '해솔정비와는 안전 규칙을 같이 고친 뒤로 사이가 좋아요.' },
          ] },
        ],
        cash: [
          '이 손님 주문은 1년에 900억 원이에요. 못 맞추면 2039년부터 해마다 40억 원어치가 줄어요.',
        ],
        end: { who: 'hr', t: '어떻게 할지 인사팀이 정해 주세요.' },
      },
      money: {
        plan: { k: '직원 기숙사 새로 짓기', won: 60, what: '낡은 기숙사를 헐고 새로 짓기' },
        since: '2037년 장사', sinceYears: [2037],
        rows: [
          { k: '이 손님 주문', v: '1년 900억 원. 못 맞추면 2039년부터 해마다 40억 원어치가 준다' },
          { k: '협력업체 20곳', v: '직원 600명. 새 설비를 살 돈이 없다' },
        ],
      },
      options: [
        { id: 'a', label: '기준 못 맞추는 협력업체를 끊고, 큰 외국 업체로 바꾼다', short: '협력업체 바꾸기', hint: '탄소 숫자는 가장 빨리 맞춘다',
          won: -20, cost: '새 업체 찾는 데 20억 원. 그 뒤 해마다 10억 원 더 든다',
          effect: { env: +10, people: -15, trust: -10 }, flags: ['suppliers_cut'],
          result: '탄소 숫자는 바로 맞췄다. ENK 마을 작은 공장 여러 곳이 문을 닫았고, 300명이 일자리를 잃었다.' },
        { id: 'b', label: '손님 요구를 못 들은 척한다', short: '그대로 두기', hint: '',
          won: 0, cost: '지금은 0원. 2039년부터 주문이 줄어 해마다 40억 원 덜 번다',
          effect: { money: -10, env: -5, trust: -5 }, flags: ['suppliers_ignore'],
          result: '협력업체는 그대로다. 2039년부터 외국 손님 주문서의 숫자가 줄었다.' },
        { id: 'c', label: '돈과 기술을 나눠 주며 3년 동안 같이 바꾼다', short: '같이 바꾸기', hint: '우리 돈이 가장 많이 든다',
          won: -90, cost: '올해 90억 원. 그 뒤 3년 동안 해마다 10억 원',
          effect: { money: -5, env: +5, people: +10, trust: +10 }, flags: ['suppliers_help'],
          result: '협력업체 공장마다 새 설비가 들어갔다. 일하던 사람들은 그대로 일한다.' },
      ],
    },
    {
      id: 'c3_park',
      role: 'fin',
      // 그 팀이 이 결재에서 먼저 볼 것 — 서류 「○○팀이 지킬 것」 칸 (2026-12-18 사용자: 부서 역할에 충실한 결재)
      keep: { fin: '좋은 일이라도 회사 돈으로 한다. 통장이 버틸 만큼인지 먼저 본다' },
      doc: { title: '해솔강 생태공원에 돈을 낼까', date: '2039년 가을', place: ['해솔강', '강가 빈터'], shot: 'river' },
      from: { name: '김도현', who: 'ENK 마을 이장', look: { skin: '#E0B48E', hair: '#3B3B3B', style: 'short', jacket: '#26303C', shirt: '#F2F0EA', tie: '#6B2F3A', brows: 'flat', mouth: 'smile', lines: true } },
      situation: 'ENK 마을이 강가에 큰 생태공원을 만들자고 한다. "ML 제철이 돈을 내 주면 시민들이 오래 기억할 겁니다." 좋은 일이다. 그런데 회사 형편은 어떨까?',
      // 서류 전에 사람이 말로 (2026-12-22 사용자) — story 상황 · cash 회계 담당 돈 얘기(첫 줄 통장과 끝 줄 하려던 일은 화면이 붙인다) · end 마지막 한 줄
      talk: {
        story: [
          { who: 'from', say: ['ENK 마을이 강가에 큰 생태공원을 만들려고 합니다.', 'ML 제철이 돈을 내 주면 시민들이 오래 기억할 겁니다.'] },
        ],
        cash: [
          '큰 생태공원은 250억 원이에요. 그 뒤에 관리비도 해마다 10억 원 들어요.',
          '해마다 조금씩 하는 길도 있어요. 강가에 나무 심기, 물 검사, 쓰레기 줍기요. 올해 20억 원, 그 뒤 해마다 10억 원이에요.',
        ],
        end: { who: 'cash', t: '좋은 일이지만 회사 돈이에요. 재무팀이 정해 주세요.' },
      },
      money: {
        plan: { k: '월급 올리기', won: 60, what: '물건값이 올라서 직원 월급을 조금 올려 주기' },
        since: '2038년 장사', sinceYears: [2038],
        rows: [
          { k: '큰 생태공원', v: '250억 원. 그 뒤 관리비 해마다 10억 원' },
          { k: '해마다 조금씩', v: '강가 나무 심기·물 검사·쓰레기 줍기. 올해 20억 원, 그 뒤 해마다 10억 원' },
        ],
      },
      options: [
        { id: 'a', label: '해솔강 가꾸는 일을 해마다 조금씩 한다', short: '해마다 조금씩', hint: '눈에 띄지 않는다',
          won: -20, cost: '올해 20억 원. 그 뒤 해마다 10억 원',
          effect: { env: +5, people: +5, trust: +5 }, flags: ['river_yearly'],
          result: '직원들이 달마다 강가에 나무를 심는다. 몇 년 뒤 낚시꾼이 하나둘 돌아왔다.' },
        { id: 'b', label: '큰 생태공원을 지어서 ENK 마을에 준다', short: '큰 생태공원', hint: '시민들이 크게 반긴다',
          won: -250, cost: '공원 250억 원. 그 뒤 관리비 해마다 10억 원',
          effect: { money: -15, env: +10, people: -5, trust: +10 }, flags: ['park_big'],
          result: '강가에 큰 공원이 생겼다. 개장식 날, 직원 식당 게시판에는 "올해 월급 동결" 쪽지가 붙었다.' },
        { id: 'c', label: '돈을 내지 않는다', short: '안 내기', hint: '',
          won: 0, cost: '0원',
          effect: { trust: -5 }, flags: ['park_none'],
          result: '공원은 다른 회사 이름으로 지어졌다.' },
      ],
    },
    {
      id: 'c3_close',
      role: 'ceo',
      // 그 팀이 이 결재에서 먼저 볼 것 — 서류 「○○팀이 지킬 것」 칸 (2026-12-18 사용자: 부서 역할에 충실한 결재)
      keep: { ceo: '가마를 끄면 탄소는 줄고, 일하던 사람들이 흔들린다. 둘 다 우리 회사 일이다', hr: '가마 앞에서 일하던 직원들의 일자리를 먼저 생각한다', env: '석탄 연기를 언제까지 내보낼지, 환경팀 눈으로 본다' },
      doc: { title: '석탄 가마, 언제 어떻게 끌까', date: '2040년 가을', place: ['ENK 공장', '석탄 가마 앞'], shot: 'factory' },
      from: { name: '오세진', who: '정부 탄소 담당', look: { skin: '#E6BD98', hair: '#4A4540', style: 'short', glasses: true, jacket: '#2E3440', shirt: '#E9EEF2', tie: '#3C5A7A', brows: 'flat', mouth: 'flat', lines: true } },
      advisors: ['hr', 'env'],
      situation: (f) => '나라가 법을 정했다. "2046년까지 석탄으로 쇳물을 만드는 가마를 모두 끄세요." '
        + (f.has('hydrogen_build') ? '우리 수소 공장은 잘 돌아간다. 남은 석탄 가마는 둘이다. '
          : f.has('eaf_half') ? '전기로가 절반을 맡고 있다. 남은 석탄 가마는 둘이다. '
          : '우리 철은 아직 전부 석탄 가마에서 나온다. 석탄 가마는 셋이다. ')
        + '석탄 가마 하나에 직원 400명이 일한다. 언제, 어떻게 끌까?',
      advisorPrompt: {
        hr: '인사팀은 대표에게 무엇을 추천할까?',
        env: '환경팀은 대표에게 무엇을 추천할까?',
      },
      // 서류 전에 사람이 말로 (2026-12-22 사용자) — story 상황 · cash 회계 담당 돈 얘기(첫 줄 통장과 끝 줄 하려던 일은 화면이 붙인다) · end 마지막 한 줄
      talk: {
        story: [
          { who: 'from', say: ['나라가 법을 정했습니다. 2046년까지 석탄으로 쇳물을 만드는 가마를 모두 끄세요.'] },
          { who: 'env', say: [
            { when: 'hydrogen_build', t: '우리 수소 공장은 잘 돌아가요. 남은 석탄 가마는 둘이에요.' },
            { when: 'eaf_half', t: '전기로가 절반을 맡고 있어요. 남은 석탄 가마는 둘이에요.' },
            { when: (f) => !f.has('hydrogen_build') && !f.has('eaf_half'), t: '우리 철은 아직 전부 석탄 가마에서 나와요. 석탄 가마는 셋이에요.' },
          ] },
          { who: 'hr', say: ['석탄 가마 하나에 직원 400명이 일해요.'] },
        ],
        cash: [
          { when: (f) => f.has('carbon_pay') || f.has('eaf_half'), t: '탄소값이 2038년에 또 올랐어요. 석탄 가마를 끄면 그만큼 안 내요.' },
          { when: 'hydrogen_build', t: '수소로 철 만드는 법을 이미 알아서, 바꾸는 값이 가장 싸요.' },
        ],
        end: { who: 'cash', t: '인사팀과 환경팀 추천을 보고, 대표님이 정해 주세요.' },
      },
      money: {
        plan: { k: '안전 설비 바꾸기', won: 60, what: '20년 된 공장 안전 설비를 새것으로' },
        since: '2039년 장사', sinceYears: [2039],
        rows: [
          { k: '법', v: '2046년까지 석탄 가마를 모두 꺼야 한다' },
          { k: '탄소값', v: '2038년에 또 올랐다. 석탄 가마를 끄면 그만큼 안 낸다', when: 'carbon_pay' },
          { k: '탄소값', v: '2038년에 또 올랐다. 석탄 가마를 끄면 그만큼 안 낸다', when: 'eaf_half' },
          { k: '수소 공장 덕분', v: '수소로 철 만드는 법을 이미 안다. 바꾸는 값이 가장 싸다', when: 'hydrogen_build' },
        ],
      },
      briefs: {
        hr: {
          title: '석탄 가마에서 일하는 사람들',
          talk: [
            '가마에서 일하는 분들은 평균 20년 넘게 일했어요.',
            '한꺼번에 끄면 새 공장 일을 배울 틈이 없어요. 절반이 회사를 떠나야 해요.',
            '이분들이 떠나면 ENK 마을 시장 가게와 식당도 손님을 잃어요.',
            '하나씩 끄면 가마를 끄기 전 6개월 동안 새 공장 일을 배워요. 거의 다 남을 수 있어요.',
            '직원 교육에는 해마다 10억 원이 들어요.',
            { when: 'suppliers_help', t: '같이 바꾼 협력업체 직원들도 새 공장 일을 맡을 수 있어요.' },
          ],
          rows: [
            { k: '석탄 가마 직원', v: '가마 하나에 400명. 평균 20년 넘게 일했다' },
            { k: '한꺼번에 끄면', v: '새 공장 일을 배울 틈이 없다. 절반이 회사를 떠나야 한다' },
            { k: 'ENK 마을', v: '이 사람들이 떠나면 시장 가게·식당도 손님을 잃는다' },
            { k: '하나씩 끄면', v: '가마를 끄기 전 6개월 동안 새 공장 일을 배운다. 거의 다 남는다' },
            { k: '직원 교육', v: '해마다 10억 원' },
            { k: '협력업체', v: '같이 바꾼 협력업체 직원들도 새 공장 일을 맡을 수 있다', when: 'suppliers_help' },
          ],
        },
        env: {
          title: '석탄 가마와 탄소',
          talk: [
            '우리 회사 탄소는 대부분 석탄 가마에서 나와요.',
            '한꺼번에 끄면 2041년부터 탄소가 확 줄어요.',
            '하나씩 끄면 2046년까지 해마다 조금씩 줄어요.',
            '2046년까지 버티면 그때 한꺼번에 바꿔야 해요. 탄소값도 그때까지 다 내고요.',
            '석탄 가마가 꺼지면 굴뚝 연기도 사라져요.',
          ],
          rows: [
            { k: '석탄 가마', v: '우리 회사 탄소의 대부분이 여기서 나온다' },
            { k: '한꺼번에 끄면', v: '2041년부터 탄소가 확 준다' },
            { k: '하나씩 끄면', v: '2046년까지 해마다 조금씩 준다' },
            { k: '2046년까지 버티면', v: '그때 한꺼번에 바꿔야 한다. 탄소값도 그때까지 다 낸다' },
            { k: 'ENK 마을 공기', v: '석탄 가마가 꺼지면 굴뚝 연기가 사라진다' },
          ],
        },
      },
      options: [
        { id: 'a', label: '2041년에 남은 석탄 가마를 한꺼번에 끈다', short: '한꺼번에 끄기', hint: '직원 절반이 회사를 떠나야 한다',
          won: (f) => -shutCost(f, 300, 400, 600),
          cost: (f) => `새 설비 ${shutCost(f, 200, 300, 500)}억 원 + 떠나는 직원 위로금 100억 원`,
          asset: '새 제철 설비(한꺼번에)', assetWon: (f) => shutCost(f, 200, 300, 500),
          effect: { money: -10, env: +20, people: -20, trust: -5 }, flags: ['shut_all'],
          result: '2041년 1월, 석탄 가마 불이 모두 꺼졌다. 정문 앞에서 떠나는 직원들이 작업복을 반납했다.' },
        { id: 'b', label: '하나씩 끄고, 그 자리 직원은 새 공장 일을 배우게 한다', short: '하나씩, 직원과 같이', hint: '2046년까지 다 끈다',
          won: (f) => -shutCost(f, 120, 150, 250),
          cost: (f) => `첫 가마 바꾸는 데 ${shutCost(f, 120, 150, 250)}억 원. 직원 교육비 해마다 10억 원`,
          asset: '새 제철 설비(첫 가마)',
          effect: { money: -5, env: +10, people: +10, trust: +10 }, flags: ['shut_step'],
          result: '첫 석탄 가마가 꺼졌다. 그 가마에서 일하던 직원들은 새 공장 작업복을 받았다.' },
        { id: 'c', label: '2046년까지 그대로 버틴다', short: '버티기', hint: '2046년에 한꺼번에 바꿔야 한다',
          won: 0, cost: '지금은 0원. 탄소값은 그대로 낸다',
          effect: { money: -10, env: -10, trust: -10 }, flags: ['shut_late'],
          result: '석탄 가마는 그대로 돌아간다. 굴뚝 연기도 그대로다.' },
      ],
    },
  ],
};

// 3장 마을: 2장 끝 모습에서 시작한다. 광장(신뢰)만 3장 결재가 다 끝난 뒤 바뀐다
export const WORLD_WAITS = { square: ['c3_ad', 'c3_supplier', 'c3_park', 'c3_close'] };

// 3장 끝 둘러보기 "5년 동안 달라진 곳" — 2036년 모습(2장 끝)과 달라진 곳만
export const TOUR = {
  title: '5년 동안 달라진 곳',
  ok: '확인',
  again: '다시 보기',
  line: '{team}의 「{opt}」 결정',
  none: '5년이 지났지만, ENK 마을은 겉으로 보기에 2036년과 똑같다.',
  stops: [
    { id: 'partner', layer: 'partner', name: '협력업체', shot: () => 'partner', change: {
      safe: { why: ['suppliers_help'], text: '협력업체 공장에 새 설비가 들어갔다. 정문 앞 게시판도 새로 섰다.' },
      protest: { why: ['suppliers_cut'], text: '계약이 끊긴 협력업체 정문에 "책임 떠넘기지 마라" 현수막이 걸렸다.' },
    } },
    { id: 'factory', layer: 'factory', name: 'ENK 공장', shot: () => 'factory',
      part: (v) => (v.startsWith('leaky') ? 'leaky' : 'normal'),
      set: (cur, fin) => (fin.startsWith('leaky') ? 'leaky' : 'normal') + (cur.endsWith('_lab') ? '_lab' : ''),
      change: {
        leaky: { why: ['shut_late'], text: '낡은 석탄 가마 관에서 김이 새고, 굴뚝 연기가 검어졌다.' },
        normal: { why: ['shut_all', 'shut_step'], text: '석탄 가마가 꺼진 자리에서 검은 연기가 사라졌다.' },
      } },
    { id: 'lab', layer: 'factory', name: '새 공장 공사장', shot: () => 'lab',
      part: (v) => (v.endsWith('_lab') ? 'lab' : 'none'),
      set: (cur, fin) => cur.replace(/_lab$/, '') + (fin.endsWith('_lab') ? '_lab' : ''),
      change: {
        lab: { why: ['shut_all', 'shut_step'], text: '석탄 가마를 바꿀 새 공장 공사가 시작됐다. 큰 크레인이 섰다.' },
        none: { why: ['shut_late'], text: '공사장이 정리됐다. 석탄 가마는 2046년까지 그대로 쓴다.' },
      } },
    { id: 'drain', layer: 'river', name: '해솔강 배수구', shot: () => 'river', change: {
      clear: { why: ['river_yearly', 'park_big'], text: '해솔강 물이 맑아졌다. 강가에 나무가 자라고 낚시꾼이 돌아왔다.' },
    } },
    { id: 'port', layer: 'port', name: '출하 부두', shot: () => 'port', change: {
      busy: { why: ['honest_report', 'suppliers_help', 'suppliers_cut'], text: '외국 손님 배가 다시 부두에 들어온다.' },
      few_ships: { why: ['green_ad', 'suppliers_ignore', 'no_report'], text: '외국 손님 주문이 줄어 부두가 한산해졌다. 크레인 두 대가 멈춰 섰다.' },
    } },
    { id: 'square', layer: 'square', name: 'ENK 마을 광장', shot: (v) => (v === 'cold' ? 'flyer' : 'square'), change: {
      warm: { meter: 'trust', text: 'ML 제철을 믿는 마음이 커졌다. 주민들이 작업복을 보면 먼저 인사한다.' },
      neutral: { meter: 'trust', text: '주민들의 마음이 예전 같지 않다. 반기지도, 미워하지도 않는다.' },
      cold: { meter: 'trust', text: 'ML 제철을 믿는 마음이 줄었다. 광장 게시판에 ML 제철을 비판하는 전단이 붙었다.' },
    } },
    { id: 'news', layer: 'news', name: '광장 전광판', shot: () => 'news', change: {
      bigad: { why: ['green_ad'], text: '전광판에 "ML 제철 \'탄소 없는 철\' 광고, 과장 논란" 뉴스가 나온다.' },
      shutall: { why: ['shut_all'], text: '전광판에 "석탄 가마 한꺼번에 끈 ML 제철, 직원 800명 어디로" 뉴스가 나온다.' },
      cutpartners: { why: ['suppliers_cut'], text: '전광판에 "협력업체 계약 끊은 ML 제철" 뉴스가 나온다.' },
      shutstep: { why: ['shut_step'], text: '전광판에 "ML 제철, 석탄 가마 하나씩 끄고 직원은 새 공장으로" 뉴스가 나온다.' },
      report: { why: ['honest_report'], text: '전광판에 "약점까지 밝힌 ML 제철 ESG 보고서" 뉴스가 나온다.' },
      park: { why: ['park_big'], text: '전광판에 "해솔강 생태공원 문 열어" 뉴스가 나온다.' },
      partners: { why: ['suppliers_help'], text: '전광판에 "ML 제철, 협력업체와 함께 탄소 줄인다" 뉴스가 나온다.' },
      shutlate: { why: ['shut_late'], text: '전광판에 "ML 제철, 석탄 가마 2046년까지 그대로" 뉴스가 나온다.' },
      none: { why: [], text: '전광판에서 ML 제철 소식이 사라졌다. 날씨 예보만 나온다.' },
    } },
  ],
};

// 3장 끝 사진대지 "15년 뒤 ENK 마을" — 2036 → 2041
export const RECAP = {
  title: '15년 뒤 ENK 마을',
  same: '그대로',
  newsLabel: '전광판',
  places: [
    { id: 'factory', layer: 'factory', name: 'ENK 공장', fact: 'factory', shot: () => 'factory' },
    { id: 'partner', layer: 'partner', name: '협력업체', fact: 'partner', shot: () => 'partner' },
    { id: 'drain', layer: 'river', name: '해솔강 배수구', fact: 'drain', shot: () => 'river' },
    { id: 'office', layer: 'office', name: 'ML 본사', fact: 'office', shot: () => 'office' },
    { id: 'port', layer: 'port', name: '출하 부두', fact: 'port', shot: () => 'port' },
    { id: 'square', layer: 'square', name: 'ENK 마을 광장', fact: 'square', shot: () => 'square', meter: 'trust', news: true },
  ],
};

// 결산 보고서 「다른 길을 갔다면」 — 같은 15년(1~3장 결정 12개)을 세 길로 다시 계산해 우리 회사와 나란히 놓는다.
// picks: 결정 순서대로 한 글자씩(1장 4 · 2장 4 · 3장 4). 학생이 "ESG를 하면 손해"로 끝나지 않고,
// "미루면 더 비싸고, 무리하면 사람과 통장이 다치고, 형편에 맞게 꾸준히 한 길이 가장 튼튼하다"를 숫자로 보게 한다.
export const COMPARE = {
  title: '다른 길을 갔다면',
  note: '같은 15년을 다른 결정으로 다시 계산했다.',
  rows: { cash: '2041년 통장', debt: '2041년 빌린 돈', yearly: '보통 해에 남는 돈', later: '이대로 5년 뒤 빌린 돈' },
  // 표 아래 한 줄 — 세 길의 숫자가 실제로 이렇게 나오는지 검사했다(2026-12-12). 숫자를 바꾸면 다시 확인할 것
  lesson: 'ESG를 미루면 비용이 나중에 더 크게 돌아온다. 형편보다 크게 하면 빚과 사람이 다친다. 통장을 보며 꾸준히 한 길이 가장 튼튼하다.',
  paths: [
    { k: '돈부터 아낀 길', what: 'ESG는 나중에. 그때그때 가장 싼 선택', picks: 'accb' + 'cccc' + 'cbcc' },
    { k: '무리하게 다 한 길', what: '가장 크고 가장 빠른 ESG만', picks: 'caaa' + 'aaaa' + 'baba' },
    { k: '형편에 맞게 꾸준히 한 길', what: '통장을 보며 할 수 있는 ESG부터', picks: 'caaa' + 'baba' + 'bcab' },
  ],
};

// 결산 보고서 「앞으로 돌아올 일」 (4장 2042~2046)
export const AHEAD = [
  { when: (f) => f.has('shut_late'), text: '2046년까지 석탄 가마를 모두 꺼야 한다. 그때 한꺼번에 바꾸는 돈이 든다' },
  { when: (f) => f.has('shut_step'), text: '2046년까지 남은 석탄 가마를 하나씩 더 끈다' },
  { when: (f) => f.has('shut_all'), text: '떠난 직원 자리에 새 공장 일을 할 사람을 다시 뽑아야 한다' },
  { when: (f) => f.has('carbon_pay') && !f.has('shut_all'), text: '탄소값이 해마다 100억 원씩 나간다' },
  { when: (f) => f.has('green_ad'), text: '과장 광고 때문에 끊긴 주문이 아직 안 돌아왔다' },
  { when: (f) => f.has('suppliers_ignore'), text: '외국 손님 주문이 해마다 40억 원씩 줄어 있다' },
  { when: (f) => f.has('suppliers_cut'), text: '일자리를 잃은 협력업체 직원들이 ENK 마을을 떠난다' },
  { when: (f) => f.has('park_big'), text: '생태공원 관리비가 해마다 10억 원씩 나간다' },
  { when: (f) => f.has('hydrogen_build'), text: '수소로 만든 철에 외국 손님이 해마다 웃돈을 준다' },
  { when: (f) => f.has('honest_report'), text: 'ESG 보고서를 믿는 손님이 늘어 해마다 20억 원을 더 번다' },
];

// 진짜 세상에서는 — 결산 보고서 맨 아래 실제 사례 카드 (2026-12-20 사용자: "실제 사례를 보여주는 거 좋다")
export const CASES = [
  { pic: 'green_ad', k: '"친환경" 광고에도 증거가 있어야 한다', when: '2024년 · 유럽연합',
    v: '증거 없이 "친환경", "기후에 좋은" 같은 말로 광고하는 것, 다른 곳에 나무를 심어 준 것만으로 "탄소 중립"이라고 하는 것을 막는 법을 만들었다.' },
  { pic: 'supply_chain', k: '협력업체까지 탄소를 줄이라는 손님', when: '2020년 · 미국 애플',
    v: '애플은 2030년까지 부품을 만드는 협력업체까지 모두 탄소 중립을 이루겠다고 밝혔다. 협력업체마다 애플 물건을 만들 때 깨끗한 전기를 쓰라고 요구한다.' },
  { pic: 'coal_exit', k: '석탄을 끄면서 일자리도 챙긴다', when: '2020년 · 독일 석탄 끝내기 법',
    v: '독일은 늦어도 2038년까지 석탄 발전을 모두 끄기로 했다. 대신 탄광 마을에 400억 유로(60조 원쯤)를 들여 새 일자리와 산업을 만든다.' },
];
