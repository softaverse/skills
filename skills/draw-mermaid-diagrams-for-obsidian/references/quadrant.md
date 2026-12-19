# Quadrant chart

```mermaid
quadrantChart
  title Feature priorities
  x-axis Low effort --> High effort
  y-axis Low value --> High value
  quadrant-1 Plan
  quadrant-2 Do first
  quadrant-3 Maybe later
  quadrant-4 Skip
  "Dark mode": [0.2, 0.35]
  "Single sign-on": [0.7, 0.85]
  "Fix checkout": [0.25, 0.9]
```

- Points go from 0 to 1: `[x, y]`. Quadrant 1 is top right, then counter-clockwise: 2 top left, 3 bottom left, 4 bottom right.
- Put names, axis and quadrant texts that are not plain English in double quotes: `x-axis "低成本" --> "高成本"`.
