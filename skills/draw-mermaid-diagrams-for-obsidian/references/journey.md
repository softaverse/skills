# User journey

```mermaid
journey
  title Buying a ticket
  section Find
    Search for an event: 4: Visitor
    Compare seats: 2: Visitor
  section Pay
    Enter card details: 3: Visitor
    Receive ticket: 5: Visitor, System
```

A step: `name: score: who, who`. The score goes from 1 (bad) to 5 (good). No colon in a step name.
