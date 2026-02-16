/**
 * フィールドレイアウト定義
 * objectPlacement.py から移植（ノーツ側半分のみ）
 *
 * フィールド全体: 3500 x 7000 mm
 * 表示範囲: X=0~3500, Y=3500~7000 (ノーツ側)
 */

export const FIELD = {
    // Full field
    fullWidth: 3500,   // mm (X方向)
    fullHeight: 7000,  // mm (Y方向)

    // 表示範囲（ノーツ側半分）
    viewMinX: 0,
    viewMaxX: 3500,
    viewMinY: 3500,
    viewMaxY: 7000,

    get viewWidth() { return this.viewMaxX - this.viewMinX; },
    get viewHeight() { return this.viewMaxY - this.viewMinY; },
} as const;

// スコアボックス (center coords, size 550x550)
export const SCORE_BOXES = [
    { color: 'blue' as const, cx: 1750, cy: 3500, size: 550 },
    { color: 'red' as const, cx: 1274, cy: 5538, size: 550 },   // 924+350, 7000-1462
    { color: 'yellow' as const, cx: 2150, cy: 1812, size: 550 },   // 1800+350, 1462+350
];

// ノーツライン (ノーツが配置される線)
export const NOTE_LINES = [
    {
        id: 'white',
        color: '#ffffff',
        startX: 262,
        startY: 7000 - 262 - 19,  // 6719
        endX: 262 + 2900,          // 3162
        endY: 7000 - 262 - 19,    // 6719
    },
    {
        id: 'wood',
        color: '#8B4513',
        startX: 924,
        startY: 7000 - 1462 - 19, // 5519
        endX: 3500,
        endY: 7000 - 1462 - 19,   // 5519
    },
];

// ノーツ初期配置（objectPlacement.py のロジックを静的化）
export const DEFAULT_NOTE_PLACEMENTS = [
    // Note 0: left side of white line
    { noteId: 0, color: 'R' as const, x: 262, y: 6719 },
    // Notes 1-8: right side of white line, spread out
    { noteId: 1, color: 'R' as const, x: 662, y: 6719 },
    { noteId: 2, color: 'R' as const, x: 1062, y: 6719 },
    { noteId: 3, color: 'B' as const, x: 1462, y: 6719 },
    { noteId: 4, color: 'B' as const, x: 1862, y: 6719 },
    { noteId: 5, color: 'B' as const, x: 2262, y: 6719 },
    { noteId: 6, color: 'Y' as const, x: 2662, y: 6719 },
    { noteId: 7, color: 'Y' as const, x: 2862, y: 6719 },
    { noteId: 8, color: 'Y' as const, x: 3062, y: 6719 },
];

// ランドマーク定義用の事前定義ポイント
export const LANDMARK_PRESETS = [
    { name: 'スタートゾーン', x: 350, y: 6500 },
    { name: 'スコアエリア赤', x: 1274, y: 5538 },
    { name: 'スコアエリア青', x: 1750, y: 3500 },
];

/**
 * フィールド座標 → キャンバス座標変換
 */
export function fieldToCanvas(
    fieldX: number,
    fieldY: number,
    canvasWidth: number,
    canvasHeight: number,
): { cx: number; cy: number } {
    const scaleX = canvasWidth / FIELD.viewWidth;
    const scaleY = canvasHeight / FIELD.viewHeight;
    const scale = Math.min(scaleX, scaleY);

    const pixelW = FIELD.viewWidth * scale;
    const pixelH = FIELD.viewHeight * scale;
    const offsetX = (canvasWidth - pixelW) / 2;
    const offsetY = (canvasHeight - pixelH) / 2;

    return {
        cx: offsetX + (fieldX - FIELD.viewMinX) * scale,
        cy: offsetY + (FIELD.viewMaxY - fieldY) * scale,  // Y 反転
    };
}

/**
 * キャンバス座標 → フィールド座標変換
 */
export function canvasToField(
    cx: number,
    cy: number,
    canvasWidth: number,
    canvasHeight: number,
): { fieldX: number; fieldY: number } {
    const scaleX = canvasWidth / FIELD.viewWidth;
    const scaleY = canvasHeight / FIELD.viewHeight;
    const scale = Math.min(scaleX, scaleY);

    const pixelW = FIELD.viewWidth * scale;
    const pixelH = FIELD.viewHeight * scale;
    const offsetX = (canvasWidth - pixelW) / 2;
    const offsetY = (canvasHeight - pixelH) / 2;

    return {
        fieldX: (cx - offsetX) / scale + FIELD.viewMinX,
        fieldY: FIELD.viewMaxY - (cy - offsetY) / scale,
    };
}

/**
 * mm → キャンバスピクセル変換
 */
export function mmToPixel(
    mm: number,
    canvasWidth: number,
    canvasHeight: number,
): number {
    const scaleX = canvasWidth / FIELD.viewWidth;
    const scaleY = canvasHeight / FIELD.viewHeight;
    return mm * Math.min(scaleX, scaleY);
}
