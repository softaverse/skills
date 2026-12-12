# Query Recipes (搜尋配方)

Turning a "style" into words a stock library can find.

## Writing keywords

1. **Use English.** Every source has far more English tags; Chinese returns far fewer and less accurate results.
2. **1–2 subject nouns plus 1 word of light or mood — 3–4 words in total.** Unsplash requires every word to match: `minimal desk copy space natural light` finds 1 photo, `minimal desk` finds thousands. `workspace natural light` beats `beautiful modern professional workspace with natural light and plants`; the more words, the less each one weighs.
3. **Write what can be seen, not abstract concepts.** `success`, `innovation`, `teamwork` return handshakes and light bulbs; `hands typing laptop`, `whiteboard sticky notes` return real scenes.
4. **Exclude by choosing other words, not with a minus sign.** Stock APIs don't support `-people`. If you don't want people, search for things without people (`empty office`, `desk setup`), or add `no people` on Unsplash and Pexels, which only partly works.
5. **One direction per search.** To compare directions A and B, search twice with two `--label`s so the board shows two rows.

## What users say → search words

| User says | Search words |
|---|---|
| 辦公室、上班 (office, at work) | `office candid`, `modern office interior` |
| 在家工作 (working from home) | `home office`, `working from home natural light` |
| 開會 (meetings) | `team meeting candid`, `whiteboard discussion` |
| 咖啡廳 (café) | `cafe interior`, `coffee shop natural light` |
| 城市 (city) | `city street`, `urban architecture` |
| 夜景 (night scene) | `city night`, `night skyline` |
| 大自然 (nature) | `nature landscape`, `forest light` |
| 海 (sea) | `ocean calm`, `sea aerial` |
| 天空 (sky) | `clear sky`, `sky clouds minimal` |
| 科技 (technology) | `circuit macro`, `abstract light`, `server room` |
| 健康、運動 (health, exercise) | `running outdoor`, `yoga natural light` |
| 學習、教育 (learning, education) | `studying notebook`, `library interior` |
| 醫療 (healthcare) | `clinic interior bright`, `doctor hands` |
| 金融 (finance) | `architecture glass building`, `calculator desk minimal` |
| 背景、底圖 (background) | `minimal background`, `texture`, `copy space` |

## Per-source parameters

`search.py` converts the shared parameters into each source's form and skips any that a
source doesn't support.

| Shared parameter | Pexels | Unsplash | Pixabay | Openverse |
|---|---|---|---|---|
| `--orientation landscape` | landscape | landscape | horizontal | wide |
| `--orientation portrait` | portrait | portrait | vertical | tall |
| `--orientation square` | square | squarish | (not supported) | square |
| `--color` | name or hex | name | name | (not supported) |
| `--min-width` | filtered after search | filtered after search | native | filtered after search |

**Colour names**

| Source | Supported values |
|---|---|
| Pexels | `red` `orange` `yellow` `green` `turquoise` `blue` `violet` `pink` `brown` `black` `gray` `white`, or any hex (`#ffffff`) |
| Unsplash | `black_and_white` `black` `white` `yellow` `orange` `red` `purple` `magenta` `green` `teal` `blue` |
| Pixabay | `grayscale` `transparent` `red` `orange` `yellow` `green` `turquoise` `blue` `lilac` `pink` `white` `gray` `black` `brown` |

For black and white always write `--color bw`; `search.py` turns it into Unsplash's
`black_and_white` and Pixabay's `grayscale`. Pexels has no black-and-white filter and is
skipped for it.

Common aliases map automatically (`purple` → Pexels `violet`, Pixabay `lilac`; `teal` →
`turquoise`). A colour a source can't map is dropped for that source only; the others
still use it. To target one source, add `--sources`.

## When results are poor

| Problem | Try |
|---|---|
| Too many people | switch to object or environment nouns; add `empty`, `interior`, `detail` |
| Too posed | add `candid`, `documentary`, `natural light` |
| Too saturated or bright | add `muted`, `soft`, `film` |
| Subject dead centre, no room for a headline | add `copy space`, `negative space`; use `--orientation landscape` |
| Too few results | use fewer keywords; drop `--color` and `--min-width` |
| Inconsistent tone across images | lock the colour with `--color`; or accept it and unify in the build (`bw`, `overlay`) |
| Everything looks AI-generated | add `photography`, `35mm`; look at Unsplash instead |

## Keeping a set consistent

- Pick the images for one slot (e.g. three feature cards) from **the same search**.
- On the board, click the author's name to see whether the same photographer has more from the same series. This is the most effective way to keep a set consistent.
- Last resort: unify in the build (all black and white, all with the same brand-colour overlay, all with the same corner radius and ratio).
