# Sequence diagram

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant W as Web
  participant A as Auth server
  U->>W: Log in
  W->>+A: POST /token
  alt valid
    A-->>W: 200 + token
  else wrong password
    A-->>W: 401
  end
  deactivate A
  Note over U,W: Session starts
```

| Syntax | Meaning |
|---|---|
| `A->>B: text` | Call |
| `A-->>B: text` | Reply (dashed) |
| `A-)B: text` | Async message |
| `A-xB: text` | Lost message |
| `A->>+B:` / `B-->>-A:` | Start / end the activation bar |
| `alt … else … end` | Either, or |
| `opt … end` | Only if |
| `loop … end` | Repeat |
| `par … and … end` | At the same time |
| `Note right of A: text` | Note; also `left of`, `over A,B` |

Activate and deactivate in pairs; in an `alt`, put `deactivate` after the block instead of `-` in each branch.
