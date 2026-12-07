# Class TrapWorkflow

[midi-qol API](../README.md) / Classes / TrapWorkflow

A use of an activity by a trap: started when constructed, with attack and damage rolls fast-forwarded, on the given targets rather than the player's; an area activity's template is placed at the given location.

Extends `Workflow`: only its own members are listed here.

Defined in `module/Workflow.ts:7592`

## Index

| Name | Summary |
|---|---|
| [static flowId](#static-flowid) | *no comment* |
| [stateAfter](#stateafter) | Where a suspended workflow goes when `event` arrives: by the state it waits in, else that state again |
| [targetsPassedToConstructor](#targetspassedtoconstructor) | *no comment* |
| [templateLocation](#templatelocation) | *no comment* |
| [workflowType](#workflowtype) | *no comment* |

## Properties and accessors

### static flowId

```ts
static flowId: string
```

*No comment in the source.*

Defined in `module/Workflow.ts:7593`

### targetsPassedToConstructor

```ts
targetsPassedToConstructor: boolean
```

*No comment in the source.*

Defined in `module/Workflow.ts:7595`

### templateLocation

```ts
templateLocation: { x: number, y: number, direction?: number, removeDelay?: number } | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:7594`

### workflowType

```ts
workflowType: string
```

*No comment in the source.*

Defined in `module/Workflow.ts:7619`

## Methods

### stateAfter

```ts
stateAfter(event: WorkflowEvent): WorkflowState
```

Where a suspended workflow goes when `event` arrives: by the state it waits in, else that state again

**Parameters**

| Name | Type | Description |
|---|---|---|
| `event` | `WorkflowEvent` | the roll made, or no damage to roll |

**Returns** `WorkflowState`

Defined in `module/Workflow.ts:7621`
