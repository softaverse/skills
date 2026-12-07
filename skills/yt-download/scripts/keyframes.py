#!/usr/bin/env python3
"""Pick the N most telling frames of a video, for someone (or another AI) to analyse its style.

Scene cuts are detected with ffmpeg's scene score on a downscaled copy. Each pick is grabbed at the
steadiest moment 0.2–1.5 s after its cut, so you see the settled layout rather than a whip pan or fade. If the video
has fewer cuts than requested (one continuous motion-graphics shot), the rest are filled evenly across
the gaps. Also writes <stem>_sheet.jpg (all picks side by side) and <stem>_keyframes.txt (timestamps).

usage: python3 -I keyframes.py VIDEO [-n 8] [--min 5] [-o DIR] [--settle 0.4] [--max-height 1920]
"""
import argparse, json, re, subprocess, sys
from pathlib import Path


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def duration(video):
    out = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "json", str(video)])
    return float(json.loads(out.stdout)["format"]["duration"])


def scene_scores(video):
    """[(time, score)] for every frame, computed on a 320px-wide copy (fast, same cuts)."""
    out = run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(video), "-an",
               "-vf", "scale=320:-2,select='gte(scene,0)',metadata=print:file=-", "-f", "null", "-"])
    scores, t = [], None
    for line in out.stdout.splitlines():
        m = re.search(r"pts_time:([\d.]+)", line)
        if m:
            t = float(m.group(1))
        m = re.search(r"lavfi\.scene_score=([\d.]+)", line)
        if m and t is not None:
            scores.append((t, float(m.group(1))))
    return scores


def steadiest(scores, lo, hi, fallback):
    """Time in [lo, hi] where the picture changes least (sum of scene scores over ~5 frames).
    A fixed offset after a cut often lands mid-whip-pan or mid-fade; the calmest moment shows the
    settled layout."""
    window = [i for i, (t, _) in enumerate(scores) if lo <= t <= hi]
    if not window:
        return fallback
    def motion(i):
        return sum(s for _, s in scores[max(0, i - 2):i + 3])
    return scores[min(window, key=motion)][0]


def pick_times(dur, scores, n, settle, threshold=0.12):
    gap = dur / (n * 1.6)                     # keep picks apart so one busy second doesn't eat them all
    cuts = sorted((s for s in scores if s[1] >= threshold and s[0] > 0.3), key=lambda s: -s[1])
    all_cuts = sorted(t for t, s in scores if s >= threshold)
    chosen = [0.0]                            # opening: the hook
    for t, _ in cuts:
        if len(chosen) >= n:
            break
        if all(abs(t - c) >= gap for c in chosen):
            chosen.append(t)
    marks = set(chosen)
    # Fill the largest empty stretches until we have n.
    while len(chosen) < n:
        pts = sorted(chosen) + [dur]
        a, b = max(zip(pts, pts[1:]), key=lambda p: p[1] - p[0])
        chosen.append((a + b) / 2)
    end = max(0.0, dur - 0.15)
    out = []
    for t in sorted(chosen):
        if t in marks:                        # a cut: settle after it, but not past the next cut
            nxt = next((c for c in all_cuts if c > t + 0.05), dur)
            lo, hi = t + min(settle, 0.2), min(t + 1.5, nxt - 0.05, end)
        else:                                 # a filler point: look around it
            lo, hi = max(0.0, t - 0.75), min(t + 0.75, end)
        out.append(min(steadiest(scores, lo, max(lo, hi), min(t + settle, end)), end))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("-n", type=int, default=8)
    ap.add_argument("--min", type=int, default=5)
    ap.add_argument("-o", default=None, help="output dir (default: <video dir>/<stem>_keyframes)")
    ap.add_argument("--settle", type=float, default=0.2, help="earliest look after a cut")
    ap.add_argument("--max-height", type=int, default=1920)
    a = ap.parse_args()

    video = Path(a.video).expanduser().resolve()
    stem = re.sub(r"\s*\[[\w-]{11}\]$", "", video.stem)[:60].strip() or video.stem
    out = Path(a.o).expanduser() if a.o else video.parent / f"{stem}_keyframes"
    out.mkdir(parents=True, exist_ok=True)

    dur = duration(video)
    n = max(a.min, min(a.n, int(dur // 1.5) or 1))
    times = pick_times(dur, scene_scores(video), n, a.settle)

    for old in out.glob("k[0-9][0-9]_*.jpg"):   # a rerun replaces the previous picks
        old.unlink()
    scale = f"scale=-2:'min(ih,{a.max_height})'"
    files = []
    for i, t in enumerate(times, 1):
        f = out / f"k{i:02d}_{t:06.2f}s.jpg"
        run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.3f}", "-i", str(video),
             "-frames:v", "1", "-vf", scale, "-q:v", "2", str(f)])
        if f.exists():
            files.append((t, f))

    sheet = out / "sheet.jpg"
    if files:
        ins = sum((["-i", str(f)] for _, f in files), [])
        fc = "".join(f"[{i}:v]scale=-2:640[v{i}];" for i in range(len(files)))
        fc += "".join(f"[v{i}]" for i in range(len(files))) + f"hstack=inputs={len(files)}"
        run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", fc, "-q:v", "3", str(sheet)]) \
            if len(files) > 1 else run(["cp", str(files[0][1]), str(sheet)])

    (out / "keyframes.txt").write_text(
        f"{video.name}\nduration {dur:.2f}s\n" + "".join(f"{f.name}\t{t:.2f}s\n" for t, f in files))
    for t, f in files:
        print(f"FRAME {t:7.2f}s {f}")
    print(f"SHEET {sheet}")
    return 0 if files else 1


if __name__ == "__main__":
    sys.exit(main())
