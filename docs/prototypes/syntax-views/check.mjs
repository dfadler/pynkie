// PROTOTYPE. Runs the engine inside index.html from the command line:
//   node docs/prototypes/syntax-views/check.mjs
// Prints every sample in every view, then the checks. Exits 1 if any check fails.
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
new Function(/<script id="engine">([\s\S]*?)<\/script>/.exec(html)[1])();
const SV = globalThis.SV;

let failed = 0;
const check = (label, ok, detail = "") => { if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"} ${label}${ok ? "" : "  " + detail}`); };
const show = process.argv.includes("--show");

for (const s of SV.samples) for (const name of Object.keys(SV.views)) {
  const r = SV.roundTrip(s, name);
  check(`round trip: ${s.name} in ${name}`, r.ok, r.error);
  if (show && r.text) console.log(r.text.replace(/^/gm, "      ") + "\n");
}

// Exact spellings from ADR 0008 and ADR 0017.
const curry = i => SV.roundTrip(SV.samples[i], "Curry").text ?? "";
check("Curry writes a signature line and an equation", curry(0).includes("pub wait : Light -> Int\nwait light = match light {"));
check("Curry case fields are spaced as ADR 0017 shows", curry(0).includes("Flashing (perMinute : Int)"));
check("Curry leaves off a trailing argument", curry(1).includes("incAll xs = List.map (Int.add 1) xs"));
check("Curry keeps a hole in the middle", curry(1).includes("List.map (Int.div _ 2) xs"));
check("no signature line when nothing is annotated", curry(1).includes("\n\nincAll xs ="));
check("a one-parameter function that returns a function", curry(2).includes("adder : Int -> Int -> Int\nadder n = m -> n + m"));
check("a function-typed parameter and unwritten types in a signature", curry(2).includes("twice : (Int -> Int, _) -> _\ntwice f x = f (f x)"));
check("ADR 0018: a two-parameter signature lists its parameters in brackets", curry(2).includes("add : (Int, Int) -> Int\nadd a b = a + b"));
check("ADR 0018: type application is the same text in Curry", curry(1).includes("halve : List<Int> -> List<Int>\nhalve xs =") && curry(3).includes("pub greet : String -> Effect<Unit, IoError>"));
check("ADR 0018: a lambda with several parameters", curry(2).includes("List.fold ((acc, x) -> acc + x) 0 xs"));
check("a view can still spell types and lambdas the Haskell way", (SV.roundTrip(SV.samples[2], "Haskell habit (on Curry)").text ?? "").includes("sum : List Int -> Int\nsum xs = List.fold (\\acc x -> acc + x) 0 xs"));

// Cross-view: Paren -> Curry -> Paren gives the same tree and the same Paren text.
for (const s of SV.samples) {
  const c = SV.convert(s.src, "Paren", "Curry", s.ops), p1 = SV.convert(s.src, "Paren", "Paren", s.ops);
  const p2 = SV.convert(c.text, "Curry", "Paren", s.ops);
  check(`Paren to Curry and back: ${s.name}`, SV.same(c.tree, p2.tree) && p1.text === p2.text);
}

// Clashes are escaped, not rejected.
const clash = SV.samples[4];
check("a keyword-named function is escaped", SV.roundTrip(clash, "Haskell habit (on Curry)").text?.includes("#of #case = #case + 1"));
check("an operator spelled like the view's arrow is escaped", SV.roundTrip(clash, "Fat arrow (on Paren)").text?.includes("a #=> b"));

// Derived information is printed, and ignored when read back.
const agent = SV.roundTrip(SV.samples[1], "Agent (on Paren)").text ?? "";
check("the agent view shows inferred types", agent.includes("fn isEven(n «: Int») «: Bool» ="));
const stale = SV.convert(agent.replace("«: Int»", "«: String»"), "Agent (on Paren)", "Paren");
check("a stale annotation is ignored", stale.text === SV.convert(SV.samples[1].src, "Paren", "Paren").text);

// A signature that disagrees with its equation is an error.
let msg = "";
try { SV.convert(curry(2).replace("add : (Int, Int) -> Int", "add : Int -> Int -> Int"), "Curry", "Paren"); } catch (e) { msg = e.message; }
check("ADR 0018: a Haskell-habit signature is rejected with the counts", /signature of add is a function of 1 parameter but its equation binds 2/.test(msg), msg);

// The definition-time check.
for (const name of Object.keys(SV.views)) check(`no conflicts found in ${name}`, SV.conflicts(SV.views[name]).length === 0, SV.conflicts(SV.views[name]).join("; "));
check("no conflicts in the next edition of Paren", SV.conflicts(SV.PAREN_2).length === 0);
check("the fat-arrow view is rejected on the next edition", SV.conflicts(SV.FAT_ARROW_2).length > 0);
if (show) console.log("      " + SV.conflicts(SV.FAT_ARROW_2).join("\n      "));

console.log(failed ? `\n${failed} check(s) failed` : "\nall checks passed");
process.exit(failed ? 1 : 0);
