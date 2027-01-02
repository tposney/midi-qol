# MidiQOL.economy

[midi-qol API](../README.md) / Namespaces / economy

MidiQOL.economy: the ledger, spend, refund, reset; what a use costs and why it can't be used now; whether its resources allow it now (usableNow); an activity's or item's uses, spell slots; the actor's policy per kind; cost and issue contributors

Defined in `module/services/economy/api.ts:15`

## Namespaces

| Name | Summary |
|---|---|
| [costContributors](economy-costContributors.md) | *no comment* |
| [issueContributors](economy-issueContributors.md) | *no comment* |
| [opportunity](economy-opportunity.md) | *no comment* |

## Index

| Name | Summary |
|---|---|
| [attackCoveredBy](#attackcoveredby) | The open attack that pays for this attack, if any (MidiQOL.economy.attackCoveredBy) |
| [attacksMax](#attacksmax) | The Attack action's attacks: flags.midi-qol.actions.attacksMax (a number from 1; features' effects upgrade it, limits downgrade it; 0: none), else what the actor's features give by identifier (items without the effect), else 1 |
| [budget](#budget) | A kind's budget for an actor (or a token's actor) |
| [checkMovement](#checkmovement) | A move checked against the budget: free (not counted), within it, or past it (warned or refused, as the setting says) |
| [cost](#cost) | What `activity` costs `actor` (MidiQOL.economy.cost) |
| [grantAttacks](#grantattacks) | *no comment* |
| [grantedAttacks](#grantedattacks) | The granted attacks open on the actor's windows |
| [isDisengaged](#isdisengaged) | Disengaged: midi's status, or Gambit's Premades' flag (CPR's Disengage items set it) |
| [isForcedAction](#isforcedaction) | Forced movement, in dnd5e's form: a movement action that uses none of the creature's movement (costMultiplier 0: dnd5e's fall, Foundry's displace, CAT's catForce, midi's forced) or a teleport. |
| [issues](#issues) | Why `activity` can't be used now (MidiQOL.economy.issues); `only`: those issue ids |
| [kinds](#kinds) | Every budget kind: midi's three, then the registered ones; given an actor, whether each is tracked for it |
| [ledger](#ledger) | The ledger for an actor or token: each budget kind's state (MidiQOL.economy.ledger) |
| [maxCastLevel](#maxcastlevel) | The highest level the actor has a slot left for (pact slots too); 0 for none |
| [movement](#movement) | The token's movement this turn, from the movement service (midi's: while its combat is running) |
| [openAttacks](#openattacks) | The creature's open attacks, in the order they pay: a Multiattack's plan, granted attacks, then the Attack action's |
| [policy](#policy) | The actor's economy policy for a budget kind: from Enforce actions / reactions / bonus actions |
| [refund](#refund) | Give one back (MidiQOL.economy.refund; a use undone): the count lowered, the window closed at none |
| [registerKind](#registerkind) | Adds a budget kind (MidiQOL.economy.registerKind); returns its removal |
| [reset](#reset) | Close the kind's window (MidiQOL.economy.reset): a rest, or setReactionUsed(actor, false) |
| [spellSlots](#spellslots) | The actor's spell slots with a maximum, levels 1–9 then the pact slots (MidiQOL.economy.spellSlots) |
| [spend](#spend) | Spends a kind (MidiQOL.economy.spend): opens the window or raises its count; `count` 0 only sets `counters`. |
| [standUp](#standup) | A prone creature stands where it is (half its speed in combat; free out of combat) |
| [takeDash](#takedash) | A Dash taken: counted on the turn window and the Dashing status set |
| [takeDisengage](#takedisengage) | A Disengage taken: the Disengaged status until the turn's end |
| [usableNow](#usablenow) | Whether the creature could use the activity now, the action economy aside (MidiQOL.economy.usableNow): dnd5e allows it, an attuned item, a prepared spell with a slot of its level or higher, and dnd5e's consumption check passes (uses, quantity). |
| [uses](#uses) | The uses that count for an activity or item (MidiQOL.economy.uses): an activity's own when it has them, else its item's; an item's. |

## Functions

### attackCoveredBy

```ts
attackCoveredBy(actor: Actor.Implementation, activity: Activity, workflow?: Workflow): OpenAttack | undefined
```

The open attack that pays for this attack, if any (MidiQOL.economy.attackCoveredBy)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the attacker |
| `activity` | `Activity` | the attack |
| `workflow?` | `Workflow` | its use, when there is one |

**Returns** `OpenAttack | undefined`

Defined in `module/services/economy/openAttacks.ts:61`

### attacksMax

```ts
attacksMax(actor: Actor.Implementation): number
```

The Attack action's attacks: flags.midi-qol.actions.attacksMax (a number from 1; features' effects upgrade it, limits downgrade it; 0: none), else what the actor's features give by identifier (items without the effect), else 1

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` |  |

**Returns** `number`

Defined in `module/services/economy/cost.ts:84`

### budget

```ts
budget(ref: ActorRef, kindId: BudgetKindId): BudgetState
```

A kind's budget for an actor (or a token's actor)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `ref` | `ActorRef` | the actor, or a token for its actor |
| `kindId` | `BudgetKindId` | the budget kind's id |

**Returns** `BudgetState`

Defined in `module/services/economy/ledger.ts:281`

### checkMovement

```ts
checkMovement(token: TokenDocument.Implementation, move: PlannedMove, options?: { gm?: boolean, policy?: string }): MoveVerdict
```

A move checked against the budget: free (not counted), within it, or past it (warned or refused, as the setting says)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `token` | `TokenDocument.Implementation` | the token moving |
| `move` | `PlannedMove` | the planned move: its method, its passed and pending waypoints and their costs |
| `options?` | `{ gm?: boolean, policy?: string }` | `gm`: whether the mover is a GM (default: this user); `policy`: used in place of the Enforce movement setting. Default `{}` |

**Returns** `MoveVerdict`

Defined in `module/services/economy/movement.ts:183`

### cost

```ts
cost(activity: Activity, workflow?: Workflow): UseCost
```

What `activity` costs `actor` (MidiQOL.economy.cost)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity` | the activity used |
| `workflow?` | `Workflow` | the use's workflow, when there is one: its actor is the one charged |

**Returns** `UseCost`

Defined in `module/services/economy/cost.ts:61`

### grantAttacks

```ts
grantAttacks(actor: Actor.Implementation, grant: AttackGrant): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` |  |
| `grant` | `AttackGrant` |  |

**Returns** `Promise<void>`

Defined in `module/services/economy/cost.ts:121`

### grantedAttacks

```ts
grantedAttacks(actor: Actor.Implementation): AttackGrant[]
```

The granted attacks open on the actor's windows

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor whose windows are read |

**Returns** `AttackGrant[]`

Defined in `module/services/economy/cost.ts:134`

### isDisengaged

```ts
isDisengaged(actor: Actor.Implementation | null | undefined): boolean
```

Disengaged: midi's status, or Gambit's Premades' flag (CPR's Disengage items set it)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` | the actor asked about; false without one |

**Returns** `boolean`

Defined in `module/services/economy/movement.ts:130`

### isForcedAction

```ts
isForcedAction(action: string | undefined | null, token?: TokenDocument.Implementation): boolean
```

Forced movement, in dnd5e's form: a movement action that uses none of the creature's movement (costMultiplier 0: dnd5e's fall, Foundry's displace, CAT's catForce, midi's forced) or a teleport. It costs nothing and never provokes.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `action` | `string \| undefined \| null` | the movement action's id (a key of CONFIG.Token.movement.actions) |
| `token?` | `TokenDocument.Implementation` | the token moved, given to the action's cost function |

**Returns** `boolean`

Defined in `module/services/economy/movement.ts:154`

### issues

```ts
issues(activity: Activity, options?: { workflow?: Workflow, target?: TokenDocument.Implementation, only?: readonly string[] }): Promise<UseIssue[]>
```

Why `activity` can't be used now (MidiQOL.economy.issues); `only`: those issue ids

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity` | the activity to be used |
| `options?` | `{ workflow?: Workflow, target?: TokenDocument.Implementation, only?: readonly string[] }` | `workflow`: the use's workflow; `target`: the token it would be used on; `only`: the issue ids wanted. Default `{}` |

**Returns** `Promise<UseIssue[]>`

Defined in `module/services/economy/issues.ts:75`

### kinds

```ts
kinds(ref?: ActorRef): { id: BudgetKindId, label: string, img?: string, core: boolean, tracked?: boolean }[]
```

Every budget kind: midi's three, then the registered ones; given an actor, whether each is tracked for it

**Parameters**

| Name | Type | Description |
|---|---|---|
| `ref?` | `ActorRef` | an actor, or a token for its actor |

**Returns** `{ id: BudgetKindId, label: string, img?: string, core: boolean, tracked?: boolean }[]`

Defined in `module/services/economy/ledger.ts:94`

### ledger

```ts
ledger(ref: ActorRef): Record<CoreBudgetKindId, BudgetState> & Record<string, BudgetState>
```

The ledger for an actor or token: each budget kind's state (MidiQOL.economy.ledger)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `ref` | `ActorRef` | the actor, or a token for its actor |

**Returns** `Record<CoreBudgetKindId, BudgetState> & Record<string, BudgetState>`

Defined in `module/services/economy/ledger.ts:297`

### maxCastLevel

```ts
maxCastLevel(actor: Actor.Implementation): number
```

The highest level the actor has a slot left for (pact slots too); 0 for none

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` |  |

**Returns** `number`

Defined in `module/utils.ts:4453`

### movement

```ts
movement(ref: MovementRef, action?: string): MovementState | undefined
```

The token's movement this turn, from the movement service (midi's: while its combat is running)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `ref` | `MovementRef` | the token, or an actor for its token |
| `action?` | `string` | the movement action (default: the token's) |

**Returns** `MovementState | undefined`

Defined in `module/services/economy/movement.ts:99`

### openAttacks

```ts
openAttacks(actor: Actor.Implementation): OpenAttack[]
```

The creature's open attacks, in the order they pay: a Multiattack's plan, granted attacks, then the Attack action's

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the creature |

**Returns** `OpenAttack[]`

Defined in `module/services/economy/openAttacks.ts:34`

### policy

```ts
policy(actor: Actor.Implementation, kind: BudgetKindId): EconomyPolicy
```

The actor's economy policy for a budget kind: from Enforce actions / reactions / bonus actions

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor; a setting may name its type |
| `kind` | `BudgetKindId` | the budget kind |

**Returns** `EconomyPolicy`

Defined in `module/services/economy/issues.ts:60`

### refund

```ts
refund(ref: ActorRef, kindId: BudgetKindId): Promise<void>
```

Give one back (MidiQOL.economy.refund; a use undone): the count lowered, the window closed at none

**Parameters**

| Name | Type | Description |
|---|---|---|
| `ref` | `ActorRef` | the actor, or a token for its actor |
| `kindId` | `BudgetKindId` | the budget kind's id |

**Returns** `Promise<void>`

Defined in `module/services/economy/ledger.ts:361`

### registerKind

```ts
registerKind(definition: BudgetKindDefinition): () => void
```

Adds a budget kind (MidiQOL.economy.registerKind); returns its removal

**Parameters**

| Name | Type | Description |
|---|---|---|
| `definition` | `BudgetKindDefinition` | the kind's id, label, image, default budget and which actors it is tracked for |

**Returns** `() => void`

Defined in `module/services/economy/ledger.ts:79`

### reset

```ts
reset(ref: ActorRef, kindId: BudgetKindId): Promise<void>
```

Close the kind's window (MidiQOL.economy.reset): a rest, or setReactionUsed(actor, false)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `ref` | `ActorRef` | the actor, or a token for its actor |
| `kindId` | `BudgetKindId` | the budget kind's id |

**Returns** `Promise<void>`

Defined in `module/services/economy/ledger.ts:379`

### spellSlots

```ts
spellSlots(actor: Actor.Implementation | null | undefined): SpellSlot[]
```

The actor's spell slots with a maximum, levels 1–9 then the pact slots (MidiQOL.economy.spellSlots)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` |  |

**Returns** `SpellSlot[]`

Defined in `module/utils.ts:4440`

### spend

```ts
spend(ref: ActorRef, kindId: BudgetKindId, options?: { count?: number, counters?: WindowCounters, grants?: WindowGrant[] }): Promise<void>
```

Spends a kind (MidiQOL.economy.spend): opens the window or raises its count; `count` 0 only sets `counters`. The reaction and bonus action pre hooks may cancel (they get the marker as it would be). Nothing outside a combat.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `ref` | `ActorRef` | the actor, or a token for its actor |
| `kindId` | `BudgetKindId` | the budget kind's id |
| `options?` | `{ count?: number, counters?: WindowCounters, grants?: WindowGrant[] }` | `count`: how many are spent (default 1); `counters`: the window's counters to set; `grants`: the window's granted attacks, in place of those it has. Default `{}` |

**Returns** `Promise<void>`

Defined in `module/services/economy/ledger.ts:331`

### standUp

```ts
standUp(ref: TokenDocument.Implementation): Promise<boolean>
```

A prone creature stands where it is (half its speed in combat; free out of combat)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `ref` | `TokenDocument.Implementation` | the prone creature's token |

**Returns** `Promise<boolean>`

Defined in `module/services/economy/prone.ts:79`

### takeDash

```ts
takeDash(actor: Actor.Implementation): Promise<void>
```

A Dash taken: counted on the turn window and the Dashing status set

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor dashing |

**Returns** `Promise<void>`

Defined in `module/services/economy/movement.ts:112`

### takeDisengage

```ts
takeDisengage(actor: Actor.Implementation): Promise<void>
```

A Disengage taken: the Disengaged status until the turn's end

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor disengaging |

**Returns** `Promise<void>`

Defined in `module/services/economy/movement.ts:122`

### usableNow

```ts
usableNow(activity: UsableActivity, actor?: Actor.Implementation | undefined, options?: { ignoreSpellLimits?: boolean }): Promise<boolean>
```

Whether the creature could use the activity now, the action economy aside (MidiQOL.economy.usableNow): dnd5e allows it, an attuned item, a prepared spell with a slot of its level or higher, and dnd5e's consumption check passes (uses, quantity). A forward (dnd5e's free casting of a granted spell) is checked as the activity it forwards to, paying the forward's consumption, with no slot.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `UsableActivity` | the activity |
| `actor?` | `Actor.Implementation \| undefined` | the creature (default: the activity's). Default `activity.actor ?? undefined` |
| `options?` | `{ ignoreSpellLimits?: boolean }` | `ignoreSpellLimits`: a spell's preparation, slot and consumption not checked (*Ignore spell reaction restriction*). Default `{}` |

**Returns** `Promise<boolean>`

Defined in `module/lib/usableNow.ts:19`

### uses

```ts
uses(document: Activity | Item.Implementation | null | undefined, options?: { itemOnly?: boolean }): Uses | undefined
```

The uses that count for an activity or item (MidiQOL.economy.uses): an activity's own when it has them, else its item's; an item's. None when neither has a maximum.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `document` | `Activity \| Item.Implementation \| null \| undefined` | an activity or an item |
| `options?` | `{ itemOnly?: boolean }` | `itemOnly`: an activity's item's uses, not its own. Default `{}` |

**Returns** `Uses | undefined`

Defined in `module/lib/usableNow.ts:86`
