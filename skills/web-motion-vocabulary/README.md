# Web Motion Vocabulary

帶網頁動畫新手選出網站該有的效果：20 種有名稱的效果，在比較頁上看即時 demo，標出每種效果背後的套件（Motion、GSAP、Lenis、Magic UI、React Bits、Three.js、Lottie），控管動畫預算，最後產出可以交接的動畫規劃。

[softaverse/skills](../../README.md) 收錄的 skill 之一。English version below.

## 安裝

用 [`skills` CLI](https://github.com/vercel-labs/skills) 只安裝這個 skill（需要 Node.js 18 以上）：

```bash
# 所有專案都能用（使用者層級），裝進 Claude Code
npx skills add softaverse/skills --skill web-motion-vocabulary -g -a claude-code

# 只裝在目前專案
npx skills add softaverse/skills --skill web-motion-vocabulary -a claude-code
```

把 `claude-code` 換成其他 agent（`cursor`、`codex`…），重複 `-a` 可以一次裝進多個，省略 `-a` 則會互動式挑選。

<details>
<summary>手動安裝（不用 npx）</summary>

把這個資料夾複製到 agent 的 skills 資料夾——Claude Code 是 `~/.claude/skills/`（所有專案）或 `.claude/skills/`（單一專案）：

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/web-motion-vocabulary ~/.claude/skills/
```

</details>

## 需要的工具

- `python3`，用來在瀏覽器打開 demo 比較頁（只用標準函式庫）。

## 使用方式

直接描述你要做的事，符合時 agent 會自動載入這個 skill：

- 「想要像得獎網站那樣的滾動敘事」
- 「按鈕會被游標吸過去那種效果叫什麼？」
- 「這個要用 GSAP 還是 Motion？」

在 Claude Code 裡也可以直接呼叫 `/web-motion-vocabulary`。

## 更新或移除

```bash
npx skills update web-motion-vocabulary
npx skills remove web-motion-vocabulary
```

---

<details>
<summary><strong>English</strong></summary>

Guides a web-animation beginner to the effects their site should have: 20 named effects with live demos on a comparison page, the library behind each (Motion, GSAP, Lenis, Magic UI, React Bits, Three.js, Lottie), an animation budget, and an animation plan to hand off.

Part of [softaverse/skills](../../README.md).

### Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill web-motion-vocabulary -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill web-motion-vocabulary -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/web-motion-vocabulary ~/.claude/skills/
```

</details>

### Requirements

- `python3` to open the demo comparison page in your browser (standard library only).

### Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “I want scroll storytelling like an award-winning site.”
- “按鈕會被游標吸過去那種效果叫什麼？”
- “Should I use GSAP or Motion for this?”

In Claude Code you can also call it directly with `/web-motion-vocabulary`.

### Update or remove

```bash
npx skills update web-motion-vocabulary
npx skills remove web-motion-vocabulary
```

</details>
