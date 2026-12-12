# Motion

Motion (formerly Framer Motion), MIT licensed. There's a vanilla JS version (`motion`), a
React version (`motion/react`), and a Vue version. In the Next.js App Router it must live
in a Client Component (`"use client"`).

Format: `**Name** — description → matching effect id · official docs`. Maintained by
hand, not synced by a script.

## Vanilla JS (works on any site)

- **animate()** — Animates elements or values, with springs and timeline sequences → `stagger`, `countup` · https://motion.dev/docs/animate
- **inView()** — Fires when an element enters the viewport, with optional cleanup when it leaves → `reveal`, `countup` · https://motion.dev/docs/inview
- **scroll()** — Binds animation to scroll progress, using the browser's native ScrollTimeline where available · https://motion.dev/docs/scroll
- **hover()** — Handles mouse hover, automatically ignoring fake hovers from touch → `spring` · https://motion.dev/docs/hover
- **press()** — Handles press and release, including keyboard → `spring` · https://motion.dev/docs/press
- **stagger()** — Delays a group of elements in sequence → `stagger` · https://motion.dev/docs/stagger
- **spring** — Spring physics, giving motion weight and bounce → `spring` · https://motion.dev/docs/spring

## React

- **motion components** — `<motion.div>` declares animation through props; the core of the React version · https://motion.dev/docs/react-motion-component
- **Animation basics** — Using `initial`, `animate`, `transition`, and variants · https://motion.dev/docs/react-animation
- **AnimatePresence** — Lets components play an exit animation when removed · https://motion.dev/docs/react-animate-presence
- **Layout animations** — Automatically tweens layout changes (expanding, reordering, moving); just add the `layout` prop · https://motion.dev/docs/react-layout-animations
- **Scroll animations** — Scroll-triggered and scroll-linked animation in React → `reveal`, `parallax` · https://motion.dev/docs/react-scroll-animations
- **useScroll** — Reads scroll progress; pair with useTransform for parallax or progress bars → `parallax` · https://motion.dev/docs/react-use-scroll
- **useTransform** — Maps one value (like scroll progress) onto another (offset, opacity) → `parallax`, `scrollzoom` · https://motion.dev/docs/react-use-transform
- **useSpring** — Makes a value follow with spring inertia → `magnet` · https://motion.dev/docs/react-use-spring
- **useInView** — Whether an element is in the viewport → `reveal` · https://motion.dev/docs/react-use-in-view
- **useAnimate** — Imperative control of animation sequences in React · https://motion.dev/docs/react-use-animate
- **Gestures** — Gesture states such as `whileHover`, `whileTap`, `whileFocus` → `spring` · https://motion.dev/docs/react-gestures
- **Drag** — Dragging, with bounds, inertia, and snapping · https://motion.dev/docs/react-drag
- **Reorder** — Drag-to-reorder lists · https://motion.dev/docs/react-reorder
