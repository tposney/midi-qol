// Rules in a world's documents that read a creature's data without naming the creature (midi-next, 2026-12-24): in a
// rule every creature is named (self, source, target, origin, near); a bare `attributes.hp.value`, `@prof`, `tokenUuid`
// is nothing (undefined in a condition, 0 in a formula). docs/RuleRecipes: "The names a rule reads".
// Run as a GM script macro or through CDP (node cdp.mjs <host:port> tools/world-bare-names.js). It LISTS by default:
// every such rule with its document's uuid, the rule's id, where in the rule, the reference and what to write.
// globalThis.__dryRun = false: also CONVERTS, only where a rule's text is exactly a text the conversion of the shipped
// packs changed (midi-qol-content, ember-packs, Griffon's Saddlebag, 2026-12-24) in a rule of the same id, to what the
// pack has now (so a judgement made for the pack, Poisonous Aura's attacker, is the same here). Nothing else is guessed:
// what is left is listed (`left`) for a person. globalThis.__spellings = false: the pack conversion's spelling changes
// (target.actor.system.attributes -> target.attributes) are not made, only bare names.
// Read: world items, actors' items and effects, actors' own flags, unlinked tokens' own items and effects (their delta),
// scenes' other documents (walls, tiles, regions...), and the world's Item and Actor compendiums (listed only, never changed).
// Generated: the scanner is midi-qol-next/src/module/lib/entries/bareNames.ts, the table the pack conversion's.
const CREATURE_NAMES = Object.freeze(["self", "source", "target", "origin", "near"]);
const RULE_NAMES = Object.freeze([
  // The use's
  "use",
  "item",
  "activity",
  "a",
  "mod",
  "consumed",
  "scaling",
  "labels",
  "workflow",
  "tags",
  "outcome",
  "outcomes",
  "targets",
  "mastery",
  "damageTypes",
  "defaultDamageType",
  "otherDamageActivity",
  "isAttuned",
  "options",
  "trigger",
  // The rule's and the event's
  "event",
  "rolls",
  "taken",
  "takenSinceTurn",
  "counts",
  "choices",
  "config",
  "entry",
  "effect",
  "stackCount",
  "combat",
  "offered",
  "offer",
  "subject",
  "option",
  "optionCount",
  "castLevel",
  "value",
  "bonus",
  // Globals
  "worldTime",
  "CONFIG",
  "CONST",
  "humanoid",
  "isProvider"
]);
const DEFAULT_CREATURE_KEYS = Object.freeze([
  "abilities",
  "actorId",
  "actorType",
  "actorUuid",
  "attributes",
  "bastion",
  "bonuses",
  "cfg",
  "classes",
  "conditions",
  "currency",
  "details",
  "effects",
  "favorites",
  "flags",
  "identifier",
  "midiFlags",
  "name",
  "prof",
  "resources",
  "rolls",
  "scale",
  "skills",
  "source",
  "spells",
  "statuses",
  "statusesSet",
  "subclasses",
  "tools",
  "traits"
]);
const CREATURE_ONLY_NAMES = Object.freeze(["items", "equippedItems", "identifiedItems", "tokenUuid", "tokenId", "actorUuid", "actor"]);
const CONDITION_KEYS = /* @__PURE__ */ new Set(["if", "filter", "selected", "condition", "groupLimit"]);
const NOT_READ = /* @__PURE__ */ new Set(["cost", "changes"]);
const KEYWORDS = new Set("true false null undefined typeof instanceof in of new return if else let const var function this void delete NaN Infinity Math Number String Array Object Boolean JSON Set Map Date parseInt parseFloat isNaN isFinite await async".split(" "));
const FORMULA_REF = /@([A-Za-z_][\w]*)/g;
const refHeads = (text) => [...text.matchAll(FORMULA_REF)].map((match) => ({ name: match[1], ref: true, index: match.index + 1 }));
function formulaHeads(text) {
  return refHeads(text).map((head) => head.name);
}
function conditionHeads(text) {
  return codeHeads(text).map((head) => head.name);
}
const blank = (matched) => " ".repeat(matched.length);
function codeHeads(text) {
  const heads = refHeads(text);
  const code = text.replace(/@[A-Za-z_][\w.-]*/g, blank).replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g, blank);
  const parameters = /* @__PURE__ */ new Set();
  for (const match of code.matchAll(/([A-Za-z_$][\w$]*)\s*=>/g)) parameters.add(match[1]);
  for (const match of code.matchAll(/\(([\w$,\s]*)\)\s*=>/g)) for (const name of match[1].split(",")) if (name.trim()) parameters.add(name.trim());
  for (const match of code.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)/g)) {
    const head = match[1];
    if (KEYWORDS.has(head) || parameters.has(head)) continue;
    const after = code.slice(match.index + head.length);
    if (/^\s*:(?!:)/.test(after) && /[{,]\s*$/.test(code.slice(0, match.index))) continue;
    heads.push({ name: head, ref: false, index: match.index });
  }
  return heads;
}
function renameHeads(text, condition, rename) {
  const heads = (condition ? codeHeads(text) : refHeads(text)).sort((a, b) => b.index - a.index);
  let out = text;
  for (const head of heads) {
    const named = rename(head.name, head.ref);
    if (named !== void 0) out = out.slice(0, head.index) + named + out.slice(head.index + head.name.length);
  }
  return out;
}
const isObject = (value) => !!value && typeof value === "object" && !Array.isArray(value);
function ruleReads(rule, isCondition = () => false) {
  const reads = [];
  const text = (value, key, at, holder) => {
    const condition = CONDITION_KEYS.has(key) || key === "value" && holder.type === "tell" || isCondition(key, holder);
    for (const { name, ref } of condition ? codeHeads(value) : refHeads(value)) reads.push({ at, name, ref });
    if (key === "text" && holder.type === "tell")
      for (const match of value.matchAll(/\{\{([\s\S]+?)\}\}/g)) for (const { name, ref } of codeHeads(match[1])) reads.push({ at, name, ref });
  };
  const walk = (value, key, at, holder) => {
    if (typeof value === "string") text(value, key, at, holder);
    else if (Array.isArray(value)) value.forEach((item, index) => walk(item, key, `${at}[${index}]`, holder));
    else if (isObject(value)) {
      for (const [name, held] of Object.entries(value)) if (!NOT_READ.has(name)) walk(held, name, at ? `${at}.${name}` : name, value);
    }
  };
  if (isObject(rule)) walk(rule, "", "", rule);
  return reads;
}
function insteadOf(name, ref = false) {
  const named = name === "tokenUuid" ? "source.uuid" : name === "tokenId" ? "source.token.id" : name === "actorUuid" ? "source.actor.uuid" : name === "actor" ? "source" : `self.${name}`;
  return ref ? `@${named}` : named;
}
function bareCreatureNames(rule, creatureKeys, isCondition) {
  const creature = /* @__PURE__ */ new Set([...creatureKeys, ...CREATURE_ONLY_NAMES]);
  for (const name of [...RULE_NAMES, ...CREATURE_NAMES]) creature.delete(name);
  const seen = /* @__PURE__ */ new Set();
  const bare = [];
  for (const read of ruleReads(rule, isCondition)) {
    if (!creature.has(read.name) || seen.has(`${read.at}|${read.name}`)) continue;
    seen.add(`${read.at}|${read.name}`);
    bare.push({ ...read, instead: insteadOf(read.name, read.ref) });
  }
  return bare;
}

const TABLE = {"vex-used":{"target?.flags?.['midi-qol']?.vexedBy === actorUuid":["target?.flags?.['midi-qol']?.vexedBy === self.actor.uuid","target?.flags?.['midi-qol']?.vexedBy === self.actor.uuid"]},"careful":{"self.actor.items.some(i => i.identifier === 'sorcery-incarnate') && hasEffect(self.actor, 'innate-sorcery') ? 2 : 1":["!!self.identifiedItems['sorcery-incarnate'] && hasEffect(self.actor, 'innate-sorcery') ? 2 : 1",null],"max(1, @abilities.cha.mod)":["max(1, @self.abilities.cha.mod)","max(1, @self.abilities.cha.mod)"]},"distant":{"self.actor.items.some(i => i.identifier === 'sorcery-incarnate') && hasEffect(self.actor, 'innate-sorcery') ? 2 : 1":["!!self.identifiedItems['sorcery-incarnate'] && hasEffect(self.actor, 'innate-sorcery') ? 2 : 1",null]},"empowered":{"max(1, @abilities.cha.mod)":["max(1, @self.abilities.cha.mod)","max(1, @self.abilities.cha.mod)"]},"extended":{"self.actor.items.some(i => i.identifier === 'sorcery-incarnate') && hasEffect(self.actor, 'innate-sorcery') ? 2 : 1":["!!self.identifiedItems['sorcery-incarnate'] && hasEffect(self.actor, 'innate-sorcery') ? 2 : 1",null]},"heightened":{"self.actor.items.some(i => i.identifier === 'sorcery-incarnate') && hasEffect(self.actor, 'innate-sorcery') ? 2 : 1":["!!self.identifiedItems['sorcery-incarnate'] && hasEffect(self.actor, 'innate-sorcery') ? 2 : 1",null]},"quickened":{"self.actor.items.some(i => i.identifier === 'sorcery-incarnate') && hasEffect(self.actor, 'innate-sorcery') ? 2 : 1":["!!self.identifiedItems['sorcery-incarnate'] && hasEffect(self.actor, 'innate-sorcery') ? 2 : 1",null]},"subtle":{"self.actor.items.some(i => i.identifier === 'sorcery-incarnate') && hasEffect(self.actor, 'innate-sorcery') ? 2 : 1":["!!self.identifiedItems['sorcery-incarnate'] && hasEffect(self.actor, 'innate-sorcery') ? 2 : 1",null]},"transmuted":{"self.actor.items.some(i => i.identifier === 'sorcery-incarnate') && hasEffect(self.actor, 'innate-sorcery') ? 2 : 1":["!!self.identifiedItems['sorcery-incarnate'] && hasEffect(self.actor, 'innate-sorcery') ? 2 : 1",null]},"twinned":{"self.actor.items.some(i => i.identifier === 'sorcery-incarnate') && hasEffect(self.actor, 'innate-sorcery') ? 2 : 1":["!!self.identifiedItems['sorcery-incarnate'] && hasEffect(self.actor, 'innate-sorcery') ? 2 : 1",null]},"agonizing-blast":{"@abilities.cha.mod":["@self.abilities.cha.mod","@self.abilities.cha.mod"]},"displaced":{"['walk', 'fly', 'swim', 'climb', 'burrow'].some(k => (self.actor.system.attributes.movement[k] ?? 0) > 0) && !hasEffect(self.actor, { effect: 'LeHRRFBeh8gH0Us8' })":["['walk', 'fly', 'swim', 'climb', 'burrow'].some(k => (self.attributes.movement[k] ?? 0) > 0) && !hasEffect(self.actor, { effect: 'LeHRRFBeh8gH0Us8' })",null]},"intercept":{"-(1d10 + @prof)":["-(1d10 + @self.prof)","-(1d10 + @self.prof)"]},"escape-grapple":{"@origin.actor.system.skills.ath.passive":["@origin.skills.ath.passive",null]},"disgorge":{"config.disgorge && config.damageWhen === 'originTurnEnd' && actor.attributes.hp.value > 0":["config.disgorge && config.damageWhen === 'originTurnEnd' && self.attributes.hp.value > 0","config.disgorge && config.damageWhen === 'originTurnEnd' && self.attributes.hp.value > 0"]},"move":{"@abilities.wis.dc":["@self.abilities.wis.dc","@self.abilities.wis.dc"]},"empoweredEvocation":{"@abilities.int.mod":["@self.abilities.int.mod","@self.abilities.int.mod"]},"snare":{"-(1d10 + @abilities.dex.mod)":["-(1d10 + @self.abilities.dex.mod)","-(1d10 + @self.abilities.dex.mod)"]},"regeneration":{"attributes.hp.value >= 1 && attributes.hp.value < attributes.hp.effectiveMax":["self.attributes.hp.value >= 1 && self.attributes.hp.value < self.attributes.hp.effectiveMax","self.attributes.hp.value >= 1 && self.attributes.hp.value < self.attributes.hp.effectiveMax"],"!event.damage && !counts.stopped && attributes.hp.value >= 0 && attributes.hp.value < attributes.hp.effectiveMax":["!event.damage && !counts.stopped && self.attributes.hp.value >= 0 && self.attributes.hp.value < self.attributes.hp.effectiveMax","!event.damage && !counts.stopped && self.attributes.hp.value >= 0 && self.attributes.hp.value < self.attributes.hp.effectiveMax"]},"necrotic":{"/evil/i.test(details.alignment ?? '')":["/evil/i.test(self.details.alignment ?? '')","/evil/i.test(self.details.alignment ?? '')"]},"regenerate":{"attributes.hp.value < attributes.hp.effectiveMax":["self.attributes.hp.value < self.attributes.hp.effectiveMax","self.attributes.hp.value < self.attributes.hp.effectiveMax"]},"bravery":{"@origin.actor.system.attributes.spell.mod":["@origin.attributes.spell.mod",null]},"burst-self":{"checkDistance(tokenUuid, workflow.targets.documents[0]?.uuid, 5, { wallsBlock: true, includeCover: false })":["checkDistance(self.uuid, workflow.targets.documents[0]?.uuid, 5, { wallsBlock: true, includeCover: false })","checkDistance(self.uuid, workflow.targets.documents[0]?.uuid, 5, { wallsBlock: true, includeCover: false })"],"getDistance(tokenUuid, workflow.targets.documents[0]?.uuid, { wallsBlock: true }) >= 0 && getDistance(tokenUuid, workflow.targets.documents[0]?.uuid, { wallsBlock: true }) <= 5":["getDistance(self.uuid, workflow.targets.documents[0]?.uuid, { wallsBlock: true }) >= 0 && getDistance(self.uuid, workflow.targets.documents[0]?.uuid, { wallsBlock: true }) <= 5","getDistance(self.uuid, workflow.targets.documents[0]?.uuid, { wallsBlock: true }) >= 0 && getDistance(self.uuid, workflow.targets.documents[0]?.uuid, { wallsBlock: true }) <= 5"]},"barred":{"event.moved && !event.forced && choices.types?.includes(target.actor.system.details?.type?.value)":["event.moved && !event.forced && choices.types?.includes(target.details?.type?.value)",null]},"cast":{"event.moved && !!choices['spell'] && (!choices.creatures?.length || choices.creatures.includes(target.actor.system.details?.type?.value))":["event.moved && !!choices['spell'] && (!choices.creatures?.length || choices.creatures.includes(target.details?.type?.value))",null]},"explode":{"event.moved && (!choices.creatures?.length || choices.creatures.includes(target.actor.system.details?.type?.value))":["event.moved && (!choices.creatures?.length || choices.creatures.includes(target.details?.type?.value))",null]},"ember-packs-regeneration":{"attributes.hp.value < attributes.hp.effectiveMax":["self.attributes.hp.value < self.attributes.hp.effectiveMax","self.attributes.hp.value < self.attributes.hp.effectiveMax"],"(@identifiedItems.active-heads.uses.value)d6":["(@self.identifiedItems.active-heads.uses.value)d6","(@self.identifiedItems.active-heads.uses.value)d6"],"((takenSinceTurn.fire ?? 0) > 0) && !!identifiedItems['active-heads']":["((takenSinceTurn.fire ?? 0) > 0) && !!self.identifiedItems['active-heads']","((takenSinceTurn.fire ?? 0) > 0) && !!self.identifiedItems['active-heads']"],"(2 * @identifiedItems.active-heads.uses.value)d6":["(2 * @self.identifiedItems.active-heads.uses.value)d6","(2 * @self.identifiedItems.active-heads.uses.value)d6"],"!((takenSinceTurn.fire ?? 0) > 0) && !!identifiedItems['active-heads']":["!((takenSinceTurn.fire ?? 0) > 0) && !!self.identifiedItems['active-heads']","!((takenSinceTurn.fire ?? 0) > 0) && !!self.identifiedItems['active-heads']"],"((takenSinceTurn.fire ?? 0) > 0) && !identifiedItems['active-heads']":["((takenSinceTurn.fire ?? 0) > 0) && !self.identifiedItems['active-heads']","((takenSinceTurn.fire ?? 0) > 0) && !self.identifiedItems['active-heads']"],"!((takenSinceTurn.fire ?? 0) > 0) && !identifiedItems['active-heads']":["!((takenSinceTurn.fire ?? 0) > 0) && !self.identifiedItems['active-heads']","!((takenSinceTurn.fire ?? 0) > 0) && !self.identifiedItems['active-heads']"]},"ember-packs-chain-0":{"([\"D2Qp7eQhYECQcpQG\", \"lmPJlwYtaEI4SJhe\"].includes(use.activity?.id)) && (tokenUuid !== target.uuid) && (getDistance(tokenUuid, target.uuid) <= 10)":["([\"D2Qp7eQhYECQcpQG\", \"lmPJlwYtaEI4SJhe\"].includes(use.activity?.id)) && (self.uuid !== target.uuid) && (getDistance(self.uuid, target.uuid) <= 10)","([\"D2Qp7eQhYECQcpQG\", \"lmPJlwYtaEI4SJhe\"].includes(use.activity?.id)) && (self.uuid !== target.uuid) && (getDistance(self.uuid, target.uuid) <= 10)"]},"ember-packs-retaliate":{"(['mwak', 'msak'].includes(use.activity?.actionType)) && (getDistance(tokenUuid, target.uuid) <= 5)":["(['mwak', 'msak'].includes(use.activity?.actionType)) && (getDistance(source.uuid, target.uuid) <= 5)","(['mwak', 'msak'].includes(use.activity?.actionType)) && (getDistance(source.uuid, target.uuid) <= 5)"]},"ember-packs-coordinated":{"(['mwak', 'rwak'].includes(use.activity?.actionType)) && ((workflow?.hitTargets?.size ?? 0) === 1) && (!workflow?.disadvantage) && ((!!workflow?.advantage || findNearby(-1, target.uuid, 5, { relative: true, includeIncapacitated: false }).some(t => t.document.uuid !== tokenUuid)))":["(['mwak', 'rwak'].includes(use.activity?.actionType)) && ((workflow?.hitTargets?.size ?? 0) === 1) && (!workflow?.disadvantage) && ((!!workflow?.advantage || findNearby(-1, target.uuid, 5, { relative: true, includeIncapacitated: false }).some(t => t.document.uuid !== self.uuid)))","(['mwak', 'rwak'].includes(use.activity?.actionType)) && ((workflow?.hitTargets?.size ?? 0) === 1) && (!workflow?.disadvantage) && ((!!workflow?.advantage || findNearby(-1, target.uuid, 5, { relative: true, includeIncapacitated: false }).some(t => t.document.uuid !== self.uuid)))"]},"ember-packs-split":{"@attributes.hp.value":["@self.attributes.hp.value","@self.attributes.hp.value"]},"ember-packs-undeathly":{"(attributes.hp.value > 0) && ((event.hpLost ?? 0) >= attributes.hp.value) && (!((taken?.acid ?? 0) > 0 || (taken?.fire ?? 0) > 0 || (taken?.radiant ?? 0) > 0))":["(self.attributes.hp.value > 0) && ((event.hpLost ?? 0) >= self.attributes.hp.value) && (!((taken?.acid ?? 0) > 0 || (taken?.fire ?? 0) > 0 || (taken?.radiant ?? 0) > 0))","(self.attributes.hp.value > 0) && ((event.hpLost ?? 0) >= self.attributes.hp.value) && (!((taken?.acid ?? 0) > 0 || (taken?.fire ?? 0) > 0 || (taken?.radiant ?? 0) > 0))"]},"ember-packs-dismember":{"(attributes.hp.value === 1) && ((taken?.slashing ?? 0) > 0) && ((!!workflow?.isCritical || hasCondition(self.actor, 'restrained') || hasCondition(self.actor, 'paralyzed') || hasCondition(self.actor, 'stunned')))":["(self.attributes.hp.value === 1) && ((taken?.slashing ?? 0) > 0) && ((!!workflow?.isCritical || hasCondition(self.actor, 'restrained') || hasCondition(self.actor, 'paralyzed') || hasCondition(self.actor, 'stunned')))","(self.attributes.hp.value === 1) && ((taken?.slashing ?? 0) > 0) && ((!!workflow?.isCritical || hasCondition(self.actor, 'restrained') || hasCondition(self.actor, 'paralyzed') || hasCondition(self.actor, 'stunned')))"]},"ember-packs-arcturian-proficiency":{"(!!config.skill && event.skill === config.skill) && ((skills?.[config.skill]?.value ?? 0) < 1)":["(!!config.skill && event.skill === config.skill) && ((self.skills?.[config.skill]?.value ?? 0) < 1)","(!!config.skill && event.skill === config.skill) && ((self.skills?.[config.skill]?.value ?? 0) < 1)"],"@prof":["@self.prof","@self.prof"]},"ember-packs-cunning-sneak":{"(['mwak', 'rwak'].includes(use.activity?.actionType)) && ((workflow?.hitTargets?.size ?? 0) === 1) && (!workflow?.disadvantage) && ((!!workflow?.advantage || findNearby(-1, target.uuid, 5, { relative: true, includeIncapacitated: false }).some(t => t.document.uuid !== tokenUuid)))":["(['mwak', 'rwak'].includes(use.activity?.actionType)) && ((workflow?.hitTargets?.size ?? 0) === 1) && (!workflow?.disadvantage) && ((!!workflow?.advantage || findNearby(-1, target.uuid, 5, { relative: true, includeIncapacitated: false }).some(t => t.document.uuid !== self.uuid)))","(['mwak', 'rwak'].includes(use.activity?.actionType)) && ((workflow?.hitTargets?.size ?? 0) === 1) && (!workflow?.disadvantage) && ((!!workflow?.advantage || findNearby(-1, target.uuid, 5, { relative: true, includeIncapacitated: false }).some(t => t.document.uuid !== self.uuid)))"]},"ember-packs-crystalize":{"((attributes.hp.value > 0) && ((event.hpLost ?? 0) >= attributes.hp.value)) && ((event.hpLost - attributes.hp.value) < attributes.hp.max)":["((self.attributes.hp.value > 0) && ((event.hpLost ?? 0) >= self.attributes.hp.value)) && ((event.hpLost - self.attributes.hp.value) < self.attributes.hp.max)","((self.attributes.hp.value > 0) && ((event.hpLost ?? 0) >= self.attributes.hp.value)) && ((event.hpLost - self.attributes.hp.value) < self.attributes.hp.max)"]},"ember-packs-ember-blaze":{"((attributes.hp.value > 0) && ((event.hpLost ?? 0) >= attributes.hp.value)) && ((self.actor.items.find(i => i.system.identifier === \"ember-blaze\")?.system.uses?.value ?? 0) > 0)":["((self.attributes.hp.value > 0) && ((event.hpLost ?? 0) >= self.attributes.hp.value)) && ((self.identifiedItems['ember-blaze']?.uses?.value ?? 0) > 0)","((self.attributes.hp.value > 0) && ((event.hpLost ?? 0) >= self.attributes.hp.value)) && ((self.actor.items.find(i => i.system.identifier === \"ember-blaze\")?.system.uses?.value ?? 0) > 0)"]},"half-hit-dice":{"(self.actor.system.attributes.hd?.value ?? 0) * 2 <= (self.actor.system.attributes.hd?.max ?? 0)":["(self.attributes.hd?.value ?? 0) * 2 <= (self.attributes.hd?.max ?? 0)",null]},"last-charge":{"(identifiedItems['captains-wright']?.uses?.value ?? 1) === 0 && entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]) && !(use.item?.flags?.dnd5e?.cachedFor ?? '').includes('Q580q7ezhFaMsazq')":["(entry.item?.uses?.value ?? 1) === 0 && entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]) && !(use.item?.flags?.dnd5e?.cachedFor ?? '').includes('Q580q7ezhFaMsazq')","(entry.item?.uses?.value ?? 1) === 0 && entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]) && !(use.item?.flags?.dnd5e?.cachedFor ?? '').includes('Q580q7ezhFaMsazq')"],"(identifiedItems['great-owls-staff']?.uses?.value ?? 1) === 0 && entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]) && !(use.item?.flags?.dnd5e?.cachedFor ?? '').includes('9ZsqUowBjT1C7SfE')":["(entry.item?.uses?.value ?? 1) === 0 && entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]) && !(use.item?.flags?.dnd5e?.cachedFor ?? '').includes('9ZsqUowBjT1C7SfE')","(entry.item?.uses?.value ?? 1) === 0 && entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]) && !(use.item?.flags?.dnd5e?.cachedFor ?? '').includes('9ZsqUowBjT1C7SfE')"],"(identifiedItems['robe-of-cunning']?.uses?.value ?? 1) === 0 && ((use.item?.system?.identifier === 'robe-of-cunning' && (use.activity?.consumption?.targets ?? []).some(t => t.type === 'itemUses')) || entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]))":["(entry.item?.uses?.value ?? 1) === 0 && ((use.item?.system?.identifier === 'robe-of-cunning' && (use.activity?.consumption?.targets ?? []).some(t => t.type === 'itemUses')) || entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]))","(entry.item?.uses?.value ?? 1) === 0 && ((use.item?.system?.identifier === 'robe-of-cunning' && (use.activity?.consumption?.targets ?? []).some(t => t.type === 'itemUses')) || entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]))"],"max(0, @identifiedItems.robe-of-cunning.uses.max - 1)":["max(0, @entry.item.uses.max - 1)","max(0, @entry.item.uses.max - 1)"],"(identifiedItems['solar-staff']?.uses?.value ?? 1) === 0 && ((use.item?.system?.identifier === 'solar-staff' && (use.activity?.consumption?.targets ?? []).some(t => t.type === 'itemUses')) || entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]))":["(entry.item?.uses?.value ?? 1) === 0 && ((use.item?.system?.identifier === 'solar-staff' && (use.activity?.consumption?.targets ?? []).some(t => t.type === 'itemUses')) || entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]))","(entry.item?.uses?.value ?? 1) === 0 && ((use.item?.system?.identifier === 'solar-staff' && (use.activity?.consumption?.targets ?? []).some(t => t.type === 'itemUses')) || entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]))"],"(identifiedItems['staff-of-awakening']?.uses?.value ?? 1) === 0 && !isA(self, 'fey') && !identifiedItems['fey-ancestry'] && !hasEffect(self, { effect: 'gsbAwakeAwakened' }) && ((use.item?.system?.identifier === 'staff-of-awakening' && (use.activity?.consumption?.targets ?? []).some(t => t.type === 'itemUses')) || entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]))":["(entry.item?.uses?.value ?? 1) === 0 && !isA(self, 'fey') && !self.identifiedItems['fey-ancestry'] && !hasEffect(self, { effect: 'gsbAwakeAwakened' }) && ((use.item?.system?.identifier === 'staff-of-awakening' && (use.activity?.consumption?.targets ?? []).some(t => t.type === 'itemUses')) || entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]))","(entry.item?.uses?.value ?? 1) === 0 && !isA(self, 'fey') && !self.identifiedItems['fey-ancestry'] && !hasEffect(self, { effect: 'gsbAwakeAwakened' }) && ((use.item?.system?.identifier === 'staff-of-awakening' && (use.activity?.consumption?.targets ?? []).some(t => t.type === 'itemUses')) || entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]))"],"(identifiedItems['staff-of-pigeons']?.uses?.value ?? 1) === 0 && ((use.item?.system?.identifier === 'staff-of-pigeons' && (use.activity?.consumption?.targets ?? []).some(t => t.type === 'itemUses')) || entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]))":["(entry.item?.uses?.value ?? 1) === 0 && ((use.item?.system?.identifier === 'staff-of-pigeons' && (use.activity?.consumption?.targets ?? []).some(t => t.type === 'itemUses')) || entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]))","(entry.item?.uses?.value ?? 1) === 0 && ((use.item?.system?.identifier === 'staff-of-pigeons' && (use.activity?.consumption?.targets ?? []).some(t => t.type === 'itemUses')) || entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]))"],"(identifiedItems['staff-of-the-snail']?.uses?.value ?? 1) === 0 && ((use.item?.system?.identifier === 'staff-of-the-snail' && (use.activity?.consumption?.targets ?? []).some(t => t.type === 'itemUses')) || entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]))":["(entry.item?.uses?.value ?? 1) === 0 && ((use.item?.system?.identifier === 'staff-of-the-snail' && (use.activity?.consumption?.targets ?? []).some(t => t.type === 'itemUses')) || entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]))","(entry.item?.uses?.value ?? 1) === 0 && ((use.item?.system?.identifier === 'staff-of-the-snail' && (use.activity?.consumption?.targets ?? []).some(t => t.type === 'itemUses')) || entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]))"],"(use.item?.system?.identifier === 'wand-of-branding' || ['e0vwtv6k9FCInPrY', 'dwxYNDAQPgX83wg7', 'Bwzqn32HRObBMf7L'].some(id => (use?.item?.flags?.dnd5e?.cachedFor ?? '').includes(id))) && identifiedItems['wand-of-branding']?.uses?.value === 0":["(use.item?.system?.identifier === 'wand-of-branding' || ['e0vwtv6k9FCInPrY', 'dwxYNDAQPgX83wg7', 'Bwzqn32HRObBMf7L'].some(id => (use?.item?.flags?.dnd5e?.cachedFor ?? '').includes(id))) && entry.item?.uses?.value === 0","(use.item?.system?.identifier === 'wand-of-branding' || ['e0vwtv6k9FCInPrY', 'dwxYNDAQPgX83wg7', 'Bwzqn32HRObBMf7L'].some(id => (use?.item?.flags?.dnd5e?.cachedFor ?? '').includes(id))) && entry.item?.uses?.value === 0"],"(use?.item?.flags?.dnd5e?.cachedFor ?? '').includes('IkMV5eiExFsHXiGA') && identifiedItems['wand-of-steam']?.uses?.value === 0":["(use?.item?.flags?.dnd5e?.cachedFor ?? '').includes('IkMV5eiExFsHXiGA') && entry.item?.uses?.value === 0","(use?.item?.flags?.dnd5e?.cachedFor ?? '').includes('IkMV5eiExFsHXiGA') && entry.item?.uses?.value === 0"]},"fey-only":{"(use.activity?.id === 'ISzPuRPM19NzBCiH' || (use.item?.flags?.dnd5e?.cachedFor ?? '').includes('ISzPuRPM19NzBCiH')) && !isA(self, 'fey') && !identifiedItems['fey-ancestry']":["(use.activity?.id === 'ISzPuRPM19NzBCiH' || (use.item?.flags?.dnd5e?.cachedFor ?? '').includes('ISzPuRPM19NzBCiH')) && !isA(self, 'fey') && !self.identifiedItems['fey-ancestry']","(use.activity?.id === 'ISzPuRPM19NzBCiH' || (use.item?.flags?.dnd5e?.cachedFor ?? '').includes('ISzPuRPM19NzBCiH')) && !isA(self, 'fey') && !self.identifiedItems['fey-ancestry']"]},"mockery-5th":{"(use?.item?.flags?.dnd5e?.cachedFor ?? '').includes('gsbOwlMockery5th') && (self.actor?.system?.details?.level ?? 0) < 5":["(use?.item?.flags?.dnd5e?.cachedFor ?? '').includes('gsbOwlMockery5th') && (self.details?.level ?? 0) < 5",null]},"guards":{"(event.kind === 'check' && event.ability === 'cha') || (event.kind === 'skill' && ['dec', 'itm', 'prf', 'per'].includes(event.skill) && (self.actor.system.skills?.[event.skill]?.value ?? 0) < 1)":["(event.kind === 'check' && event.ability === 'cha') || (event.kind === 'skill' && ['dec', 'itm', 'prf', 'per'].includes(event.skill) && (self.skills?.[event.skill]?.value ?? 0) < 1)",null],"@prof":["@self.prof","@self.prof"]},"overheat":{"max(0, @attributes.hp.value - floor(@rolls.heat / 2))":["max(0, @self.attributes.hp.value - floor(@rolls.heat / 2))","max(0, @self.attributes.hp.value - floor(@rolls.heat / 2))"]},"mourning":{"!!outcome?.attack?.hit && (taken?.necrotic ?? 0) > 0 && !isA(target, ['construct', 'undead']) && !((target.actor?.system?.resources?.legact?.max ?? 0) > 0)":["!!outcome?.attack?.hit && (taken?.necrotic ?? 0) > 0 && !isA(target, ['construct', 'undead']) && !((target.resources?.legact?.max ?? 0) > 0)",null]},"ramp-turn":{"(identifiedItems['ramp-up-ring']?.uses?.value ?? 0) >= 3 && !hasEffect(self, { effect: 'gsbRampRamped000' })":["(entry.item?.uses?.value ?? 0) >= 3 && !hasEffect(self, { effect: 'gsbRampRamped000' })","(entry.item?.uses?.value ?? 0) >= 3 && !hasEffect(self, { effect: 'gsbRampRamped000' })"]},"ramp-down":{"(identifiedItems['ramp-up-ring']?.uses?.value ?? 0) > 0":["(entry.item?.uses?.value ?? 0) > 0","(entry.item?.uses?.value ?? 0) > 0"],"4 * @identifiedItems.ramp-up-ring.uses.value":["4 * @entry.item.uses.value","4 * @entry.item.uses.value"]},"fox-escape":{"(self.actor.system.attributes.hp.value > 0) && ((event.total ?? 0) >= self.actor.system.attributes.hp.value + (self.actor.system.attributes.hp.temp ?? 0)) && (target.identifiedItems?.['robe-of-cunning']?.uses?.value ?? 0) > 0":["(self.attributes.hp.value > 0) && ((event.total ?? 0) >= self.attributes.hp.value + (self.attributes.hp.temp ?? 0)) && (entry.item?.uses?.value ?? 0) > 0","(self.actor.system.attributes.hp.value > 0) && ((event.total ?? 0) >= self.actor.system.attributes.hp.value + (self.actor.system.attributes.hp.temp ?? 0)) && (entry.item?.uses?.value ?? 0) > 0"]},"sap-failed":{"(target.actor?.system?.abilities?.str?.value ?? 0) > 6":["(target.abilities?.str?.value ?? 0) > 6",null]},"sap-saved":{"(target.actor?.system?.abilities?.str?.value ?? 0) > 6":["(target.abilities?.str?.value ?? 0) > 6",null]},"dream-aura":{"target.actor.system.attributes.hp.value < target.actor.system.attributes.hp.max / 2":["target.attributes.hp.value < target.attributes.hp.max / 2",null],"1d8 + @attributes.spell.mod":["1d8 + @self.attributes.spell.mod","1d8 + @self.attributes.spell.mod"]},"dreaming-strike":{"use.activity?.type === 'attack' && (self.actor?.system?.details?.level ?? 0) >= 5":["use.activity?.type === 'attack' && (self.details?.level ?? 0) >= 5",null]},"sleep-resisted":{"use.item?.system?.identifier === 'sleep' && entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]) && !!tags.result.saved && (self.actor?.system?.details?.level ?? 0) >= 5":["use.item?.system?.identifier === 'sleep' && entry.self.includes((use.item?.flags?.dnd5e?.cachedFor ?? 'none').split('.Activity.')[0]) && !!tags.result.saved && (self.details?.level ?? 0) >= 5",null]},"crumble":{"use.item?.system?.identifier === 'wand-of-shadows' && ['gsbShadowClaw000', 'gsbShadowSneak00', 'gsbSneakToShadow', 'gsbSplitShadow00'].includes(use.activity?.id) && (identifiedItems['wand-of-shadows']?.uses?.value ?? 1) === 0":["use.item?.system?.identifier === 'wand-of-shadows' && ['gsbShadowClaw000', 'gsbShadowSneak00', 'gsbSneakToShadow', 'gsbSplitShadow00'].includes(use.activity?.id) && (entry.item?.uses?.value ?? 1) === 0","use.item?.system?.identifier === 'wand-of-shadows' && ['gsbShadowClaw000', 'gsbShadowSneak00', 'gsbSneakToShadow', 'gsbSplitShadow00'].includes(use.activity?.id) && (entry.item?.uses?.value ?? 1) === 0"]}};
const SETTINGS = [{"key":"amount","before":"-(1d10 + @prof)","after":"-(1d10 + @self.prof)"},{"key":"dc","before":"@entry.origin.dc","after":"@origin.dc"}];
const DRY = globalThis.__dryRun ?? true;
const SPELLINGS = globalThis.__spellings ?? true;
const report = { dry: DRY, documents: 0, rules: 0, bare: [], converted: [], left: [], settings: [], failed: [], packs: [] };
const isRule = o => !!o && typeof o === "object" && !Array.isArray(o) && typeof o.id === "string" && Array.isArray(o.do);
// The keys of a creature's roll data here (the engine reads a running rule by its bearer's), with the engine's defaults
const creatureKeys = new Set(DEFAULT_CREATURE_KEYS);
for (const type of ["character", "npc"]) { const actor = game.actors.find(a => a.type === type); if (actor) for (const key of Object.keys(actor.getRollData())) creatureKeys.add(key); }
const bareOf = rule => { try { return bareCreatureNames(rule, creatureKeys); } catch { return []; } };
// A rule's texts as the conversion of the packs has them: [where, before, after] for each text it changes
function tableChanges(rule) {
  const known = TABLE[rule.id];
  const changes = [];
  if (!known) return changes;
  const walk = (value, at, set) => {
    if (typeof value === "string") {
      const [full, bareOnly] = Object.hasOwn(known, value) ? known[value] : [];
      const after = SPELLINGS ? full : bareOnly;
      if (typeof after === "string") changes.push({ at, before: value, after, set });
    }
    else if (Array.isArray(value)) value.forEach((item, index) => walk(item, `${at}[${index}]`, next => { value[index] = next; }));
    else if (value && typeof value === "object") for (const key of Object.keys(value)) if (key !== "cost" && key !== "changes") walk(value[key], at ? `${at}.${key}` : key, next => { value[key] = next; });
  };
  walk(rule, "", () => {});
  return changes;
}
// Every rule in a document's own data (embedded documents are read as themselves): [rule, path]
function* rulesOf(value, path = []) {
  if (Array.isArray(value)) { for (let i = 0; i < value.length; i++) yield* rulesOf(value[i], [...path, i]); return; }
  if (!value || typeof value !== "object") return;
  if (isRule(value)) { yield [value, path]; return; }
  for (const [key, held] of Object.entries(value)) yield* rulesOf(held, [...path, key]);
}
const read = async (doc, { write = true, label = doc.uuid } = {}) => {
  report.documents++;
  const converted = foundry.utils.deepClone(doc._source);
  // Embedded documents are read as themselves: an update carrying them would replace them
  for (const name of Object.keys(doc.constructor.hierarchy ?? {})) delete converted[name];
  const update = {};
  const touched = new Set();
  for (const [rule, path] of rulesOf(converted)) {
    report.rules++;
    const bare = bareOf(rule);
    const changes = tableChanges(rule);
    const bareBefore = bare.length;
    for (const c of changes) c.set(c.after);
    const after = bareOf(rule);
    const where = `${label} ${path.join(".")}`;
    for (const b of bare) report.bare.push({ uuid: doc.uuid, name: doc.name, rule: rule.id, path: path.join("."), at: b.at, reference: `${b.ref ? "@" : ""}${b.name}`, suggested: b.instead,
      convertible: !after.some(a => a.at === b.at && a.name === b.name) });
    if (changes.length) {
      for (const c of changes) report.converted.push({ uuid: doc.uuid, name: doc.name, rule: rule.id, at: c.at, before: c.before, after: c.after, ruleHadBareNames: bareBefore > 0, written: !DRY && write });
      // The outermost list on the rule's path goes whole (a list written by index would be a keyed object)
      const list = path.findIndex(part => typeof part === "number");
      touched.add((list < 0 ? path : path.slice(0, list)).join("."));
    }
    for (const b of after) report.left.push({ uuid: doc.uuid, name: doc.name, rule: rule.id, path: path.join("."), at: b.at, reference: `${b.ref ? "@" : ""}${b.name}`, suggested: b.instead });
  }
  // A setting's default that is a rule's formula (a recipe attached before the conversion): by its key and exact text
  const spec = foundry.utils.getProperty(converted, "flags.midi-qol.configSpec");
  if (Array.isArray(spec)) for (const field of spec) {
    const known = SETTINGS.find(s => s.key === field?.key && s.before === field?.default);
    if (known) { field.default = known.after; touched.add("flags.midi-qol.configSpec"); report.settings.push({ uuid: doc.uuid, name: doc.name, setting: field.key, before: known.before, after: known.after }); }
    else if (typeof field?.default === "string" && bareOf({ id: "x", do: [{ formula: field.default }] }).length) report.left.push({ uuid: doc.uuid, name: doc.name, rule: `(setting ${field.key})`, path: "flags.midi-qol.configSpec", at: "default", reference: field.default, suggested: "name the creature" });
  }
  for (const path of touched) update[path] = foundry.utils.getProperty(converted, path);
  if (!Object.keys(update).length || DRY || !write) return;
  try {
    await doc.update(update);
    // An unlinked token's own: the write is checked where it is stored (an update the base actor already has is dropped)
    for (const [path, value] of Object.entries(update)) if (JSON.stringify(foundry.utils.getProperty(doc._source, path)) !== JSON.stringify(value)) report.failed.push({ uuid: doc.uuid, path, why: "not stored as written" });
  } catch (err) { report.failed.push({ uuid: doc.uuid, why: String(err?.message ?? err) }); }
};
const readItem = async (item, options) => { await read(item, options); for (const effect of item.effects) await read(effect, options); };
const readActor = async (actor, also = () => true, options) => {
  if (also(actor)) await read(actor, options);
  for (const item of actor.items) if (also(item)) await readItem(item, options);
  for (const effect of actor.effects) if (also(effect)) await read(effect, options);
};
for (const item of game.items) await readItem(item);
for (const actor of game.actors) await readActor(actor);
for (const scene of game.scenes) {
  for (const token of scene.tokens) if (!token.actorLink && token.actor)
    await readActor(token.actor, doc => doc instanceof Item ? !!token.delta?.items?.has(doc.id) : doc instanceof ActiveEffect ? !!token.delta?.effects?.has(doc.id) : false);
  // A scene's other documents and theirs (walls, tiles, regions and their behaviours...)
  const deep = async doc => { await read(doc); for (const name of Object.keys(doc.constructor.hierarchy ?? {})) for (const held of doc[name] ?? []) await deep(held); };
  await read(scene);
  for (const name of Object.keys(scene.constructor.hierarchy ?? {})) if (name !== "tokens") for (const doc of scene[name] ?? []) await deep(doc);
}
for (const pack of game.packs) {
  if (pack.metadata.packageType !== "world" || !["Item", "Actor"].includes(pack.documentName)) continue;
  const before = report.bare.length;
  for (const doc of await pack.getDocuments()) { if (doc instanceof Item) await readItem(doc, { write: false }); else await readActor(doc, () => true, { write: false }); }
  report.packs.push({ pack: pack.collection, locked: pack.locked, bare: report.bare.length - before, note: "listed only: never changed by this script" });
}
report.summary = { documents: report.documents, rules: report.rules, bareReferences: report.bare.length, rulesWithBare: new Set(report.bare.map(b => `${b.uuid}#${b.path}`)).size,
  convertibleReferences: report.bare.filter(b => b.convertible).length, textsConverted: report.converted.length, written: !DRY, leftForAPerson: report.left.length, failed: report.failed.length };
globalThis.__bareNamesReport = report;
return report;
