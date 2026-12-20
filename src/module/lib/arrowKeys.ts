/*
 * Arrow keys as in Foundry 13 (a user setting): Foundry 14 gave token movement its own bindings (Move: W A S D) and left
 * the arrow and numpad keys panning the canvas. Foundry 13 moved the controlled tokens with them and panned with Ctrl.
 * The setting rewrites core's Move and Pan bindings on each of the user's clients; bindings the user changed themselves
 * (neither layout) are left alone.
 */

export const ARROW_KEYS_SETTING = "ArrowKeys";
const DIRECTIONS = ["Up", "Down", "Left", "Right", "UpLeft", "UpRight", "DownLeft", "DownRight"] as const;

type Binding = { key: string, modifiers?: string[] };
type Layout = { move: Binding[] | undefined, pan: Binding[] | undefined };

const defaults = (action: string): Binding[] =>
  ((game.keybindings?.actions.get(`core.${action}`) as { editable?: Binding[] } | undefined)?.editable ?? []).map(b => ({ key: b.key, modifiers: [...(b.modifiers ?? [])] }));

/** Foundry 13's layout for a direction: the pan keys move too, and pan with Ctrl */
function v13Layout(direction: string): Layout {
  const pan = defaults(`pan${direction}`);
  const control = foundry.helpers.interaction.KeyboardManager.MODIFIER_KEYS.CONTROL;
  return {
    move: [...defaults(`move${direction}`), ...pan],
    pan: pan.map(b => ({ key: b.key, modifiers: [...new Set([...(b.modifiers ?? []), control])] }))
  };
}

const same = (a: Binding[] | undefined, b: Binding[] | undefined) => {
  const norm = (list: Binding[] | undefined) => list && JSON.stringify(list.map(x => `${x.key}+${[...(x.modifiers ?? [])].sort().join("+")}`).sort());
  return norm(a) === norm(b);
};

/** Core's bindings set to the user's choice; a direction whose bindings are the user's own is not changed */
export async function applyArrowKeys(): Promise<void> {
  if (!game.keybindings || !game.settings) return;
  const v13 = game.settings.get("midi-qol", ARROW_KEYS_SETTING as never) === "v13";
  const stored = game.settings.get("core", "keybindings") as Record<string, Binding[] | undefined>;
  for (const direction of DIRECTIONS) {
    const move = `move${direction}`, pan = `pan${direction}`;
    if (!game.keybindings.actions.has(`core.${move}`) || !game.keybindings.actions.has(`core.${pan}`)) continue;
    const old = v13Layout(direction);
    const isDefault = stored[`core.${move}`] === undefined && stored[`core.${pan}`] === undefined;
    const isV13 = same(stored[`core.${move}`], old.move) && same(stored[`core.${pan}`], old.pan);
    if (v13 && isDefault) {
      await game.keybindings.set("core", move, old.move as never);
      await game.keybindings.set("core", pan, old.pan as never);
    } else if (!v13 && isV13) {
      await game.keybindings.set("core", move, undefined as never);
      await game.keybindings.set("core", pan, undefined as never);
    }
  }
}

export function registerArrowKeysSetting() {
  game.settings?.register("midi-qol", ARROW_KEYS_SETTING as never, {
    name: "midi-qol.ArrowKeys.Name", hint: "midi-qol.ArrowKeys.Hint", scope: "user", config: false, type: String, default: "v14",
    choices: { v14: "midi-qol.ArrowKeys.v14", v13: "midi-qol.ArrowKeys.v13" },
    onChange: () => { void applyArrowKeys(); }
  } as never);
  // Each client the user plays on: keybindings are stored per browser
  Hooks.once("ready", () => { void applyArrowKeys(); });
}
