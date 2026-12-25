// A world's stored settings after "interactions" became Generic Actions (midi-next, 2026-12-25; no aliases before
// release). Run once per world as a GM script macro or through CDP (node cdp.mjs <host:port>
// tools/world-generic-actions.js), with the renamed midi loaded. It LISTS by default; globalThis.__dryRun = false
// also CONVERTS:
//   ConfigSettings.interactions (the on/off switch)      -> ConfigSettings.genericActions
//   the world setting midi-qol.interactionReach (rows)   -> midi-qol.genericActionReach
//   the world setting midi-qol.interactionProviders      -> midi-qol.genericActionProviders
// An old value replaces the new setting's only while the new one is still at its default. Reload afterwards.
if (!game.user?.isGM) throw new Error("GM only");
const convert = globalThis.__dryRun === false;
const report = { world: game.world.id, converted: convert, found: [] };
const stored = key => game.settings.storage.get("world").find(setting => setting.key === `midi-qol.${key}`);
const parsed = setting => { try { return JSON.parse(setting.value); } catch { return setting.value; } };

const config = stored("ConfigSettings");
const configValue = config && parsed(config);
if (configValue && typeof configValue === "object" && "interactions" in configValue) {
  report.found.push({ setting: "ConfigSettings.interactions", value: configValue.interactions });
  if (convert) {
    const { interactions, ...rest } = configValue;
    await game.settings.set("midi-qol", "ConfigSettings", { ...rest, genericActions: interactions });
  }
}
for (const [from, to] of [["interactionReach", "genericActionReach"], ["interactionProviders", "genericActionProviders"]]) {
  const old = stored(from);
  if (!old) continue;
  const value = parsed(old);
  const current = game.settings.get("midi-qol", to) ?? {};
  const kept = Object.keys(current).length > 0;
  report.found.push({ setting: from, rows: Object.keys(value ?? {}).length, newAlreadySet: kept });
  if (!convert) continue;
  if (!kept && value && typeof value === "object") await game.settings.set("midi-qol", to, value);
  await old.delete();
}
return report;
