# E | Visual effects (視覺特效)

Show-stoppers for extra points. Each one grabs attention, so they must stay rare: at
most 2 site-wide, and at most 1 3D / WebGL effect, in the hero only.

- **光束邊框 (Border Beam)** `borderbeam` — A short beam of light travels continuously around the border of a card or button.
  - Feel: techy, energetic, "this is the important one"
  - Fits: the recommended pricing plan, the primary CTA, an AI product's input box
  - Pairs: spot, shimmer
  - Watch: **plays continuously**; give it to only one element per page, or it loses "most important"
  - Tool: in React, Magic UI Border Beam; otherwise CSS `@property` + conic-gradient
  - Cost: complexity low | performance low | continuous yes
  - Mobile: same as desktop
  - Reduced motion: stop the beam, keep a static gradient border
  - Source: Magic UI Border Beam (MIT) https://magicui.design/docs/components/border-beam
  - Demo: `demos/borderbeam.js` (just watch)
- **動態極光背景 (Aurora Background)** `aurora` — The background is a few soft clouds of colour flowing and blending slowly, like an aurora.
  - Feel: dreamy, futuristic, atmospheric
  - Fits: hero backgrounds, AI / Web3 brands, event pages
  - Pairs: splitreveal, shimmer
  - Watch: **plays continuously and uses the GPU**; takes the single 3D / WebGL slot; check text contrast on top
  - Tool: WebGL (React Bits Aurora uses OGL); a light version can use CSS blurred gradients
  - Cost: complexity medium | performance high | continuous yes
  - Mobile: a static gradient image, or lower resolution
  - Reduced motion: freeze on a still frame
  - Source: React Bits Aurora (MIT + Commons Clause) https://reactbits.dev/backgrounds/aurora
  - Demo: `demos/aurora.js` (just watch; mind the fan and battery)
- **互動 3D 主視覺 (Interactive 3D Hero)** `hero3d` — A real 3D object sits in the middle of the hero, rotating slowly and turning towards the cursor.
  - Feel: futuristic, innovative, a tangible product
  - Fits: hardware products, tech brands, creative studios
  - Pairs: splitreveal
  - Watch: takes the single 3D / WebGL slot; model file size directly affects home-page load time; needs a fallback before it loads
  - Tool: Three.js for programmatic 3D (React Three Fiber in React); Spline for scenes built in an editor without code
  - Cost: complexity high | performance high | continuous yes
  - Mobile: a still image or video
  - Reduced motion: stop rotating; keep the still object
  - Source: Three.js https://threejs.org/examples/ ; Spline https://docs.spline.design
  - Demo: `demos/hero3d.js` (move the cursor around the screen)
- **預製動態插畫 (Lottie Animation)** `lottie` — A vector animation made in advance by a designer, played once at the right moment — say, a tick drawn when a form is sent.
  - Feel: a sense of completion, friendly, refined
  - Fits: success messages, empty states, loading, brand mascots
  - Pairs: spring
  - Watch: Lottie can only *play*; if the animation must change state with user input (eyes following on hover, switching expressions on click), use Rive
  - Tool: lottie-web (lottie-react in React); Rive for interactive state animations
  - Cost: complexity low | performance low | continuous no (unless set to loop)
  - Mobile: same as desktop
  - Reduced motion: show the last frame directly
  - Source: Lottie https://airbnb.io/lottie/ ; Rive https://rive.app/docs
  - Demo: `demos/lottie.js` (press the "send" button)
