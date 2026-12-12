# Obsidian Excalidraw

把需求、流程、架構、資料模型和計畫畫成 Obsidian 裡的手繪風 Excalidraw 圖（`.excalidraw.md`）——流程圖、泳道圖、分層架構、循序圖、狀態圖、ER 圖、樹狀圖、時間軸、表格——自動排版，用真的 Excalidraw 算圖檢查結果，修改時保留你手畫的部分。

[softaverse/skills](../../README.md) 收錄的 skill 之一。English version below.

## 安裝

用 [`skills` CLI](https://github.com/vercel-labs/skills) 只安裝這個 skill（需要 Node.js 18 以上）：

```bash
# 所有專案都能用（使用者層級），裝進 Claude Code
npx skills add softaverse/skills --skill obsidian-excalidraw -g -a claude-code

# 只裝在目前專案
npx skills add softaverse/skills --skill obsidian-excalidraw -a claude-code
```

把 `claude-code` 換成其他 agent（`cursor`、`codex`…），重複 `-a` 可以一次裝進多個，省略 `-a` 則會互動式挑選。

<details>
<summary>手動安裝（不用 npx）</summary>

把這個資料夾複製到 agent 的 skills 資料夾——Claude Code 是 `~/.claude/skills/`（所有專案）或 `.claude/skills/`（單一專案）：

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/obsidian-excalidraw ~/.claude/skills/
```

</details>

## 需要的工具

- **Node.js 18 以上**和 npm。
- **Google Chrome**（用來算預覽圖）。沒有 Chrome 的話，改裝 Playwright 的 Chromium——見下方。
- [Obsidian](https://obsidian.md) 加上 **Excalidraw** 社群外掛，用來開啟圖檔。

### 第一次使用前的設定

輔助腳本需要先裝 npm 套件。agent 第一次使用時會自己執行，你也可以裝完 skill 就先跑：

```bash
# 使用者層級安裝（專案層級安裝改成 .claude/skills/obsidian-excalidraw）
cd ~/.claude/skills/obsidian-excalidraw
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install

# 只有沒裝 Google Chrome 時才需要
npx playwright install chromium
```

## 使用方式

直接描述你要做的事，符合時 agent 會自動載入這個 skill：

- 「把這個部署架構畫到 Excalidraw」
- 「畫成圖：把這個註冊流程畫到 excalidraw」
- 「在 `system.excalidraw.md` 加一層快取」

在 Claude Code 裡也可以直接呼叫 `/obsidian-excalidraw`。

## 更新或移除

```bash
npx skills update obsidian-excalidraw
npx skills remove obsidian-excalidraw
```

---

<details>
<summary><strong>English</strong></summary>

Turns requirements, processes, architectures, data models, and plans into hand-drawn Excalidraw diagrams inside Obsidian (`.excalidraw.md`) — flowcharts, swimlanes, layered architecture, sequence, state, ER, trees, timelines, tables — with automatic layout, a real Excalidraw render to check the result, and safe edits that keep whatever you drew by hand.

Part of [softaverse/skills](../../README.md).

### Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill obsidian-excalidraw -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill obsidian-excalidraw -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/obsidian-excalidraw ~/.claude/skills/
```

</details>

### Requirements

- **Node.js 18+** and npm.
- **Google Chrome** (used to render a preview). Without Chrome, install Playwright's Chromium instead — see below.
- [Obsidian](https://obsidian.md) with the **Excalidraw** community plugin to open the drawings.

#### One-time setup

The helper scripts need their npm packages. The agent runs this on first use, but you can do it yourself right after installing:

```bash
# Global install (use .claude/skills/obsidian-excalidraw for a project install)
cd ~/.claude/skills/obsidian-excalidraw
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install

# Only if Google Chrome is not installed
npx playwright install chromium
```

### Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “Draw this deployment architecture in Excalidraw.”
- “畫成圖：把這個註冊流程畫到 excalidraw”
- “Add a cache layer to `system.excalidraw.md`.”

In Claude Code you can also call it directly with `/obsidian-excalidraw`.

### Update or remove

```bash
npx skills update obsidian-excalidraw
npx skills remove obsidian-excalidraw
```

</details>
