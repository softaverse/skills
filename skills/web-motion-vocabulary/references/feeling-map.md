# Feeling Map (感受地圖)

The adjectives users use mean different things to different people. Use this map to split
an adjective into "motion you can see", then let the user pick one of those directions.
Each direction lists its main effect (★) and effects that pair with it. Headings keep the
user's own Chinese words, since that is how they arrive.

## Splitting common adjectives

### 「高級」「有質感」 (premium, quality)
| Direction | Looks like | Effects |
|---|---|---|
| Composed luxury | things appear slowly and surely, almost no bounce, lots of whitespace | ★`splitreveal`, `reveal`, `smooth` |
| Refined touch | quiet at rest, but everything the cursor touches responds subtly | ★`magnet`, `spring`, `tilt` |
| Cinematic story | scrolling feels like watching a short film: the screen holds, zooms, changes scene | ★`pinned`, `scrollzoom`, `parallax` |

When splitting, remind them: a premium feel mostly comes from "few and precise", not
"many and flashy".

### 「科技感」「未來感」「AI 感」 (techy, futuristic, AI)
| Direction | Looks like | Effects |
|---|---|---|
| Terminal / decryption | text that looks decoded | ★`scramble`, `stagger` |
| Light and energy | light flowing on a dark background, lighting up with the cursor | ★`spot`, `borderbeam`, `shimmer` |
| 3D future | a real 3D object or a flowing background | ★`hero3d` or `aurora` (one or the other) |

### 「活潑」「有趣」「年輕」 (lively, fun, young)
| Direction | Looks like | Effects |
|---|---|---|
| Bouncy and energetic | buttons and cards enter with a little spring | ★`spring`, `stagger` |
| Responsive illustration | cute little animations on send, completion, or empty states | ★`lottie`, `countup` |
| Playful cursor | things pulled towards the cursor, tilting with it | ★`magnet`, `tilt` |

### 「流暢」「順」「像 App」 (smooth, fluid, app-like)
| Direction | Looks like | Effects |
|---|---|---|
| Scroll feel | the whole page scrolls with inertia, never jerky | ★`smooth` |
| Content appearing naturally | each section rises gently as you reach it | ★`reveal`, `stagger` |

### 「有故事」「沉浸」「滾動敘事」 (story, immersion, scroll storytelling)
| Direction | Looks like | Effects |
|---|---|---|
| Step by step | the screen holds while content changes in order | ★`pinned`, `linedraw` |
| Walking past | scrolling down flips sideways through a row of work | ★`hscroll` |
| Depth | foreground and background at different speeds, like a moving camera | ★`parallax`, `scrollzoom` |

## When the user names a reference site

| User says | Usually means | Confirm first |
|---|---|---|
| Like Apple's product pages | `pinned`, `scrollzoom`, `splitreveal`, lots of whitespace | Is it "the screen holding while content changes" or "the image zooming" they like? |
| Like Linear / Vercel / AI SaaS | `spot`, `borderbeam`, `shimmer`, `reveal`, dark theme | Is the site dark or light? (Glow effects are nearly invisible on light) |
| Like Stripe | a flowing gradient background, `reveal`, `stagger` | Is it the flowing background, or the rhythm of content entering? |
| Like an Awwwards winner | `smooth`, `parallax`, `magnet`, `hscroll`, big headlines | Ask for one specific site, or the single moment they remember best |

## When the user says what they *don't* want

| User says | Usually means | Do |
|---|---|---|
| 不要太花 (not too flashy) | no continuous animation, no 3D | strength light; only category A and `splitreveal` |
| 不要影響閱讀 (don't get in the way of reading) | text shouldn't wait for animation | for text only `splitreveal`, duration ≤ 0.6 s |
| 手機要順 (smooth on phones) | no parallax or big WebGL | drop `parallax`, `aurora`, `hero3d`, or make the phone version static |
