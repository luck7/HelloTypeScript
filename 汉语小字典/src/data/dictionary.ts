import {
  RADICAL_LIST,
  RAW_HANZI,
  STROKE_NAMES,
  STRUCT_LIST,
} from "./hanziData";
import { SEED_STROKES, type StrokeVectorData } from "./seedStrokes";

export type ToneNumber = 1 | 2 | 3 | 4 | 0; // 0 = neutral tone
export type FirstStrokeCategory = 1 | 2 | 3 | 4 | 5; // 横 竖 撇 点 折

export interface ReadingEntry {
  pinyin: string; // accented, e.g. "hé"
  plain: string; // unaccented keeping ü, e.g. "he", "lü"
  ascii: string; // ü -> v, e.g. "he", "lv"
  tone: ToneNumber;
  initial: string; // uppercase A-Z
  senses: string[];
}

export interface HanziEntry {
  index: number; // 1..3500 official Table of General Standard Chinese Characters (Tier 1)
  code: string; // "0001".."3500"
  char: string;
  strokes: number;
  radical: string;
  struct: string;
  strokeNames: string[];
  firstStroke: FirstStrokeCategory;
  traditional: string;
  readings: ReadingEntry[];
  isPolyphone: boolean;
}

export interface SearchHit {
  entry: HanziEntry;
  matchedPinyin?: string;
}

export interface RadicalInfo {
  radical: string;
  strokes: number;
  count: number;
  alias?: string;
}

export interface SearchOutcome {
  kind: "empty" | "hanzi" | "radical" | "stroke" | "pinyin";
  hits: SearchHit[];
  unlistedChars: string[];
  label: string;
  matchedRadical?: string;
}

export const TONE_LABELS: { value: ToneNumber | "all"; label: string; mark: string }[] = [
  { value: "all", label: "全部", mark: "" },
  { value: 1, label: "一声", mark: "ˉ" },
  { value: 2, label: "二声", mark: "ˊ" },
  { value: 3, label: "三声", mark: "ˇ" },
  { value: 4, label: "四声", mark: "ˋ" },
  { value: 0, label: "轻声", mark: "·" },
];

export const FIRST_STROKE_CATEGORIES: {
  id: FirstStrokeCategory;
  name: string;
  glyph: string;
  hint: string;
}[] = [
  { id: 1, name: "横", glyph: "一", hint: "含提" },
  { id: 2, name: "竖", glyph: "丨", hint: "含竖钩" },
  { id: 3, name: "撇", glyph: "丿", hint: "撇起笔" },
  { id: 4, name: "点", glyph: "丶", hint: "含捺" },
  { id: 5, name: "折", glyph: "𠃍", hint: "含折钩弯" },
];

export const STROKE_GLYPH_MAP: Record<string, string> = {
  横: "一",
  提: "㇀",
  竖: "丨",
  竖钩: "亅",
  撇: "丿",
  点: "丶",
  捺: "㇏",
  横折: "𠃍",
  横撇: "㇇",
  横折钩: "㇆",
  横折提: "㇊",
  横折折: "㇅",
  横折折撇: "㇋",
  横折折折: "㇎",
  横折折折钩: "㇡",
  横斜钩: "⺄",
  竖提: "𠄌",
  竖折撇: "ㄣ",
  竖折折钩: "㇉",
  竖弯: "㇄",
  竖弯钩: "㇟",
  撇折: "㇜",
  撇点: "㇛",
  斜钩: "㇂",
  弯钩: "㇁",
};

export const ALPHABET_LETTERS = [
  "A", "B", "C", "D", "E", "F", "G",
  "H", "I", "J", "K", "L", "M", "N",
  "O", "P", "Q", "R", "S", "T",
  "U", "V", "W", "X", "Y", "Z",
] as const;

export const FEATURED_CHARS = ["和", "行", "长", "乐", "春", "墨", "书", "朝"];

const RADICAL_NORMALIZE_MAP: Record<string, string> = {
  "厄": "卩", // 危、卷归入现代字典常用的 卩 部
  "飠": "食", // 餐归入 食 部
  "⺮": "竹",
  "⺡": "氵",
  "⺘": "扌",
  "⺅": "亻",
  "⺾": "艹",
  "⻌": "辶",
  "⻍": "辶",
  "⻏": "阝",
  "⻖": "阝",
  "⺖": "忄",
  "⺨": "犭",
  "⺣": "灬",
  "⺫": "罒",
  "⺹": "耂",
  "⺭": "礻",
  "⻂": "衤",
  "⻈": "讠",
  "⻇": "饣",
  "⻐": "钅",
  "⺰": "纟",
  "㔾": "卩",
};

export function normalizeRadical(raw: string): string {
  return RADICAL_NORMALIZE_MAP[raw] ?? raw;
}

// Standard radical stroke counts following GF 0011-2009 《汉字部首表》
export const RADICAL_STROKE_MAP: Record<string, number> = {
  // 1画
  一: 1, 丨: 1, 丿: 1, 丶: 1, 乙: 1, 亅: 1, 乛: 1,
  // 2画
  二: 2, 十: 2, 厂: 2, 匚: 2, 卜: 2, 冂: 2, 八: 2, 人: 2, 入: 2, 儿: 2,
  匕: 2, 几: 2, 刀: 2, 刂: 2, 力: 2, 又: 2, 亻: 2, 勹: 2, 亠: 2, 卩: 2,
  凵: 2, 冖: 2, 阝: 2, 厶: 2, 冫: 2, 讠: 2, 廴: 2, 丷: 2,
  // 3画
  干: 3, 工: 3, 土: 3, 士: 3, 艹: 3, 扌: 3, 寸: 3, 大: 3, 小: 3, 口: 3,
  囗: 3, 山: 3, 巾: 3, 川: 3, 夕: 3, 广: 3, 门: 3, 尸: 3, 己: 3, 巳: 3,
  弓: 3, 子: 3, 女: 3, 飞: 3, 马: 3, 廾: 3, 屮: 3, 忄: 3, 幺: 3, 彐: 3,
  犭: 3, 夂: 3, 氵: 3, 宀: 3, 辶: 3, 纟: 3, 弋: 3, 兀: 3, 巛: 3, 彡: 3,
  彳: 3, 饣: 3, 尢: 3,
  // 4画
  王: 4, 无: 4, 木: 4, 支: 4, 犬: 4, 歹: 4, 车: 4, 牙: 4, 戈: 4, 比: 4,
  瓦: 4, 止: 4, 曰: 4, 日: 4, 贝: 4, 水: 4, 见: 4, 牛: 4, 牜: 4, 手: 4,
  气: 4, 毛: 4, 长: 4, 片: 4, 斤: 4, 爪: 4, 爫: 4, 父: 4, 月: 4, 氏: 4,
  欠: 4, 风: 4, 文: 4, 方: 4, 火: 4, 灬: 4, 斗: 4, 户: 4, 心: 4, 礻: 4,
  耂: 4, 攵: 4, 攴: 4, 韦: 4, 殳: 4, 旡: 4, 爻: 4,
  // 5画
  玉: 5, 示: 5, 甘: 5, 石: 5, 龙: 5, 业: 5, 目: 5, 田: 5, 皿: 5, 生: 5,
  矢: 5, 禾: 5, 白: 5, 瓜: 5, 用: 5, 鸟: 5, 立: 5, 玄: 5, 穴: 5, 皮: 5,
  矛: 5, 钅: 5, 疒: 5, 衤: 5, 罒: 5, 疋: 5, 癶: 5, 母: 5,
  // 6画
  老: 6, 耳: 6, 臣: 6, 西: 6, 覀: 6, 而: 6, 至: 6, 虫: 6, 网: 6, 肉: 6,
  舌: 6, 竹: 6, 臼: 6, 自: 6, 血: 6, 行: 6, 舟: 6, 色: 6, 齐: 6, 衣: 6,
  羊: 6, 米: 6, 羽: 6, 糸: 6, 艮: 6, 虍: 6, 缶: 6, 耒: 6, 页: 6, 聿: 6,
  // 7画
  麦: 7, 走: 7, 赤: 7, 豆: 7, 酉: 7, 辰: 7, 里: 7, 足: 7, 邑: 7, 身: 7,
  谷: 7, 龟: 7, 角: 7, 言: 7, 辛: 7, 豸: 7, 豕: 7,
  // 8画
  青: 8, 雨: 8, 非: 8, 齿: 8, 金: 8, 鱼: 8, 隶: 8, 采: 8, 隹: 8,
  // 9画
  革: 9, 面: 9, 韭: 9, 骨: 9, 香: 9, 食: 9, 音: 9, 首: 9, 鬼: 9,
  // 10–14画
  高: 10, 髟: 10, 黄: 11, 麻: 11, 鹿: 11, 鼎: 12, 黑: 12, 黍: 12, 鼓: 13, 鼠: 13, 鼻: 14,
};

const RADICAL_ALIAS_MAP: Record<string, string> = {
  亻: "单人旁",
  刂: "立刀旁",
  冫: "两点水",
  冖: "秃宝盖",
  亠: "京字头",
  勹: "包字头",
  卩: "单耳刀",
  阝: "双耳旁",
  厶: "私字旁",
  讠: "言字旁",
  廴: "建字底",
  丷: "倒八字",
  匚: "三框栏",
  冂: "同字框",
  凵: "凶字框",
  氵: "三点水",
  扌: "提手旁",
  艹: "草字头",
  忄: "竖心旁",
  宀: "宝盖头",
  辶: "走之底",
  纟: "绞丝旁",
  犭: "反犬旁",
  彳: "双人旁",
  彡: "三撇旁",
  饣: "食字旁",
  囗: "国字框",
  广: "广字旁",
  尸: "尸字头",
  彐: "寻字头",
  夂: "折文旁",
  廾: "弄字底",
  巛: "三拐",
  灬: "四点底",
  礻: "示字旁",
  攵: "反文旁",
  牜: "牛字旁",
  爫: "爪字头",
  耂: "老字头",
  钅: "金字旁",
  衤: "衣字旁",
  疒: "病字头",
  罒: "四字头",
  癶: "登字头",
  覀: "西字头",
  虍: "虎字头",
  竹: "竹字头",
  髟: "髟字头",
};

const ALIAS_TO_RADICAL = new Map<string, string>(
  Object.entries(RADICAL_ALIAS_MAP).map(([rad, alias]) => [alias, rad])
);

export function getRadicalStrokeCount(radical: string): number {
  return RADICAL_STROKE_MAP[normalizeRadical(radical)] ?? 1;
}

const TONE_CHAR_MAP: Record<string, [string, ToneNumber]> = {
  ā: ["a", 1], á: ["a", 2], ǎ: ["a", 3], à: ["a", 4],
  ē: ["e", 1], é: ["e", 2], ě: ["e", 3], è: ["e", 4],
  ī: ["i", 1], í: ["i", 2], ǐ: ["i", 3], ì: ["i", 4],
  ō: ["o", 1], ó: ["o", 2], ǒ: ["o", 3], ò: ["o", 4],
  ū: ["u", 1], ú: ["u", 2], ǔ: ["u", 3], ù: ["u", 4],
  ǖ: ["ü", 1], ǘ: ["ü", 2], ǚ: ["ü", 3], ǜ: ["ü", 4],
  ń: ["n", 2], ň: ["n", 3], ǹ: ["n", 4],
  ê: ["e", 0],
};

const CODE_ALPHA = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function parsePinyinMeta(py: string): {
  plain: string;
  ascii: string;
  tone: ToneNumber;
  initial: string;
} {
  let plain = "";
  let tone: ToneNumber = 0;
  for (const ch of py.toLowerCase()) {
    const mapped = TONE_CHAR_MAP[ch];
    if (mapped) {
      plain += mapped[0];
      if (mapped[1] !== 0) tone = mapped[1];
    } else if (ch >= "a" && ch <= "z") {
      plain += ch;
    } else if (ch === "ü") {
      plain += "ü";
    }
  }
  const ascii = plain.replace(/ü/g, "v");
  const initial = (ascii[0] || "A").toUpperCase();
  return { plain, ascii, tone, initial };
}

function classifyFirstStroke(name: string): FirstStrokeCategory {
  if (name === "横" || name === "提") return 1;
  if (name === "竖" || name === "竖钩") return 2;
  if (name === "撇") return 3;
  if (name === "点" || name === "捺") return 4;
  return 5;
}

export const ALL_ENTRIES: HanziEntry[] = RAW_HANZI.map((tuple, i) => {
  const [char, strokes, radId, structId, orderCode, traditional, rawReadings] = tuple;
  const strokeNames = Array.from(orderCode).map(
    (c) => STROKE_NAMES[CODE_ALPHA.indexOf(c)] ?? "横"
  );
  const readings: ReadingEntry[] = rawReadings.map(([pinyin, ...senses]) => {
    const meta = parsePinyinMeta(pinyin);
    return {
      pinyin,
      plain: meta.plain,
      ascii: meta.ascii,
      tone: meta.tone,
      initial: meta.initial,
      senses,
    };
  });
  const index = i + 1;
  return {
    index,
    code: String(index).padStart(4, "0"),
    char,
    strokes,
    radical: normalizeRadical(RADICAL_LIST[radId] ?? "一"),
    struct: STRUCT_LIST[structId] ?? "独体结构",
    strokeNames,
    firstStroke: classifyFirstStroke(strokeNames[0] ?? "横"),
    traditional,
    readings,
    isPolyphone: readings.length > 1,
  };
});

export const CHAR_MAP = new Map<string, HanziEntry>(
  ALL_ENTRIES.map((e) => [e.char, e])
);

export const STROKE_COUNTS: number[] = Array.from(
  new Set(ALL_ENTRIES.map((e) => e.strokes))
).sort((a, b) => a - b);

export const ENTRIES_BY_STROKE = new Map<number, HanziEntry[]>();
for (const entry of ALL_ENTRIES) {
  const list = ENTRIES_BY_STROKE.get(entry.strokes);
  if (list) list.push(entry);
  else ENTRIES_BY_STROKE.set(entry.strokes, [entry]);
}

export const ENTRIES_BY_RADICAL = new Map<string, HanziEntry[]>();
for (const entry of ALL_ENTRIES) {
  const list = ENTRIES_BY_RADICAL.get(entry.radical);
  if (list) list.push(entry);
  else ENTRIES_BY_RADICAL.set(entry.radical, [entry]);
}

for (const list of ENTRIES_BY_RADICAL.values()) {
  list.sort((a, b) => {
    if (a.strokes !== b.strokes) return a.strokes - b.strokes;
    return a.index - b.index;
  });
}

export const RADICAL_INFO_MAP = new Map<string, RadicalInfo>();
const radicalsByStrokeTemp = new Map<number, RadicalInfo[]>();

for (const [radical, list] of ENTRIES_BY_RADICAL.entries()) {
  const strokes = getRadicalStrokeCount(radical);
  const info: RadicalInfo = {
    radical,
    strokes,
    count: list.length,
    alias: RADICAL_ALIAS_MAP[radical],
  };
  RADICAL_INFO_MAP.set(radical, info);
  const group = radicalsByStrokeTemp.get(strokes);
  if (group) group.push(info);
  else radicalsByStrokeTemp.set(strokes, [info]);
}

export const RADICAL_STROKE_COUNTS: number[] = Array.from(
  radicalsByStrokeTemp.keys()
).sort((a, b) => a - b);

// Order radicals within the same stroke count by character frequency (most commonly looked-up first)
export const RADICALS_BY_STROKE = new Map<number, RadicalInfo[]>();
for (const [strokes, group] of radicalsByStrokeTemp.entries()) {
  RADICALS_BY_STROKE.set(
    strokes,
    [...group].sort((a, b) => b.count - a.count)
  );
}

export const RADICAL_COUNT = RADICAL_INFO_MAP.size;

export function getRadicalExtraStrokes(radical: string): number[] {
  const norm = normalizeRadical(radical);
  const radStrokes = getRadicalStrokeCount(norm);
  const list = ENTRIES_BY_RADICAL.get(norm) ?? [];
  const set = new Set<number>();
  for (const entry of list) {
    set.add(Math.max(0, entry.strokes - radStrokes));
  }
  return Array.from(set).sort((a, b) => a - b);
}

export function getRadicalHits(
  radical: string,
  extraStrokes: number | "all" = "all"
): SearchHit[] {
  const norm = normalizeRadical(radical);
  const radStrokes = getRadicalStrokeCount(norm);
  const list = ENTRIES_BY_RADICAL.get(norm) ?? [];
  const filtered =
    extraStrokes === "all"
      ? list
      : list.filter((e) => Math.max(0, e.strokes - radStrokes) === extraStrokes);
  return filtered.map((entry) => ({ entry }));
}

export function getRadicalStrokeGroupHits(radicalStrokes: number): SearchHit[] {
  const group = RADICALS_BY_STROKE.get(radicalStrokes) ?? [];
  const out: SearchHit[] = [];
  for (const info of group) {
    const list = ENTRIES_BY_RADICAL.get(info.radical) ?? [];
    for (const entry of list) {
      out.push({ entry });
    }
  }
  return out;
}

// Group syllables by uppercase initial letter A-Z
const letterSyllableSet = new Map<string, Set<string>>();
const syllableHitsMap = new Map<string, { entry: HanziEntry; reading: ReadingEntry }[]>();

for (const entry of ALL_ENTRIES) {
  for (const reading of entry.readings) {
    if (!reading.plain) continue;
    let sSet = letterSyllableSet.get(reading.initial);
    if (!sSet) {
      sSet = new Set();
      letterSyllableSet.set(reading.initial, sSet);
    }
    sSet.add(reading.plain);

    let hits = syllableHitsMap.get(reading.plain);
    if (!hits) {
      hits = [];
      syllableHitsMap.set(reading.plain, hits);
    }
    hits.push({ entry, reading });
  }
}

export const SYLLABLES_BY_LETTER = new Map<string, string[]>();
for (const [letter, set] of letterSyllableSet.entries()) {
  SYLLABLES_BY_LETTER.set(
    letter,
    Array.from(set).sort((a, b) => a.localeCompare(b, "en"))
  );
}

const TONE_SORT_ORDER: Record<ToneNumber, number> = { 1: 1, 2: 2, 3: 3, 4: 4, 0: 5 };

for (const list of syllableHitsMap.values()) {
  list.sort((a, b) => {
    const td = TONE_SORT_ORDER[a.reading.tone] - TONE_SORT_ORDER[b.reading.tone];
    if (td !== 0) return td;
    if (a.entry.strokes !== b.entry.strokes) return a.entry.strokes - b.entry.strokes;
    return a.entry.index - b.entry.index;
  });
}

export function getSyllableHits(
  syllable: string,
  tone: ToneNumber | "all" = "all"
): SearchHit[] {
  const raw = syllableHitsMap.get(syllable) ?? [];
  const filtered = tone === "all" ? raw : raw.filter((item) => item.reading.tone === tone);
  const seen = new Set<string>();
  const out: SearchHit[] = [];
  for (const item of filtered) {
    if (seen.has(item.entry.char)) continue;
    seen.add(item.entry.char);
    out.push({ entry: item.entry, matchedPinyin: item.reading.pinyin });
  }
  return out;
}

export function getAvailableTones(syllable: string): ToneNumber[] {
  const raw = syllableHitsMap.get(syllable) ?? [];
  const set = new Set<ToneNumber>(raw.map((x) => x.reading.tone));
  return ([1, 2, 3, 4, 0] as ToneNumber[]).filter((t) => set.has(t));
}

export function getLetterHits(letter: string): SearchHit[] {
  const syllables = SYLLABLES_BY_LETTER.get(letter) ?? [];
  const seen = new Set<string>();
  const out: SearchHit[] = [];
  for (const syl of syllables) {
    const raw = syllableHitsMap.get(syl) ?? [];
    for (const item of raw) {
      if (seen.has(item.entry.char)) continue;
      seen.add(item.entry.char);
      out.push({ entry: item.entry, matchedPinyin: item.reading.pinyin });
    }
  }
  return out;
}

export const POLYPHONE_COUNT = ALL_ENTRIES.filter((e) => e.isPolyphone).length;

const CJK_RE = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

export function searchDictionary(rawQuery: string): SearchOutcome {
  const query = rawQuery.trim();
  if (!query) {
    return { kind: "empty", hits: [], unlistedChars: [], label: "" };
  }

  // 0. Explicit radical search by alias (e.g. "三点水"), "木部"/"氵部", or single non-character radical glyph (e.g. "氵", "扌")
  const aliasRad = ALIAS_TO_RADICAL.get(query);
  if (aliasRad) {
    const list = ENTRIES_BY_RADICAL.get(aliasRad) ?? [];
    return {
      kind: "radical",
      hits: list.map((entry) => ({ entry })),
      unlistedChars: [],
      label: `部首「${aliasRad}」${query}`,
      matchedRadical: aliasRad,
    };
  }
  const chars = Array.from(query);
  if (chars.length === 2 && chars[1] === "部") {
    const rad = normalizeRadical(chars[0]);
    const list = ENTRIES_BY_RADICAL.get(rad);
    if (list && list.length > 0) {
      const alias = RADICAL_ALIAS_MAP[rad];
      return {
        kind: "radical",
        hits: list.map((entry) => ({ entry })),
        unlistedChars: [],
        label: alias ? `部首「${rad}」${alias}` : `部首「${rad}」`,
        matchedRadical: rad,
      };
    }
  }
  if (chars.length === 1) {
    const rawSingle = chars[0];
    const normRad = normalizeRadical(rawSingle);
    if (!CHAR_MAP.has(rawSingle) && ENTRIES_BY_RADICAL.has(normRad)) {
      const list = ENTRIES_BY_RADICAL.get(normRad)!;
      const alias = RADICAL_ALIAS_MAP[normRad];
      return {
        kind: "radical",
        hits: list.map((entry) => ({ entry })),
        unlistedChars: [],
        label: alias ? `部首「${normRad}」${alias}` : `部首「${normRad}」`,
        matchedRadical: normRad,
      };
    }
  }

  // 1. Contains CJK character(s)
  const cjkChars = query.match(CJK_RE);
  if (cjkChars && cjkChars.length > 0) {
    const unique = Array.from(new Set(cjkChars));
    const hits: SearchHit[] = [];
    const unlistedChars: string[] = [];
    for (const ch of unique) {
      const entry = CHAR_MAP.get(ch);
      if (entry) hits.push({ entry });
      else unlistedChars.push(ch);
    }
    return {
      kind: "hanzi",
      hits,
      unlistedChars,
      label: `汉字查询「${unique.slice(0, 6).join("")}${unique.length > 6 ? "…" : ""}」`,
    };
  }

  // 2. Stroke number query like "8" or "8画" or "08"
  const strokeMatch = query.match(/^(\d{1,2})\s*画?$/);
  if (strokeMatch) {
    const count = parseInt(strokeMatch[1], 10);
    const entries = ENTRIES_BY_STROKE.get(count) ?? [];
    return {
      kind: "stroke",
      hits: entries.map((entry) => ({ entry })),
      unlistedChars: [],
      label: `${count} 画汉字`,
    };
  }

  // 3. Pinyin query (supports accented "hé", plain "he", numeric tone "he2"/"he5"/"he0", "lv"/"lü")
  const lowered = query.toLowerCase().replace(/\s+/g, "").replace(/u:/g, "v");
  const numToneMatch = lowered.match(/^([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüê]+)([0-5])$/);
  const baseInput = numToneMatch ? numToneMatch[1] : lowered;
  const parsed = parsePinyinMeta(baseInput);
  let targetTone: ToneNumber | null = null;
  if (numToneMatch) {
    const n = parseInt(numToneMatch[2], 10);
    targetTone = (n === 5 ? 0 : n) as ToneNumber;
  } else if (parsed.tone !== 0) {
    targetTone = parsed.tone;
  }

  const keyAscii = parsed.ascii;
  if (!keyAscii) {
    return {
      kind: "pinyin",
      hits: [],
      unlistedChars: [],
      label: `未找到「${query}」`,
    };
  }

  const exact: { entry: HanziEntry; reading: ReadingEntry; priority: number }[] = [];
  const prefix: { entry: HanziEntry; reading: ReadingEntry; priority: number }[] = [];

  for (const entry of ALL_ENTRIES) {
    for (const reading of entry.readings) {
      if (targetTone !== null && reading.tone !== targetTone) continue;
      const looseAscii = reading.plain.replace(/ü/g, "u");
      if (reading.ascii === keyAscii) {
        exact.push({ entry, reading, priority: 0 });
      } else if (looseAscii === keyAscii && !keyAscii.includes("v")) {
        exact.push({ entry, reading, priority: 1 });
      } else if (targetTone === null && (reading.ascii.startsWith(keyAscii) || looseAscii.startsWith(keyAscii))) {
        prefix.push({ entry, reading, priority: 2 });
      }
    }
  }

  const sortFn = (
    a: { entry: HanziEntry; reading: ReadingEntry; priority: number },
    b: { entry: HanziEntry; reading: ReadingEntry; priority: number }
  ) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    if (a.reading.plain !== b.reading.plain) {
      return a.reading.plain.localeCompare(b.reading.plain, "en");
    }
    const td = TONE_SORT_ORDER[a.reading.tone] - TONE_SORT_ORDER[b.reading.tone];
    if (td !== 0) return td;
    return a.entry.strokes - b.entry.strokes;
  };

  exact.sort(sortFn);
  prefix.sort(sortFn);

  const combined = exact.length > 0 && (targetTone !== null || keyAscii.length >= 2) ? exact : [...exact, ...prefix];
  const seen = new Set<string>();
  const hits: SearchHit[] = [];
  for (const item of combined) {
    if (seen.has(item.entry.char)) continue;
    seen.add(item.entry.char);
    hits.push({ entry: item.entry, matchedPinyin: item.reading.pinyin });
  }

  const displayTone =
    targetTone === null
      ? ""
      : targetTone === 0
        ? "（轻声）"
        : `（${targetTone}声）`;

  return {
    kind: "pinyin",
    hits,
    unlistedChars: [],
    label: `拼音「${keyAscii.replace(/v/g, "ü")}」${displayTone}`,
  };
}

// --- Stroke vector loader with in-memory cache and multi-CDN fallback ---
const strokeCache = new Map<string, StrokeVectorData>(Object.entries(SEED_STROKES));
const strokeInFlight = new Map<string, Promise<StrokeVectorData | null>>();

const CDN_TEMPLATES = [
  (ch: string) => `https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0/${encodeURIComponent(ch)}.json`,
  (ch: string) => `https://unpkg.com/hanzi-writer-data@2.0/${encodeURIComponent(ch)}.json`,
  (ch: string) => `https://fastly.jsdelivr.net/npm/hanzi-writer-data@2.0/${encodeURIComponent(ch)}.json`,
];

export function getCachedStrokeVectors(char: string): StrokeVectorData | null {
  return strokeCache.get(char) ?? null;
}

export async function loadStrokeVectors(char: string): Promise<StrokeVectorData | null> {
  const cached = strokeCache.get(char);
  if (cached) return cached;

  const existing = strokeInFlight.get(char);
  if (existing) return existing;

  const promise = (async () => {
    for (const buildUrl of CDN_TEMPLATES) {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 5500);
      try {
        const res = await fetch(buildUrl(char), { signal: controller.signal });
        window.clearTimeout(timer);
        if (!res.ok) continue;
        const json = (await res.json()) as StrokeVectorData;
        if (json && Array.isArray(json.strokes) && Array.isArray(json.medians)) {
          strokeCache.set(char, json);
          return json;
        }
      } catch {
        window.clearTimeout(timer);
      }
    }
    return null;
  })();

  strokeInFlight.set(char, promise);
  const result = await promise;
  strokeInFlight.delete(char);
  return result;
}
