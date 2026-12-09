# MidiQOL.playerWaits

[midi-qol API](../README.md) / Namespaces / playerWaits

Waits on a player's answer (a save, check, reaction or bonus): begun and settled by the holder, shown to the GMs, who can answer for the player

Defined in `midi-qol.ts:407`

## Index

| Name | Summary |
|---|---|
| [begin](#begin) | Begin a wait on a player: the GM sees it in the player list and can answer for them with one of its choices. |
| [claim](#claim) | Claim a wait for the player's own answer, before acting on it (using a reaction): false when the GM or a disconnect has already settled it, so the player's answer is dropped. |
| [endOwnedBy](#endownedby) | End the waits an owner (a workflow) began and no longer needs: it was removed before they were answered. |
| [known](#known) | *no comment* |
| [settle](#settle) | Settle a wait on the client holding it. |
| [track](#track) | Track a request that waits on a player. |

## Functions

### begin

```ts
begin(spec: WaitSpec<T>): PlayerWait<T> | undefined
```

Begin a wait on a player: the GM sees it in the player list and can answer for them with one of its choices. Returns undefined for a GM (they answer on their own screen) or a spec without choices. End it when the player answers or it is no longer needed; the GM's answer arrives through `settled`. The first answer wins: claim the wait (claimPlayerWait) on the player's client before acting on their answer.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `spec` | `WaitSpec<T>` | the wait: its kind, the player and creature, what is asked, and the choices the GM can answer with |

**Returns** `PlayerWait<T> | undefined`

Defined in `module/lib/playerWaits.ts:165`

### claim

```ts
claim(ref: WaitRef | undefined): Promise<boolean>
```

Claim a wait for the player's own answer, before acting on it (using a reaction): false when the GM or a disconnect has already settled it, so the player's answer is dropped.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `ref` | `WaitRef \| undefined` | the wait's reference, as the request carried it; none (an untracked request) is always claimed |

**Returns** `Promise<boolean>`

Defined in `module/lib/playerWaits.ts:327`

### endOwnedBy

```ts
endOwnedBy(owner: object): void
```

End the waits an owner (a workflow) began and no longer needs: it was removed before they were answered.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `owner` | `object` | the object given as the waits' `owner` |

**Returns** `void`

Defined in `module/lib/playerWaits.ts:284`

### known

```ts
known(): WaitInfo[]
```

*No comment in the source.*

**Returns** `WaitInfo[]`

Defined in `module/lib/playerWaits.ts:117`

### settle

```ts
settle(id: string, choice: WaitChoice): Promise<boolean>
```

Settle a wait on the client holding it.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the wait's id |
| `choice` | `WaitChoice` | the choice to settle it with; one the wait doesn't have settles it with its first |

**Returns** `Promise<boolean>`

Defined in `module/lib/playerWaits.ts:312`

### track

```ts
track(spec: WaitSpec<T>, start: (ref: WaitRef | undefined) => Promise<T>): Promise<T>
```

Track a request that waits on a player. `start` sends the request (given the wait's reference, undefined when it is not tracked) and returns its promise. Returns a promise that settles with the player's answer, or with the value of the choice the GM (or a disconnect) settles it with, whichever comes first.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `spec` | `WaitSpec<T>` | the wait, as for beginPlayerWait |
| `start` | `(ref: WaitRef \| undefined) => Promise<T>` | sends the request, given the wait's reference (undefined when not tracked); returns the player's answer |

**Returns** `Promise<T>`

Defined in `module/lib/playerWaits.ts:228`
