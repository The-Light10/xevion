// Diff compatto riga per riga (LCS), sufficiente per le anteprime di modifica.
const MAX_LINES = 60;
export function lineDiff(before, after, context = 2) {
    const a = before.split(/\r?\n/);
    const b = after.split(/\r?\n/);
    // taglia prefisso e suffisso comuni per tenere piccola la matrice
    let start = 0;
    while (start < a.length && start < b.length && a[start] === b[start])
        start += 1;
    let endA = a.length;
    let endB = b.length;
    while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
        endA -= 1;
        endB -= 1;
    }
    const midA = a.slice(start, endA);
    const midB = b.slice(start, endB);
    const ops = [];
    if (midA.length * midB.length > 250_000) {
        ops.push(...midA.map((line) => `-${line}`), ...midB.map((line) => `+${line}`));
    }
    else {
        const table = Array.from({ length: midA.length + 1 }, () => new Array(midB.length + 1).fill(0));
        for (let i = midA.length - 1; i >= 0; i -= 1) {
            for (let j = midB.length - 1; j >= 0; j -= 1) {
                table[i][j] = midA[i] === midB[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
            }
        }
        let i = 0;
        let j = 0;
        while (i < midA.length || j < midB.length) {
            if (i < midA.length && j < midB.length && midA[i] === midB[j]) {
                ops.push(` ${midA[i]}`);
                i += 1;
                j += 1;
            }
            else if (j < midB.length && (i >= midA.length || table[i][j + 1] >= table[i + 1][j])) {
                ops.push(`+${midB[j]}`);
                j += 1;
            }
            else {
                ops.push(`-${midA[i]}`);
                i += 1;
            }
        }
    }
    const head = a.slice(Math.max(0, start - context), start).map((line) => ` ${line}`);
    const tail = a.slice(endA, endA + context).map((line) => ` ${line}`);
    const lines = [`@@ riga ${start + 1} @@`, ...head, ...ops, ...tail];
    if (lines.length > MAX_LINES) {
        return [...lines.slice(0, MAX_LINES), `... (${lines.length - MAX_LINES} righe non mostrate)`];
    }
    return lines;
}
//# sourceMappingURL=diff.js.map