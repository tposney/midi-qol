/**
 * The choice with a higher bonus than the one rolled, and why it wasn't taken ("disadvantage": it has; "advantage":
 * the rolled one has), for the roll's flavour. Nothing when the highest bonus was rolled.
 */
export function passedOverChoice(
  rollChoices: { value: string; label: string; modifier: string }[],
  advantageMap: Record<string, { hasAdvantage: boolean; hasDisadvantage: boolean }> | undefined,
  chosenId: string | undefined
): { label: string, modifier: string, reason: "advantage" | "disadvantage" } | undefined {
  const chosen = rollChoices.find(c => c.value === chosenId);
  if (!chosen) return undefined;
  const bonus = (c: { modifier: string }) => parseInt(c.modifier) || 0;
  const higher = rollChoices.filter(c => bonus(c) > bonus(chosen)).sort((a, b) => bonus(b) - bonus(a))[0];
  if (!higher) return undefined;
  const theirs = advantageMap?.[higher.value];
  const ours = advantageMap?.[chosen.value];
  if (theirs?.hasDisadvantage && !theirs.hasAdvantage) return { label: higher.label, modifier: higher.modifier, reason: "disadvantage" };
  if (ours?.hasAdvantage && !ours.hasDisadvantage) return { label: higher.label, modifier: higher.modifier, reason: "advantage" };
  return undefined;
}
