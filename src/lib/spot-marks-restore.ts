// node --test では @/ エイリアスを解決できないため、値の import は相対パスにする
import {
  AllSpotMarks,
  type SpotMark,
  type SpotMarks,
  type SpotMarkState,
} from '../constants/spot-marks.ts';

// 保存済みの印を読み込む。壊れたJSONは空、不正な項目は捨てる
export function parseMarks(raw: string): SpotMarks {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }
  if (parsed == null || typeof parsed !== 'object') {
    return {};
  }
  const out: SpotMarks = {};
  for (const [spotId, value] of Object.entries(parsed)) {
    const entry = value as { mark?: unknown; updatedAt?: unknown };
    if (AllSpotMarks.includes(entry?.mark as SpotMark)) {
      out[spotId] = {
        mark: entry.mark as SpotMark,
        updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : '',
      };
    }
  }
  return out;
}

// 復元結果に、復元前の操作(pending)を後勝ちで重ねる。
// 外した印は保存データからも消し、付けた印は current(画面上の最新)を優先する
export function mergePendingMarks(
  restored: SpotMarks,
  pending: Record<string, SpotMarkState>,
  current: SpotMarks,
): SpotMarks {
  const merged: SpotMarks = { ...restored };
  for (const [spotId, state] of Object.entries(pending)) {
    if (state === 'none') {
      delete merged[spotId];
    } else {
      merged[spotId] = current[spotId] ?? merged[spotId];
    }
  }
  return merged;
}
