# Optimize Images

用 `cwebp` 把 PNG／JPG 轉成 WebP 並壓縮，同時更新原始碼（`.tsx`、`.ts`、`.jsx`、`.js`、`.css`）裡引用這些圖片的地方。只改真的有對應 `.webp` 檔的引用，其他的保留原樣並列出來讓你確認；原圖不會刪除。

[softaverse/skills](../../README.md) 收錄的 skill 之一。English version below.

## 安裝

用 [`skills` CLI](https://github.com/vercel-labs/skills) 只安裝這個 skill（需要 Node.js 18 以上）：

```bash
# 所有專案都能用（使用者層級），裝進 Claude Code
npx skills add softaverse/skills --skill optimize-images -g -a claude-code

# 只裝在目前專案
npx skills add softaverse/skills --skill optimize-images -a claude-code
```

把 `claude-code` 換成其他 agent（`cursor`、`codex`…），重複 `-a` 可以一次裝進多個，省略 `-a` 則會互動式挑選。

<details>
<summary>手動安裝（不用 npx）</summary>

把這個資料夾複製到 agent 的 skills 資料夾——Claude Code 是 `~/.claude/skills/`（所有專案）或 `.claude/skills/`（單一專案）：

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/optimize-images ~/.claude/skills/
```

</details>

## 需要的工具

- `cwebp`——macOS：`brew install webp`；Debian／Ubuntu：`sudo apt install webp`；Windows：[到 Google 下載](https://developers.google.com/speed/webp/download)。
- `perl`——更新引用時使用；macOS 與多數 Linux 已內建。

## 使用方式

直接描述你要做的事，符合時 agent 會自動載入這個 skill：

- 「把 `public/` 裡的圖片轉成 WebP」
- 「壓縮這些 PNG，並更新 import」

在 Claude Code 裡也可以直接呼叫 `/optimize-images`。

## 更新或移除

```bash
npx skills update optimize-images
npx skills remove optimize-images
```

---

<details>
<summary><strong>English</strong></summary>

Converts and compresses PNG/JPG images to WebP with `cwebp`, and updates references to them in your source files (`.tsx`, `.ts`, `.jsx`, `.js`, `.css`). Only references whose `.webp` file really exists are changed; the rest stay as they are and are listed for you to check. Your original images are never deleted.

Part of [softaverse/skills](../../README.md).

### Install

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

### Requirements

- `cwebp` — macOS: `brew install webp`; Debian/Ubuntu: `sudo apt install webp`; Windows: [download from Google](https://developers.google.com/speed/webp/download).
- `perl` — used to update references; already included in macOS and most Linux systems.

### Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “Convert the images in `public/` to WebP.”
- “Compress these PNGs and update the imports.”

In Claude Code you can also call it directly with `/optimize-images`.

### Update or remove

```bash
npx skills update optimize-images
npx skills remove optimize-images
```

</details>
