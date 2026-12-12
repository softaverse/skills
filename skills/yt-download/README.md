# YouTube Download

用 yt-dlp 下載 YouTube 影片、Shorts 或播放清單——最高畫質 mp4，可選字幕或只要音訊——遇到需要登入或 yt-dlp 過舊時自動重試，也能擷取畫面穩定的關鍵影格和縮圖總表，用來分析風格。

[softaverse/skills](../../README.md) 收錄的 skill 之一。English version below.

## 安裝

用 [`skills` CLI](https://github.com/vercel-labs/skills) 只安裝這個 skill（需要 Node.js 18 以上）：

```bash
# 所有專案都能用（使用者層級），裝進 Claude Code
npx skills add softaverse/skills --skill yt-download -g -a claude-code

# 只裝在目前專案
npx skills add softaverse/skills --skill yt-download -a claude-code
```

把 `claude-code` 換成其他 agent（`cursor`、`codex`…），重複 `-a` 可以一次裝進多個，省略 `-a` 則會互動式挑選。

<details>
<summary>手動安裝（不用 npx）</summary>

把這個資料夾複製到 agent 的 skills 資料夾——Claude Code 是 `~/.claude/skills/`（所有專案）或 `.claude/skills/`（單一專案）：

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/yt-download ~/.claude/skills/
```

</details>

## 需要的工具

- `yt-dlp`——`brew install yt-dlp` 或 `pip install -U "yt-dlp[default]"`。
- `ffmpeg`——合併影像與音訊、擷取關鍵影格。macOS：`brew install ffmpeg`。
- `python3`，擷取關鍵影格時用到。
- 選用：`node` 或 `deno`，yt-dlp 用它們破解 YouTube 的 JS 驗證，才拿得到最高畫質。

## 使用方式

直接描述你要做的事，符合時 agent 會自動載入這個 skill：

- 「把 https://youtu.be/xxxx 下載成 mp4」
- 「只要這支影片的音檔」
- 「抓這支 Short 加字幕，再做一張縮圖總表」

在 Claude Code 裡也可以直接呼叫 `/yt-download`。

## 更新或移除

```bash
npx skills update yt-download
npx skills remove yt-download
```

---

<details>
<summary><strong>English</strong></summary>

Downloads YouTube videos, Shorts, or playlists with yt-dlp — best-quality mp4, optional subtitles or audio only — retries automatically after login or outdated-yt-dlp failures, and can extract settled keyframes plus a contact sheet for style analysis.

Part of [softaverse/skills](../../README.md).

### Install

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

### Requirements

- `yt-dlp` — `brew install yt-dlp` or `pip install -U "yt-dlp[default]"`.
- `ffmpeg` — merges video and audio, extracts keyframes. macOS: `brew install ffmpeg`.
- `python3` for keyframe extraction.
- Optional: `node` or `deno`, which yt-dlp uses to solve YouTube's JS challenge for the highest resolutions.

### Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “Download https://youtu.be/xxxx as mp4.”
- “只要這支影片的音檔”
- “Grab this Short with subtitles and make a contact sheet.”

In Claude Code you can also call it directly with `/yt-download`.

### Update or remove

```bash
npx skills update yt-download
npx skills remove yt-download
```

</details>
