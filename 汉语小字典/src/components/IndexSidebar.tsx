import { useMemo } from "react";
import { RotateCcw } from "lucide-react";
import {
  ALPHABET_LETTERS,
  ENTRIES_BY_STROKE,
  FEATURED_CHARS,
  FIRST_STROKE_CATEGORIES,
  getAvailableTones,
  getLetterHits,
  getRadicalExtraStrokes,
  getRadicalHits,
  getRadicalStrokeCount,
  getRadicalStrokeGroupHits,
  getSyllableHits,
  RADICAL_INFO_MAP,
  RADICAL_STROKE_COUNTS,
  RADICALS_BY_STROKE,
  STROKE_COUNTS,
  SYLLABLES_BY_LETTER,
  TONE_LABELS,
  type FirstStrokeCategory,
  type SearchHit,
  type SearchOutcome,
  type ToneNumber,
} from "@/data/dictionary";

export type BrowseTab = "pinyin" | "radical" | "stroke";

interface IndexSidebarProps {
  tab: BrowseTab;
  onTabChange: (tab: BrowseTab) => void;
  // Pinyin index state
  letter: string;
  syllable: string | null;
  tone: ToneNumber | "all";
  onLetterChange: (letter: string) => void;
  onSyllableChange: (syllable: string | null) => void;
  onToneChange: (tone: ToneNumber | "all") => void;
  // Radical index state
  radicalStroke: number;
  selectedRadical: string | null;
  extraStroke: number | "all";
  onRadicalStrokeChange: (strokes: number) => void;
  onSelectedRadicalChange: (radical: string | null) => void;
  onExtraStrokeChange: (extra: number | "all") => void;
  // Stroke index state
  strokeCount: number;
  firstStroke: FirstStrokeCategory | "all";
  onStrokeCountChange: (count: number) => void;
  onFirstStrokeChange: (cat: FirstStrokeCategory | "all") => void;
  // Active search overriding browse mode
  searchQuery: string;
  searchOutcome: SearchOutcome;
  onClearSearch: () => void;
  // Polyphone filter
  onlyPolyphone: boolean;
  onTogglePolyphone: () => void;
  // Selection & history
  selectedChar: string;
  recentChars: string[];
  onSelectChar: (char: string, preferredPinyin?: string) => void;
  // Shortcuts from search bar into structured index
  onPickSyllableShortcut: (syllable: string) => void;
  onPickRadicalShortcut: (radical: string) => void;
}

const BROWSE_TABS: { id: BrowseTab; label: string }[] = [
  { id: "pinyin", label: "拼音查字" },
  { id: "radical", label: "部首查字" },
  { id: "stroke", label: "笔画查字" },
];

export function IndexSidebar({
  tab,
  onTabChange,
  letter,
  syllable,
  tone,
  onLetterChange,
  onSyllableChange,
  onToneChange,
  radicalStroke,
  selectedRadical,
  extraStroke,
  onRadicalStrokeChange,
  onSelectedRadicalChange,
  onExtraStrokeChange,
  strokeCount,
  firstStroke,
  onStrokeCountChange,
  onFirstStrokeChange,
  searchQuery,
  searchOutcome,
  onClearSearch,
  onlyPolyphone,
  onTogglePolyphone,
  selectedChar,
  recentChars,
  onSelectChar,
  onPickSyllableShortcut,
  onPickRadicalShortcut,
}: IndexSidebarProps) {
  const isSearching = searchQuery.trim().length > 0;

  const syllablesForLetter = useMemo(
    () => SYLLABLES_BY_LETTER.get(letter) ?? [],
    [letter]
  );

  const availableTones = useMemo(
    () => (syllable ? getAvailableTones(syllable) : []),
    [syllable]
  );

  const radicalsForStroke = useMemo(
    () => RADICALS_BY_STROKE.get(radicalStroke) ?? [],
    [radicalStroke]
  );

  const availableExtraStrokes = useMemo(
    () => (selectedRadical ? getRadicalExtraStrokes(selectedRadical) : []),
    [selectedRadical]
  );

  const selectedRadicalInfo = selectedRadical
    ? RADICAL_INFO_MAP.get(selectedRadical)
    : undefined;

  // Suggest related longer syllables when searching an exact short pinyin like "he"
  const relatedSyllables = useMemo(() => {
    if (!isSearching || searchOutcome.kind !== "pinyin") return [];
    const cleaned = searchQuery.trim().toLowerCase().replace(/\s+/g, "").replace(/u:/g, "v");
    if (!/^[a-zü]{1,4}$/.test(cleaned)) return [];
    const target = cleaned.replace(/v/g, "ü");
    const init = target[0]?.toUpperCase();
    if (!init) return [];
    const list = SYLLABLES_BY_LETTER.get(init) ?? [];
    return list.filter((s) => s !== target && s.startsWith(target)).slice(0, 8);
  }, [isSearching, searchOutcome.kind, searchQuery]);

  // Compute displayed character hits
  const { rawHits, summaryTitle, summarySub } = useMemo((): {
    rawHits: SearchHit[];
    summaryTitle: string;
    summarySub?: string;
  } => {
    if (isSearching) {
      return {
        rawHits: searchOutcome.hits,
        summaryTitle: searchOutcome.label,
      };
    }
    if (tab === "pinyin") {
      if (syllable) {
        const toneText =
          tone === "all"
            ? ""
            : ` · ${TONE_LABELS.find((t) => t.value === tone)?.label ?? ""}`;
        return {
          rawHits: getSyllableHits(syllable, tone),
          summaryTitle: `拼音 ${syllable}${toneText}`,
        };
      }
      return {
        rawHits: getLetterHits(letter),
        summaryTitle: `字母 ${letter} 全部`,
      };
    }

    if (tab === "radical") {
      if (selectedRadical) {
        const extraText = extraStroke === "all" ? "" : ` · 余 ${extraStroke} 画`;
        return {
          rawHits: getRadicalHits(selectedRadical, extraStroke),
          summaryTitle: `部首「${selectedRadical}」${extraText}`,
          summarySub: extraStroke === "all" ? selectedRadicalInfo?.alias : undefined,
        };
      }
      return {
        rawHits: getRadicalStrokeGroupHits(radicalStroke),
        summaryTitle: `${radicalStroke} 画部首全部`,
      };
    }

    const byStroke = ENTRIES_BY_STROKE.get(strokeCount) ?? [];
    const filtered =
      firstStroke === "all"
        ? byStroke
        : byStroke.filter((e) => e.firstStroke === firstStroke);
    const fsName =
      firstStroke === "all"
        ? ""
        : ` · ${FIRST_STROKE_CATEGORIES.find((c) => c.id === firstStroke)?.name ?? ""}起笔`;
    return {
      rawHits: filtered.map((entry) => ({ entry })),
      summaryTitle: `${strokeCount} 画${fsName}`,
    };
  }, [
    isSearching,
    searchOutcome,
    tab,
    syllable,
    tone,
    letter,
    selectedRadical,
    selectedRadicalInfo,
    extraStroke,
    radicalStroke,
    strokeCount,
    firstStroke,
  ]);

  const displayedHits = useMemo(
    () => (onlyPolyphone ? rawHits.filter((h) => h.entry.isPolyphone) : rawHits),
    [rawHits, onlyPolyphone]
  );

  // Per first-stroke count helper for current stroke count
  const firstStrokeCounts = useMemo(() => {
    const byStroke = ENTRIES_BY_STROKE.get(strokeCount) ?? [];
    const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const e of byStroke) {
      counts[e.firstStroke] = (counts[e.firstStroke] ?? 0) + 1;
    }
    return counts;
  }, [strokeCount]);

  return (
    <aside
      aria-label="查字索引"
      className="bg-paper-card border border-paper-line rounded-lg flex flex-col lg:max-h-[calc(100vh-3rem)]"
    >
      {/* Top tab switcher: Pinyin / Radical / Stroke */}
      <div className="flex items-center gap-6 border-b border-paper-line px-4 shrink-0" role="tablist">
        {BROWSE_TABS.map((item) => {
          const active = !isSearching && tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                if (isSearching) onClearSearch();
                onTabChange(item.id);
              }}
              className={`relative py-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active ? "text-cinnabar" : "text-ink-muted hover:text-ink"
              }`}
            >
              {item.label}
              {active && (
                <span className="absolute inset-x-0 bottom-0 h-[2px] bg-cinnabar rounded-full" />
              )}
            </button>
          );
        })}
      </div>

      {/* Index controls (Pinyin, Radical, or Stroke selector) */}
      {!isSearching && (
        <div className="px-4 py-3.5 border-b border-paper-line/80 bg-paper-soft/60 shrink-0">
          {tab === "pinyin" && (
            <div className="space-y-3">
              {/* A-Z grid */}
              <div className="grid grid-cols-9 gap-1">
                {ALPHABET_LETTERS.map((l) => {
                  const hasSyllables = SYLLABLES_BY_LETTER.has(l);
                  const active = letter === l;
                  return (
                    <button
                      key={l}
                      type="button"
                      disabled={!hasSyllables}
                      onClick={() => onLetterChange(l)}
                      title={hasSyllables ? `首字母 ${l}` : `汉语拼音无 ${l} 开头音节`}
                      className={`h-7 text-xs font-pinyin font-medium rounded-[4px] transition-colors ${
                        !hasSyllables
                          ? "text-ink-faint/45 cursor-not-allowed"
                          : active
                            ? "bg-cinnabar text-[#fcfaf6] cursor-pointer"
                            : "text-ink-secondary hover:bg-paper hover:text-cinnabar cursor-pointer"
                      }`}
                    >
                      {l}
                    </button>
                  );
                })}
              </div>

              {/* Syllables under selected letter */}
              <div className="flex flex-wrap gap-1 pt-2 border-t border-paper-line/60 max-h-24 overflow-y-auto dict-scroll">
                <button
                  type="button"
                  onClick={() => onSyllableChange(null)}
                  className={`px-2 py-0.5 text-xs rounded-[4px] transition-colors cursor-pointer ${
                    syllable === null
                      ? "bg-cinnabar-tint text-cinnabar font-medium border border-cinnabar-line/70"
                      : "text-ink-muted hover:text-ink border border-transparent"
                  }`}
                >
                  全部
                </button>
                {syllablesForLetter.map((syl) => {
                  const active = syllable === syl;
                  return (
                    <button
                      key={syl}
                      type="button"
                      onClick={() => onSyllableChange(active ? null : syl)}
                      className={`px-2 py-0.5 text-xs font-pinyin rounded-[4px] transition-colors cursor-pointer ${
                        active
                          ? "bg-cinnabar-tint text-cinnabar font-medium border border-cinnabar-line/70"
                          : "text-ink-secondary hover:bg-paper hover:text-ink border border-transparent"
                      }`}
                    >
                      {syl}
                    </button>
                  );
                })}
              </div>

              {/* Tone filter pills when a specific syllable is selected */}
              {syllable && availableTones.length > 1 && (
                <div className="flex flex-wrap items-center gap-1 pt-2 border-t border-paper-line/60">
                  <button
                    type="button"
                    onClick={() => onToneChange("all")}
                    className={`px-2 py-0.5 text-[11px] rounded-full transition-colors cursor-pointer ${
                      tone === "all"
                        ? "bg-ink text-[#fcfaf6]"
                        : "text-ink-muted hover:text-ink hover:bg-paper"
                    }`}
                  >
                    不限调
                  </button>
                  {availableTones.map((t) => {
                    const meta = TONE_LABELS.find((item) => item.value === t)!;
                    const active = tone === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => onToneChange(active ? "all" : t)}
                        className={`px-2 py-0.5 text-[11px] rounded-full transition-colors cursor-pointer ${
                          active
                            ? "bg-ink text-[#fcfaf6]"
                            : "text-ink-secondary hover:text-ink hover:bg-paper"
                        }`}
                      >
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === "radical" && (
            <div className="space-y-3">
              {/* Radical stroke count header + balanced 7x2 matrix (1-14 strokes) */}
              <div>
                <div className="flex items-center justify-between text-[11px] text-ink-muted mb-1.5">
                  <span>部首笔画</span>
                  <span className="text-ink-faint tabular-nums">
                    {radicalsForStroke.length} 个部首
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {RADICAL_STROKE_COUNTS.map((count) => {
                    const active = radicalStroke === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => onRadicalStrokeChange(count)}
                        title={`${count} 画部首（${RADICALS_BY_STROKE.get(count)?.length ?? 0} 个）`}
                        className={`h-7 text-xs tabular-nums font-medium rounded-[4px] transition-colors cursor-pointer ${
                          active
                            ? "bg-cinnabar text-[#fcfaf6]"
                            : "text-ink-secondary hover:bg-paper hover:text-cinnabar"
                        }`}
                      >
                        {count}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Radicals belonging to selected stroke count */}
              <div className="flex flex-wrap gap-1 pt-2 border-t border-paper-line/60 max-h-28 overflow-y-auto dict-scroll">
                <button
                  type="button"
                  onClick={() => onSelectedRadicalChange(null)}
                  className={`h-8 px-2 text-xs rounded-[4px] transition-colors cursor-pointer ${
                    selectedRadical === null
                      ? "bg-cinnabar-tint text-cinnabar font-medium border border-cinnabar-line/70"
                      : "text-ink-muted hover:text-ink border border-transparent"
                  }`}
                >
                  全部
                </button>
                {radicalsForStroke.map((info) => {
                  const active = selectedRadical === info.radical;
                  const tip = info.alias
                    ? `${info.radical}（${info.alias}）· ${info.count} 字`
                    : `${info.radical}部 · ${info.count} 字`;
                  return (
                    <button
                      key={info.radical}
                      type="button"
                      onClick={() => onSelectedRadicalChange(active ? null : info.radical)}
                      title={tip}
                      aria-label={tip}
                      aria-pressed={active}
                      className={`w-8 h-8 flex items-center justify-center font-serif-cn text-[15px] leading-none rounded-[4px] transition-colors cursor-pointer ${
                        active
                          ? "bg-cinnabar-tint text-cinnabar font-medium border border-cinnabar-line/70"
                          : "text-ink-secondary hover:bg-paper hover:text-ink border border-transparent"
                      }`}
                    >
                      {info.radical}
                    </button>
                  );
                })}
              </div>

              {/* Remaining (extra) strokes filter when a specific radical is chosen */}
              {selectedRadical && availableExtraStrokes.length > 1 && (
                <div className="flex flex-wrap items-center gap-1 pt-2 border-t border-paper-line/60 max-h-[60px] overflow-y-auto dict-scroll">
                  <span className="text-[11px] text-ink-muted mr-0.5 shrink-0">部外</span>
                  <button
                    type="button"
                    onClick={() => onExtraStrokeChange("all")}
                    className={`px-2 py-0.5 text-[11px] rounded-full transition-colors cursor-pointer ${
                      extraStroke === "all"
                        ? "bg-ink text-[#fcfaf6]"
                        : "text-ink-muted hover:text-ink hover:bg-paper"
                    }`}
                  >
                    不限
                  </button>
                  {availableExtraStrokes.map((extra) => {
                    const active = extraStroke === extra;
                    return (
                      <button
                        key={extra}
                        type="button"
                        onClick={() => onExtraStrokeChange(active ? "all" : extra)}
                        title={`部首外 ${extra} 画`}
                        className={`min-w-[26px] px-1.5 py-0.5 text-[11px] tabular-nums rounded-full transition-colors cursor-pointer ${
                          active
                            ? "bg-ink text-[#fcfaf6]"
                            : "text-ink-secondary hover:text-ink hover:bg-paper"
                        }`}
                      >
                        {extra}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === "stroke" && (
            <div className="space-y-3">
              {/* 1-24 strokes balanced 8x3 matrix */}
              <div className="grid grid-cols-8 gap-1">
                {STROKE_COUNTS.map((count) => {
                  const active = strokeCount === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => onStrokeCountChange(count)}
                      className={`h-7 text-xs tabular-nums font-medium rounded-[4px] transition-colors cursor-pointer ${
                        active
                          ? "bg-cinnabar text-[#fcfaf6]"
                          : "text-ink-secondary hover:bg-paper hover:text-cinnabar"
                      }`}
                    >
                      {count}
                    </button>
                  );
                })}
              </div>

              {/* First-stroke category filter (横 竖 撇 点 折) */}
              <div className="flex flex-wrap items-center gap-1 pt-2 border-t border-paper-line/60">
                <span className="text-[11px] text-ink-muted mr-1">起笔</span>
                <button
                  type="button"
                  onClick={() => onFirstStrokeChange("all")}
                  className={`px-2 py-0.5 text-xs rounded-[4px] transition-colors cursor-pointer ${
                    firstStroke === "all"
                      ? "bg-cinnabar-tint text-cinnabar font-medium border border-cinnabar-line/70"
                      : "text-ink-muted hover:text-ink border border-transparent"
                  }`}
                >
                  全部
                </button>
                {FIRST_STROKE_CATEGORIES.map((cat) => {
                  const count = firstStrokeCounts[cat.id] ?? 0;
                  const active = firstStroke === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      disabled={count === 0}
                      onClick={() => onFirstStrokeChange(active ? "all" : cat.id)}
                      title={`${cat.name}（${cat.hint}），共 ${count} 字`}
                      className={`px-2 py-0.5 text-xs rounded-[4px] transition-colors inline-flex items-center gap-1 ${
                        count === 0
                          ? "text-ink-faint/45 border border-transparent cursor-not-allowed"
                          : active
                            ? "bg-cinnabar-tint text-cinnabar font-medium border border-cinnabar-line/70 cursor-pointer"
                            : "text-ink-secondary hover:bg-paper hover:text-ink border border-transparent cursor-pointer"
                      }`}
                    >
                      <span className="text-[11px] opacity-80">{cat.glyph}</span>
                      <span>{cat.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Result meta bar */}
      <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-paper-line/60 text-xs shrink-0">
        <div className="min-w-0 flex items-center gap-1.5">
          <span className="font-medium text-ink truncate">{summaryTitle}</span>
          {summarySub && (
            <span className="text-ink-muted shrink-0">{summarySub}</span>
          )}
          <span className="text-ink-faint tabular-nums shrink-0 ml-0.5">
            {displayedHits.length} 字
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {rawHits.some((h) => h.entry.isPolyphone) && (
            <button
              type="button"
              onClick={onTogglePolyphone}
              aria-pressed={onlyPolyphone}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] border transition-colors cursor-pointer ${
                onlyPolyphone
                  ? "bg-cinnabar-tint text-cinnabar border-cinnabar-line"
                  : "text-ink-muted border-paper-line hover:text-ink"
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-cinnabar" />
              多音
            </button>
          )}
          {isSearching && (
            <button
              type="button"
              onClick={onClearSearch}
              className="inline-flex items-center gap-1 text-[11px] text-ink-muted hover:text-cinnabar transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              返回
            </button>
          )}
        </div>
      </div>

      {/* Related longer syllables when searching an exact short pinyin */}
      {relatedSyllables.length > 0 && (
        <div className="px-4 py-2 border-b border-paper-line/50 bg-paper-soft/50 flex flex-wrap items-center gap-1 text-[11px] shrink-0">
          <span className="text-ink-faint mr-0.5">相近音节</span>
          {relatedSyllables.map((syl) => (
            <button
              key={syl}
              type="button"
              onClick={() => onPickSyllableShortcut(syl)}
              className="px-1.5 py-0.5 rounded font-pinyin text-ink-secondary hover:text-cinnabar hover:bg-cinnabar-tint/70 transition-colors cursor-pointer"
            >
              {syl}
            </button>
          ))}
        </div>
      )}

      {/* Shortcut to refine by extra strokes when searching directly by radical */}
      {isSearching && searchOutcome.kind === "radical" && searchOutcome.matchedRadical && (
        <div className="px-4 py-2 border-b border-paper-line/50 bg-paper-soft/50 flex items-center justify-between text-[11px] shrink-0">
          <span className="text-ink-faint">
            已按部首检索（{getRadicalStrokeCount(searchOutcome.matchedRadical)} 画）
          </span>
          <button
            type="button"
            onClick={() => onPickRadicalShortcut(searchOutcome.matchedRadical!)}
            className="text-cinnabar hover:underline underline-offset-2 cursor-pointer"
          >
            按部外笔画细筛
          </button>
        </div>
      )}

      {/* Notice for characters outside the 3,500 Tier-1 standard table */}
      {isSearching && searchOutcome.unlistedChars.length > 0 && (
        <div className="px-4 py-2 bg-paper-soft border-b border-paper-line/60 text-xs text-ink-muted shrink-0">
          未在一级字表（3500字）中收录：
          <span className="font-serif-cn text-ink ml-1 tracking-widest">
            {searchOutcome.unlistedChars.join("、")}
          </span>
        </div>
      )}

      {/* Character grid list */}
      <div className="p-3 overflow-y-auto dict-scroll flex-1 max-h-[290px] sm:max-h-[340px] lg:max-h-none">
        {displayedHits.length > 0 ? (
          <div className="grid grid-cols-5 sm:grid-cols-7 lg:grid-cols-5 gap-1.5">
            {displayedHits.map(({ entry, matchedPinyin }) => {
              const active = entry.char === selectedChar;
              const subLabel = matchedPinyin ?? entry.readings[0]?.pinyin ?? "";
              const radStrokes = getRadicalStrokeCount(entry.radical);
              const extra = Math.max(0, entry.strokes - radStrokes);
              const tooltip =
                tab === "radical" && !isSearching
                  ? `${entry.char}（${entry.readings.map((r) => r.pinyin).join(" / ")} · ${entry.radical}+${extra}画，共${entry.strokes}画）`
                  : entry.isPolyphone
                    ? `${entry.char}（${entry.readings.map((r) => r.pinyin).join(" / ")}）`
                    : `${entry.char}（${entry.readings[0]?.pinyin ?? ""} · ${entry.strokes}画）`;
              return (
                <button
                  key={entry.char}
                  type="button"
                  onClick={() => onSelectChar(entry.char, matchedPinyin)}
                  title={tooltip}
                  aria-current={active ? "true" : undefined}
                  className={`relative flex flex-col items-center justify-center py-2 px-1 rounded-[5px] border transition-colors cursor-pointer ${
                    active
                      ? "bg-cinnabar-tint border-cinnabar text-cinnabar"
                      : "bg-paper-soft/45 border-paper-line/70 text-ink hover:border-cinnabar-line hover:bg-paper-card"
                  }`}
                >
                  {entry.isPolyphone && (
                    <span
                      className="absolute top-1.5 right-1.5 w-[5px] h-[5px] rounded-full bg-cinnabar/80"
                      aria-label="多音字"
                    />
                  )}
                  <span className="font-serif-cn text-[22px] leading-tight font-medium">
                    {entry.char}
                  </span>
                  <span
                    className={`mt-0.5 text-[10.5px] leading-none font-pinyin truncate max-w-full ${
                      active ? "text-cinnabar/90 font-medium" : "text-ink-muted"
                    }`}
                  >
                    {subLabel}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="py-12 text-center text-xs text-ink-muted space-y-1.5">
            <p className="text-sm text-ink-secondary font-serif-cn">未查到符合条件的汉字</p>
            <p className="text-ink-faint">
              {onlyPolyphone
                ? "当前范围内无多音字，可取消「多音」筛选"
                : "可尝试输入汉字、拼音（如 he、lv）、部首（如 氵、三点水）或笔画数"}
            </p>
          </div>
        )}
      </div>

      {/* Quiet footer row: recent or featured quick picks */}
      <div className="px-4 py-2.5 border-t border-paper-line bg-paper-soft/60 rounded-b-lg shrink-0">
        <div className="flex items-center gap-2 overflow-x-auto dict-scroll">
          <span className="text-[11px] text-ink-faint shrink-0">
            {recentChars.length > 0 ? "最近" : "示例"}
          </span>
          <div className="flex items-center gap-1">
            {(recentChars.length > 0 ? recentChars : FEATURED_CHARS).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => onSelectChar(ch)}
                className={`w-6 h-6 text-sm font-serif-cn rounded flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                  ch === selectedChar
                    ? "bg-cinnabar text-[#fcfaf6]"
                    : "text-ink-secondary hover:text-cinnabar hover:bg-paper"
                }`}
              >
                {ch}
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
