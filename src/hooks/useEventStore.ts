import { useReducer, useMemo, useCallback } from 'react';
import type { AppState, AppAction, NoteEvent, NoteEventType, DerivedMetrics } from '../types/index.ts';
import { getNoteColor } from '../types/index.ts';
import { DEFAULT_NOTE_PLACEMENTS } from '../utils/fieldLayout.ts';
import { generateId } from '../utils/timeFormat.ts';

const initialState: AppState = {
    youtubeUrl: '',
    selectedColor: 'R',
    selectedNoteId: 0,
    startTime: null,
    notePlacements: DEFAULT_NOTE_PLACEMENTS,
    noteEvents: [],
    landmarks: [],
    restarts: [],
};

function reducer(state: AppState, action: AppAction): AppState {
    switch (action.type) {
        case 'SET_YOUTUBE_URL':
            return { ...state, youtubeUrl: action.url };
        case 'SET_SELECTED_COLOR':
            return { ...state, selectedColor: action.color };
        case 'SET_SELECTED_NOTE_ID':
            return { ...state, selectedNoteId: action.noteId };
        case 'SET_START_TIME':
            return { ...state, startTime: action.timestamp };
        case 'ADD_NOTE_EVENT':
            return { ...state, noteEvents: [...state.noteEvents, action.event] };
        case 'REMOVE_NOTE_EVENT':
            return { ...state, noteEvents: state.noteEvents.filter(e => e.id !== action.id) };
        case 'SET_NOTE_PLACEMENTS':
            return { ...state, notePlacements: action.placements };
        case 'UPDATE_NOTE_PLACEMENT':
            return {
                ...state,
                notePlacements: state.notePlacements.map(p =>
                    p.noteId === action.noteId ? { ...p, x: action.x, y: action.y } : p
                ),
            };
        case 'ADD_LANDMARK':
            return { ...state, landmarks: [...state.landmarks, action.landmark] };
        case 'REMOVE_LANDMARK':
            return { ...state, landmarks: state.landmarks.filter(l => l.id !== action.id) };
        case 'START_RESTART':
            return {
                ...state,
                restarts: [...state.restarts, { id: action.id, declareTime: action.declareTime, resumeTime: null }],
            };
        case 'END_RESTART':
            return {
                ...state,
                restarts: state.restarts.map(r =>
                    r.id === action.id ? { ...r, resumeTime: action.resumeTime } : r
                ),
            };
        case 'REMOVE_RESTART':
            return { ...state, restarts: state.restarts.filter(r => r.id !== action.id) };
        default:
            return state;
    }
}

export function useEventStore() {
    const [state, dispatch] = useReducer(reducer, initialState);

    // 派生指標を自動計算
    const derivedMetrics = useMemo((): DerivedMetrics[] => {
        const metrics: DerivedMetrics[] = [];
        for (let noteId = 0; noteId < 9; noteId++) {
            const events = state.noteEvents
                .filter(e => e.noteId === noteId)
                .sort((a, b) => a.timestamp - b.timestamp);

            const findEvent = (type: NoteEventType) => events.find(e => e.eventType === type);
            const collect = findEvent('Collect');
            const store = findEvent('Store');
            const reload = findEvent('Reload');
            const throw_ = findEvent('Throw');

            metrics.push({
                noteId,
                noteColor: getNoteColor(noteId),
                collect_to_store: collect && store ? store.timestamp - collect.timestamp : null,
                store_to_reload: store && reload ? reload.timestamp - store.timestamp : null,
                reload_to_throw: reload && throw_ ? throw_.timestamp - reload.timestamp : null,
            });
        }
        return metrics;
    }, [state.noteEvents]);

    // ノーツイベント追加 (ショートカット)
    const addNoteEvent = useCallback((eventType: NoteEventType, timestamp: number) => {
        const event: NoteEvent = {
            id: generateId(),
            noteId: state.selectedNoteId,
            noteColor: state.selectedColor,
            eventType,
            timestamp,
        };
        dispatch({ type: 'ADD_NOTE_EVENT', event });
    }, [state.selectedNoteId, state.selectedColor]);

    // JSONエクスポート
    const exportToJson = useCallback(() => {
        const data = {
            youtubeUrl: state.youtubeUrl,
            startTime: state.startTime,
            notePlacements: state.notePlacements,
            noteEvents: state.noteEvents,
            landmarks: state.landmarks,
            restarts: state.restarts.map(r => ({
                ...r,
                duration: r.resumeTime !== null ? r.resumeTime - r.declareTime : null,
            })),
            derivedMetrics,
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `testrun_analysis_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }, [state, derivedMetrics]);

    return {
        state,
        dispatch,
        derivedMetrics,
        addNoteEvent,
        exportToJson,
    };
}
