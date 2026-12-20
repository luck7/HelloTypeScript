# Oxford 5000

> 把积累，变成掌握。基于 **American Oxford 3000 + Oxford 5000**，离线可用的极简背单词单页应用。

**4,916 词** · 含 Oxford 3000（3,002）+ 5000 扩充（1,914，19 词合并）· 等级 A1 / A2 / B1 / B2 / C1 · 中文释义来自 ECDICT · 美式发音 TTS

---

## 特性

- **学 / 藏 / 移除 三态**：学习清单 4,916 → 收藏（留待学习） / 移除（已熟记，不再出现在学习清单，可恢复）
- **多维筛选**：关键词搜索（单词 / 词性 / 等级 / 释义）、等级 A1-C1、词性、首字母、排序（原文序 / 字母 / 等级）、分页 12 / 24 / 36 / 48
- **双视图**：网格卡片 + 背诵（Flash）模式，支持键盘 ← / → 切换、空格显隐、F 收藏、M 移除、S/V 发音
- **美式发音**：卡片与背诵页均可点击 🔊，基于 `speechSynthesis` `en-US`，离线回退于 `words.json` 音标
- **导出标记**：范围可多选（已收藏 / 已移除），分别导出为两个文件，格式 TXT / CSV / JSON / Anki(TSV) / MD
- **离线 PWA**：`manifest.json` + `sw.js`，`http(s)` 下可安装到桌面与手机，断网可用

## 快速开始

### 方式一：直接双击（离线可用）

> `index.html` 已将词库外链，不再内嵌 900KB 数据，`file://` 协议下 `fetch` 会被浏览器拦截，故配套 `words.js` 回退。

1. 下载整个目录，**保持结构不变**（`index.html`、`words.json`、`words.js`、`data/`、`icons/`、`manifest.json`、`sw.js` 需同级）
2. 双击 `index.html` 即可。`loadWords()` 会在 `file://` 下自动改用 `words.js`（`window.WORDS_DATA`）加载，`grid` 正常渲染。

### 方式二：本地服务（推荐，支持安装与离线缓存）

```bash
# 在项目根目录执行其一
python -m http.server 8000
# 或
npx serve .
```

浏览器访问 `http://localhost:8000`，首次加载后即可离线使用；Chrome / Edge 地址栏会出现「安装」按钮。

### 部署到线上

静态托管即可（GitHub Pages / Vercel / Netlify / Cloudflare Pages 等），只需上传以下文件：

```
index.html
words.json
words.js
manifest.json
sw.js
icons/icon-192.png
icons/icon-512.png
icons/apple-touch-icon.png
data/Oxford5000.txt   # 可选，页脚「下载词库文本」
data/words.tsv        # 可选
data/words-data.txt   # 可选
data/words_zh.json    # 可选
```

无需后端，无构建步骤。

## 目录结构

```
/
├── index.html          单页应用本体（~86KB，样式 + 逻辑，不再内嵌词库，异步 fetch words.json）
├── words.json          词库主数据（963KB，4916 条，应用唯一数据源，http(s) 下被 fetch）
├── words.js            file:// 回退（858KB，window.WORDS_DATA = [...], 供直接双击时使用）
├── manifest.json       PWA 元信息（name Oxford 5000 / standalone / theme #5e63d9）
├── sw.js               Service Worker（CACHE oxford5000-v4，预缓存 words.json/words.js/data/*）
├── icons/              PWA 图标 192 / 512 / apple-touch-icon（紫色渐变 + 书本）
├── data/               与应用无关的数据与素材（不被运行时必需，离线缓存可选预取）
│   ├── Oxford5000.txt  人可读表格（365KB，# 单词 /音标/ 等级 词性/中文，页脚可下载）
│   ├── words.tsv       制表符分隔（id/head/phonetic/pos/levels/zh/senses，便于 Excel）
│   ├── words-data.txt  带缩进 pretty JSON（1.4MB，可读备份）
│   └── words_zh.json   中文版备份（与 words.json 同）
└── uploads/            源 PDF 与旧版 index.html（American_Oxford_3000.pdf / 5000.pdf）
```

> **与应用强相关**：`index.html` / `words.json` / `words.js` / `manifest.json` / `sw.js` / `icons/`  
> **与应用无关**：`data/` 与 `uploads/` 仅作数据备份与来源归档，删除不影响主流程（`data/Oxford5000.txt` 会使页脚下载链接 404）。

## 数据说明

### words.json / words.js 结构

```json
{
  "id": 6,
  "head": "about",
  "phonetic": "ә'baut",
  "pos": "prep., adv. A1, adj. B1",
  "levels": ["A1", "B1"],
  "levelPrimary": "A1",
  "initial": "a",
  "zh": "在...周围",
  "senses": [
    { "pos": "prep.", "zh": "在...周围" },
    { "pos": "adv.",  "zh": "大约" },
    { "pos": "adj.",  "zh": "在...周围" }
  ]
}
```

- `pos` 保留牛津原文等级标记，`_posPure` / `_displayPos` 由 `stripLevels(pos)` 去等级后生成用于筛选与展示。
- `zh` 为首义（ECDICT 首个中文释义），`senses` 按词性拆分。
- `levels` / `levelPrimary` 用于等级筛选与排序，顺序 `A1 < A2 < B1 < B2 < C1`。
- `phonetic` 来自 ECDICT 匹配，28 词为空（`affordable`、`all-time` 等，无对应美式音标，以 TTS 合成为准）。
- 排序已按 `head` 字母序，`id` 0–4915 连续。

### 等级分布

| 等级 | 数量 |
|------|------|
| A1   | 900  |
| A2   | 802  |
| B1   | 700  |
| B2   | 1,277 |
| C1   | 1,237 |
| 合计 | 4,916 |

`B2` 中含大量 5000 扩充（B2 678 + C1 1,254 来自新表），19 词在两表重叠时已合并（如 `arm n.A1 + v.C1 → n.A1,v.C1`）。

### 文本衍生文件

均由 `words.json` 生成，不被应用加载，仅供人阅读与二次处理：

- `data/Oxford5000.txt` — 等宽表格，表头 `总词数 4916 | 含 Oxford 3000 (3002) + 5000 扩充 B2-C1 (1914) | 19 词合并`
- `data/words.tsv` — 含表头 `id/head/phonetic/pos/levels/levelPrimary/initial/zh/senses`
- `data/words-data.txt` — `JSON.stringify(words, null, 2)` 92,739 行

来源：`uploads/American_Oxford_3000.pdf`（3002 词）、`uploads/American_Oxford_5000.pdf`（1,933 → 1,914）+ ECDICT 中文与音标。

## 核心逻辑（index.html 内联脚本）

```
DOMContentLoaded
  → cacheEls() → bindEvents() → loadWords()
    → file:// ? words.js (window.WORDS_DATA) : fetch('words.json')
    → WORDS.forEach(w => w._posPure = stripLevels(w.pos))
    → onWordsLoaded()
      → TOTAL = WORDS.length
      → renderAll() / updateCounts() / updateExportPreview()
      → localStorage 持久化：favorite / removed（按 id 存 Set）
```

- `stripLevels` 正则 `/\s*(A1|A2|B1|B2|C1)\b/g` 去等级。
- 空状态：`正在加载词库…` → `词库加载失败`（区分 `file://` 提示）
- Service Worker：`install → cache.addAll(ASSETS)`，`fetch` 对 `navigate` 网络优先、其余缓存优先。

## 常见问题

**下载后双击打开没有单词？**
保持 `words.js` 与 `index.html` 同目录，刷新即可；`file://` 下 Service Worker 不生效属浏览器限制，不影响词库与发音。若仍为空，改用 `python -m http.server` 后以 `http://localhost:8000` 访问。

**需要增删单词？**
编辑 `words.json`（与 `words.js` 需同步：`words.js` 头部为 `window.WORDS_DATA = ` + JSON），保持 `id` 连续、`pos` 格式 `词性. 等级`，`senses` 同步，重启服务或强制刷新（`sw.js` 缓存版本 `oxford5000-v4` 会自动更新，必要时在 DevTools → Application → Clear storage）。

**离线后图标 404？**
`icons/` 需与 `index.html` 同级且通过 `http(s)` 访问；`file://` 下无法注册 Service Worker。

## 许可与来源

- 词表来源：*American Oxford 3000 / 5000* PDF，仅作学习整理。
- 中文与音标：[ECDICT](https://github.com/skywind3000/ECDICT)（CC 释义，仅首义展示）。
- 版权归原出版方所有，本项目仅为个人学习工具，不用于商业用途。

---

**Oxford 5000 — 把积累，变成掌握。** · 词库 4,916 条 · 中文释义 ECDICT · [下载词库文本](data/Oxford5000.txt) · `words.json`
