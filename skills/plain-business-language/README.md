# Plain Business Language

把工程術語改寫成不懂技術的老闆也看得懂的白話繁體中文——用在網站文案、服務頁、提案、報價和給客戶的訊息。改任何檔案之前，會先給你改寫前後的對照表。

[softaverse/skills](../../README.md) 收錄的 skill 之一。English version below.

## 安裝

用 [`skills` CLI](https://github.com/vercel-labs/skills) 只安裝這個 skill（需要 Node.js 18 以上）：

```bash
# 所有專案都能用（使用者層級），裝進 Claude Code
npx skills add softaverse/skills --skill plain-business-language -g -a claude-code

# 只裝在目前專案
npx skills add softaverse/skills --skill plain-business-language -a claude-code
```

把 `claude-code` 換成其他 agent（`cursor`、`codex`…），重複 `-a` 可以一次裝進多個，省略 `-a` 則會互動式挑選。

<details>
<summary>手動安裝（不用 npx）</summary>

把這個資料夾複製到 agent 的 skills 資料夾——Claude Code 是 `~/.claude/skills/`（所有專案）或 `.claude/skills/`（單一專案）：

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/plain-business-language ~/.claude/skills/
```

</details>

## 需要的工具

- 輸出是繁體中文，不適合用在英文文案。

## 使用方式

直接描述你要做的事，符合時 agent 會自動載入這個 skill：

- 「老闆看不懂這段，幫我白話一點」
- 「API 串接要怎麼跟客戶講？」
- 「幫我檢查服務頁有沒有太多術語」

在 Claude Code 裡也可以直接呼叫 `/plain-business-language`。

## 更新或移除

```bash
npx skills update plain-business-language
npx skills remove plain-business-language
```

---

<details>
<summary><strong>English</strong></summary>

Rewrites engineering jargon into plain 繁體中文 that non-technical business owners understand — for website copy, service pages, proposals, quotes, and client messages. Shows a before/after table before changing any file.

Part of [softaverse/skills](../../README.md).

### Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill plain-business-language -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill plain-business-language -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/plain-business-language ~/.claude/skills/
```

</details>

### Requirements

- Output is Traditional Chinese (繁體中文); not meant for English copy.

### Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “老闆看不懂這段，幫我白話一點”
- “API 串接要怎麼跟客戶講？”
- “Audit our service page for jargon.”

In Claude Code you can also call it directly with `/plain-business-language`.

### Update or remove

```bash
npx skills update plain-business-language
npx skills remove plain-business-language
```

</details>
