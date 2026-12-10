/*
 * What a GM writes for a user who can't (GMAction's updateDocument / deleteDocuments): a player's client can ask for
 * any write, so only these document types, and for some only these fields. `placeable`: any other document of a scene
 * (an entry home registered by a module on tiles, walls...).
 */
export const GM_UPDATABLE: Record<string, true | readonly string[]> = {
  Actor: true,
  Token: true,
  ActiveEffect: true,
  Item: true,
  Region: ["flags.midi-qol.areaState", "flags.midi-qol.entryLimits"],
  placeable: ["flags.midi-qol.entryLimits"]
};

/** Embedded documents a GM deletes for a user who can't */
export const GM_DELETABLE: readonly string[] = ["ActiveEffect"];

/** An update's changed paths, as foundry.utils.flattenObject's keys; `-=` / `==` key operators name their field */
function changedPaths(update: Record<string, unknown>, prefix = ""): string[] {
  return Object.entries(update).flatMap(([key, value]) => {
    const path = prefix + key.split(".").map(part => part.replace(/^(-=|==)/, "")).join(".");
    const plain = !!value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;
    return plain && Object.keys(value).length ? changedPaths(value as Record<string, unknown>, `${path}.`) : [path];
  });
}

/**
 * Whether a GM may make this update for another user
 * @param kind the document's documentName, or "placeable" for a scene's document with no entry of its own
 */
export function gmMayUpdate(kind: string, update: Record<string, unknown>): boolean {
  const allowed = GM_UPDATABLE[kind];
  if (allowed === true) return true;
  if (!allowed) return false;
  return changedPaths(update).every(path => path === "_id" || allowed.some(field => path === field || path.startsWith(`${field}.`)));
}
