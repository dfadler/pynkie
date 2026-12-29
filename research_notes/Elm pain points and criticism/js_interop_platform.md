# Elm criticism: JavaScript interop and platform restrictions

Research date: 2026-12-29. Scope: interop and platform access only (language design, governance and ecosystem are covered by other researchers).

Reading guide: everything under "Cited Findings" was read from the linked page during this session. Anything I know only from background knowledge and did not re-verify is under "Gaps", labelled as unverified.

Current-version check (applies to every section): the current stable Elm release is **0.19.3** (GitHub release dated 2 Oct, announced on Discourse 5 Oct 2026), with a **0.19.4-beta** pre-release dated 3 Dec. 0.19.2 (6 Jul) and 0.19.3 release notes both say there are no language changes; 0.19.2 is compiler performance, 0.19.3 is compiler infrastructure. Nothing in the release notes mentions kernel code, ports or virtual-dom. — [elm/compiler releases](https://github.com/elm/compiler/releases); [Elm 0.19.3 is out for real now](https://discourse.elm-lang.org/t/elm-0-19-3-is-out-for-real-now/10926). The releases page shows day and month only; the year 2026 comes from the Discourse threads. So the interop model below, designed in 2017-2018, is still the one in force.

## 1. Ports, flags and custom elements: how they work and the recurring complaints

### Takeaway
Elm has no FFI by design. The three sanctioned mechanisms are flags (data in at init), ports (async one-way message channels, applications only) and custom elements. The recurring complaints are that ports are one-way and asynchronous with no request/response pairing, cannot produce a `Task`, cannot be shipped in packages, and are a poor fit for pure synchronous functions such as `Intl` formatting.

### Cited Findings
- Official position, verbatim: "Elm does not have a traditional Foreign Function Interface with JavaScript." The guide names flags, ports and custom elements as the three interop mechanisms and tells commercial users to check they "cover everything you need". It suggests other languages if a traditional FFI fits better. — [Elm guide: Limits of Elm/JS interop](https://guide.elm-lang.org/interop/limits)
- Official rationale for no FFI, four tradeoffs: (1) guarantees: "There are no surprise exceptions to catch, and functions cannot mutate data in surprising ways"; (2) package flooding with thin JS wrappers (jQuery is the example); (3) security, since Elm packages can rule out categories of exploit such as credential theft; (4) optimisation: "the compiler can safely assume that all code is pure" and "Locking into a specific calling convention now is likely to make some of these optimizations impossible." Also portability to future non-JS targets. — [Elm guide: Limits](https://guide.elm-lang.org/interop/limits)
- Port mechanics: outgoing `port sendMessage : String -> Cmd msg`, consumed in JS with `app.ports.sendMessage.subscribe(...)`; incoming `port messageReceiver : (String -> msg) -> Sub msg`, fed with `app.ports.messageReceiver.send(...)`. Must be declared in a `port module`. Types allowed are those allowed for flags; sending `Json.Encode.Value` is recommended. — [Elm guide: Ports](https://guide.elm-lang.org/interop/ports)
- Official usage guidance: "Ports are about creating strong boundaries!"; "Definitely do not try to make a port for every JS function you need"; "We also recommend sending out richer messages, rather than making lots of individual ports." Ports are not available in packages, which is what keeps the package ecosystem all-Elm. Unused ports are removed by dead-code elimination, so the JS side can find a port missing. — [Elm guide: Ports](https://guide.elm-lang.org/interop/ports)
- Complaint (2016-2017 mailing lists): ports only send or only receive, and `Cmd`/`Sub` do not compose, so a round trip to JS has no request/response mechanism; people asked for "RPC over ports" returning a `Task`. — [elm-dev: Request: RPC over ports](https://groups.google.com/g/elm-dev/c/kNKilHjUYqo); [elm-discuss thread](https://groups.google.com/g/elm-discuss/c/TjWoacZobWw)
- Opinion, Mark Hamburg (21 Mar 2017, reply to Evan's kernel post): "ports simply don't scale all that well as a way to access JavaScript services." — [elm-dev: Reframing "native" code as "kernel" code](https://groups.google.com/g/elm-dev/c/bAHD_8PbgKE)
- Opinion, Luke Plant (4 Apr 2020): ports are unsuitable for pure functions such as `Intl` because they force intermediate results into the model and couple `update` and `view`; wrapping the same thing as a custom element is "a ridiculous amount of work for such a tiny thing." He quotes core-team member Luke Westby: "The answer is to use ports or custom elements." — [Luke Plant, Why I'm leaving Elm](https://lukeplant.me.uk/blog/posts/why-im-leaving-elm/)
- Packaging complaint, stated by a workaround author: Elm packages have no standard way to bundle JavaScript, so app developers must obtain and deploy the matching JS themselves. — [lobanov/elm-taskport README](https://github.com/lobanov/elm-taskport)
- Defender view (Herteby, Aug 2019): WebSockets "maps so well to ports - it's not a request/response model." — [Elm 0.19 websockets and language reliability](https://discourse.elm-lang.org/t/elm-0-19-websockets-and-language-reliability/4227)

### Inferences
- The official guidance (few ports, rich tagged messages, "who owns the state?") and the critics' use case (call one small pure JS function and get a value back) are aimed at different problems. Ports are designed for handing a whole stateful subsystem to JS; the complaints cluster around small synchronous calls where a message round trip is disproportionate.
- "Ports cannot be in packages" is both the stated benefit (all-Elm packages) and the stated pain (no way to ship an Elm API plus its JS half as one installable unit).

### Gaps
- I did not fetch the guide's flags and custom-elements pages, so details of those (flags decoded once at init; custom elements used for things like `Intl` date formatting) are from background knowledge, unverified this session. Check [guide.elm-lang.org/interop/flags](https://guide.elm-lang.org/interop/flags) and [guide.elm-lang.org/interop/custom_elements](https://guide.elm-lang.org/interop/custom_elements).
- "Boilerplate" as a complaint is widely repeated but I captured no single quotable source measuring it.

## 2. Elm 0.19 (2018) and native/kernel code: restriction, enforcement, reaction, workarounds

### Takeaway
From 0.19 (released Aug 2018), only packages published under two GitHub organisations may contain JavaScript ("kernel") code or effect managers, and the compiler enforces it with a hard-coded author check that is still in the source today. The policy was announced in 2017, restated in March 2018 with replies disabled, and became one of Elm's most cited grievances; workarounds range from ports to patched or forked compilers.

### Cited Findings
- Proposal (Evan Czaplicki, 21 Mar 2017): rename "native" to "kernel"; "only projects in @elm-lang and @elm-explorations can have kernel code", ending the earlier native whitelist. Benefits claimed: "reliability and portability". `@elm-lang` is for code "that can be recommended as the default package"; `@elm-explorations` for code that "may one day be included in @elm-lang". "When you are serious about adding kernel code, this coordination is required." — [elm-dev: Reframing "native" code as "kernel" code](https://groups.google.com/g/elm-dev/c/bAHD_8PbgKE)
- Restatement (Evan, 11 Mar 2018): "only the `elm-lang` and `elm-explorations` organizations can compile and publish kernel code or effect managers." Not available to applications or other packages. Rationale: reliability, portability (WebAssembly, non-JS servers), security, an ecosystem of Elm-native designs (elm-css cited), and freedom to change generated code. "If the path exists, people will walk it." Suggested alternatives: ports ("Maybe you can use ports even though you really did not want to"), web components, a JS monkey patch, or delaying the upgrade. He acknowledged that "certain users think this is an extremely terrible choice". Replies on the post were disabled. He reported NoRedInk removed its native code with results "neutral or improving things a bit." — ["Native Code" in 0.19](https://discourse.elm-lang.org/t/native-code-in-0-19/826)
- Enforcement, verified in current compiler source (master):
  ```haskell
  isKernel :: Name -> Bool
  isKernel (Name author _) =
    author == elm || author == elm_explorations
  ```
  with `elm = Author [S.ascii|elm|]` and `elm_explorations = Author [S.ascii|elm-explorations|]`. — [elm/compiler Elm/Package.hs](https://raw.githubusercontent.com/elm/compiler/master/compiler/src/Elm/Package.hs)
- Note on naming: the 2017/2018 posts say `elm-lang`; the source checks for author `elm`. The organisation was renamed for 0.19. — [Package.hs](https://raw.githubusercontent.com/elm/compiler/master/compiler/src/Elm/Package.hs); ["Native Code" in 0.19](https://discourse.elm-lang.org/t/native-code-in-0-19/826)
- Reaction, Kasey Speakman, "Elm 0.19 Broke Us" (22 Aug 2018): the removal "was not mentioned in the 0.19 release notes". His team had about 40 lines of native code: about 20 to obtain auto-generated JSON encoders/decoders and about 20 to pass a JS `File` to `Http`. Decision: "sticking with 0.18 is the best choice for us right now", experiment with Fable-Elmish, plan to leave eventually. Rebuttal in comments from Robin Heggelund Hansen: file uploads "don't need native/kernel code"; "A port should work just fine for this use case." — [dev.to: Elm 0.19 Broke Us](https://dev.to/kspeakman/elm-019-broke-us--khn)
- Reaction, Luke Plant (4 Apr 2020): calls the restriction "crippleware", "a deliberate limitation that takes additional work by the authors to impose"; "the compiler itself limits the feature to certain official libraries." He disputes the claim that every package is written entirely in Elm, since core packages contain JS kernel code, and notes `elm-explorations/markdown` keeps its kernel code. He says the same gate covers custom operators (`elm/parser` may define them, others may not). After he floated patching the compiler on an `elm-github-install` issue, Richard Feldman responded, and Plant concluded patching would make him "persona non grata"; his argument is that an open source project "should be possible to fork or patch". — [Luke Plant, Why I'm leaving Elm](https://lukeplant.me.uk/blog/posts/why-im-leaving-elm/)
- Follow-up community threads exist on Elm Discourse: "Afterthoughts around about Kernel code and custom operators complaints" (2020), "What native module use cases cannot be accomplished via either ports or custom elements?", "Forking packages that use Elm.Kernel". — [Afterthoughts thread](https://discourse.elm-lang.org/t/afterthoughts-around-about-kernel-code-and-custom-operators-complaints/5558); [use-cases thread](https://discourse.elm-lang.org/t/what-native-module-use-cases-cannot-be-accomplished-via-either-ports-or-custom-elements/1834); [forking thread](https://discourse.elm-lang.org/t/forking-packages-that-use-elm-kernel/4598)
- Workaround, Zokka: a fork of the Elm compiler whose goal is to make accumulated compiler and core-library fixes usable; lets users swap core packages (for example Elm Janitor's patched ones) via an override in `elm.json` without a custom compiler build. README committed to bidirectional compatibility with Elm 0.19 "through the end of 2024". One commenter worried that a parallel fork "will make all my colleagues extremely skeptical" because it signals upstream will not take simple bug fixes. — [Zokka announcement](https://discourse.elm-lang.org/t/zokka-bug-fixes-for-the-elm-compiler-and-core-packages/9565); [Zokka-Dev/zokka-compiler](https://github.com/Zokka-Dev/zokka-compiler)
- Workaround, Lamdera: ships its own compiler build. Lamdera v1.5.0 (27 Oct 2026) tracks Elm 0.19.3 and uses lydell's elm-safe-virtual-dom by default. — [Lamdera v1.5.0 announcement](https://discourse.elm-lang.org/t/lamdera-v1-5-0-elm-0-19-3-faster-wire-safer-virtual-dom-and-tonnes-more/10952); [lamdera/compiler](https://github.com/lamdera/compiler)

### Inferences
- The restriction is a one-line author-name comparison, which is why critics describe it as policy rather than a technical limit, and why patched compilers are an easy (if socially discouraged) workaround.
- Since 0.19.2 and 0.19.3 report no language changes and the check is still in master, the restriction applies to the current release exactly as in 2018. I did not diff the 0.19.3 tag specifically.
- The existence of Zokka and elm-janitor shows a second-order cost: because kernel code lives only in official packages, bugs in those packages can only be fixed by the official maintainers, or by replacing the package through a non-standard toolchain.

### Gaps
- Unverified, background knowledge: other workarounds included post-processing the compiled JS output to splice in functions, shadowing a package in the `ELM_HOME` cache, and tools such as `elm-github-install` (0.18 era). I did not capture citable sources this session beyond Plant's mention of `elm-github-install`.
- I did not open the elm-janitor organisation or Zokka's `FIXED_BUGS.md`, so I cannot say which patches remain unmerged upstream as of Dec 2026, or whether Zokka is maintained past its 2024 compatibility commitment.
- I did not retrieve Hacker News / Reddit / Lobsters threads on Plant's post, or official responses to it.
- Evan's talk "The Hard Parts of Open Source" (2018) is the usual reference for his view of the tone of this debate; not fetched, so not quoted.

## 3. Effect managers and "task ports"

### Takeaway
Effect managers are gated by the same two-organisation rule, so third parties cannot publish new `Cmd`/`Sub`/`Task` primitives. "Task ports" (a port that returns a `Task`) has been requested since at least 2016 and is still not in Elm 0.19.3; it exists only as community packages built on tricks, and natively in the Gren fork.

### Cited Findings
- Effect managers are covered by the same restriction: only the two official organisations "can compile and publish kernel code or effect managers." — ["Native Code" in 0.19](https://discourse.elm-lang.org/t/native-code-in-0-19/826)
- The request: one-shot composable JS calls (reading localStorage is the standard example) returning a `Task`; some users said the absence was why they fell back to native modules. — [elm-discuss thread](https://groups.google.com/g/elm-discuss/c/TjWoacZobWw); [elm-dev: Request: RPC over ports](https://groups.google.com/g/elm-dev/c/kNKilHjUYqo)
- The objection attributed to Evan in those threads: "A Task is guaranteed to terminate with an error or a result. If you are calling out to random JS written by anyone, that guarantee goes away." A related community summary of his position: a traditional FFI would produce direct ports of JS libraries rather than Elm-designed ones. — [mail-archive, elm-discuss](https://www.mail-archive.com/elm-discuss@googlegroups.com/msg02181.html); [elm-discuss thread](https://groups.google.com/g/elm-discuss/c/TjWoacZobWw)
- Community substitute, lobanov/elm-taskport: provides JS interop as `Task` by installing itself on the `XMLHttpRequest` prototype (`TaskPort.install()`); in Node an `XMLHttpRequest` implementation must be supplied. Its stated motivation is that Elm is "limited to one-way ports system" which does not allow creating tasks. Caveats it lists: interop errors are "generally not recoverable", JS can throw any value, and the JS half must be installed separately because packages cannot bundle JS. — [lobanov/elm-taskport](https://github.com/lobanov/elm-taskport)
- Community substitute, andrewMacmurray/elm-concurrent-task: calls JS functions as tasks over an ordinary pair of ports, tagging each request so responses can arrive out of order, and runs task trees concurrently. Modelled on elm-pages' `BackendTask`. — [elm-concurrent-task announcement](https://discourse.elm-lang.org/t/elm-concurrent-task/9303); [Elm Radio episode](https://elm-radio.com/episode/elm-concurrent-task)
- Gren added it to the language: "You can now define ports that return `Task`, in addition to `Cmd` and `Sub`" (Gren 0.6.4). — [Gren FAQ](https://gren-lang.org/book/appendix/faq/)

### Inferences
- elm-taskport hijacking `XMLHttpRequest` to smuggle a JS call through `elm/http` is a measure of demand: users route around the restriction through the one official package that already yields a `Task` from the outside world.
- Status as of Dec 2026: no official task ports. Supported by the absence of any language change in 0.19.2/0.19.3 release notes; I found no official statement that it is planned or rejected for good.

### Gaps
- No authoritative, dated statement from Evan on task ports after 2017 was found.
- I did not confirm the Gren version in which task ports landed beyond the FAQ entry, nor its release date.

## 4. Web platform API coverage

### Takeaway
The stated long-term goal (2017) was for Elm to expose "the entire Web Platform" through official packages, but coverage has moved little since 0.19. WebSockets is the emblematic case: an official package existed in 0.18, was dropped in 0.19 pending a redesign, and its repository was archived in 2020. For anything not covered, the official answer is ports or custom elements.

### Cited Findings
- Evan, 21 Mar 2017: "Having Elm expose the entire Web Platform is the long-term goal", with 0.19 as the nearer priority. — [elm-dev: Reframing "native" code as "kernel" code](https://groups.google.com/g/elm-dev/c/bAHD_8PbgKE)
- Evan, 11 Mar 2018: after 0.19, focus would go to the web platform libraries that block users. — ["Native Code" in 0.19](https://discourse.elm-lang.org/t/native-code-in-0-19/826)
- WebSockets: `elm-lang/websocket` has no 0.19 version; the repo was archived on 5 May 2020. Community replacements (`billstclair/elm-websocket-client`, last commit 2019; `simonh1000/elm-websocket`) reimplement it over ports with a JS helper. — [elm-lang/websocket](https://github.com/elm-lang/websocket); [billstclair/elm-websocket-client](https://discourse.elm-lang.org/t/billstclair-elm-websocket-client/1893); [Websockets in 0.19?](https://discourse.elm-lang.org/t/websockets-in-0-19-phoenix-elm-0-19/4048)
- User complaint (Nikolis_Galerakis, 27 Aug 2019): "what bugs me is that I can see posts from more than a year ago"; "are they still work in progress are they canceled for version 0.19". No official timeline was given in the thread; replies pointed to the roadmap and to ports. Defenders: "The benefits I get from using Elm for this project, for me, far outweigh the negatives" (wolfadex); "If the language as is is enough, use it" (neurodynamic). — [Elm 0.19 websockets and language reliability](https://discourse.elm-lang.org/t/elm-0-19-websockets-and-language-reliability/4227)
- `Intl`: no official wrapper. Plant says this blocks i18n for non-English users although the browser already provides the API, that threads on it were closed by the core team without resolution, and that there had been no progress for over 18 months as of April 2020. The pre-0.19 `elm-intl` package (kernel code, installed via `elm-github-install`) stopped being usable in 0.19. — [Luke Plant, Why I'm leaving Elm](https://lukeplant.me.uk/blog/posts/why-im-leaving-elm/)
- localStorage is the canonical example used in task-port requests, that is, it had no official synchronous or `Task` API. — [elm-discuss thread](https://groups.google.com/g/elm-discuss/c/TjWoacZobWw)
- WebGL and linear algebra were named in 2017 as the kind of package destined for `elm-explorations`. — [elm-dev: Reframing "native" code as "kernel" code](https://groups.google.com/g/elm-dev/c/bAHD_8PbgKE)
- No interop or platform-API additions are mentioned in 0.19.2, 0.19.3 or 0.19.4-beta release notes. — [elm/compiler releases](https://github.com/elm/compiler/releases)

### Inferences
- The combination "only official orgs may wrap platform APIs" plus "official orgs rarely add wrappers" is the core of the platform criticism: the restriction turns maintainer bandwidth into a hard ceiling on what can be done without ports.
- Defenders in the cited threads do not dispute the gaps; they argue ports are adequate for stream-shaped APIs such as WebSockets and that the reliability gained is worth it.

### Gaps
- Per-API status was not verified one by one this session. From background knowledge (unverified): `elm/file` and `elm/bytes` were added in the 0.19 era and cover file selection/download and binary data; `elm-explorations/webgl` exists; there is no official package for localStorage/sessionStorage, IndexedDB, `Intl`, Web Audio, canvas 2D, service workers, media devices, geolocation (an official 0.18 geolocation package was not carried forward), or WebSockets. Confirm against [package.elm-lang.org](https://package.elm-lang.org/) before asserting.
- I could not read the 0.19.3 news post ([elm-lang.org/news/another-step-towards-elm-v1](https://elm-lang.org/news/another-step-towards-elm-v1)); the page is client-rendered and returned no text. It may state a roadmap position on platform APIs. A Discourse reply quotes it as being about "correct by construction" compiler internals ("file writes can only happen when you have a valid project lock"), which suggests it is not about interop.
- No official, current statement on when or how uncovered APIs get covered was found; the 2017-2018 statements above are the latest I can cite.

## 5. SSR, hydration, code splitting, tooling, browser extensions, Elm outside the browser

### Takeaway
Elm has no official server-side rendering, hydration or code splitting; these are supplied, partially, by community frameworks (elm-pages) and forks. A long-running, concrete production problem is that browser extensions which mutate the DOM crash Elm's virtual DOM; the fix lives in a community replacement package rather than in `elm/virtual-dom`.

### Cited Findings
- Browser extensions: Elm's virtual DOM assumes the real DOM matches its last render; extensions that insert, wrap or remove nodes cause runtime exceptions such as `Cannot read property childNodes of undefined` in `_VirtualDom_applyPatches`. Reported with Dark Reader, Grammarly, Google Translate, 1Password X and LastPass. — [Dark Reader thread](https://discourse.elm-lang.org/t/javascript-exception-cannot-read-property-childnodes-of-undefined-with-extension-dark-reader/2748); [Runtime errors caused by Chrome extensions](https://discourse.elm-lang.org/t/runtime-errors-caused-by-chrome-extensions/4381); [elm/virtual-dom issue 147](https://github.com/elm/virtual-dom/issues/147)
- Workarounds reported by users: use `Browser.element` on a dedicated node instead of `Browser.document`/`Browser.application`; `data-gramm_editor="false"` on textareas; a `notranslate` meta tag; the `elm-root-defender` npm package; `jinjor/elm-break-dom` (test suite plus patched virtual-dom). — [Runtime errors caused by Chrome extensions](https://discourse.elm-lang.org/t/runtime-errors-caused-by-chrome-extensions/4381); [How do you handle runtime exceptions caused by extensions?](https://discourse.elm-lang.org/t/how-do-you-handle-runtime-exceptions-caused-by-extensions/5994); [elm-root-defender announcement](https://discourse.elm-lang.org/t/published-an-npm-package-to-prevent-browser-extensions-from-crashing-elm-apps/8524)
- As of 27 Oct 2026 the remedy is still outside the official package: Lamdera v1.5.0 "now uses lydell's elm-safe-virtual-dom by default" so that extensions cannot crash an app. — [Lamdera v1.5.0 announcement](https://discourse.elm-lang.org/t/lamdera-v1-5-0-elm-0-19-3-faster-wire-safer-virtual-dom-and-tonnes-more/10952)
- SSR: a Discourse author reported that lack of server-side rendering was the "#1 thing that people cite" in one Melbourne JS community for not exploring Elm, and distinguished static pre-rendering (easier) from hydrating an interactive app. — [Exploration for Server-side Rendering](https://discourse.elm-lang.org/t/exploration-for-server-side-rendering/4999)
- elm-pages: its author has said it "doesn't technically do SSR, but the effect is very similar"; it pre-renders and then boots the full Elm app. A 2021 write-up notes Elm "isn't built with a notion of selective hydration". Current docs offer `View.freeze` (frozen views), whose rendering code is left out of the client bundle. — [Exploration for SSR thread](https://discourse.elm-lang.org/t/exploration-for-server-side-rendering/4999); [The hydration problem](https://deploy-preview-41--incrementalelm.netlify.app/the-hydration-problem); [elm-pages: Frozen Views](https://elm-pages.com/docs/frozen-views)
- npm/bundler interop: Elm cannot emit ES modules, so Node use needs a CommonJS `require` setup (as stated by a library author). — [lobanov/elm-taskport](https://github.com/lobanov/elm-taskport)
- Elm outside the browser: Gren lists "Supports running on NodeJS" and "Sourcemap support for native integration with the JS debugger" as differences from Elm, implying Elm offers neither officially. — [Gren FAQ](https://gren-lang.org/book/appendix/faq/)

### Inferences
- The extension problem is partly an interop-restriction problem: `elm/virtual-dom` is kernel code, so users cannot publish a fixed alternative as a normal package; adopting lydell's replacement requires a patched toolchain (Lamdera bundles it).
- SSR/hydration and code splitting need compiler or runtime support (initialising against existing DOM, splitting output), which third parties cannot add through the package system.

### Gaps
- Code splitting / lazy loading: I found no primary Elm source this session; the only hit was a PureScript forum post relaying the old Elm roadmap. From background knowledge (unverified): the compiler emits a single JS file per build, with no official chunking; the official stance has been that small output via dead-code elimination reduces the need.
- I did not verify whether `elm/virtual-dom` itself received any extension-robustness fix in 2026, or how lydell/elm-safe-virtual-dom is installed outside Lamdera.
- No sourced detail on running Elm on Node via `Platform.worker`, or on backend use beyond Lamdera/elm-pages scripts.
- No source captured for missing source maps in Elm other than Gren's contrast.

## 6. Comparison with PureScript, ReScript, TypeScript and Gren; what defenders say

### Takeaway
Critics measure Elm against languages where a foreign function can be declared in a line; Elm's defenders and its official guide reply that the absence of FFI is what makes "no runtime exceptions", an auditable package set and aggressive optimisation possible. Gren, the most direct successor, keeps kernel code restricted to its own core organisation but relaxes the surrounding model (task ports, Node support).

### Cited Findings
- Official framing: the guide itself says to consider other languages if a traditional FFI suits you better, and defends the trade on guarantees, security, optimisation and portability grounds. — [Elm guide: Limits](https://guide.elm-lang.org/interop/limits)
- Defender evidence: NoRedInk removed its native code for 0.19 with outcomes "neutral or improving things a bit" (Evan's report). — ["Native Code" in 0.19](https://discourse.elm-lang.org/t/native-code-in-0-19/826)
- Defender opinions (2019): the compiler is "my friend and not my enemy" and websockets through ports are still enjoyable (FranzSkuffka); benefits "far outweigh the negatives" (wolfadex). — [Elm 0.19 websockets and language reliability](https://discourse.elm-lang.org/t/elm-0-19-websockets-and-language-reliability/4227)
- Critic framing: the restriction is "crippleware", imposed by extra work rather than by necessity, and applied unevenly since official packages keep their JS (Plant, 2020). — [Luke Plant, Why I'm leaving Elm](https://lukeplant.me.uk/blog/posts/why-im-leaving-elm/)
- Migration target named by a critic: Fable-Elmish (F#) rather than staying on Elm 0.18 forever (Speakman, 2018). — [dev.to: Elm 0.19 Broke Us](https://dev.to/kspeakman/elm-019-broke-us--khn)
- Gren keeps the gate: kernel code "can only be contained within a gren/ package", written "through collaboration with the Gren core team", and the compiler does nothing to verify kernel code matches its type signature. — [Gren compiler docs: kernel code](https://github.com/gren-lang/compiler/blob/main/docs/kernel_code.md)
- Gren relaxes around it: ports may return `Task`; `Bytes` is valid in flags and ports; Node is a supported platform; source maps. It "started as a fork of Elm" but "It's not a goal of Gren to replace, or stay compatible in any way with, Elm." — [Gren FAQ](https://gren-lang.org/book/appendix/faq/)
- A Hacker News commenter listed "Improve FFI (aka Elm Kernel for everyone)" as a Gren priority. Secondary source; shipping status not confirmed. — [HN mirror](https://hn-efl7vgn3x-svelte.vercel.app/item/40773843)
- Other Elm-derived efforts are discussed in "Current State of General Purpose ElmPlus" and "Backward compatibility of new Elm-like languages to Elm". — [ElmPlus thread](https://discourse.elm-lang.org/t/current-state-of-general-purpose-elmplus/10128); [compatibility thread](https://discourse.elm-lang.org/t/backward-compatibility-of-new-elm-like-languages-to-elm/10283)

### Inferences
- Gren's choice is informative for a balanced report: a fork run by people who lived with the restriction kept the core-only kernel rule and instead fixed the ergonomics (task ports, more platform packages, Node). That suggests the sharpest pain is the lack of a request/response path and slow platform coverage, not the absence of arbitrary FFI as such.
- The dispute is less about whether guarantees have value than about who may opt out: critics object that application authors, who bear the risk, are not allowed to make the trade for their own code.

### Gaps
- No sourced, critic-authored comparison with PureScript's `foreign import`, ReScript's `external` bindings or TypeScript's direct interop was retrieved; searches returned nothing usable. From background knowledge (unverified): all three allow direct synchronous calls to JS with a declared type the compiler trusts, which is exactly the trade Elm's guide declines.
- Gren's current release number and whether "kernel for everyone" shipped by Dec 2026 were not verified.
- The elm-lang.org 0.19.3 announcement could not be read, so any defender statements it contains about the road to 1.0 are missing.
