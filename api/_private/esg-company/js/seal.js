/* 팀 도장 — 이모지 대신 직접 그리는 팀 표식. 게임 화면(js/story.js)과 시안(mockups/)이 같이 쓴다.
   팀마다 모양이 다르다: 대표 네모(직인) · 환경 동그라미 · 인사 타원 · 재무 모서리 깎은 네모.
   색만이 아니라 모양으로도 구별되게(태블릿을 넘겨받는 순간 한눈에). */

export const TEAMS = {
  ceo: { name: '대표', chars: ['대', '표'], shape: 'square' },
  env: { name: '환경팀', chars: ['환', '경'], shape: 'round' },
  hr: { name: '인사팀', chars: ['인', '사'], shape: 'oval' },
  fin: { name: '재무팀', chars: ['재', '무'], shape: 'cut' },
};

let uid = 0;

/**
 * @param {string} team ceo|env|hr|fin
 * @param {object} o ink 색, rough 번짐(0~1), weight 'full'|'outline'|'faint', rotate 도
 */
export function sealSVG(team, o = {}) {
  const t = TEAMS[team];
  const ink = o.ink || '#2B6447';
  const rough = o.rough ?? 0.6;
  const id = 'sl' + (++uid);
  const mode = o.mode || 'full';         // full: 찍힌 도장 · outline: 빈 자리 · ghost: 흐린 자국
  const S = 100;                         // 보기 상자 100×100
  let outer, inner;
  if (t.shape === 'round') {
    outer = `<circle cx="50" cy="50" r="45.5" fill="none" stroke="currentColor" stroke-width="6.5"/>`;
    inner = `<circle cx="50" cy="50" r="37" fill="none" stroke="currentColor" stroke-width="1.6"/>`;
  } else if (t.shape === 'oval') {
    outer = `<ellipse cx="50" cy="50" rx="36" ry="46" fill="none" stroke="currentColor" stroke-width="6"/>`;
    inner = `<ellipse cx="50" cy="50" rx="29" ry="38.5" fill="none" stroke="currentColor" stroke-width="1.5"/>`;
  } else if (t.shape === 'cut') {
    const p = (m) => `M${m + 12},${m} H${S - m - 12} L${S - m},${m + 12} V${S - m - 12} L${S - m - 12},${S - m} H${m + 12} L${m},${S - m - 12} V${m + 12} Z`;
    outer = `<path d="${p(5)}" fill="none" stroke="currentColor" stroke-width="6"/>`;
    inner = `<path d="${p(13)}" fill="none" stroke="currentColor" stroke-width="1.5"/>`;
  } else {
    outer = `<rect x="5" y="5" width="90" height="90" fill="none" stroke="currentColor" stroke-width="7"/>`;
    inner = `<rect x="13.5" y="13.5" width="73" height="73" fill="none" stroke="currentColor" stroke-width="1.5"/>`;
  }
  // 두 글자를 세로로. 도장 글씨처럼 꽉 차게 (명조 가장 굵은 것)
  const fs = t.shape === 'oval' ? 30 : 31;
  const text = `<g font-family="'Noto Serif KR', serif" font-weight="900" font-size="${fs}" text-anchor="middle" fill="currentColor">
      <text x="50" y="${t.shape === 'oval' ? 46 : 47}" textLength="${fs * 0.96}" lengthAdjust="spacingAndGlyphs">${t.chars[0]}</text>
      <text x="50" y="${t.shape === 'oval' ? 78 : 77}" textLength="${fs * 0.96}" lengthAdjust="spacingAndGlyphs">${t.chars[1]}</text>
    </g>`;
  const filter = rough > 0 ? `
    <filter id="${id}" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="${o.seed ?? 3}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="${(2.2 * rough).toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.11" numOctaves="3" seed="${(o.seed ?? 3) + 7}" result="m"/>
      <feColorMatrix in="m" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -30 ${(30 * (0.78 - 0.1 * rough)).toFixed(2)}" result="mask"/>
      <feComposite in="d" in2="mask" operator="in"/>
    </filter>` : '';
  const op = mode === 'ghost' ? 0.16 : 1;
  const dash = mode === 'outline';
  const body = dash
    ? outer.replace('stroke-width="', 'stroke-dasharray="5 5" stroke-width="0.4" data-w="')
    : `${outer}${inner}${text}`;
  return `<svg class="seal seal-${team}" viewBox="0 0 100 100" aria-hidden="true" style="color:${ink};opacity:${op}${o.rotate ? `;transform:rotate(${o.rotate}deg)` : ''}">
    <defs>${filter}</defs>
    <g ${rough > 0 ? `filter="url(#${id})"` : ''}>${body}</g>
  </svg>`;
}

/** 회사 표식 — 해(원)와 강(가로 띠 둘). 3D 간판과 같은 모양 */
export function companyMark(color = '#2C4F6B') {
  const id = 'cm' + (++uid);              // 한 화면에 여러 번 그려도 id가 겹치지 않게
  return `<svg class="mark" viewBox="0 0 24 24" aria-hidden="true">
    <defs><mask id="${id}"><rect width="24" height="24" fill="#fff"/><rect x="0" y="13.2" width="24" height="1.9" fill="#000"/><rect x="0" y="17.1" width="24" height="1.9" fill="#000"/></mask></defs>
    <circle cx="12" cy="12" r="11" fill="${color}" mask="url(#${id})"/>
  </svg>`;
}

/** 손잡이 달린 도장 (서 있는 모습). 결재 칸 위에 떠 있다가 누르면 찍힌다 */
export function stampSVG(team, { flat = false } = {}) {
  const c = { env: ['#1F4B35', '#2F6A4B', '#5C9877'], ceo: ['#1B1916', '#2E2A25', '#5A544B'], hr: ['#8C401C', '#BF5F2C', '#DE8C5C'], fin: ['#1E3A58', '#2D5179', '#5F86AF'] }[team];
  const id = 's' + (++uid);
  if (flat) {
    return `<svg class="stamp" viewBox="0 0 64 88" aria-hidden="true">
      <ellipse cx="32" cy="82" rx="24" ry="5" fill="rgba(20,30,25,.18)"/>
      <path d="M14 44 h36 v26 a18 6 0 0 1 -36 0 z" fill="${c[1]}"/>
      <rect x="14" y="62" width="36" height="4" fill="#E9E4D6" opacity=".9"/>
      <path d="M22 44 c0-14 -6-18 -6-26 a16 14 0 0 1 32 0 c0 8 -6 12 -6 26 z" fill="${c[1]}"/>
      <ellipse cx="32" cy="44" rx="18" ry="5" fill="${c[0]}"/>
      <path d="M24 12 a10 8 0 0 1 12 -4" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>
    </svg>`;
  }
  return `<svg class="stamp" viewBox="0 0 64 88" aria-hidden="true">
    <defs>
      <linearGradient id="${id}b" x1="0" x2="1">
        <stop offset="0" stop-color="${c[0]}"/><stop offset=".38" stop-color="${c[2]}"/><stop offset=".62" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[0]}"/>
      </linearGradient>
      <linearGradient id="${id}g" x1="0" x2="1">
        <stop offset="0" stop-color="#7A5B25"/><stop offset=".4" stop-color="#E2C27A"/><stop offset="1" stop-color="#7A5B25"/>
      </linearGradient>
      <radialGradient id="${id}h" cx=".38" cy=".3" r=".75">
        <stop offset="0" stop-color="${c[2]}"/><stop offset=".55" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[0]}"/>
      </radialGradient>
    </defs>
    <path d="M14 46 h36 v24 a18 6 0 0 1 -36 0 z" fill="url(#${id}b)"/>
    <path d="M14 63 h36 v5 a18 6 0 0 1 -36 0 z" fill="url(#${id}g)"/>
    <path d="M21 46 c0-13 -7-17 -7-26 a18 15 0 0 1 36 0 c0 9 -7 13 -7 26 z" fill="url(#${id}h)"/>
    <ellipse cx="32" cy="46" rx="18" ry="5.2" fill="${c[0]}" opacity=".55"/>
  </svg>`;
}
