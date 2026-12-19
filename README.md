# Softaverse Skills

**繁體中文** | [English](README.en.md)

[![Install via skills.sh](https://img.shields.io/badge/skills.sh-install-green)](https://skills.sh/softaverse/skills)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

這裡收錄日常開發用的 [Agent Skills](https://agentskills.io/home)：程式碼審查、文件整理、
設計萃取、影音處理、skill 撰寫等。每個 skill 都是純 Markdown，Claude Code、Cursor、
Codex 以及任何會讀 `SKILL.md` 的 agent 都能使用。

> [!NOTE]
> 這個 repo 仍在持續開發中。

## 安裝

安裝工具需要 **Node.js 18 以上**。使用開源的 [`skills` CLI](https://github.com/vercel-labs/skills)
安裝，它會把 skill 放進你的 agent 的 skills 資料夾：

```bash
# 互動式挑選要裝哪些 skill、裝進哪些 agent
npx skills add softaverse/skills

# 只列出有哪些 skill，不安裝
npx skills add softaverse/skills --list
```

### 只裝一個 skill

每個 skill 都可以單獨安裝，名稱用下方清單裡的資料夾名：

```bash
# 裝到使用者層級（所有專案都能用），裝進 Claude Code
npx skills add softaverse/skills --skill yt-download -g -a claude-code

# 一次裝多個，同時裝進 Claude Code 和 Cursor
npx skills add softaverse/skills --skill optimize-images --skill disk-audit -g -a claude-code -a cursor
```

每個 skill 的資料夾裡都有自己的 README，寫了安裝指令、需要的工具和使用範例。

### 全部安裝

```bash
# 全部 skill，只裝進 Claude Code
npx skills add softaverse/skills --skill '*' -g -a claude-code

# 全部 skill，裝進所有支援的 agent
npx skills add softaverse/skills --all
```

### 裝在哪裡

- 加 `-g`：裝在使用者層級（Claude Code 是 `~/.claude/skills/`），每個專案都能用。
- 不加 `-g`：裝在目前專案（`.claude/skills/`），可以 commit 進專案讓團隊一起用。

### 手動安裝（不用 npx）

skill 就是一般資料夾，也可以自己複製：

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/yt-download ~/.claude/skills/
```

### 需要的工具

大部分 skill 只是指示文字，不需要額外安裝。少數會呼叫本機工具，需要先裝一次——
下方清單以 **需要：** 標示，各 skill 的 README 裡有安裝指令。

## 使用方式

不必指名 skill，直接描述你要做的事（「硬碟快滿了」「幫我下載這支 YouTube 影片」），
agent 就會載入對應的 skill。在 Claude Code 裡也可以直接呼叫，例如 `/disk-audit`。

## 更新與移除

```bash
# 更新這個 repo 裝過的所有 skill（會詢問是否移除已下架的 skill）
npx skills update

# 更新或移除單一 skill
npx skills update yt-download
npx skills remove yt-download
```

## Skill 清單

<!-- BEGIN SKILLS -->
- **程式碼與審查**
  - [**Code Reviewer**](./skills/code-reviewer) — 審查最近修改的程式碼，找出 bug、安全性和效能問題。
  - [**Explain Code**](./skills/explain-code) — 用圖解和生活化比喻解釋程式碼，適合教學和新人上手。
  - [**Explain Concept**](./skills/explain-concept) — 用演進故事解釋一項技術：它解決什麼問題、改變了什麼、最小範例，以及你到底需不需要它。
  - [**Git Commit Optimizer**](./skills/git-commit-optimizer) — 寫 Conventional Commits 格式的訊息、拆分大型 diff、整理 commit 歷史。
- **設計與素材**
  - [**Extract Design System**](./skills/extract-design-system) — 從網站 URL 或本機 HTML 萃取 design tokens 和可重用元件。
  - [**Web Design Vocabulary**](./skills/web-design-vocabulary) — 用共同語言討論網站該長什麼樣子：把模糊的感覺對應到 300 種有名稱的風格，用視覺比較板比較方向，並記錄定案的決定。**需要：** Python 3。
  - [**Web Motion Vocabulary**](./skills/web-motion-vocabulary) — 帶網頁動畫新手選出網站該有的效果：20 種有名稱的效果（進場、游標、文字、滾動敘事、視覺特效），在比較頁上看即時 demo，標出每種效果用什麼工具做（Motion、GSAP、Lenis、Magic UI、React Bits、Three.js、Lottie），控管動畫預算，最後產出可交接的動畫規劃；另附 React Bits 和 Magic UI 全部官方元件的中文目錄。**需要：** Python 3。
  - [**Web Media Vocabulary**](./skills/web-media-vocabulary) — 從免費、可商用的圖庫（Pexels、Unsplash、Pixabay、Openverse、Iconify）挑選網站的照片、Hero 背景影片、插圖和圖示：59 種有名稱的素材風格、199 套可商用 Iconify 圖示的中文目錄、依版位搜尋並過濾授權、依各版位比例裁切並疊上標題的比較頁，下載時附 `CREDITS.md` 授權紀錄。**需要：** Python 3；Pexels／Unsplash／Pixabay API key 可選。
  - [**Optimize Images**](./skills/optimize-images) — 把 PNG/JPG 轉成 WebP 並壓縮，同時更新程式碼裡的引用。**需要：** `cwebp`。
- **文件與筆記**
  - [**Write README**](./skills/write-readme) — 把 README 重整成 8 段式結構，深入的文件移到 `docs/`。
  - [**Obsidian Formatter**](./skills/obsidian-formatter) — 修正 Markdown，讓表格、程式碼區塊和標題在 Obsidian 正確顯示。
  - [**Draw Mermaid Diagrams for Obsidian**](./skills/draw-mermaid-diagrams-for-obsidian) — 畫能在 Obsidian 筆記裡直接顯示的 Mermaid 圖，支援流程圖、循序圖、ER 圖、甘特圖等 10 種。
  - [**Obsidian Excalidraw**](./skills/obsidian-excalidraw) — 把需求、流程、架構畫成 Obsidian 裡的手繪風 Excalidraw 圖（`.excalidraw.md`）：流程圖、泳道圖、BPMN、分層架構、UML 圖、C4、資料流圖、威脅模型、ER 圖、權限矩陣、決策表、心智圖、線框圖、故事板、時間軸、表格，自動排版，用真的 Excalidraw 算圖檢查結果，修改時保留你手畫的部分。也可以在 Obsidian 裡直接標注要改的地方，讓 AI 照著改。可以直接匯入 SQL、Prisma、docker-compose、GitHub Actions 和 TypeScript 類別。**需要：** Node.js、Chrome、Obsidian + Excalidraw 外掛。
- **文案與寫作**
  - [**Plain Business Language**](./skills/plain-business-language) — 把工程術語改寫成不懂技術的老闆也看得懂的白話繁體中文：約 200 個術語對照（AI、串接、開發流程、系統、行銷、資料、資安、服務、工程師口語）、空話黑名單、老闆痛點對應服務、改寫句型和標題公式、把指標換算成時間和金錢、客戶訊息改寫前後範例，改檔前先給改寫前後對照表。
- **規劃與 skill 撰寫**
  - [**Idea to Product**](./skills/idea-to-product) — 把產品點子變成精簡、可執行的計畫和實作路線圖。
  - [**Route Skill References**](./skills/route-skill-references) — 把臃腫的 skill 拆成精簡的 `SKILL.md` 加上按需載入的參考檔。
- **資安**
  - [**Agent Permission Audit**](./skills/agent-permission-audit) — 檢查 AI agent 的權限設定，找出提示詞注入和過度授權的風險，給出風險等級和優先修正項目；只讀，不修改設定。
- **系統維護**
  - [**Disk Audit**](./skills/disk-audit) — 掃描 macOS 磁碟可回收的空間，依風險分級列出清理清單和指令。**需要：** macOS。
- **影音**
  - [**Voice Polish**](./skills/voice-polish) — 用 ffmpeg 人聲處理鏈修飾配音或 Podcast 錄音：統一各段的音色和音量、在相同響度下試聽預設、微調，最後依平台響度標準輸出。**需要：** `ffmpeg`、Python 3、`uv`。
  - [**YouTube Download**](./skills/yt-download) — 用 yt-dlp 下載 YouTube 影片、Shorts 或播放清單（最高畫質 mp4，可選字幕或只要音訊），遇到需要登入或 yt-dlp 過舊時自動重試，也能擷取關鍵影格和縮圖總表做風格分析。**需要：** `yt-dlp`、`ffmpeg`、Python 3。
<!-- END SKILLS -->

## 問題回報

使用上有問題，請先到 [GitHub Issues](https://github.com/softaverse/skills/issues)
搜尋是否已有人回報，沒有的話再開新的 issue。

## 貢獻

每個 skill 是 `skills/` 底下的一個資料夾：

```
skills/my-skill/
  SKILL.md          # frontmatter（name + description）和指示內容，用英文寫
  README.md         # 給人看的：安裝指令、需要的工具、使用範例；中文在前，英文版收在最後
  references/       # 選用，SKILL.md 指到時才載入
  scripts/          # 選用
```

frontmatter 的 `name` 必須和資料夾名稱相同。`description` 要同時寫出這個 skill
**做什麼**和**什麼時候用**——agent 決定要不要載入 skill 前，只看得到這一句。

開 pull request 前，確認 skill 能被找到，並把它加進上面的清單（中英文 README 都要加）：

```bash
npx skills add . --list
```

frontmatter 缺必要欄位的 skill 會被標成 skipped，不會列出。

要試用你的修改，從你的 clone 安裝。這個 repo 已忽略 `.claude/skills/`，可以像一般使用者一樣裝進去：

```bash
npx skills add . -a claude-code
```

也歡迎[回報 skill 內容的錯誤或不準確之處](https://github.com/softaverse/skills/issues)，
或提出新 skill 的建議。

## 舊版 CLI

`softaverse@1.0.1` 以前的版本附有專用的 `npx softaverse` CLI，現已停用，改用
`npx skills`——功能相同，支援更多 agent，也由更大的社群維護。已安裝的 skill 照常可用，
只需改用新的安裝指令。

## 授權

這些 skill 採 MIT 授權，可自由複製、修改和散布。詳見 [LICENSE](LICENSE)。
