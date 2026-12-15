import { describe, expect, it } from "vitest";
import { register, setServiceProblemReporter, unregister } from "../src/module/api/services.js";
import { defineTargetACService, targetACContributions } from "../src/module/services/targetAC/service.js";

describe("targetAC service", () => {
  const query = { attacker: {} as TokenDocument.Implementation, target: {} as TokenDocument.Implementation };

  it("collects every contributor's non-zero, finite delta; a failing or bad one is skipped and reported", () => {
    defineTargetACService();
    const problems: string[] = [];
    setServiceProblemReporter((serviceId, _provider, message) => problems.push(`${serviceId}: ${message}`));
    register("targetAC", "t.mounted", { for: () => ({ delta: 2, label: "Mounted" }) });
    register("targetAC", "t.none", { for: () => undefined });
    register("targetAC", "t.zero", { for: () => ({ delta: 0, label: "Zero" }) });
    register("targetAC", "t.bad", { for: () => ({ delta: Number.NaN, label: "Bad" }) });
    register("targetAC", "t.throws", { for: () => { throw new Error("boom"); } });
    try {
      expect(targetACContributions(query)).toEqual([{ delta: 2, label: "Mounted" }]);
      expect(problems).toEqual(["targetAC: delta is not a finite number", "targetAC: for failed"]);
    } finally {
      for (const id of ["t.mounted", "t.none", "t.zero", "t.bad", "t.throws"]) unregister("targetAC", id);
    }
  });
});
