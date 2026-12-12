# Disk Audit

掃描 macOS 磁碟上可以回收的空間——快取、開發工具的儲存區、建置產物、`node_modules`、Docker、本機 AI 模型、模擬器映像檔、大檔案——依風險分級列出清理清單（安全／先確認／個人資料），附上大小和指令。掃描只讀，你選好要刪什麼之前不會刪任何東西。

[softaverse/skills](../../README.md) 收錄的 skill 之一。English version below.

## 安裝

用 [`skills` CLI](https://github.com/vercel-labs/skills) 只安裝這個 skill（需要 Node.js 18 以上）：

```bash
# 所有專案都能用（使用者層級），裝進 Claude Code
npx skills add softaverse/skills --skill disk-audit -g -a claude-code

# 只裝在目前專案
npx skills add softaverse/skills --skill disk-audit -a claude-code
```

把 `claude-code` 換成其他 agent（`cursor`、`codex`…），重複 `-a` 可以一次裝進多個，省略 `-a` 則會互動式挑選。

<details>
<summary>手動安裝（不用 npx）</summary>

把這個資料夾複製到 agent 的 skills 資料夾——Claude Code 是 `~/.claude/skills/`（所有專案）或 `.claude/skills/`（單一專案）：

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/disk-audit ~/.claude/skills/
```

</details>

## 需要的工具

- 只支援 **macOS**（用到 macOS 的路徑和 `df`／`du`）。

## 使用方式

直接描述你要做的事，符合時 agent 會自動載入這個 skill：

- 「硬碟快滿了，有什麼可以刪？」
- 「幫我找出是什麼在吃空間」

在 Claude Code 裡也可以直接呼叫 `/disk-audit`。

## 更新或移除

```bash
npx skills update disk-audit
npx skills remove disk-audit
```

---

<details>
<summary><strong>English</strong></summary>

Scans a macOS disk for reclaimable space — caches, dev-tool stores, build artifacts, `node_modules`, Docker, local AI models, emulator images, large files — and reports a tiered cleanup list (safe / confirm first / personal data) with sizes and commands. The audit is read-only; nothing is deleted until you pick what to remove.

Part of [softaverse/skills](../../README.md).

### Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill disk-audit -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill disk-audit -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/disk-audit ~/.claude/skills/
```

</details>

### Requirements

- **macOS** only (uses macOS paths and `df`/`du`).

### Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “My disk is almost full, what can I delete?”
- “Find what is eating my storage.”
- `/disk-audit`

In Claude Code you can also call it directly with `/disk-audit`.

### Update or remove

```bash
npx skills update disk-audit
npx skills remove disk-audit
```

</details>
