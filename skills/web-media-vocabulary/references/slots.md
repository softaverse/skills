# Slots (版位)

Media is found for a place on the page. Settle the place first; ratio, size, whether it
needs empty space, and whether stock may be used at all follow from it.
`search.py --slot <key>` applies the defaults below, and `fetch.py` picks the download
width by slot.

| key | Slot | Kind | Desktop ratio | Phone ratio | Min source width | Download width |
|---|---|---|---|---|---|---|
| `hero` | home key visual (首頁主視覺) | photo | 16:9 | 4:5 | 1920 | 2400 |
| `herovideo` | home background video (首頁背景影片) | video | 16:9 | 9:16 | 1280 | 1920 |
| `banner` | banner / section background (橫幅／區塊背景) | photo | 21:9 | 4:5 | 1920 | 2400 |
| `feature` | feature / section image (功能／區塊配圖) | photo | 4:3 | 4:3 | 1200 | 1600 |
| `card` | card thumbnail (卡片縮圖) | photo | 4:3 | 4:3 | 800 | 1000 |
| `cover` | article cover (文章封面) | photo | 16:9 | 16:9 | 1200 | 1600 |
| `og` | social share image (社群分享圖) | photo | 1200:630 | same | 1200 | 1200 |
| `avatar` | avatar / team (頭像／團隊) | photo | 1:1 | 1:1 | 400 | 600 |
| `texture` | background texture (背景紋理) | photo | 1:1 | 1:1 | 1600 | 1600 |
| `illustration` | illustration (插畫) | illustration | 4:3 | 4:3 | 800 | 1200 |
| `icons` | icons (圖示) | icon | — | — | — | SVG |

A place not in the table can be named freely with `--kind` and `--ratio`:
`--slot about --slot-label "About page image" --kind photo --ratio 3:2`. Write the slot
label in the user's language.

## What to watch per slot

### `hero` / `banner`: large images carrying a headline
- **Empty space**: the headline sits on the image, so the subject should be off to one side with clean negative space on the other (`negspace`). Check with the headline overlay on the board.
- **Phone crop**: a 16:9 desktop image is often cropped to 4:5 on phones and the subject may be cut off. Switch the board to the phone ratio. If the crop breaks it, use `<picture>` with a separate phone image (art direction), or set the focal point with `object-position`.
- **Text contrast**: text on images needs at least 4.5:1. Most photos need a gradient scrim.
- **Size**: 2400 px wide is what a 2x large screen needs. Sources capped at 1280 px (a standard Pixabay account) don't suit a hero.
- **LCP**: the hero image is usually the page's largest element; never lazy-load it, and use `fetchpriority="high"`.

### `herovideo`
Spec and compression are in `video.md`. Always provide a poster; phones and reduced
motion show only the poster.

### `feature` / `card`: a set of images side by side
- **Consistency across the set** matters more than any single image: similar light, tone, and distance. Ideally pick from the same search and the same direction.
- Card thumbnails are small; detailed images (aerials, macros) become unreadable when shrunk.

### `og`: social share image
- 1200×630; previews on Facebook, LINE, X, and Slack all use it.
- The site name or article title is usually overlaid, so it also needs empty space.
- Can't be lazy-loaded or use a URL that needs JavaScript; Unsplash CDN links work directly.

### `avatar`
- Only for illustration purposes: fake users inside product screenshots, comment-UI demos.
- **Never** for team pages, client testimonials, reviews, or author bios. Real-person pages always use real photos; until there are photos, use illustrated or initial avatars.

### `texture`
- Keep contrast low so text can sit on top. In the build it often gets a brand-colour overlay (`overlay`) or reduced opacity.
- Many "textures" can be made with CSS (noise, gradients, grids) and weigh less than an image. Ask first whether an image is worth it.

### `illustration`
- Empty states, 404s, onboarding, abstract concepts. Styles are in `illustration.md`.

### `icons`
- You are choosing a whole set; see `icons.md`.

## Where not to use stock (不要用圖庫的地方)

Stock media in these places misleads people, or simply can't be found:

| Place | Why | Use instead |
|---|---|---|
| Client logo wall, press mentions | Misuses others' trademarks and implies a partnership | Logos real clients have authorised |
| Team page, founders | Stock people aren't you | Real photos, illustrated avatars |
| Client testimonials, reviews | Fake testimonials, possibly against consumer-protection rules | Real client photos, or text only |
| Product screenshots, app screens | Stock isn't your product | Your own screenshots in a device frame |
| Logo, favicon | Needs to be unique and registrable as a trademark | Design your own |
| Restaurant dishes, rooms, shop fronts | Customers will assume it's the real thing | Shoot your own |
