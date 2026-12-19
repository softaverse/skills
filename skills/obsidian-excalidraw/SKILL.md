---
name: obsidian-excalidraw
description: Turn requirements, processes, system architecture, data models, interactions, state changes, plans or any structured idea into a hand-drawn Excalidraw diagram inside Obsidian (.excalidraw.md) — flowcharts, swimlanes, layered architecture, UML, C4, data flow, threat models, ER diagrams, authorization matrices, decision tables, user journeys, BPMN, mind maps, timing diagrams, test pyramids, wireframes, storyboards, timelines, tables — with automatic layout, a real Excalidraw render to check the result, and safe edits that preserve whatever the user drew themselves. Use it whenever the user wants something visualised in Obsidian/Excalidraw, wants a new .excalidraw.md drawing, or wants an existing Excalidraw drawing extended, corrected or restyled, also from change notes the user left on it — including casual asks like「畫成圖」「畫到 excalidraw」「把這個流程／架構畫出來」「補一張圖」「圖上改成…」「照標注改」「照我標的改」. Not for Mermaid code blocks in plain markdown notes (use draw-mermaid-diagrams-for-obsidian for that).
---

# Obsidian Excalidraw

You decide **what** to draw; scripts do layout, checks, backup and file format. Never hand-edit the compressed
JSON. Reply in the user's language. `<skill-dir>` = the folder holding this file.
First run only: `cd <skill-dir> && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install`.

## Fast path — flowcharts, architecture, UML, swimlane, BPMN, ER, C4, data flow, threat model, matrices, mind map, test pyramid, wireframe, storyboard

One command, no work files, no preview:

```bash
node <skill-dir>/scripts/draw.js "<file.excalidraw.md>" <<'D'
AUTO 線上下單
後端 { 訂單服務, 付款成功？, 訂單資料庫:db }
使用者:actor > 訂單服務 > 付款成功？ >|是| 出貨:success
付款成功？ >|否| 使用者
訂單服務 > 訂單資料庫
D
```

- This syntax is for you, never ask the user to write it.
- Line 1: `AUTO` (or `LR` / `TB`) + title. `A > B > C` chains; `A > B, C` fans out; `>|label|` labels the arrow;
  `~>` or `~>|label|` is dashed (async, connection). `# text` adds a legend line, `#! text` a risk note.
- `name { … }` is a group and nests. Ending in ？ makes a decision. `:style` sets the look
  (`actor ui service db queue ext start end success warn`); without it, starts and ends become ellipses,
  failures red, final successes green, cache steps orange, database steps teal. `\n` breaks a line.
- Mermaid `flowchart`, `erDiagram`, `sequenceDiagram`, `classDiagram` and `stateDiagram-v2` text works as is; use it
  for those types. Line 2 `title …` names the drawing; `# text` / `#! text` add legend and risk lines here too.
  Activation bars, the relation legend and red error replies are added for you.
- Object diagram: `objectDiagram`, then `object o1 : Order {` / `total = 980` / `}`; relations as in `classDiagram`.
- Profile diagram: `profileDiagram`, classes marked `<<metaclass>>` / `<<stereotype>>`, `Class <|-- Entity`.
- **Use case, activity, component, deployment, package, composite structure, communication, interaction overview, C4,
  data flow, threat model, trust boundary, authorization matrix, decision table, test coverage map, user journey, swimlane, BPMN, mind map, timing diagram, test pyramid, wireframe, storyboard**: read
  `references/typed-diagrams.md` for the first line and one example of each. Never draw these as a plain flowchart.
- ER: first line `er LR title`, then `orders(id PK, user_id FK>users.id, total int)` — FKs become crow's feet.
- **The source already exists? Do not retype it**: `draw.js "<file>" schema.sql` (or `.prisma`,
  `docker-compose.yml`, a GitHub Actions workflow `.yml`, a `.ts` file or a folder of them → class diagram, up to 25 classes).
- Rename a label: `draw.js "<file>" --edit "old" "new"`.

A missing file is created; otherwise the drawing goes below what is there. The result is one line. `checks clean`
→ done, report it. `注意：…` lists overlaps, crossings or detached arrows → restore with the printed command,
change direction or split the drawing, and run again. Preview only if the user asks or a warning stays:
`node <skill-dir>/scripts/preview.js "<file>" --out <scratch>/p.png --all`, then read the PNG.

**The user did not say what kind of picture** (no type, no 流程／架構／步驟)? Ask first with AskUserQuestion: the 2–4 types that fit best,
recommended first, each with what they would see. Skip with 「直接畫」 (then a flowchart). 時序圖 means a sequence diagram; the UML timing diagram
is 「timing diagram」「定時圖」「時間圖」.

**Before drawing a process, swimlane, BPMN or activity with decisions, a sequence or a state machine**, look for gaps that would change the picture: what happens on failure or
timeout, retry limits, two things happening at once, where each branch ends. Ask them in one go (AskUserQuestion, at
most 4, concrete options, recommended first, say what each adds to the drawing), then draw with the answers. Skip
this when there is no real gap or the user says 「直接畫」/「不用問」. Keep the user's own wording and every step. Over ~20 nodes, split into several
drawings. Report in one or two sentences, including anything you assumed.

## Changing an existing drawing — 「照標注改」「照我標的改」, or adding, removing, moving, merging steps

The user can mark elements in Obsidian and write on the drawing what should change. Read `references/revise.md` and
follow it: `quick.js` hands the marks to a small model and writes the result for about 2k tokens; only what is left needs you, with
`revise.js`, which changes only those places. Preview only where `revise.md` says so.

## Everything else

Read `references/spec-workflow.md` for layered bands, timelines, value tables,
and notes.
