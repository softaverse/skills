# Explain Code

Explains how code works with everyday analogies, diagrams, and step-by-step walkthroughs — for learning a codebase or onboarding someone to it.

Part of [softaverse/skills](../../README.md).

## Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill explain-code -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill explain-code -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/explain-code ~/.claude/skills/
```

</details>

## Requirements

None — this skill is plain instructions; it runs anywhere your agent does.

## Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “How does this function work?”
- “Explain `src/auth/` to me like I'm new to the project.”
- “What does this regex do?”

In Claude Code you can also call it directly with `/explain-code`.

## Update or remove

```bash
npx skills update explain-code
npx skills remove explain-code
```
