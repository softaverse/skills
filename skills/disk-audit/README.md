# Disk Audit

Scans a macOS disk for reclaimable space — caches, dev-tool stores, build artifacts, `node_modules`, Docker, local AI models, emulator images, large files — and reports a tiered cleanup list (safe / confirm first / personal data) with sizes and commands. The audit is read-only; nothing is deleted until you pick what to remove.

Part of [softaverse/skills](../../README.md).

## Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill disk-audit -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill disk-audit -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/disk-audit ~/.claude/skills/
```

</details>

## Requirements

- **macOS** only (uses macOS paths and `df`/`du`).

## Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “My disk is almost full, what can I delete?”
- “Find what is eating my storage.”
- `/disk-audit`

In Claude Code you can also call it directly with `/disk-audit`.

## Update or remove

```bash
npx skills update disk-audit
npx skills remove disk-audit
```
