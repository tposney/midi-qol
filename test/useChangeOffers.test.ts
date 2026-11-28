import { describe, expect, it } from "vitest";
import { changeOffersFor, nextDie } from "../src/module/lib/entries/useChangeOffers.js";

describe("different in some cases", () => {
  it("offers by the chip that is open", () => {
    expect(changeOffersFor("part.1").map(o => o.id)).toEqual(["damageDice", "damageType"]);
    expect(changeOffersFor("target").map(o => o.id)).toEqual(["range"]);
    expect(changeOffersFor("basics").map(o => o.id)).toEqual(["activation", "duration"]);
    expect(changeOffersFor("all")).toHaveLength(5);
    expect(changeOffersFor("dc")).toEqual([]);
    expect(changeOffersFor(undefined)).toEqual([]);
  });

  it("starts a dice change at the next die up", () => {
    expect([4, 6, 8, 10, 12, undefined].map(nextDie)).toEqual([6, 8, 10, 12, 12, 4]);
    expect(changeOffersFor("part.0")[0].change(8)).toEqual({ damageDie: 12 - 2 });
  });

  it("changes what is known before targets at set-up, damage once targets are known", () => {
    expect(changeOffersFor("all").map(o => [o.id, o.on])).toEqual([["damageDice", "use.targeted"], ["damageType", "use.targeted"],
      ["range", "use.configure"], ["activation", "use.configure"], ["duration", "use.configure"]]);
  });
});
