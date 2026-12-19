# Gantt chart

```mermaid
gantt
  title Website launch
  dateFormat YYYY-MM-DD
  axisFormat %m/%d
  excludes weekends
  section Design
    Wireframes :done, wire, 2026-01-05, 5d
    Visual design :active, visual, after wire, 7d
  section Build
    Frontend :crit, front, after visual, 10d
    Launch :milestone, after front, 0d
```

- A task: `name :tags, id, start, length`. Tags are `done`, `active`, `crit`, `milestone`; all are optional.
- Start is a date or `after id`; length is `5d`, `2w` or an end date.
- No colon in a task name.
