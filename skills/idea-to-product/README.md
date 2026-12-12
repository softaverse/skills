# Idea to Product

Decides whether an idea is worth building, cuts it to the smallest version that proves it, and takes it to an actionable plan and implementation roadmap.

Part of [softaverse/skills](../../README.md).

## Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill idea-to-product -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill idea-to-product -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/idea-to-product ~/.claude/skills/
```

</details>

## Requirements

None — this skill is plain instructions; it runs anywhere your agent does.

## Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “I want to build an app that reminds people to water plants — is it worth it?”
- “Scope an MVP for this idea.”
- “Turn this rough idea into a build plan.”

In Claude Code you can also call it directly with `/idea-to-product`.

## Update or remove

```bash
npx skills update idea-to-product
npx skills remove idea-to-product
```
