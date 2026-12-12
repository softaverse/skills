# A | Entrance and basic interaction (基礎進場與互動)

The safest category: almost every site can use it, it costs little, and done well the
visitor never "notices the animation" — the site just feels smooth.

- **捲動淡入 (Scroll-triggered Reveal)** `reveal` — As a section scrolls into view, it fades from slightly blurred and slightly offset into place.
  - Feel: smooth, rhythmic, refined
  - Fits: headings and content of almost every section
  - Pairs: stagger, splitreveal
  - Watch: animating every element looks cheap; keep the offset small (Magic UI defaults to 6 px, 6–30 px is common); content must never wait for the animation to be readable
  - Tool: Motion (`inView` + `animate`); in React projects, Magic UI Blur Fade
  - Cost: complexity low | performance low | continuous no
  - Mobile: same as desktop, with an even smaller offset
  - Reduced motion: show directly, no offset or blur
  - Source: Magic UI Blur Fade (MIT) https://magicui.design/docs/components/blur-fade ; Motion https://motion.dev/docs/inview
  - Demo: `demos/reveal.js` (↓ scroll down)
- **交錯進場 (Stagger)** `stagger` — A group of cards or list items enters one after another, about 0.05–0.1 s apart, instead of all at once.
  - Feel: orderly, rhythmic, guides the eye
  - Fits: feature cards, feature lists, logo walls, navigation menus
  - Pairs: reveal
  - Watch: long gaps make people wait; cap the total duration beyond 6–8 items
  - Tool: Motion (`stagger`)
  - Cost: complexity low | performance low | continuous no
  - Mobile: same as desktop; in a single column, reveal each item as it scrolls in
  - Reduced motion: show everything at once
  - Source: Motion https://motion.dev/docs/stagger
  - Demo: `demos/stagger.js` (press ↻ to replay)
- **彈簧按鈕 (Spring Button)** `spring` — On hover the button grows slightly; on press it shrinks and springs back, like a physical key with give.
  - Feel: responsive, alive, satisfying to press
  - Fits: CTAs, primary buttons, clickable cards
  - Pairs: magnet
  - Watch: 1.03–1.05× growth is enough; an exaggerated bounce turns cartoonish
  - Tool: Motion (`hover`, `press` with a spring)
  - Cost: complexity low | performance low | continuous no
  - Mobile: no hover; keep only the press feedback
  - Reduced motion: change colour only, no scaling
  - Source: Motion https://motion.dev/docs/hover , https://motion.dev/docs/press
  - Demo: `demos/spring.js` (hover the button, then press it)
- **數字跳動 (Count-up)** `countup` — When a number scrolls into view, it climbs fast from 0 to its target, then slows to a stop.
  - Feel: accomplished, persuasive, lively
  - Fits: stats sections, results, user counts, statistics
  - Pairs: stagger
  - Watch: only for numbers truly worth stressing; use tabular numbers so the width doesn't jump
  - Tool: Motion (`animate` on a value); in React projects, Magic UI Number Ticker
  - Cost: complexity low | performance low | continuous no
  - Mobile: same as desktop
  - Reduced motion: show the final number directly
  - Source: Magic UI Number Ticker (MIT) https://magicui.design/docs/components/number-ticker ; React Bits Count Up https://reactbits.dev/text-animations/count-up
  - Demo: `demos/countup.js` (scroll down to the numbers)
