# Plain Business Language

Rewrites engineering jargon into plain 繁體中文 that non-technical business owners understand — for website copy, service pages, proposals, quotes, and client messages. Shows a before/after table before changing any file.

Part of [softaverse/skills](../../README.md).

## Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill plain-business-language -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill plain-business-language -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/plain-business-language ~/.claude/skills/
```

</details>

## Requirements

- Output is Traditional Chinese (繁體中文); not meant for English copy.

## Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “老闆看不懂這段，幫我白話一點”
- “API 串接要怎麼跟客戶講？”
- “Audit our service page for jargon.”

In Claude Code you can also call it directly with `/plain-business-language`.

## Update or remove

```bash
npx skills update plain-business-language
npx skills remove plain-business-language
```
