# Obsidian Excalidraw

Turns requirements, processes, architectures, data models, and plans into hand-drawn Excalidraw diagrams inside Obsidian (`.excalidraw.md`) — flowcharts, swimlanes, layered architecture, sequence, state, ER, trees, timelines, tables — with automatic layout, a real Excalidraw render to check the result, and safe edits that keep whatever you drew by hand.

Part of [softaverse/skills](../../README.md).

## Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill obsidian-excalidraw -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill obsidian-excalidraw -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/obsidian-excalidraw ~/.claude/skills/
```

</details>

## Requirements

- **Node.js 18+** and npm.
- **Google Chrome** (used to render a preview). Without Chrome, install Playwright's Chromium instead — see below.
- [Obsidian](https://obsidian.md) with the **Excalidraw** community plugin to open the drawings.

### One-time setup

The helper scripts need their npm packages. The agent runs this on first use, but you can do it yourself right after installing:

```bash
# Global install (use .claude/skills/obsidian-excalidraw for a project install)
cd ~/.claude/skills/obsidian-excalidraw
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install

# Only if Google Chrome is not installed
npx playwright install chromium
```

## Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “Draw this deployment architecture in Excalidraw.”
- “畫成圖：把這個註冊流程畫到 excalidraw”
- “Add a cache layer to `system.excalidraw.md`.”

In Claude Code you can also call it directly with `/obsidian-excalidraw`.

## Update or remove

```bash
npx skills update obsidian-excalidraw
npx skills remove obsidian-excalidraw
```
