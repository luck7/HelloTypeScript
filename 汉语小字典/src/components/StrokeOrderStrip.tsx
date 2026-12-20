import HanziWriter from "hanzi-writer";
import { STROKE_GLYPH_MAP } from "@/data/dictionary";
import type { StrokeVectorData } from "@/data/seedStrokes";
import type { GridStyle } from "./TianzigeStage";

interface StrokeOrderStripProps {
  strokeNames: string[];
  vectorData: StrokeVectorData | null;
  activeStep: number;
  gridStyle: GridStyle;
  onSelectStep: (stepIndex: number) => void;
}

const MINI_SIZE = 50;
const MINI_PADDING = 5;
const MINI_TRANSFORM = HanziWriter.getScalingTransform(MINI_SIZE, MINI_SIZE, MINI_PADDING).transform;

export function StrokeOrderStrip({
  strokeNames,
  vectorData,
  activeStep,
  gridStyle,
  onSelectStep,
}: StrokeOrderStripProps) {
  const hasVectors = Boolean(vectorData && vectorData.strokes.length > 0);
  const vectorCount = vectorData?.strokes.length ?? 0;
  const countsMatch = vectorCount === strokeNames.length;

  return (
    <section aria-labelledby="stroke-order-heading" className="pt-6 border-t border-paper-line">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <div className="flex items-baseline gap-2.5">
          <h2
            id="stroke-order-heading"
            className="text-sm font-semibold tracking-wider text-ink font-serif-cn"
          >
            笔顺
          </h2>
          <span className="text-xs text-ink-muted tabular-nums">
            共 {strokeNames.length} 画
          </span>
        </div>
        {hasVectors && !countsMatch && (
          <span className="text-[11px] text-ink-faint">
            文字依国标规范，分步图依演示字形参考
          </span>
        )}
      </div>

      {/* Standard stroke name text sequence */}
      <p className="text-[13.5px] leading-7 text-ink-secondary mb-3.5">
        {strokeNames.map((name, idx) => {
          const isCurrent = activeStep === idx && (countsMatch || !hasVectors);
          const clickable = countsMatch || !hasVectors || idx < vectorCount;
          return (
            <span key={idx}>
              <button
                type="button"
                disabled={!clickable}
                onClick={() => clickable && onSelectStep(idx)}
                className={`px-0.5 rounded transition-colors ${
                  clickable ? "cursor-pointer hover:text-cinnabar" : "cursor-default"
                } ${
                  isCurrent
                    ? "text-cinnabar font-medium underline underline-offset-4 decoration-cinnabar/70"
                    : ""
                }`}
              >
                {name}
              </button>
              {idx < strokeNames.length - 1 && (
                <span className="text-ink-faint select-none">、</span>
              )}
            </span>
          );
        })}
      </p>

      {/* Visual step-by-step miniature Tianzige grid */}
      {hasVectors ? (
        <div className="flex flex-wrap gap-2">
          {vectorData!.strokes.map((_, stepIdx) => {
            const isSelected = activeStep === stepIdx;
            const stepLabel = countsMatch ? strokeNames[stepIdx] : `第 ${stepIdx + 1} 笔`;
            return (
              <button
                key={stepIdx}
                type="button"
                onClick={() => onSelectStep(stepIdx)}
                title={`第 ${stepIdx + 1} 笔：${stepLabel}`}
                aria-label={`查看第 ${stepIdx + 1} 笔 ${stepLabel}`}
                aria-pressed={isSelected}
                className={`group relative flex items-center justify-center bg-[#fdfcf9] transition-colors cursor-pointer ${
                  isSelected
                    ? "ring-1 ring-cinnabar border-cinnabar bg-cinnabar-tint/40"
                    : "border-paper-line-strong/80 hover:border-cinnabar-line"
                }`}
                style={{
                  width: MINI_SIZE,
                  height: MINI_SIZE,
                  borderWidth: 1,
                  borderStyle: "solid",
                }}
              >
                <span
                  className={`absolute top-[1px] left-[3px] text-[9px] leading-none tabular-nums select-none ${
                    isSelected ? "text-cinnabar font-semibold" : "text-ink-faint group-hover:text-ink-muted"
                  }`}
                >
                  {stepIdx + 1}
                </span>
                <svg
                  width={MINI_SIZE - 2}
                  height={MINI_SIZE - 2}
                  viewBox={`0 0 ${MINI_SIZE} ${MINI_SIZE}`}
                  aria-hidden="true"
                >
                  {gridStyle === "mi" && (
                    <g stroke="#efe3e1" strokeWidth="0.7" strokeDasharray="2.5 2.5">
                      <line x1="0" y1="0" x2={MINI_SIZE} y2={MINI_SIZE} />
                      <line x1={MINI_SIZE} y1="0" x2="0" y2={MINI_SIZE} />
                    </g>
                  )}
                  <g stroke="#ead6d3" strokeWidth="0.75" strokeDasharray="2.5 2.5">
                    <line x1={MINI_SIZE / 2} y1="0" x2={MINI_SIZE / 2} y2={MINI_SIZE} />
                    <line x1="0" y1={MINI_SIZE / 2} x2={MINI_SIZE} y2={MINI_SIZE / 2} />
                  </g>
                  <g transform={MINI_TRANSFORM}>
                    {vectorData!.strokes.map((d, i) => {
                      if (i > stepIdx) {
                        return <path key={i} d={d} fill="#efebe2" />;
                      }
                      if (i < stepIdx) {
                        return <path key={i} d={d} fill="#3c3832" />;
                      }
                      return <path key={i} d={d} fill="#b23228" />;
                    })}
                  </g>
                </svg>
              </button>
            );
          })}
        </div>
      ) : (
        /* Clean glyph fallback when offline */
        <div className="flex flex-wrap gap-1.5">
          {strokeNames.map((name, idx) => {
            const isSelected = activeStep === idx;
            const glyph = STROKE_GLYPH_MAP[name] ?? "一";
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectStep(idx)}
                className={`relative w-12 h-12 flex flex-col items-center justify-center rounded-[2px] border bg-[#fdfcf9] transition-colors cursor-pointer ${
                  isSelected
                    ? "border-cinnabar bg-cinnabar-tint/50 text-cinnabar"
                    : "border-paper-line text-ink hover:border-cinnabar-line"
                }`}
              >
                <span className="absolute top-0.5 left-1 text-[9px] text-ink-faint tabular-nums">
                  {idx + 1}
                </span>
                <span className="text-base leading-none mt-1">{glyph}</span>
                <span className="text-[9px] text-ink-muted mt-1 leading-none truncate max-w-[44px]">
                  {name}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
