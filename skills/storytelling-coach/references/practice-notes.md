# Practice Notes

All state lives in Markdown notes (Obsidian-friendly) in the folder named by
`STORYTELLING_DIR`. Read state before the first message of a session; write after each
step that changes it. Never invent history that is not in these files.

```
$STORYTELLING_DIR/
├── 總覽.md          # habits, next focus, list of stories
├── 暖身紀錄.md       # one table row per warm-up
└── 故事/
    └── <故事名>.md   # one file per story: state, material, versions
```

Create a missing file or folder from the templates below the first time it is needed.
Story file names: a short 繁體中文 title the user would recognise (「AI 幫我做出伺服器管理工具」);
no slashes or colons.

## Write rules

- **During the flow**, save the user's answer to the story file right after each
  question — summarised to its key facts and quotes, in their words — plus the points
  and distinction from your feedback and any tightened version (labelled 「整理版」 so it
  is never mistaken for their retell). Update 狀態.
- **Retells, openings, endings**: save verbatim, labelled 第一版 / 第二版 …, newest last.
  These are the user's words only; never save your own sample lines as their versions.
- **Habits** go in 總覽 when you see the same one twice. Mark one as improved only when a
  later version shows it fixed, and quote both.
- Append, don't rewrite history. Edit only 狀態, 下次練習重點, and the story list.
- Tell the user in one line what you saved (「已存到 故事/AI 幫我做出伺服器管理工具.md」).
  No confirmation needed for these writes; they are the user's own practice notes.

## 總覽.md

```markdown
# 說故事訓練

## 下次練習重點
- 

## 我的表達習慣
| 習慣 | 例子（原句） | 首次發現 | 狀態 |
|---|---|---|---|
| 愛用形容詞 | 「大大突破認知」 | 2026-11-09 | 練習中 |

## 故事
| 故事 | 狀態 | 最後練習 |
|---|---|---|
| [[AI 幫我做出伺服器管理工具]] | Stage 1 ③ | 2026-11-09 |
```

狀態 values: `Stage 1 ①–⑥`, `Stage 2`, `Stage 3 <drill>`, `完成`.

## 故事/<故事名>.md

```markdown
# AI 幫我做出伺服器管理工具

- 狀態：Stage 1 ③（下一題：轉折）
- 開始：2026-11-09　最後練習：2026-11-09

## 素材
### ① 起點
### ② 衝突
### ③ 轉折
### ④ 意外
### ⑤ 畫面
### ⑥ 觀點

## 串起來講
### 第一版（2026-11-09）
### 回饋重點

## 專項練習
### 懸念開場
### 形容詞改描述
### 一句話記憶點

## 最終版本
- 開場：
- 記憶點：
```

## 暖身紀錄.md

```markdown
# 暖身紀錄

| 日期 | 事件 | 最弱的元素 | 今天記住一件事 |
|---|---|---|---|
```

To find the weakest element trend for the warm-up opening, look at the last five rows.
