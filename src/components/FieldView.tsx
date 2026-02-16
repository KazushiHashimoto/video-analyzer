import { useRef, useEffect, useCallback, useState } from 'react';
import type { NotePlacement, LandmarkEvent, FieldMode } from '../types/index.ts';
import { NOTE_COLOR_CONFIG, NOTE_MIN_SEPARATION, getNoteDisplayName } from '../types/index.ts';
import { FIELD, SCORE_BOXES, NOTE_LINES, fieldToCanvas, canvasToField, mmToPixel } from '../utils/fieldLayout.ts';
import './FieldView.css';

interface FieldViewProps {
    notePlacements: NotePlacement[];
    landmarks: LandmarkEvent[];
    onLandmarkClick: (fieldX: number, fieldY: number) => void;
    onNoteDrag: (noteId: number, x: number, y: number) => void;
}

const COLORS = {
    field: '#1a2e1a',
    fieldBorder: '#4a6a4a',
    grid: '#2a4a2a',
    noteStroke: '#ffffff',
    blue: '#3742fa',
    red: '#ff4757',
    yellow: '#ffa502',
    landmark: '#00d4ff',
} as const;

export function FieldView({ notePlacements, landmarks, onLandmarkClick, onNoteDrag }: FieldViewProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [mode, setMode] = useState<FieldMode>('drag');
    const dragRef = useRef<{ noteId: number; startX: number; startY: number } | null>(null);
    const isDraggingRef = useRef(false);

    // Get canvas dimensions for coordinate conversion
    const getCanvasDims = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return null;
        const rect = canvas.getBoundingClientRect();
        return { width: rect.width, height: rect.height, rect };
    }, []);

    // Convert mouse event to field coordinates
    const mouseToField = useCallback((e: MouseEvent | React.MouseEvent) => {
        const dims = getCanvasDims();
        if (!dims) return null;
        const x = e.clientX - dims.rect.left;
        const y = e.clientY - dims.rect.top;
        return canvasToField(x, y, dims.width, dims.height);
    }, [getCanvasDims]);

    // Find which note is under the cursor
    const findNoteAt = useCallback((fieldX: number, fieldY: number): number | null => {
        const dims = getCanvasDims();
        if (!dims) return null;
        const hitRadius = 70; // mm hit area (slightly larger than visual radius)
        for (const note of notePlacements) {
            const dx = note.x - fieldX;
            const dy = note.y - fieldY;
            if (Math.sqrt(dx * dx + dy * dy) <= hitRadius) {
                return note.noteId;
            }
        }
        return null;
    }, [notePlacements, getCanvasDims]);

    // Check if a position is valid (min separation from other notes)
    const isValidPosition = useCallback((noteId: number, newX: number, newY: number): boolean => {
        for (const other of notePlacements) {
            if (other.noteId === noteId) continue;
            const dx = other.x - newX;
            const dy = other.y - newY;
            if (Math.sqrt(dx * dx + dy * dy) < NOTE_MIN_SEPARATION) {
                return false;
            }
        }
        return true;
    }, [notePlacements]);

    const draw = useCallback(() => {
        const canvas = canvasRef.current;
        const container = containerRef.current;
        if (!canvas || !container) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const rect = container.getBoundingClientRect();
        const cw = rect.width;
        const ch = rect.height;
        canvas.width = cw * window.devicePixelRatio;
        canvas.height = ch * window.devicePixelRatio;
        canvas.style.width = `${cw}px`;
        canvas.style.height = `${ch}px`;
        ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

        // Background
        ctx.fillStyle = COLORS.field;
        ctx.fillRect(0, 0, cw, ch);

        // Grid (500mm)
        ctx.strokeStyle = COLORS.grid;
        ctx.lineWidth = 0.5;
        for (let x = FIELD.viewMinX; x <= FIELD.viewMaxX; x += 500) {
            const { cx } = fieldToCanvas(x, 0, cw, ch);
            ctx.beginPath();
            ctx.moveTo(cx, 0);
            ctx.lineTo(cx, ch);
            ctx.stroke();
        }
        for (let y = FIELD.viewMinY; y <= FIELD.viewMaxY; y += 500) {
            const { cy } = fieldToCanvas(0, y, cw, ch);
            ctx.beginPath();
            ctx.moveTo(0, cy);
            ctx.lineTo(cw, cy);
            ctx.stroke();
        }

        // Field border
        ctx.strokeStyle = COLORS.fieldBorder;
        ctx.lineWidth = 2;
        const tl = fieldToCanvas(FIELD.viewMinX, FIELD.viewMaxY, cw, ch);
        const br = fieldToCanvas(FIELD.viewMaxX, FIELD.viewMinY, cw, ch);
        ctx.strokeRect(tl.cx, tl.cy, br.cx - tl.cx, br.cy - tl.cy);

        // Score boxes (only those in view)
        SCORE_BOXES.forEach(box => {
            if (box.cy < FIELD.viewMinY || box.cy > FIELD.viewMaxY) return;
            const { cx, cy } = fieldToCanvas(box.cx, box.cy, cw, ch);
            const halfSize = mmToPixel(box.size / 2, cw, ch);

            const colorHex = box.color === 'red' ? COLORS.red :
                box.color === 'blue' ? COLORS.blue : COLORS.yellow;

            ctx.strokeStyle = colorHex;
            ctx.lineWidth = 2;
            ctx.strokeRect(cx - halfSize, cy - halfSize, halfSize * 2, halfSize * 2);

            ctx.fillStyle = colorHex + '22';
            ctx.fillRect(cx - halfSize, cy - halfSize, halfSize * 2, halfSize * 2);
        });

        // Note lines
        NOTE_LINES.forEach(line => {
            const start = fieldToCanvas(line.startX, line.startY, cw, ch);
            const end = fieldToCanvas(line.endX, line.endY, cw, ch);
            const lineW = mmToPixel(38, cw, ch);

            ctx.fillStyle = line.color + '88';
            ctx.fillRect(
                Math.min(start.cx, end.cx),
                start.cy - lineW / 2,
                Math.abs(end.cx - start.cx),
                lineW,
            );
        });

        // Notes (donut markers)
        const noteRadius = mmToPixel(50, cw, ch);
        const draggingId = dragRef.current?.noteId ?? -1;
        notePlacements.forEach(note => {
            const { cx, cy } = fieldToCanvas(note.x, note.y, cw, ch);
            const colorHex = NOTE_COLOR_CONFIG[note.color].hex;
            const isDragging = note.noteId === draggingId;

            // Selection ring for dragging note
            if (isDragging) {
                ctx.beginPath();
                ctx.arc(cx, cy, noteRadius + 5, 0, Math.PI * 2);
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2.5;
                ctx.stroke();
            }

            // Outer circle
            ctx.beginPath();
            ctx.arc(cx, cy, noteRadius, 0, Math.PI * 2);
            ctx.fillStyle = colorHex + (isDragging ? 'ff' : 'cc');
            ctx.fill();
            ctx.strokeStyle = COLORS.noteStroke;
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // Inner hole
            ctx.beginPath();
            ctx.arc(cx, cy, noteRadius * 0.3, 0, Math.PI * 2);
            ctx.fillStyle = COLORS.field;
            ctx.fill();

            // Display name label (R1, B2, etc.)
            const displayName = getNoteDisplayName(note.noteId, notePlacements);
            ctx.fillStyle = '#ffffff';
            ctx.font = `bold ${Math.max(10, noteRadius * 0.8)}px Inter, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(displayName, cx, cy - noteRadius - 8);
        });

        // Landmarks
        landmarks.forEach(lm => {
            if (lm.x < FIELD.viewMinX || lm.x > FIELD.viewMaxX ||
                lm.y < FIELD.viewMinY || lm.y > FIELD.viewMaxY) return;
            const { cx, cy } = fieldToCanvas(lm.x, lm.y, cw, ch);
            const r = 6;

            ctx.fillStyle = COLORS.landmark;
            ctx.beginPath();
            for (let i = 0; i < 5; i++) {
                const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2;
                const method = i === 0 ? 'moveTo' : 'lineTo';
                ctx[method](cx + r * Math.cos(angle), cy + r * Math.sin(angle));
            }
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#fff';
            ctx.font = '10px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(lm.name, cx, cy - r - 4);
        });

        // Mode indicator (bottom-right)
        const btnW = 90;
        const btnH = 28;
        const btnX = cw - btnW - 8;
        const btnY = ch - btnH - 8;
        const btnRadius = 6;

        // Rounded rect background
        ctx.beginPath();
        ctx.roundRect(btnX, btnY, btnW, btnH, btnRadius);
        ctx.fillStyle = mode === 'drag' ? 'rgba(108, 92, 231, 0.7)' : 'rgba(0, 212, 255, 0.7)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(mode === 'drag' ? '✋ ドラッグ' : '📍 ランドマーク', btnX + btnW / 2, btnY + btnH / 2);
    }, [notePlacements, landmarks, mode]);

    useEffect(() => {
        draw();
    }, [draw]);

    useEffect(() => {
        const obs = new ResizeObserver(() => draw());
        if (containerRef.current) obs.observe(containerRef.current);
        return () => obs.disconnect();
    }, [draw]);

    // Check if click is on the mode toggle button
    const isOnModeButton = useCallback((e: MouseEvent | React.MouseEvent) => {
        const canvas = canvasRef.current;
        if (!canvas) return false;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const btnW = 90;
        const btnH = 28;
        const btnX = rect.width - btnW - 8;
        const btnY = rect.height - btnH - 8;
        return x >= btnX && x <= btnX + btnW && y >= btnY && y <= btnY + btnH;
    }, []);

    // Mouse handlers
    const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
        // Check mode toggle button first
        if (isOnModeButton(e)) {
            setMode(prev => prev === 'drag' ? 'landmark' : 'drag');
            return;
        }

        if (mode === 'landmark') {
            // Landmark mode: click to add
            const field = mouseToField(e);
            if (field && field.fieldX >= FIELD.viewMinX && field.fieldX <= FIELD.viewMaxX &&
                field.fieldY >= FIELD.viewMinY && field.fieldY <= FIELD.viewMaxY) {
                onLandmarkClick(Math.round(field.fieldX), Math.round(field.fieldY));
            }
            return;
        }

        // Drag mode: start dragging a note
        const field = mouseToField(e);
        if (!field) return;
        const noteId = findNoteAt(field.fieldX, field.fieldY);
        if (noteId !== null) {
            dragRef.current = { noteId, startX: field.fieldX, startY: field.fieldY };
            isDraggingRef.current = false;
            draw();
        }
    }, [mode, mouseToField, findNoteAt, onLandmarkClick, isOnModeButton, draw]);

    const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!dragRef.current || mode !== 'drag') return;
        isDraggingRef.current = true;
        const field = mouseToField(e);
        if (!field) return;

        const newX = Math.round(field.fieldX);

        // Snap Y to nearest note line center
        let newY = Math.round(field.fieldY);
        let minDist = Infinity;
        for (const line of NOTE_LINES) {
            const lineY = (line.startY + line.endY) / 2;
            const dist = Math.abs(field.fieldY - lineY);
            if (dist < minDist) {
                minDist = dist;
                newY = Math.round(lineY);
            }
        }

        if (isValidPosition(dragRef.current.noteId, newX, newY)) {
            onNoteDrag(dragRef.current.noteId, newX, newY);
        }
    }, [mode, mouseToField, isValidPosition, onNoteDrag]);

    const handleMouseUp = useCallback(() => {
        dragRef.current = null;
        isDraggingRef.current = false;
        draw();
    }, [draw]);

    return (
        <div className="field-view" ref={containerRef}>
            <canvas
                ref={canvasRef}
                className="field-canvas"
                style={{ cursor: mode === 'drag' ? 'grab' : 'crosshair' }}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
            />
        </div>
    );
}
