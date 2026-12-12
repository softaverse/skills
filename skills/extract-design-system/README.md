# Extract Design System

從網站 URL 或本機 HTML 檔萃取 design tokens（顏色、字體、間距、圓角、陰影）和可重用的 UI 元件，整理成一份工程師好用的設計系統頁面。

[softaverse/skills](../../README.md) 收錄的 skill 之一。English version below.

## 安裝

用 [`skills` CLI](https://github.com/vercel-labs/skills) 只安裝這個 skill（需要 Node.js 18 以上）：

```bash
# 所有專案都能用（使用者層級），裝進 Claude Code
npx skills add softaverse/skills --skill extract-design-system -g -a claude-code

# 只裝在目前專案
npx skills add softaverse/skills --skill extract-design-system -a claude-code
```

把 `claude-code` 換成其他 agent（`cursor`、`codex`…），重複 `-a` 可以一次裝進多個，省略 `-a` 則會互動式挑選。

<details>
<summary>手動安裝（不用 npx）</summary>

把這個資料夾複製到 agent 的 skills 資料夾——Claude Code 是 `~/.claude/skills/`（所有專案）或 `.claude/skills/`（單一專案）：

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/extract-design-system ~/.claude/skills/
```

</details>

## 需要的工具

- 給 URL 時，agent 要能抓網頁（例如 Claude Code 的 WebFetch）。本機 HTML 檔不需要額外工具。

## 使用方式

直接描述你要做的事，符合時 agent 會自動載入這個 skill：

- 「把 https://example.com 的設計系統萃取出來」
- 「把 `landing.html` 的顏色和字體 token 抓出來」

在 Claude Code 裡也可以直接呼叫 `/extract-design-system`。

## 更新或移除

```bash
npx skills update extract-design-system
npx skills remove extract-design-system
```

---

<details>
<summary><strong>English</strong></summary>

Pulls design tokens (colors, typography, spacing, radius, shadows) and reusable UI components out of a website URL or a local HTML file, then writes a clean, engineer-friendly design-system page.

Part of [softaverse/skills](../../README.md).

### Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill extract-design-system -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill extract-design-system -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/extract-design-system ~/.claude/skills/
```

</details>

### Requirements

- An agent that can fetch web pages (e.g. Claude Code's WebFetch) when you give it a URL. Local HTML files need nothing extra.

### Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “Extract the design system from https://example.com.”
- “Pull the color and type tokens out of `landing.html`.”

In Claude Code you can also call it directly with `/extract-design-system`.

### Update or remove

```bash
npx skills update extract-design-system
npx skills remove extract-design-system
```

</details>
