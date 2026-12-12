# Code Reviewer

審查你剛寫或剛改的程式碼——bug、安全性、效能和可讀性——只看有變動的檔案，不掃整個專案。

[softaverse/skills](../../README.md) 收錄的 skill 之一。English version below.

## 安裝

用 [`skills` CLI](https://github.com/vercel-labs/skills) 只安裝這個 skill（需要 Node.js 18 以上）：

```bash
# 所有專案都能用（使用者層級），裝進 Claude Code
npx skills add softaverse/skills --skill code-reviewer -g -a claude-code

# 只裝在目前專案
npx skills add softaverse/skills --skill code-reviewer -a claude-code
```

把 `claude-code` 換成其他 agent（`cursor`、`codex`…），重複 `-a` 可以一次裝進多個，省略 `-a` 則會互動式挑選。

<details>
<summary>手動安裝（不用 npx）</summary>

把這個資料夾複製到 agent 的 skills 資料夾——Claude Code 是 `~/.claude/skills/`（所有專案）或 `.claude/skills/`（單一專案）：

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/code-reviewer ~/.claude/skills/
```

</details>

## 需要的工具

不需要——這個 skill 只有指示文字，agent 能跑的地方就能用。

## 使用方式

直接描述你要做的事，符合時 agent 會自動載入這個 skill：

- 「commit 之前幫我 review 一下」
- 「登入功能寫好了，幫我檢查」
- 「看看這次重構有沒有 bug」

在 Claude Code 裡也可以直接呼叫 `/code-reviewer`。

## 更新或移除

```bash
npx skills update code-reviewer
npx skills remove code-reviewer
```

---

<details>
<summary><strong>English</strong></summary>

Reviews the code you just wrote or changed — bugs, security issues, performance, and readability — and looks only at the changed files, not the whole codebase.

Part of [softaverse/skills](../../README.md).

### Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill code-reviewer -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill code-reviewer -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/code-reviewer ~/.claude/skills/
```

</details>

### Requirements

None — this skill is plain instructions; it runs anywhere your agent does.

### Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “Review my changes before I commit.”
- “I just finished the login feature, can you check it?”
- “Look over this refactor for bugs.”

In Claude Code you can also call it directly with `/code-reviewer`.

### Update or remove

```bash
npx skills update code-reviewer
npx skills remove code-reviewer
```

</details>
