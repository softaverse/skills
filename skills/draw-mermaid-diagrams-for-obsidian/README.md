# Draw Mermaid Diagrams for Obsidian

畫 Mermaid 圖——流程圖、循序圖、類別圖、狀態圖、ER 圖、甘特圖等——格式整理成能在 Obsidian 筆記裡正確顯示。

[softaverse/skills](../../README.md) 收錄的 skill 之一。English version below.

## 安裝

用 [`skills` CLI](https://github.com/vercel-labs/skills) 只安裝這個 skill（需要 Node.js 18 以上）：

```bash
# 所有專案都能用（使用者層級），裝進 Claude Code
npx skills add softaverse/skills --skill draw-mermaid-diagrams-for-obsidian -g -a claude-code

# 只裝在目前專案
npx skills add softaverse/skills --skill draw-mermaid-diagrams-for-obsidian -a claude-code
```

把 `claude-code` 換成其他 agent（`cursor`、`codex`…），重複 `-a` 可以一次裝進多個，省略 `-a` 則會互動式挑選。

<details>
<summary>手動安裝（不用 npx）</summary>

把這個資料夾複製到 agent 的 skills 資料夾——Claude Code 是 `~/.claude/skills/`（所有專案）或 `.claude/skills/`（單一專案）：

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/draw-mermaid-diagrams-for-obsidian ~/.claude/skills/
```

</details>

## 需要的工具

- 用 [Obsidian](https://obsidian.md) 檢視結果（原生支援 Mermaid，不需要外掛）。

## 使用方式

直接描述你要做的事，符合時 agent 會自動載入這個 skill：

- 「把結帳流程畫成流程圖放進筆記」
- 「畫一張 OAuth 登入的循序圖」
- 「把這個資料表結構畫成 ER 圖」

在 Claude Code 裡也可以直接呼叫 `/draw-mermaid-diagrams-for-obsidian`。

## 更新或移除

```bash
npx skills update draw-mermaid-diagrams-for-obsidian
npx skills remove draw-mermaid-diagrams-for-obsidian
```

---

<details>
<summary><strong>English</strong></summary>

Creates Mermaid diagrams — flowcharts, sequence, class, state, ER, Gantt, and more — formatted to render in Obsidian notes.

Part of [softaverse/skills](../../README.md).

### Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill draw-mermaid-diagrams-for-obsidian -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill draw-mermaid-diagrams-for-obsidian -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/draw-mermaid-diagrams-for-obsidian ~/.claude/skills/
```

</details>

### Requirements

- [Obsidian](https://obsidian.md) to view the result (Mermaid renders natively; no plugin needed).

### Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “Draw the checkout flow as a flowchart for my note.”
- “Make a sequence diagram of the OAuth login.”
- “Turn this table schema into an ER diagram.”

In Claude Code you can also call it directly with `/draw-mermaid-diagrams-for-obsidian`.

### Update or remove

```bash
npx skills update draw-mermaid-diagrams-for-obsidian
npx skills remove draw-mermaid-diagrams-for-obsidian
```

</details>
