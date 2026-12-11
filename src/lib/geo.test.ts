/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { normalizeRegion, restorableRegion, screenCenter } from './geo.ts';

test('通常の表示範囲はそのまま', () => {
  const r = { latitude: 36.5, longitude: 137, latitudeDelta: 16, longitudeDelta: 14 };
  assert.deepEqual(normalizeRegion(r), r);
});

test('経度180°線をまたいだときの負の幅を、中心はそのままで本当の幅に戻す', () => {
  // 実機(Android)ログの値: 中心は日本のまま、幅102°が -257.75° で返る
  const r = { latitude: 23.5, longitude: 139.1, latitudeDelta: 92.2, longitudeDelta: -257.75 };
  assert.deepEqual(normalizeRegion(r), {
    latitude: 23.5,
    longitude: 139.1,
    latitudeDelta: 92.2,
    longitudeDelta: 102.25,
  });
});

test('ズームアウト時の画面中心: 南にずれた中心緯度から本当の中心を求める', () => {
  // 実機ログ: 北緯35.14°を中心に縮小し、幅61°で中心緯度が30.19°と返った
  const r = {
    latitude: 30.185504442369336,
    longitude: 139.1,
    latitudeDelta: 58.27930309773434,
    longitudeDelta: 61.46,
  };
  const c = screenCenter(r);
  assert.ok(Math.abs(c.latitude - 35.14) < 0.05, `latitude=${c.latitude}`);
  assert.equal(c.longitude, 139.1);
});

test('拡大時の画面中心は返された中心とほぼ同じ', () => {
  const r = { latitude: 35.14, longitude: 139.1, latitudeDelta: 0.83, longitudeDelta: 0.85 };
  assert.ok(Math.abs(screenCenter(r).latitude - 35.14) < 0.01);
});

test('地図を作り直すとき: 縮小の限界を超える範囲は、同じ画面中心のまま幅を縮めて渡す', () => {
  // 実機ログ: 最大まで縮小した状態(画面中心は北緯35.14°)
  const r = {
    latitude: 16.65055355869543,
    longitude: 139.1,
    latitudeDelta: 120.29548754580733,
    longitudeDelta: 144.64294239878654,
  };
  const restored = restorableRegion(r);
  assert.equal(restored.longitudeDelta, 100);
  assert.equal(restored.longitude, 139.1);
  const c = screenCenter(restored);
  assert.ok(Math.abs(c.latitude - 35.14) < 0.05, `latitude=${c.latitude}`);
});

test('地図を作り直すとき: 限界の内側の範囲はそのまま渡す', () => {
  const r = { latitude: 35.14, longitude: 139.1, latitudeDelta: 0.83, longitudeDelta: 0.85 };
  assert.equal(restorableRegion(r), r);
});
