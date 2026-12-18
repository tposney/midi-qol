// One-off world migration (midi-next pre-release, 2026-12-18): an activity's rules move from
// system.activities.<id>.midiEntries to system.activities.<id>.flags.midi-qol.entries.
// Run as a GM script macro (or through CDP) with the OLD midi-next build loaded: the new build has no
// midiEntries field, so Foundry drops those rules when it prepares the items.
// Dry run by default: set globalThis.__dryRun = false to write. Covers world items, actors' items, unlinked
// tokens' own items and the world's unlocked Item/Actor compendiums (locked ones are listed, not changed).
const DRY = globalThis.__dryRun ?? true;
const report = { dry: DRY, items: [], skipped: [], lockedPacks: [] };
const updateFor = item => {
  const update = {};
  for (const [id, a] of Object.entries(item._source.system?.activities ?? {})) {
    const list = a.midiEntries;
    if (!Array.isArray(list) || !list.length) continue;
    if (Array.isArray(a.flags?.["midi-qol"]?.entries) && a.flags["midi-qol"].entries.length) { report.skipped.push(`${item.uuid} ${id}: has both`); continue; }
    update[`system.activities.${id}.flags.midi-qol.entries`] = list;
    update[`system.activities.${id}.midiEntries`] = [];
  }
  return update;
};
const doItem = async item => {
  const update = updateFor(item);
  if (!Object.keys(update).length) return 0;
  report.items.push(`${item.uuid} (${item.name}): ${Object.keys(update).length / 2}`);
  if (!DRY) await item.update(update);
  return 1;
};
for (const item of game.items) await doItem(item);
for (const actor of game.actors) for (const item of actor.items) await doItem(item);
for (const scene of game.scenes) for (const token of scene.tokens) {
  if (token.actorLink || !token.actor) continue;
  for (const item of token.actor.items) if (token.delta?.items?.has(item.id)) await doItem(item);
}
for (const pack of game.packs) {
  if (pack.metadata.packageType !== "world" || !["Item", "Actor"].includes(pack.documentName)) continue;
  let found = 0;
  for (const doc of await pack.getDocuments()) {
    const items = pack.documentName === "Item" ? [doc] : [...doc.items];
    for (const item of items) {
      if (pack.locked && Object.keys(updateFor(item)).length) { found++; continue; }
      await doItem(item);
    }
  }
  if (found) report.lockedPacks.push(`${pack.collection}: ${found} items (unlock and run again)`);
}
return report;
