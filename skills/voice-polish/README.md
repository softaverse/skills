# Voice Polish

Polishes a spoken-voice recording (voiceover, podcast, narration) with an ffmpeg vocal chain: auditions presets at matched loudness, evens out tone and level differences between sections, and masters to a platform loudness target.

Part of [softaverse/skills](../../README.md).

## Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill voice-polish -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill voice-polish -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/voice-polish ~/.claude/skills/
```

</details>

## Requirements

- `ffmpeg` (any recent build) — macOS: `brew install ffmpeg`; Debian/Ubuntu: `sudo apt install ffmpeg`.
- `python3`.
- [`uv`](https://docs.astral.sh/uv/) for the tone-match and level-matching scripts (it fetches numpy/scipy/soundfile on the fly) — `brew install uv` or `curl -LsSf https://astral.sh/uv/install.sh | sh`.

## Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “Make this voiceover sound warmer and louder for YouTube.”
- “The second half of `episode.wav` sounds like a different mic, fix it.”
- “幫我把這段口播處理一下”

In Claude Code you can also call it directly with `/voice-polish`.

## Update or remove

```bash
npx skills update voice-polish
npx skills remove voice-polish
```
