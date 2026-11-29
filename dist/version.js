import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
function findPackageJson(start) {
    let current = start;
    for (;;) {
        const candidate = join(current, "package.json");
        if (existsSync(candidate))
            return candidate;
        const parent = dirname(current);
        if (parent === current)
            throw new Error("package.json non trovato");
        current = parent;
    }
}
const here = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(findPackageJson(here), "utf8"));
if (!pkg.version)
    throw new Error("Versione non trovata in package.json");
export const VERSION = pkg.version;
//# sourceMappingURL=version.js.map