import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Search,
  Volume2,
  X,
} from "lucide-react";
import {
  ALL_ENTRIES,
  CHAR_MAP,
  getCachedStrokeVectors,
  getRadicalStrokeCount,
  loadStrokeVectors,
  POLYPHONE_COUNT,
  RADICAL_COUNT,
  RADICALS_BY_STROKE,
  searchDictionary,
  type FirstStrokeCategory,
  type HanziEntry,
  type ToneNumber,
} from "@/data/dictionary";
import type { StrokeVectorData } from "@/data/seedStrokes";
import { IndexSidebar, type BrowseTab } from "@/components/IndexSidebar";
import { SenseList } from "@/components/SenseList";
import { StrokeOrderStrip } from "@/components/StrokeOrderStrip";
import {
  TianzigeStage,
  type GridStyle,
  type StageMode,
} from "@/components/TianzigeStage";

const DEFAULT_CHAR = "汉";
const RECENT_STORAGE_KEY = "hanyu_xiaozidian_recent_v1";
const MAX_RECENT = 10;

function readStoredRecent(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((ch): ch is string => typeof ch === "string" && CHAR_MAP.has(ch))
      .slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

export function App() {
  const initialEntry = CHAR_MAP.get(DEFAULT_CHAR) ?? ALL_ENTRIES[0];

  const [selectedChar, setSelectedChar] = useState<string>(initialEntry.char);
  const [activeReadingIdx, setActiveReadingIdx] = useState<number>(0);
  const [showAllReadings, setShowAllReadings] = useState<boolean>(false);

  // Tianzige interactive stage state
  const [gridStyle, setGridStyle] = useState<GridStyle>("tian");
  const [stageMode, setStageMode] = useState<StageMode>("idle");
  const [activeStep, setActiveStep] = useState<number>(-1);
  const [vectorData, setVectorData] = useState<StrokeVectorData | null>(() =>
    getCachedStrokeVectors(initialEntry.char)
  );
  const [vectorLoading, setVectorLoading] = useState<boolean>(false);

  // Search & sidebar browse state
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isComposing, setIsComposing] = useState<boolean>(false);
  const [browseTab, setBrowseTab] = useState<BrowseTab>("pinyin");
  const [letter, setLetter] = useState<string>(initialEntry.readings[0]?.initial ?? "H");
  const [syllable, setSyllable] = useState<string | null>(
    initialEntry.readings[0]?.plain ?? "he"
  );
  const [tone, setTone] = useState<ToneNumber | "all">("all");
  const [radicalStroke, setRadicalStroke] = useState<number>(() =>
    getRadicalStrokeCount(initialEntry.radical)
  );
  const [selectedRadical, setSelectedRadical] = useState<string | null>(
    initialEntry.radical
  );
  const [extraStroke, setExtraStroke] = useState<number | "all">("all");
  const [strokeCount, setStrokeCount] = useState<number>(initialEntry.strokes);
  const [firstStroke, setFirstStroke] = useState<FirstStrokeCategory | "all">("all");
  const [onlyPolyphone, setOnlyPolyphone] = useState<boolean>(false);
  const [recentChars, setRecentChars] = useState<string[]>(() => readStoredRecent());

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const sidebarRef = useRef<HTMLDivElement | null>(null);
  const detailRef = useRef<HTMLElement | null>(null);

  const entry: HanziEntry = useMemo(
    () => CHAR_MAP.get(selectedChar) ?? ALL_ENTRIES[0],
    [selectedChar]
  );

  const canSpeak =
    typeof window !== "undefined" && "speechSynthesis" in window;

  const searchOutcome = useMemo(
    () => searchDictionary(searchQuery),
    [searchQuery]
  );

  // Load MakeMeAHanzi vector strokes for the selected character (cached immediately for seeds)
  useEffect(() => {
    const cached = getCachedStrokeVectors(entry.char);
    if (cached) {
      setVectorData(cached);
      setVectorLoading(false);
      return;
    }

    let cancelled = false;
    setVectorData(null);
    setVectorLoading(true);

    loadStrokeVectors(entry.char).then((data) => {
      if (cancelled) return;
      setVectorData(data);
      setVectorLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [entry.char]);

  // Press "/" anywhere outside input to jump cleanly into search box
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const recordRecent = useCallback((ch: string) => {
    setRecentChars((prev) => {
      const next = [ch, ...prev.filter((item) => item !== ch)].slice(0, MAX_RECENT);
      try {
        window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const selectCharacter = useCallback(
    (char: string, preferredPinyin?: string, shouldScrollMobile = false) => {
      const target = CHAR_MAP.get(char);
      if (!target) return;

      setSelectedChar(target.char);
      setStageMode("idle");
      setActiveStep(-1);

      if (preferredPinyin) {
        const foundIdx = target.readings.findIndex((r) => r.pinyin === preferredPinyin);
        setActiveReadingIdx(foundIdx >= 0 ? foundIdx : 0);
        setShowAllReadings(false);
      } else if (target.char !== selectedChar) {
        setActiveReadingIdx(0);
      }

      if (target.char !== selectedChar) {
        recordRecent(target.char);
      }

      if (shouldScrollMobile && window.innerWidth < 1024) {
        detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [recordRecent, selectedChar]
  );

  // Immediately show the first valid Tier-1 character when user types/pastes Hanzi directly
  useEffect(() => {
    if (isComposing) return;
    if (searchOutcome.kind === "hanzi" && searchOutcome.hits.length > 0) {
      const first = searchOutcome.hits[0].entry.char;
      if (first !== selectedChar) {
        selectCharacter(first);
      }
    }
  }, [isComposing, searchOutcome, selectCharacter, selectedChar]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchOutcome.hits.length > 0) {
      const first = searchOutcome.hits[0];
      selectCharacter(first.entry.char, first.matchedPinyin, true);
    }
  };

  const handleSpeak = useCallback(() => {
    if (!canSpeak) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(entry.char);
      utter.lang = "zh-CN";
      utter.rate = 0.85;
      const voices = window.speechSynthesis.getVoices();
      const zhVoice =
        voices.find((v) => v.lang === "zh-CN" && v.localService) ??
        voices.find((v) => v.lang.toLowerCase().startsWith("zh"));
      if (zhVoice) utter.voice = zhVoice;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore speech synthesis restrictions
    }
  }, [canSpeak, entry.char]);

  const handleSelectStep = useCallback(
    (stepIdx: number) => {
      if (stageMode === "step" && activeStep === stepIdx) {
        setStageMode("idle");
        setActiveStep(-1);
        return;
      }
      setStageMode("step");
      setActiveStep(stepIdx);
    },
    [stageMode, activeStep]
  );

  const scrollToSidebarMobile = () => {
    if (window.innerWidth < 1024) {
      sidebarRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleJumpToStroke = (count: number) => {
    setSearchQuery("");
    setOnlyPolyphone(false);
    setBrowseTab("stroke");
    setStrokeCount(count);
    setFirstStroke("all");
    scrollToSidebarMobile();
  };

  const handleJumpToRadical = (rad: string) => {
    setSearchQuery("");
    setOnlyPolyphone(false);
    setBrowseTab("radical");
    setRadicalStroke(getRadicalStrokeCount(rad));
    setSelectedRadical(rad);
    setExtraStroke("all");
    scrollToSidebarMobile();
  };

  const handleRadicalStrokeChange = (nextStrokes: number) => {
    setRadicalStroke(nextStrokes);
    const firstRad = RADICALS_BY_STROKE.get(nextStrokes)?.[0]?.radical ?? null;
    setSelectedRadical(firstRad);
    setExtraStroke("all");
    setOnlyPolyphone(false);
  };

  const handleSelectedRadicalChange = (nextRadical: string | null) => {
    setSelectedRadical(nextRadical);
    setExtraStroke("all");
    setOnlyPolyphone(false);
  };

  const handleLetterChange = (nextLetter: string) => {
    setLetter(nextLetter);
    setSyllable(null);
    setTone("all");
    setOnlyPolyphone(false);
  };

  const handleSyllableChange = (nextSyllable: string | null) => {
    setSyllable(nextSyllable);
    setTone("all");
  };

  const handlePickSyllableShortcut = (targetSyllable: string) => {
    setSearchQuery("");
    setOnlyPolyphone(false);
    setBrowseTab("pinyin");
    setLetter((targetSyllable[0] ?? "A").toUpperCase());
    setSyllable(targetSyllable);
    setTone("all");
  };

  const safeReadingIdx = Math.min(activeReadingIdx, Math.max(0, entry.readings.length - 1));
  const activeReading = entry.readings[safeReadingIdx];

  const prevEntry = entry.index > 1 ? ALL_ENTRIES[entry.index - 2] : null;
  const nextEntry = entry.index < ALL_ENTRIES.length ? ALL_ENTRIES[entry.index] : null;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Quiet, restrained dictionary header */}
      <header className="border-b border-paper-line bg-paper-card/85 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          {/* Brand title with subtle cinnabar seal mark */}
          <div className="flex items-center gap-3 shrink-0">
            <span
              className="seal-mark w-9 h-9 rounded-[4px] flex items-center justify-center font-serif-cn text-[19px] font-bold leading-none select-none shrink-0"
              aria-hidden="true"
            >
              典
            </span>
            <div>
              <h1 className="font-serif-cn text-xl font-bold tracking-[0.12em] text-ink leading-tight">
                汉语小字典
              </h1>
              <p className="text-[11px] text-ink-muted tracking-wide mt-0.5">
                通用规范汉字表 · 一级字表 3500 字
              </p>
            </div>
          </div>

          {/* Unified instant search box */}
          <form
            onSubmit={handleSearchSubmit}
            role="search"
            className="relative w-full sm:max-w-sm md:max-w-md"
          >
            <Search
              className="w-4 h-4 text-ink-faint absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
              }}
              onCompositionStart={() => setIsComposing(true)}
              onCompositionEnd={(e) => {
                setIsComposing(false);
                setSearchQuery(e.currentTarget.value);
              }}
              placeholder="输入汉字、拼音（如 he、he2）、部首或笔画数"
              aria-label="查询汉字、拼音、部首或笔画数"
              className="w-full h-10 pl-10 pr-9 rounded-md border border-paper-line-strong/80 bg-paper-soft text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:bg-paper-card focus:border-cinnabar-line transition-colors"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  searchInputRef.current?.focus();
                }}
                aria-label="清空输入"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-faint hover:text-ink transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <kbd
                className="hidden md:inline-flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[11px] font-pinyin text-ink-faint border border-paper-line rounded bg-paper-card select-none pointer-events-none"
                aria-hidden="true"
              >
                /
              </kbd>
            )}
          </form>
        </div>
      </header>

      {/* Main workspace: index sidebar on the left, calm reading sheet on the right */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-[348px_minmax(0,1fr)] gap-6 lg:gap-8 items-start">
          {/* Left: Pinyin, Radical & Stroke lookup index */}
          <div ref={sidebarRef} className="scroll-mt-4 lg:sticky lg:top-6">
            <IndexSidebar
              tab={browseTab}
              onTabChange={setBrowseTab}
              letter={letter}
              syllable={syllable}
              tone={tone}
              onLetterChange={handleLetterChange}
              onSyllableChange={handleSyllableChange}
              onToneChange={setTone}
              radicalStroke={radicalStroke}
              selectedRadical={selectedRadical}
              extraStroke={extraStroke}
              onRadicalStrokeChange={handleRadicalStrokeChange}
              onSelectedRadicalChange={handleSelectedRadicalChange}
              onExtraStrokeChange={setExtraStroke}
              strokeCount={strokeCount}
              firstStroke={firstStroke}
              onStrokeCountChange={(c) => {
                setStrokeCount(c);
                setFirstStroke("all");
                setOnlyPolyphone(false);
              }}
              onFirstStrokeChange={setFirstStroke}
              searchQuery={searchQuery}
              searchOutcome={searchOutcome}
              onClearSearch={() => {
                setSearchQuery("");
                setOnlyPolyphone(false);
              }}
              onlyPolyphone={onlyPolyphone}
              onTogglePolyphone={() => setOnlyPolyphone((v) => !v)}
              selectedChar={entry.char}
              recentChars={recentChars}
              onSelectChar={(ch, py) => selectCharacter(ch, py, true)}
              onPickSyllableShortcut={handlePickSyllableShortcut}
              onPickRadicalShortcut={handleJumpToRadical}
            />
          </div>

          {/* Right: Single character reading sheet */}
          <article
            ref={detailRef}
            key={entry.char}
            aria-label={`汉字 ${entry.char} 详解`}
            className="bg-paper-card border border-paper-line rounded-lg px-5 py-6 sm:px-9 sm:py-8 scroll-mt-4 animate-paper-in"
          >
            {/* Top section: Tianzige + Readings & Character metadata */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-7 sm:gap-9 pb-7">
              <TianzigeStage
                char={entry.char}
                strokeNames={entry.strokeNames}
                vectorData={vectorData}
                loading={vectorLoading}
                mode={stageMode}
                activeStep={activeStep}
                gridStyle={gridStyle}
                onGridStyleChange={setGridStyle}
                onModeChange={setStageMode}
                onActiveStepChange={setActiveStep}
              />

              <div className="flex-1 min-w-0 w-full flex flex-col justify-between sm:min-h-[232px]">
                {/* Primary reading & pronunciation button */}
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-ink-faint mb-2">
                    <span className="tabular-nums">一级字表 · 第 {entry.code} 号</span>
                    {entry.isPolyphone && (
                      <span className="text-cinnabar/90">
                        多音字 · {entry.readings.length} 音
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-pinyin text-[40px] sm:text-[44px] font-semibold leading-none tracking-tight text-ink">
                      {activeReading?.pinyin}
                    </span>
                    {canSpeak && (
                      <button
                        type="button"
                        onClick={handleSpeak}
                        title={`朗读汉字「${entry.char}」`}
                        aria-label={`朗读汉字 ${entry.char}`}
                        className="mt-1 inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full border border-paper-line bg-paper-soft text-xs text-ink-secondary hover:border-cinnabar-line hover:text-cinnabar transition-colors cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>读音</span>
                      </button>
                    )}
                  </div>

                  {/* Polyphonic reading selector pills */}
                  {entry.isPolyphone && (
                    <div className="mt-4">
                      <p className="text-[11px] text-ink-muted mb-2">
                        切换读音查看对应解释
                      </p>
                      <div
                        className="flex flex-wrap gap-2"
                        role="tablist"
                        aria-label={`${entry.char} 的全部读音`}
                      >
                        {entry.readings.map((reading, idx) => {
                          const isSelected = idx === safeReadingIdx && !showAllReadings;
                          return (
                            <button
                              key={reading.pinyin}
                              type="button"
                              role="tab"
                              aria-selected={isSelected}
                              onClick={() => {
                                setActiveReadingIdx(idx);
                                setShowAllReadings(false);
                              }}
                              className={`font-pinyin h-8 px-3.5 rounded-md border text-sm font-medium transition-colors cursor-pointer ${
                                isSelected
                                  ? "bg-cinnabar-tint border-cinnabar text-cinnabar"
                                  : "bg-paper-soft/70 border-paper-line text-ink-secondary hover:border-cinnabar-line hover:text-ink"
                              }`}
                            >
                              {reading.pinyin}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Essential structural properties */}
                <dl
                  className={`mt-6 pt-4 border-t border-paper-line/80 grid gap-y-3 gap-x-4 ${
                    entry.traditional
                      ? "grid-cols-2 sm:grid-cols-4"
                      : "grid-cols-3"
                  }`}
                >
                  <div>
                    <dt className="text-[11px] text-ink-muted">部首</dt>
                    <dd className="mt-0.5">
                      <button
                        type="button"
                        onClick={() => handleJumpToRadical(entry.radical)}
                        title={`查看「${entry.radical}」部全部一级字`}
                        className="font-serif-cn text-[17px] font-medium text-ink hover:text-cinnabar underline decoration-paper-line-strong hover:decoration-cinnabar underline-offset-4 transition-colors cursor-pointer"
                      >
                        {entry.radical}
                      </button>
                    </dd>
                  </div>

                  <div>
                    <dt className="text-[11px] text-ink-muted">总笔画</dt>
                    <dd className="mt-0.5">
                      <button
                        type="button"
                        onClick={() => handleJumpToStroke(entry.strokes)}
                        title={`查看全部 ${entry.strokes} 画一级字`}
                        className="text-[16px] font-medium text-ink tabular-nums hover:text-cinnabar underline decoration-paper-line-strong hover:decoration-cinnabar underline-offset-4 transition-colors cursor-pointer"
                      >
                        {entry.strokes} 画
                      </button>
                    </dd>
                  </div>

                  <div>
                    <dt className="text-[11px] text-ink-muted">字形结构</dt>
                    <dd className="mt-1 text-[14px] text-ink-secondary">
                      {entry.struct}
                    </dd>
                  </div>

                  {entry.traditional && (
                    <div>
                      <dt className="text-[11px] text-ink-muted">繁体</dt>
                      <dd className="mt-0.5 font-serif-cn text-[17px] text-ink-secondary">
                        {entry.traditional}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>

            {/* Middle section: Step-by-step stroke order */}
            <StrokeOrderStrip
              strokeNames={entry.strokeNames}
              vectorData={vectorData}
              activeStep={activeStep}
              gridStyle={gridStyle}
              onSelectStep={handleSelectStep}
            />

            {/* Bottom section: Reading-specific explanations */}
            <SenseList
              char={entry.char}
              readings={entry.readings}
              activeReadingIndex={safeReadingIdx}
              showAllReadings={showAllReadings}
              onToggleShowAll={setShowAllReadings}
              onSelectReading={setActiveReadingIdx}
              onSpeak={handleSpeak}
              canSpeak={canSpeak}
            />

            {/* Adjacent entry navigation */}
            <nav
              aria-label="前后字翻阅"
              className="mt-8 pt-4 border-t border-paper-line/80 flex items-center justify-between text-xs text-ink-muted"
            >
              {prevEntry ? (
                <button
                  type="button"
                  onClick={() => selectCharacter(prevEntry.char)}
                  className="inline-flex items-center gap-1.5 hover:text-cinnabar transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>上一字</span>
                  <span className="font-serif-cn text-base text-ink ml-0.5">
                    {prevEntry.char}
                  </span>
                </button>
              ) : (
                <span />
              )}

              <span className="hidden sm:inline text-[11px] text-ink-faint tabular-nums">
                {entry.index} / {ALL_ENTRIES.length}
              </span>

              {nextEntry ? (
                <button
                  type="button"
                  onClick={() => selectCharacter(nextEntry.char)}
                  className="inline-flex items-center gap-1.5 hover:text-cinnabar transition-colors cursor-pointer"
                >
                  <span className="font-serif-cn text-base text-ink mr-0.5">
                    {nextEntry.char}
                  </span>
                  <span>下一字</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <span />
              )}
            </nav>
          </article>
        </div>
      </main>

      {/* Modest colophon footer */}
      <footer className="py-5 text-center text-[11.5px] text-ink-faint px-4">
        字表依据《通用规范汉字表》一级字表（0001 一 — 3500 矗，共收录 {ALL_ENTRIES.length} 字 · {RADICAL_COUNT} 个部首 · {POLYPHONE_COUNT} 个多音字）
      </footer>
    </div>
  );
}

export default App;
