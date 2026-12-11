import { i18n } from "../midi-qol.js";
import { safeGetGameSetting, safeSetGameSetting } from "./settings.js";

/*
 * One choice for where midi and Coven's Automation Toolkit do the same job (docs/CatAdapter): midi's or CAT's. The
 * settings involved are midi's providers (pushes and pulls, grapples, weapon masteries), whether CAT's Mass Apply may
 * replace an item an overlay automates, and CAT's own switches that midi steps aside for (its legendary actions prompt).
 * Applied at once, after the GM confirms the list of what changes.
 */

export type AutomationPreference = "midi" | "cat";

interface Change { label: string, now: string, to: string, apply: (config: StoredConfig) => Promise<unknown> | void }
type StoredConfig = Record<string, unknown> & { services?: Record<string, { provider?: string }> };

const providerLabel = (id: unknown) => i18n(`midi-qol.ForcedMovementProviderOptions.${String(id || "auto")}`);
const onOff = (value: unknown) => i18n(value ? "midi-qol.OverlayItems.On" : "midi-qol.OverlayItems.Off");

function changesFor(prefer: AutomationPreference, config: StoredConfig): Change[] {
  const provider = prefer === "cat" ? "cat" : "midi-qol";
  const changes: Change[] = [];
  for (const [key, label] of [["forcedMovementProvider", "midi-qol.ForcedMovementProvider.Name"], ["grappleProvider", "midi-qol.GrappleProvider.Name"]] as const) {
    if (config[key] !== provider) changes.push({ label: i18n(label), now: providerLabel(config[key]), to: providerLabel(provider), apply: c => { c[key] = provider; } });
  }
  const mastery = config.services?.weaponMastery?.provider;
  if (mastery !== provider) changes.push({ label: i18n("midi-qol.Services.Name.weaponMastery"), now: providerLabel(mastery), to: providerLabel(provider),
    apply: c => { c.services = { ...(c.services ?? {}), weaponMastery: { ...(c.services?.weaponMastery ?? {}), provider } }; } });
  const guard = prefer === "midi";
  if ((safeGetGameSetting("midi-qol", "OverlayCatGuard") !== false) !== guard)
    changes.push({ label: i18n("midi-qol.OverlayCatGuard.Name"), now: onOff(!guard), to: onOff(guard), apply: () => safeSetGameSetting("midi-qol", "OverlayCatGuard", guard) });
  const legendary = prefer === "cat";
  if (safeGetGameSetting("cat", "legendaryActionsPrompt") !== undefined && !!safeGetGameSetting("cat", "legendaryActionsPrompt") !== legendary)
    changes.push({ label: `CAT: ${i18n("CAT.Settings.LegendaryActionsPrompt.Name")}`, now: onOff(!legendary), to: onOff(legendary),
      apply: () => safeSetGameSetting("cat", "legendaryActionsPrompt", legendary) });
  return changes;
}

/**
 * Lists what the choice changes, and on the GM's yes applies it
 * @param prefer midi's automation or CAT's where both do the same job
 * @returns whether anything changed
 */
export async function applyAutomationPreference(prefer: AutomationPreference): Promise<boolean> {
  if (!game.user?.isGM) return false;
  const config = foundry.utils.deepClone(game.settings.get("midi-qol", "ConfigSettings")) as unknown as StoredConfig;
  const changes = changesFor(prefer, config);
  if (!changes.length) {
    ui.notifications?.info(i18n("midi-qol.AutomationPreference.NoChange"));
    return false;
  }
  const escape = (text: string) => foundry.utils.escapeHTML(text);
  const rows = changes.map(c => `<li><strong>${escape(c.label)}</strong>: ${escape(c.now)} → ${escape(c.to)}</li>`).join("");
  const ok = await foundry.applications.api.DialogV2.confirm({
    window: { title: i18n(prefer === "cat" ? "midi-qol.AutomationPreference.Cat" : "midi-qol.AutomationPreference.Midi") },
    content: `<p>${escape(i18n("midi-qol.AutomationPreference.Confirm"))}</p><ul>${rows}</ul>`
  });
  if (!ok) return false;
  for (const change of changes) await change.apply(config);
  await game.settings.set("midi-qol", "ConfigSettings", config as never);
  ui.notifications?.info(i18n("midi-qol.AutomationPreference.Done"));
  return true;
}
