// Spread across the repeated runs in raw/. Run: node summarize.mjs > results.txt
// Each cell is  min / median / max  of the per-run medians, in ns per call.
import { readdirSync, readFileSync } from "node:fs";

const dir = new URL("./raw/", import.meta.url);
const cells = new Map(); // "group\tvariant" -> { node: [], bun: [] }
const headers = {};
for (const file of readdirSync(dir).sort()) {
  const engine = file.split("-")[0];
  for (const line of readFileSync(new URL(file, dir), "utf8").split("\n")) {
    if (line.startsWith("#")) { headers[engine] = line; continue; }
    const [group, variant, value] = line.split("\t");
    if (value === undefined) continue;
    const key = `${group}\t${variant}`;
    if (!cells.has(key)) cells.set(key, { node: [], bun: [] });
    cells.get(key)[engine].push(value);
  }
}
const spread = (vs) => {
  if (vs.length === 0) return "-";
  if (vs.some((v) => v.startsWith("fails"))) return [...new Set(vs)].join(",");
  const n = vs.map(Number).sort((a, b) => a - b);
  return `${n[0].toFixed(1)} / ${n[n.length >> 1].toFixed(1)} / ${n[n.length - 1].toFixed(1)}`;
};
for (const h of Object.values(headers)) console.log(h);
console.log("# cells: min / median / max over the runs in raw/, ns per call or element");
let last = "";
for (const [key, v] of cells) {
  const [group, variant] = key.split("\t");
  if (group !== last) { console.log(`\n${group}   (${v.node.length} node runs, ${v.bun.length} bun runs)`); last = group; }
  console.log(`  ${variant.padEnd(20)} node ${spread(v.node).padStart(24)}   bun ${spread(v.bun).padStart(24)}`);
}
