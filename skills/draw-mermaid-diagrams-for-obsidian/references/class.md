# Class diagram

```mermaid
classDiagram
  class Order {
    +String id
    -int total
    +pay() bool
  }
  class Payment {
    <<interface>>
    +charge(int amount)
  }
  Order "1" *-- "1..*" OrderItem : contains
  Payment <|.. CardPayment
  Order ..> Payment : uses
```

| Syntax | Relation |
|---|---|
| `Parent <\|-- Child` | Inheritance |
| `Interface <\|.. Class` | Implements |
| `Whole *-- Part` | Composition |
| `Whole o-- Part` | Aggregation |
| `A --> B` | Association |
| `A ..> B` | Dependency |

Visibility: `+` public, `-` private, `#` protected. Generics: `List~String~`. In the table, `\|` stands for a plain `|`.
