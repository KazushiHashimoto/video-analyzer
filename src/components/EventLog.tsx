import type { NoteEvent, LandmarkEvent, RestartEvent, DerivedMetrics, NotePlacement } from '../types/index.ts';
import { NOTE_COLOR_CONFIG, getNoteDisplayName } from '../types/index.ts';
import { formatTime, formatDuration } from '../utils/timeFormat.ts';
import './EventLog.css';

interface EventLogProps {
    noteEvents: NoteEvent[];
    landmarks: LandmarkEvent[];
    restarts: RestartEvent[];
    derivedMetrics: DerivedMetrics[];
    startTime: number | null;
    notePlacements: NotePlacement[];
    onRemoveEvent: (id: string) => void;
    onRemoveLandmark: (id: string) => void;
}

export function EventLog({
    noteEvents,
    landmarks,
    restarts,
    derivedMetrics,
    startTime,
    notePlacements,
    onRemoveEvent,
    onRemoveLandmark,
}: EventLogProps) {
    const relTime = (ms: number) => {
        if (startTime === null) return '';
        return ` (${formatDuration(ms - startTime)})`;
    };

    // Merge all events for timeline
    const allEvents = [
        ...noteEvents.map(e => ({
            time: e.timestamp,
            type: 'note' as const,
            id: e.id,
            label: `${getNoteDisplayName(e.noteId, notePlacements)} ${e.eventType}`,
            color: NOTE_COLOR_CONFIG[e.noteColor].hex,
        })),
        ...landmarks.map(l => ({
            time: l.timestamp,
            type: 'landmark' as const,
            id: l.id,
            label: `📍 ${l.name}`,
            color: '#00d4ff',
        })),
    ].sort((a, b) => a.time - b.time);

    return (
        <div className="event-log">
            <div className="event-log-header">
                <span className="event-log-title">イベントログ</span>
                <span className="event-count">{allEvents.length}</span>
            </div>

            <div className="event-list">
                {allEvents.length === 0 && (
                    <div className="event-empty">記録なし</div>
                )}
                {allEvents.map(ev => (
                    <div key={ev.id} className="event-item">
                        <span className="event-dot" style={{ background: ev.color }} />
                        <span className="event-time">{formatTime(ev.time)}{relTime(ev.time)}</span>
                        <span className="event-label">{ev.label}</span>
                        <button
                            className="event-remove"
                            onClick={() => ev.type === 'note' ? onRemoveEvent(ev.id) : onRemoveLandmark(ev.id)}
                            title="削除"
                        >
                            ×
                        </button>
                    </div>
                ))}
            </div>

            {derivedMetrics.some(m => m.collect_to_store !== null || m.store_to_reload !== null || m.reload_to_throw !== null) && (
                <div className="metrics-section">
                    <div className="metrics-title">⏱ Durations</div>
                    {derivedMetrics.filter(m => m.collect_to_store !== null || m.store_to_reload !== null || m.reload_to_throw !== null).map(m => (
                        <div key={m.noteId} className="metric-item">
                            <span className="metric-note" style={{ color: NOTE_COLOR_CONFIG[m.noteColor].hex }}>
                                {getNoteDisplayName(m.noteId, notePlacements)}
                            </span>
                            {m.collect_to_store !== null && <span className="metric-val">C→S {formatDuration(m.collect_to_store)}</span>}
                            {m.store_to_reload !== null && <span className="metric-val">S→R {formatDuration(m.store_to_reload)}</span>}
                            {m.reload_to_throw !== null && <span className="metric-val">R→T {formatDuration(m.reload_to_throw)}</span>}
                        </div>
                    ))}
                </div>
            )}

            {restarts.length > 0 && (
                <div className="metrics-section">
                    <div className="metrics-title">🔄 リスタート合計</div>
                    <div className="metric-item">
                        <span className="metric-val">
                            {formatDuration(restarts.reduce((sum, r) =>
                                sum + (r.resumeTime !== null ? r.resumeTime - r.declareTime : 0), 0
                            ))}
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}
