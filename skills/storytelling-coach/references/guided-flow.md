# Guided Flow

The full flow turns one real experience into a story the user can tell. It usually spans
several sessions; save state after every answer (`practice-notes.md`).

## Before Stage 1: name the material

When the user describes what happened (often as a feature list or a summary), reflect it
back in 3–5 bullets and say plainly that this is still information, not yet a story:

> 但這些目前都只是「產品功能」，還不是故事。真正精彩的故事，通常藏在你為什麼想做這件事。

Then ask question ① in the same message.

## Stage 1 — Dig the material

Six questions, in this order. Each message: a short heading 「🎯 第 N 題」, the
question, 3–5 options written for this story, 「也可以是其他想法」, and the reminder to
answer casually. Bold the one thing you most want to know.

| # | Purpose | Core question | What a usable answer contains |
|---|---|---|---|
| ① 起點 | Where the story starts | 在這件事之前，你原本是怎麼做的？為什麼會想做？ | The old way, in concrete steps |
| ② 衝突 | The pain, as a scene | 有沒有某一次，讓你覺得「這樣真的很煩」？ | One specific occasion, not "always" |
| ③ 轉折 | How the path changed | 你一開始就想好要這樣做，還是做著做著才變成這樣？ | What they planned vs what happened |
| ④ 意外 | Surprise or decision point | 過程中有沒有出乎意料的發現？最後為什麼這樣選？ | A moment their expectation broke |
| ⑤ 畫面 | The detail people will picture | 最有感的一個具體細節是什麼？以前要怎麼做，現在怎麼做？ | Actions and objects, not adjectives |
| ⑥ 觀點 | What the audience should take away | 這件事有沒有改變你對 X 的看法？ | A belief that changed |

### Writing the options

- Options come from what the user already said, plus common real-life variants. For ②
  they are candidate scenes (「想知道某個專案有沒有正常運作，必須 SSH 進去查」); for ③
  they are two or more different story shapes; for ⑥ they are distinct viewpoints, each
  with one line of explanation.
- At ③, name what each shape does to the story:
  「第一種：你有明確的問題，用 AI 快速做出解法。第二種：你原本只想解決小痛點，最後意外做出一整套系統。」
  Then add 「我想挖的是你真實的過程，而不是先幫你編一個好聽的故事。」
- At ⑥, tell them why it matters: 「這題會決定觀眾最後記住什麼。」

### Follow up, skip, or move on

- **Vague answer** (「就很麻煩」「常常會」): ask once for one specific time — where they
  were, what was on the screen, what they did next. Don't ask a third time; note the gap
  and move on.
- **Already answered**: if an earlier answer covers a later question, say so in one line
  (「你剛剛其實已經講到轉折了：……」) and skip it.
- **Something unexpected and good** (a surprise the user mentions in passing): follow it
  with one question before continuing — it is often the real hook.
- After each answer, reply with one or two lines naming what was useful in it (quote it),
  then the next question. No evaluation beyond that.

## Stage 2 — Retell

When the six answers are in, stop asking and hand the story to the user:

> 現在我們先不繼續問問題。請你試著用 1～2 分鐘，像跟朋友聊天一樣，把前面的內容串起來講一遍。

Offer an order built from their own answers, e.g.

1. 開場：我最近做了一個有趣的東西……
2. 痛點：原本……有多混亂
3. 轉折：本來只是想……
4. 驚喜：結果……
5. 感想：這次讓我……

Add: 「不用背稿，也不要刻意用華麗的詞。」

### Feedback on the retell

Three parts, each with quotes from the retell:

1. **平淡的地方** — where it turns into a report: features listed, conclusions stated
   before the reason, adjectives instead of what happened.
2. **可以加懸念或反差的地方** — information given away too early, a contrast between
   before/after or expected/actual that is there but not set up.
3. **用詞與節奏** — the habit you see most (e.g. 「非常厲害」「超乎預期」「大大提升」,
   long run-on sentences, the point buried in the middle).

Then say which of these is the biggest and pick the matching drill for Stage 3. Save the
retell verbatim as 第一版 and the habits in 總覽.

If the user revises the retell, compare versions: what got better (quote both), what is
still the main issue. Stop revising after two rounds or when the main issue is fixed.

## Stage 3 — Drills

Run drills from `drills.md`, one per message. Default order for a YouTube story:

1. 懸念開場 (the first 15–30 seconds) — always first unless the opening is already strong
2. The drill matching the biggest habit from Stage 2 (usually 形容詞改描述)
3. 一句話記憶點 — the ending

Introduce each drill with what they have already mastered (one line), the one ability
still missing, and why it matters for viewers. After the last drill, write the final
opening, retell and takeaway line to the story file and mark the story done.
