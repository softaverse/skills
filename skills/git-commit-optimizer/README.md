# Git Commit Optimizer

寫 Conventional Commits 格式的 commit 訊息、把大型 diff 拆成主題單一的 commit，並協助整理 commit 歷史。

[softaverse/skills](../../README.md) 收錄的 skill 之一。English version below.

## 安裝

用 [`skills` CLI](https://github.com/vercel-labs/skills) 只安裝這個 skill（需要 Node.js 18 以上）：

```bash
# 所有專案都能用（使用者層級），裝進 Claude Code
npx skills add softaverse/skills --skill git-commit-optimizer -g -a claude-code

# 只裝在目前專案
npx skills add softaverse/skills --skill git-commit-optimizer -a claude-code
```

把 `claude-code` 換成其他 agent（`cursor`、`codex`…），重複 `-a` 可以一次裝進多個，省略 `-a` 則會互動式挑選。

<details>
<summary>手動安裝（不用 npx）</summary>

把這個資料夾複製到 agent 的 skills 資料夾——Claude Code 是 `~/.claude/skills/`（所有專案）或 `.claude/skills/`（單一專案）：

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/git-commit-optimizer ~/.claude/skills/
```

</details>

## 需要的工具

- `git`。它可能建議的工具（commitlint、husky、commitizen、pre-commit）只有在你要求時才會安裝。

## 使用方式

直接描述你要做的事，符合時 agent 會自動載入這個 skill：

- 「幫我暫存的變更寫 commit 訊息」
- 「把這個大 diff 拆成幾個合理的 commit」
- 「push 之前幫我整理最後 5 個 commit」

在 Claude Code 裡也可以直接呼叫 `/git-commit-optimizer`。

## 更新或移除

```bash
npx skills update git-commit-optimizer
npx skills remove git-commit-optimizer
```

---

<details>
<summary><strong>English</strong></summary>

Writes Conventional Commit messages, splits large diffs into focused commits, and helps clean up commit history.

Part of [softaverse/skills](../../README.md).

### Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill git-commit-optimizer -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill git-commit-optimizer -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/git-commit-optimizer ~/.claude/skills/
```

</details>

### Requirements

- `git`. Optional tooling it may suggest (commitlint, husky, commitizen, pre-commit) is installed only if you ask for it.

### Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “Write a commit message for my staged changes.”
- “Split this big diff into logical commits.”
- “Clean up the last 5 commits before I push.”

In Claude Code you can also call it directly with `/git-commit-optimizer`.

### Update or remove

```bash
npx skills update git-commit-optimizer
npx skills remove git-commit-optimizer
```

</details>
