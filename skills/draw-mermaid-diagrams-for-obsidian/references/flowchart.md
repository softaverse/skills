# Flowchart

```mermaid
flowchart TD
  start(["Start"]) --> check{"Paid?"}
  check -->|Yes| ship["Ship order"]
  check -->|No| remind["Send reminder"]
  remind -.-> check
  ship --> db[("Orders")]
```

## Direction

`TD` / `TB` top to bottom, `LR` left to right, `RL` right to left, `BT` bottom to top. `TD` suits hierarchies and long
flows, `LR` short pipelines.

## Nodes

| Syntax | Shape | Typical use |
|---|---|---|
| `A["Text"]` | Rectangle | Step, service |
| `A("Text")` | Rounded rectangle | Step |
| `A(["Text"])` | Stadium | Start, end |
| `A{"Text"}` | Diamond | Decision |
| `A[("Text")]` | Cylinder | Database |
| `A(("Text"))` | Circle | Connector |
| `A[["Text"]]` | Subroutine | Process drawn elsewhere |
| `A{{"Text"}}` | Hexagon | Preparation |
| `A[/"Text"/]` | Parallelogram | Input, output |
| `A>"Text"]` | Flag | Note, event |

## Edges

| Syntax | Meaning |
|---|---|
| `A --> B` | Arrow |
| `A --- B` | Line without arrow |
| `A -.-> B` | Dashed arrow (async, optional) |
| `A ==> B` | Thick arrow (main path) |
| `A -->|label| B` | Arrow with a label |
| `A --> B & C` | One to several |

## Groups

```mermaid
flowchart LR
  user["User"] --> api
  subgraph backend["Backend"]
    api["API"] --> db[("Database")]
  end
```

## Links to notes (Obsidian)

A node whose text is the name of a note becomes a link with the class `internal-link`:

```mermaid
flowchart LR
  A["Project plan"] --> B["Meeting notes"]
  class A,B internal-link;
```
