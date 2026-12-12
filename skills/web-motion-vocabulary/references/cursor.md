# B | Cursor interaction (游標互動)

A source of premium feel, but it only works on devices with a mouse. On phones and
tablets these effects don't exist, so important information must never depend on them.
Budget: at most 3 key elements site-wide.

- **磁吸按鈕 (Magnetic Button)** `magnet` — As the cursor approaches, the button is "pulled" a little towards it, then springs back when the cursor leaves.
  - Feel: refined, playful, premium feel
  - Fits: the primary CTA, navigation, a portfolio's "Contact me"
  - Pairs: spring
  - Watch: only the 1–2 most important buttons; too large an offset makes them hard to click
  - Tool: GSAP (`quickTo`) or Motion; in React, React Bits Magnet
  - Cost: complexity low | performance low | continuous no
  - Mobile: no effect; the button stays still
  - Reduced motion: turn off the offset
  - Source: GSAP quickTo https://gsap.com/docs/v3/GSAP/gsap.quickTo() ; React Bits Magnet (MIT + Commons Clause) https://reactbits.dev/animations/magnet
  - Demo: `demos/magnet.js` (move the cursor near the button and circle it slowly)
- **3D 傾斜卡片 (Tilt Card)** `tilt` — The card tilts towards the cursor's position, with a sheen that moves across its surface, like holding a physical card.
  - Feel: dimensional, touchable, luxurious
  - Fits: portfolio thumbnails, product cards, membership cards, business cards
  - Pairs: spot
  - Watch: keep tilt within 10°; text-heavy cards become hard to read
  - Tool: plain JS + CSS `transform` (no package needed); in React, React Bits Tilted Card
  - Cost: complexity low | performance low | continuous no
  - Mobile: no effect; the card stays flat
  - Reduced motion: turn off the tilt, keep the hover shadow
  - Source: React Bits Tilted Card (MIT + Commons Clause) https://reactbits.dev/components/tilted-card
  - Demo: `demos/tilt.js` (move the cursor in circles over the card)
- **聚光燈卡片 (Spotlight Card)** `spot` — As the cursor moves over a card, a soft glow follows it, lighting up even the card's border.
  - Feel: techy, exploratory, refined
  - Fits: feature cards, AI / SaaS products, dark themes
  - Pairs: borderbeam, tilt
  - Watch: most visible on dark backgrounds, nearly invisible on light ones; one glow colour per section
  - Tool: in React, Magic UI Magic Card or React Bits Spotlight Card; otherwise CSS variables + `radial-gradient`
  - Cost: complexity low | performance low | continuous no
  - Mobile: no effect; can become a faint static border glow
  - Reduced motion: keep it — it only follows the cursor and never moves on its own
  - Source: Magic UI Magic Card (MIT) https://magicui.design/docs/components/magic-card ; React Bits Spotlight Card (MIT + Commons Clause) https://reactbits.dev/components/spotlight-card
  - Demo: `demos/spot.js` (move the cursor between the cards)
