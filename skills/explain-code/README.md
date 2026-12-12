# Explain Code

用生活化的比喻、圖解和逐步導覽解釋程式碼怎麼運作——適合學習一個專案，或帶新人上手。

[softaverse/skills](../../README.md) 收錄的 skill 之一。English version below.

## 安裝

用 [`skills` CLI](https://github.com/vercel-labs/skills) 只安裝這個 skill（需要 Node.js 18 以上）：

```bash
# 所有專案都能用（使用者層級），裝進 Claude Code
npx skills add softaverse/skills --skill explain-code -g -a claude-code

# 只裝在目前專案
npx skills add softaverse/skills --skill explain-code -a claude-code
```

把 `claude-code` 換成其他 agent（`cursor`、`codex`…），重複 `-a` 可以一次裝進多個，省略 `-a` 則會互動式挑選。

<details>
<summary>手動安裝（不用 npx）</summary>

把這個資料夾複製到 agent 的 skills 資料夾——Claude Code 是 `~/.claude/skills/`（所有專案）或 `.claude/skills/`（單一專案）：

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/explain-code ~/.claude/skills/
```

</details>

## 需要的工具

不需要——這個 skill 只有指示文字，agent 能跑的地方就能用。

## 使用方式

直接描述你要做的事，符合時 agent 會自動載入這個 skill：

- 「這個函式是怎麼運作的？」
- 「把 `src/auth/` 當我是新人一樣解釋給我聽」
- 「這個 regex 在做什麼？」

在 Claude Code 裡也可以直接呼叫 `/explain-code`。

## 更新或移除

```bash
npx skills update explain-code
npx skills remove explain-code
```

---

<details>
<summary><strong>English</strong></summary>

Explains how code works with everyday analogies, diagrams, and step-by-step walkthroughs — for learning a codebase or onboarding someone to it.

Part of [softaverse/skills](../../README.md).

### Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill explain-code -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill explain-code -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/explain-code ~/.claude/skills/
```

</details>

### Requirements

None — this skill is plain instructions; it runs anywhere your agent does.

### Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “How does this function work?”
- “Explain `src/auth/` to me like I'm new to the project.”
- “What does this regex do?”

In Claude Code you can also call it directly with `/explain-code`.

### Update or remove

```bash
npx skills update explain-code
npx skills remove explain-code
```

</details>
