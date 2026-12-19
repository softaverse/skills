# Git graph

```mermaid
gitGraph
  commit id: "init"
  branch develop
  checkout develop
  commit id: "feature A"
  commit id: "feature B"
  checkout main
  merge develop tag: "v1.0.0"
  commit id: "hotfix" type: HIGHLIGHT
```

- The first branch is `main`. Create a branch before `checkout`, and commit on it before merging.
- `cherry-pick id: "…"` copies a commit of another branch.
- Commit types: `NORMAL`, `REVERSE`, `HIGHLIGHT`.
