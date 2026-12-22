/* 20년 회사 — 안건을 들고 온 사람의 증명사진.
   마을 사람(world.js person)과 같은 블록 모양에 얼굴만 조금 더 얹는다: 눈·눈썹·코·입·귀, 머리 모양, 모자, 안경.
   찍는 일은 world.renderTo(장면, 카메라, w, h)가 한다(같은 렌더러를 쓴다). 무작위 없음: 같은 look이면 늘 같은 사진.

   look (ch1.mjs decisions[].from.look):
     skin 피부 · hair 머리색 · style 'short' | 'bob' | 'bun' | 'perm' | 'crop'
     hat null | 'helmet' | 'bucket'  · hatColor · glasses true/false
     jacket 겉옷 · shirt 셔츠 · tie 넥타이(없으면 null) · stripe 작업복 반사띠(없으면 null)
     brows 'flat' | 'worried' | 'stern' · mouth 'flat' | 'down' | 'smile' · lines 주름 · stubble 수염 자국 */

const BG = '#C7D3DB';          // 증명사진 뒤 판: 옅은 회청색

export function portraitScene(T, look) {
  const lin = (hex) => new T.Color(hex).convertSRGBToLinear();
  const mats = new Map();
  const mat = (hex) => { if (!mats.has(hex)) mats.set(hex, new T.MeshLambertMaterial({ color: lin(hex) })); return mats.get(hex); };
  const geo = new T.BoxGeometry(1, 1, 1);
  const scene = new T.Scene();
  scene.background = new T.Color(BG);    // 뒤 판은 출력 색 그대로(밝게)
  const bust = new T.Group();
  scene.add(bust);
  /** 상자: 크기 w h d, 가운데 x y z, 색, z축 기울기 */
  const B = (w, h, d, x, y, z, col, rz = 0, parent = bust) => {
    const m = new T.Mesh(geo, mat(col));
    m.scale.set(w, h, d); m.position.set(x, y, z); m.rotation.z = rz;
    parent.add(m); return m;
  };
  const L = Object.assign({ skin: '#EBC6A0', hair: '#2B2118', style: 'short', hat: null, hatColor: '#E3B23C', glasses: false,
    jacket: '#34405A', shirt: '#F2F0EA', tie: null, stripe: null, brows: 'flat', mouth: 'flat', lines: false, stubble: false }, look);
  const darker = (hex, k) => { const c = new T.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };
  const FZ = 0.46;             // 얼굴 앞면

  /* 어깨·옷 */
  B(2.5, 1.3, 1.0, 0, -1.42, -0.05, L.jacket);
  B(0.62, 0.72, 0.1, 0, -1.08, 0.46, L.shirt);                         // 앞섶
  if (L.tie) { B(0.16, 0.6, 0.06, 0, -1.12, 0.52, L.tie); B(0.2, 0.12, 0.07, 0, -0.84, 0.52, L.tie); }
  if (!L.stripe) { const lp = darker(L.jacket, 0.82); B(0.16, 0.8, 0.06, -0.36, -1.12, 0.53, lp, -0.38); B(0.16, 0.8, 0.06, 0.36, -1.12, 0.53, lp, 0.38); }   // 깃
  else B(0.5, 0.1, 0.12, 0, -0.78, 0.44, L.shirt);                     // 깃
  if (L.stripe) B(2.52, 0.1, 1.02, 0, -1.22, -0.05, L.stripe);       // 작업복 가슴 반사띠
  /* 목·머리 */
  B(0.44, 0.42, 0.42, 0, -0.62, 0, darker(L.skin, 0.9));
  B(1.0, 1.06, 0.92, 0, 0, 0, L.skin);
  B(0.12, 0.26, 0.2, -0.55, -0.02, -0.02, darker(L.skin, 0.94));
  B(0.12, 0.26, 0.2, 0.55, -0.02, -0.02, darker(L.skin, 0.94));
  /* 얼굴 */
  const eye = '#2A2420';
  B(0.13, 0.13, 0.04, -0.22, 0.06, FZ, eye);
  B(0.13, 0.13, 0.04, 0.22, 0.06, FZ, eye);
  B(0.04, 0.04, 0.02, -0.19, 0.09, FZ + 0.025, '#F4F1EA');            // 눈빛
  B(0.04, 0.04, 0.02, 0.25, 0.09, FZ + 0.025, '#F4F1EA');
  const tilt = { flat: 0, worried: 0.32, stern: -0.3 }[L.brows] || 0;
  const browCol = L.hat === 'helmet' ? darker(L.hair, 1) : L.hair;
  B(0.26, 0.06, 0.04, -0.22, 0.25 + (L.brows === 'stern' ? -0.02 : 0), FZ + 0.01, browCol, tilt);    // worried: 안쪽 끝이 올라감
  B(0.26, 0.06, 0.04, 0.22, 0.25 + (L.brows === 'stern' ? -0.02 : 0), FZ + 0.01, browCol, -tilt);
  B(0.13, 0.2, 0.12, 0, -0.08, FZ + 0.03, darker(L.skin, 0.9));         // 코
  const lip = '#9A5446';
  if (L.mouth === 'flat') B(0.28, 0.05, 0.03, 0, -0.3, FZ, lip);
  else {
    const up = L.mouth === 'smile' ? -1 : 1;                             // 입꼬리가 내려가면 시무룩(1), 올라가면 웃음(-1)
    B(0.16, 0.05, 0.03, 0, -0.29, FZ, lip);
    B(0.09, 0.05, 0.03, -0.115, -0.29 - 0.018 * up, FZ, lip, 0.4 * up);
    B(0.09, 0.05, 0.03, 0.115, -0.29 - 0.018 * up, FZ, lip, -0.4 * up);
  }
  if (L.lines) { const ln = darker(L.skin, 0.84); B(0.14, 0.025, 0.02, -0.22, -0.04, FZ + 0.005, ln); B(0.14, 0.025, 0.02, 0.22, -0.04, FZ + 0.005, ln); B(0.36, 0.025, 0.02, 0, 0.36, FZ + 0.005, ln); }
  if (L.stubble) B(0.9, 0.13, 0.04, 0, -0.45, FZ - 0.012, darker(L.skin, 0.86));   // 턱 끝 수염 자국
  if (L.glasses) {
    const g = '#2D2A28';
    for (const sx of [-1, 1]) {
      const cx = sx * 0.22;
      B(0.32, 0.035, 0.03, cx, 0.17, FZ + 0.07, g); B(0.32, 0.035, 0.03, cx, -0.05, FZ + 0.07, g);
      B(0.035, 0.25, 0.03, cx - 0.16, 0.06, FZ + 0.07, g); B(0.035, 0.25, 0.03, cx + 0.16, 0.06, FZ + 0.07, g);
      B(0.03, 0.03, 0.5, sx * 0.39, 0.12, FZ - 0.18, g);
    }
    B(0.12, 0.03, 0.03, 0, 0.12, FZ + 0.07, g);
  }
  /* 머리카락 */
  const H = L.hair;
  if (L.style === 'crop') {
    B(1.04, 0.1, 0.96, 0, 0.56, -0.01, H);
    B(1.04, 0.5, 0.12, 0, 0.3, -0.44, H);
  } else if (L.style === 'perm') {
    for (const [x, y, z, s] of [[-0.36, 0.56, 0.2, 0.42], [0, 0.6, 0.24, 0.42], [0.36, 0.56, 0.2, 0.42], [-0.4, 0.56, -0.2, 0.44], [0, 0.62, -0.2, 0.46], [0.4, 0.56, -0.2, 0.44],
      [-0.56, 0.28, -0.1, 0.36], [0.56, 0.28, -0.1, 0.36], [-0.5, 0.18, -0.36, 0.4], [0.5, 0.18, -0.36, 0.4], [0, 0.26, -0.48, 0.44]]) B(s, s * 0.9, s, x, y, z, H);
  } else {
    B(1.06, 0.22, 0.98, 0, 0.6, -0.01, H);                               // 윗머리
    B(1.06, 0.72, 0.2, 0, 0.26, -0.42, H);                               // 뒷머리
    B(0.12, 0.42, 0.84, -0.53, 0.33, -0.04, H); B(0.12, 0.42, 0.84, 0.53, 0.33, -0.04, H);
    if (L.style === 'short') B(1.06, 0.16, 0.12, 0.06, 0.47, 0.45, H, -0.08);   // 앞머리를 살짝 옆으로
    if (L.style === 'bob') {
      B(1.06, 0.16, 0.12, 0, 0.47, 0.45, H);
      B(0.16, 0.86, 0.9, -0.56, 0.02, -0.02, H); B(0.16, 0.86, 0.9, 0.56, 0.02, -0.02, H);
      B(1.1, 0.9, 0.22, 0, 0.0, -0.44, H);
    }
    if (L.style === 'bun') { B(1.06, 0.1, 0.1, 0, 0.52, 0.45, H); B(0.42, 0.4, 0.4, 0, 0.62, -0.5, H); }
  }
  /* 모자 */
  if (L.hat === 'helmet') {
    B(1.16, 0.4, 1.08, 0, 0.72, -0.02, L.hatColor);
    B(0.9, 0.16, 0.86, 0, 0.98, -0.02, L.hatColor);
    B(1.22, 0.07, 1.22, 0, 0.53, 0.04, L.hatColor);
    B(0.16, 0.5, 0.06, 0, 0.8, 0.55, darker(L.hatColor, 0.85));          // 가운데 줄
  } else if (L.hat === 'bucket') {
    B(1.1, 0.34, 1.02, 0, 0.72, -0.02, L.hatColor);
    B(1.52, 0.06, 1.42, 0, 0.55, 0.02, L.hatColor, 0);
  }
  bust.rotation.y = -0.16;     // 살짝 비스듬히(증명사진처럼 거의 정면)

  /* 빛: 사진관 조명 — 위·앞 왼쪽 키, 오른쪽 옅은 보조 */
  scene.add(new T.HemisphereLight(lin('#F4F0E8'), lin('#8C8270'), 0.72));
  const key = new T.DirectionalLight(lin('#FFF3E2'), 0.85); key.position.set(-3, 4, 6); scene.add(key);
  const fill = new T.DirectionalLight(lin('#DDE7F0'), 0.28); fill.position.set(4, 1, 3); scene.add(fill);

  const camera = new T.PerspectiveCamera(20, 3 / 4, 0.1, 50);
  camera.position.set(0, 0.25, 8.4);
  camera.lookAt(0, -0.2, 0);
  const dispose = () => { geo.dispose(); for (const m of mats.values()) m.dispose(); };
  return { scene, camera, dispose };
}
