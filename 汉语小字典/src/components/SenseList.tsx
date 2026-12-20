import type { ReactNode } from "react";
import { Volume2 } from "lucide-react";
import type { ReadingEntry } from "@/data/dictionary";

interface SenseListProps {
  char: string;
  readings: ReadingEntry[];
  activeReadingIndex: number;
  showAllReadings: boolean;
  onToggleShowAll: (showAll: boolean) => void;
  onSelectReading: (index: number) => void;
  onSpeak: () => void;
  canSpeak: boolean;
}

const CIRCLED_NUMS = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨", "⑩", "⑪", "⑫"];

/**
 * Render dictionary text replacing `～` placeholders with the headword gently tinted in cinnabar.
 * Also handles double `～～` inside entries headed by a disyllabic bracket like `〔～差〕`.
 */
function renderWithHeadword(text: string, char: string, disyllabic?: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let i = 0;
  let buffer = "";
  let key = 0;

  const flush = () => {
    if (buffer) {
      nodes.push(<span key={key++}>{buffer}</span>);
      buffer = "";
    }
  };

  while (i < text.length) {
    if (text[i] === "～") {
      if (text[i + 1] === "～") {
        flush();
        if (disyllabic) {
          nodes.push(
            <span key={key++} className="text-ink font-medium">
              {disyllabic}
            </span>
          );
        } else {
          nodes.push(
            <span key={key++} className="text-cinnabar/90">
              {char}{char}
            </span>
          );
        }
        i += 2;
      } else {
        flush();
        nodes.push(
          <span key={key++} className="text-cinnabar/90 font-normal">
            {char}
          </span>
        );
        i += 1;
      }
    } else {
      buffer += text[i];
      i += 1;
    }
  }
  flush();
  return nodes;
}

function extractDisyllabic(sense: string, char: string): string | undefined {
  const m = sense.match(/^〔～([\u4e00-\u9fff])(?:[（(][^）)]+[）)])?〕/);
  if (m) return `${char}${m[1]}`;
  const m2 = sense.match(/^〔([\u4e00-\u9fff])(?:[（(][^）)]+[）)])?～〕/);
  if (m2) return `${m2[1]}${char}`;
  return undefined;
}

function ReadingBlock({
  char,
  reading,
  index,
  showHeader,
  isActive,
  onSelect,
  onSpeak,
  canSpeak,
}: {
  char: string;
  reading: ReadingEntry;
  index: number;
  showHeader: boolean;
  isActive: boolean;
  onSelect: () => void;
  onSpeak: () => void;
  canSpeak: boolean;
}) {
  return (
    <div
      className={
        showHeader
          ? "pt-4 first:pt-0 pb-4 last:pb-0 border-b last:border-b-0 border-paper-line/70"
          : ""
      }
    >
      {showHeader && (
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <button
            type="button"
            onClick={onSelect}
            className="inline-flex items-baseline gap-2.5 group cursor-pointer"
          >
            <span
              className={`font-pinyin text-lg font-semibold tracking-wide transition-colors ${
                isActive ? "text-cinnabar" : "text-ink group-hover:text-cinnabar"
              }`}
            >
              {reading.pinyin}
            </span>
            <span className="text-[11px] text-ink-faint tabular-nums">
              读音 {index + 1} · {reading.senses.length} 项释义
            </span>
          </button>
          {canSpeak && isActive && (
            <button
              type="button"
              onClick={onSpeak}
              title={`朗读 ${char}`}
              aria-label={`朗读 ${char}`}
              className="p-1 text-ink-muted hover:text-cinnabar transition-colors cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      <ol className="space-y-3">
        {reading.senses.map((rawSense, sIdx) => {
          const disyllabic = extractDisyllabic(rawSense, char);
          const pipeIdx = rawSense.indexOf("｜");
          const defText = pipeIdx !== -1 ? rawSense.slice(0, pipeIdx) : rawSense;
          const exampleText = pipeIdx !== -1 ? rawSense.slice(pipeIdx + 1) : "";

          return (
            <li key={sIdx} className="flex items-start gap-2.5 text-[15px] leading-[1.75]">
              <span
                className="shrink-0 w-5 mt-[1px] text-[13px] text-ink-muted select-none tabular-nums"
                aria-hidden="true"
              >
                {CIRCLED_NUMS[sIdx] ?? `${sIdx + 1}.`}
              </span>
              <div className="min-w-0 flex-1">
                <span className="text-ink">
                  {renderWithHeadword(defText, char, disyllabic)}
                </span>
                {exampleText && (
                  <span className="text-[14px] text-ink-secondary">
                    <span className="mx-2 text-paper-line-strong select-none">｜</span>
                    {renderWithHeadword(exampleText, char, disyllabic)}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function SenseList({
  char,
  readings,
  activeReadingIndex,
  showAllReadings,
  onToggleShowAll,
  onSelectReading,
  onSpeak,
  canSpeak,
}: SenseListProps) {
  const safeIndex = Math.min(activeReadingIndex, Math.max(0, readings.length - 1));
  const current = readings[safeIndex];
  const isPolyphone = readings.length > 1;

  return (
    <section aria-labelledby="senses-heading" className="pt-6 border-t border-paper-line">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-baseline gap-2.5">
          <h2
            id="senses-heading"
            className="text-sm font-semibold tracking-wider text-ink font-serif-cn"
          >
            基本释义
          </h2>
          {!showAllReadings && current && (
            <span className="font-pinyin text-sm font-medium text-cinnabar">
              {current.pinyin}
            </span>
          )}
          <span className="text-xs text-ink-muted tabular-nums">
            {showAllReadings
              ? `共 ${readings.length} 个读音`
              : `${current?.senses.length ?? 0} 条`}
          </span>
        </div>

        {isPolyphone && (
          <div
            className="inline-flex items-center text-xs rounded-md border border-paper-line bg-paper-soft p-0.5"
            role="tablist"
            aria-label="释义展示方式"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!showAllReadings}
              onClick={() => onToggleShowAll(false)}
              className={`px-2.5 py-1 rounded-[4px] transition-colors cursor-pointer ${
                !showAllReadings
                  ? "bg-paper-card text-ink font-medium shadow-[0_1px_2px_rgba(31,29,26,0.06)]"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              分音查看
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={showAllReadings}
              onClick={() => onToggleShowAll(true)}
              className={`px-2.5 py-1 rounded-[4px] transition-colors cursor-pointer ${
                showAllReadings
                  ? "bg-paper-card text-ink font-medium shadow-[0_1px_2px_rgba(31,29,26,0.06)]"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              全部读音
            </button>
          </div>
        )}
      </div>

      {showAllReadings && isPolyphone ? (
        <div>
          {readings.map((reading, idx) => (
            <ReadingBlock
              key={reading.pinyin}
              char={char}
              reading={reading}
              index={idx}
              showHeader
              isActive={idx === safeIndex}
              onSelect={() => {
                onSelectReading(idx);
                onToggleShowAll(false);
              }}
              onSpeak={onSpeak}
              canSpeak={canSpeak}
            />
          ))}
        </div>
      ) : (
        current && (
          <ReadingBlock
            char={char}
            reading={current}
            index={safeIndex}
            showHeader={false}
            isActive
            onSelect={() => {}}
            onSpeak={onSpeak}
            canSpeak={canSpeak}
          />
        )
      )}
    </section>
  );
}
