/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { SpotV1 } from '@/api/spots';

import { parseVehicleHeightCm, spotPassesHeightFilter } from './height-filter.ts';

// 判定に使う項目だけを持つスポット。他の項目はこのロジックでは読まない
const spot = (s: Partial<SpotV1>) => s as SpotV1;
const car = (vehicleHeight: number | null, includeUnknownHeight = true) => ({
  vehicleHeight,
  includeUnknownHeight,
});

test('車高未設定ならどのスポットも通す', () => {
  assert.equal(spotPassesHeightFilter(spot({ maxVehicleHeight: 100 }), car(null)), true);
});

test('制限が車高より高ければ通し、同じか低ければ除外する', () => {
  assert.equal(spotPassesHeightFilter(spot({ maxVehicleHeight: 211 }), car(210)), true);
  assert.equal(spotPassesHeightFilter(spot({ maxVehicleHeight: 210 }), car(210)), false);
  assert.equal(spotPassesHeightFilter(spot({ maxVehicleHeight: 209 }), car(210)), false);
});

test('noHeightLimit は数値の制限より優先して通す', () => {
  assert.equal(
    spotPassesHeightFilter(spot({ noHeightLimit: true, maxVehicleHeight: 100 }), car(210)),
    true,
  );
});

test('高さ不明は includeUnknownHeight に従う', () => {
  assert.equal(spotPassesHeightFilter(spot({}), car(210, true)), true);
  assert.equal(spotPassesHeightFilter(spot({}), car(210, false)), false);
});

test('入力文字列の車高変換: 空・不正・0以下は null、小数は四捨五入', () => {
  assert.equal(parseVehicleHeightCm(''), null);
  assert.equal(parseVehicleHeightCm('abc'), null);
  assert.equal(parseVehicleHeightCm('0'), null);
  assert.equal(parseVehicleHeightCm('-5'), null);
  assert.equal(parseVehicleHeightCm('0.4'), null);
  assert.equal(parseVehicleHeightCm(' 210.6 '), 211);
});
