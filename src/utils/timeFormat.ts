/**
 * 時刻フォーマットユーティリティ
 */

/** ms → mm:ss.SSS */
export function formatTime(ms: number): string {
    const totalSec = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSec / 60);
    const seconds = totalSec % 60;
    const millis = Math.floor(ms % 1000);
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
}

/** ms → mm:ss (短縮) */
export function formatTimeShort(ms: number): string {
    const totalSec = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSec / 60);
    const seconds = totalSec % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/** ms差分 → 秒表示 */
export function formatDuration(ms: number): string {
    return `${(ms / 1000).toFixed(1)}s`;
}

/** UUID生成 */
export function generateId(): string {
    return crypto.randomUUID();
}
