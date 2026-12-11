# MidiQOL.economy.opportunity

[midi-qol API](../README.md) / Namespaces / economy.opportunity

*No comment in the source.*

Defined in `module/services/economy/api.ts:25`

## Index

| Name | Summary |
|---|---|
| [footprintDistance](#footprintdistance) | Distance between two token footprints at given positions (a path's points before the move happens), nearest space to nearest space (diagonals by the scene's rule); gridless, edge to edge, or as squares with *Gridded gridless*. |
| [meleeReach](#meleereach) | The longest reach of the creature's melee attacks (equipped weapons, natural weapons, a feature's attack); 5 ft at least |
| [possibleReactors](#possiblereactors) | The hostiles that could take an opportunity attack at the mover now: in its combat, a reaction left, seeing it, a melee attack |
| [provokes](#provokes) | Whether the mover's leaving the reactor's reach provokes it (the "doesn't provoke" rules above) |

## Functions

### footprintDistance

```ts
footprintDistance(a: Position, b: Position): number
```

Distance between two token footprints at given positions (a path's points before the move happens), nearest space to nearest space (diagonals by the scene's rule); gridless, edge to edge, or as squares with *Gridded gridless*. Placed tokens are measured by the distance service (getDistance).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `a` | `Position` | one footprint: its position, elevation and size in grid spaces |
| `b` | `Position` | the other footprint |

**Returns** `number`

Defined in `module/services/economy/opportunity.ts:43`

### meleeReach

```ts
meleeReach(actor: Actor.Implementation | null | undefined): number
```

The longest reach of the creature's melee attacks (equipped weapons, natural weapons, a feature's attack); 5 ft at least

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` | the creature; 5 without one |

**Returns** `number`

Defined in `module/services/economy/reach.ts:9`

### possibleReactors

```ts
possibleReactors(mover: TokenDocument.Implementation): { token: TokenDocument.Implementation, reach: number }[]
```

The hostiles that could take an opportunity attack at the mover now: in its combat, a reaction left, seeing it, a melee attack

**Parameters**

| Name | Type | Description |
|---|---|---|
| `mover` | `TokenDocument.Implementation` | the token moving |

**Returns** `{ token: TokenDocument.Implementation, reach: number }[]`

Defined in `module/services/economy/opportunity.ts:111`

### provokes

```ts
provokes(mover: TokenDocument.Implementation, reactor: TokenDocument.Implementation, data: OpportunityData): Promise<boolean>
```

Whether the mover's leaving the reactor's reach provokes it (the "doesn't provoke" rules above)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `mover` | `TokenDocument.Implementation` | the token moving |
| `reactor` | `TokenDocument.Implementation` | the token whose reach it leaves |
| `data` | `OpportunityData` | `movementAction`: the move's movement action; `forced`: forced movement, which never provokes |

**Returns** `Promise<boolean>`

Defined in `module/services/economy/opportunity.ts:81`
