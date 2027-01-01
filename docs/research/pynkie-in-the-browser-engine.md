# Pynkie in the browser engine

Research for [issue 129](https://github.com/dfadler/pynkie/issues/129), gathered 2027-01-01. Nothing was built.

"Checked" means the source was read this session. "Excerpt" means only a search excerpt or a third-party page was seen. "Unverified" means memory or inference.

## Answer

- **Fork Servo, pinned to a release, and add Pynkie beside JavaScript before trying to remove it.** This is a judgment from the comparison below, not a measured result.
- **No shipping browser was found with a supported way to register a second script engine.** A search is not proof; reading each engine's script-element code would settle it.
- **A "Pynkie in place of JavaScript" page does not need a fork to be tried.** The HTML standard leaves a `<script>` of an unrecognised type unexecuted, so an in-page loader can read it and compile it to JavaScript or Wasm ([HTML, scripting](https://html.spec.whatwg.org/multipage/scripting.html), checked). A fork teaches something new only about parser integration, start-up cost and a separate engine.

## Browsers

| | Chromium | Firefox | WebKit | Ladybird | Servo |
|---|---|---|---|---|---|
| Script engine | V8 (C++) | SpiderMonkey (C++) | JavaScriptCore (C++) | LibJS (mostly Rust) | SpiderMonkey under a Rust engine |
| Repository size | ~70 GB | ~5.9 GB | ~13.6 GB | ~0.8 GB | ~2.1 GB |
| Commits, December 2026 | ~26,900 | ~8,200 | ~3,600 | ~11,300 | ~580 |
| Licence | BSD-3 and third-party | MPL-2.0 (unverified) | LGPL and BSD | BSD-2 | MPL-2.0 |

Sizes and commit counts are from the GitHub API for each project's repository; the Ladybird and Servo commit counts were rechecked. Clean build time on an arm64 Mac is unverified for all five. Documented disk needs are at least 100 GB for [Chromium on Linux](https://chromium.googlesource.com/chromium/src/+/main/docs/linux/build_instructions.md) and 30 GB for [Firefox on macOS](https://source.firefox.dev/docs/setup/macos_build.html).

### Why Servo

- Engine, DOM and the Pynkie compiler are all Rust.
- It changes about a twentieth as much as Ladybird and tags monthly releases (`v0.9.0`, 2026-12-11; checked).
- WebIDL generates Rust traits that the DOM structs implement ([book](https://book.servo.org/design-documentation/script/dom-bindings.html)), so a second binding generator has a concrete target.
- The hook point is visible: `components/script/dom/html/scripting/htmlscriptelement.rs` holds the list of JavaScript MIME types and the `ScriptType` enum (checked).

Costs: rooting, tracing and wrapper objects share the [`script_bindings` crate](https://github.com/servo/servo/tree/main/components/script_bindings) with SpiderMonkey, so removing SpiderMonkey is much harder than adding a second consumer of the DOM (inference). Servo also passes fewer web platform tests: a rough count over [wpt.fyi](https://wpt.fyi/runs) runs (not its official metric, and not rechecked) gave Chrome 94.9%, Ladybird 85.4% and Servo 74.1%.

[project-sisu](https://github.com/Preckster/project-sisu) is a third-party Servo fork that aims to move the whole stack to Rust, reported to build on the Boa engine on its development branch (excerpt; not read). It is the first place to look for a worked engine swap.

### Runner-up: Ladybird

Small and BSD-licensed, with a [host-object C ABI](https://github.com/LadybirdBrowser/ladybird/blob/master/Libraries/LibJS/HostObjectABI.h). Its engine and bindings are mid-rewrite to Rust and move very fast, and bindings are built around JavaScript [wrapper objects](https://github.com/LadybirdBrowser/ladybird/blob/master/Documentation/WrapperArchitecture.md). If chosen, pin a commit and do not plan to rebase. Its first alpha was [2026-11-23](https://ladybird.org/posts/alpha/).

## Ways to plug in

| Route | Fork needed | What it tests | Main cost |
|---|---|---|---|
| Compile to JavaScript in the page | No | The language and a browser platform | Nothing new about engines; the baseline |
| Compile to WasmGC with a JavaScript layer | No | A compiled form without JavaScript semantics | Web APIs are still reached through JavaScript |
| Interpreter shipped as Wasm in the page | No | An interpreter | Download size; a bridge to the DOM |
| Native engine beside SpiderMonkey in a fork | Yes | Parser integration, start-up, direct DOM bindings | Bindings and garbage collection |
| Emit the engine's bytecode | Yes | Little | No stable bytecode format found |

- Brython already runs `text/python` scripts by translating them to JavaScript ([wiki](https://github.com/brython-dev/brython/wiki/How-Brython-works), old).
- WasmGC and JS string builtins are finished; the component model is at phase 1, so Wasm has no direct DOM access ([proposals](https://github.com/WebAssembly/proposals/blob/main/README.md), [Mozilla, February 2026](https://hacks.mozilla.org/2026/02/making-webassembly-a-first-class-language-on-the-web/)).
- V8's bytecode is not a stable format ([gist](https://gist.github.com/addyosmani/a74668d403c6de5b86b25e9daf6fe385), excerpt). SpiderMonkey's serialised stencils appear tied to a build (weak); LibJS's layout changes often ([pull request](https://github.com/LadybirdBrowser/ladybird/pull/19085)).

## Precedents

- **Dart:** in 2015 the team dropped the plan to put the Dart VM in Chrome, for reach beyond Chrome and one compile-to-JavaScript workflow ([announcement](https://news.dartlang.org/2015/03/dart-for-entire-web.html), checked).
- **Gecko** once added other script languages, including Python ([bug 255942](https://bugzilla.mozilla.org/show_bug.cgi?id=255942), excerpt). Why it was removed is unverified.
- **Native Client and PNaCl** were retired for WebAssembly ([migration guide](https://developer.chrome.com/docs/native-client/migration), excerpt).

## Garbage collection

A page holds cycles between DOM nodes and the callbacks attached to them. Chrome traces across the V8 and C++ heaps to collect them ([V8](https://v8.dev/blog/tracing-js-dom)). A Pynkie runtime with its own heap would need handle tables and could leak such cycles; in a fork, a native engine has to join the browser's tracing. This is likely the largest cost of the native route (inference).

## "One to one with JavaScript"

Not settled by this research. [ADR 0020](../adr/0020-a-syntax-is-a-view-and-users-can-define-views.md) says a view adds no construct and no meaning, and JavaScript has mutation, loops and exceptions that Pynkie lacks. A view can only spell Pynkie's constructs as JavaScript would; a full mapping of JavaScript is a converter or a separate language.

## Prototype to build next

One Servo fork that runs one `<script type="text/pynkie">` that changes a page:

1. Recognise the script type in `htmlscriptelement.rs`.
2. Hand-bind about five DOM methods and one event.
3. Compare with the same script compiled to JavaScript on unmodified Servo.

Only then consider a WebIDL generator, and whether SpiderMonkey has to go. A timed clean build of Servo comes first, since build time is unverified.

## A runtime as an extra offering

The core language and compiler do not change. A browser runtime is something Pynkie could offer later, beside JavaScript output, with the compiler still checking programs before they ship. The runtime is new work: Pynkie has no interpreter today. Garbage collection across DOM nodes and Pynkie callbacks is an engineering problem to solve, not a reason to stop.

## Long-term goal: try every candidate

Each browser gets a solution that fits its own architecture. The starting points below are unverified beyond what the comparison above cites.

| Browser | Starting point |
|---|---|
| Servo | A second consumer of the generated Rust binding traits |
| Ladybird | The host-object C ABI and the LibJS Rust API |
| Chromium | A second Blink binding generator; tracing with Oilpan |
| Firefox | `dom/bindings/Codegen.py`; the cycle collector |
| WebKit | A second generator in `WebCore/bindings/scripts`; JavaScriptCore's collector |

Servo goes first.
