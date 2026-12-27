/*
 * What each of midi's events gives its rules: who the source and target are, its `event.*` fields, and whether it is
 * part of a use (`use`, `targets`, `outcomes`, `tags.use.*`, `tags.result.*` are there only then). The API reference's
 * event table and the wiki's are generated from this (tools/apiReference.mjs): change it with the event.
 *
 * Everywhere: `self` the rule's holder, `origin` whoever applied the rule's effect, `config`, `counts`, `entry`,
 * `choices`, `takenSinceTurn`, `self.economy`, the helpers. `source` and `target` are absent where an event has none
 * (never `self` by default). `tags.target.*` read the event's target, with or without a use. `distance` is always
 * feet from someone (`target.distance`, `near.distance`); feet moved is `event.travelled`.
 *
 * Event ids: `use.*` the steps of the holder's own use (`use.target.*` once per target), `roll.*` the holder's rolls,
 * `area.*` an area's, `overtime.*` an over-time effect's. Other ids are the holder's: what it does in the present
 * tense (attacks, casts, moves, entersSpace), what is done to it in the past (attacked, hit, damaged,
 * reachEntered, spaceEntered), what is about to be done to it as -ing (damaging, healing).
 *
 * Pure: no Foundry.
 */

export interface EventFields {
  /** Who `source` is */
  source?: string;
  /** Who `target` is */
  target?: string;
  /** Its `event.*` fields and what each is */
  fields?: Readonly<Record<string, string>>;
  /** Part of a use (true), or when ("in a use"): `use`, `targets`, `outcomes`, `rolls`, `tags.use.*` and `tags.result.*` are given then */
  use?: true | string;
}

const USE_USER = "the use's user";
const ATTACK: Readonly<Record<string, string>> = {
  roll: "the attack roll", total: "the attack total", ac: "the target's AC", critical: "a critical hit", fumble: "a fumble"
};
const DAMAGE: Readonly<Record<string, string>> = {
  total: "the damage (or healing) in all", damage: "`{ rolled, applied }`, each by type: worked out, not yet applied"
};
const AREA: Readonly<Record<string, string>> = {
  region: "the area's region (uuid)", spellLevel: "the level the area was cast at", choices: "the choices the area's use made"
};
const MOVE: Readonly<Record<string, string>> = { movementAction: "how it moves (walk, fly...)" };

const useStep = (about: string): EventFields => ({ source: USE_USER, use: true, fields: {}, ...(about ? { target: about } : {}) });
const atTarget: EventFields = { source: USE_USER, target: "the target this step is about", use: true, fields: {} };
const bearerOfUse = (fields: Readonly<Record<string, string>> = {}): EventFields => ({ source: USE_USER, target: "the bearer (the creature it is done to)", use: true, fields });
const turn: EventFields = { target: "the creature whose turn it is", fields: {} };
const eachCombatant: EventFields = { target: "each combatant in turn", fields: {} };
/** The creature whose turn it is is the rule's origin; an action with no `to` goes to the effect's bearer */
const originTurn: EventFields = { fields: {} };
const effectEvent: EventFields = { target: "the effect's bearer", fields: { effect: "the effect" } };
const area = (fields: Readonly<Record<string, string>> = {}): EventFields => ({ source: "the creature that placed the area", target: "the creature in the area", fields: { ...AREA, ...fields } });
const roll: EventFields = {
  use: "for a use's roll",
  source: "the use's user, else the roller", target: "the roll's target (an attack's); the roller when the use is another's (a save against a spell)",
  fields: { kind: "attack, save, check, skill, tool, damage, death, concentration", ability: "the ability", skill: "the skill", tool: "the tool",
    mode: "at roll.preRoll: advantage, disadvantage or normal, as it stands when the rule is asked",
    against: "the effect a save or check is against: `{ effect, name, statuses, origin }` (origin: whose item made it)" }
};

export const MIDI_EVENT_FIELDS: Readonly<Record<string, EventFields>> = {
  "use.configure": { ...useStep(""), fields: { usage: "dnd5e's usage config (afterDialog when casting)" } },
  "use.targeted": useStep(""), "use.attack": useStep(""), "use.hit": useStep(""), "use.missed": useStep(""), "use.damageRoll": useStep(""),
  "use.damageRolled": useStep(""), "use.saves": useStep(""), "use.effects": useStep(""), "use.end": useStep(""), "use.completed": useStep(""),
  "use.target.hit": atTarget, "use.target.missed": atTarget, "use.target.saveFailed": atTarget, "use.target.saveSucceeded": atTarget, "use.target.each": atTarget,
  attacks: useStep(""), casts: useStep(""),
  dealsDamage: { source: "the bearer (its use's user)", target: "the creature damaged", use: true, fields: {} },
  targeted: bearerOfUse(),
  attacked: bearerOfUse(ATTACK), hit: bearerOfUse(ATTACK), missed: bearerOfUse(ATTACK),
  saveRequested: bearerOfUse({ dc: "the save's DC", kind: "save or check" }),
  saveFailed: bearerOfUse({ total: "the save total", dc: "the DC", saved: "whether it saved", critical: "a natural 20", fumble: "a natural 1", roll: "the save roll" }),
  saveSucceeded: bearerOfUse({ total: "the save total", dc: "the DC", saved: "whether it saved", critical: "a natural 20", fumble: "a natural 1", roll: "the save roll" }),
  damaging: { source: "whoever deals it: the use's user, else the damage's source when known", target: "the creature to be damaged", use: "in a use", fields: DAMAGE },
  healing: { source: "whoever heals it: the use's user, else the healing's source when known", target: "the creature to be healed", use: "in a use", fields: DAMAGE },
  damaged: { source: "the use's user (none for damage applied outside a use)", target: "the creature damaged", use: "in a use",
    fields: { total: "the damage in all", hpLost: "the hit points it cost", damage: "`{ rolled, applied }`, each by type (`taken`: what it took by type)" } },
  "roll.preRoll": roll, "roll.preResult": roll, "roll.postResult": roll,
  "overtime.actionRoll": { target: "the effect's bearer", fields: { roll: "the action's save or check", rollFlags: "its flags" } },
  droppedToZero: { target: "the bearer", fields: { hp: "`{ before, after, max }`" } },
  bloodied: { target: "the bearer", fields: { hp: "`{ before, after, max }`" } },
  dies: { target: "the bearer", fields: { effect: "the dead status's effect" } },
  gainsCondition: { source: "the creature whose item, activity or enchantment made the effect", target: "the bearer", fields: { effect: "the effect", status: "the status it gained" } },
  gainingCondition: { source: "the creature giving it", target: "the bearer", fields: { status: "the condition", cancel: "a function: the condition isn't given" } },
  losesCondition: { target: "the bearer", fields: { effect: "the effect that gave it", status: "the status it lost" } },
  losingCondition: { target: "the bearer", fields: { status: "the condition", effect: "the effect that gives it", cancel: "a function: the condition isn't ended" } },
  spendingReaction: { source: "the creature spending it", fields: { cancel: "a function: the reaction isn't spent" } },
  started: effectEvent, ended: effectEvent,
  turnStart: turn, turnEnd: turn, roundStart: eachCombatant, combatStart: eachCombatant, combatEnd: eachCombatant, originTurnStart: originTurn, originTurnEnd: originTurn,
  acts: { source: "the creature taking the action", target: "the creature it acts on, when it acts on one", fields: { action: "the action's id (midi-qol.hide, midi-qol.search...)", provider: "what carried it out (absent: the built in way)", variant: "the action's variant, when it has them" } },
  moves: { source: "the mover", fields: { travelled: "feet moved", cost: "movement spent", ...MOVE, forced: "forced movement or a teleport", from: "where it started", to: "where it ended" } },
  reachEntered: { source: "the mover", target: "the bearer (whose reach it entered)", fields: { ...MOVE, reach: "the bearer's reach (feet)" } },
  reachLeft: { source: "the mover", target: "the bearer (whose reach it left)", fields: { ...MOVE, reach: "the bearer's reach (feet)" } },
  entersDistance: { source: "the mover", target: "the creature the distance is measured from", fields: { within: "the distance (feet)", ...MOVE, cancel: "a function: the move stops there" } },
  leavesDistance: { source: "the mover", target: "the creature the distance is measured from", fields: { within: "the distance (feet)", ...MOVE, cancel: "a function: the move stops there" } },
  entersSpace: { source: "the mover", target: "the creature whose space it entered", fields: MOVE },
  spaceEntered: { source: "the mover", target: "the creature whose space it entered", fields: MOVE },
  "area.entered": area({ moved: "it moved in (not placed)", appeared: "it was there as the area appeared (neither: the area moved onto it)", forced: "forced movement or a teleport", teleported: "a teleport (it never passed the edge)", cancel: "on a move: a function, the move is undone" }),
  "area.left": area({ moved: "it moved out", forced: "forced movement or a teleport", teleported: "a teleport (it never passed the edge)", cancel: "on a move: a function, the move is undone" }),
  "area.turnStart": area(), "area.turnEnd": area(),
  "area.moved": area({ travelled: "feet travelled inside", forced: "forced movement" }),
  "area.ended": { source: "the creature that placed the area", fields: { region: "the area's region (uuid)", area: "`{ tokens, center, elevation, counts }` as it ended", choices: "the choices the area's use made" } },
  "area.cover": { source: USE_USER, target: "the target whose line crosses the area", use: true, fields: { region: "the area's region (uuid)" } },
  action: { source: "the creature taking the action", target: "the effect's bearer", fields: { effect: "the effect holding the rule", outcome: "the result of a roll already made, when given" } },
  reactionOffers: { source: "the creature the trigger comes from (the attacker, the mover, the caster)", target: "the creature the trigger was done to (none for a cast)",
    fields: { reaction: "the trigger (isHit, isAttacked, isMoved...)", triggerType: "midi's trigger type", eventId: "the event it answers",
      usedReaction: "the reactor has used its reaction", cause: "what asked for an opportunity attack", offers: "the offered reactions (changed by the action)" } },
  cover: { source: USE_USER, target: "the target asked about (none: the use's own question)", use: true, fields: {} },
  perception: { source: USE_USER, target: "the target asked about (none: the use's own question)", use: true, fields: {} }
};
