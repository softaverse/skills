# Agent Permission Audit

Checks an AI agent's permission setup for prompt-injection and over-permission risks — tool scope, confirmation before sending or deleting, isolation of untrusted content, logging, and connected-account access — then reports each item as pass / gap / can't tell, with a one-line fix per gap, an overall risk level (low / medium / high), and the top three fixes. Read-only: it never changes your settings and never prints secret values.

Part of [softaverse/skills](../../README.md).

## Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill agent-permission-audit -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill agent-permission-audit -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/agent-permission-audit ~/.claude/skills/
```

</details>

## Requirements

None — this skill is plain instructions; it runs anywhere your agent does.

## Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “Audit this agent's permissions.”
- “幫我檢查這個 agent 的權限設定”
- “Is my Claude Code setup safe against prompt injection?”

In Claude Code you can also call it directly with `/agent-permission-audit`.

## Update or remove

```bash
npx skills update agent-permission-audit
npx skills remove agent-permission-audit
```
