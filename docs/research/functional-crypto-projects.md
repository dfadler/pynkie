# Functional-language crypto projects: where Pynkie fits and what to learn

Researched 2027-01-01. "Checked" means the source was opened; "snippet" means only a search result was seen.

## Answer

- **Income:** no funding route found will pay for an unimplemented language. This is not a near-term income source.
- **Learning:** worth it now, and costs no money or membership. Cardano's Haskell practice is the richest material.
- **Helping with Pynkie:** not inside the Haskell codebases (that takes Haskell). The opening is Cardano **off-chain** code, which is mostly TypeScript.

## What to learn from Cardano

Source: [Chapman, Bailly, Vinogradova, FUNARCH '24](https://www.iog.io/api/research/pdf/ZZQVQ3ZZ) (checked; written by IO about its own work).

| Practice | What they do | For Pynkie |
|---|---|---|
| Pure core, testable shell | Ledger is pure; verification goes to the inner layers, testing to the impure outer ones | Same split that Effect and services encourage |
| Executable specification | Agda spec generates Haskell; QuickCheck feeds both it and production code the same inputs | Compare a reference evaluator with compiled output, and dev with release builds (ADR 0005 calls any difference a compiler bug) |
| Deterministic simulation | The same concurrent code runs on the real runtime or a pure simulator | Worth checking Pynkie's test runtime covers scheduling and time, not only services |
| Language-agnostic conformance suite | Plutus Core has an Agda spec and tests for other implementations | Makes a third-party backend checkable |
| Generators per state | Moved from generating whole chains to individual ledger states, for coverage | Applies to property testing design |
| Costs they admit | Hard to hire Haskell and formal-methods people, immature tools, specialist silos, maintenance | Supports the TypeScript-first audience and tooling priority |

## Landscape

| Project | Language | State at 2027-01-01 | Source |
|---|---|---|---|
| Cardano node, ledger, Plutus | Haskell, Agda | Primary implementation; a Rust node (Amaru) is emerging | paper checked; Amaru snippet |
| Aiken (validators) | written in Rust | Dominant; short of maintainers | [discussion](https://github.com/aiken-lang/aiken/discussions/1429), checked |
| Tezos | OCaml node; LIGO, SmartPy | LIGO activity in 2026 unconfirmed | snippet |
| Mina | OCaml; o1js is TypeScript | Active | [changelog](https://docs.o1labs.org/o1js/changelog), snippet |
| Kadena | Haskell, Pact | Company closed, repos archived. Skip | [org](https://github.com/kadena-io), checked |
| Chia | Chialisp | Active; contract logic flaws exploited in 2026 | [post](https://www.chia.net/blog/2026-wrapped-an-ai-christmas-carol/), checked |
| Stacks | Clarity (decidable) | Active | [docs](https://docs.stacks.co/learn/clarity), checked |
| Ethereum tooling | hevm, Echidna in Haskell | Active | [hevm](https://github.com/argotorg/hevm), checked |
| Aeternity, Ergo | Sophia, Scala | Little activity; releases to August 2026 | snippet |

Polkadot was not researched.

## Cardano developer demand

[Cardano Foundation survey 2025](https://github.com/cardano-foundation/state-of-the-developer-ecosystem/tree/main/2025/data): 109 self-selected respondents, multi-select, tabulated from raw data.

- Validators: Aiken 83, Plu-ts 10, Scalus 10, Plinth 9, OpShin 8, Plutarch 7, Helios 6, Marlowe 3.
- Off-chain: TypeScript 68, JavaScript 25, Rust 22, Python 20, Haskell 19.
- Reported pain: fragmented off-chain libraries, no good transaction builder, unstable CBOR, debugging, testing, docs.

## Where Pynkie could help, in order

1. **Off-chain SDK layer** over Mesh or Lucid Evolution: typed effects for building and submitting transactions, failures in the type, a fake ledger service for tests. Uses the planned `.d.ts` binding generator.
2. **Typed bindings from contract blueprints (CIP-57)** so on-chain and off-chain share types. Check first what existing TypeScript libraries already generate.
3. **An Untyped Plutus Core output target**, so one language covers both sides. The ambitious route: ADR 0005 already allows more targets and the conformance suite gives a correctness check. Costs: script size and execution budget, a moving target (Plutus V4), and competition with Aiken and Pebble (TypeScript-like).

A realistic first proof is a real Cardano binding run through the binding generator's coverage target.

## Getting involved before Pynkie runs

- **Haskell:** the [core contributor guide](https://devex.intersectmbo.org/docs/how-to-guide/advanced/haskell-core-contributor/) (checked) says use Nix, start with tests for existing ledger rules, and filter on `good first issue` or `testing`. A [developer-experience issue](https://github.com/IntersectMBO/developer-experience/issues/201) says the path is underspecified (snippet).
- **Rust:** Aiken needs maintainers, and it is a compiler in Rust like Pynkie's.
- **Compiler and testing practice:** read the Plutus conformance suite and the Agda ledger spec.

## Funding

| Route | Fit today |
|---|---|
| [Intersect tooling sustainability](https://committees.docs.intersectmbo.org/intersect-open-source-committee/about/paid-open-source-model-posm/tooling-sustainability/selection-criteria) | No: excludes new product development, wants adoption. Up to $50k in ada |
| [Intersect maintainer retainer](https://devex.intersectmbo.org/docs/maintainer-retainer/) | No: existing trusted contributors only |
| Project Catalyst | No next round found (snippet) |
| [Tezos Foundation](https://tezos.foundation/grants/) | Unclear: expects plan, roadmap, team, Tezos scope |
| [Ethereum ESP](https://esp.ethereum.foundation/applicants) | Only for a listed wishlist or RFP item |

Awards paid in ada or ETH carry price risk. Applicant-country eligibility and tax treatment were not determined.

## Open

- On-chain language shares come only from the survey.
- How well existing TypeScript libraries already handle blueprints.
- Whether Pynkie's integers, bytes and stack model map onto Plutus Core cost limits.

## Outcomes

Routed from the backlog by one agent per report group; see `.claude/skills/research/routing.md`.

| finding | outcome | where |
|---|---|---|
| Crypto grants as near-term income. | rejected | Report found no route that pays for an unimplemented language. Funding itself tracked in #149. |
| Compare dev and release build outputs on the same inputs. | decided | ADR 0034 |
| Keep a language-agnostic conformance suite so other backends are checkable. | decided | ADR 0034 |
| Typed-effect off-chain SDK over Mesh or Lucid Evolution with a fake ledger service. | fog | #2 |
| Generate typed bindings from CIP-57 contract blueprints; check existing TypeScript libraries first. | fog | #2 |
| Add an Untyped Plutus Core output target covering on-chain code. | fog | #2 |
| Run a real Cardano binding through the binding generator coverage target. | fog | #2 |
| Contribute to Cardano Haskell or Aiken to learn before Pynkie runs. | rejected | A personal activity, not a Pynkie change or decision. |
