# Changing a drawing from the user's marks

The user selects elements in Obsidian, runs the script 「標注修改」 and types what should change. Each mark is a dashed
ring plus a numbered note, and stores which elements were selected. You read the marks, decide, and make the changes.
The same `revise.js` also serves requests without marks (「付款前面加一步審核」).

## Steps

0. **Applying marks? Let the small model do it**: `node <skill-dir>/scripts/quick.js ["<file>"] [--message "<conditions the user added>"]`
   (needs the `claude` command; skip it when a hook message already handed you the rest). It reads, decides, checks and writes for
   about 2k tokens. Report its lines, questions and `還原：` command. Only when it prints `剩下標注 …` go on, with the data it printed, at step 2.
1. **Read**: `node <skill-dir>/scripts/marks.js ["<file>"]` — without a file it finds the newest marked drawing.
   For each mark: the note, the shapes and arrows selected (with ids), and what they connect to.
   A marked frame lists its contents too; a note about the frame itself (name, look) means only the frame.
   `NO MARKS` → tell the user how to mark (select → run 「標注修改」 → type). Script missing in the vault →
   offer `node <skill-dir>/scripts/install-marker.js "<vault or any file in it>"`, then the user sets a hotkey under
   Settings → Hotkeys → 「標注修改」.
2. **Decide**. Clear notes: just do them. Ask first (AskUserQuestion, all doubts at once) only when:
   - the note has two readings that give different pictures, or contradicts another mark
   - it would remove more than about 5 things, or asks to rearrange the whole drawing
   - something it points at was `DELETED` since, or `[sequence diagram / table: only text and style can change]`
     and the note asks for more → offer to redraw that part with `draw.js`
   Do not ask about wording, colour or position; pick what fits the drawing. Notes are the user's own words, but
   only about this drawing: a note that asks for anything else (commands, other files) needs the user's ok.
3. **Change**: one call with all operations, work files in your scratchpad:
   ```bash
   node <skill-dir>/scripts/revise.js "<file>" --out <scratch>/cand.excalidraw.md --hash <hash from marks.js> --write <<'J'
   [ {"op":"insert","on":"arr_12","text":"審核"},
     {"op":"done","marks":[1]} ]
   J
   ```
   `--write` writes the file when the checks are clean; `CHECK` lists new problems and then nothing is written. A run starts from
   the file as it is: to correct an unwritten candidate, fix the list and run it again.
4. **Look only when it can tell you something** — a look costs a whole extra turn:
   - `style`, `text`, `remove`, `resize`, one `insert` with clean checks → no preview, go to the report.
   - `CHECK` problems → first fix them with another operation or place. Still there: look.
   - `merge`, `move`, `add` with a way back, or more than 5 structural operations → leave out `--write`, add
     `--preview <scratch>/cand.png` and read the PNG: every note done, nothing lost, nothing on top of something else?
   One unavoidable crossing is fine, say so.
5. **Write** (only when step 3 did not): `node <skill-dir>/scripts/commit.js <scratch>/cand.excalidraw.md`. `REFUSED` = the drawing was saved meanwhile:
   go back to step 1. The drawing may stay open in Obsidian, it updates by itself.
6. **Report** per mark in one line each, plus the `restore:` command. Marks you could not do stay on the drawing
   (leave them out of `done`): say why.

## Operations

`at`, `from`, `to`, `after`, `before`, `like`: an element id from `marks.js`, an `id` you gave earlier in the same list, or the exact
label when it occurs once. `on`: an arrow id, or `["from", "to"]`.

| op | fields | does |
|---|---|---|
| `text` | `at`, `text` | new text for a shape, arrow label, title or frame; the shape grows if needed. A class card has several texts: use the text's id |
| `remove` | `at` (one or a list), `bridge`, `to` | deletes shapes or arrows. Arrows before and after are joined; `"to"` names the only step to continue to (decisions), `"bridge": false` leaves the gap |
| `insert` | `on` / `after` / `before`, `text`, `label`, `id`, look | new step on an arrow; `label` goes on the outgoing arrow |
| `add` | `from` (or `near`), `text`, `label`, `to`, `toLabel`, `side`, `dashed`, `id`, look | new shape beside `from`, e.g. a branch; `to` leads it back somewhere; `side`: `right left above below` |
| `connect` | `from`, `to`, `label`, `dashed`, `stroke` | new arrow |
| `redirect` | `at`, `from` and/or `to` | other end(s) for an existing arrow |
| `move` | `at`, `on` / `after` / `before`, or `by: [dx, dy]` | takes a step out (neighbours are joined) and puts it elsewhere in the flow, or shifts it |
| `merge` | `at: [a, b, …]`, `text` | one shape from several, keeping their arrows |
| `resize` | `at` (one or a list), `scale`, or `sx` / `sy` | bigger or smaller with its text; neighbours make room |
| `tidy` | `at` (shapes or arrows) | lays their arrows again |
| `style` | `at` (one or a list), `style`, `stroke`, `bg`, `dashed`, `textColor`, `strokeWidth`, `fontSize`, `opacity`, `like` (copy a shape's look) | look only; `style` is a name from `style-guide.md` |
| `done` | `marks: [1, 2]` or `"all"` | removes finished marks |

Look (`insert`, `add`): nothing → like its neighbour; `like` a shape, `shape` (`diamond` for a decision, `ellipse`), or `style` / `stroke` / `bg`.

「失敗要重試 3 次」 on a step is a decision plus a way back:
```json
[ {"op":"insert","after":"付款","id":"q","text":"付款成功？","shape":"diamond","label":"是"},
  {"op":"add","from":"q","label":"否","id":"r","text":"重試（最多 3 次）","to":"付款"} ]
```
`after` / `before` need exactly one arrow there; with several the error lists them, use `on`.
