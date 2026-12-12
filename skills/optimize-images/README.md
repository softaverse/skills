# Optimize Images

Converts and compresses PNG/JPG images to WebP with `cwebp`, and updates references to them in your source files.

Part of [softaverse/skills](../../README.md).

## Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill optimize-images -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill optimize-images -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/optimize-images ~/.claude/skills/
```

</details>

## Requirements

- `cwebp` — macOS: `brew install webp`; Debian/Ubuntu: `sudo apt install webp`; Windows: [download from Google](https://developers.google.com/speed/webp/download).

## Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “Convert the images in `public/` to WebP.”
- “Compress these PNGs and update the imports.”

In Claude Code you can also call it directly with `/optimize-images`.

## Update or remove

```bash
npx skills update optimize-images
npx skills remove optimize-images
```
