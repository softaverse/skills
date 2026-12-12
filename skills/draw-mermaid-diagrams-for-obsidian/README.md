# Draw Mermaid Diagrams for Obsidian

Creates Mermaid diagrams — flowcharts, sequence, class, state, ER, Gantt, and more — formatted to render in Obsidian notes.

Part of [softaverse/skills](../../README.md).

## Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill draw-mermaid-diagrams-for-obsidian -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill draw-mermaid-diagrams-for-obsidian -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/draw-mermaid-diagrams-for-obsidian ~/.claude/skills/
```

</details>

## Requirements

- [Obsidian](https://obsidian.md) to view the result (Mermaid renders natively; no plugin needed).

## Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “Draw the checkout flow as a flowchart for my note.”
- “Make a sequence diagram of the OAuth login.”
- “Turn this table schema into an ER diagram.”

In Claude Code you can also call it directly with `/draw-mermaid-diagrams-for-obsidian`.

## Update or remove

```bash
npx skills update draw-mermaid-diagrams-for-obsidian
npx skills remove draw-mermaid-diagrams-for-obsidian
```
