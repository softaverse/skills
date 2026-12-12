---
name: yt-download
description: Download YouTube videos or Shorts locally with yt-dlp (best quality merged to mp4, optional subtitles, audio only, or a whole playlist), and on failure work out whether yt-dlp needs updating or the browser's login cookies are needed. Can also extract keyframes for studying a video's visual style. Use when the user pastes a youtube.com / youtu.be / shorts link and wants to download it, save it as mp4, keep it for reference, grab subtitles, or get just the audio — 「下載」「抓下來」「存成 mp4」「拿來參考」「抓字幕」「只要音檔」 — even without mentioning yt-dlp; also for questions like "can this video be downloaded?" / 「這支影片能下載嗎」.
---

# YouTube Download

Download with the bundled script. Don't assemble yt-dlp flags each time: the script
already handles quality selection, merging to mp4, file names, skipping videos that are
already downloaded, and how to retry on failure.

The scripts live in this skill's `scripts/` folder. Build the path from the base
directory given when the skill loads; don't hard-code `~/.claude/skills/...`, because the
skill may be installed or symlinked somewhere else:

```bash
D="<this skill's base directory>/scripts"
S="$D/yt-download.sh"
```

## Flow

1. **Confirm the intent.** If the user only asks whether it can be downloaded, say yes
   and where it would go, then download. If they clearly want it downloaded, just do it.
2. **Dry run first** (fast, downloads nothing) to check the links work and see titles
   and lengths:
   ```bash
   $S --dry-run URL1 URL2 ...
   ```
3. **Download.** Default destination is `~/Downloads/yt-ref/`; add `-o` if the user names
   a folder:
   ```bash
   $S URL1 URL2 ...                    # video, mp4
   $S --subs URL ...                   # plus .srt subtitles (Chinese + English, incl. auto-captions)
   $S --audio URL ...                  # audio only, m4a
   $S -o ~/Movies/ref --playlist URL   # a whole playlist
   ```
   The script prints one `SAVED <path>` line per finished file. List those paths when
   you report back.
4. **On failure, retry once as the script's `HINT` says:**
   - `HINT login needed` → add `--cookies chrome` (or whichever browser the user is
     signed in to YouTube with). macOS may show a Keychain permission prompt; tell the
     user to expect it.
   - `HINT yt-dlp is probably outdated` → add `--update`. It detects whether yt-dlp was
     installed with pip, pipx, brew, or as a standalone binary and updates it that way.
   - `HINT JS challenge solver missing` → **can appear even when the download
     succeeds.** YouTube's JS challenge wasn't solved, so the best formats may have been
     skipped (e.g. 360p instead of 4K). The fix is installing `yt-dlp[default]`, which
     ships the `yt-dlp-ejs` solver and needs deno or node at runtime. Ask the user first;
     once they agree, run `--update` (with a pip install that is exactly what it does),
     then download again.

   If one retry following the HINT still fails, show the user the error verbatim. Don't
   keep trying random flags.

## Required tools

- `yt-dlp` — if missing, the script prints `MISSING`; ask the user to run
  `brew install yt-dlp`.
- `ffmpeg` — merges video and audio into mp4.

Never install anything without asking the user first.

## Extra arguments

Anything after `--` is passed to yt-dlp unchanged. For example, only one section:

```bash
$S URL -- --download-sections "*0:10-0:40"
```

Or cap the resolution:

```bash
$S URL -- -S "res:1080"
```

## Studying the style: extract keyframes

When the user wants to study a video's visuals, motion, composition, or pacing, or hand
screenshots to someone else (or another AI) to analyse, extract keyframes after the
download:

```bash
python3 -I "$D/keyframes.py" "<video.mp4>" -n 8     # default 8, minimum 5; fewer for short clips
```

The script uses ffmpeg scene scores to find cuts, picks the strongest ones, and in the
0.2–1.5 s after each cut grabs the moment with the least change between frames. So you
get the shot once it has settled, not a blurred whip pan or a fade-in. When there aren't
enough cuts (say, one continuous motion-graphics take), it fills the largest gaps evenly.
The first frame is always the opening (the hook): the steadiest moment in the first 1.5 s.

Output goes to `<title>_keyframes/` next to the video:

- `kNN_<seconds>s.jpg` — one keyframe each, with the timecode in the name for pacing
  analysis. Long edge at most 1920 px, easy to upload.
- `sheet.jpg` — all keyframes side by side, the whole video's structure at a glance.
- `keyframes.txt` — the list of timecodes.

When you report, list each video's `SHEET` and `FRAME` paths, and open `sheet.jpg`
yourself to check there are no black frames or transition leftovers. If there are,
re-run with `--settle 0.6` (wait at least that long after a cut before searching). A
shot that keeps pushing in and never settles will come out blurred; that is the video's
technique, not a bad extraction. A re-run overwrites the previous `kNN_*.jpg`.

Still frames can't show how an animation moves. When the user wants to analyse motion
language or timing, remind them that the original mp4 plus timecodes is what shows how
objects enter and exit and how fast the rhythm is.

## Reminder for the user (say it once, briefly)

YouTube's Terms of Service generally don't allow downloading, and the copyright belongs
to the creator. Using it for research and reference is fine, but don't republish the
original footage. Say this once; don't lecture on every download.
