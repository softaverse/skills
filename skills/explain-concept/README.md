# Explain Concept

Explains a technology, tool, protocol, or API as an evolution story: the problem it solves, how people did it before, what changed, a minimal runnable example, and whether your project actually needs it.

Part of [softaverse/skills](../../README.md).

## Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill explain-concept -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill explain-concept -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/explain-concept ~/.claude/skills/
```

</details>

## Requirements

None — this skill is plain instructions; it runs anywhere your agent does.

## Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “What is MCP and why does it exist?”
- “Should I use a lock file?”
- “GraphQL vs REST — do I need it?”

In Claude Code you can also call it directly with `/explain-concept`.

## Update or remove

```bash
npx skills update explain-concept
npx skills remove explain-concept
```
