import { readFileSync, writeFileSync } from "node:fs";
import { z } from "zod";
import { defineTool } from "./types.js";
import { resolveInProject } from "./safepath.js";
import { lineDiff } from "./diff.js";
const schema = z.object({
    path: z.string().min(1),
    oldString: z.string().min(1),
    newString: z.string(),
    replaceAll: z.boolean().default(false),
});
export const editTool = defineTool({
    name: "edit",
    description: "Sostituisce una stringa esatta in un file. Per default richiede corrispondenza univoca.",
    schema,
    jsonSchema: {
        type: "object",
        properties: {
            path: { type: "string" },
            oldString: { type: "string" },
            newString: { type: "string" },
            replaceAll: { type: "boolean" },
        },
        required: ["path", "oldString", "newString"],
        additionalProperties: false,
    },
    risk: "high",
    preview(args, ctx) {
        const absolute = resolveInProject(ctx.cwd, args.path);
        const before = readFileSync(absolute, "utf8");
        const after = apply(before, args.oldString, args.newString, args.replaceAll);
        return [`--- ${args.path}`, `+++ ${args.path}`, ...lineDiff(before, after)].join("\n");
    },
    async run(args, ctx) {
        const absolute = resolveInProject(ctx.cwd, args.path);
        const before = readFileSync(absolute, "utf8");
        const after = apply(before, args.oldString, args.newString, args.replaceAll);
        writeFileSync(absolute, after, "utf8");
        const count = args.replaceAll ? before.split(args.oldString).length - 1 : 1;
        return [`Modificato ${args.path}: ${count} sostituzione/i`, ...lineDiff(before, after, 1)].join("\n");
    },
});
function apply(before, oldString, newString, replaceAll) {
    const occurrences = before.split(oldString).length - 1;
    if (occurrences === 0)
        throw new Error("Stringa non trovata nel file: rileggi il file con read e copia il testo esatto");
    if (occurrences > 1 && !replaceAll) {
        throw new Error(`Trovate ${occurrences} corrispondenze: usa replaceAll=true o una stringa piu' lunga`);
    }
    // split/join evita l'interpretazione di $& e simili da parte di String.replace
    if (replaceAll)
        return before.split(oldString).join(newString);
    const index = before.indexOf(oldString);
    return before.slice(0, index) + newString + before.slice(index + oldString.length);
}
//# sourceMappingURL=edit.js.map