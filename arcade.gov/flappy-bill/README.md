# Flappy Bill

## 运行方式
直接用浏览器打开 `index.html` 即可，无需服务器或网络连接。
字体已内嵌在 HTML 中（base64），游戏完全离线可玩。

## 操作说明

### 键盘
- 空格 / ↑ / W 扇动翅膀（跳跃）
- M 静音
- R 重新开始

### 鼠标 / 触屏
- 点击 扇动翅膀（跳跃）

## 游戏玩法
操控白头鹰穿越由华盛顿纪念碑、国会大厦、白宫等标志性建筑组成的柱子间隙，每穿过一组柱子得 1 分。撞到柱子或落地即游戏结束。最高分自动保存到本地存储。

## 技术栈
- 纯 HTML5 Canvas 2D API
- 原生 JavaScript（无框架、无游戏引擎）
- 内嵌 Google Fonts（Instrument Sans / Instrument Serif）
- 像素精灵图 + 程序化音效（Web Audio API）

## 来源
https://www.whitehouse.gov/arcade/flappy-bill/
