#!/usr/bin/env bash
# Download YouTube videos / Shorts as mp4 with yt-dlp (best video + best audio, merged by ffmpeg).
#
# Usage: yt-download.sh [options] URL [URL...]
#   -o DIR            output folder (default: ~/Downloads/yt-ref)
#   --subs            also save subtitles (manual + auto) as .srt
#   --langs LIST      subtitle languages (default: zh-Hant,zh-TW,zh-Hans,en)
#   --cookies BROWSER use that browser's YouTube login (chrome, safari, firefox, ...)
#   --audio           audio only (m4a) instead of video
#   --playlist        download the whole playlist when a URL has &list=
#   --update          update yt-dlp first (handles pip and standalone installs)
#   --dry-run         resolve the videos and print titles, download nothing
#   --                pass every remaining argument straight to yt-dlp
#
# Prints one "SAVED <path>" line per finished file. Already-downloaded videos are skipped
# (tracked in <DIR>/.archive.txt).

set -uo pipefail

out="$HOME/Downloads/yt-ref"
subs=0; langs="zh-Hant,zh-TW,zh-Hans,en"; cookies=""; audio=0; playlist=0; update=0; dry=0
urls=(); extra=()

while [ $# -gt 0 ]; do
  case "$1" in
    -o) out="$2"; shift 2 ;;
    --subs) subs=1; shift ;;
    --langs) langs="$2"; shift 2 ;;
    --cookies) cookies="$2"; shift 2 ;;
    --audio) audio=1; shift ;;
    --playlist) playlist=1; shift ;;
    --update) update=1; shift ;;
    --dry-run) dry=1; shift ;;
    --) shift; extra=("$@"); break ;;
    -h|--help) sed -n '2,18p' "$0"; exit 0 ;;
    -*) echo "unknown option: $1" >&2; exit 2 ;;
    *) urls+=("$1"); shift ;;
  esac
done

command -v yt-dlp >/dev/null || { echo "MISSING yt-dlp — install: brew install yt-dlp  (or: pip install -U 'yt-dlp[default]')" >&2; exit 3; }
if [ $audio -eq 0 ] && ! command -v ffmpeg >/dev/null; then
  echo "MISSING ffmpeg — install: brew install ffmpeg (needed to merge video + audio)" >&2; exit 3
fi

if [ $update -eq 1 ]; then
  # `yt-dlp -U` only works for the standalone binary; pip/brew installs refuse and say so.
  if ! yt-dlp -U 2>&1 | tee /dev/stderr | grep -qiE "up to date|updated yt-dlp to"; then
    if brew list yt-dlp >/dev/null 2>&1; then brew upgrade yt-dlp
    elif command -v pipx >/dev/null && pipx list 2>/dev/null | grep -q yt-dlp; then pipx upgrade yt-dlp
    else python3 -m pip install -U "yt-dlp[default]"
    fi
  fi
  echo "yt-dlp $(yt-dlp --version)"
fi

[ ${#urls[@]} -gt 0 ] || { echo "no URL given" >&2; exit 2; }
mkdir -p "$out"

args=(--no-progress --newline -P "$out" --download-archive "$out/.archive.txt"
      -o "%(uploader)s - %(title).80B [%(id)s].%(ext)s")
[ $playlist -eq 1 ] && args+=(--yes-playlist) || args+=(--no-playlist)
if [ $audio -eq 1 ]; then
  args+=(-f "ba[ext=m4a]/ba" -x --audio-format m4a)
else
  args+=(-f "bv*+ba/b" --merge-output-format mp4)
fi
[ $subs -eq 1 ] && args+=(--write-subs --write-auto-subs --sub-langs "$langs" --convert-subs srt)
[ -n "$cookies" ] && args+=(--cookies-from-browser "$cookies")
if [ $dry -eq 1 ]; then
  args+=(--simulate --print "WOULD %(uploader)s - %(title)s [%(id)s] %(duration_string)s %(width)sx%(height)s")
else
  args+=(--print "after_move:SAVED %(filepath)s" --no-simulate)
fi

log="$(mktemp)"
yt-dlp "${args[@]}" "${extra[@]+"${extra[@]}"}" "${urls[@]}" 2> >(tee "$log" >&2)
rc=$?
sleep 0.2

# Even a successful run can silently fall back to low-quality formats when YouTube's JS challenge
# can't be solved (no yt-dlp-ejs solver package / JS runtime).
if grep -qiE "challenge solver script|n challenge solving failed|No supported JavaScript runtime" "$log"; then
  echo "HINT JS challenge solver missing — best formats may be skipped. Fix once: python3 -m pip install -U 'yt-dlp[default]' (adds yt-dlp-ejs; needs deno or node), or retry with --update" >&2
fi
if [ $rc -ne 0 ]; then
  if grep -qiE "not a bot|sign in to confirm|age-restricted|members-only|private video" "$log"; then
    echo "HINT login needed — retry with --cookies chrome (or the browser you're signed in with)" >&2
  elif grep -qiE "requested format is not available|HTTP Error 403|nsig|signature|Unable to extract" "$log"; then
    echo "HINT yt-dlp is probably outdated — retry with --update" >&2
  fi
fi
rm -f "$log"
exit $rc
