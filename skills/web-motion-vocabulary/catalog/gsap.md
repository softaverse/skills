# GSAP

GSAP and all its plugins are currently free (the license isn't a standard open-source
license; read https://gsap.com/licensing/ before commercial use). Framework-agnostic; in
React use `useGSAP()` from `@gsap/react`, which cleans up when components unmount.
Plugins must be registered first with `gsap.registerPlugin()`.

Format: `**Name** — description → matching effect id · official docs`. Maintained by
hand, not synced by a script.

## Core

- **Tween / Timeline** — Tweens and timelines, putting several animations on one shared timeline; the backbone of pinned storytelling → `pinned`, `scrollzoom` · https://gsap.com/docs/v3/GSAP/Timeline/
- **gsap.context()** — Collects the animations created in a component so one `revert()` clears them all (including ScrollTrigger) · https://gsap.com/docs/v3/GSAP/gsap.context()/
- **gsap.matchMedia()** — Different animations per screen width or `prefers-reduced-motion`, cleaned up automatically when a condition stops matching · https://gsap.com/docs/v3/GSAP/gsap.matchMedia()/
- **gsap.quickTo()** — A high-performance tween for values updated over and over (like the cursor position) → `magnet` · https://gsap.com/docs/v3/GSAP/gsap.quickTo()/
- **React integration (useGSAP)** — The official way to use GSAP in React, and its cleanup rules · https://gsap.com/resources/React/

## Scroll

- **ScrollTrigger** — Triggers or drives (scrub) animations from scroll position, and can pin elements → `parallax`, `pinned`, `hscroll`, `scrollzoom`, `linedraw` · https://gsap.com/docs/v3/Plugins/ScrollTrigger/
- **ScrollSmoother** — GSAP's own smooth scrolling, deeply integrated with ScrollTrigger; use it or Lenis, not both → `smooth` · https://gsap.com/docs/v3/Plugins/ScrollSmoother/
- **ScrollToPlugin** — Smoothly scrolls to a position or element (anchor navigation) · https://gsap.com/docs/v3/Plugins/ScrollToPlugin/
- **Observer** — Unified detection of wheel, touch, and pointer gestures and direction, for "one scroll, one page" · https://gsap.com/docs/v3/Plugins/Observer/

## Text

- **SplitText** — Splits text into lines, words, and characters, optionally masked, for line-by-line or character-by-character entrances → `splitreveal` · https://gsap.com/docs/v3/Plugins/SplitText/
- **ScrambleTextPlugin** — Text turns into scrambled symbols, then resolves into the right content → `scramble` · https://gsap.com/docs/v3/Plugins/ScrambleTextPlugin/
- **TextPlugin** — Replaces text content character by character, for a typewriter effect · https://gsap.com/docs/v3/Plugins/TextPlugin/

## SVG and paths

- **DrawSVGPlugin** — Makes SVG lines look as if they're being drawn → `linedraw` · https://gsap.com/docs/v3/Plugins/DrawSVGPlugin/
- **MorphSVGPlugin** — Morphs one SVG shape into another · https://gsap.com/docs/v3/Plugins/MorphSVGPlugin/
- **MotionPathPlugin** — Moves elements along a path · https://gsap.com/docs/v3/Plugins/MotionPathPlugin/

## Layout and interaction

- **Flip** — Records positions before and after a layout change, then transitions smoothly (filtering, expanding, sorting) · https://gsap.com/docs/v3/Plugins/Flip/
- **Draggable** — Makes elements draggable and rotatable, with bounds and snapping · https://gsap.com/docs/v3/Plugins/Draggable/
- **InertiaPlugin** — Glides with inertia after release, based on velocity; often paired with Draggable · https://gsap.com/docs/v3/Plugins/InertiaPlugin/
- **Physics2DPlugin** — Projectile motion from velocity, angle, and gravity (confetti, debris) · https://gsap.com/docs/v3/Plugins/Physics2DPlugin/

## Easing and tools

- **Eases** — The built-in easing curves, deciding how an animation speeds up and slows down · https://gsap.com/docs/v3/Eases/
- **CustomEase** — Draw your own easing curve · https://gsap.com/docs/v3/Eases/CustomEase/
- **CustomBounce** — Custom bounces, including squash on landing · https://gsap.com/docs/v3/Eases/CustomBounce/
- **CustomWiggle** — Custom wiggles and shakes · https://gsap.com/docs/v3/Eases/CustomWiggle/
- **GSDevTools** — A timeline control panel for development, to inspect animations frame by frame · https://gsap.com/docs/v3/Plugins/GSDevTools/
