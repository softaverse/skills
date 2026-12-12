# C | Text effects (文字特效)

Most often used on the hero headline. Text is the content itself, so the effect must
finish within a second, and the text must never "not exist" before the animation runs.

- **文字逐行浮現 (Split Text Reveal)** `splitreveal` — The headline splits into lines (or characters) that rise one after another from beneath an invisible mask.
  - Feel: composed, premium, magazine-like
  - Fits: hero headlines, section headings, brand taglines
  - Pairs: reveal, pinned
  - Watch: large headings only; splitting Chinese by character is too choppy, so split by line; total ≤ 0.8 s
  - Tool: GSAP SplitText; in React, React Bits Split Text
  - Cost: complexity low | performance low | continuous no
  - Mobile: same as desktop; line breaks differ, so use line mode to recompute automatically
  - Reduced motion: show directly
  - Source: GSAP SplitText https://gsap.com/docs/v3/Plugins/SplitText/ ; React Bits Split Text (MIT + Commons Clause) https://reactbits.dev/text-animations/split-text
  - Demo: `demos/splitreveal.js` (press ↻ to replay)
- **亂碼解碼 (Scramble Text)** `scramble` — The text starts as a string of jumping symbols, then settles character by character, left to right, into the right words.
  - Feel: techy, hacker, AI, decryption
  - Fits: short taglines, numbers, and button hovers for tech / AI brands
  - Pairs: spot, borderbeam
  - Watch: short strings only (≤ 10 characters); long passages become hard to read; for Chinese, use Latin letters and symbols as the scramble
  - Tool: GSAP ScrambleText; in React, React Bits Scrambled Text
  - Cost: complexity low | performance low | continuous no
  - Mobile: same as desktop
  - Reduced motion: show the correct text directly
  - Source: GSAP ScrambleTextPlugin https://gsap.com/docs/v3/Plugins/ScrambleTextPlugin/ ; React Bits Scrambled Text (MIT + Commons Clause) https://reactbits.dev/text-animations/scrambled-text
  - Demo: `demos/scramble.js` (press ↻ to replay)
- **流光文字 (Shimmer Text)** `shimmer` — A thin band of light sweeps across the text again and again, like a reflection on metal or glass.
  - Feel: new, eye-catching, AI-product-like
  - Fits: "NEW" badges, announcement bars, the small label above a hero
  - Pairs: borderbeam
  - Watch: **plays continuously**, using the screen's one continuous-animation slot; never on headlines or long text
  - Tool: CSS `background-clip: text` + a gradient animation; in React, Magic UI Animated Shiny Text
  - Cost: complexity low | performance low | continuous yes
  - Mobile: same as desktop
  - Reduced motion: stop the light, keep a static gradient
  - Source: Magic UI Animated Shiny Text (MIT) https://magicui.design/docs/components/animated-shiny-text ; React Bits Shiny Text (MIT + Commons Clause) https://reactbits.dev/text-animations/shiny-text
  - Demo: `demos/shimmer.js` (just watch)
