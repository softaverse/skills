# Icons (圖示)

Icons come from Iconify: 200+ open-source icon sets, no key needed, SVGs downloadable
directly. You are choosing **a whole set**, not individual icons: a site's icons should
come from one set so stroke weight, corner radius, and visual weight stay consistent.

`search.py --slot icons` searches every concept the site needs at once. Each row on the
board is one icon set, showing how it draws those concepts and which ones it lacks.

Each style below lists only a few representative sets. All 199 commercially usable sets
are in `catalog/icon-sets.md`: each has a Chinese description, matching style ids, count,
license, grid, and the variants usable with `--variant`. When the user wants more options,
asks "is there one in style X?" or "can set Y be used commercially?", search that catalog
(e.g. for `iconduo` or `像素`) and put the prefixes you find into `--prefixes`. To refresh
the catalog, run `python3 <skill-dir>/scripts/sync_icon_sets.py` (it reads slowly to avoid
Iconify rate limits, taking a few minutes). The Chinese descriptions live in
`catalog/translations.json`; newly appearing sets are listed at the end, waiting for you
to add a description.

## Search tips

- Put the concepts the site will actually use in `--q`, comma-separated: `"home, user, settings, chart, mail, lock"`.
- Sets name the same thing differently; write synonyms with `|`: `home|house`, `settings|gear|cog`, `mail|envelope`, `delete|trash`, `search|magnifying-glass`.
- `--prefixes` limits which sets to compare (the "Sets" field below); without it everything is searched and results get noisy.
- `--variant` picks a variant within a set: `base` = the default with no suffix; `fill`, `filled`, `solid`, `duotone`, `bold`, `light`, `thin`, `linear`… depending on the set (see below).

Licenses are filtered at search time: only MIT, ISC, Apache-2.0, BSD, Unlicense, OFL,
CC0, and CC BY (attribution required) remain. GPL, MPL, CC BY-SA, and CC BY-NC sets
never appear.

## Icon styles

- **線性圖示 (Outline Icons)** `iconline` — Stroked icons of uniform weight.
  - Feel: light, modern, clean
  - Fits: SaaS, tools, content-heavy interfaces — the most versatile
  - Pairs: highkey, minimal, swiss
  - Sets: `lucide` (ISC), `tabler` (MIT), `iconoir` (MIT), `hugeicons` (MIT), `ph` (MIT, Phosphor), `solar`'s `linear` (CC BY 4.0, attribution required)
  - Filter: `--prefixes lucide tabler iconoir ph --variant base`
  - Watch: Lucide and Tabler are large and stylistically steady — the safest starting point
- **面性圖示 (Filled Icons)** `iconfill` — Solid filled icons.
  - Feel: definite, weighty, easy to recognise
  - Fits: bottom navigation bars, mobile, small icons, children and mass-market services
  - Pairs: flat, colorblock
  - Sets: `ph`'s `fill`, `tabler`'s `filled`, `heroicons`'s `solid`, `ri`'s `fill` (Apache), `mdi` (Apache, solid by default)
  - Filter: `--prefixes ph --variant fill` (compare one suffix at a time)
  - Watch: a common pattern is "outline when unselected, filled when selected"; then pick a set that has both (Phosphor, Tabler, Heroicons, Remix)
- **雙色圖示 (Duotone Icons)** `iconduo` — Icons with a main colour plus a tint layer.
  - Feel: friendly, rich, layered
  - Fits: feature sections, marketing pages, dashboards
  - Pairs: iconline, pastelphoto
  - Sets: `ph`'s `duotone` (MIT), `solar`'s `bold-duotone` (CC BY 4.0, attribution required)
  - Filter: `--prefixes ph solar --variant duotone`
  - Watch: the tint layer uses `currentColor` with opacity, following the text colour; two custom colours mean editing the SVG
- **3D 圖示 (3D Icons)** `icon3d` — Icons with lighting and depth, common on landing pages.
  - Feel: lively, novel, eye-catching
  - Fits: marketing feature sections, empty states, onboarding
  - Pairs: render3d, clay, pastelphoto
  - Sets: Iconify has no true 3D icons; the closest are `fluent-color` (MIT, soft gradients) and `withicons-skeuo` (MIT, skeuomorphic lighting)
  - No-API source (link only): 3dicons https://3dicons.co (CC0, commercial use, no attribution; the official site is the authority)
  - Watch: 3D icons are usually PNGs, much larger than SVGs; don't put many on one page
- **表情符號風 (Emoji Style)** `emoji` — Emoji used as icons or visual accents.
  - Feel: friendly, relaxed, characterful
  - Fits: communities, internal tools, Notion-style sites
  - Pairs: doodle, minimal
  - Sets: `fluent-emoji-flat` (MIT), `noto` (Apache), `twemoji` (CC BY 4.0, attribution required)
  - Filter: `--prefixes fluent-emoji-flat noto`
  - Watch: typed emoji characters look different on every OS; downloading SVGs keeps them consistent. OpenMoji is CC BY-SA and excluded
- **手繪圖示 (Hand-drawn Icons)** `iconhand` — Icons with irregular, brush-like strokes.
  - Feel: friendly, handmade, warm
  - Fits: education, children, creators, handmade brands
  - Pairs: doodle, papertex, film
  - Sets: `doodle-icons` (MIT), `streamline-freehand` (CC BY 4.0, attribution required)
  - Filter: `--prefixes doodle-icons streamline-freehand`
  - Watch: hand-drawn sets are usually small; check every needed concept exists first
- **漸層圖示 (Gradient Icons)** `icongrad` — Icons filled with gradients.
  - Feel: techy, energetic, modern
  - Fits: tech start-ups, app intro pages
  - Pairs: gtext, aurora
  - Sets: no ready-made gradient sets; use any `iconline` or `iconfill` set and fill it with a gradient through a CSS mask on the site
  - Watch: the CSS is `background: linear-gradient(…); mask: url(icon.svg) center/contain no-repeat;`
- **像素圖示 (Pixel Icons)** `iconpixel` — Retro icons drawn on a pixel grid.
  - Feel: retro, gamey, playful
  - Fits: games, developer tools, retro sites
  - Pairs: pixel, y2k, terminal
  - Sets: `pixelarticons` (MIT), `streamline-pixel` (CC BY 4.0, attribution required)
  - Filter: `--prefixes pixelarticons streamline-pixel`
  - Watch: display at whole multiples of 24 px or the pixels blur

## Brand logos

When integration lists, "Sign in with Google", or social links need other companies'
logos, use `simple-icons` (CC0, monochrome) or `logos` (CC0, colour).

- The files are CC0, but **the logo itself is the other company's trademark**: use it only to refer to that brand (e.g. "Slack integration supported"), follow their brand guidelines, and never alter the shape.
- **Never** use them for a "clients / as seen in" logo wall unless they really are clients and have agreed.

## Usage rules

- One site uses **one** icon set (brand logos aside). For a missing concept, look for an alternative name in the same set before borrowing from another.
- Downloaded SVGs use `currentColor`, following the text colour; size them with CSS.
- MIT, ISC, Apache: no attribution needed on the site; `CREDITS.md` keeps the license link. CC BY: attribution must appear on the site (`fetch.py` prints the text).
