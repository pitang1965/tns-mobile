export type LatLng = {
  latitude: number;
  longitude: number;
};

export type MapRegion = LatLng & {
  latitudeDelta: number;
  longitudeDelta: number;
};

// react-native-maps(Android)は表示範囲が経度180°線をまたぐと、中心は正しいまま
// 幅を「本当の幅 - 360」の負値で返す(実機ログで確認)。負のまま地図に戻すと
// 北大西洋付近へ飛ぶため、幅だけ正の値に戻す
export function normalizeRegion(region: MapRegion): MapRegion {
  return {
    ...region,
    latitudeDelta: Math.abs(region.latitudeDelta),
    longitudeDelta: region.longitudeDelta < 0 ? region.longitudeDelta + 360 : region.longitudeDelta,
  };
}

const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;
// メルカトル図法の表示限界(±85.05°)に収めないと極で無限大になる
const mercY = (lat: number) =>
  Math.log(Math.tan(Math.PI / 4 + toRad(Math.max(-85.05, Math.min(85.05, lat))) / 2));
const mercLat = (y: number) => toDeg(2 * Math.atan(Math.exp(y)) - Math.PI / 2);

// 地図が返す中心緯度は上端と下端の緯度の平均で、ズームアウトするほど本当の
// 画面中心より南になる(メルカトル図法は北ほど引き伸ばされるため)。
// 上端・下端をメルカトル座標に直して平均し、本当の画面中心を求める
export function screenCenter(region: MapRegion): LatLng {
  const half = region.latitudeDelta / 2;
  return {
    latitude: mercLat((mercY(region.latitude + half) + mercY(region.latitude - half)) / 2),
    longitude: region.longitude,
  };
}

// 地図を作り直すときに渡す範囲。縮小の限界(スマホで幅およそ130〜150°)を超える範囲を渡すと、
// 地図は中心を南の海上へずらして表示する(実機で確認)。限界の内側の幅に縮め、
// 同じ縦横比・同じ画面中心の範囲にして渡す
const MAX_RESTORE_LONGITUDE_DELTA = 100;

export function restorableRegion(region: MapRegion): MapRegion {
  if (region.longitudeDelta <= MAX_RESTORE_LONGITUDE_DELTA) {
    return region;
  }
  const half = region.latitudeDelta / 2;
  const north = mercY(region.latitude + half);
  const south = mercY(region.latitude - half);
  const centerY = (north + south) / 2;
  const halfHeight = ((north - south) / 2) * (MAX_RESTORE_LONGITUDE_DELTA / region.longitudeDelta);
  const n = mercLat(centerY + halfHeight);
  const s = mercLat(centerY - halfHeight);
  return {
    latitude: (n + s) / 2,
    longitude: region.longitude,
    latitudeDelta: n - s,
    longitudeDelta: MAX_RESTORE_LONGITUDE_DELTA,
  };
}

const EARTH_RADIUS_KM = 6371;

// 直線距離(ハバーサイン)。「近い順」の定義はこの直線距離とする
export function distanceKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

export function formatDistanceKm(km: number): string {
  if (km < 10) {
    return `${km.toFixed(1)}km`;
  }
  return `${Math.round(km)}km`;
}

// 周辺施設(トイレ・コンビニ・入浴)までの距離。
// null は「不明」で「―」、0 は「敷地内にあるが場所不明」で「敷地内」と出し分ける
// (0m と表示すると距離0のバグに見えるため。意味の詳細はCONTEXT.md参照)
export function formatFacilityDistance(meters: number | undefined): string {
  if (meters == null) {
    return '―';
  }
  if (meters === 0) {
    return '敷地内';
  }
  if (meters < 1000) {
    return `${Math.round(meters)}m`;
  }
  return `${(meters / 1000).toFixed(1)}km`;
}
