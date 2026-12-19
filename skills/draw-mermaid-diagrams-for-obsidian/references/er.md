# ER diagram

```mermaid
erDiagram
  USER ||--o{ ORDER : places
  ORDER ||--|{ ORDER_ITEM : contains
  PRODUCT ||--o{ ORDER_ITEM : "is in"
  USER {
    int id PK
    string email UK "login name"
  }
  ORDER {
    int id PK
    int user_id FK
    datetime created_at
  }
```

| Left | Right | How many |
|---|---|---|
| `\|\|` | `\|\|` | Exactly one |
| `\|o` | `o\|` | Zero or one |
| `}\|` | `\|{` | One or more |
| `}o` | `o{` | Zero or more |

- `--` identifying (solid), `..` non-identifying (dashed). In the table, `\|` stands for a plain `|`.
- Every relation needs a label after `:`; quote it when it has spaces.
- Attributes: `type name`, then optional `PK`, `FK`, `UK`, then an optional quoted comment. Types take no spaces.
