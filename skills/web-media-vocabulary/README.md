# Web Media Vocabulary

Helps choose a website's photos, hero background video, illustrations, and icon set from free, commercially usable stock (Pexels, Unsplash, Pixabay, Openverse, Iconify): named media styles, slot-by-slot search with license filtering, a comparison page cropped to each slot, and downloads with a `CREDITS.md` license record.

Part of [softaverse/skills](../../README.md).

## Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill web-media-vocabulary -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill web-media-vocabulary -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/web-media-vocabulary ~/.claude/skills/
```

</details>

## Requirements

- `python3` (standard library only).
- **Optional API keys** — Openverse and Iconify work without keys. To also search the other libraries, get free keys and export them in your shell profile:

  ```bash
  export PEXELS_API_KEY=...       # https://www.pexels.com/api/
  export UNSPLASH_ACCESS_KEY=...  # https://unsplash.com/developers
  export PIXABAY_API_KEY=...      # https://pixabay.com/api/docs/
  ```

  A missing key just skips that library.

## Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “What should go in the hero image?”
- “Find a calm background video for the landing page.”
- “找一套適合 SaaS 的圖示”

In Claude Code you can also call it directly with `/web-media-vocabulary`.

## Update or remove

```bash
npx skills update web-media-vocabulary
npx skills remove web-media-vocabulary
```
