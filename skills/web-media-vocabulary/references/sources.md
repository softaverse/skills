# Sources and Licenses (素材來源與授權)

This skill only takes **free, commercially usable** media. The license whitelist lives in
`scripts/sources.py`; it filters once at search time and checks again before download.
Anything outside the whitelist never appears and can't be downloaded.

## Whitelist

| Source | Included | Attribution on the site? | How it's used |
|---|---|---|---|
| Pexels | everything (Pexels License) | not required (keep a CREDITS record anyway) | downloaded into the project |
| Unsplash | everything except paid Unsplash+ | **yes**: the license doesn't need it, but the API terms require crediting the photographer and Unsplash where shown | **CDN links**, not downloaded |
| Pixabay | everything (Pixabay Content License) | not required | downloaded into the project |
| Openverse | only CC0, Public Domain Mark, CC BY | CC BY needs attribution | downloaded into the project |
| Iconify | only sets under MIT, ISC, Apache-2.0, BSD-3-Clause, Unlicense, OFL-1.1, CC0, CC BY | CC BY sets need attribution | SVGs downloaded |

**Always excluded**:
- NC (non-commercial): can't be used commercially.
- ND (no derivatives): a website almost always crops, recolours, or compresses.
- SA (share-alike): derivatives must be released under the same license, which a website can't do.
- GPL and MPL icon sets: copyleft terms that don't suit dropping into a website.
- Paid or mixed-license libraries: Freepik, Shutterstock, Adobe Stock, Unsplash+, iStock. Their free tiers often require attribution or carry extra limits, and mixed with paid items they are easy to misuse.
- Wikimedia Commons: largely CC BY-SA; not included in the first version.

## What "commercially usable" doesn't cover

Stock licenses deal with **copyright**. These are separate rights the license doesn't
guarantee:

| Risk | Explanation | How the skill handles it |
|---|---|---|
| Portrait rights | Most stock doesn't guarantee a model release. Recognisable people used to "imply endorsement", "pose as clients or staff", or on "sensitive topics (illness, debt, crime)" are risky | Photos whose description mentions people get ⚠️ 可能含人像 ("may contain people") on the board (not illustrations) |
| Trademarks | Logos, product designs, and signs in the frame belong to others | Brand keywords get ⚠️ 可能含商標 ("may contain trademarks") |
| Resale as-is | Selling the media unchanged as a product (wallpapers, prints, templates, asset packs) | Covered in SKILL.md's rules |
| Misleading use | Stock people presented as "our team" or "client testimonials" | Never allowed; see `slots.md` |

⚠️ flags are guesses from keywords, not recognition results: no flag doesn't mean no
people or trademarks. Look at every pick with your own eyes.

## Per source

### Pexels
- Content: photos and videos. The main source for background video.
- Key: `PEXELS_API_KEY`, free at https://www.pexels.com/api/. As of October 2026 Pexels had paused new API sign-ups; without a key, photos come from Unsplash and Pixabay and background video from Pixabay alone.
- Rate limits: by default 200 requests/hour and 20,000/month (check the official page at sign-up).
- License: Pexels License — commercial use, no attribution; no resale as-is, no implying endorsement by people shown. https://www.pexels.com/license/
- API terms: show a Pexels link and credit photographers where possible. The board does; the website itself isn't required to.
- Size: originals can be downloaded; `fetch.py` uses the Pexels CDN to resize to the slot width (`?w=`) instead of downloading 6000 px originals.
- Colour filter: colour names or hex (`--color "#e8d5c4"`), so you can search by brand colour directly.

### Unsplash
- Content: photos. The highest overall quality, the most "photographic work" feel.
- Key: `UNSPLASH_ACCESS_KEY`; create an application at https://unsplash.com/developers and use its Access Key.
- Rate limits: 50/hour in Demo mode; 5,000/hour once approved for Production.
- License: Unsplash License — commercial use, no attribution. https://unsplash.com/license
- **API terms (important)**:
  1. You must use the hotlinked image URLs the API returns (`photo.urls`), so `fetch.py` doesn't download; it generates an `<img srcset>` snippet. Bonus: Unsplash's CDN resizes by width and converts to WebP/AVIF automatically.
  2. When the user picks an image, `download_location` must be called; `fetch.py` does this automatically.
  3. Where shown, credit the photographer and Unsplash with links back to their pages (links carry `utm_source`). `fetch.py` prints the attribution text.
- Excluded: paid Unsplash+ images where `premium` or `plus` is true.

### Pixabay
- Content: photos, illustrations, vectors, videos. The main illustration source.
- Key: `PIXABAY_API_KEY`, shown at https://pixabay.com/api/docs/ once signed in.
- Rate limits: 100 requests per 60 seconds. They require search results to be **cached for 24 hours**: don't repeat identical searches; the session file is the cache.
- License: Pixabay Content License — commercial use, no attribution; no resale as-is, no misleading or illegal use; recognisable people or brands may need separate consent. https://pixabay.com/service/license-summary/
- API terms: search results must show they come from Pixabay (the board does); **no permanent hotlinking** — download to your own server (`fetch.py` does).
- Size limits: a standard account gets at most 1280 px via the API; originals and vector SVGs need full API access or a manual download from the site. When a hero needs 1920 px or more, the board marks "download capped at 1280 px".
- Image URLs expire after 24 hours; `fetch.py` looks the id up again before downloading.

### Openverse
- Content: CC-licensed images aggregated from Flickr, museums, and more. Large and uneven in quality; good for specific subjects (history, science, nature).
- Key: none. Anonymous use has stricter rate limits; bursts of queries get blocked.
- License: varies per image; only CC0, PDM, and CC BY are taken. CC BY always needs attribution; the API returns the attribution text and `fetch.py` copies it.
- Note: originals live on the source sites and occasionally disappear; not every image has width and height.

### Iconify
- Content: SVGs from 200+ open-source icon sets.
- Key: none.
- License: varies per set, filtered by SPDX code; see `icons.md`.
- Sets in the "Archive / Unmaintained" category are excluded.

## Without keys

`search.py` skips sources without a key and writes `skipped: set PEXELS_API_KEY` in its
output. When you see it, tell the user which source wasn't used, where to sign up, and
that it takes a few minutes. Openverse and Iconify alone still work, but photo volume and
quality drop a lot.

Keys go in the shell profile (e.g. `~/.zshrc`):

```bash
export PEXELS_API_KEY="..."
export UNSPLASH_ACCESS_KEY="..."
export PIXABAY_API_KEY="..."
```

Never write keys into project files or commit them. Placeholder values such as `...` or
`your-key` are treated as no key.

After editing `~/.zshrc`, shells that are already open can't see the new value; open a new
terminal or run the script via `zsh -ic 'python3 …'`.
