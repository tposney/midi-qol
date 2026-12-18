import type { Workflow } from "../Workflow.js";
import type { Activity } from "../../globals.js";
import { type TableRow } from "./tableRows.js";
export type { TableRow };
/**
 * `find`: a table the world or a module supplies, found when drawn: a world table named `name`, else the first of `uuids`
 * that resolves (a module's compendium table: nothing when the module isn't active), else the inline `rows`. So an item
 * can roll on a table midi mustn't copy (a book's), and say what to do when there is none.
 */
export interface TableDeclaration {
    id: string;
    table?: string;
    find?: {
        name?: string;
        uuids?: string[];
    };
    formula?: string;
    rows?: TableRow[];
}
export interface TableResultChoice {
    row: number;
    label: string;
    total: number;
}
export declare function isTableResult(value: unknown): value is TableResultChoice;
export declare function tableDeclaration(activity: Activity | undefined | null): TableDeclaration | undefined;
/** A table drawn: its result, and the drawn row's actions (inline rows' `do`, a core result's flags.midi-qol.do) */
export interface TableDraw extends TableResultChoice {
    do?: unknown[];
}
export declare function rollTable(declaration: TableDeclaration, { workflow, rollData, name, actor }: {
    workflow?: Workflow;
    rollData?: Record<string, unknown>;
    name?: string;
    actor?: Actor.Implementation;
}): Promise<TableDraw | undefined>;
/** The step's work: roll the activity's table, record the result as a choice */
export declare function rollUseTable(workflow: Workflow): Promise<TableDraw | undefined>;
