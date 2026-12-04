# MidiQOL.hud

[midi-qol API](../README.md) / Namespaces / hud

The HUD registry by role (combat, party, turn order): register a HUD, and read or set the table's and each player's choice.

Defined in `module/services/turnModel/hud.ts:227`

## Index

| Name | Summary |
|---|---|
| [active](#active) | *no comment* |
| [choice](#choice) | *no comment* |
| [choose](#choose) | *no comment* |
| [chooseForTable](#choosefortable) | *no comment* |
| [cycle](#cycle) | *no comment* |
| [list](#list) | *no comment* |
| [openSettings](#opensettings) | midi's Turn HUD window; set by apps/TurnHudConfig.ts |
| [playerChoice](#playerchoice) | *no comment* |
| [refresh](#refresh) | *no comment* |
| [register](#register) | *no comment* |
| [roles](#roles) | *no comment* |
| [switcher](#switcher) | The switcher menu at an element (a HUD's own switcher button); set by apps/TurnHudConfig.ts |
| [tableChoice](#tablechoice) | *no comment* |
| [token](#token) | *no comment* |

## Functions

### active

```ts
active(role?: HudRole): { id: string, provider: HudProvider } | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `role?` | `HudRole` | Default `"combat"` |

**Returns** `{ id: string, provider: HudProvider } | undefined`

Defined in `module/services/turnModel/hud.ts:228`

### choice

```ts
choice(role?: HudRole, userId?: string): string
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `role?` | `HudRole` | Default `"combat"` |
| `userId?` | `string` | Default `game.userId ?? ""` |

**Returns** `string`

Defined in `module/services/turnModel/hud.ts:228`

### choose

```ts
choose(id: string, role?: HudRole, userId?: string): Promise<undefined>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `role?` | `HudRole` | Default `"combat"` |
| `userId?` | `string` | Default `game.userId ?? ""` |

**Returns** `Promise<undefined>`

Defined in `module/services/turnModel/hud.ts:229`

### chooseForTable

```ts
chooseForTable(id: string, role: HudRole): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `role` | `HudRole` |  |

**Returns** `Promise<void>`

Defined in `module/services/turnModel/hud.ts:229`

### cycle

```ts
cycle(): Promise<void>
```

*No comment in the source.*

**Returns** `Promise<void>`

Defined in `module/services/turnModel/hud.ts:229`

### list

```ts
list(role?: HudRole): { id: string, label: string, role: HudRole, available: boolean }[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `role?` | `HudRole` |  |

**Returns** `{ id: string, label: string, role: HudRole, available: boolean }[]`

Defined in `module/services/turnModel/hud.ts:228`

### openSettings

```ts
openSettings(): void
```

midi's Turn HUD window; set by apps/TurnHudConfig.ts

**Returns** `void`

Defined in `module/services/turnModel/hud.ts:237`

### playerChoice

```ts
playerChoice(role?: HudRole, userId?: string): string
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `role?` | `HudRole` | Default `"combat"` |
| `userId?` | `string` | Default `game.userId ?? ""` |

**Returns** `string`

Defined in `module/services/turnModel/hud.ts:228`

### refresh

```ts
refresh(): Promise<void>
```

*No comment in the source.*

**Returns** `Promise<void>`

Defined in `module/services/turnModel/hud.ts:229`

### register

```ts
register(id: string, provider: HudProvider): () => void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `provider` | `HudProvider` |  |

**Returns** `() => void`

Defined in `module/services/turnModel/hud.ts:228`

### switcher

```ts
switcher(anchor: HTMLElement, role?: HudRole): void
```

The switcher menu at an element (a HUD's own switcher button); set by apps/TurnHudConfig.ts

**Parameters**

| Name | Type | Description |
|---|---|---|
| `anchor` | `HTMLElement` | the element the menu opens above; a second call closes an open menu |
| `role?` | `HudRole` |  |

**Returns** `void`

Defined in `module/services/turnModel/hud.ts:235`

### tableChoice

```ts
tableChoice(role: HudRole): string
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `role` | `HudRole` |  |

**Returns** `string`

Defined in `module/services/turnModel/hud.ts:229`

### token

```ts
token(): TokenDocument.Implementation | undefined
```

*No comment in the source.*

**Returns** `TokenDocument.Implementation | undefined`

Defined in `module/services/turnModel/hud.ts:229`

## Variables

### roles

```ts
roles: readonly HudRole[]
```

*No comment in the source.*

Defined in `module/services/turnModel/hud.ts:230`
