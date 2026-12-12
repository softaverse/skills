# Route Skill References

把臃腫的 skill 重構成精簡的 `SKILL.md`，加上 agent 需要時才載入的主題參考檔（漸進式揭露）。

[softaverse/skills](../../README.md) 收錄的 skill 之一。English version below.

## 安裝

用 [`skills` CLI](https://github.com/vercel-labs/skills) 只安裝這個 skill（需要 Node.js 18 以上）：

```bash
# 所有專案都能用（使用者層級），裝進 Claude Code
npx skills add softaverse/skills --skill route-skill-references -g -a claude-code

# 只裝在目前專案
npx skills add softaverse/skills --skill route-skill-references -a claude-code
```

把 `claude-code` 換成其他 agent（`cursor`、`codex`…），重複 `-a` 可以一次裝進多個，省略 `-a` 則會互動式挑選。

<details>
<summary>手動安裝（不用 npx）</summary>

把這個資料夾複製到 agent 的 skills 資料夾——Claude Code 是 `~/.claude/skills/`（所有專案）或 `.claude/skills/`（單一專案）：

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/route-skill-references ~/.claude/skills/
```

</details>

## 需要的工具

不需要——這個 skill 只有指示文字，agent 能跑的地方就能用。

## 使用方式

直接描述你要做的事，符合時 agent 會自動載入這個 skill：

- 「這個 SKILL.md 太長了，幫我拆成 references」
- 「幫我的 skill 加一張參考檔路由表」

在 Claude Code 裡也可以直接呼叫 `/route-skill-references`。

## 更新或移除

```bash
npx skills update route-skill-references
npx skills remove route-skill-references
```

---

<details>
<summary><strong>English</strong></summary>

Refactors a bloated skill into a lean `SKILL.md` plus topic-specific reference files that the agent loads only when needed (progressive disclosure).

Part of [softaverse/skills](../../README.md).

### Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill route-skill-references -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill route-skill-references -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/route-skill-references ~/.claude/skills/
```

</details>

### Requirements

None — this skill is plain instructions; it runs anywhere your agent does.

### Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “This SKILL.md is too long, split it into references.”
- “Add a reference routing map to my skill.”

In Claude Code you can also call it directly with `/route-skill-references`.

### Update or remove

```bash
npx skills update route-skill-references
npx skills remove route-skill-references
```

</details>
