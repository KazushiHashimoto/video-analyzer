// ノーツ色
export type NoteColor = 'R' | 'B' | 'Y';

// イベント種別
export type NoteEventType = 'Collect' | 'Store' | 'Reload' | 'Throw';

// ノーツイベント
export interface NoteEvent {
    id: string;
    noteId: number;       // 0-8
    noteColor: NoteColor;
    eventType: NoteEventType;
    timestamp: number;    // ms (動画再生時刻)
}

// ノーツ配置
export interface NotePlacement {
    noteId: number;       // 0-8
    color: NoteColor;
    x: number;            // mm
    y: number;            // mm
}

// ランドマーク
export interface LandmarkEvent {
    id: string;
    name: string;
    x: number;            // mm (フィールド座標)
    y: number;            // mm
    timestamp: number;    // ms
}

// リスタート
export interface RestartEvent {
    id: string;
    declareTime: number;       // ms
    resumeTime: number | null; // ms
}

// 派生指標
export interface DerivedMetrics {
    noteId: number;
    noteColor: NoteColor;
    collect_to_store: number | null;
    store_to_reload: number | null;
    reload_to_throw: number | null;
}

// アプリ全体の状態
export interface AppState {
    youtubeUrl: string;
    selectedColor: NoteColor;
    selectedNoteId: number;
    startTime: number | null;     // 競技開始時刻 (ms)
    notePlacements: NotePlacement[];
    noteEvents: NoteEvent[];
    landmarks: LandmarkEvent[];
    restarts: RestartEvent[];
}

// Action types for reducer
export type AppAction =
    | { type: 'SET_YOUTUBE_URL'; url: string }
    | { type: 'SET_SELECTED_COLOR'; color: NoteColor }
    | { type: 'SET_SELECTED_NOTE_ID'; noteId: number }
    | { type: 'SET_START_TIME'; timestamp: number }
    | { type: 'ADD_NOTE_EVENT'; event: NoteEvent }
    | { type: 'REMOVE_NOTE_EVENT'; id: string }
    | { type: 'SET_NOTE_PLACEMENTS'; placements: NotePlacement[] }
    | { type: 'UPDATE_NOTE_PLACEMENT'; noteId: number; x: number; y: number }
    | { type: 'ADD_LANDMARK'; landmark: LandmarkEvent }
    | { type: 'REMOVE_LANDMARK'; id: string }
    | { type: 'START_RESTART'; id: string; declareTime: number }
    | { type: 'END_RESTART'; id: string; resumeTime: number }
    | { type: 'REMOVE_RESTART'; id: string };

// Color display config
export const NOTE_COLOR_CONFIG: Record<NoteColor, { label: string; hex: string; darkHex: string }> = {
    R: { label: 'Red', hex: '#ff4757', darkHex: '#c0392b' },
    B: { label: 'Blue', hex: '#3742fa', darkHex: '#2c3e99' },
    Y: { label: 'Yellow', hex: '#ffa502', darkHex: '#cc8400' },
};

// Minimum separation between note centers (mm) — from objectPlacement.py
export const NOTE_MIN_SEPARATION = 200;
// Note radius (mm)
export const NOTE_RADIUS = 50;

// Field interaction mode
export type FieldMode = 'landmark' | 'drag';

// Note ID to color mapping (0-2: R, 3-5: B, 6-8: Y)
export function getNoteColor(noteId: number): NoteColor {
    if (noteId < 3) return 'R';
    if (noteId < 6) return 'B';
    return 'Y';
}

// Get note IDs for a given color
export function getNoteIdsForColor(color: NoteColor): number[] {
    switch (color) {
        case 'R': return [0, 1, 2];
        case 'B': return [3, 4, 5];
        case 'Y': return [6, 7, 8];
    }
}

/**
 * Get display name for a note (e.g. "R1", "B2", "Y3")
 * Number is the note's fixed position within its color group (0→1, 1→2, 2→3)
 */
export function getNoteDisplayName(noteId: number, _placements: NotePlacement[]): string {
    const color = getNoteColor(noteId);
    const colorIds = getNoteIdsForColor(color);
    const rank = colorIds.indexOf(noteId) + 1;
    return `${color}${rank}`;
}
