# Illustration (插畫)

Illustration covers what photos can't express or shouldn't be used for: abstract
concepts, processes, empty states (`empty`), error pages (`e404`), onboarding. A site's
illustrations should share one style, ideally from one source.

The only searchable sources are Pixabay (illustrations, vectors) and Openverse
(CC-licensed illustrations): `search.py --slot illustration`. The most consistent and
useful free illustration libraries mostly have no API; they're listed under "No-API
sources" below with links only, for the user to browse.

> Pixabay vectors come through the API only as 1280 px PNGs; for the SVG originals,
> download manually from the site.

## Illustration styles

- **扁平插畫 (Flat Illustration)** `flat` — Solid colour blocks, no shadows or gradients.
  - Feel: clear, friendly, modern
  - Fits: SaaS feature explanations, flow charts, empty states
  - Pairs: iconfill, colorblock
  - Search: `flat illustration`, `flat design people`, `vector illustration minimal`
  - No-API source: unDraw (recolour to the brand colour right on the site)
  - Watch: the most common style and the easiest to collide with others; recolouring to the brand colour helps a lot
- **線條插畫 (Line Art)** `lineart` — Drawings in lines of a single weight, clean and crisp.
  - Feel: elegant, light, designed
  - Fits: luxury, consulting, portfolios, minimal sites
  - Pairs: iconline, highkey, serif
  - Search: `line art`, `one line drawing`, `continuous line illustration`
  - No-API source: Open Doodles (partly line drawings)
  - Watch: match the line weight to the icons' stroke weight so they sit together well
- **手繪塗鴉 (Hand-drawn / Doodle)** `doodle` — Hand-drawn lines, doodles, and irregular edges.
  - Feel: friendly, casual, human
  - Fits: education, creators, Notion-style sites, communities
  - Pairs: iconhand, papertex, emoji
  - Search: `doodle illustration`, `hand drawn illustration`, `sketch`
  - No-API sources: Open Peeps, Open Doodles
  - Watch: hand-drawn styles make a site feel less formal; think twice for B2B
- **等距插畫 (Isometric)** `iso` — 2.5D isometric scenes and objects.
  - Feel: systematic, techy, structured
  - Fits: architecture explanations, cloud services, data flows
  - Pairs: iconduo, render3d
  - Search: `isometric illustration`, `isometric server`, `isometric city`
  - No-API source: no good free complete set; scattered pieces on Pixabay
  - Watch: different authors use different isometric angles and light directions; mixing them shows
- **漸層插畫 (Gradient Illustration)** `gradillus` — Illustrations with soft gradients instead of flat fills.
  - Feel: modern, soft, techy
  - Fits: app intros, fintech, marketing pages
  - Pairs: aurora, blurgrad, icongrad
  - Search: `gradient illustration`, `abstract gradient shapes`
  - No-API source: none; usually made in CSS or a design tool
  - Watch: gradient illustrations and photos on the same page tend to clash
- **3D 插畫 (3D Render)** `render3d` — Blender-style softly lit 3D objects.
  - Feel: novel, eye-catching, polished
  - Fits: hero key visuals, feature cards, empty states
  - Pairs: icon3d, clay, pastelphoto
  - Search: `3d render illustration`, `3d object pastel`
  - No-API source: 3dicons (CC0)
  - Watch: large PNGs that must be compressed; keep the light direction consistent across 3D objects on a page
- **黏土風 (Claymorphism)** `clay` — Soft, puffy 3D forms.
  - Feel: cute, friendly, playful
  - Fits: children, gamification, consumer apps
  - Pairs: render3d, pastelphoto, kawaii
  - Search: `clay 3d illustration`, `cute 3d character`
  - No-API source: no reliable free complete set
  - Watch: very few free assets; usually needs custom work
- **抽象幾何 (Geometric Abstract)** `geo` — Abstract compositions built from circles, squares, and lines.
  - Feel: rational, modern, designed
  - Fits: decorative section backgrounds, article covers, OG images
  - Pairs: swiss, bauhaus, colorblock
  - Search: `geometric abstract`, `bauhaus shapes`, `geometric pattern`
  - No-API source: none; simple geometry drawn in SVG or CSS is easier to control than a found image
  - Watch: if it's pure decoration, consider drawing it in code first
- **有機流體 (Organic / Blob)** `blob` — Irregular soft colour shapes and liquid forms.
  - Feel: soft, friendly, lively
  - Fits: decorative section backgrounds, avatar backdrops
  - Pairs: pastelphoto, flat
  - Search: `organic shapes`, `blob abstract`
  - No-API source: none; make them with an SVG generator or CSS
  - Watch: as above — pure decoration doesn't need a found image

## No-API sources (links only)

These sites have no public API. All licenses allow free commercial use; the official site
is the authority, so check again before use.

| Source | Style | License | Attribution | Link |
|---|---|---|---|---|
| unDraw | flat people and scenes, recolourable to any main colour | unDraw License (commercial use; the illustrations themselves may not be resold, repackaged into an asset library, or used to train AI) | not required | https://undraw.co |
| Open Peeps | hand-drawn people with combinable expressions and poses | CC0 | not required | https://www.openpeeps.com |
| Open Doodles | hand-drawn doodle people | free for commercial use; the site says no attribution needed | not required | https://www.opendoodles.com |
| 3dicons | 3D icons and objects | CC0 | not required | https://3dicons.co |

After the user downloads from these sites, ask for the file names and sources and add a
row to `CREDITS.md` by hand, in the same format `fetch.py` writes.
