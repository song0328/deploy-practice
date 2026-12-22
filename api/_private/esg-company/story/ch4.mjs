// 「20년 회사」 4장 데이터 — 2041~2045 「스무 해의 끝」 (마지막 장)
// (2026-12-13 사용자: "4단계 해 줘" — 앞서 정한 결론: "결국 ESG가 맞다. 다만 형편에 맞게, 미루지 않고, 꾸준히")
// 이 장이 하는 일
//  ① 이제는 모두가 ESG를 요구한다 — 은행(이자), 젊은 사람(일할 회사), 법(2045년 석탄 가마 마감).
//     미뤄 온 회사는 같은 일을 더 비싸게, 더 급하게 해야 한다(석탄 가마를 하나도 안 끈 회사는 셋을 한꺼번에).
//  ② 그래도 함정은 끝까지 있다 — 등급을 꾸미기(그린워싱), 외국 쇳물로 탄소 떠넘기기, 형편보다 큰 약속.
//     가장 좋은 선택지 자리: 가 · 다 · 가/나(수소 공장이 있으면 가, 없으면 나) · 나
//  ③ 끝나면 「20년 마지막 결산」(ENDING): 팀 목표 판정 · 20년 동안 네 막대 · 회사 돈 · 20년이 알려 준 것
// 돈 흐름(해마다 늘고 주는 돈)은 story/ch1.js CASH.flows 4장 칸. 틀은 ch3.js와 같다.

import { taxLeft } from './ch1.mjs';

/** 예전에 꾸민 숫자가 아직 밝혀지지 않았나 (과장 광고, 또는 꾸민 강물·탄소 숫자를 솔직한 보고서로 밝히지 않았다) */
const hidden = (f) => f.has('green_ad') || ((f.has('water_faked') || f.has('carbon_faked')) && !f.has('honest_report'));
/** 2043년에 남은 석탄 가마 수: 2040년에 다 껐으면 0 · 수소 공장·전기로가 있으면 2개에서, 없으면 3개에서 · 하나씩 끄기로 했으면 하나 뺀다 */
export const coalLeft = (f) => (f.has('shut_all') ? 0 : (f.has('hydrogen_build') || f.has('eaf_half') ? 2 : 3) - (f.has('shut_step') ? 1 : 0));
const units = (f) => Math.max(1, coalLeft(f));          // 바꿀 설비 수 (다 껐으면 모자란 철을 채울 설비 하나)
const h2Per = (f) => (f.has('hydrogen_build') ? 120 : 250);   // 수소 설비 하나 값: 수소 공장을 지어 봤으면 싸다
const EAF_PER = 100;                                     // 전기로 하나 값

export const CHAPTER = {
  id: 4,
  title: '4장 · 스무 해의 끝',
  years: '2041–2045',
  from: 2041,
  closeYears: [2044, 2045],
  intro: '2041년. 마지막 다섯 해다. 이제는 은행도, 손님도, 일할 사람도 회사의 ESG 성적을 본다. 2045년까지는 석탄 가마도 모두 꺼야 한다. 먼저, 꾸준히 해 온 회사와 미뤄 온 회사가 갈린다.',
  outro: '2045년 겨울. 스무 해가 지났다.',
  decisions: [
    {
      id: 'c4_bond',
      role: 'fin',
      // 그 팀이 이 결재에서 먼저 볼 것 — 서류 「○○팀이 지킬 것」 칸 (2026-12-18 사용자: 부서 역할에 충실한 결재)
      keep: { fin: '이자를 아끼는 길은 어디일까. 그 대가로 무엇을 해야 할까' },
      doc: { title: '이자를 ESG 성적으로 매긴다', date: '2041년 봄', place: ['ML 본사', '재무팀 사무실'], shot: 'office' },
      from: { name: '서하은', who: '해솔은행 기업 담당', look: { skin: '#EFCBA8', hair: '#2B2320', style: 'bob', glasses: true, jacket: '#34495E', shirt: '#F2F0EA', brows: 'flat', mouth: 'flat' } },
      situation: (f) => '은행과 투자자들이 회사의 ESG 성적에 따라 이자를 다르게 매기기 시작했다. "성적이 좋은 회사는 \'녹색 채권\'으로 싸게 빌릴 수 있어요. 대신 바깥 회사가 숫자를 하나하나 검증합니다." '
        + (hidden(f) ? '그런데 우리 회사에는 아직 밝히지 않은 꾸민 숫자가 있다. ' : '우리 회사 숫자에는 꾸민 데가 없다. ')
        + '어떻게 할까?',
      // 서류 전에 사람이 말로 (2026-12-22 사용자) — story 상황 · cash 회계 담당 돈 얘기(첫 줄 통장과 끝 줄 하려던 일은 화면이 붙인다) · end 마지막 한 줄
      talk: {
        story: [
          { who: 'from', say: ['요즘 은행은 회사의 ESG 성적에 따라 이자를 다르게 매겨요.', '성적이 좋으면 「녹색 채권」으로 싸게 빌릴 수 있어요. 대신 바깥 회사가 숫자를 하나하나 검증해요.'] },
          { who: 'cash', say: [
            { when: hidden, t: '그런데 우리 회사에는 아직 밝히지 않은 꾸민 숫자가 있어요.' },
            { when: (f) => !hidden(f), t: '우리 회사 숫자에는 꾸민 데가 없어요.' },
          ] },
        ],
        cash: [
          '녹색 채권으로 바꾸면 이자가 1년에 30억 원쯤 줄어요. 검증 비용은 10억 원이에요.',
          '그대로 두면 ESG 성적을 안 내는 회사라서 이자가 해마다 10억 원 올라요.',
          { when: hidden, t: '검증하면 예전에 꾸민 숫자가 드러나요. 그러면 벌금이 50억 원이에요.' },
          '등급 관리 회사는 15억 원을 주면 평가 기준에 맞춰 보고서를 잘 써 준대요.',
        ],
        end: { who: 'cash', t: '어떻게 빌릴지 재무팀이 정해 주세요.' },
      },
      money: {
        plan: { k: '새 철판 공장 한 줄', won: 80, what: '전기차 철판 주문이 늘어서 공장 한 줄을 더 놓기' },
        rows: [
          { k: '녹색 채권', v: '빌린 돈 이자가 1년에 30억 원쯤 준다. 검증 비용 10억 원' },
          { k: '그대로 두면', v: 'ESG 성적을 안 내는 회사는 이자가 해마다 10억 원 오른다' },
          { k: '꾸민 숫자', v: '검증하면 예전에 꾸민 숫자가 드러난다. 벌금 50억 원', when: hidden },
          { k: '등급 관리 회사', v: '"평가 기준에 맞춰 보고서를 잘 써 드립니다." 15억 원' },
        ],
      },
      options: [
        { id: 'a', label: '검증을 받고 녹색 채권으로 바꾼다', short: '검증받고 녹색 채권', hint: '우리 숫자를 다 보여 줘야 한다',
          won: (f) => (hidden(f) ? -60 : -10),
          cost: (f) => (hidden(f) ? '검증 10억 원 + 꾸민 숫자를 밝히고 낸 벌금 50억 원. 그 뒤 이자 해마다 30억 원 덜 낸다' : '검증 10억 원. 그 뒤 이자 해마다 30억 원 덜 낸다'),
          effect: { trust: +10 }, flags: ['green_bond'],
          result: '검증 회사가 공장과 장부를 석 달 동안 살폈다. 은행이 녹색 채권 서류에 도장을 찍었다.' },
        { id: 'b', label: '등급 관리 회사에 맡겨 보고서를 잘 꾸민다', short: '등급 꾸미기', hint: '등급은 금방 오른다',
          won: -15, cost: '15억 원. 2년 동안은 이자가 싸진다',
          effect: { trust: -15 }, flags: ['rating_fake', 'greenwash'],
          result: '등급이 한 번에 두 칸 올랐다. 2043년, 기자가 "보고서와 공장이 다르다"는 기사를 썼다.' },
        { id: 'c', label: '지금처럼 은행에서 빌린다', short: '그대로', hint: '',
          won: 0, cost: '지금은 0원. 2042년부터 이자가 해마다 10억 원 오른다',
          effect: { trust: -5 }, flags: ['bond_none'],
          result: '은행 담당자가 "내년부터 이자가 오릅니다"라는 편지를 두고 갔다.' },
      ],
    },
    {
      id: 'c4_staff',
      role: 'hr',
      // 그 팀이 이 결재에서 먼저 볼 것 — 서류 「○○팀이 지킬 것」 칸 (2026-12-18 사용자: 부서 역할에 충실한 결재)
      keep: { hr: '새 공장에서도 우리 직원이 일할 수 있게. 사람을 키우는 것도 인사팀 일이다' },
      doc: { title: '새 공장에서 일할 사람', date: '2042년 봄', place: ['ENK 마을 광장', '취업 박람회'], shot: 'square' },
      from: { name: '강민재', who: '해솔공고 3학년', look: { skin: '#E8BE96', hair: '#1C1714', style: 'short', jacket: '#3F5E8C', shirt: '#EEF0F2', brows: 'flat', mouth: 'smile' } },
      situation: (f) => '새 공장은 컴퓨터로 설비를 다룬다. 이 일을 할 기술자가 모자란다. 취업 박람회에서 한 고등학생이 물었다. "이 회사는 ESG 성적이 어때요? 저는 오래 다닐 회사를 고르고 싶어요." '
        + (f.has('shut_all') ? '2040년에 떠난 직원 자리도 아직 비어 있다. '
          : f.has('shut_step') ? '석탄 가마를 끄며 새 일을 배운 직원들이 있어서 조금 낫다. ' : '')
        + '사람을 어떻게 채울까?',
      // 서류 전에 사람이 말로 (2026-12-22 사용자) — story 상황 · cash 회계 담당 돈 얘기(첫 줄 통장과 끝 줄 하려던 일은 화면이 붙인다) · end 마지막 한 줄
      talk: {
        story: [
          { who: 'hr', say: ['새 공장은 컴퓨터로 설비를 다뤄요. 이 일을 할 기술자가 모자라요.'] },
          { who: 'from', say: ['이 회사는 ESG 성적이 어때요?', '저는 오래 다닐 회사를 고르고 싶어요.'] },
          { who: 'hr', say: [
            { when: 'shut_all', t: '2040년에 떠난 직원 자리도 아직 비어 있어요.' },
            { when: 'shut_step', t: '석탄 가마를 끄며 새 일을 배운 직원들이 있어서 조금 나아요.' },
          ] },
        ],
        cash: [
          { when: 'shut_all', t: '2040년에 떠난 직원 자리를 임시 인력으로 메우느라 올해 20억 원이 들어요.' },
          '기술 교실을 열면 직원과 학생을 같이 가르쳐요. 일이 손에 익기까지 2년 걸려요.',
          '외국 업체에 새 공장 운영을 통째로 맡기면 우리가 가르칠 일은 없어요. 대신 운영비가 해마다 30억 원 들어요.',
        ],
        end: { who: 'hr', t: '사람을 어떻게 채울지 인사팀이 정해 주세요.' },
      },
      money: {
        plan: { k: '직원 식당 새로 짓기', won: 40, what: '30년 된 직원 식당을 새로 짓기' },
        since: '2041년 장사', sinceYears: [2041],
        base: (f) => (f.has('shut_all') ? -20 : 0),
        rows: [
          { k: '빈자리', v: '2040년에 떠난 직원 자리를 임시 인력으로 메우느라 올해 20억 원이 든다', when: 'shut_all' },
          { k: '기술 교실', v: '직원과 학생을 같이 가르친다. 일이 손에 익기까지 2년 걸린다' },
          { k: '외국 업체', v: '새 공장 운영을 통째로 맡기면 우리가 가르칠 일은 없다. 운영비 해마다 30억 원' },
        ],
      },
      options: [
        { id: 'a', label: '새 공장 운영을 외국 업체에 통째로 맡긴다', short: '외국 업체에 맡기기', hint: '우리 직원은 새 일을 못 배운다',
          won: 0, cost: '지금은 0원. 2042년부터 운영비 해마다 30억 원',
          effect: { people: -15, trust: -5 }, flags: ['staff_outsource'],
          result: '새 공장에는 외국 업체 작업복을 입은 사람들이 들어왔다. 우리 직원들은 옛 공장에 남았다.' },
        { id: 'b', label: '월급을 크게 올려 다른 회사 기술자를 데려온다', short: '월급 크게 올리기', hint: '금방 채운다',
          won: -20, cost: '데려오는 데 20억 원. 그 뒤 월급이 해마다 40억 원 늘어난다',
          effect: { people: +5 }, flags: ['staff_pay'],
          result: '다른 회사 기술자 40명이 왔다. 원래 직원들은 "우리는 왜 그대로냐"고 묻는다.' },
        { id: 'c', label: '해솔공고와 기술 교실을 열어 직원과 학생을 같이 가르친다', short: '기술 교실', hint: '사람이 자라는 데 2년 걸린다',
          won: (f) => (f.has('hire_more') || f.has('shut_step') ? -20 : -30),
          cost: (f) => (f.has('hire_more') || f.has('shut_step') ? '교실 20억 원 (새 일을 배운 직원이 선생님이 된다). 2년 동안 해마다 10억 원' : '교실 30억 원. 2년 동안 해마다 10억 원'),
          effect: { people: +15, trust: +5 }, flags: ['staff_school'],
          result: '공장 안에 기술 교실이 생겼다. 고참 직원이 고등학생 옆에서 새 설비 다루는 법을 가르친다.' },
      ],
    },
    {
      id: 'c4_coal',
      role: 'env',
      // 그 팀이 이 결재에서 먼저 볼 것 — 서류 「○○팀이 지킬 것」 칸 (2026-12-18 사용자: 부서 역할에 충실한 결재)
      keep: { env: '석탄을 끈 뒤 탄소가 정말 줄어드는지, 다른 나라로 떠넘기는 건 아닌지 본다' },
      doc: { title: '2045년 석탄 마감, 무엇으로 철을 만들까', date: '2043년 봄', place: ['ENK 공장', '석탄 가마 앞'], shot: 'factory' },
      from: { name: '박태수', who: '설비팀 부장', look: { skin: '#D9A97F', hair: '#8E8A84', style: 'crop', hat: 'helmet', hatColor: '#F0F0EA', jacket: '#4E5966', shirt: '#4E5966', stripe: '#D9DDD8', brows: 'stern', mouth: 'flat', lines: true } },
      situation: (f) => (coalLeft(f) === 0
        ? '석탄 가마는 2040년에 다 껐다. 그런데 서둘러 들인 설비라 철이 모자라서, 전기차 철판 주문을 다 못 맞춘다. 공장을 늘려야 한다. '
        : `법이 정한 2045년이 다가온다. 남은 석탄 가마는 ${coalLeft(f)}개, 가마 하나에 직원 400명이 일한다. ${coalLeft(f) === 3 ? '하나도 끄지 않고 버텨 온 탓에, 셋을 한꺼번에 바꿔야 한다. ' : ''}`)
        + '무역 회사에서는 이런 말도 왔다. "외국 쇳물을 사 오면 굴뚝을 바로 끌 수 있어요. 우리 공장 탄소 숫자는 0이 되고요." 어떻게 할까?',
      // 서류 전에 사람이 말로 (2026-12-22 사용자) — story 상황 · cash 회계 담당 돈 얘기(첫 줄 통장과 끝 줄 하려던 일은 화면이 붙인다) · end 마지막 한 줄
      talk: {
        story: [
          { who: 'from', say: [
            { when: (f) => coalLeft(f) === 0, t: '석탄 가마는 2040년에 다 껐어요. 그런데 서둘러 들인 설비라 철이 모자라요. 전기차 철판 주문을 다 못 맞춰요.' },
            { when: (f) => coalLeft(f) > 0, t: (f) => `법이 정한 2045년이 다가와요. 남은 석탄 가마는 ${coalLeft(f)}개, 가마 하나에 직원 400명이 일해요.` },
            { when: (f) => coalLeft(f) === 3, t: '하나도 끄지 않고 버텨 와서, 셋을 한꺼번에 바꿔야 해요.' },
            '무역 회사에서 이런 말도 왔어요. 외국 쇳물을 사 오면 굴뚝을 바로 끌 수 있대요. 우리 공장 탄소 숫자는 0이 되고요.',
          ] },
        ],
        cash: [
          { when: (f) => coalLeft(f) > 0 && taxLeft(f) > 0, t: (f) => `석탄 가마 때문에 탄소값을 해마다 ${taxLeft(f)}억 원 내요. 가마를 다 끄면 안 내요.` },
          { t: (f) => `수소 설비는 하나에 ${h2Per(f)}억 원이에요.${f.has('hydrogen_build') ? ' 수소 공장을 지어 봐서 싸요.' : ' 수소 공장을 지어 본 적이 없어서 비싸요.'} 탄소가 거의 안 나와요.` },
          '전기로는 하나에 100억 원이에요. 고철을 녹여서, 탄소가 절반으로 줄어요.',
          '외국 쇳물은 가마를 끄는 데 20억 원이에요. 대신 쇳물 값이 해마다 40억 원 더 들어요.',
          '2045년부터 들여온 쇳물에도 탄소값을 매긴다는 말이 있어요.',
        ],
        end: { who: 'env', t: '무엇으로 철을 만들지 환경팀이 정해 주세요.' },
      },
      money: {
        plan: { k: 'ENK 마을 장학금', won: 50, what: 'ENK 마을 학생들에게 10년 동안 줄 장학금' },
        since: '2042년 장사', sinceYears: [2042],
        rows: [
          { k: '남은 석탄 가마', v: (f) => (coalLeft(f) ? `${coalLeft(f)}개${taxLeft(f) ? `. 탄소값을 해마다 ${taxLeft(f)}억 원 낸다. 가마를 다 끄면 안 낸다` : ''}` : '없다. 대신 철이 모자란다') },
          { k: '수소 설비', v: (f) => `하나에 ${h2Per(f)}억 원.${f.has('hydrogen_build') ? ' 수소 공장을 지어 봐서 싸다.' : ' 수소 공장을 지어 본 적이 없어서 비싸다.'} 탄소가 거의 안 나온다` },
          { k: '전기로', v: `하나에 ${EAF_PER}억 원. 고철을 녹인다. 탄소가 절반으로 준다` },
          { k: '외국 쇳물', v: '가마를 끄는 데 20억 원. 쇳물 값이 해마다 40억 원 더 든다. 2045년부터 들여온 쇳물에도 탄소값을 매긴다는 말이 있다' },
        ],
      },
      options: [
        { id: 'a', label: '수소로 철 만드는 설비로 바꾼다', short: '수소 설비', hint: '탄소가 거의 안 나온다',
          won: (f) => -units(f) * h2Per(f),
          cost: (f) => `수소 설비 ${units(f)}개 × ${h2Per(f)}억 원`,
          asset: '수소 설비',
          effect: { env: +15, people: +5, trust: +5 }, flags: ['coal_h2'],
          result: '석탄 가마 자리에 수소 설비 공사가 시작됐다. 가마에서 일하던 직원들은 새 설비 교육을 받는다.' },
        { id: 'b', label: '전기로로 바꾼다', short: '전기로', hint: '탄소가 절반으로 준다',
          won: (f) => -units(f) * EAF_PER,
          cost: (f) => `전기로 ${units(f)}개 × ${EAF_PER}억 원`,
          asset: '전기로',
          effect: { env: +10, people: +5, trust: +5 }, flags: ['coal_eaf'],
          result: '고철을 녹이는 전기로가 들어섰다. 가마에서 일하던 직원들이 전기로 앞에 섰다.' },
        { id: 'c', label: '외국 쇳물을 사 오고 석탄 가마를 끈다', short: '외국 쇳물', hint: '우리 굴뚝 탄소는 0이 된다',
          won: -20, cost: '가마 끄는 데 20억 원. 그 뒤 쇳물 값 해마다 40억 원',
          effect: { env: +5, people: -20, trust: -10 }, flags: ['coal_import'],
          result: '굴뚝 연기가 멈췄다. 쇳물은 외국 석탄 가마에서 배로 온다. 가마에서 일하던 직원들과 협력업체는 일감을 잃었다.' },
      ],
    },
    {
      id: 'c4_promise',
      role: 'ceo',
      // 그 팀이 이 결재에서 먼저 볼 것 — 서류 「○○팀이 지킬 것」 칸 (2026-12-18 사용자: 부서 역할에 충실한 결재)
      keep: { ceo: '다음 20년을 묶는 약속이다. 정말 지킬 수 있는 약속일까', fin: '약속을 지키는 데 드는 돈을 회사가 낼 수 있는지 대표에게 말한다', hr: '약속 때문에 일자리를 잃는 사람은 없는지 대표에게 말한다' },
      doc: { title: '다음 20년, 무엇을 약속할까', date: '2044년 가을', place: ['ENK 마을 광장', '전광판 앞 발표회'], shot: 'news' },
      from: { name: '이서윤', who: '해솔중 2학년', look: { skin: '#F0CDAA', hair: '#2A1F1A', style: 'bun', jacket: '#2F4A3A', shirt: '#F4EFE6', brows: 'flat', mouth: 'smile' } },
      advisors: ['fin', 'hr'],
      situation: '회사 발표회에서 해솔중 학생이 손을 들었다. "제가 어른이 되면 ML 제철은 어떤 회사일까요?" 외국 손님들도 묻는다. "탄소를 언제까지 0으로 만들 건가요?" 다음 20년, 무엇을 약속할까?',
      advisorPrompt: {
        fin: '재무팀은 대표에게 무엇을 추천할까?',
        hr: '인사팀은 대표에게 무엇을 추천할까?',
      },
      // 서류 전에 사람이 말로 (2026-12-22 사용자) — story 상황 · cash 회계 담당 돈 얘기(첫 줄 통장과 끝 줄 하려던 일은 화면이 붙인다) · end 마지막 한 줄
      talk: {
        story: [
          { who: 'from', say: ['제가 어른이 되면 ML 제철은 어떤 회사일까요?'] },
          { who: 'env', say: ['외국 손님들도 물어요. 탄소를 언제까지 0으로 만들 거냐고요.'] },
        ],
        cash: [
          '세상은 2050년까지 탄소를 0으로 만들자고 해요. 약속하고 안 지키면 신뢰가 무너져요.',
          '외국 손님은 약속이 없는 회사와는 거래를 줄이겠대요.',
        ],
        end: { who: 'cash', t: '재무팀과 인사팀 추천을 보고, 대표님이 정해 주세요.' },
      },
      money: {
        plan: { k: '빌린 돈 갚기', won: 100, what: '먼저 갚으면 이자가 1년에 5억 원 준다' },
        since: '2043년 장사', sinceYears: [2043],
        rows: [
          { k: '약속', v: '2050년까지 탄소를 0으로. 안 지키면 신뢰가 무너진다' },
          { k: '외국 손님', v: '약속이 없는 회사와는 거래를 줄이겠다고 한다' },
        ],
      },
      briefs: {
        fin: {
          title: '약속을 지킬 돈',
          talk: [
            { t: '지금 회사 통장에는 {cash}이 있어요. 1년에 남는 돈은 {yearly}쯤이에요.', bar: 'cash' },
            '빌린 돈은 {debt}이에요.',
            '한꺼번에 다 바꾸면 250억 원이에요. 서두른 설비는 처음 몇 해 불량이 나서 해마다 20억 원이 더 들어요.',
            '해마다 조금씩 바꾸면 올해 30억 원, 그 뒤 해마다 10억 원이에요. 약속을 믿는 손님이 해마다 20억 원어치를 더 사요.',
            '약속이 없으면 0원이에요. 대신 주문이 해마다 20억 원씩 줄어요.',
          ],
          rows: [
            { k: '지금 회사 통장', cash: true },
            { k: '1년에 남는 돈', yearly: true },
            { k: '지금 빌린 돈', debt: true },
            { k: '한꺼번에 다 바꾸면', v: '250억 원. 서두른 설비는 처음 몇 해 불량이 난다(해마다 20억 원)' },
            { k: '해마다 조금씩', v: '올해 30억 원, 그 뒤 해마다 10억 원. 약속을 믿는 손님이 해마다 20억 원어치 더 산다' },
            { k: '약속이 없으면', v: '0원. 대신 줄어드는 주문이 해마다 20억 원' },
          ],
        },
        hr: {
          title: '직원들 생각',
          talk: [
            '한꺼번에 바꾸면 1년 동안 밤샘 공사를 해요. 직원들이 지쳐요.',
            '해마다 숫자를 밝히면 직원들이 회사가 어디까지 왔는지 알고 일해요.',
            '약속을 지키는 회사에는 젊은 지원자가 몰려요.',
            { when: 'staff_school', t: '기술 교실 학생들이 내년에 회사에 들어와요.' },
            { when: 'staff_outsource', t: '새 공장은 외국 업체가 돌려요. 우리 직원은 새 설비를 몰라요.' },
            { when: 'shut_all', t: '2040년에 떠난 동료들 때문에, 직원들은 회사의 큰 약속을 잘 믿지 않아요.' },
          ],
          rows: [
            { k: '한꺼번에 바꾸면', v: '1년 동안 밤샘 공사. 직원들이 지친다' },
            { k: '해마다 숫자를 밝히면', v: '직원들이 회사가 어디까지 왔는지 알고 일한다' },
            { k: '젊은 지원자', v: '약속을 지키는 회사에 지원자가 몰린다' },
            { k: '기술 교실', v: '기술 교실 학생들이 내년에 회사에 들어온다', when: 'staff_school' },
            { k: '외국 업체', v: '새 공장은 외국 업체가 돌린다. 우리 직원은 새 설비를 모른다', when: 'staff_outsource' },
            { k: '2040년', v: '그때 떠난 동료들 때문에, 직원들은 회사의 큰 약속을 잘 믿지 않는다', when: 'shut_all' },
          ],
        },
      },
      options: [
        { id: 'a', label: '"2046년 탄소 0"을 약속하고, 남은 설비를 한꺼번에 다 바꾼다', short: '한꺼번에 탄소 0', hint: '가장 빠르다',
          won: -250, cost: '250억 원. 서두른 설비는 처음 몇 해 해마다 20억 원어치 불량',
          effect: { env: +10, people: -10, trust: +5 }, flags: ['promise_all'],
          result: '공장이 1년 동안 밤낮으로 공사했다. 전광판에 "탄소 0까지 1년"이라는 글자가 떴다.' },
        { id: 'b', label: '"2050년 탄소 0"을 약속하고, 해마다 어디까지 왔는지 숫자로 밝힌다', short: '2050년, 해마다 공개', hint: '느리지만 다 보여 준다',
          won: -30, cost: '올해 30억 원. 그 뒤 해마다 10억 원',
          effect: { env: +5, people: +5, trust: +15 }, flags: ['promise_steady'],
          result: '회사 누리집에 "탄소 0까지 남은 길" 쪽이 생겼다. 해마다 1월이면 숫자가 바뀐다.' },
        { id: 'c', label: '약속은 하지 않고 돈을 아껴 둔다', short: '약속 안 하기', hint: '',
          won: 0, cost: '지금은 0원. 줄어드는 주문이 해마다 20억 원',
          effect: { env: -5, trust: -10 }, flags: ['promise_none'],
          result: '학생의 질문에 대표는 "열심히 하겠습니다"라고만 답했다.' },
      ],
    },
  ],
};

// 4장 마을: 3장 끝 모습에서 시작한다. 광장(신뢰)만 4장 결재가 다 끝난 뒤 바뀐다
export const WORLD_WAITS = { square: ['c4_bond', 'c4_staff', 'c4_coal', 'c4_promise'] };

// 4장 끝 둘러보기 "5년 동안 달라진 곳" — 2040년 모습(3장 끝)과 달라진 곳만
export const TOUR = {
  title: '5년 동안 달라진 곳',
  ok: '확인',
  again: '다시 보기',
  line: '{team}의 「{opt}」 결정',
  none: '5년이 지났지만, ENK 마을은 겉으로 보기에 2040년과 똑같다.',
  stops: [
    { id: 'factory', layer: 'factory', name: 'ENK 공장', shot: () => 'factory',
      part: (v) => (v.startsWith('leaky') ? 'leaky' : 'normal'),
      set: (cur, fin) => (fin.startsWith('leaky') ? 'leaky' : 'normal') + (cur.endsWith('_lab') ? '_lab' : ''),
      change: {
        normal: { why: ['coal_h2', 'coal_eaf', 'coal_import'], text: '마지막 석탄 가마가 꺼졌다. 관에서 새던 김도, 검은 연기도 멈췄다.' },
      } },
    { id: 'lab', layer: 'factory', name: '새 설비 공사장', shot: () => 'lab',
      part: (v) => (v.endsWith('_lab') ? 'lab' : 'none'),
      set: (cur, fin) => cur.replace(/_lab$/, '') + (fin.endsWith('_lab') ? '_lab' : ''),
      change: {
        lab: { why: ['coal_h2', 'coal_eaf'], text: '석탄 가마 자리에 새 설비 공사가 시작됐다. 큰 크레인이 섰다.' },
        none: { why: ['coal_import'], text: '공사장이 정리됐다. 쇳물은 외국에서 배로 들여온다.' },
      } },
    { id: 'office', layer: 'office', name: 'ML 본사', shot: () => 'office', change: {
      normal: { why: ['staff_school', 'staff_pay'], text: '새 직원들이 들어와서, 밤늦게까지 켜져 있던 사무실 불이 제때 꺼진다.' },
    } },
    { id: 'partner', layer: 'partner', name: '협력업체', shot: () => 'partner', change: {
      protest: { why: ['coal_import'], text: '석탄 가마 일감이 끊긴 협력업체 정문에 현수막이 걸렸다.' },
    } },
    { id: 'port', layer: 'port', name: '출하 부두', shot: () => 'port', change: {
      few_ships: { why: ['rating_fake'], text: '꾸민 등급이 들통나서 외국 손님 배가 줄었다. 크레인 두 대가 멈춰 섰다.' },
    } },
    { id: 'square', layer: 'square', name: 'ENK 마을 광장', shot: (v) => (v === 'cold' ? 'flyer' : 'square'), change: {
      warm: { meter: 'trust', text: 'ML 제철을 믿는 마음이 커졌다. 주민들이 작업복을 보면 먼저 인사한다.' },
      neutral: { meter: 'trust', text: '주민들의 마음이 예전 같지 않다. 반기지도, 미워하지도 않는다.' },
      cold: { meter: 'trust', text: 'ML 제철을 믿는 마음이 줄었다. 광장 게시판에 ML 제철을 비판하는 전단이 붙었다.' },
    } },
    { id: 'news', layer: 'news', name: '광장 전광판', shot: () => 'news', change: {
      ratingfake: { why: ['rating_fake'], text: '전광판에 "ESG 등급 꾸민 ML 제철, 들통" 뉴스가 나온다.' },
      import: { why: ['coal_import'], text: '전광판에 "굴뚝은 껐지만 쇳물은 외국에서… 탄소 떠넘기기 논란" 뉴스가 나온다.' },
      allin: { why: ['promise_all'], text: '전광판에 "ML 제철, 공장 한꺼번에 바꿔 2046년 탄소 0" 뉴스가 나온다.' },
      netzero: { why: ['promise_steady'], text: '전광판에 "ML 제철, 2050년 탄소 0 약속하고 해마다 숫자 공개" 뉴스가 나온다.' },
      lastcoal: { why: ['coal_h2', 'coal_eaf'], text: '전광판에 "ML 제철 마지막 석탄 가마 꺼져" 뉴스가 나온다.' },
      outsource: { why: ['staff_outsource'], text: '전광판에 "ML 제철 새 공장, 외국 업체가 맡는다" 뉴스가 나온다.' },
      school: { why: ['staff_school'], text: '전광판에 "해솔공고에 ML 제철 기술 교실" 뉴스가 나온다.' },
      greenbond: { why: ['green_bond'], text: '전광판에 "ML 제철 녹색 채권 받았다" 뉴스가 나온다.' },
      none: { why: [], text: '전광판에서 ML 제철 소식이 사라졌다. 날씨 예보만 나온다.' },
    } },
  ],
};

// 4장 끝 사진대지 "20년 뒤 ENK 마을" — 2040 → 2045
export const RECAP = {
  title: '20년 뒤 ENK 마을',
  same: '그대로',
  newsLabel: '전광판',
  places: [
    { id: 'factory', layer: 'factory', name: 'ENK 공장', fact: 'factory', shot: () => 'factory' },
    { id: 'office', layer: 'office', name: 'ML 본사', fact: 'office', shot: () => 'office' },
    { id: 'partner', layer: 'partner', name: '협력업체', fact: 'partner', shot: () => 'partner' },
    { id: 'drain', layer: 'river', name: '해솔강 배수구', fact: 'drain', shot: () => 'river' },
    { id: 'port', layer: 'port', name: '출하 부두', fact: 'port', shot: () => 'port' },
    { id: 'square', layer: 'square', name: 'ENK 마을 광장', fact: 'square', shot: () => 'square', meter: 'trust', news: true },
  ],
};

// 결산 보고서 「다른 길을 갔다면」 — 20년(결정 16개) 전체를 세 길로 다시 계산
// 세 길의 4장 고르기: 돈부터 = 가장 싼 것 · 무리 = 가장 크고 빠른 것 · 형편 = 통장을 보며 할 수 있는 것
export const COMPARE = {
  title: '다른 길을 갔다면',
  note: '같은 20년을 다른 결정으로 다시 계산했다.',
  rows: { cash: '2045년 통장', debt: '2045년 빌린 돈', yearly: '보통 해에 남는 돈', later: '이대로 5년 뒤 빌린 돈', goal: '팀 목표 선 위 막대' },
  // 표 아래 한 줄 — 세 길의 숫자가 실제로 이렇게 나오는지 검사했다(2026-12-13). 숫자를 바꾸면 다시 확인할 것
  lesson: '아끼기만 한 회사는 해마다 돈이 모자라서, 5년 뒤면 빚이 가장 크다. 무리한 회사는 빚이 많고 사람이 지쳤다. 형편에 맞게 꾸준히 한 회사가 돈도, 네 막대도 가장 튼튼하다.',
  paths: [
    { k: '돈부터 아낀 길', what: 'ESG는 나중에. 그때그때 가장 싼 선택', picks: 'accb' + 'cccc' + 'cbcc' + 'cacc' },
    { k: '무리하게 다 한 길', what: '가장 크고 가장 빠른 ESG만', picks: 'caaa' + 'aaaa' + 'baba' + 'abaa' },
    { k: '형편에 맞게 꾸준히 한 길', what: '통장을 보며 할 수 있는 ESG부터', picks: 'caaa' + 'baba' + 'bcab' + 'acab' },
  ],
};

// 마지막 장이라 「앞으로 돌아올 일」은 없다 — 대신 20년 마지막 결산
export const AHEAD = [];

// 우리 회사 20년 점수 (100점) — 마지막 결산 맨 위. 여러 팀이 각자 태블릿으로 해서 점수를 견준다
// (2026-12-13 사용자: "마지막 결산 때 우리 회사의 행적을 점수로 매길 수 있어? 여러 팀이 대결하게. 온라인으로 바꾸는 건 아니고,
//  점수가 나오면 각 팀이 몇 점이 나왔는지 확인하고 비교하려는 거야")
// 막대 점수: 장 끝 결산 네 번(2030·2035·2040·2045)의 막대를 더해서 ÷ 20(환경·사람·신뢰 20점씩), 돈은 ÷ 16(25점).
//  2045년 막대만 세면 처음에 강물을 버려 둔 회사도 나중에 100을 채워 만점이 나왔다 → 20년 내내 꾸준했는지를 센다.
//  마지막 결산의 「20년 동안 네 막대」 표 숫자를 더하면 학생이 직접 셈해 볼 수 있다.
// 정직 15점: 꾸민 일·떠넘긴 일 하나에 −5점. 나중에 스스로 밝혔으면(clear 표식) −2점. 0점 아래로는 안 내려간다.
export const SCORE = {
  title: '우리 회사 20년 점수',
  unit: '점',
  parts: [
    { k: 'env', label: '환경', max: 20, div: 5 },
    { k: 'people', label: '사람', max: 20, div: 5 },
    { k: 'trust', label: '신뢰', max: 20, div: 5 },
    { k: 'money', label: '돈', max: 25, div: 4 },
  ],
  honest: {
    label: '정직', max: 15, minus: 5, late: 2,
    items: [
      { flag: 'water_faked', k: '검사하는 날만 깨끗한 강물', clear: ['honest_report', 'green_bond'] },
      { flag: 'carbon_faked', k: '꾸민 탄소 숫자', clear: ['honest_report', 'green_bond'] },
      { flag: 'blame_partner', k: '협력업체 탓' },
      { flag: 'green_ad', k: '과장 광고', clear: ['green_bond'] },
      { flag: 'rating_fake', k: '꾸민 ESG 등급' },
      { flag: 'coal_import', k: '외국 쇳물로 탄소 떠넘기기' },
    ],
    lateNote: '나중에 밝힘',
    none: '꾸민 일, 떠넘긴 일이 없다',
  },
  rule: '막대 점수는 2030·2035·2040·2045년 막대를 더해서 ÷ 20 (돈은 ÷ 16). 정직은 15점에서 꾸민 일·떠넘긴 일 하나에 5점을 뺀다. 나중에 스스로 밝혔으면 2점만 뺀다.',
  others: '같은 규칙으로 센 다른 길',
};

// 20년 마지막 결산 (js/story.js showEnding) — 4장 결산 보고서 다음 화면
export const ENDING = {
  button: '20년 마지막 결산',      // 4장 결산 보고서 아래 버튼
  no: '20년 마지막 결산',
  title: '스무 해 뒤, ML 제철',
  over: '선 위',
  under: '선 아래',
  pass: '팀 목표를 지켰다',
  fail: '팀 목표를 다 지키지는 못했다',
  count: '네 막대 가운데 {n}개가 선 위',
  timelineTitle: '20년 동안 네 막대',
  timelineNote: '진한 숫자는 선 위, 흐린 숫자는 선 아래.',
  lessonsTitle: '20년이 알려 준 것',
  lessons: [
    { k: '방향은 정해져 있다', v: '법도, 손님도, 은행도, 일할 사람도 결국 ESG를 물었다. 미룬 회사는 같은 일을 더 비싸게, 더 급하게 했다.' },
    { k: '속도와 방법은 통장을 보고 정한다', v: '형편보다 크게 하면 빚이 늘고 사람이 다친다. 할 수 있는 것부터 해마다 하는 것이 오래간다.' },
    { k: '흉내 내지 말고, 멈추지 않는다', v: '꾸민 숫자와 과장 광고, 떠넘긴 탄소는 결국 들통났다. 작아도 진짜로 한 일이 돈과 믿음으로 돌아왔다.' },
  ],
  last: '착해 보이는 회사가 아니라, 꾸준한 회사가 스무 해를 버틴다.',
};

// 진짜 세상에서는 — 결산 보고서 맨 아래 실제 사례 카드 (2026-12-20 사용자: "실제 사례를 보여주는 거 좋다")
export const CASES = [
  { pic: 'green_bond', k: '녹색 채권은 쓸 곳이 정해진 빚이다', when: '2007년 · 유럽투자은행',
    v: '처음으로 녹색 채권을 냈다. 녹색 채권으로 빌린 돈은 환경에 좋은 일에만 써야 하고, 어디에 썼는지 밝혀야 한다. 지금은 나라와 회사들이 해마다 수백조 원어치를 낸다.' },
  { pic: 'carbon_zero', k: '나라도 2050년 탄소 중립을 약속했다', when: '2020년 · 한국',
    v: '한국은 2050년까지 탄소 중립을 이루겠다고 선언했고, 2030년까지 온실가스를 2018년보다 40% 줄이기로 정했다. 약속을 지키고 있는지 해마다 숫자로 따진다.' },
];

// 우리 팀 칭호 — 마지막 결산 점수 옆 (2026-12-20 사용자: "마지막 결산 보고서에 팀마다 칭호 좋다")
// 위에서부터 처음 맞는 하나를 준다. x = { s: 2045년 막대, line: 팀 목표 선, pass, debt: 2045년 빌린 돈, sco: scoreOf, fakes: 밝히지 않은 꾸민 일 수, best }
// best: 환경·사람·신뢰 가운데 2045년에 선 위인 것 중 20년 점수 비율이 가장 높은 것 (없으면 null)
export const TITLE = {
  label: '우리 팀 칭호',
  list: [
    { k: '스무 해를 버틴 회사', why: '네 막대를 모두 선 위로 끝내고, 꾸민 일도 없었다', when: (x) => x.pass && !x.sco.honest.minus.length },
    { k: '끝내 일어선 회사', why: '흔들린 해도 있었지만, 네 막대를 모두 선 위로 끝냈다', when: (x) => x.pass },
    // 아주 두드러진 흠(꾸민 일 셋 넘게 · 빚이 처음의 2.4배 넘게)이 먼저, 그다음 잘 지킨 것, 그다음 덜 두드러진 흠
    { k: '숫자를 꾸민 회사', why: '꾸민 숫자와 떠넘긴 일이 여러 번 들통났다', when: (x) => x.fakes >= 3 },
    { k: '빚으로 달린 녹색 회사', why: '환경은 지켰지만, 빌린 돈이 처음의 두 배를 넘었다', when: (x) => x.s.env >= x.line.env && x.debt >= 2400 },
    { k: '통장만 지킨 회사', why: '돈은 남겼지만, 환경·사람·신뢰가 선 아래다', when: (x) => x.s.money >= x.line.money && ['env', 'people', 'trust'].filter((k) => x.s[k] < x.line[k]).length >= 2 },
    { k: '사람을 지킨 회사', why: '스무 해 동안 일하는 사람과 일자리를 가장 잘 지켰다', when: (x) => x.best === 'people' && x.fakes < 2 },
    { k: '끝까지 정직한 회사', why: '꾸민 숫자도, 떠넘긴 일도 없이 믿음을 지켰다', when: (x) => x.best === 'trust' && !x.sco.honest.minus.length },
    { k: '해솔강을 되살린 회사', why: '스무 해 동안 강과 하늘을 가장 잘 지켰다', when: (x) => x.best === 'env' && x.fakes < 2 && x.debt < 2000 },
    { k: '믿을 수 있는 회사', why: '스무 해 동안 손님과 시민의 믿음을 가장 잘 지켰다', when: (x) => x.best === 'trust' && x.fakes < 2 },
    { k: '숫자를 꾸민 회사', why: '꾸민 숫자와 떠넘긴 일이 들통났다', when: (x) => x.fakes >= 2 },
    { k: '빚으로 달린 녹색 회사', why: '환경은 지켰지만, 빌린 돈이 처음의 두 배를 넘었다', when: (x) => x.s.env >= x.line.env && x.debt >= 2000 },
    { k: '해솔강을 되살린 회사', why: '스무 해 동안 강과 하늘을 가장 잘 지켰다', when: (x) => x.best === 'env' },
    { k: '다시 일어설 회사', why: '이번엔 선 위가 적었다. 다음 스무 해가 남았다', when: () => true },
  ],
};
