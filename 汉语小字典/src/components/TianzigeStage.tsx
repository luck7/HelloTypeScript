import { useEffect, useRef, useState } from "react";
import HanziWriter, { type CharacterJson } from "hanzi-writer";
import {
  ChevronLeft,
  ChevronRight,
  PenTool,
  Play,
  RotateCcw,
  Square,
} from "lucide-react";
import type { StrokeVectorData } from "@/data/seedStrokes";

export type GridStyle = "tian" | "mi";
export type StageMode = "idle" | "step" | "animate" | "quiz";
type SpeedKey = "slow" | "normal" | "fast";

const SPEED_CONFIG: Record<SpeedKey, { label: string; strokeSpeed: number; delay: number }> = {
  slow: { label: "慢", strokeSpeed: 0.55, delay: 480 },
  normal: { label: "中", strokeSpeed: 1.05, delay: 280 },
  fast: { label: "快", strokeSpeed: 1.9, delay: 140 },
};

interface TianzigeStageProps {
  char: string;
  strokeNames: string[];
  vectorData: StrokeVectorData | null;
  loading: boolean;
  mode: StageMode;
  activeStep: number; // 0-based index when mode === 'step' | 'animate' | 'quiz', -1 means none
  gridStyle: GridStyle;
  onGridStyleChange: (style: GridStyle) => void;
  onModeChange: (mode: StageMode) => void;
  onActiveStepChange: (step: number) => void;
}

const CANVAS_SIZE = 232;
const PADDING = 18;

export function TianzigeStage({
  char,
  strokeNames,
  vectorData,
  loading,
  mode,
  activeStep,
  gridStyle,
  onGridStyleChange,
  onModeChange,
  onActiveStepChange,
}: TianzigeStageProps) {
  const writerHostRef = useRef<HTMLDivElement | null>(null);
  const writerRef = useRef<HanziWriter | null>(null);
  const animTokenRef = useRef(0);

  const [speed, setSpeed] = useState<SpeedKey>("normal");
  const [quizDone, setQuizDone] = useState(false);
  const [quizMistakes, setQuizMistakes] = useState(0);
  const [quizStrokeIdx, setQuizStrokeIdx] = useState(0);
  const [quizSession, setQuizSession] = useState(0);

  const totalVectorStrokes = vectorData?.strokes.length ?? 0;
  const hasVectors = totalVectorStrokes > 0;
  const countsMatch = totalVectorStrokes === strokeNames.length;

  // Clean up writer host helper
  const destroyWriter = () => {
    animTokenRef.current += 1;
    if (writerRef.current) {
      try {
        writerRef.current.cancelQuiz();
      } catch {
        // ignore cancellation errors
      }
      writerRef.current = null;
    }
    if (writerHostRef.current) {
      writerHostRef.current.innerHTML = "";
    }
  };

  // Run HanziWriter only for interactive animate and quiz modes
  useEffect(() => {
    destroyWriter();
    setQuizDone(false);

    if (!vectorData || !writerHostRef.current) return;
    if (mode !== "animate" && mode !== "quiz") return;

    const token = ++animTokenRef.current;
    const host = writerHostRef.current;
    const dataSnapshot = vectorData;

    const writer = HanziWriter.create(host, char, {
      width: CANVAS_SIZE,
      height: CANVAS_SIZE,
      padding: PADDING,
      showOutline: true,
      showCharacter: false,
      strokeColor: "#1f1d1a",
      radicalColor: "#1f1d1a",
      outlineColor: mode === "quiz" ? "#ddd5c7" : "#ebe5da",
      highlightColor: "#b23228",
      drawingColor: "#1f1d1a",
      drawingWidth: 16,
      strokeAnimationSpeed: SPEED_CONFIG[speed].strokeSpeed,
      delayBetweenStrokes: SPEED_CONFIG[speed].delay,
      showHintAfterMisses: 2,
      highlightOnComplete: false,
      strokeFadeDuration: 260,
      charDataLoader: (_character, onComplete) => {
        onComplete(dataSnapshot as CharacterJson);
      },
    });

    writerRef.current = writer;

    if (mode === "animate") {
      const total = dataSnapshot.strokes.length;
      const playSequential = async () => {
        for (let i = 0; i < total; i++) {
          if (animTokenRef.current !== token) return;
          onActiveStepChange(i);
          await writer.animateStroke(i);
          if (animTokenRef.current !== token) return;
          const pauseMs = i < total - 1 ? SPEED_CONFIG[speed].delay : 460;
          await new Promise<void>((resolve) => window.setTimeout(resolve, pauseMs));
        }
        if (animTokenRef.current === token) {
          onModeChange("idle");
          onActiveStepChange(-1);
        }
      };
      void playSequential();
    } else if (mode === "quiz") {
      setQuizMistakes(0);
      setQuizStrokeIdx(0);
      onActiveStepChange(0);
      writer.quiz({
        onCorrectStroke: (strokeData) => {
          if (animTokenRef.current !== token) return;
          const next = strokeData.strokeNum + 1;
          setQuizStrokeIdx(next);
          if (next < dataSnapshot.strokes.length) {
            onActiveStepChange(next);
          }
        },
        onMistake: (strokeData) => {
          if (animTokenRef.current !== token) return;
          setQuizMistakes(strokeData.totalMistakes);
        },
        onComplete: (summary) => {
          if (animTokenRef.current !== token) return;
          setQuizMistakes(summary.totalMistakes);
          setQuizDone(true);
          onActiveStepChange(-1);
        },
      });
    }

    return () => {
      destroyWriter();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [char, vectorData, mode, speed, quizSession]);

  const handleToggleAnimate = () => {
    if (!hasVectors) return;
    if (mode === "animate") {
      onModeChange("idle");
      onActiveStepChange(-1);
    } else {
      onModeChange("animate");
    }
  };

  const handlePrevStep = () => {
    const total = hasVectors ? totalVectorStrokes : strokeNames.length;
    if (total === 0) return;
    onModeChange("step");
    if (activeStep <= 0) {
      onActiveStepChange(total - 1);
    } else {
      onActiveStepChange(activeStep - 1);
    }
  };

  const handleNextStep = () => {
    const total = hasVectors ? totalVectorStrokes : strokeNames.length;
    if (total === 0) return;
    onModeChange("step");
    if (activeStep < 0 || activeStep >= total - 1) {
      onActiveStepChange(0);
    } else {
      onActiveStepChange(activeStep + 1);
    }
  };

  const handleToggleQuiz = () => {
    if (!hasVectors) return;
    if (mode === "quiz") {
      onModeChange("idle");
      onActiveStepChange(-1);
    } else {
      onModeChange("quiz");
    }
  };

  const handleResetQuiz = () => {
    setQuizDone(false);
    setQuizMistakes(0);
    setQuizStrokeIdx(0);
    setQuizSession((s) => s + 1);
  };

  const transformData = HanziWriter.getScalingTransform(CANVAS_SIZE, CANVAS_SIZE, PADDING);
  const safeStep = hasVectors
    ? Math.max(0, Math.min(activeStep, totalVectorStrokes - 1))
    : Math.max(0, Math.min(activeStep, strokeNames.length - 1));

  // Starting median dot for step mode to show where the brush begins
  const activeStartPoint =
    hasVectors && mode === "step" && activeStep >= 0
      ? vectorData?.medians[safeStep]?.[0]
      : undefined;

  const currentStrokeName =
    activeStep >= 0 && (countsMatch || !hasVectors)
      ? strokeNames[safeStep]
      : undefined;

  const displayTotal = hasVectors ? totalVectorStrokes : strokeNames.length;

  return (
    <div className="flex flex-col items-center shrink-0">
      {/* Main Tianzige square */}
      <div
        className={`relative select-none bg-[#fdfcf9] transition-shadow ${
          mode === "quiz" ? "tianzige-quiz-active shadow-sm" : ""
        }`}
        style={{
          width: CANVAS_SIZE,
          height: CANVAS_SIZE,
          border: "1.75px solid var(--color-cinnabar-line)",
        }}
        aria-label={`汉字 ${char} 的${gridStyle === "tian" ? "田字格" : "米字格"}展示`}
      >
        {/* Subtle inset double frame corner feeling */}
        <svg
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          viewBox={`0 0 ${CANVAS_SIZE} ${CANVAS_SIZE}`}
          className="absolute inset-0 pointer-events-none"
          aria-hidden="true"
        >
          {/* Optional diagonal guide lines for Mizige */}
          {gridStyle === "mi" && (
            <g stroke="#eed1cd" strokeWidth="1" strokeDasharray="4 4">
              <line x1="0" y1="0" x2={CANVAS_SIZE} y2={CANVAS_SIZE} />
              <line x1={CANVAS_SIZE} y1="0" x2="0" y2={CANVAS_SIZE} />
            </g>
          )}
          {/* Vertical and horizontal dashed center axes (classic Tianzige) */}
          <g stroke="var(--color-cinnabar-dash)" strokeWidth="1.15" strokeDasharray="5 4">
            <line x1={CANVAS_SIZE / 2} y1="0" x2={CANVAS_SIZE / 2} y2={CANVAS_SIZE} />
            <line x1="0" y1={CANVAS_SIZE / 2} x2={CANVAS_SIZE} y2={CANVAS_SIZE / 2} />
          </g>
        </svg>

        {/* Grid toggle badge tucked quietly at top-right */}
        <button
          type="button"
          onClick={() => onGridStyleChange(gridStyle === "tian" ? "mi" : "tian")}
          title={gridStyle === "tian" ? "切换为米字格" : "切换为田字格"}
          className="absolute top-1.5 right-1.5 z-20 w-6 h-6 text-[11px] leading-none flex items-center justify-center rounded-[3px] border border-paper-line/90 bg-paper-card/85 text-ink-muted hover:text-cinnabar hover:border-cinnabar-line transition-colors cursor-pointer"
        >
          {gridStyle === "tian" ? "田" : "米"}
        </button>

        {/* Mode: Idle or Step with crisp SVG stroke rendering */}
        {hasVectors && (mode === "idle" || mode === "step") && (
          <svg
            width={CANVAS_SIZE}
            height={CANVAS_SIZE}
            viewBox={`0 0 ${CANVAS_SIZE} ${CANVAS_SIZE}`}
            className="absolute inset-0 z-10 pointer-events-none"
          >
            <g transform={transformData.transform}>
              {/* Faint guide silhouette during step inspection */}
              {mode === "step" &&
                vectorData!.strokes.map((d, i) => (
                  <path key={`bg-${i}`} d={d} fill="#ebe5da" />
                ))}
              {/* Rendered strokes */}
              {vectorData!.strokes.map((d, i) => {
                if (mode === "idle") {
                  return <path key={`fg-${i}`} d={d} fill="#1f1d1a" />;
                }
                if (i < safeStep) {
                  return <path key={`fg-${i}`} d={d} fill="#2f2c27" />;
                }
                if (i === safeStep) {
                  return <path key={`fg-${i}`} d={d} fill="#b23228" />;
                }
                return null;
              })}
              {/* Brush entry origin dot when stepping through strokes */}
              {activeStartPoint && (
                <circle
                  cx={activeStartPoint[0]}
                  cy={activeStartPoint[1]}
                  r={28}
                  fill="#fdfcf9"
                  stroke="#b23228"
                  strokeWidth={14}
                />
              )}
            </g>
          </svg>
        )}

        {/* Mode: HanziWriter host for Animate and Quiz */}
        <div
          ref={writerHostRef}
          className={`absolute inset-0 z-10 ${
            mode === "animate" || mode === "quiz" ? "block" : "hidden"
          }`}
        />

        {/* Fallback standard Kaiti typography when loading or offline */}
        {!hasVectors && (
          <div
            className={`absolute inset-0 z-10 flex items-center justify-center font-kaiti select-none leading-none transition-opacity ${
              loading ? "text-ink/55" : "text-ink"
            }`}
            style={{ fontSize: 174, transform: "translateY(-4px)" }}
          >
            {char}
          </div>
        )}

        {/* Gentle completion overlay in quiz mode */}
        {mode === "quiz" && quizDone && (
          <div className="absolute inset-x-2 bottom-2 z-20 flex items-center justify-between px-2.5 py-1.5 rounded bg-paper-card/95 border border-cinnabar-line/60 text-xs text-ink">
            <span className="font-medium text-cinnabar">
              {quizMistakes === 0 ? "书写端正，一气呵成" : `书写完成（提示 ${quizMistakes} 次）`}
            </span>
            <button
              type="button"
              onClick={handleResetQuiz}
              className="inline-flex items-center gap-1 text-ink-secondary hover:text-cinnabar cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              重写
            </button>
          </div>
        )}
      </div>

      {/* Live status subtitle right beneath the square */}
      <div className="h-6 mt-2 flex items-center justify-center text-xs text-ink-muted">
        {loading && !hasVectors ? (
          <span>正在载入笔顺字形…</span>
        ) : !hasVectors ? (
          <span>楷体字形（离线模式）</span>
        ) : mode === "animate" ? (
          <span>
            演示第 <strong className="font-medium text-cinnabar tabular-nums">{safeStep + 1}</strong> / {displayTotal} 画
            {currentStrokeName ? ` · ${currentStrokeName}` : ""}
          </span>
        ) : mode === "step" ? (
          <span className="inline-flex items-center gap-2">
            <span>
              第 <strong className="font-medium text-cinnabar tabular-nums">{safeStep + 1}</strong> / {displayTotal} 画
              {currentStrokeName ? ` · ${currentStrokeName}` : ""}
            </span>
            <button
              type="button"
              onClick={() => {
                onModeChange("idle");
                onActiveStepChange(-1);
              }}
              className="text-ink-faint hover:text-ink underline underline-offset-2 cursor-pointer"
            >
              全字
            </button>
          </span>
        ) : mode === "quiz" ? (
          quizDone ? (
            <span className="text-cinnabar">点击「重写」可再次练习</span>
          ) : (
            <span>
              请按笔顺描红：第{" "}
              <strong className="font-medium text-cinnabar tabular-nums">
                {Math.min(quizStrokeIdx + 1, displayTotal)}
              </strong>{" "}
              / {displayTotal} 画
              {countsMatch && strokeNames[quizStrokeIdx]
                ? `（${strokeNames[quizStrokeIdx]}）`
                : ""}
            </span>
          )
        ) : (
          <span className="text-ink-faint">点击下方按钮可演示或临摹</span>
        )}
      </div>

      {/* Control toolbar: concise, paper-inspired outlines */}
      <div className="mt-1.5 flex items-center gap-1.5" style={{ width: CANVAS_SIZE }}>
        <button
          type="button"
          onClick={handleToggleAnimate}
          disabled={!hasVectors}
          className={`flex-1 h-8 px-2.5 rounded-md border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
            mode === "animate"
              ? "bg-cinnabar text-[#fcfaf6] border-cinnabar"
              : "bg-paper-card text-ink border-paper-line hover:border-cinnabar-line hover:text-cinnabar"
          }`}
        >
          {mode === "animate" ? (
            <>
              <Square className="w-3 h-3 fill-current" />
              停止
            </>
          ) : (
            <>
              <Play className="w-3 h-3 fill-current" />
              演示笔顺
            </>
          )}
        </button>

        <div className="inline-flex rounded-md border border-paper-line bg-paper-card overflow-hidden">
          <button
            type="button"
            onClick={handlePrevStep}
            title="上一笔"
            aria-label="上一笔"
            className="w-7 h-8 flex items-center justify-center text-ink-secondary hover:text-cinnabar hover:bg-cinnabar-tint/60 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="w-px bg-paper-line my-1.5" />
          <button
            type="button"
            onClick={handleNextStep}
            title="下一笔"
            aria-label="下一笔"
            className="w-7 h-8 flex items-center justify-center text-ink-secondary hover:text-cinnabar hover:bg-cinnabar-tint/60 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleToggleQuiz}
          disabled={!hasVectors}
          className={`h-8 px-2.5 rounded-md border text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
            mode === "quiz"
              ? "bg-cinnabar-tint text-cinnabar border-cinnabar-line"
              : "bg-paper-card text-ink-secondary border-paper-line hover:border-cinnabar-line hover:text-cinnabar"
          }`}
        >
          <PenTool className="w-3 h-3" />
          {mode === "quiz" ? "退出" : "临摹"}
        </button>
      </div>

      {/* Contextual sub-control: speed picker while animating, or retry while quizzing */}
      {hasVectors && (mode === "animate" || mode === "quiz") && (
        <div className="mt-2 flex items-center justify-center gap-2 text-[11px] text-ink-muted">
          {mode === "animate" ? (
            <>
              <span>笔速</span>
              <div className="inline-flex items-center gap-1">
                {(["slow", "normal", "fast"] as SpeedKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSpeed(key)}
                    className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                      speed === key
                        ? "bg-cinnabar-tint text-cinnabar font-medium"
                        : "hover:text-ink"
                    }`}
                  >
                    {SPEED_CONFIG[key].label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={handleResetQuiz}
              className="inline-flex items-center gap-1 text-ink-secondary hover:text-cinnabar transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              清空重写
            </button>
          )}
        </div>
      )}
    </div>
  );
}
