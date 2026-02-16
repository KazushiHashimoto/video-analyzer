import { useCallback } from 'react';
import type { NoteColor, NoteEventType, NotePlacement } from '../types/index.ts';
import { NOTE_COLOR_CONFIG, getNoteIdsForColor, getNoteDisplayName } from '../types/index.ts';
import './NoteControls.css';

interface NoteControlsProps {
    selectedColor: NoteColor;
    selectedNoteId: number;
    notePlacements: NotePlacement[];
    onSelectColor: (color: NoteColor) => void;
    onSelectNoteId: (noteId: number) => void;
    onAction: (eventType: NoteEventType) => void;
}

const ACTIONS: { type: NoteEventType; label: string }[] = [
    { type: 'Collect', label: 'Collect' },
    { type: 'Store', label: 'Store' },
    { type: 'Reload', label: 'Reload' },
    { type: 'Throw', label: 'Throw' },
];

const COLORS: NoteColor[] = ['R', 'B', 'Y'];

export function NoteControls({
    selectedColor,
    selectedNoteId,
    notePlacements,
    onSelectColor,
    onSelectNoteId,
    onAction,
}: NoteControlsProps) {
    const noteIds = getNoteIdsForColor(selectedColor);

    const handleAction = useCallback((type: NoteEventType) => {
        onAction(type);
    }, [onAction]);

    return (
        <div className="note-controls">
            <div className="note-controls-row">
                <div className="color-selector">
                    {COLORS.map((c, i) => (
                        <button
                            key={c}
                            className={`color-btn color-btn-${c.toLowerCase()} ${selectedColor === c ? 'active' : ''}`}
                            style={{
                                '--btn-color': NOTE_COLOR_CONFIG[c].hex,
                                '--btn-dark': NOTE_COLOR_CONFIG[c].darkHex,
                            } as React.CSSProperties}
                            onClick={() => onSelectColor(c)}
                            title={`${NOTE_COLOR_CONFIG[c].label} (${['Q','W','E'][i]})`}
                        >
                            {c}
                            <span className="shortcut-hint">{['Q','W','E'][i]}</span>
                        </button>
                    ))}
                </div>

                <div className="note-id-selector">
                    {noteIds.map((id, i) => (
                        <button
                            key={id}
                            className={`note-id-btn ${selectedNoteId === id ? 'active' : ''}`}
                            onClick={() => onSelectNoteId(id)}
                        >
                            {getNoteDisplayName(id, notePlacements)}
                            <span className="shortcut-hint">{i + 1}</span>
                        </button>
                    ))}
                </div>
            </div>

            <div className="action-buttons">
                {ACTIONS.map(action => (
                    <button
                        key={action.type}
                        className="action-btn"
                        onClick={() => handleAction(action.type)}
                    >
                        {action.label}
                    </button>
                ))}
            </div>
        </div>
    );
}
