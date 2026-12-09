# Class DummyWorkflow

[midi-qol API](../README.md) / Classes / DummyWorkflow

A workflow that never runs its steps (every step suspends): it gives code outside a use a workflow's data to read, such as macro data or what an attacker and target can see.

Extends `Workflow`: only its own members are listed here.

Defined in `module/Workflow.ts:7643`

## Index

| Name | Summary |
|---|---|
| [actor](#actor) | *no comment* |
| [performState](#performstate) | Run the workflow from `newState` (a step id or a state method) until it suspends or ends. |

## Properties and accessors

### actor

```ts
actor: Actor.Implementation
```

*No comment in the source.*

Defined in `module/Workflow.ts:7655`

## Methods

### performState

```ts
performState(newState: WorkflowState): Promise<void>
```

Run the workflow from `newState` (a step id or a state method) until it suspends or ends. On each move to a new step: the old step's post pass and hook, then the new step's pre pass and hook (either can cancel or abort).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `newState` | `WorkflowState` | the step to start from: a step id or a state method |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:7659`
