# Code Reviewer

Reviews the code you just wrote or changed — bugs, security issues, performance, and readability — and looks only at the changed files, not the whole codebase.

Part of [softaverse/skills](../../README.md).

## Install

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

## Requirements

None — this skill is plain instructions; it runs anywhere your agent does.

## Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “Review my changes before I commit.”
- “I just finished the login feature, can you check it?”
- “Look over this refactor for bugs.”

In Claude Code you can also call it directly with `/code-reviewer`.

## Update or remove

```bash
npx skills update code-reviewer
npx skills remove code-reviewer
```
