import {
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  type ChartPoint,
  chartLabel,
  formatValue,
  layout,
  nearestIndex,
  progressPoints,
} from '../domain/chart';
import { formatDate } from '../domain/format';
import type { RmEntry } from '../domain/models';

// Spec 008 (plan, decisiones 1–6): SVG propio, alto fijo, ancho medido.
const HEIGHT = 160;
const PADDING = 24;
const FALLBACK_WIDTH = 320;

type ProgressChartProps = {
  entries: readonly RmEntry[];
  gimnastico: boolean;
  /** Ancho fijo (tests); sin él se mide el contenedor. */
  width?: number;
};

/** Gráfico de progresión del historial (GRA-A1..A8). Con menos de 2 puntos no muestra nada. */
export function ProgressChart({ entries, gimnastico, width }: ProgressChartProps) {
  const points = useMemo(() => progressPoints(entries, gimnastico), [entries, gimnastico]);
  if (points.length < 2) return null;
  return <Chart points={points} gimnastico={gimnastico} fixedWidth={width} />;
}

type ChartProps = {
  points: ReturnType<typeof progressPoints>;
  gimnastico: boolean;
  fixedWidth: number | undefined;
};

function Chart({ points, gimnastico, fixedWidth }: ChartProps) {
  const containerRef = useRef<HTMLElement>(null);
  const measured = useMeasuredWidth(containerRef, fixedWidth === undefined);
  const width = fixedWidth ?? measured ?? FALLBACK_WIDTH;
  const placed = useMemo(
    () => layout(points, { width, height: HEIGHT, padding: PADDING }, gimnastico),
    [points, width, gimnastico],
  );
  // Por defecto el último; si el elegido desaparece (editado o borrado), vuelve al último.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const found = placed.findIndex((point) => point.id === selectedId);
  const index = found === -1 ? placed.length - 1 : found;
  const selected = placed[index] as ChartPoint;

  const values = placed.map((point) => point.value);
  const top = placed.reduce((a, b) => (b.value > a.value ? b : a));
  const bottom = placed.reduce((a, b) => (b.value < a.value ? b : a));
  const first = placed[0] as ChartPoint;
  const last = placed[placed.length - 1] as ChartPoint;
  const path = placed.map((point, i) => `${i === 0 ? 'M' : 'L'}${point.x},${point.y}`).join(' ');

  function select(next: number) {
    const clamped = Math.min(Math.max(next, 0), placed.length - 1);
    setSelectedId((placed[clamped] as ChartPoint).id);
  }

  function handlePointer(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    if (box.width === 0) return;
    select(nearestIndex(placed, ((event.clientX - box.left) / box.width) * width));
  }

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      select(index + (event.key === 'ArrowRight' ? 1 : -1));
    }
  }

  return (
    // GRA-A8: la figura lleva el resumen; el slider, la selección (← y →, GRA-A3). Un slider
    // vuelve presentacional lo que contiene, así que el SVG va aria-hidden.
    <figure className="bv-chart" ref={containerRef} aria-label={chartLabel(placed, gimnastico)}>
      <div
        className="bv-chart__plot"
        role="slider"
        aria-label="Seleccionar punto del gráfico"
        aria-valuemin={1}
        aria-valuemax={placed.length}
        aria-valuenow={index + 1}
        aria-valuetext={`${formatValue(selected.value, gimnastico)}, ${formatDate(selected.date)}`}
        tabIndex={0}
        onKeyDown={handleKey}
      >
        <svg
          className="bv-chart__svg"
          aria-hidden="true"
          width="100%"
          height={HEIGHT}
          viewBox={`0 0 ${width} ${HEIGHT}`}
          onPointerDown={handlePointer}
          onPointerMove={handlePointer}
        >
          <line
            className="bv-chart__axis"
            x1={0}
            x2={width}
            y1={HEIGHT - PADDING / 2 - 4}
            y2={HEIGHT - PADDING / 2 - 4}
          />
          <line className="bv-chart__grid" x1={0} x2={width} y1={top.y} y2={top.y} />
          <line className="bv-chart__grid" x1={0} x2={width} y1={bottom.y} y2={bottom.y} />
          <line
            className="bv-chart__crosshair"
            x1={selected.x}
            x2={selected.x}
            y1={PADDING / 2}
            y2={HEIGHT - PADDING / 2 - 4}
          />
          <path className="bv-chart__line" d={path} />
          {placed.map((point) => (
            <circle
              key={point.id}
              className={
                point === selected ? 'bv-chart__dot bv-chart__dot--selected' : 'bv-chart__dot'
              }
              cx={point.x}
              cy={point.y}
              r={point === selected ? 6 : 4}
            />
          ))}
          {/* GRA-A7: máximo y mínimo arriba y abajo de su línea; fechas en los extremos. */}
          <text className="bv-chart__label" x={0} y={top.y - 6}>
            {formatValue(Math.max(...values), gimnastico)}
          </text>
          {bottom.value !== top.value && (
            <text className="bv-chart__label" x={0} y={bottom.y + 14}>
              {formatValue(Math.min(...values), gimnastico)}
            </text>
          )}
          <text className="bv-chart__label" x={0} y={HEIGHT - 2}>
            {formatDate(first.date)}
          </text>
          <text className="bv-chart__label" x={width} y={HEIGHT - 2} textAnchor="end">
            {formatDate(last.date)}
          </text>
        </svg>
      </div>
      <p className="bv-chart__detail" data-testid="chart-detail" aria-live="polite">
        <span className="bv-num">{formatValue(selected.value, gimnastico)}</span>
        <span className="bv-chart__date bv-num">{formatDate(selected.date)}</span>
        {selected.comment && <span className="bv-chart__comment">{selected.comment}</span>}
      </p>
    </figure>
  );
}

/** Ancho del contenedor con ResizeObserver (decisión 1); `undefined` hasta medirlo. */
function useMeasuredWidth(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  const [width, setWidth] = useState<number>();
  useEffect(() => {
    const node = ref.current;
    if (!enabled || !node || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([item]) => {
      const next = Math.round(item?.contentRect.width ?? 0);
      if (next > 0) setWidth(next);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, enabled]);
  return width;
}
