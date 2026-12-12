# Feeling Map (感受地圖)

The user speaks in adjectives; stock libraries want keywords. Use this map to split an
adjective into 2–3 photo directions you can **see**, each with style ids, starter
English queries, and colour. Let the user pick one, then open the board to look at real
images.

★ marks the primary style; the rest pair with it. Headings keep the user's own Chinese
words, since that is how they arrive.

## Splitting common adjectives

### 「高級」「有質感」 (premium, quality)
| Direction | Looks like | Styles | Starter query |
|---|---|---|---|
| Bright luxury | lots of white, one or two objects, very quiet | ★`highkey` `negspace` `stilllife` | `minimal still life white background natural light`, `--color white` |
| Dark luxury | black background, one beam of light, material texture | ★`lowkey` `macro` `marble` | `dark moody product light`, `--color black` |
| Film warmth | natural light, grain, as if shot with care | ★`film` `natlight` `candid` | `film photography natural light candid` |

Note: a premium feel comes from "few and consistent". The same light and tone across the
whole site matters more than every photo being beautiful.

### 「科技感」「AI 感」「未來感」 (techy, AI, futuristic)
| Direction | Looks like | Styles | Starter query |
|---|---|---|---|
| Abstract light | no recognisable objects, only light and refraction | ★`abstract` `blurgrad` | `abstract light refraction dark`, `--color blue` |
| Precise detail | macro shots of chips, materials, machinery | ★`macro` `lowkey` | `macro circuit board`, `close up technology texture` |
| Cold-lit city | city at night, neon, light trails | ★`neonnight` `urban` `mblur` | `city night lights long exposure` |

Note: searching "technology" or "AI" returns glowing blue brains and robot hands — the
very source of the stock-photo look. Search for concrete light, materials, and scenes
instead.

### 「溫暖」「親切」「有人味」 (warm, friendly, human)
| Direction | Looks like | Styles | Starter query |
|---|---|---|---|
| Real moments | people not looking at the camera, doing their own thing | ★`candid` `natlight` | `candid people natural light` |
| Hands only | hands at work, no faces | ★`hands` `shallowdof` | `hands working close up natural light` |
| Golden hour | warm sunset light, long shadows | ★`goldenhour` `lifestyle` | `golden hour warm light` |

Note: to get a human feel without portrait-rights issues, `hands` is the best compromise.

### 「專業」「可信」 (professional, trustworthy — B2B, consulting, finance)
| Direction | Looks like | Styles | Starter query |
|---|---|---|---|
| Architectural order | building lines, geometry, no people | ★`archline` `bw` | `modern architecture minimal lines` |
| Quiet work | clean desk, notes, coffee | ★`workspace` `highkey` | `minimal workspace natural light` |
| Black-and-white people | black-and-white documentary portraits | ★`bw` `candid` | `black and white candid office` |

Note: avoid handshakes, thumbs-up at the camera, and groups laughing while pointing at a
screen. Those images make a site *less* trustworthy.

### 「自然」「永續」「健康」 (natural, sustainable, healthy)
| Direction | Looks like | Styles | Starter query |
|---|---|---|---|
| Open landscapes | mountains, sea, forest, big skies | ★`landscape` `aerial` | `aerial forest`, `calm ocean minimal`, `--color green` |
| Plant detail | leaves, water drops, light and shadow | ★`macro` `natlight` | `leaf close up natural light` |
| Natural materials | wood, paper, linen | ★`wood` `papertex` `fabric` | `natural texture linen wood` |

### 「活潑」「年輕」「可愛」 (lively, young, cute)
| Direction | Looks like | Styles | Starter query |
|---|---|---|---|
| Pastel still life | objects on a low-saturation background | ★`pastelphoto` `flatlay` | `pastel background objects`, `--color pink` |
| Illustration instead of photos | flat or hand-drawn illustration | ★`flat` or `doodle` (see `illustration.md`) | `flat illustration` |
| 3D objects | soft 3D icons | ★`render3d` `icon3d` | see 3dicons |

### 「極簡」「乾淨」 (minimal, clean)
| Direction | Looks like | Styles | Starter query |
|---|---|---|---|
| Lots of whitespace | a tiny subject, everything else empty | ★`negspace` `highkey` | `copy space minimal` |
| No photos | only type and icons, carried by layout | ★`iconline` | — |
| Sky as background | sky or water as the empty space | ★`sky` `negspace` | `clear sky minimal` |

Note: the most common answer for a minimal site is "fewer photos". First ask whether each
slot really needs an image.

## When the user says 「不要圖庫感」 ("no stock-photo look")

This is the most common request. The stock look comes from:
- posed people smiling at the camera
- people cut out on white
- heavy retouching and oversaturation
- "concept" images: puzzle pieces, light bulbs, handshakes, pointing at screens
- photos on the same page with different light and tone

Fixes:
1. Add `candid`, `natural light`, `documentary`, `unposed` to searches.
2. Shoot hands, environments, and details rather than faces (`hands`, `workspace`, `macro`).
3. Apply one treatment site-wide: all black and white (`bw`), or all with the same brand-colour overlay (`overlay`).
4. Look at Unsplash first: overall it looks least like traditional stock.

## "Like site X" (像某個網站)

| User says | Split into | Explanation |
|---|---|---|
| Like Apple | no stock | all in-house product photography; stock can't provide it. What you can borrow is `negspace` and `highkey` |
| Like Airbnb | `candid` `natlight` `lifestyle` | real-life scenes, warm light, people using things |
| Like Notion | `doodle` `iconline` | hand-drawn illustration plus black-and-white line icons; very few photos (see Open Peeps) |
| Like Stripe, Linear | almost no photos | gradients and UI screenshots; if photos are really needed, `abstract` `blurgrad` |
| Like Aesop, Kinfolk | `film` `stilllife` `natlight` | natural light, earth tones, quiet still lifes |
| Like Patagonia | `landscape` `aerial` `candid` | nature and real people outdoors |

## Matching colour

| Want | Parameter |
|---|---|
| Follow the brand colour | Pexels accepts hex: `--color "#2f6f4e"`; other sources use the closest colour name |
| Black and white | `--color bw` (Unsplash and Pixabay support it; Pexels has no black-and-white filter) |
| Cool tech | `--color blue` or `teal` |
| Warm and friendly | `--color orange` or `yellow` |

Colour names each source supports are in `query-recipes.md`.
