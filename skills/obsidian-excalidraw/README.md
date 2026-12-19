# Obsidian Excalidraw

把需求、流程、架構、資料模型和計畫畫成 Obsidian 裡的手繪風 Excalidraw 圖（`.excalidraw.md`）——流程圖、泳道圖、分層架構、14 種 UML 圖、BPMN、C4、資料流圖、威脅模型、ER 圖、權限矩陣、決策表、使用者旅程圖、心智圖、測試金字塔、線框圖、故事板、時間軸、表格——自動排版，用真的 Excalidraw 算圖檢查結果，修改時保留你手畫的部分。

[softaverse/skills](../../README.md) 收錄的 skill 之一。English version below.

## 安裝

用 [`skills` CLI](https://github.com/vercel-labs/skills) 只安裝這個 skill（需要 Node.js 18 以上）：

```bash
# 所有專案都能用（使用者層級），裝進 Claude Code
npx skills add softaverse/skills --skill obsidian-excalidraw -g -a claude-code

# 只裝在目前專案
npx skills add softaverse/skills --skill obsidian-excalidraw -a claude-code
```

把 `claude-code` 換成其他 agent（`cursor`、`codex`…），重複 `-a` 可以一次裝進多個，省略 `-a` 則會互動式挑選。

<details>
<summary>手動安裝（不用 npx）</summary>

把這個資料夾複製到 agent 的 skills 資料夾——Claude Code 是 `~/.claude/skills/`（所有專案）或 `.claude/skills/`（單一專案）：

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/obsidian-excalidraw ~/.claude/skills/
```

</details>

## 需要的工具

- **Node.js 18 以上**和 npm。
- **Google Chrome**（用來算預覽圖）。沒有 Chrome 的話，改裝 Playwright 的 Chromium——見下方。
- [Obsidian](https://obsidian.md) 加上 **Excalidraw** 社群外掛，用來開啟圖檔。

### 第一次使用前的設定

輔助腳本需要先裝 npm 套件。agent 第一次使用時會自己執行，你也可以裝完 skill 就先跑：

```bash
# 使用者層級安裝（專案層級安裝改成 .claude/skills/obsidian-excalidraw）
cd ~/.claude/skills/obsidian-excalidraw
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install

# 只有沒裝 Google Chrome 時才需要
npx playwright install chromium
```

## 使用方式

直接描述你要做的事，符合時 agent 會自動載入這個 skill：

- 「把這個部署架構畫到 Excalidraw」
- 「畫成圖：把這個註冊流程畫到 excalidraw」
- 「在 `system.excalidraw.md` 加一層快取」
- 「把 `schema.prisma` 畫成 ER 圖」
- 「照標注改」（先在圖上標注，見下方）

在 Claude Code 裡也可以直接呼叫 `/obsidian-excalidraw`。

## 在圖上標注，讓 AI 照著改

在 Obsidian 裡選取要改的地方、寫下要怎麼改，再跟 agent 說「照標注改」，它就只改那些地方，其他部分維持你排好的樣子。

**安裝一次**（每個 vault 各裝一次）：

```bash
node ~/.claude/skills/obsidian-excalidraw/scripts/install-marker.js "<vault 資料夾>"
```

它會把「標注修改」腳本放進 Excalidraw 外掛的腳本資料夾。接著到 Obsidian 的「設定 → 快捷鍵」搜尋「標注修改」，設一個順手的快捷鍵；沒出現的話，重新開啟 Obsidian。

**每次使用**：

1. 在圖上選取一個或多個元素（方塊、箭頭、文字都可以，也可以全選）。
2. 按快捷鍵，寫下要怎麼改，例如「這步拿掉」「後面加一步審核」「失敗要重試 3 次」。圖上會出現虛線框和編號便利貼，並自動存檔。
3. 標完後跟 agent 說「照標注改」。圖不用關，改好會自動更新。

- 便利貼的字可以直接在圖上修改，不要的標注整組刪掉就好。
- 完成的標注會清掉；沒辦法做的會留在圖上，agent 會說明原因。每次寫入前都會備份。
- 循序圖和表格只能改文字和樣式，其他修改要重畫那一部分。
- 不用標注也可以直接說「付款前面加一步審核」。

**裝了下方的 hook，標注不會經過主對話，用量約 2,000 tokens。** 程式只把有標注的那張圖整理成幾行文字，交給小模型決定怎麼改，排版、檢查和寫入都由程式完成。標注怎麼寫都可以，不用固定說法，例如「弄得醒目一點」「這兩個收成一個就叫儲存層」「小一點，不重要」。

- 先用 Haiku；回答不合理或改完會重疊時，只把那幾個標注交給 Sonnet 重做。兩個都做不到才交給主 AI。
- 標注看不出要改什麼時會反問你：改寫那張便利貼，再說一次「照標注改」。
- 可以附帶條件，例如「照標注改，但第二個先不要」。
- 這種修改不會看預覽圖，只由程式檢查重疊、交叉和箭頭脫落。結果會列出改了什麼，並附上還原指令。
- 想換模型，設定環境變數 `OBSIDIAN_EXCALIDRAW_MARK_MODELS`（預設 `haiku,sonnet`，依序嘗試）。

## 快速畫圖（選用，只支援 Claude Code）

裝上 hook 後，用平常講話的方式要求畫圖，就會由本機程式和一次小模型（Sonnet）呼叫整理成草稿。流程裡有判斷，或是畫循序圖、狀態圖時，主 AI 會先問你幾個會改變圖的問題，確認後才畫；其他情況直接畫好，不經過主 AI。支援 macOS 和 Linux。

在 `~/.claude/settings.json` 的 `hooks` 裡加入（已經有 `UserPromptSubmit` 的話，把裡面那個物件加進陣列）：

```json
"UserPromptSubmit": [
  {
    "hooks": [
      {
        "type": "command",
        "command": "node \"$HOME/.claude/skills/obsidian-excalidraw/scripts/hook.js\"",
        "timeout": 70
      }
    ]
  }
]
```

| 你可以這樣說 | 怎麼處理 |
|---|---|
| 「`/路徑/圖.excalidraw.md` 幫我畫登入流程，密碼錯三次就鎖定帳號」 | 有判斷的流程：主 AI 先一次問完疑慮（最多 4 題），你回答後再畫 |
| 同一句話加上「直接畫」或「不用問」 | 跳過提問，小模型理解內容後直接畫，通常 3–6 秒 |
| 「把 `schema.prisma` 畫成圖」 | 程式直接讀檔，不用 AI。也支援 `.sql` 和 `docker-compose.yml`，並自動加圖例和提醒（例如漏寫 `depends_on`） |
| 「幫我畫循序圖／狀態圖，…」 | 主 AI 先問失敗、逾時、重試這類缺口，再畫；加上「直接畫」就跳過 |
| 「畫類別圖／物件圖／設定檔圖／ER 圖，…」 | 直接畫，通常 3–5 秒 |
| 「把 `src/order` 畫成類別圖」 | 程式直接讀 TypeScript 的 class、interface、enum，不用 AI，一張最多 25 個類別 |
| 「把 `.github/workflows/ci.yml` 畫成圖」 | 程式直接讀 GitHub Actions workflow，畫出觸發條件、job、步驟、`needs` 順序、matrix、條件和環境，不用 AI。一次一個檔案 |
| 「畫使用案例圖／活動圖／元件圖／部署圖／套件圖／複合結構圖／通訊圖／互動概觀圖，…」 | 用各自的 UML 符號直接畫，通常 3–5 秒。活動圖和互動概觀圖有判斷時會先問 |
| 「畫 C4 圖／資料流圖／威脅模型／信任邊界圖，…」 | 直接畫。自動編號，並列出沒寫的資料、協定、驗證方式和對策 |
| 「畫權限矩陣／決策表／測試覆蓋圖／使用者旅程圖，…」 | 直接畫成上色的表格，並列出缺口（例如決策表沒有規則處理的組合） |
| 「畫泳道圖／BPMN，…」 | 每個角色或組織一條道，跨道交接用不同顏色。有判斷時主 AI 先問，加上「直接畫」就跳過 |
| 「畫心智圖／測試金字塔，…」 | 直接畫。測試金字塔會算比例，並提醒倒三角和缺少的層 |
| 「畫 timing diagram／定時圖，…」 | UML 時序圖，時間軸照比例，超過限制會標紅。「時序圖」會畫成循序圖 |
| 「畫線框圖／故事板，…」 | 直接畫。適合討論版面和順序，不是設計稿；人物是火柴人 |
| 「幫我畫客人訂便當，店家做好後外送」（沒說圖種） | 主 AI 先問你要畫哪一種，並建議幾種適合的；加上「直接畫」就畫流程圖 |
| 「剛才那張圖，結帳付款改成線上付款」 | 修改圖上的文字 |
| 「照標注改」 | 小模型決定怎麼改，程式修改並檢查，通常 3–10 秒；做不到的才交給主 AI |

同一個對話裡，第一次要提到圖檔路徑，之後會沿用同一張。新內容加在現有內容下方，每次寫入前都會備份。

- 沒提到畫圖的訊息直接放行，多花約 0.04 秒。提到畫圖但不是要畫的訊息，會多等幾秒再交給主 AI。
- 需要看前面對話、甘特圖和時間軸等其他圖種，或小模型畫不完整時，會自動交給主 AI。
- 畫完會列出它理解的內容，請看一下有沒有漏掉步驟。下一則訊息會讓主 AI 知道剛畫了什麼。
- 第一次畫圖時會啟動一個只在本機執行的常駐程式，閒置 30 分鐘自動關閉。
- ER 圖的鴉爪符號不區分「剛好一個」和「零或一個」，請看線上的 `1` 和 `0..1`。
- 想換小模型，設定環境變數 `OBSIDIAN_EXCALIDRAW_MODEL`（例如 `haiku`）。

## 更新或移除

```bash
npx skills update obsidian-excalidraw
npx skills remove obsidian-excalidraw
```

---

<details>
<summary><strong>English</strong></summary>

Turns requirements, processes, architectures, data models, and plans into hand-drawn Excalidraw diagrams inside Obsidian (`.excalidraw.md`) — flowcharts, swimlanes, layered architecture, all 14 UML types, BPMN, C4, data flow, threat models, ER, authorization matrices, decision tables, user journeys, mind maps, test pyramids, wireframes, storyboards, timelines, tables — with automatic layout, a real Excalidraw render to check the result, and safe edits that keep whatever you drew by hand.

Part of [softaverse/skills](../../README.md).

### Install

Install just this skill with the [`skills` CLI](https://github.com/vercel-labs/skills) (needs Node.js 18+):

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill obsidian-excalidraw -g -a claude-code

# For the current project only
npx skills add softaverse/skills --skill obsidian-excalidraw -a claude-code
```

Swap `claude-code` for another agent (`cursor`, `codex`, …), repeat `-a` for several, or leave `-a` out to pick interactively.

<details>
<summary>Manual install (without npx)</summary>

Copy this folder into your agent's skills directory — for Claude Code, `~/.claude/skills/` (all projects) or `.claude/skills/` (one project):

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/obsidian-excalidraw ~/.claude/skills/
```

</details>

### Requirements

- **Node.js 18+** and npm.
- **Google Chrome** (used to render a preview). Without Chrome, install Playwright's Chromium instead — see below.
- [Obsidian](https://obsidian.md) with the **Excalidraw** community plugin to open the drawings.

#### One-time setup

The helper scripts need their npm packages. The agent runs this on first use, but you can do it yourself right after installing:

```bash
# Global install (use .claude/skills/obsidian-excalidraw for a project install)
cd ~/.claude/skills/obsidian-excalidraw
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install

# Only if Google Chrome is not installed
npx playwright install chromium
```

### Usage

Ask in plain words — the agent loads the skill when your request matches it:

- “Draw this deployment architecture in Excalidraw.”
- “畫成圖：把這個註冊流程畫到 excalidraw”
- “Add a cache layer to `system.excalidraw.md`.”
- “Draw `schema.prisma` as an ER diagram.”

In Claude Code you can also call it directly with `/obsidian-excalidraw`.

### Mark changes on the drawing

Select what should change in Obsidian, write the change next to it, then tell the agent 「照標注改」 ("apply my marks"). It changes only those places and leaves the rest the way you arranged it.

**Install once** per vault:

```bash
node ~/.claude/skills/obsidian-excalidraw/scripts/install-marker.js "<vault folder>"
```

This puts the script 「標注修改」 into the Excalidraw plugin's script folder. Then search for 「標注修改」 under Settings → Hotkeys in Obsidian and give it a hotkey; restart Obsidian if it is not listed.

**Each time**:

1. Select one or more elements (shapes, arrows, text, or everything).
2. Press the hotkey and write the change, e.g. "remove this step", "add a review after this", "retry 3 times on failure". A dashed ring and a numbered note appear, and the drawing is saved.
3. Tell the agent 「照標注改」. The drawing can stay open; it updates by itself.

- You can edit the note's text on the drawing, or delete the whole mark.
- Finished marks are removed; ones that could not be done stay, and the agent says why. Every write makes a backup first.
- In sequence diagrams and tables only text and style can change; anything else means redrawing that part.
- Marks are optional: "add a review step before payment" works too.

**With the hook below installed, marks do not go through the main conversation and take about 2,000 tokens.** Local code turns only the marked diagram into a few lines of text, a small model decides what to change, and local code does layout, checks and writing. Write the notes any way you like, in any language: "make it stand out", "merge these two into Storage", "smaller, not important".

- Haiku goes first. When its answer makes no sense or the result would overlap, only those notes go to Sonnet. The main model gets what neither could do.
- When a note does not say what to change, you get a question back: rewrite the note and say 「照標注改」 again.
- You can add conditions: 「照標注改，但第二個先不要」 ("apply my marks, but not the second one yet").
- These changes are not checked against a preview image, only by code for overlaps, crossings and loose arrows. The result lists what was changed and a restore command.
- To use other models, set `OBSIDIAN_EXCALIDRAW_MARK_MODELS` (default `haiku,sonnet`, tried in order).

### Fast drawing (optional, Claude Code only)

With the hook installed, drawing requests in plain language are turned into a draft by local code plus one small-model (Sonnet) call. For a process with decisions, a sequence or a state diagram, the main model first asks you the questions that would change the drawing, then draws; everything else is drawn right away without the main model. macOS and Linux.

Add this under `hooks` in `~/.claude/settings.json` (if you already have `UserPromptSubmit`, add the inner object to its array):

```json
"UserPromptSubmit": [
  {
    "hooks": [
      {
        "type": "command",
        "command": "node \"$HOME/.claude/skills/obsidian-excalidraw/scripts/hook.js\"",
        "timeout": 70
      }
    ]
  }
]
```

| You can say (in Chinese) | What happens |
|---|---|
| 「`/path/drawing.excalidraw.md` 幫我畫登入流程，密碼錯三次就鎖定帳號」 (draw the login flow…) | A process with decisions: the main model asks everything in one go (up to 4 questions), then draws |
| The same with 「直接畫」 or 「不用問」 (just draw it) | No questions: the small model reads it, local code draws it, usually 3–6 s |
| 「把 `schema.prisma` 畫成圖」 (draw this file) | Local code reads the file, no AI. Also `.sql` and `docker-compose.yml`, with a legend and warnings (such as a missing `depends_on`) |
| 「幫我畫循序圖／狀態圖，…」 (sequence / state diagram) | The main model asks about failures, timeouts and retries first, then draws; 「直接畫」 skips that |
| 「畫類別圖／物件圖／設定檔圖／ER 圖，…」 (class / object / profile / ER) | Drawn right away, usually 3–5 s |
| 「把 `src/order` 畫成類別圖」 (class diagram of a folder) | Local code reads the TypeScript classes, interfaces and enums, no AI, up to 25 per drawing |
| 「把 `.github/workflows/ci.yml` 畫成圖」 (draw this workflow) | Local code reads the GitHub Actions workflow: triggers, jobs, steps, `needs` order, matrix, conditions and environments, no AI. One file at a time |
| 「畫使用案例圖／活動圖／元件圖／部署圖／套件圖／複合結構圖／通訊圖／互動概觀圖，…」 (use case / activity / component / deployment / package / composite structure / communication / interaction overview) | Drawn right away with their own UML symbols, usually 3–5 s. Activity and interaction overview diagrams with decisions ask first |
| 「畫 C4 圖／資料流圖／威脅模型／信任邊界圖，…」 (C4 / data flow / threat model / trust boundary) | Drawn right away, numbered, with a list of missing data names, protocols, authentication and mitigations |
| 「畫權限矩陣／決策表／測試覆蓋圖／使用者旅程圖，…」 (authorization matrix / decision table / test coverage / user journey) | Drawn right away as a coloured table, with the gaps listed (such as combinations no decision rule covers) |
| 「畫泳道圖／BPMN，…」 (swimlane / BPMN) | One lane per role or organisation, hand-offs in another colour. With decisions the main model asks first; 「直接畫」 skips that |
| 「畫心智圖／測試金字塔，…」 (mind map / test pyramid) | Drawn right away. The pyramid gets its shares, and a warning when it is upside down or a layer is missing |
| 「畫 timing diagram／定時圖，…」 (UML timing diagram) | Time axis to scale, exceeded limits in red. 「時序圖」 gives a sequence diagram |
| 「畫線框圖／故事板，…」 (wireframe / storyboard) | Drawn right away. Meant for discussing layout and order, not as a finished design; people are stick figures |
| 「幫我畫客人訂便當，店家做好後外送」 (no type named) | The main model asks which kind you want and suggests a few; with 「直接畫」 you get a flowchart |
| 「剛才那張圖，結帳付款改成線上付款」 (rename a label) | Changes the text in the drawing |
| 「照標注改」 (apply my marks) | A small model decides, local code changes and checks, usually 3–10 s; the main model only gets what that could not do |

Mention the drawing's path once per conversation; later requests reuse it. New content goes below what is already there, and every write makes a backup first.

- The trigger words are Chinese (畫, 架構圖, …) or an `.excalidraw.md` path. Other messages pass straight through and cost about 0.04 s. Messages that mention drawing without asking for one wait a few seconds before they reach the main model.
- Requests that need earlier conversation, other types such as Gantt charts and timelines, and anything the small model cannot complete go to the main model automatically.
- The result lists how the request was understood; check that no step is missing. The main model learns what was drawn with your next message.
- The first drawing starts a local background process that exits after 30 idle minutes.
- Crow's feet in ER diagrams do not distinguish “exactly one” from “zero or one”; read the `1` and `0..1` on the line.
- To use another small model, set `OBSIDIAN_EXCALIDRAW_MODEL` (for example `haiku`).

### Update or remove

```bash
npx skills update obsidian-excalidraw
npx skills remove obsidian-excalidraw
```

</details>
