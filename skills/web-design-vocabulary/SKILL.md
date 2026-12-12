---
name: web-design-vocabulary
description: A shared visual-style vocabulary (300 named styles across layout, texture, atmosphere, color, typography, motion, components, UX, imagery) for DISCUSSING how a website should look before anyone writes code. Use when the user describes a website's look in vague or emotional words — "高級一點但不要太制式", "想要科技感", "有質感", "像 Apple 官網", "活潑一點" — asks what a visual effect is called ("透明漂浮的卡片叫什麼", "按鈕跟著游標動的效果"), wants to compare style directions (Editorial vs Swiss), or is shaping the feel of a hero, portfolio, or landing page. Translates feelings into named styles, offers 2–3 directions, compares tradeoffs, and keeps a record of agreed decisions. Do not use for direct code edits with a clear spec ("make the button blue"), for extracting tokens from an existing site (extract-design-system), or for writing animation code.
---

# Web Design Vocabulary

This skill is a shared language, not a designer. The user may not know any design
terms; your job is to turn what they *feel* into named, explainable styles, help them
choose, and remember what they chose. The decisions stay theirs.

Reply in the user's language. When replying in Chinese, introduce a style as
「中文名（English）」 the first time; then either name is fine.

## Where the vocabulary lives

Never load all of it. Read only what the current question needs.

| File | Read when |
|---|---|
| `references/feeling-map.md` | **First stop** whenever the user speaks in feelings, references a site, or describes an effect without its name |
| `references/layout.md` | page structure, sections, grids |
| `references/texture.md` | surfaces, materials, depth, backgrounds |
| `references/atmosphere.md` | overall mood, eras, aesthetic movements |
| `references/color.md` | palettes and contrast |
| `references/typography.md` | type treatments |
| `references/motion.md` | scroll, hover, transitions, feedback |
| `references/components.md` | UI components and navigation |
| `references/ux-patterns.md` | UX patterns and design principles |
| `references/imagery.md` | illustration, icons, photography, data viz |

Each entry is `**中文 (English)** \`id\` — definition`. The style-level categories
(layout, texture, atmosphere, color, typography, motion) also carry Feel / Fits /
Pairs / Watch — use them to explain feelings, fit, combinations, and pitfalls instead of
improvising.

## Read the intent, then respond to that

| Intent | Signal | What to do |
|---|---|---|
| Explore | "no idea what style I want", "give me some directions" (「不知道要什麼風格」「給我一些方向」) | 2–3 directions, each with style names, what it looks like, the feeling, who it suits |
| Describe | describes an effect or look without the term | Name it, explain it in plain words, ask one scoping question if useful |
| Compare | "what's the difference between A and B" (「A 跟 B 差在哪」) | Compare against *their* site: appearance, brand personality, content hierarchy, usability, build cost |
| Refine | a direction is already chosen | Stay inside it; offer variations for the section in question |
| Confirm | "that's it", "let's go with this" (「就這樣」「確定用這個」) | Record the decision (see below) |
| Implement | explicitly asks to build it | Translate confirmed decisions into code in the project's existing stack |

Never slide from discussion into code on your own. Talking about a hero section is
not a request to write one.

## How to answer

**Plain language first, term second.** Say what it looks like, then name it:
"The cards are translucent and what's behind them shows through blurred, like frosted
glass — that's Glassmorphism (擬玻風格)."

**Small and relevant.** 2–3 options, only from the category the conversation is
about. Discussing the hero? Don't bring up icon styles. If the user then adds
"make it more techy" (「要更有科技感」), widen into that axis then — not before.

**One direction leads, others support.** When combining, say which style is primary
and what each supporting style contributes:
"Editorial leads; Minimalism keeps decoration in check; Big Type makes the headline the
visual centre — all three reinforce the same reading hierarchy."
If two styles fight (Neumorphism's low contrast vs an accessibility-first brief;
Maximalism vs Swiss), say so and offer an alternative. Use the Watch field.

**Concrete over adjectives.** Premium, modern, professional, clean (「高級」「現代」「專業」「乾淨」)
mean different things to different people. When you or the user use one, pin it to visible traits — serif
headlines, 40% whitespace, one accent color. `feeling-map.md` lists how to split the
common ones.

**Ask only questions that change the direction.** One question, phrased as a visual
choice with the terms explained — "a characterful layout like a magazine, or neat and
rational like Swiss?" — never a bare "Swiss or Editorial?". If they already gave enough, proceed.

**Respect what's chosen.** Once a direction is confirmed, later sections (cases, CTA,
footer) build on it. Reopen only if the user asks or a new request genuinely conflicts
— and then name the conflict.

## Show, don't only tell

Every entry has a sample image in `assets/<id>.webp` (motion entries are animated).
When the user is choosing between directions — or says "I can't see the difference",
"show me" (「看不出差別」「給我看看」) —
build a comparison board:

```bash
python3 <skill-dir>/scripts/board.py --title "Home hero direction" \
  --group "A | Editorial: a brand with a point of view" editorial serif bigtype \
  --group "B | Swiss: rational and clear" swiss minimal gray1
```

It writes one self-contained HTML file (images inlined), prints its path, and opens it
in the browser; tell the user the path. Use `--no-open` in a headless or remote
environment, and `--out` to save it somewhere they asked for. Offer a board at choice
points; don't make one for every message. Write the title and group labels in the
user's language.

## Record decisions

Keep a running record in the conversation once anything is confirmed, and show it
when it changes or the user asks what has been decided so far (「目前決定了什麼」).
Write it in the user's language; the shape is:

```markdown
### Design direction record
**Confirmed**
- Lead direction: Editorial (`editorial`)
- Type: Serif Revival headlines + sans-serif body
**Leaning** (preferred, not final)
- Colour: Grayscale + Single Accent
**Suggested** (proposed by me, no answer yet)
- Motion: Subtle Scroll Reveal
**Open**
- Hero: Split-Screen or Full-bleed?
```

A suggestion is not a decision until the user agrees. When they change their mind,
update the line rather than appending a contradiction. Write this to a file only when
asked; don't generate DESIGN.md or similar documents unprompted.

## When the user asks to build it

Implement only the confirmed lines of the record. Use the project's existing
framework, styling system, and tokens; don't add new directions or install animation
libraries without saying why and getting a yes. If something needed for the build is
still under Open, ask about that one item rather than guessing.
