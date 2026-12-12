# Web Design Vocabulary

A shared vocabulary of 300 named visual styles for discussing how a website should look before writing code: turns vague feelings into named styles, compares directions on a visual board, and keeps a record of agreed decisions.

Part of [softaverse/skills](../../README.md).

## Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill web-design-vocabulary -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill web-design-vocabulary -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/web-design-vocabulary ~/.claude/skills/
```

</details>

## Requirements

- `python3` to open the comparison board in your browser (standard library only).

## Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “I want the site to feel premium but not corporate.”
- “透明漂浮的卡片叫什麼？”
- “Compare Editorial vs Swiss for my portfolio.”

In Claude Code you can also call it directly with `/web-design-vocabulary`.

## Update or remove

```bash
npx skills update web-design-vocabulary
npx skills remove web-design-vocabulary
```
