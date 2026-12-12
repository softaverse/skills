# Background Video (背景影片)

Video on websites is almost always a **hero background loop** (`videobg`): muted,
autoplaying, looping forever, with the headline on top. It isn't a video to *watch*;
it's moving atmosphere. The only sources are Pexels and Pixabay
(`search.py --slot herovideo`).

## First decide whether to use video at all

A background video is one of the heaviest assets a site can carry. Ask three things
first:

1. **Does the motion say something?** The video must convey what a photo can't (flow, rhythm, scale). If it's only "cooler", a good photo is usually better.
2. **Is the headline readable?** A moving background grabs more attention than a photo; text almost always needs a dark scrim.
3. **Is a still image on phones acceptable?** Many sites show only the poster on phones to save data and battery.

Count it against the `web-motion-vocabulary` budget: a background video is one
"continuous animation", so no other continuously playing effect on the same screen.

## Video styles

- **慢速空拍 (Slow Aerial Loop)** `aerialloop` — A drone gliding slowly over coasts, forests, or cities.
  - Feel: big-picture, calm, a sense of scale
  - Fits: travel, real estate, sustainability, brand openings
  - Pairs: aerial, landscape
  - Search: `aerial slow`, `drone ocean`, `drone forest`
  - Filter: `--orientation landscape`
  - Watch: full of detail, so it blurs most under compression; don't push the bitrate too low
- **環境氛圍 (Ambient Nature)** `ambient` — Almost still footage: leaves swaying, water rippling, clouds drifting, curtains moving.
  - Feel: quiet, soothing, premium
  - Fits: skincare, wellbeing, luxury, hospitality
  - Pairs: natlight, negspace
  - Search: `leaves wind slow`, `calm water surface`, `curtain wind`
  - Filter: none
  - Watch: **the best kind of background**: little motion, small files, invisible loop seams
- **縮時攝影 (Timelapse)** `timelapse` — City traffic, clouds, or day turning to night, sped up.
  - Feel: rhythm, time, scale, urban
  - Fits: start-ups, logistics, media, tech
  - Pairs: urban, mblur
  - Search: `city timelapse`, `clouds timelapse`, `traffic timelapse night`
  - Filter: none
  - Watch: fast motion means large files after compression; check the loop's start and end join up
- **抽象流體 (Abstract Flow)** `inkflow` — Ink spreading in water, liquids, smoke, light particles.
  - Feel: creative, techy, mysterious
  - Fits: AI, creative studios, tech brands, dark sites
  - Pairs: abstract, lowkey, blurgrad
  - Search: `ink in water`, `abstract liquid`, `smoke black background`, `particles`
  - Filter: `--color` brand colour (may be ignored)
  - Watch: flows on pure black can be layered onto a dark site with CSS `mix-blend-mode: screen`, and the edges disappear
- **光暈漏光 (Light Leak)** `lightleak` — Film light leaks and colourful flares drifting slowly across.
  - Feel: warm, nostalgic, dreamy
  - Fits: photographers, weddings, music, portfolios
  - Pairs: film, goldenhour
  - Search: `light leak`, `lens flare overlay`
  - Filter: none
  - Watch: usually layered over photos (`mix-blend-mode: screen`), not used alone as a background
- **手部工作 (Hands at Work)** `handsvideo` — Close-ups of hands at work: typing, crafting, pouring coffee.
  - Feel: focused, handmade, real
  - Fits: studios, craft, courses, service processes
  - Pairs: hands, shallowdof
  - Search: `hands crafting close up`, `barista pouring coffee slow motion`, `hands typing keyboard`
  - Filter: none
  - Watch: human without faces; pick a single shot with no obvious cuts
- **慢動作 (Slow Motion)** `slowmo` — Splashes, powder, fabric, or hair floating in slow motion.
  - Feel: elegant, sensory, premium
  - Fits: drinks, beauty, fashion, sports
  - Pairs: lowkey, macro
  - Search: `slow motion splash`, `powder explosion slow motion`, `fabric flowing slow motion`
  - Filter: none
  - Watch: slow-motion clips are usually short with obvious loop seams; pick longer ones, or play them back and forth (boomerang)
- **辦公情境 (Office B-roll)** `officebroll` — People in an office walking, discussing, typing.
  - Feel: professional, team, everyday
  - Fits: recruiting, business services
  - Pairs: teamwork, workspace
  - Search: `office people working candid`, `startup office`
  - Filter: none
  - Watch: ⚠️ the heaviest on portrait risk and stock look; never present it as your office or staff. Replace with `handsvideo` or `ambient` whenever you can

## Spec

| Item | Recommendation |
|---|---|
| Length | 6–15 seconds, seamlessly loopable |
| Resolution | 1280–1920 px wide; above 1920 usually just wastes data |
| File size | **≤ 3 MB** (`fetch.py` warns above that) |
| Audio track | remove it (`-an`) |
| Format | MP4 (H.264) always; optionally WebM (VP9) for browsers that support it |
| HTML | `<video autoplay muted loop playsinline poster="…">` — all four attributes are required |
| Poster | always; it's what shows before the video loads, in data-saver mode on phones, and with reduced motion |
| Reduced motion | show only the poster under `prefers-reduced-motion: reduce` |
| Text contrast | dark scrim under text on video, at least 4.5:1 |

## Compression and poster (for whoever builds it)

```bash
# Scale to 1280 wide, 24 fps, drop audio: a web-friendly MP4
ffmpeg -i in.mp4 -an -vf "scale=1280:-2,fps=24" -c:v libx264 -crf 28 -preset slow \
  -pix_fmt yuv420p -movflags +faststart hero.mp4

# WebM for browsers that support it (usually smaller)
ffmpeg -i in.mp4 -an -vf "scale=1280:-2,fps=24" -c:v libvpx-vp9 -crf 38 -b:v 0 hero.webm

# Take the frame at 1 s as the poster
ffmpeg -ss 1 -i in.mp4 -frames:v 1 -q:v 3 hero-poster.jpg
```

Stock clips often run 20–30 seconds. Trim to about 10 seconds first (add
`-ss <start seconds> -t 10` before `-i`, choosing a stretch whose ends join up); file size
usually drops by half or more. Still over 3 MB? Try `-crf 30`, and only then scale to
960 wide. Hand the poster to `optimize-images` to convert it to WebP.
