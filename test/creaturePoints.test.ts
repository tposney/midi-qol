import { describe, expect, it } from "vitest";
import { intercept } from "../src/module/api/contracts.js";
import { runConcentrationCheck, runDeathSave, runOpportunity, type ConcentrationCheckPoint, type DeathSavePoint, type OpportunityPoint } from "../src/module/lib/creaturePoints.js";

// Stage I: the points outside a use (a concentration save asked, a death save, an opportunity attack provoked)
const actor = { name: "a" } as unknown as Actor.Implementation;
const token = (name: string) => ({ name }) as unknown as TokenDocument.Implementation;

describe("creature points", () => {
  it("concentration.check: unhandled, the DC as given; a handler may change it or cancel", async () => {
    expect(await runConcentrationCheck(actor, 12)).toBe(12);
    const off = intercept<ConcentrationCheckPoint>("concentration.check", "t.raise", context => { context.dc += 3; });
    expect(await runConcentrationCheck(actor, 12)).toBe(15);
    const offCancel = intercept<ConcentrationCheckPoint>("concentration.check", "t.cancel", context => context.cancel(), { priority: 10 });
    expect(await runConcentrationCheck(actor, 12)).toBeUndefined();
    off(); offCancel();
    expect(await runConcentrationCheck(actor, 12)).toBe(12);
  });

  it("deathSave.roll: cancelled by a handler; the handlers after it don't run", async () => {
    expect(await runDeathSave(actor)).toBe(true);
    const ran: string[] = [];
    const offs = [
      intercept<DeathSavePoint>("deathSave.roll", "t.first", context => { ran.push("first"); context.cancel(); }, { priority: 10 }),
      intercept<DeathSavePoint>("deathSave.roll", "t.second", () => { ran.push("second"); })
    ];
    expect(await runDeathSave(actor)).toBe(false);
    expect(ran).toEqual(["first"]);
    offs.forEach(off => off());
  });

  it("opportunity.provoke: the handler is told who moves, who would attack and how", async () => {
    const about = { mover: token("mover"), reactor: token("reactor"), movementAction: "fly", attackedThisTurn: true };
    expect(await runOpportunity(about)).toBe(true);
    let seen: OpportunityPoint | undefined;
    const off = intercept<OpportunityPoint>("opportunity.provoke", "t.flyby", context => { seen = context; if (context.movementAction === "fly") context.cancel(); });
    expect(await runOpportunity(about)).toBe(false);
    expect(seen?.mover.name).toBe("mover");
    expect(seen?.reactor.name).toBe("reactor");
    expect(seen?.attackedThisTurn).toBe(true);
    expect(await runOpportunity({ ...about, movementAction: "walk" })).toBe(true);
    off();
  });
});
