### Engine departures

| Scenario           | Path                | Bootstrap | Engine   | Reason                                                                             | Proof                                                                             |
| ------------------ | ------------------- | --------- | -------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| dropdown:placement | reference::anchor   | false     | true     | Inherits anchor-placement: the reference owns an anchor name.                      | Dropdown.test.ts: proves placement and typed detail departures in both directions |
| dropdown:placement | floating::position  | absolute  | fixed    | Inherits anchor-placement: the menu uses ordinary-layer fixed anchors.             | Dropdown.test.ts: proves placement and typed detail departures in both directions |
| dropdown:placement | floating::transform | true      | false    | Inherits anchor-placement: correction uses translate instead of Popper transform.  | Dropdown.test.ts: proves placement and typed detail departures in both directions |
| dropdown:placement | floating::area      | false     | true     | Inherits anchor-placement: the menu resolves a logical anchor area.                | Dropdown.test.ts: proves placement and typed detail departures in both directions |
| dropdown:detail    | $::typed-detail     | false     | true     | Typed detail accompanies the unchanged legacy relatedTarget.                       | Dropdown.test.ts: proves placement and typed detail departures in both directions |
| dropdown:restore   | floating::position  | <absent>  | relative | Inherits placement-restore: destruction restores the menu's original declarations. | Dropdown.test.ts: proves placement and typed detail departures in both directions |
| dropdown:restore   | floating::top       | <absent>  | 11px     | Inherits placement-restore: destruction restores the menu's original declarations. | Dropdown.test.ts: proves placement and typed detail departures in both directions |
| dropdown:restore   | floating::placement | <absent>  | original | Inherits placement-restore: destruction restores the menu's original attribute.    | Dropdown.test.ts: proves placement and typed detail departures in both directions |
