import { useCallback, useEffect } from 'react';
import { useYouTubePlayer } from './hooks/useYouTubePlayer.ts';
import { useEventStore } from './hooks/useEventStore.ts';
import { YouTubePlayer } from './components/YouTubePlayer.tsx';
import { NoteControls } from './components/NoteControls.tsx';
import { FieldView } from './components/FieldView.tsx';
import { TimerControls } from './components/TimerControls.tsx';
import { EventLog } from './components/EventLog.tsx';
import type { NoteColor, NoteEventType } from './types/index.ts';
import { getNoteIdsForColor } from './types/index.ts';
import { generateId } from './utils/timeFormat.ts';
import './App.css';

function App() {
    const { isReady, loadVideo, getCurrentTimeMs } = useYouTubePlayer('youtube-player-container');
    const { state, dispatch, derivedMetrics, addNoteEvent, exportToJson } = useEventStore();

    const handleLoadVideo = useCallback((url: string) => {
        dispatch({ type: 'SET_YOUTUBE_URL', url });
        loadVideo(url);
    }, [dispatch, loadVideo]);

    const handleSelectColor = useCallback((color: NoteColor) => {
        dispatch({ type: 'SET_SELECTED_COLOR', color });
        // Auto-select first note ID of this color
        const ids = getNoteIdsForColor(color);
        dispatch({ type: 'SET_SELECTED_NOTE_ID', noteId: ids[0] });
    }, [dispatch]);

    const handleSelectNoteId = useCallback((noteId: number) => {
        dispatch({ type: 'SET_SELECTED_NOTE_ID', noteId });
    }, [dispatch]);

    const handleNoteAction = useCallback((eventType: NoteEventType) => {
        const timestamp = getCurrentTimeMs();
        addNoteEvent(eventType, timestamp);
    }, [getCurrentTimeMs, addNoteEvent]);

    const handleStart = useCallback(() => {
        const timestamp = getCurrentTimeMs();
        dispatch({ type: 'SET_START_TIME', timestamp });
    }, [getCurrentTimeMs, dispatch]);

    const handleRestartDeclare = useCallback(() => {
        const timestamp = getCurrentTimeMs();
        dispatch({ type: 'START_RESTART', id: generateId(), declareTime: timestamp });
    }, [getCurrentTimeMs, dispatch]);

    const handleRestarted = useCallback(() => {
        const timestamp = getCurrentTimeMs();
        const activeRestart = state.restarts.find(r => r.resumeTime === null);
        if (activeRestart) {
            dispatch({ type: 'END_RESTART', id: activeRestart.id, resumeTime: timestamp });
        }
    }, [getCurrentTimeMs, state.restarts, dispatch]);

    const handleLandmarkClick = useCallback((fieldX: number, fieldY: number) => {
        const name = prompt('ランドマーク名を入力:');
        if (!name) return;
        const timestamp = getCurrentTimeMs();
        dispatch({
            type: 'ADD_LANDMARK',
            landmark: { id: generateId(), name, x: fieldX, y: fieldY, timestamp },
        });
    }, [getCurrentTimeMs, dispatch]);

    const handleNoteDrag = useCallback((noteId: number, x: number, y: number) => {
        dispatch({ type: 'UPDATE_NOTE_PLACEMENT', noteId, x, y });
    }, [dispatch]);

    // Keyboard shortcuts
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            // Ignore if typing in input/textarea
            const target = e.target as HTMLElement;
            if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return;

            switch (e.key) {
                case 'q': case 'Q': handleSelectColor('R'); break;
                case 'w': case 'W': handleSelectColor('B'); break;
                case 'e': case 'E': handleSelectColor('Y'); break;
                case '1': case '2': case '3': {
                    const idx = Number(e.key) - 1;
                    const ids = getNoteIdsForColor(state.selectedColor);
                    if (idx < ids.length) handleSelectNoteId(ids[idx]);
                    break;
                }
                case 's': case 'S': handleStart(); break;
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [handleSelectColor, handleSelectNoteId, handleStart, state.selectedColor]);

    return (
        <div className="app">
            <header className="app-header">
                <h1 className="app-title">テストラン動画解析</h1>
                <button className="export-btn" onClick={exportToJson}>
                    📥 Export JSON
                </button>
            </header>

            <main className="app-main">
                {/* Left column: YouTube + Note Controls */}
                <div className="left-column">
                    <div className="youtube-section">
                        <YouTubePlayer onLoadVideo={handleLoadVideo} isReady={isReady} />
                    </div>
                    <div className="controls-section">
                        <NoteControls
                            selectedColor={state.selectedColor}
                            selectedNoteId={state.selectedNoteId}
                            notePlacements={state.notePlacements}
                            onSelectColor={handleSelectColor}
                            onSelectNoteId={handleSelectNoteId}
                            onAction={handleNoteAction}
                        />
                    </div>
                </div>

                {/* Right column: Field + Timer + EventLog */}
                <div className="right-column">
                    <div className="field-section">
                        <FieldView
                            notePlacements={state.notePlacements}
                            landmarks={state.landmarks}
                            onLandmarkClick={handleLandmarkClick}
                            onNoteDrag={handleNoteDrag}
                        />
                    </div>
                    <div className="timer-section">
                        <TimerControls
                            startTime={state.startTime}
                            restarts={state.restarts}
                            onStart={handleStart}
                            onRestartDeclare={handleRestartDeclare}
                            onRestarted={handleRestarted}
                        />
                    </div>
                    <div className="eventlog-section">
                        <EventLog
                            noteEvents={state.noteEvents}
                            landmarks={state.landmarks}
                            restarts={state.restarts}
                            derivedMetrics={derivedMetrics}
                            startTime={state.startTime}
                            notePlacements={state.notePlacements}
                            onRemoveEvent={(id) => dispatch({ type: 'REMOVE_NOTE_EVENT', id })}
                            onRemoveLandmark={(id) => dispatch({ type: 'REMOVE_LANDMARK', id })}
                        />
                    </div>
                </div>
            </main>
        </div>
    );
}

export default App;
