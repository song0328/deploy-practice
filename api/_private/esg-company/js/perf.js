/* ═══════════════════════════════════════════════════════════════
   perf.js — 5단계 저사양 다듬기: 3D가 느린 기기에서 화질을 한 단계씩 낮춘다
   · 화면이 바쁘게 그려지는 동안(카메라가 날거나 마을이 도는 화면)의 판 사이 간격을 windowMs(1.5초)씩 모아,
     가운데 값이 slowMs보다 긴 묶음이 두 번 이어지면 한 단계 낮춘다 (아주 느린 기기도 몇 초 안에 내려가게 판 수가 아니라 시간으로 모은다)
   · 한 번 내린 화질은 다시 올리지 않는다(오르내리며 깜빡이는 것이 더 거슬린다)
   · 화면이 막 바뀐 뒤·사진을 찍는 동안·처음 몇 초는 재지 않는다(hold)
   ═══════════════════════════════════════════════════════════════ */
/**
 * 화질 단계: 지금 해상도·그림자에서 시작해 해상도 1배 → 그림자 끔 → 해상도 0.75배. 바뀌는 것이 없는 단계는 뺀다
 * @param pr 지금 해상도 배율 · shadows 지금 그림자
 */
export function qualityLevels(pr, shadows) {
  const out = [{ pixelRatio: pr, shadows }];
  const push = (q) => { const l = out[out.length - 1]; if (q.pixelRatio !== l.pixelRatio || q.shadows !== l.shadows) out.push(q); };
  push({ pixelRatio: Math.min(pr, 1), shadows });
  push({ pixelRatio: Math.min(pr, 1), shadows: false });
  push({ pixelRatio: Math.min(pr, 0.75), shadows: false });
  return out;
}
/**
 * @param o.levels qualityLevels() · o.apply(level, i) 화질을 실제로 바꾼다
 * @param o.slowMs 이보다 긴 간격이 가운데 값이면 느린 것 · o.windowMs 이만큼(그린 시간)씩 모아 본다 · o.minFrames 적어도 이만큼은 모은다
 */
export function createGovernor({ levels, apply, slowMs = 30, windowMs = 1500, minFrames = 8, settleMs = 1500 }) {
  let lv = 0, frames = [], sum = 0, quietUntil = 0, bad = 0;
  const api = {
    get level() { return lv; },
    get quality() { return levels[lv]; },
    changes: [],                                   // 점검용: 언제 몇 단계로 내렸나
    /** ms 동안 재지 않는다 (화면 전환·사진 찍기·처음) */
    hold(ms, now = performance.now()) { quietUntil = Math.max(quietUntil, now + ms); frames = []; sum = 0; },
    /** 바쁘게 그린 판 하나의 간격(ms) */
    sample(dtMs, now = performance.now()) {
      if (lv >= levels.length - 1 || now < quietUntil || !(dtMs > 0) || dtMs > 250) return;   // 화면이 숨었다 돌아온 긴 간격은 뺀다
      frames.push(dtMs); sum += dtMs;
      if (sum < windowMs || frames.length < minFrames) return;
      const med = frames.slice().sort((a, b) => a - b)[frames.length >> 1];
      frames = []; sum = 0;
      if (med <= slowMs) { bad = 0; return; }
      if (++bad < 2) return;
      bad = 0; lv++;
      api.changes.push({ at: Math.round(now), level: lv, med: Math.round(med) });
      apply(levels[lv], lv);
      quietUntil = now + settleMs;
    },
  };
  return api;
}
