# Web Motion Vocabulary

Guides a web-animation beginner to the effects their site should have: 20 named effects with live demos on a comparison page, the library behind each (Motion, GSAP, Lenis, Magic UI, React Bits, Three.js, Lottie), an animation budget, and an animation plan to hand off.

Part of [softaverse/skills](../../README.md).

## Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill web-motion-vocabulary -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill web-motion-vocabulary -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/web-motion-vocabulary ~/.claude/skills/
```

</details>

## Requirements

- `python3` to open the demo comparison page in your browser (standard library only).

## Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “I want scroll storytelling like an award-winning site.”
- “按鈕會被游標吸過去那種效果叫什麼？”
- “Should I use GSAP or Motion for this?”

In Claude Code you can also call it directly with `/web-motion-vocabulary`.

## Update or remove

```bash
npx skills update web-motion-vocabulary
npx skills remove web-motion-vocabulary
```
