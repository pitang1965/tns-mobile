/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mergePendingMarks, parseMarks } from './spot-marks-restore.ts';

const saved = {
  a: { mark: 'want', updatedAt: '2026-01-01T00:00:00.000Z' },
  b: { mark: 'visited', updatedAt: '2026-01-01T00:00:00.000Z' },
} as const;

test('読み込み前に外した印は、保存データからも消える', () => {
  const merged = mergePendingMarks({ ...saved }, { a: 'none' }, {});
  assert.deepEqual(merged, { b: saved.b });
});

test('読み込み前に付けた印は、保存データより優先される', () => {
  const now = { mark: 'again', updatedAt: '2026-02-01T00:00:00.000Z' } as const;
  const merged = mergePendingMarks({ ...saved }, { a: 'again' }, { a: now });
  assert.deepEqual(merged, { a: now, b: saved.b });
});

test('壊れたデータは捨て、正しい印だけ残す', () => {
  assert.deepEqual(parseMarks('{not json'), {});
  assert.deepEqual(parseMarks('null'), {});
  assert.deepEqual(parseMarks('"text"'), {});
  const raw = JSON.stringify({
    ...saved,
    c: { mark: 'unknown' },
    d: null,
    e: { mark: 'again', updatedAt: 123 },
  });
  assert.deepEqual(parseMarks(raw), { ...saved, e: { mark: 'again', updatedAt: '' } });
});
