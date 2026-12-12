# Web Design Vocabulary

用共同語言討論網站該長什麼樣子，再開始寫程式：300 種有名稱的視覺風格，把模糊的感覺對應到具體風格，用視覺比較板比較方向，並記錄定案的決定。

[softaverse/skills](../../README.md) 收錄的 skill 之一。English version below.

## 安裝

用 [`skills` CLI](https://github.com/vercel-labs/skills) 只安裝這個 skill（需要 Node.js 18 以上）：

```bash
# 所有專案都能用（使用者層級），裝進 Claude Code
npx skills add softaverse/skills --skill web-design-vocabulary -g -a claude-code

# 只裝在目前專案
npx skills add softaverse/skills --skill web-design-vocabulary -a claude-code
```

把 `claude-code` 換成其他 agent（`cursor`、`codex`…），重複 `-a` 可以一次裝進多個，省略 `-a` 則會互動式挑選。

<details>
<summary>手動安裝（不用 npx）</summary>

把這個資料夾複製到 agent 的 skills 資料夾——Claude Code 是 `~/.claude/skills/`（所有專案）或 `.claude/skills/`（單一專案）：

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/web-design-vocabulary ~/.claude/skills/
```

</details>

## 需要的工具

- `python3`，用來在瀏覽器打開比較板（只用標準函式庫）。

## 使用方式

直接描述你要做的事，符合時 agent 會自動載入這個 skill：

- 「想要高級一點，但不要太制式」
- 「透明漂浮的卡片叫什麼？」
- 「我的作品集用 Editorial 還是 Swiss 好？」

在 Claude Code 裡也可以直接呼叫 `/web-design-vocabulary`。

## 更新或移除

```bash
npx skills update web-design-vocabulary
npx skills remove web-design-vocabulary
```

---

<details>
<summary><strong>English</strong></summary>

A shared vocabulary of 300 named visual styles for discussing how a website should look before writing code: turns vague feelings into named styles, compares directions on a visual board, and keeps a record of agreed decisions.

Part of [softaverse/skills](../../README.md).

### Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill web-design-vocabulary -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill web-design-vocabulary -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/web-design-vocabulary ~/.claude/skills/
```

</details>

### Requirements

- `python3` to open the comparison board in your browser (standard library only).

### Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “I want the site to feel premium but not corporate.”
- “透明漂浮的卡片叫什麼？”
- “Compare Editorial vs Swiss for my portfolio.”

In Claude Code you can also call it directly with `/web-design-vocabulary`.

### Update or remove

```bash
npx skills update web-design-vocabulary
npx skills remove web-design-vocabulary
```

</details>
