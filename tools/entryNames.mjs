// Stored rules rewritten to the names midi-next uses now. Pure (no node, no Foundry): the pack CLI
// (tools/migrate-entry-names.mjs) and the world script it writes (--world) both run it.
//
// 1. Creature names (before 2026-12): who "owner"/"bearer" → "self"; to/for/by "attacker"/"event.actor" → "source",
//    "bearer" → "self"; in conditions `bearer` → `self.actor`, `entry.origin.actor` → `origin.actor`.
// Run it once over any data: a condition's `source` at an event with no use becomes `self`, so a second run would
// rename the new `source` too. The world script stamps what it converted (flags.midi-qol.ruleNames) and skips it.
// 2. Source and target (2026-12-18): `source` does what the event is about, `target` is who it is done to or happens
//    to, at every event (lib/entries/eventFields.ts). `creature` is gone: it was the mover, the anchor, the creature in an
//    area or a near rule's creature; each becomes the event's source or target (a near rule's, in conditions, `near`).
//    `target` at entersReach, leavesReach, moved, spaceEntered and reactionOffers was the mover or the attacker: now
//    `source`. A condition's `source` at an event with no use was the rule's own creature: now `self`. `taker` → source.
// 3. Event fields: event.creature/creatureToken/bearerToken/actor/token/taker/bearer/use/target/targetToken/creator/
//    originType go (their creatures are source, target, self); event.action → event.movementAction, attackTotal →
//    total, rollType → kind, castLevel → spellLevel, event.damage.totalDamage → event.total, .hpDamage → event.hpLost,
//    event.against.creator → event.against.origin. Tags: tags.target.conditions → statuses, tags.use.damage →
//    hasDamage, tags.target.fromUser → fromSource. near.ally → near.isAlly. A rule's bare `reaction` → event.reaction.
// 4. Condition data names (2026-12-18, names()): safe to run again; also over an item's own condition fields
//    (useConditionText, effectConditionText...), where other modules' items still read the old names with a
//    deprecation warning. The target's raceOrType/typeOrRace/kinds/targetUuid/targetId/targetActorUuid/targetActorId →
//    target.*; actor.raceOrType/typeOrRace/kinds/sizeRank/isCombatTurn and isCombatTurn → source.*; actor.economy →
//    self.economy; isConcentrationCheck / isDeathSave → event.kind; combatRound/combatTurn/combatTime → combat.*;
//    damaged's event.hp → event.hpLost; hasAttack/hasDamage/hasSave/shouldRollDamage → tags.use.attack/hasDamage/
//    hasSave/rollsDamage. A rule's entry.origin.<dc|spellLevel|item|activity> → origin.*, entry.origin.uuid →
//    effect.origin, entry.owner → self.actor. (A bare canSee/canSense in a condition is the helper function, never the data:
//    left as written.) The editor's older spellings:
//    tags.use.statuses.has('x') → ['x'].some(...), event.kind === 'x' → ['x'].includes(event.kind), choices.<id> /
//    use.choices['<id>'] → choices['<id>'].
//    Also (2026-12-18, second pass): w → workflow (not where `w` is an arrow function's parameter), use.workflow →
//    workflow, riderStatuses.x → tags.use.statuses.has('x'); events entersReach → reachEntered, leavesReach →
//    reachLeft, moved → moves (and event.cause compared with the old reach ids); event.distance at moves / area.moved
//    → event.travelled; a rule's who "owner" / "bearer" (of: "bearer") → "self".

const USE_EVENTS = new Set(["attacks", "casts", "dealsDamage", "cover", "perception", "area.cover"]);
const isUseEvent = event => event.startsWith("use.") || USE_EVENTS.has(event);
/** Events with no use: a condition's `source` was the rule's own creature */
const SELF_SOURCE = new Set(["moved", "entersReach", "leavesReach", "entersDistance", "leavesDistance", "entersSpace", "spaceEntered",
  "turnStart", "turnEnd", "roundStart", "originTurnStart", "originTurnEnd", "started", "ended", "dies", "droppedToZero", "bloodied",
  "gainsCondition", "action", "spendingReaction", "overtime.actionRoll"]);
/** What `creature` was, at an event, for a rule that isn't near: now this role */
const CREATURE_ROLE = { entersReach: "source", leavesReach: "source", moved: "source", spaceEntered: "source", reactionOffers: "source",
  entersDistance: "target", leavesDistance: "target", entersSpace: "target" };
/** A near rule's creature was the event's own creature: the one doing it at these, else the one it happens to */
const NEAR_SOURCE = new Set(["attacks", "casts", "dealsDamage", "moved", "entersSpace", "entersDistance", "leavesDistance", "spendingReaction",
  "roll.preRoll", "roll.preResult", "roll.postResult", "action"]);
/** `target` at these was the mover or the attacker: now source */
const TARGET_NOW = { entersReach: "source", leavesReach: "source", moved: "source", spaceEntered: "source", reactionOffers: "source" };

const one = values => { const set = new Set(values); return set.size === 1 ? [...set][0] : undefined; };
const isNear = who => [who ?? []].flat().some(w => w && typeof w === "object" && w.is === "near");

/** What the old names are now at an entry's events (undefined: its events disagree, left for a person) */
function rolesFor(entry) {
  const events = [entry.on ?? []].flat().filter(e => typeof e === "string");
  const near = isNear(entry.who);
  const creatureOf = e => near ? (isUseEvent(e) || NEAR_SOURCE.has(e) ? "source" : "target") : e.startsWith("area.") ? "target" : CREATURE_ROLE[e] ?? "target";
  // An action rule's near `who` says who may take it: its `creature` was the taker, the source (not a near rule's creature)
  const nearCreature = near && !events.includes("action");
  return {
    events, near: nearCreature,
    creature: events.length ? one(events.map(creatureOf)) : "target",
    target: events.length ? one(events.map(e => TARGET_NOW[e] ?? "target")) : "target",
    source: events.length ? one(events.map(e => SELF_SOURCE.has(e) ? "self" : "source")) : "source"
  };
}

/** Condition text, its names as they are now (the creature names before 2026-12 too) */
export function condition(text, roles, note) {
  let out = text
    .replace(/\bevent\.actor(\?)?\.uuid === entry\.origin(\?)?\.actor(\?)?\.uuid/g, "source.actor$1.uuid === origin$2.actor$3.uuid")
    .replace(/\bentry\.origin(\?)?\.actor\b/g, "origin$1.actor")
    .replace(/(?<![.\w'"$])bearer\b(?!['"])/g, "self.actor");
  // Event fields that were creatures (before the role names, so these stay theirs)
  const creatureRole = roles.near ? "near" : roles.creature;
  const fields = [
    [/\bevent\.creatureToken\b/g, roles.creature && `${roles.creature}.token`],
    [/\bevent\.creature\b/g, roles.creature && `${roles.creature}.actor`],
    [/\bevent\.bearerToken\b/g, "self.token"],
    [/\bevent\.targetToken\b/g, "target.token"],
    [/\bevent\.target\b/g, "target.actor"],
    [/\bevent\.taker\b/g, "source.actor"],
    [/\bevent\.bearer\b/g, "target.actor"],
    [/\bevent\.token\b/g, "source.token"],
    [/\bevent\.actor\b/g, "source.actor"],
    [/\bevent\.use\b/g, "use"],
    [/\bisA\(event\.creator\b/g, "isA(source"],
    [/\bevent\.creator\b/g, "source.actor"],
    [/\bevent\.originType\b/g, "source.details.type.value"],
    [/\bevent\.against(\?)?\.originType\b/g, "event.against$1.origin?.system.details.type.value"],
    [/\bevent\.against(\?)?\.creator\b/g, "event.against$1.origin"],
    [/\bevent\.action\b/g, "event.movementAction"],
    [/\bevent\.attackTotal\b/g, "event.total"],
    [/\bevent\.rollType\b/g, "event.kind"],
    [/\bevent\.castLevel\b/g, "event.spellLevel"],
    [/\bevent\.damage(\?)?\.totalDamage\b/g, "event.total"],
    [/\bevent\.damage(\?)?\.hpDamage\b/g, "event.hpLost"],
    [/\btags\.target\.conditions\b/g, "tags.target.statuses"],
    [/\btags\.use\.damage\b(?![\w])/g, "tags.use.hasDamage"],
    [/\btags\.target\.fromUser\b/g, "tags.target.fromSource"],
    [/\bnear\.ally\b/g, "near.isAlly"],
    [/(?<![.\w'"$])reaction(?=\s*[!=]==)/g, "event.reaction"]
  ];
  for (const [pattern, now] of fields) {
    if (!pattern.test(out)) continue;
    pattern.lastIndex = 0;
    if (!now) { note?.(`left: ${pattern} (the rule's events disagree on who it is)`); continue; }
    // Marked: what a field became is already its name now (the creature names below leave it)
    out = out.replace(pattern, now.replace(/\b(source|target|self|near)\b/g, "\u0001$1"));
  }
  if (/\bevent\.damage(\?)?\.calculatedDamages\b/.test(out)) note?.("left: event.damage.calculatedDamages (now taken / event.damage.applied)");
  // The creature names: one pass, so a renamed name isn't renamed again (target → source, source → self)
  const roleNames = { creature: creatureRole, target: roles.target, source: roles.source };
  out = out.replace(/(?<![.\w'"$\u0001])(creature|target|source)\b(?!\s*:)(?!['"])/g, (word, name) => {
    const now = roleNames[name];
    if (!now) { note?.(`left: ${name} (the rule's events disagree on who it is)`); return word; }
    return now;
  });
  return names(out.replace(/\u0001/g, ""), roles.events ?? []);
}

/** A creature word (to, for, by, speaker): its name now */
function creatureWord(value, roles, note) {
  if (Array.isArray(value)) return value.map(v => creatureWord(v, roles, note));
  if (value === "attacker" || value === "event.actor") return "source";
  if (value === "bearer") return "self";
  if (value === "taker") return "source";
  if (value === "creature" || value === "target") {
    const now = value === "creature" ? roles.creature : roles.target;
    if (!now) { note?.(`left: "${value}" (the rule's events disagree on who it is)`); return value; }
    return now;
  }
  return value;
}

const who = (value, roles, note) => {
  if (Array.isArray(value)) return value.map(v => who(v, roles, note));
  if (value === "owner" || value === "bearer") return "self";
  if (value && typeof value === "object") return { ...value, ...(value.of === "bearer" ? { of: "self" } : {}),
    ...(typeof value.filter === "string" ? { filter: condition(value.filter, roles, note) } : {}) };
  return value;
};

const WORD_KEYS = new Set(["to", "for", "by", "speaker"]);
/** Strings that are words, not conditions or formulas */
const TEXT_KEYS = new Set(["id", "label", "text", "name", "description", "flavor", "img", "icon", "type", "on", "kind", "mode", "page", "tellPage",
  "identifier", "activity", "effect", "status", "statuses", "offer", "per", "where", "stage", "rollMode", "place", "ability", "skill", "uuid", "_id"]);
/** Where the default recipient (an action with no `to`) was the mover or the attacker: they are now the source */
const MOVED_DEFAULT = new Set(Object.keys(TARGET_NOW));

/** One entry, in place: its words, conditions and formulas, its actions and their branches */
export function migrateEntry(entry, note) {
  const roles = rolesFor(entry);
  const visit = (node, top) => {
    if (Array.isArray(node)) { node.forEach(n => visit(n, false)); return; }
    if (!node || typeof node !== "object") return;
    for (const [key, value] of Object.entries(node)) {
      let next = value;
      if (key === "who" && top) next = who(value, roles, note);
      else if (WORD_KEYS.has(key) && (typeof value === "string" || Array.isArray(value))) next = creatureWord(value, roles, note);
      else if (typeof value === "string" && !TEXT_KEYS.has(key)) next = condition(value, roles, note);
      else if (key === "filter" && typeof value === "string") next = condition(value, roles, note);
      else if (value && typeof value === "object") { visit(value, false); continue; }
      if (JSON.stringify(next) !== JSON.stringify(value)) { node[key] = next; note?.(`${key}: ${JSON.stringify(value)} → ${JSON.stringify(next)}`); }
    }
  };
  visit(entry, true);
  // An action going to the event's target by default, at an event whose target was the mover or the attacker
  if (roles.events.some(e => MOVED_DEFAULT.has(e)))
    for (const action of [entry.do ?? []].flat()) if (action && typeof action === "object" && action.to === undefined && !["reactionOffers", "opportunityAttack", "tell", "counter"].includes(action.type))
      note?.(`check: ${action.type} has no "to" at ${roles.events.join(", ")} (its default target was the mover/attacker, now the bearer)`);
}

/** Every list of rules in a document, in place: flags.midi-qol.entries (item, effect, activity), an overlay's lists */
export function migrateDocument(node, note) {
  if (Array.isArray(node)) { node.forEach(n => migrateDocument(n, note)); return; }
  if (!node || typeof node !== "object") return;
  for (const [key, value] of Object.entries(node)) {
    if ((key === "entries" || key === "midiEntries") && Array.isArray(value) && value.every(e => e && typeof e === "object" && Array.isArray(e.do ?? []) && ("on" in e || "do" in e)))
      value.forEach(e => migrateEntry(e, text => note?.(`${e.id ?? "?"}: ${text}`)));
    else migrateDocument(value, note);
  }
}

/** The condition data's names now (step 4): only old names are matched, so running it again changes nothing */
export function names(text, events = []) {
  // Not a property (x.name), a quoted word, or a formula's @reference
  const bare = "(?<![.\\w'\"$@])";
  let out = text
    .replace(new RegExp(`${bare}actor\\.(raceOrType|typeOrRace|kinds|sizeRank|isCombatTurn)\\b`, "g"), "source.$1")
    .replace(new RegExp(`${bare}actor\\.economy\\b`, "g"), "self.economy")
    .replace(new RegExp(`${bare}(raceOrType|typeOrRace|kinds)\\b(?!\\s*:)`, "g"), "target.$1")
    .replace(new RegExp(`${bare}targetUuid\\b(?!\\s*:)`, "g"), "target.uuid")
    .replace(new RegExp(`${bare}targetId\\b(?!\\s*:)`, "g"), "target.token.id")
    .replace(new RegExp(`${bare}targetActorUuid\\b(?!\\s*:)`, "g"), "target.actor.uuid")
    .replace(new RegExp(`${bare}targetActorId\\b(?!\\s*:)`, "g"), "target.actor.id")
    .replace(new RegExp(`${bare}hasAttack\\b(?!\\s*:)`, "g"), "tags.use.attack")
    .replace(new RegExp(`${bare}hasDamage\\b(?!\\s*:)`, "g"), "tags.use.hasDamage")
    .replace(new RegExp(`${bare}hasSave\\b(?!\\s*:)`, "g"), "tags.use.hasSave")
    .replace(new RegExp(`${bare}shouldRollDamage\\b(?!\\s*:)`, "g"), "tags.use.rollsDamage")
    // A rule's own entry.origin is its origin (step 5): the use's facts on it, the effect's origin uuid on the effect
    .replace(/(?<![.\w$])entry\.origin(\?)?\.uuid\b/g, "effect.origin")
    .replace(/(?<![.\w$])entry\.origin(\?)?\.(dc|spellLevel|item|activity|actor)\b/g, "origin$1.$2")
    .replace(/(?<![.\w$])entry\.origin\b/g, "origin")
    .replace(/(?<![.\w$])entry\.owner\b/g, "self.actor")
    .replace(new RegExp(`${bare}isConcentrationCheck\\b`, "g"), "event.kind === 'concentration'")
    .replace(new RegExp(`${bare}isDeathSave\\b`, "g"), "event.kind === 'death'")
    .replace(new RegExp(`${bare}isCombatTurn\\b`, "g"), "source.isCombatTurn")
    .replace(new RegExp(`${bare}combatRound\\b`, "g"), "combat?.round")
    .replace(new RegExp(`${bare}combatTurn\\b`, "g"), "combat?.turn")
    .replace(new RegExp(`${bare}combatTime\\b`, "g"), "(combat ? combat.round + combat.turn / 100 : 0)")
    .replace(/\btags\.use\.statuses\.has\(('[^']*')\)/g, "[$1].some(s => tags.use.statuses.has(s))")
    .replace(/\bevent\.kind === ('[^']*')/g, "[$1].includes(event.kind)")
    // Not a formula's @reference (@choices.drop: a path, no brackets)
    .replace(/(?<![@.\w])use\.choices\[/g, "choices[")
    .replace(/(?<![@.\w])use\.choices\.([A-Za-z_$][\w$]*)/g, "choices['$1']")
    .replace(new RegExp("(?<![@.\\w'\"$])choices\\.([A-Za-z_$][\\w$]*)(?=\\s*(===|\\)|&&|\\|\\||$))", "g"), "choices['$1']");
  if (events.includes("damaged")) out = out.replace(/\bevent\.hp\b(?!Lost)/g, "event.hpLost");
  if (events.some(e => MOVE_EVENTS.has(e))) out = out.replace(/\bevent\.distance\b/g, "event.travelled");
  // `w` the use's Workflow, unless the text names a parameter w (`t => …`, `(w, i) => …`)
  if (!/(?<![\w$.])w\s*=>|\(\s*w\s*[,)]/.test(out)) out = out.replace(/(?<![.\w$'"@])w(?=\s*(\??\.|\[))/g, "workflow");
  return out
    .replace(/(?<![.\w$])(@?)use\??\.workflow\b/g, "$1workflow")
    .replace(/(?<![.\w$'"@])riderStatuses\??\.([A-Za-z_$][\w$]*)/g, "tags.use.statuses.has('$1')")
    .replace(/(?<![.\w$'"@])riderStatuses\??\.?\[\s*(['"])([^'"]*)\1\s*\]/g, "tags.use.statuses.has('$2')")
    .replace(/(event\??\.cause\s*[!=]==?\s*)(['"])(entersReach|leavesReach)\2/g, (_m, lhs, q, id) => `${lhs}${q}${EVENT_NOW[id]}${q}`);
}

/** Event ids renamed in the second pass */
const EVENT_NOW = { entersReach: "reachEntered", leavesReach: "reachLeft", moved: "moves" };
const MOVE_EVENTS = new Set(["moved", "moves", "area.moved"]);
const eventNow = on => Array.isArray(on) ? on.map(e => EVENT_NOW[e] ?? e) : typeof on === "string" ? EVENT_NOW[on] ?? on : on;
const OLDER_WHO = new Set(["owner", "bearer"]);
const whoNow = who => Array.isArray(who) ? who.map(whoNow) : who && typeof who === "object"
  ? OLDER_WHO.has(who.is) ? { ...who, is: "self" } : who.is === "near" && who.of === "bearer" ? { ...who, of: "self" } : who
  : who;

/** Keys of an item's, activity's or effect's own conditions (not rules): useConditionText, effectConditionText... */
const CONDITION_KEY = /Condition(Text)?$/;

/** Step 4 over a document, in place: its rules' conditions and its own condition fields. Safe to run again */
export function migrateNames(node, note) {
  if (Array.isArray(node)) { node.forEach(n => migrateNames(n, note)); return; }
  if (!node || typeof node !== "object") return;
  for (const [key, value] of Object.entries(node)) {
    if ((key === "entries" || key === "midiEntries") && Array.isArray(value) && value.every(e => e && typeof e === "object" && Array.isArray(e.do ?? []) && ("on" in e || "do" in e))) {
      for (const entry of value) {
        for (const [key, now] of [["on", eventNow(entry.on)], ["who", whoNow(entry.who)]])
          if (entry[key] !== undefined && JSON.stringify(now) !== JSON.stringify(entry[key])) { note?.(`${entry.id ?? "?"}: ${key}: ${JSON.stringify(entry[key])} → ${JSON.stringify(now)}`); entry[key] = now; }
        const events = [entry.on ?? []].flat();
        const visit = n => {
          if (Array.isArray(n)) { n.forEach(visit); return; }
          if (!n || typeof n !== "object") return;
          for (const [k, v] of Object.entries(n)) {
            if (typeof v === "string" && !TEXT_KEYS.has(k) && !WORD_KEYS.has(k)) {
              const next = names(v, events);
              if (next !== v) { n[k] = next; note?.(`${entry.id ?? "?"}: ${k}: ${JSON.stringify(v)} → ${JSON.stringify(next)}`); }
            } else if (v && typeof v === "object") visit(v);
          }
        };
        visit(entry);
      }
    } else if (typeof value === "string" && typeof node.key === "string" && key === "value" && (/^flags\.midi-qol\./.test(node.key) || CONDITION_KEY.test(node.key))) {
      // An effect's change setting a midi condition flag, or an activity's condition (an overlay's change)
      const next = names(value);
      if (next !== value) { node[key] = next; note?.(`${node.key}: ${JSON.stringify(value)} → ${JSON.stringify(next)}`); }
    } else if (typeof value === "string" && CONDITION_KEY.test(key)) {
      const next = names(value);
      if (next !== value) { node[key] = next; note?.(`${key}: ${JSON.stringify(value)} → ${JSON.stringify(next)}`); }
    } else migrateNames(value, note);
  }
}
