# Web Media Vocabulary

從免費、可商用的圖庫（Pexels、Unsplash、Pixabay、Openverse、Iconify）挑選網站的照片、Hero 背景影片、插圖和圖示：有名稱的素材風格、依版位搜尋並過濾授權、依各版位比例裁切的比較頁，下載時附 `CREDITS.md` 授權紀錄。

[softaverse/skills](../../README.md) 收錄的 skill 之一。English version below.

## 安裝

用 [`skills` CLI](https://github.com/vercel-labs/skills) 只安裝這個 skill（需要 Node.js 18 以上）：

```bash
# 所有專案都能用（使用者層級），裝進 Claude Code
npx skills add softaverse/skills --skill web-media-vocabulary -g -a claude-code

# 只裝在目前專案
npx skills add softaverse/skills --skill web-media-vocabulary -a claude-code
```

把 `claude-code` 換成其他 agent（`cursor`、`codex`…），重複 `-a` 可以一次裝進多個，省略 `-a` 則會互動式挑選。

<details>
<summary>手動安裝（不用 npx）</summary>

把這個資料夾複製到 agent 的 skills 資料夾——Claude Code 是 `~/.claude/skills/`（所有專案）或 `.claude/skills/`（單一專案）：

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/web-media-vocabulary ~/.claude/skills/
```

</details>

## 需要的工具

- `python3`（只用標準函式庫）。
- **API key（可選）**——Openverse 和 Iconify 不需要 key。想同時搜其他圖庫，申請免費的 key，寫進 shell 設定檔：

  ```bash
  export PEXELS_API_KEY=...       # https://www.pexels.com/api/
  export UNSPLASH_ACCESS_KEY=...  # https://unsplash.com/developers
  export PIXABAY_API_KEY=...      # https://pixabay.com/api/docs/
  ```

  缺哪個 key，就只是跳過那個圖庫。

## 使用方式

直接描述你要做的事，符合時 agent 會自動載入這個 skill：

- 「Hero 要放什麼圖？」
- 「幫登陸頁找一段安靜的背景影片」
- 「找一套適合 SaaS 的圖示」

在 Claude Code 裡也可以直接呼叫 `/web-media-vocabulary`。

## 更新或移除

```bash
npx skills update web-media-vocabulary
npx skills remove web-media-vocabulary
```

---

<details>
<summary><strong>English</strong></summary>

Helps choose a website's photos, hero background video, illustrations, and icon set from free, commercially usable stock (Pexels, Unsplash, Pixabay, Openverse, Iconify): named media styles, slot-by-slot search with license filtering, a comparison page cropped to each slot, and downloads with a `CREDITS.md` license record.

Part of [softaverse/skills](../../README.md).

### Install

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

### Requirements

- `python3` (standard library only).
- **Optional API keys** — Openverse and Iconify work without keys. To also search the other libraries, get free keys and export them in your shell profile:

  ```bash
  export PEXELS_API_KEY=...       # https://www.pexels.com/api/
  export UNSPLASH_ACCESS_KEY=...  # https://unsplash.com/developers
  export PIXABAY_API_KEY=...      # https://pixabay.com/api/docs/
  ```

  A missing key just skips that library.

### Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “What should go in the hero image?”
- “Find a calm background video for the landing page.”
- “找一套適合 SaaS 的圖示”

In Claude Code you can also call it directly with `/web-media-vocabulary`.

### Update or remove

```bash
npx skills update web-media-vocabulary
npx skills remove web-media-vocabulary
```

</details>
