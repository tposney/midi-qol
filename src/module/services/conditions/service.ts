import { defineService, reportServiceProblem } from "../../api/services.js";

/*
 * Evaluating condition expressions (activation, effect and reaction conditions, flag values): midi builds the data and
 * helpers a condition sees and handles the result; the provider runs the text. DAE's evaluator is the default
 * (`DAE.evaluateExpression`): with DAE's script approval on it runs only a checked subset of JavaScript unless the
 * text is approved. With no provider available a condition is not run: the caller's error value is returned.
 *
 *   MidiQOL.services.register("conditions", "my-module", { evaluate: query => myEvaluator(query) },
 *     { label: "My Module", priority: 10, available: () => game.modules.get("my-module")?.active });
 */

export interface ConditionQuery {
  expression: string;
  /** Names the expression may use: the condition's data and midi's helpers */
  sandbox: object;
  /** The expression may `await`: the result is a promise */
  isAsync: boolean;
  /** Returned when it throws or is refused */
  onErrorReturn: unknown;
  /** Told of an error, or of a refusal (`refused` true) */
  onError: (err: unknown, refused: boolean) => void;
  /** Sandbox names whose functions are all midi's helpers (`dice.duplicates(...)`) */
  namespaces: readonly string[];
  /** Read-only methods of midi's values beside the provider's own list (`w.triggerFacts()`) */
  methods: readonly string[];
}

export interface ConditionsProvider {
  evaluate(query: ConditionQuery): unknown;
}

declare module "../../api/services.js" {
  interface MidiServices { conditions: ConditionsProvider }
}

type DaeEvaluate = (text: string, sandbox: object, options: { isAsync?: boolean, onErrorReturn?: unknown, onError?: (err: unknown, refused: boolean) => void, namespaces?: readonly string[], methods?: readonly string[] }) => unknown;
const daeEvaluate = (): DaeEvaluate | undefined => {
  const evaluate: unknown = foundry.utils.getProperty(globalThis, "DAE.evaluateExpression");
  return typeof evaluate === "function" ? evaluate as DaeEvaluate : undefined;
};

const daeConditions: ConditionsProvider = {
  evaluate: ({ expression, sandbox, isAsync, onErrorReturn, onError, namespaces, methods }) => daeEvaluate()!(expression, sandbox, { isAsync, onErrorReturn, onError, namespaces, methods })
};

export let conditionsService: ReturnType<typeof defineService<ConditionsProvider>> | undefined;

export function defineConditionsService() {
  conditionsService = defineService<ConditionsProvider>("conditions", {
    kind: "single",
    label: "midi-qol.Services.Name.conditions", description: "midi-qol.Services.About.conditions"
  });
  // DAE's one setting for macros and expressions, shown here: off, conditions run as written
  conditionsService.register("dae", daeConditions, { label: "DAE", priority: 0, available: () => !!daeEvaluate(), settings: {
    schema: () => ({ approval: new foundry.data.fields.StringField({ label: "dae.scriptApproval.Name", hint: "dae.scriptApproval.Hint", initial: "auto",
      choices: { auto: "dae.scriptApproval.auto", enforce: "dae.scriptApproval.enforce", off: "dae.scriptApproval.off" } }) }),
    get: () => game.settings?.settings.has("dae.scriptApproval" as never) ? game.settings.get("dae" as never, "scriptApproval" as never) : undefined,
    set: (_key, value) => game.settings?.settings.has("dae.scriptApproval" as never) ? game.settings.set("dae" as never, "scriptApproval" as never, value as never) : undefined
  } });
}

let warned = false;

/** Evaluate a condition through the provider in use; none available: not run, `onErrorReturn` */
export function evaluateCondition(query: ConditionQuery): unknown {
  const provider = conditionsService?.get();
  if (!provider) {
    if (!warned) {
      warned = true;
      reportServiceProblem("conditions", "none", "no condition evaluator: conditions are not evaluated (DAE 14.6.12 or later provides one)");
      if (game.user?.isGM) ui.notifications?.error("midi-qol | conditions are not evaluated: update DAE to 14.6.12 or later", { permanent: true });
    }
    return query.isAsync ? Promise.resolve(query.onErrorReturn) : query.onErrorReturn;
  }
  try {
    return provider.evaluate(query);
  } catch (err) {
    query.onError(err, false);
    return query.isAsync ? Promise.resolve(query.onErrorReturn) : query.onErrorReturn;
  }
}
