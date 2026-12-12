# Route Skill References

Refactors a bloated skill into a lean `SKILL.md` plus topic-specific reference files that the agent loads only when needed (progressive disclosure).

Part of [softaverse/skills](../../README.md).

## Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill route-skill-references -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill route-skill-references -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/route-skill-references ~/.claude/skills/
```

</details>

## Requirements

None — this skill is plain instructions; it runs anywhere your agent does.

## Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “This SKILL.md is too long, split it into references.”
- “Add a reference routing map to my skill.”

In Claude Code you can also call it directly with `/route-skill-references`.

## Update or remove

```bash
npx skills update route-skill-references
npx skills remove route-skill-references
```
