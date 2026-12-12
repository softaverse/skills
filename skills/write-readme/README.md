# Write README

Writes or restructures a project README into the 8-section layout common to high-star GitHub projects, and moves deep docs (architecture, API, deployment, troubleshooting) into `docs/`.

Part of [softaverse/skills](../../README.md).

## Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill write-readme -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill write-readme -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/write-readme ~/.claude/skills/
```

</details>

## Requirements

None — this skill is plain instructions; it runs anywhere your agent does.

## Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “Rewrite my README, it's too long.”
- “Prepare this project's README for open source.”

In Claude Code you can also call it directly with `/write-readme`.

## Update or remove

```bash
npx skills update write-readme
npx skills remove write-readme
```
