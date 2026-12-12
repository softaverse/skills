# Plain Feelings → Candidate Styles (白話感受 → 候選詞)

The user speaks in feelings, not terms. Find the closest phrasing here, take the
candidates' `id`s, then read the full definitions in the category files. Candidates are a
starting point for discussion, not the answer — pick 2–3 that fit the site's purpose.

Headings keep the user's own Chinese words, since that is how they arrive. Each group's
**Narrow it** line is a question for cutting down the options: ask the one that changes
the direction most, not all of them. Ask in the user's language.

## Overall feel

### 高級、有質感、有品牌感 (premium, quality, on-brand)
- Magazine-style brand with a point of view: `editorial` `serif` `bigtype` `asym`
- Quiet, restrained luxury: `minimal` `gray1` `morandi` `greige` `hairline` `tracking`
- Luxurious, prestigious: `blackgold` `deco` `marble`
- Narrow it: "a point of view, with character" (Editorial), "quiet and understated" (Minimalism), or "luxurious" (Black & Gold)?

### 高級但不要太制式 (premium but not formulaic)
- `editorial` `asym` `broken` `serif` `grain`
- Narrow it: does "not formulaic" mean a layout that breaks the grid (Broken Grid / Asymmetric), or a texture with warmth (Grain / Serif Revival)?

### 乾淨、簡潔、專業 (clean, simple, professional)
- `swiss` `minimal` `gray1` `singlecol` `contrast`
- Narrow it: rational with clear information (Swiss), or lots of whitespace focused on one point (Minimalism)?

### 科技感、未來感 (techy, futuristic)
- Refined modern: `darksaas` `aurora` `glass` `gborder` `beams` `gridbg`
- Hard sci-fi: `cyber` `hud` `glitch` `neon` `glow`
- Cold future: `y3k` `chrome` `liquid` `space`
- Narrow it: like "today's AI start-ups" (Dark SaaS), or like "a sci-fi film" (Cyberpunk / HUD)?

### 活潑、有趣、年輕 (lively, fun, young)
- Bold clashing colour: `neob` `memphis` `dopamine` `colorblock`
- Cute and soft: `clay` `kawaii` `macaron` `spring`
- Handmade and casual: `doodle` `sticker` `annot` `collage`
- Narrow it: "bold with attitude", "cute and soothing", or "handmade and friendly"?

### 溫暖、自然、療癒 (warm, natural, soothing)
- `japandi` `earth` `grain` `morandi` `wood` `lofi`
- Narrow it: East Asian calm (Japandi), or lifestyle warmth (Earth Tones + Grain)?

### 有個性、前衛、藝術感 (characterful, avant-garde, artistic)
- `brutal` `neob` `broken` `collage` `zine` `riso` `bigtype`
- Narrow it: "deliberately rough attitude" (Brutalist), or "designed tension" (Broken Grid / Editorial)?

### 復古、懷舊 (retro, nostalgic)
- 80s: `retro` `memphis` `vapor`
- Millennium: `y2k` `aero` `chrome`
- Print and newspapers: `riso` `halftone` `news` `zine`
- Early computers and the web: `pixel` `dither` `oldweb` `terminal`
- Narrow it: which era are they nostalgic for?

### 東方、文化感 (East Asian, cultural)
- `inkwash` `japandi` `guochao` `vertical` `ukiyoe` `folk`
- Narrow it: calm and spacious (ink wash / wabi-sabi), or lively and confident (Guochao)?

### 可信、穩重 (trustworthy, steady — finance, healthcare, government, B2B)
- `swiss` `contrast` `mono` `gray1` `singlecol` `social`
- Narrow it: usually no style question needed; discuss information hierarchy and trust elements (Social Proof) first.

### 開發者感、工程師氣質 (developer, engineer feel)
- `terminal` `monofont` `gridbg` `darksaas` `cmdk` `wire`
- Narrow it: "hardcore command line" (Terminal), or "polished developer tool" (Dark SaaS + Grid Background)?

## "Like site X" (「像某某網站」)

Site types often used as references and the vocabulary they commonly use. Phrase it as
"sites like this often use…"; never claim a site definitely looks like this today.

- **Like Apple's site**: `bigtype` `minimal` `floatprod` `scrolly` `pinned` `scrollzoom` `sticky`
- **Like Linear / new-generation SaaS**: `darksaas` `gborder` `gridbg` `glow` `cmdk` `bento`
- **Like Stripe**: `aurora` `diagonal` `gtext` `iso`
- **Like Notion**: `doodle` `minimal` `singlecol` `gray1`
- **Like a fashion magazine / luxury brand**: `editorial` `serif` `tracking` `fullbleed` `hairline`
- **Like Pinterest**: `masonry` `card` `infinite`
- **Like a game's official site**: `gameui` `cyber` `pixel` `cel` `ptrans`
- **Like an Awwwards winner**: `kinetic` `magnet` `ptrans` `maskrev` `broken` `scrolly`

## Motion and interaction

### 網站要「很有動態」 (the site should feel very dynamic)
- Narrative: `scrolly` `pinned` `scrollzoom` `parallax`
- Refined detail: `reveal` `stagger` `micro` `magnet`
- Text motion: `kinetic` `typewriter` `marquee`
- Narrow it: "tell a story as you scroll" (Scrollytelling), "smooth overall with nice details" (Reveal + Micro-interactions), or only the headline moves?

### 動態要「低調、精緻」 (motion should be subtle and refined)
- `reveal` `stagger` `easing` `micro` `stateful`

### 滑鼠移過去要有反應 (react when the mouse moves over)
- `magnet` `tilt` `hoverrev` `spot` `trail`
- Narrow it: buttons only (Magnetic), cards (Tilt / Hover Reveal), or the whole background (Spotlight / Cursor Trail)?

### 載入、等待不要很無聊 (loading and waiting shouldn't be boring)
- `skeleton` `loading` `stream` `optim`

## Effects described in plain words

Users often describe an effect without knowing its name. Map directly:

- 透明、漂浮在背景上的卡片 (translucent cards floating over the background) → `glass` (more like Apple's new look: `liquid`)
- 像黏土、軟軟膨膨的 (like clay, soft and puffy) → `clay`
- 背景是會流動的彩色霧 (a flowing colourful haze as the background) → `aurora`
- 底片顆粒、有點粗糙的漸層 (film grain, a slightly rough gradient) → `grain`
- 黑底配發光的線 (glowing lines on black) → `glow` `rim` `beams`
- 按鈕會跟著游標吸過去 (buttons pulled towards the cursor) → `magnet`
- 往下捲時畫面卡住、內容在裡面換 (the screen holds while content changes inside as you scroll) → `pinned`
- 捲動時背景跟前景速度不同 (background and foreground scroll at different speeds) → `parallax`
- 一直橫向跑的文字帶 (a band of text running sideways forever) → `marquee`
- 字很大、字本身就是主視覺 (huge text that is itself the main visual) → `bigtype`
- 文字裡面有影片或照片 (video or photos inside the letters) → `tmask`
- 卡片隨滑鼠傾斜、有反光 (cards tilting with the mouse, with a sheen) → `tilt`
- 首頁被切成格子、大小不一的方塊 (home page cut into boxes of different sizes) → `bento`
- 圖文故意疊在一起、超出格線 (images and text deliberately overlapping, breaking the grid) → `broken`
- 粗黑框加偏移的實心陰影 (thick black borders with solid offset shadows) → `neob`
- 按 ⌘K 跳出搜尋框 (⌘K opens a search box) → `cmdk`
- 膠囊形、懸浮、背景模糊的導覽列 (a floating capsule nav bar over a blurred background) → `floatnav`
- 數字從 0 跑到目標值 (numbers running from 0 to their target) → `countup`

## Page sections

### Hero／首屏要有特色 (a distinctive hero / first screen)
- Layout: `hero` `split` `fullbleed` `asym` `broken`
- Star element: `bigtype` `videobg` `render3d` `floatprod` `kinetic`
- Background: `aurora` `beams` `gridbg` `particles`

### 作品集 (portfolio)
- `masonry` `editorial` `hscroll` `hoverrev` `ptrans` `magnet` `asym`

### 功能介紹 (feature overview)
- `bento` `stacked` `pinned` `sidebyside` `iso`

### 定價方案 (pricing)
- `sidebyside` `card` `gborder` `social` `prog`

### 部落格、文章、文件 (blog, articles, docs)
- `singlecol` `serif` `dropcap` `readprog` `scrollspy`

### 數據、後台 (data, admin)
- `dash` `statcard` `sparkline` `tabnum` `cmdk` `facets`

## Split the vague words

Everyone means something different by these. When the user uses one, state what you
understand in concrete visual traits, or offer two concrete directions to choose from:

- **現代 (modern)**: Dark SaaS-style refinement? Swiss-style rationality? Or Neo-Brutalism-style boldness?
- **簡潔 (simple)**: few elements (Minimalism)? Or information laid out neatly (Swiss)?
- **大氣 (grand)**: full-bleed imagery? Big Type? Or lots of whitespace?
- **有設計感 (designed)**: a layout with tension (Broken Grid / Asymmetric)? Or careful typography (Serif Revival / Font Pairing)?
- **酷 (cool)**: dark tech (Dark SaaS / Cyberpunk)? Or attitude (Brutalist)?
- **專業 (professional)**: Swiss order, plus high-contrast readability
