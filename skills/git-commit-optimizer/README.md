# Git Commit Optimizer

Writes Conventional Commit messages, splits large diffs into focused commits, and helps clean up commit history.

Part of [softaverse/skills](../../README.md).

## Install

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

## Requirements

- `git`. Optional tooling it may suggest (commitlint, husky, commitizen, pre-commit) is installed only if you ask for it.

## Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “Write a commit message for my staged changes.”
- “Split this big diff into logical commits.”
- “Clean up the last 5 commits before I push.”

In Claude Code you can also call it directly with `/git-commit-optimizer`.

## Update or remove

```bash
npx skills update git-commit-optimizer
npx skills remove git-commit-optimizer
```
