# Extract Design System

Pulls design tokens (colors, typography, spacing, radius, shadows) and reusable UI components out of a website URL or a local HTML file, then writes a clean, engineer-friendly design-system page.

Part of [softaverse/skills](../../README.md).

## Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill extract-design-system -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill extract-design-system -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/extract-design-system ~/.claude/skills/
```

</details>

## Requirements

- An agent that can fetch web pages (e.g. Claude Code's WebFetch) when you give it a URL. Local HTML files need nothing extra.

## Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “Extract the design system from https://example.com.”
- “Pull the color and type tokens out of `landing.html`.”

In Claude Code you can also call it directly with `/extract-design-system`.

## Update or remove

```bash
npx skills update extract-design-system
npx skills remove extract-design-system
```
