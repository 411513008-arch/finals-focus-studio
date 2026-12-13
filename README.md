# 🍅 期末救星 Focus Studio｜大學生專注工作站

結合 **番茄鐘計時器 × 讀書待辦看板 × Web Audio API 合成白噪音** 的純前端網頁應用，專為期末趕報告與讀書專注設計，免安裝、免註冊、開箱即用。

## ✨ 核心功能

- **視覺化番茄鐘計時器**：支援 25 分鐘專注、5 分鐘短休、15 分鐘長休，並內建 **⚡ 5 秒 Demo 模式** 方便課堂展示完成動畫與提示音。
- **Web Audio API 即時合成白噪音**：不需載入任何 MP3 音檔，直接於瀏覽器即時合成「窗外雨聲」、「柔和粉紅噪」、「深夜書房暖音」與完成提示三和弦。
- **讀書待辦看板（Kanban）**：支援滑鼠拖曳與單鍵移動任務狀態（待辦 → 進行中 → 已完成），可將任意任務設為目前專注目標。
- **深色 / 淺色主題切換與本機持久化**：依據使用者系統偏好自動適配並支援手動切換，任務與完成番茄數自動儲存於 `localStorage`。
- **內建發表簡報（`slides.html`）**：支援瀏覽器一鍵另存 PDF 繳交。

## 🚀 技術架構

- HTML5 + SVG 環形進度條
- 現代 CSS（`color-scheme`、`light-dark()`、`accent-color`、CSS Grid 響應式排版）
- 原生 JavaScript（Web Audio API 噪音緩衝與 `BiquadFilterNode` 濾波器、HTML5 Drag & Drop、`localStorage`）
- 部署：GitHub Pages 純靜態網站

## 🖥️ 本機預覽

直接以瀏覽器開啟 `index.html`，或執行任一靜態伺服器即可預覽。
