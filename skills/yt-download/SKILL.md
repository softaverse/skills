---
name: yt-download
description: 用 yt-dlp 下載 YouTube 影片／Shorts（最高畫質合成 mp4，可選字幕、純音訊、整個播放清單），失敗時自動判斷是要更新 yt-dlp 還是要用瀏覽器登入狀態。當使用者貼出 youtube.com / youtu.be / shorts 連結並想「下載」、「抓下來」、「存成 mp4」、「拿來參考」、「抓字幕」、「只要音檔」時使用，即使沒有講到 yt-dlp；也適用於「這支影片能下載嗎」這類問句。Download YouTube videos or Shorts locally with yt-dlp.
---

# YouTube 下載

用 bundled script 下載。不要每次重新組 yt-dlp 參數：script 已經處理好畫質選擇、合成 mp4、檔名、跳過已下載的影片，以及失敗時該怎麼重試。

script 放在這個 skill 資料夾的 `scripts/` 底下。用載入 skill 時給的 base directory 組出路徑，不要寫死 `~/.claude/skills/...`，因為 skill 可能從別的位置安裝或 symlink 過來：

```bash
D="<這個 skill 的 base directory>/scripts"
S="$D/yt-download.sh"
```

## 流程

1. **確認用途**。使用者只問「能不能下載」時，先說明可以、要放在哪裡，再下載。已經明確要下載就直接做。
2. **先試跑**（很快，不會下載任何東西），確認連結有效，也先看到標題和長度：
   ```bash
   $S --dry-run URL1 URL2 ...
   ```
3. **下載**。預設存到 `~/Downloads/yt-ref/`，使用者有指定資料夾就加 `-o`：
   ```bash
   $S URL1 URL2 ...                    # 影片 mp4
   $S --subs URL ...                   # 加字幕 .srt（中文 + 英文，含自動字幕）
   $S --audio URL ...                  # 只要音訊 m4a
   $S -o ~/Movies/ref --playlist URL   # 整個播放清單
   ```
   每完成一個檔案，script 會印一行 `SAVED <路徑>`。回報時列出這些路徑。
4. **失敗就依照 script 印的 `HINT` 重試一次**：
   - `HINT login needed` → 加 `--cookies chrome`（或使用者登入 YouTube 用的瀏覽器）。macOS 可能跳出鑰匙圈授權視窗，先告訴使用者會有這個視窗。
   - `HINT yt-dlp is probably outdated` → 加 `--update`。它會判斷 yt-dlp 是用 pip、pipx、brew 還是 standalone 安裝的，再用對應方式更新。

   - `HINT JS challenge solver missing` → **下載成功也可能出現**。代表 YouTube 的 JS 驗證沒破解，最高畫質可能被跳過（例如 4K 只拿到 360p）。修法是裝 `yt-dlp[default]`，它附帶 `yt-dlp-ejs` 破解腳本，執行時需要 deno 或 node。先問使用者，同意後跑 `--update`（pip 安裝時就是做這件事），再重新下載。

   照 HINT 重試一次還是失敗，就把錯誤訊息原文給使用者看，不要一直換參數亂試。

## 需要的工具

- `yt-dlp`：沒裝的話 script 會印 `MISSING`，請使用者執行 `brew install yt-dlp`。
- `ffmpeg`：負責把影像和音訊合成 mp4。

不要擅自幫使用者安裝東西，先問過。

## 其他參數

`--` 後面的參數會原封不動交給 yt-dlp。例如只抓某一段：

```bash
$S URL -- --download-sections "*0:10-0:40"
```

或限制解析度：

```bash
$S URL -- -S "res:1080"
```

## 拿來分析風格：抽關鍵畫面

使用者要研究影片的視覺、動態、構圖、節奏，或要把截圖交給別人（或別的 AI）分析時，下載完接著抽關鍵畫面：

```bash
python3 -I "$D/keyframes.py" "<影片.mp4>" -n 8     # 預設 8 張，最少 5 張；短片會自動減少
```

script 會先用 ffmpeg 的場景分數找出切換點，挑最明顯的幾個切點，再到每個切點後 0.2–1.5 秒內找畫面變化最小的那一刻擷取。這樣拿到的是畫面停穩之後的樣子，不是甩鏡頭或淡入中的模糊畫面。切點不夠時（例如整支是一鏡到底的動態圖像），就在最大的空檔平均補齊。第一張固定是開場（hook），取最初 1.5 秒內最穩的一刻。

輸出到影片旁邊的 `<標題>_keyframes/`：

- `kNN_<秒數>s.jpg`：一張一個關鍵畫面，檔名帶時間碼，分析節奏時用得到。長邊最多 1920px，方便上傳。
- `sheet.jpg`：所有關鍵畫面並排成一張，一眼看完整支的結構。
- `keyframes.txt`：時間碼清單。

回報時，每支影片列出 `SHEET` 和各張 `FRAME` 的路徑，並自己打開 `sheet.jpg` 看一眼，確認沒有抽到黑畫面或轉場殘影。有的話，用 `--settle 0.6` 重抽（切點後至少等這麼久才開始找）。整段一直在推鏡、沒有停下來的鏡頭，抽出來本來就會糊，那是影片的手法，不是抽錯。重抽會覆蓋上一次的 `kNN_*.jpg`。

靜態截圖看不出動畫怎麼動。使用者要分析 Motion Language 或 Timing 時，要提醒他們：原始 mp4 加上時間碼，才看得出物件怎麼進場、退場，節奏快慢。

## 提醒使用者（簡短講一次就好）

YouTube 服務條款原則上不允許下載，影片著作權屬於原作者。拿來研究、參考沒問題，但不要把原片段重新發布。這句話只講一次，不要每次下載都重複說教。
