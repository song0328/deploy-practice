// 「진짜 세상에서는」 사례 카드 그림 (2026-12-22 사용자: "실제 사례 카드에 간단한 그림 같은 거 넣어 줘")
// 카드 앞면 맨 위 한 칸(300×110). 신문에 실린 삽화처럼: 납작한 색 + 먹선, 글자는 숫자·CO2·H2만.
// 회사 로고·국기 같은 진짜 표시는 그리지 않는다. story/ch*.js CASES의 pic 이름으로 찾는다.
const INK = '#2B2722';
const L = `stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
const T = (x, y, s, t, c = INK) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="700" fill="${c}" text-anchor="middle">${t}</text>`;
const sky = (c = '#E3EBEE') => `<rect width="300" height="110" fill="${c}"/>`;
const ground = (c = '#D9D1BD', y = 88) => `<rect y="${y}" width="300" height="${110 - y}" fill="${c}"/><path d="M0 ${y}H300" ${L}/>`;
const cloud = (pts, c) => pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
const car = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M0 39V25q2-6 10-7l20-1 14-14q3-3 8-3h32q6 0 10 6l10 12q8 1 10 7v14z" fill="${c}" ${L}/>
  <path d="M36 17l12-12h18v12zM70 5h16q3 0 5 3l7 9H70z" fill="#DCE8EE" ${L}/>
  <circle cx="24" cy="41" r="10" fill="${INK}"/><circle cx="24" cy="41" r="4" fill="#CFC8B8"/>
  <circle cx="92" cy="41" r="10" fill="${INK}"/><circle cx="92" cy="41" r="4" fill="#CFC8B8"/></g>`;
const flake = (x, y, r) => `<g transform="translate(${x} ${y})" stroke="#7E98A8" stroke-width="2" stroke-linecap="round">
  <path d="M0 -${r}V${r}M-${r * 0.87} -${r / 2}L${r * 0.87} ${r / 2}M-${r * 0.87} ${r / 2}L${r * 0.87} -${r / 2}"/></g>`;
const factory = (x, c = '#C9C0AE') => `<path d="M${x} 88V58l14-10v10l14-10v10l14-10v40z" fill="${c}" ${L}/><rect x="${x + 34}" y="34" width="8" height="18" fill="#B5AC99" ${L}/>`;
const turbine = (x, y, h, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0L-3 ${h}H3z" fill="#F4F1EA" ${L}/>
  <path d="M0 0L-3 -28L3 -27zM0 0L26 13L22 18zM0 0L-24 15L-25 9z" fill="#F4F1EA" ${L}/><circle r="3.5" fill="${INK}"/></g>`;
const svg = (body) => `<svg viewBox="0 0 300 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true" font-family="inherit">${body}</svg>`;

export const PICS = {
  /* 1장 폭스바겐: 검은 연기를 뿜는데 검사지는 합격 */
  fake_car: svg(`${sky()}${ground()}
    ${cloud([[24, 44, 10], [42, 50, 13], [62, 56, 14], [80, 62, 12], [96, 70, 8]], '#5E5852')}
    <rect x="100" y="73" width="10" height="5" fill="#8C8778" ${L}/>
    ${car(110, 40, 1, '#6E8FA8')}
    <rect x="238" y="22" width="48" height="62" rx="3" fill="#F6F1E4" ${L}/><rect x="252" y="16" width="20" height="10" rx="2" fill="#8C8778" ${L}/>
    <path d="M246 40h16M246 48h10" stroke="#B5AC99" stroke-width="2"/>
    <path d="M249 58l9 9 19-24" fill="none" stroke="#3E8A55" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`),
  /* 1장 중대재해처벌법: 안전모와 법정 망치 */
  helmet_law: svg(`${sky('#ECE7DA')}${ground()}
    <path d="M20 88V18M60 88V18M14 38h52M14 62h52" stroke="#9A927F" stroke-width="5" stroke-linecap="round"/>
    <path d="M92 78q0-38 38-40 38 2 38 40z" fill="#E3B23C" ${L}/><path d="M124 39h12v39h-12z" fill="#F0C75A" ${L}/>
    <path d="M80 78h100q2 8-6 8H86q-8 0-6-8z" fill="#C99628" ${L}/>
    <g transform="translate(0 -16) rotate(-28 244 54)"><rect x="216" y="40" width="56" height="22" rx="4" fill="#8A5A35" ${L}/>
      <path d="M228 40v22M260 40v22" stroke="${INK}" stroke-width="2"/><rect x="240" y="62" width="8" height="40" rx="2" fill="#A8774C" ${L}/></g>
    <rect x="200" y="80" width="64" height="9" rx="2" fill="#7A4F2E" ${L}/>`),
  /* 1장 탄소국경조정제도: 철을 싣고 가는 배, 국경에서 탄소 숫자표 */
  steel_ship: svg(`${sky()}<rect y="78" width="300" height="32" fill="#9DB9C6"/><path d="M0 78H300" ${L}/>
    <path d="M14 98q8-5 16 0t16 0M196 100q8-5 16 0t16 0M250 92q8-5 16 0t16 0" fill="none" stroke="#F4F1EA" stroke-width="2" stroke-linecap="round"/>
    <path d="M30 70h150l-12 20H42z" fill="#8B3A2E" ${L}/>
    <rect x="52" y="58" width="96" height="12" fill="#9AA3A8" ${L}/><rect x="60" y="47" width="80" height="11" fill="#B4BCC0" ${L}/>
    <path d="M60 52h80M52 64h96" stroke="#7F888D" stroke-width="1.5"/>
    <rect x="152" y="44" width="18" height="26" fill="#F2EEE4" ${L}/><rect x="157" y="49" width="8" height="7" fill="#A9C9DE"/>
    <path d="M232 88V14" ${L} stroke-width="3"/><rect x="234" y="16" width="52" height="32" fill="#3F5F8F" ${L}/>
    ${[...Array(10)].map((_, i) => `<circle cx="${(260 + 10 * Math.cos(i * Math.PI / 5)).toFixed(1)}" cy="${(32 + 10 * Math.sin(i * Math.PI / 5)).toFixed(1)}" r="1.8" fill="#E3B23C"/>`).join('')}
    <rect x="190" y="52" width="58" height="24" rx="3" fill="#F6F1E4" ${L}/><path d="M190 64l-8 0" ${L}/>${T(219, 70, 15, 'CO2')}
    <circle cx="268" cy="66" r="12" fill="#E3B23C" ${L}/><circle cx="268" cy="66" r="6.5" fill="none" stroke="#B88A22" stroke-width="2"/>`),
  /* 2장 미세먼지 계절관리제: 겨울, 발전소 굴뚝 하나는 쉬고 하나는 조금만 */
  winter_plant: svg(`${sky('#DCE2E6')}${ground('#F1F2EF')}
    <rect x="40" y="56" width="112" height="32" fill="#B9B1A0" ${L}/><path d="M52 70h12M76 70h12M100 70h12M124 70h12" stroke="${INK}" stroke-width="2"/>
    <rect x="58" y="22" width="16" height="34" fill="#D3CBB8" ${L}/><path d="M58 30h16" stroke="#BC3A2B" stroke-width="4"/>
    <rect x="100" y="28" width="16" height="28" fill="#D3CBB8" ${L}/><path d="M100 36h16" stroke="#BC3A2B" stroke-width="4"/>
    <circle cx="66" cy="12" r="9" fill="#F6F1E4" ${L}/><path d="M63 8v8M69 8v8" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
    ${cloud([[110, 20, 6], [120, 14, 5], [128, 9, 4]], '#ABA7A0')}
    ${flake(186, 30, 8)}${flake(222, 56, 10)}${flake(262, 26, 9)}${flake(276, 70, 7)}${flake(196, 78, 6)}`),
  /* 2장 하이브리트: 수소 → 연기 없는 가마(물방울만) → 철 → 자동차 */
  hydrogen_steel: svg(`${sky()}${ground()}
    <rect x="16" y="32" width="42" height="56" rx="18" fill="#DDE7F0" ${L}/>${T(37, 66, 16, 'H2', '#2C4F6B')}
    <path d="M58 72h30" stroke="#8C8778" stroke-width="6"/>
    <path d="M90 88l8-46h46l8 46z" fill="#8F8676" ${L}/><rect x="106" y="60" width="30" height="20" rx="2" fill="${INK}"/>
    <path d="M121 78q-10-6-4-14 2 4 5 4-1-6 5-10 0 8 4 10 4 6-2 10z" fill="#5BA3D9"/>
    <path d="M114 22q4 6 0 9-4-3 0-9zM130 12q4 6 0 9-4-3 0-9z" fill="#7FB6DC" ${L} stroke-width="1.5"/>
    <path d="M160 64h12" ${L}/><path d="M168 58l6 6-6 6" fill="none" ${L}/>
    <path d="M180 78l8-10h34l-8 10z" fill="#C4CBCF" ${L}/><path d="M180 78v8h34v-8M214 86l8-10v-8" fill="#9AA3A8" ${L}/>
    ${car(230, 58, 0.55, '#4E8A5C')}`),
  /* 3장 그린워싱 법: 나뭇잎 광고판을 돋보기로 보니 뒤에 검은 연기 */
  green_ad: svg(`${sky()}${ground()}
    <rect x="252" y="30" width="14" height="58" fill="#B5AC99" ${L}/>${cloud([[262, 22, 9], [276, 14, 8], [290, 10, 6]], '#5E5852')}
    <path d="M70 70v18M170 70v18" stroke="${INK}" stroke-width="4"/>
    <rect x="30" y="12" width="180" height="60" fill="#F6F1E4" ${L}/>
    <path d="M58 58q0-34 40-38-2 36-40 38z" fill="#5E9E66" ${L}/><path d="M58 58l26-26" stroke="${INK}" stroke-width="2"/>
    <path d="M112 30h70M112 42h56M112 54h64" stroke="#5E9E66" stroke-width="5" stroke-linecap="round"/>
    <circle cx="210" cy="60" r="24" fill="#EAF1F3" fill-opacity=".85" stroke="${INK}" stroke-width="5"/>
    ${cloud([[202, 62, 7], [212, 56, 8], [220, 64, 6]], '#5E5852')}
    <path d="M227 77l20 18" stroke="#6B4A2E" stroke-width="9" stroke-linecap="round"/>`),
  /* 3장 애플 공급망: 지붕에 태양광을 단 협력업체들이 줄로 이어져 휴대폰 하나 */
  supply_chain: svg(`${sky()}${ground()}
    ${factory(16)}${factory(84)}${factory(152)}
    <path d="M20 54l10-7M48 50l10-7M88 54l10-7M116 50l10-7M156 54l10-7M184 50l10-7" stroke="#2C4F6B" stroke-width="6" stroke-linecap="round"/>
    <path d="M58 76h26M126 76h26M194 76h40" stroke="${INK}" stroke-width="2" stroke-dasharray="5 4"/>
    <rect x="238" y="20" width="40" height="68" rx="7" fill="${INK}"/><rect x="243" y="28" width="30" height="50" rx="2" fill="#A9C9DE"/>
    <path d="M262 36l-10 16h8l-4 14 12-19h-8z" fill="#E3B23C" ${L} stroke-width="1.5"/>`),
  /* 3장 독일 석탄 끝내기: 멈춘 탄광 → 풍차 앞에서 일하는 사람 */
  coal_exit: svg(`${sky()}${ground()}
    <path d="M16 88q30-26 74 0z" fill="#3A3633" ${L}/>
    <path d="M36 88L54 20L72 88M42 64h24M46 46h16M42 64L62 46M66 64L46 46" fill="none" stroke="#7F786C" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="54" cy="20" r="10" fill="#E9E4D6" ${L}/>
    <circle cx="86" cy="22" r="11" fill="#F6F1E4" ${L}/><path d="M82 18l8 8M90 18l-8 8" stroke="#BC3A2B" stroke-width="3" stroke-linecap="round"/>
    <path d="M110 58h30" stroke="#4E8A5C" stroke-width="6" stroke-linecap="round"/><path d="M136 48l12 10-12 10z" fill="#4E8A5C"/>
    ${turbine(214, 34, 54)}${turbine(262, 52, 36, 0.75)}
    <circle cx="176" cy="56" r="7" fill="#E9C9A6" ${L}/><path d="M168 54q0-10 8-10t8 10z" fill="#E3B23C" ${L}/>
    <path d="M166 88v-18q0-6 10-6t10 6v18z" fill="#4E7FA8" ${L}/>`),
  /* 4장 녹색 채권: 나뭇잎 도장 증서 → 돈 → 태양광 */
  green_bond: svg(`${sky()}${ground()}
    <rect x="26" y="14" width="94" height="74" fill="#F6F1E4" ${L}/><rect x="32" y="20" width="82" height="62" fill="none" stroke="#B5AC99" stroke-width="1.5"/>
    <path d="M42 34h54M42 44h40M42 54h48" stroke="#B5AC99" stroke-width="3" stroke-linecap="round"/>
    <circle cx="96" cy="68" r="13" fill="#4E8A5C" ${L}/><path d="M90 74q0-12 12-13-1 12-12 13zM90 74l7-7" fill="#F6F1E4" stroke="#F6F1E4" stroke-width="1.5"/>
    ${[[140, 56], [160, 48], [180, 56]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#E3B23C" ${L}/>`).join('')}
    <circle cx="276" cy="20" r="10" fill="#E9C46A"/>
    <path d="M206 72l14-34h62l-14 34z" fill="#2C4F6B" ${L}/><path d="M213 55h62M227 38l-7 34M248 38l-7 34M268 38l-7 34" stroke="#8FB2CC" stroke-width="1.5"/>
    <path d="M240 72v16M232 88h18" ${L} stroke-width="3"/>`),
  /* 4장 한국 2050 탄소 중립: 해마다 줄어드는 막대, 2050년엔 0 */
  carbon_zero: svg(`${sky('#ECE7DA')}
    <path d="M30 84H286" ${L}/>
    <rect x="44" y="24" width="34" height="60" fill="#8C8778" ${L}/><rect x="112" y="48" width="34" height="36" fill="#A3A08E" ${L}/>
    <rect x="180" y="66" width="34" height="18" fill="#88A67E" ${L}/>
    <path d="M61 18L129 42L197 60L250 80" fill="none" stroke="#BC3A2B" stroke-width="2.5" stroke-dasharray="6 5"/>
    <circle cx="252" cy="80" r="9" fill="#F6F1E4" stroke="#4E8A5C" stroke-width="3"/>
    <path d="M252 71V44" ${L}/><path d="M252 44h24l-6 8 6 8h-24z" fill="#4E8A5C" ${L}/>
    ${T(61, 102, 13, '2018')}${T(129, 102, 13, '2030')}${T(197, 102, 13, '2040')}${T(252, 102, 13, '2050', '#3E7A4C')}`),
};
