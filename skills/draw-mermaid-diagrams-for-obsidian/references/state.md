# State diagram

```mermaid
stateDiagram-v2
  [*] --> Pending
  Pending --> Paid : payment received
  Pending --> Cancelled : 30 min timeout
  state Paid {
    [*] --> Packing
    Packing --> Shipped : picked up
  }
  Paid --> [*]
  Cancelled --> [*]
```

- `[*]` is the start as a source and the end as a target.
- A name with spaces: `state "Waiting for payment" as waiting`.
- A decision: `state check <<choice>>`, then one labelled arrow per outcome.
- Two things at once inside a state: separate them with `--`.
