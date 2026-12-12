# YouTube Download

Downloads YouTube videos, Shorts, or playlists with yt-dlp — best-quality mp4, optional subtitles or audio only — retries automatically after login or outdated-yt-dlp failures, and can extract settled keyframes plus a contact sheet for style analysis.

Part of [softaverse/skills](../../README.md).

## Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill yt-download -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill yt-download -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/yt-download ~/.claude/skills/
```

</details>

## Requirements

- `yt-dlp` — `brew install yt-dlp` or `pip install -U "yt-dlp[default]"`.
- `ffmpeg` — merges video and audio, extracts keyframes. macOS: `brew install ffmpeg`.
- `python3` for keyframe extraction.
- Optional: `node` or `deno`, which yt-dlp uses to solve YouTube's JS challenge for the highest resolutions.

## Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “Download https://youtu.be/xxxx as mp4.”
- “只要這支影片的音檔”
- “Grab this Short with subtitles and make a contact sheet.”

In Claude Code you can also call it directly with `/yt-download`.

## Update or remove

```bash
npx skills update yt-download
npx skills remove yt-download
```
