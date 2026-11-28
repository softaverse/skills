---
name: yt-download
description: 用 yt-dlp 下載 YouTube 影片／Shorts（最高畫質合成 mp4，可選字幕、純音訊、整個播放清單），失敗時自動判斷是要更新 yt-dlp 還是要用瀏覽器登入狀態。當使用者貼出 youtube.com / youtu.be / shorts 連結並想「下載」、「抓下來」、「存成 mp4」、「拿來參考」、「抓字幕」、「只要音檔」時使用，即使沒有講到 yt-dlp；也適用於「這支影片能下載嗎」這類問句。Download YouTube videos or Shorts locally with yt-dlp.
---

# YouTube 下載

用 bundled script 下載。不要每次重新組 yt-dlp 參數：script 已經處理好畫質選擇、合成 mp4、檔名、跳過已下載的影片，以及失敗時該怎麼重試。

```bash
S=~/.claude/skills/yt-download/scripts/yt-download.sh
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

## 拿來當剪輯參考時

使用者是在研究別人的剪輯（節奏、字卡、版面）時，可以主動提議做一張縮圖總表，每 2 秒抽一張、6 欄。要先問過再做：

```bash
f="<影片.mp4>"
ffmpeg -v error -i "$f" -vf "fps=1/2,scale=270:-1,tile=6x$(( ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f" | cut -d. -f1) / 2 + 5) / 6 ))" -frames:v 1 "${f%.*}-sheet.jpg"
```

## 提醒使用者（簡短講一次就好）

YouTube 服務條款原則上不允許下載，影片著作權屬於原作者。拿來研究、參考沒問題，但不要把原片段重新發布。這句話只講一次，不要每次下載都重複說教。
