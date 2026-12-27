import { useRef, useState, useEffect, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  Pencil,
  Eraser,
  Undo2,
  Redo2,
  Trash2,
  SlidersHorizontal,
  NotebookPen,
  X,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import type { IslandStyle } from '@/lib/island';

type Mark = { erase: boolean; points: number[][] };
type Sheet = { lines: Mark[]; text: string };
const papers = new Map<string, Sheet>();
export function ResizeGrip({
  resize,
  pad = false,
}: {
  resize: (change: IslandStyle) => void;
  pad?: boolean;
}) {
  const { t } = useLanguage();
  const drag = useRef<{ x: number; y: number; w: number; h: number }>(null);
  return (
    <span className="isle-grips" aria-hidden="true">
      {['w', 'e', 's', 'se', 'sw', 'n'].map((dir) => (
        <i
          key={dir}
          data-edge={dir}
          title={t('Drag to resize', '拖动调整大小')}
          onPointerDown={(e) => {
            const box = e.currentTarget
              .closest(pad ? '.isle-scratch' : '.isle-dialog')
              .getBoundingClientRect();
            drag.current = {
              x: e.clientX,
              y: e.clientY,
              w: box.width,
              h: box.height,
            };
            e.currentTarget.setPointerCapture(e.pointerId);
            e.preventDefault();
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
            const width = Math.round(
              Math.min(
                innerWidth * 0.96,
                Math.max(
                  260,
                  d.w +
                    (e.clientX - d.x) *
                      (dir.includes('w') ? -1 : dir.includes('e') ? 1 : 0),
                ),
              ),
            );
            const height = Math.round(
              Math.min(
                innerHeight * 0.94,
                Math.max(
                  210,
                  d.h +
                    (e.clientY - d.y) *
                      (dir.includes('n') ? -2 : dir.includes('s') ? 2 : 0),
                ),
              ),
            );
            resize(
              pad
                ? { padWidth: width, padHeight: height }
                : { quizWidth: width, quizHeight: height },
            );
          }}
          onLostPointerCapture={() => (drag.current = null)}
        />
      ))}
    </span>
  );
}
export default function IslandScratch({
  size,
  resize,
  draftKey,
}: {
  size: IslandStyle;
  resize: (change: IslandStyle) => void;
  draftKey: string;
}) {
  const { t } = useLanguage(),
    [show, toggle] = useState(false),
    [sizing, controls] = useState(false);
  const [erase, rub] = useState(false);
  const [sheet, put] = useState<Sheet>(
    () => papers.get(draftKey) ?? { lines: [], text: '' },
  );
  const [past, undo] = useState<Sheet[]>([]),
    [future, redo] = useState<Sheet[]>([]);
  const canvas = useRef<HTMLCanvasElement>(null),
    bar = useRef<HTMLDivElement>(null);
  const stroke = useRef<Mark>(null);
  function write(next: Sheet) {
    put(next);
    papers.delete(draftKey);
    papers.set(draftKey, next);
    if (papers.size > 12) papers.delete(papers.keys().next().value);
  }
  function commit(next: Sheet) {
    undo([...past.slice(-49), sheet]);
    redo([]);
    write(next);
  }
  function draw(lines: Mark[]) {
    const el = canvas.current;
    if (!el) return;
    const c = el.getContext('2d');
    c.clearRect(0, 0, el.width, el.height);
    c.lineCap = c.lineJoin = 'round';
    c.strokeStyle = getComputedStyle(el).getPropertyValue('--ink').trim();
    for (const line of lines) {
      c.globalCompositeOperation = line.erase
        ? 'destination-out'
        : 'source-over';
      c.lineWidth = line.erase ? 34 : 4;
      c.beginPath();
      const [x, y] = line.points[0];
      c.moveTo(x, y);
      c.lineTo(x + 0.1, y);
      for (const [u, v] of line.points) c.lineTo(u, v);
      c.stroke();
    }
  }
  useEffect(() => {
    if (show) draw(sheet.lines);
  }, [sheet, show]);
  function move(e: PointerEvent<HTMLCanvasElement>) {
    if (!stroke.current || !e.currentTarget.hasPointerCapture(e.pointerId))
      return;
    const box = e.currentTarget.getBoundingClientRect();
    stroke.current.points.push([
      ((e.clientX - box.left) * 1000) / box.width,
      ((e.clientY - box.top) * 650) / box.height,
    ]);
    draw([...sheet.lines, stroke.current]);
  }
  function end(e: PointerEvent<HTMLCanvasElement>) {
    if (!stroke.current || !e.currentTarget.hasPointerCapture(e.pointerId))
      return;
    if (stroke.current.points.length)
      commit({ ...sheet, lines: [...sheet.lines, stroke.current] });
    stroke.current = null;
  }
  const game = bar.current?.closest('.isle-game');
  return (
    <>
      <div ref={bar} className="flex items-center gap-2 flex-wrap text-sm">
        <button
          className="isle-action"
          aria-pressed={show}
          onClick={() => toggle(!show)}
        >
          <NotebookPen size={16} />
          {t('Scratchpad', '草稿纸')}
        </button>
        <button
          className="isle-action"
          aria-expanded={sizing}
          onClick={() => controls(!sizing)}
        >
          <SlidersHorizontal size={16} />
          {t('Panel size', '题框大小')}
        </button>
      </div>
      {sizing && (
        <div className="isle-resize">
          <label>
            {t('Panel width', '题框宽度')}
            <input
              type="range"
              min="320"
              max="960"
              step="20"
              value={size.quizWidth ?? 760}
              onChange={(e) => resize({ quizWidth: +e.target.value })}
            />
            {size.quizWidth ?? 760}
          </label>
          <label>
            {t('Panel height', '题框高度')}
            <input
              type="range"
              min="340"
              max="1000"
              step="20"
              value={size.quizHeight ?? 820}
              onChange={(e) => resize({ quizHeight: +e.target.value })}
            />
            {size.quizHeight ?? 820}
          </label>
          <button
            className="underline text-sm"
            onClick={() =>
              resize({
                quizWidth: 760,
                quizHeight: 820,
                padWidth: undefined,
                padHeight: undefined,
              })
            }
          >
            {t('Reset size', '恢复大小')}
          </button>
        </div>
      )}
      {show &&
        game &&
        createPortal(
          <aside
            className="isle-scratch"
            style={
              {
                width: size.padWidth
                  ? 'min(96vw,' + size.padWidth + 'px)'
                  : undefined,
                height: size.padHeight
                  ? 'min(92dvh,' + size.padHeight + 'px)'
                  : undefined,
                '--quiz': (size.quizWidth ?? 760) + 'px',
              } as React.CSSProperties
            }
            aria-label={t('Scratchpad', '草稿纸')}
          >
            <ResizeGrip pad resize={resize} />
            <div className="flex gap-1 flex-wrap">
              <button
                aria-pressed={!erase}
                title={t('Pen', '画笔')}
                onClick={() => rub(false)}
              >
                <Pencil />
              </button>
              <button
                aria-pressed={erase}
                title={t('Eraser', '橡皮')}
                onClick={() => rub(true)}
              >
                <Eraser />
              </button>
              <button
                disabled={!past.length}
                title={t('Undo', '撤销')}
                onClick={() => {
                  redo([...future, sheet]);
                  write(past.at(-1));
                  undo(past.slice(0, -1));
                }}
              >
                <Undo2 />
              </button>
              <button
                disabled={!future.length}
                title={t('Redo', '重做')}
                onClick={() => {
                  undo([...past, sheet]);
                  write(future.at(-1));
                  redo(future.slice(0, -1));
                }}
              >
                <Redo2 />
              </button>
              <button
                title={t('Clear sheet', '清空草稿')}
                onClick={() => commit({ lines: [], text: '' })}
              >
                <Trash2 />
              </button>
              <button
                className="ml-auto"
                title={t('Close', '关闭')}
                onClick={() => toggle(false)}
              >
                <X />
              </button>
            </div>
            <canvas
              ref={canvas}
              width={1000}
              height={650}
              aria-label={t('Write or draw here', '在此书写或画图')}
              onPointerDown={(e) => {
                if (stroke.current || e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                stroke.current = { erase, points: [] };
                move(e);
              }}
              onPointerMove={move}
              onPointerUp={end}
              onPointerCancel={end}
              onLostPointerCapture={() => {
                stroke.current = null;
              }}
            />
            <textarea
              rows={2}
              maxLength={3000}
              placeholder={t('Type notes', '输入笔记')}
              value={sheet.text}
              onChange={(e) => commit({ ...sheet, text: e.target.value })}
            />
          </aside>,
          game,
        )}
    </>
  );
}
