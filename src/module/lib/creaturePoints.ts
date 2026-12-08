import { cancellable, definePoint, stopped, type Cancellable } from "../api/contracts.js";

/*
 * Points outside a use: where something is about to happen to a creature and a handler may stop or change it. Each
 * runs on the client it happens on. midi's own rules there are handlers like any other (registered where the rule
 * lives); a handler of default priority runs after them.
 */


export interface ConcentrationCheckPoint extends Cancellable {
  readonly actor: Actor.Implementation;
  /** The save's DC; may be changed */
  dc: number;
}
export interface DeathSavePoint extends Cancellable { readonly actor: Actor.Implementation }
/** `effect`: the reaction window as it will be once spent */
export interface ReactionSpendPoint extends Cancellable { readonly actor: Actor.Implementation, readonly effect: ActiveEffect.Implementation }
export interface OpportunityPoint extends Cancellable {
  /** The creature leaving the reactor's reach, and the creature that would attack */
  readonly mover: TokenDocument.Implementation;
  readonly reactor: TokenDocument.Implementation;
  readonly movementAction: string;
  /** The mover attacked the reactor this turn */
  readonly attackedThisTurn: boolean;
}

const ACTOR = { actor: (context: { actor: Actor.Implementation }) => context.actor.uuid };

const concentrationCheck = definePoint<ConcentrationCheckPoint>("concentration.check", "A concentrating creature is about to be asked to save to keep concentrating (the DC may be changed). Cancel: no save, it keeps concentrating", { stopped, roles: ACTOR });
const deathSave = definePoint<DeathSavePoint>("deathSave.roll", "A creature is about to roll a death save. Cancel: no roll", { stopped, roles: ACTOR });
const reactionSpend = definePoint<ReactionSpendPoint>("reaction.spend", "A creature is about to spend its reaction, however it is spent. Cancel: it isn't spent", { stopped, roles: ACTOR });
const opportunity = definePoint<OpportunityPoint>("opportunity.provoke", "A creature leaving a hostile's reach by its own movement is about to provoke an opportunity attack. Cancel: it doesn't provoke", { stopped, roles: { mover: context => context.mover.uuid, reactor: context => context.reactor.uuid } });


/** The DC to ask at, or undefined when a handler cancelled the save */
export async function runConcentrationCheck(actor: Actor.Implementation, dc: number): Promise<number | undefined> {
  if (!concentrationCheck.intercepted) return dc;
  const context = await concentrationCheck.run(cancellable({ actor, dc }));
  return context.cancelled ? undefined : context.dc;
}

/** False when a handler cancelled the death save */
export async function runDeathSave(actor: Actor.Implementation): Promise<boolean> {
  return !(await deathSave.run(cancellable({ actor }))).cancelled;
}

/** False when a handler kept the reaction from being spent */
export async function runReactionSpend(actor: Actor.Implementation, effect: ActiveEffect.Implementation): Promise<boolean> {
  if (!reactionSpend.intercepted) return true;
  return !(await reactionSpend.run(cancellable({ actor, effect }))).cancelled;
}

/** False when a handler says the move doesn't provoke */
export async function runOpportunity(about: Pick<OpportunityPoint, "mover" | "reactor" | "movementAction" | "attackedThisTurn">): Promise<boolean> {
  return !(await opportunity.run(cancellable({ ...about }))).cancelled;
}
