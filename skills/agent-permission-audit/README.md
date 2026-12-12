# Agent Permission Audit

檢查 AI agent 的權限設定，找出提示詞注入和過度授權的風險：工具範圍、寄送或刪除前有沒有人工確認、不可信內容有沒有隔離、操作紀錄、連接帳號的權限。每一項標成通過／缺口／無法確認，每個缺口附一句可執行的修法，最後給整體風險等級（低／中／高）和優先修的前三項。只讀檢查：不會修改你的設定，也不會印出任何密鑰的值。

[softaverse/skills](../../README.md) 收錄的 skill 之一。English version below.

## 安裝

用 [`skills` CLI](https://github.com/vercel-labs/skills) 只安裝這個 skill（需要 Node.js 18 以上）：

```bash
# 所有專案都能用（使用者層級），裝進 Claude Code
npx skills add softaverse/skills --skill agent-permission-audit -g -a claude-code

# 只裝在目前專案
npx skills add softaverse/skills --skill agent-permission-audit -a claude-code
```

把 `claude-code` 換成其他 agent（`cursor`、`codex`…），重複 `-a` 可以一次裝進多個，省略 `-a` 則會互動式挑選。

<details>
<summary>手動安裝（不用 npx）</summary>

把這個資料夾複製到 agent 的 skills 資料夾——Claude Code 是 `~/.claude/skills/`（所有專案）或 `.claude/skills/`（單一專案）：

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/agent-permission-audit ~/.claude/skills/
```

</details>

## 需要的工具

不需要——這個 skill 只有指示文字，agent 能跑的地方就能用。

## 使用方式

直接描述你要做的事，符合時 agent 會自動載入這個 skill：

- 「幫我檢查這個 agent 的權限設定」
- 「這個自動化流程有沒有過度授權？」
- 「我的 Claude Code 設定擋得住提示詞注入嗎？」

在 Claude Code 裡也可以直接呼叫 `/agent-permission-audit`。

## 更新或移除

```bash
npx skills update agent-permission-audit
npx skills remove agent-permission-audit
```

---

<details>
<summary><strong>English</strong></summary>

Checks an AI agent's permission setup for prompt-injection and over-permission risks — tool scope, confirmation before sending or deleting, isolation of untrusted content, logging, and connected-account access — then reports each item as pass / gap / can't tell, with a one-line fix per gap, an overall risk level (low / medium / high), and the top three fixes. Read-only: it never changes your settings and never prints secret values.

Part of [softaverse/skills](../../README.md).

### Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill agent-permission-audit -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill agent-permission-audit -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/agent-permission-audit ~/.claude/skills/
```

</details>

### Requirements

None — this skill is plain instructions; it runs anywhere your agent does.

### Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “Audit this agent's permissions.”
- “幫我檢查這個 agent 的權限設定”
- “Is my Claude Code setup safe against prompt injection?”

In Claude Code you can also call it directly with `/agent-permission-audit`.

### Update or remove

```bash
npx skills update agent-permission-audit
npx skills remove agent-permission-audit
```

</details>
