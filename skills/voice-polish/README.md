# Voice Polish

用 ffmpeg 人聲處理鏈修飾口播錄音（配音、Podcast、旁白）：在相同響度下試聽預設、統一各段的音色和音量，最後依平台響度標準輸出。

[softaverse/skills](../../README.md) 收錄的 skill 之一。English version below.

## 安裝

用 [`skills` CLI](https://github.com/vercel-labs/skills) 只安裝這個 skill（需要 Node.js 18 以上）：

```bash
# 所有專案都能用（使用者層級），裝進 Claude Code
npx skills add softaverse/skills --skill voice-polish -g -a claude-code

# 只裝在目前專案
npx skills add softaverse/skills --skill voice-polish -a claude-code
```

把 `claude-code` 換成其他 agent（`cursor`、`codex`…），重複 `-a` 可以一次裝進多個，省略 `-a` 則會互動式挑選。

<details>
<summary>手動安裝（不用 npx）</summary>

把這個資料夾複製到 agent 的 skills 資料夾——Claude Code 是 `~/.claude/skills/`（所有專案）或 `.claude/skills/`（單一專案）：

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/voice-polish ~/.claude/skills/
```

</details>

## 需要的工具

- `ffmpeg`（近期版本都可以）——macOS：`brew install ffmpeg`；Debian／Ubuntu：`sudo apt install ffmpeg`。
- `python3`。
- [`uv`](https://docs.astral.sh/uv/)，音色比對和音量對齊腳本會用到（會自動抓 numpy／scipy／soundfile）——`brew install uv` 或 `curl -LsSf https://astral.sh/uv/install.sh | sh`。

## 使用方式

直接描述你要做的事，符合時 agent 會自動載入這個 skill：

- 「幫我把這段口播處理一下」
- 「這段配音要上 YouTube，聲音溫暖一點、大聲一點」
- 「`episode.wav` 後半段聽起來像換了一支麥克風，幫我修」

在 Claude Code 裡也可以直接呼叫 `/voice-polish`。

## 更新或移除

```bash
npx skills update voice-polish
npx skills remove voice-polish
```

---

<details>
<summary><strong>English</strong></summary>

Polishes a spoken-voice recording (voiceover, podcast, narration) with an ffmpeg vocal chain: auditions presets at matched loudness, evens out tone and level differences between sections, and masters to a platform loudness target.

Part of [softaverse/skills](../../README.md).

### Install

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

### Requirements

- `ffmpeg` (any recent build) — macOS: `brew install ffmpeg`; Debian/Ubuntu: `sudo apt install ffmpeg`.
- `python3`.
- [`uv`](https://docs.astral.sh/uv/) for the tone-match and level-matching scripts (it fetches numpy/scipy/soundfile on the fly) — `brew install uv` or `curl -LsSf https://astral.sh/uv/install.sh | sh`.

### Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “Make this voiceover sound warmer and louder for YouTube.”
- “The second half of `episode.wav` sounds like a different mic, fix it.”
- “幫我把這段口播處理一下”

In Claude Code you can also call it directly with `/voice-polish`.

### Update or remove

```bash
npx skills update voice-polish
npx skills remove voice-polish
```

</details>
