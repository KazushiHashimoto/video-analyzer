import type { RestartEvent } from '../types/index.ts';
import { formatTime, formatDuration } from '../utils/timeFormat.ts';
import './TimerControls.css';

interface TimerControlsProps {
    startTime: number | null;
    restarts: RestartEvent[];
    onStart: () => void;
    onRestartDeclare: () => void;
    onRestarted: () => void;
}

export function TimerControls({
    startTime,
    restarts,
    onStart,
    onRestartDeclare,
    onRestarted,
}: TimerControlsProps) {
    const activeRestart = restarts.find(r => r.resumeTime === null);

    return (
        <div className="timer-controls">
            <div className="timer-buttons">
                <button
                    className={`timer-btn start-btn ${startTime !== null ? 'recorded' : ''}`}
                    onClick={onStart}
                >
                    <span className="timer-btn-label">Start</span>
                    {startTime !== null && (
                        <span className="timer-btn-time">{formatTime(startTime)}</span>
                    )}
                    <span className="shortcut-hint">S</span>
                </button>

                <button
                    className={`timer-btn restart-declare-btn ${activeRestart ? 'active-restart' : ''}`}
                    onClick={onRestartDeclare}
                    disabled={activeRestart !== undefined}
                >
                    <span className="timer-btn-label">Restart宣言</span>
                </button>

                <button
                    className="timer-btn restart-resume-btn"
                    onClick={onRestarted}
                    disabled={!activeRestart}
                >
                    <span className="timer-btn-label">Restarted</span>
                </button>
            </div>

            {restarts.length > 0 && (
                <div className="restart-list">
                    {restarts.map((r, i) => (
                        <div key={r.id} className="restart-item">
                            <span className="restart-label">RS{i + 1}</span>
                            <span className="restart-times">
                                {formatTime(r.declareTime)}
                                {r.resumeTime !== null && (
                                    <>
                                        {' → '}{formatTime(r.resumeTime)}
                                        <span className="restart-duration">
                                            ({formatDuration(r.resumeTime - r.declareTime)})
                                        </span>
                                    </>
                                )}
                                {r.resumeTime === null && <span className="restart-pending"> ⏳</span>}
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
