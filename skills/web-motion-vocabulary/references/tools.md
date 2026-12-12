# Tools (工具)

The user picks effects; you fill in the tools. Bring a tool up yourself only when it
affects something the user cares about (cost, phones, performance, switching
frameworks).

## Picking a tool at a glance

| Effect you want | Tool | In one line |
|---|---|---|
| Text and card entrances, hover, button feedback | **Motion** | everyday interface interaction and simple animation |
| Scroll storytelling, parallax, zoom, pinned sections | **GSAP + ScrollTrigger** | controls animation timelines and scroll progress |
| Glowing cards, beams, animated text, animated backgrounds | **Magic UI / React Bits** | reuse ready-made visual components |
| 3D objects, particles, interactive scenes | **Three.js / React Three Fiber** | 3D written in code |
| Quick 3D visuals | **Spline** | build 3D scenes in a visual editor, then embed them |
| Interactive illustrations, characters, animated icons | **Rive / Lottie** | Rive for interactive states; Lottie for playing pre-made animations |
| Scroll feel | **Lenis** | an optional smooth-scrolling helper |

## Per tool

### Motion (formerly Framer Motion)
- Good at: component entrances, hover / press feedback, spring feel, layout transitions, number animations.
- Not good at: long scroll timelines, pinned storytelling.
- Frameworks: React (`motion/react`), Vue (Motion for Vue), and a vanilla JS version (`motion`) that works on any site.
- Note: in the Next.js App Router it must live in a Client Component (`"use client"`).
- Official: https://motion.dev

### GSAP + ScrollTrigger
- Good at: precise timelines, scroll binding (`scrub`), pinning (`pin`), parallax, text splitting (SplitText), scrambling (ScrambleText), line drawing (DrawSVG).
- Not good at: small React-state-driven interactions (Motion is smoother there).
- Frameworks: any; framework-agnostic. In React, use `useGSAP()` from `@gsap/react`, which cleans up ScrollTrigger automatically when components unmount.
- Note: GSAP and all its plugins (including SplitText, ScrambleText, DrawSVG) are currently free; the license isn't a standard open-source license, so read the terms before commercial use.
- Official: https://gsap.com · license https://gsap.com/licensing/ · React https://gsap.com/resources/React/

### Lenis
- Good at: whole-page inertial smooth scrolling, synced with ScrollTrigger.
- Not good at: it doesn't animate anything; it only changes scroll feel.
- Frameworks: any.
- Note: wire Lenis's scroll event to `ScrollTrigger.update`, or scroll animations drift out of sync.
- Official: https://github.com/darkroomengineering/lenis

### Magic UI
- Good at: AI SaaS, product features, pricing, tech brands — border beams, shimmer text, spotlight cards, count-ups, fade-in entrances.
- Frameworks: **React only**, needs Tailwind CSS; components are added to the project as source via the shadcn CLI (not an npm package).
- License: MIT.
- Non-React projects: most effects can be rebuilt with CSS or vanilla Motion.
- Official: https://magicui.design

### React Bits
- Good at: hero, CTA, portfolios, techy backgrounds — text effects, animated backgrounds, magnetic buttons, cursor interactions, card effects; a large collection (400+ variants).
- Frameworks: **React only**; each component comes in four versions (JS / TS × CSS / Tailwind); added via the shadcn or jsrepo CLI.
- License: MIT + Commons Clause — usable in any website or product (including commercial), but the **components themselves may not be resold or redistributed** (including modified versions).
- Official: https://reactbits.dev

### Three.js / React Three Fiber
- Good at: programmatic 3D, particles, shaders, interactive 3D scenes.
- Not good at: letting designers adjust scenes without code (use Spline).
- Frameworks: Three.js anywhere; React Three Fiber is the React version.
- Note: high home-page load cost; prepare a static fallback for phones.
- Official: https://threejs.org

### Spline
- Good at: building 3D scenes by drag and drop in a browser editor, then embedding them without writing 3D code.
- Frameworks: any (`@splinetool/runtime`); React has `@splinetool/react-spline`.
- Note: the runtime isn't small, so lazy-load it; complex scenes slow phones down.
- Official: https://docs.spline.design

### Rive
- Good at: animations that change state with user input (state machines) — a character looking over on hover, switching expressions on click, product onboarding.
- Frameworks: any; React has an official package.
- Note: animation files are made in the Rive editor.
- Official: https://rive.app/docs

### Lottie
- Good at: playing vector animations designers made — loading, success messages, empty states, illustrations.
- Not good at: changing state with user input (use Rive).
- Frameworks: any (`lottie-web`); React has `lottie-react`.
- Note: asset sources (e.g. LottieFiles) have their own licenses; check before use.
- Official: https://airbnb.io/lottie/

## Installation rules

- Install only the packages the plan uses; never "install everything just in case".
- If one tool can do it all, don't use two: a site with only entrances and hover doesn't need GSAP; a site with only scroll animation doesn't need Motion.
- If the project already has an animation library, prefer it.
