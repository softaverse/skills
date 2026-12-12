# Idea to Product

判斷一個點子值不值得做，把它砍到能驗證想法的最小版本，再變成可執行的計畫和實作路線圖。

[softaverse/skills](../../README.md) 收錄的 skill 之一。English version below.

## 安裝

用 [`skills` CLI](https://github.com/vercel-labs/skills) 只安裝這個 skill（需要 Node.js 18 以上）：

```bash
# 所有專案都能用（使用者層級），裝進 Claude Code
npx skills add softaverse/skills --skill idea-to-product -g -a claude-code

# 只裝在目前專案
npx skills add softaverse/skills --skill idea-to-product -a claude-code
```

把 `claude-code` 換成其他 agent（`cursor`、`codex`…），重複 `-a` 可以一次裝進多個，省略 `-a` 則會互動式挑選。

<details>
<summary>手動安裝（不用 npx）</summary>

把這個資料夾複製到 agent 的 skills 資料夾——Claude Code 是 `~/.claude/skills/`（所有專案）或 `.claude/skills/`（單一專案）：

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/idea-to-product ~/.claude/skills/
```

</details>

## 需要的工具

不需要——這個 skill 只有指示文字，agent 能跑的地方就能用。

## 使用方式

直接描述你要做的事，符合時 agent 會自動載入這個 skill：

- 「我想做一個提醒大家澆花的 App，值得做嗎？」
- 「幫這個點子規劃 MVP」
- 「把這個粗略的想法變成開發計畫」

在 Claude Code 裡也可以直接呼叫 `/idea-to-product`。

## 更新或移除

```bash
npx skills update idea-to-product
npx skills remove idea-to-product
```

---

<details>
<summary><strong>English</strong></summary>

Decides whether an idea is worth building, cuts it to the smallest version that proves it, and takes it to an actionable plan and implementation roadmap.

Part of [softaverse/skills](../../README.md).

### Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill idea-to-product -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill idea-to-product -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/idea-to-product ~/.claude/skills/
```

</details>

### Requirements

None — this skill is plain instructions; it runs anywhere your agent does.

### Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “I want to build an app that reminds people to water plants — is it worth it?”
- “Scope an MVP for this idea.”
- “Turn this rough idea into a build plan.”

In Claude Code you can also call it directly with `/idea-to-product`.

### Update or remove

```bash
npx skills update idea-to-product
npx skills remove idea-to-product
```

</details>
