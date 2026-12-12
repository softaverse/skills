# Explain Concept

用演進故事解釋一項技術、工具、協定或 API：它解決什麼問題、以前大家怎麼做、它改變了什麼、最小可跑的範例，以及你的專案到底需不需要它。

[softaverse/skills](../../README.md) 收錄的 skill 之一。English version below.

## 安裝

用 [`skills` CLI](https://github.com/vercel-labs/skills) 只安裝這個 skill（需要 Node.js 18 以上）：

```bash
# 所有專案都能用（使用者層級），裝進 Claude Code
npx skills add softaverse/skills --skill explain-concept -g -a claude-code

# 只裝在目前專案
npx skills add softaverse/skills --skill explain-concept -a claude-code
```

把 `claude-code` 換成其他 agent（`cursor`、`codex`…），重複 `-a` 可以一次裝進多個，省略 `-a` 則會互動式挑選。

<details>
<summary>手動安裝（不用 npx）</summary>

把這個資料夾複製到 agent 的 skills 資料夾——Claude Code 是 `~/.claude/skills/`（所有專案）或 `.claude/skills/`（單一專案）：

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/explain-concept ~/.claude/skills/
```

</details>

## 需要的工具

不需要——這個 skill 只有指示文字，agent 能跑的地方就能用。

## 使用方式

直接描述你要做的事，符合時 agent 會自動載入這個 skill：

- 「MCP 是什麼？為什麼會有它？」
- 「我需要 lock file 嗎？」
- 「GraphQL 跟 REST 差在哪，我需要嗎？」

在 Claude Code 裡也可以直接呼叫 `/explain-concept`。

## 更新或移除

```bash
npx skills update explain-concept
npx skills remove explain-concept
```

---

<details>
<summary><strong>English</strong></summary>

Explains a technology, tool, protocol, or API as an evolution story: the problem it solves, how people did it before, what changed, a minimal runnable example, and whether your project actually needs it.

Part of [softaverse/skills](../../README.md).

### Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill explain-concept -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill explain-concept -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/explain-concept ~/.claude/skills/
```

</details>

### Requirements

None — this skill is plain instructions; it runs anywhere your agent does.

### Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “What is MCP and why does it exist?”
- “Should I use a lock file?”
- “GraphQL vs REST — do I need it?”

In Claude Code you can also call it directly with `/explain-concept`.

### Update or remove

```bash
npx skills update explain-concept
npx skills remove explain-concept
```

</details>
