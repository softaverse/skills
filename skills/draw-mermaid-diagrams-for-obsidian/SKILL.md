---
name: draw-mermaid-diagrams-for-obsidian
description: Draw diagrams as Mermaid code blocks that render natively in Obsidian notes — flowchart, sequence, class, state, ER, Gantt, user journey, git graph, pie and quadrant charts. Use whenever the user wants to visualise a process, decision, system architecture, data model, API interaction, lifecycle, schedule or priorities inside a markdown or Obsidian note, or mentions Mermaid, even if they do not name the diagram type — including casual asks like「畫流程圖」「畫 Mermaid」「畫成圖放進筆記」「畫循序圖」「畫時序圖」「畫 ER 圖」「畫甘特圖」「畫狀態圖」「用圖表示這個流程」. Also use it to fix a Mermaid block that does not render. Not for Excalidraw drawings or .excalidraw.md files.
---

# Mermaid diagrams for Obsidian

Output a fenced `mermaid` code block. Obsidian renders it without a plugin. Reply in the user's language and keep the
user's own wording in labels.

## Steps

1. Pick the type that fits the intent, unless the user named one.
2. Read only that type's reference file. Do not open the others.
3. Draw it. When the user named a note, put the block there and leave the rest of the note alone; otherwise give the block in the reply.

| What it shows | Type | Reference |
|---|---|---|
| Steps, decisions, system architecture | Flowchart (`flowchart`) | `references/flowchart.md` |
| Who calls whom, in order | Sequence (`sequenceDiagram`) | `references/sequence.md` |
| Classes and their relations | Class (`classDiagram`) | `references/class.md` |
| Lifecycle of one thing | State (`stateDiagram-v2`) | `references/state.md` |
| Tables and keys | ER (`erDiagram`) | `references/er.md` |
| Schedule, phases, dependencies | Gantt (`gantt`) | `references/gantt.md` |
| What a user does and how it feels | User journey (`journey`) | `references/journey.md` |
| Branches and merges | Git graph (`gitGraph`) | `references/git-graph.md` |
| Shares of a whole | Pie (`pie`) | `references/pie.md` |
| Priorities on two axes | Quadrant (`quadrantChart`) | `references/quadrant.md` |

Something the reference does not cover, or another type (mindmap, timeline, sankey, C4): check the official page in
`references/official-sources.md`. Obsidian ships its own Mermaid version, so very new types may not render; say so.

## Rules that keep it rendering

- Put text with spaces, brackets, colons or other symbols in double quotes: `A["Pay (card)"]`. A quote inside is `#quot;`.
- Use short ASCII ids and put the real words in the label: `pay["付款"]`.
- Break a line with `<br>`, not `\n`.
- Never use lowercase `end` as an id or a bare label; it closes a block.
- Label every way out of a decision.
- Notes are narrow: use `TD` for more than about 5 steps in a row, and split anything over about 20 nodes.
- Leave colours to the theme unless the user asks, so that the diagram works in light and dark mode.
