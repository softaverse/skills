# Obsidian Formatter

Fixes Markdown so it renders correctly in Obsidian — converts ASCII tables to Markdown tables, fences ASCII diagrams and code blocks with language tags, and fixes heading syntax.

Part of [softaverse/skills](../../README.md).

## Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill obsidian-formatter -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill obsidian-formatter -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/obsidian-formatter ~/.claude/skills/
```

</details>

## Requirements

None — this skill is plain instructions; it runs anywhere your agent does.

## Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “This note looks broken in Obsidian, fix it.”
- “Clean up `meeting-notes.md` for my vault.”

In Claude Code you can also call it directly with `/obsidian-formatter`.

## Update or remove

```bash
npx skills update obsidian-formatter
npx skills remove obsidian-formatter
```
