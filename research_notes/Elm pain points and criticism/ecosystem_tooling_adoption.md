# Elm: ecosystem, tooling, and real-world adoption criticism (state as of late Dec 2026)

Scope note: language/type-system design, JS-interop policy, and governance are covered by other researchers; they appear here only where a source gives them as the *business* reason for leaving. All web content was read via search/fetch summaries; quotes are short and attributed. Items marked "(search snippet only)" were not opened in full.

Context fact that changes the 2026 picture: after ~7 years with no release (0.19.1, Oct 2019), Elm 0.19.2 shipped on 6 July 2026 with a "Road to Elm 1.0" announcement — [elm-lang.org/news/faster-builds (source file)](https://raw.githubusercontent.com/elm/elm-lang.org/master/pages/news/faster-builds.elm). Much of the 2020–2025 criticism below was written during the release gap.

## 1. Which companies adopted Elm and later left or froze it, which stayed, and current status

### Takeaway
The best-documented exit is Culture Amp (Elm 2016–2020, moved to React + TypeScript; write-up April 2023), and its reasons were organisational (duplicate design-system components, an acquisition bringing a React codebase, slow community-maintained tooling) rather than a failure of Elm code in production. Published "stayed happily" reports (Rakuten 2021, CrowdStrike/Humio) are older; I found no 2025–2026 first-party engineering post from a large Elm shop confirming current status.

### Cited Findings

**Left / froze**
- Culture Amp used Elm from 2016, made it the preferred language for new front-end code through ~2020, then moved Elm from "adopt" to "contain" on its internal tech radar; new work is React + TypeScript and existing Elm codebases are still maintained. Published 5 April 2023 by Kevin Yank (Principal Architect, Front End). — [Kevin Yank, "On Endings: Why & How We Retired Elm at Culture Amp"](https://kevinyank.com/posts/on-endings-why-how-we-retired-elm-at-culture-amp/)
- Culture Amp's stated reasons: keeping parallel Elm and React versions of design-system components in sync was unsustainable; a Web Components (Stencil) experiment would have added a third framework; the Zugata acquisition brought a large React codebase and a team with no Elm experience (work went from roughly 50/50 Elm/React to ~75% React); TypeScript + React had matured; Elm tooling (language server, editor integrations, SSR, CSS, testing, localisation) was community-maintained and slow-moving so the company had to contribute fixes itself; the 0.18 to 0.19 upgrade took about a year of volunteer effort; leadership wanted economies of scale. — [Kevin Yank](https://kevinyank.com/posts/on-endings-why-how-we-retired-elm-at-culture-amp/)
- Culture Amp quote: "Our time with Elm as a preferred technology has simply run its course." — [Kevin Yank](https://kevinyank.com/posts/on-endings-why-how-we-retired-elm-at-culture-amp/)
- Elm Discourse thread "Reasons that people were forced to move from Elm to something else?" (2020-era thread; individual anecdotes, companies unnamed): G4BB3R's dashboard was rewritten in React because sales had sold it as a React app; gampleman was told to spend a notice period porting an Elm project to React+Redux because teammates would not learn Elm; lucamug reports Elm projects rewritten in TypeScript after developers left; solificati's team chose ReasonML (with genType) and allowed PureScript, citing domain-modelling limits and lack of FFI; Chadtech's company cancelled Elm after about half the front end was written in it. ChristophP (same company as Chadtech) said there were no technical blockers and the opposition was preference and politics. — [Elm Discourse thread 6390](https://discourse.elm-lang.org/t/reasons-that-people-were-forced-to-move-from-elm-to-something-else/6390)
- HN thread on the 0.19.2 announcement (July 2026): k_bx: "We're now migrating to React, but have some very large Elm projects still in prod."; bmurphy1976 and crote say they dropped Elm for business use after the 0.19 changes; whichdan questions why a company would newly choose a language not updated in nearly 7 years. — [HN "Road to Elm 1.0" (mirror)](https://hn.svelte.dev/item/48803364)
- Porsche Digital's Technology Radar lists Elm at "Assess" since Jan 2024 after a small internal calculator tool: good developer experience, but "the limited ecosystem and small community raise concerns about long-term viability for production use." — [Porsche Digital Technology Radar](https://opensource.porsche.com/porschedigital-technology-radar/languages-and-frameworks/elm/)

**Stayed / positive reports**
- Rakuten (Berlin; adoption began summer 2017): ~100,000 lines of Elm across several applications, in production more than two years as of 2021. Likes: type system, no runtime exceptions, enforced semver, small/fast `--optimize` output with little config. Dislikes: fewer Google/Stack Overflow answers, had to write its own form library because none suitable was maintained, ports-only interop since 0.19, poor fit for short projects with heavy third-party JS. — [InfoQ summary, Oct 2021](https://www.infoq.com/news/2021/10/elm-lessons-learnt-production/); original: [Elm at Rakuten](https://engineering.rakuten.today/post/elm-at-rakuten/)
- CrowdStrike/Humio: says the compiler means runtime errors "virtually can't occur" and that hiring worries did not materialise because Elm is simple to learn (search snippet only; undated in results). — [CrowdStrike blog](https://www.crowdstrike.com/en-us/blog/why-we-chose-elm-for-humios-web-ui/)
- Vy (Norwegian rail): interns with no Elm experience wrote a ticket-booking component that stayed in production with minor changes; the same piece notes Elm code can be repetitive/boilerplate-heavy (2019; search snippet only). — [InfoQ, Oct 2019](https://www.infoq.com/news/2019/10/elm-vy-norway-rewrite-website)
- Culture Amp's own positives while leaving: parts of the product ran error-free from first deployment; little dependency upkeep compared with npm; old codebases stayed readable; Elm helped it stand out in the Melbourne hiring market (Yank estimates at least a dozen hires came via Elm). — [Kevin Yank](https://kevinyank.com/posts/on-endings-why-how-we-retired-elm-at-culture-amp/)
- HN July 2026: pseudocomposer reports two years of professional Elm use at a profitable company and frames the lack of updates as stability; auslegung says LLMs now handle Elm well in production. — [HN mirror](https://hn.svelte.dev/item/48803364)
- The 0.19.2 announcement benchmarks an 850k-line Elm codebase (5.7 s from scratch, under 350 ms incremental), which implies at least one very large active codebase; the post does not name the company. — [elm-lang.org source](https://raw.githubusercontent.com/elm/elm-lang.org/master/pages/news/faster-builds.elm)
- NoRedInk: historically the flagship Elm shop ("over 80,000 lines of production Elm", undated older figure; search snippet only). A press release dated 19 Oct 2026 is titled "IXL Learning Acquires NoRedInk" (title only; says nothing about stack). — [QCon London](https://qconlondon.com/topics/use-cases); [Morningstar/PR Newswire](https://www.morningstar.com/news/pr-newswire/20261019sf75434/ixl-learning-acquires-noredink)

### Inferences
- Published exits cite organisational fit (two-stack cost, acquisitions, staffing, management preference) far more than production defects; several leavers explicitly praise Elm's reliability. The "Elm failed technically" framing is not supported by the first-party reports found.
- The common path is "contain/freeze", not rewrite: Culture Amp and k_bx both keep large Elm apps running while new work goes to React.
- The NoRedInk acquisition (Oct 2026) is a new uncertainty for Elm's best-known commercial user; its effect on the stack is unknown.

### Gaps
- No 2025–2026 first-party confirmation of Elm status at NoRedInk, Vendr, Rakuten, CrowdStrike, or Vy; Vendr produced no results at all. Status of these as "current Elm shops" is unverified.
- Culture Amp gives no line counts or engineer counts for Elm.
- No published migration to ReScript or PureScript by a named company was found (only solificati's unnamed team).

## 2. Ecosystem complaints (packages, registry, missing libraries)

### Takeaway
The recurring, sourced complaints are: a single hardcoded package registry with no private or alternative source, no way to fork/patch packages containing kernel (native) code, fixes to core packages sitting unmerged, and missing or unmaintained libraries (forms, i18n/Intl) forcing teams to write their own. The existence of the Zokka fork, built specifically for accumulated bug fixes and private repositories, is the strongest evidence these gaps are real.

### Cited Findings
- The compiler hardcodes `https://package.elm-lang.org` as the package source and users cannot configure or disable it. — [Luke Plant, "Why I'm Leaving Elm", 4 Apr 2020](https://lukeplant.me.uk/blog/posts/why-im-leaving-elm/)
- Since 0.19, native/kernel code is limited to official libraries; a quoted commenter: "There's no way to fork a package and apply a patch in 0.19 if the package contains native code." If a core library has a bug, "you just have to wait for the core team to fix it." — [Luke Plant](https://lukeplant.me.uk/blog/posts/why-im-leaving-elm/)
- i18n: Plant's elm-fluent needed an official `Intl` wrapper; unofficial wrappers became impossible from 0.19 and he reported "zero progress on this front" in over 18 months (as of 2020). — [Luke Plant](https://lukeplant.me.uk/blog/posts/why-im-leaving-elm/)
- Zokka is a community fork of the Elm compiler whose stated purpose is to provide "a method for bug fixes and patches that have accumulated over the years" for the compiler and core packages; it adds custom/private package repositories (token-authenticated), single packages from a zipfile, and a `zokka-package-overrides` field in `elm.json` to swap e.g. `elm/core` 1.0.5 for a patched version. It notes some fixes cannot be contributed upstream for packages in the `elm` and `elm-explorations` orgs. 108 GitHub stars, 6,064 commits, no tagged releases at time of fetch. — [Zokka-Dev/zokka-compiler](https://github.com/Zokka-Dev/zokka-compiler); announcement: [Elm Discourse](https://discourse.elm-lang.org/t/zokka-bug-fixes-for-the-elm-compiler-and-core-packages/9565)
- Zokka's README cites as fixed: string sanitisation in generated `index.html`, two tail-call-optimisation bugs, and an `elm/core` bug causing an infinite loop in the browser (search snippet + fetch). — [Zokka-Dev/zokka-compiler](https://github.com/Zokka-Dev/zokka-compiler)
- Private packages have been a community topic for years with no official solution: Discourse threads "About Private Packages" and "Private Package Tool Spec" (the latter includes a patch to point the compiler at a different package server; one reply notes `elm make` fetches the full package list whenever `elm-stuff` is missing even if everything is cached) (search snippets only). — [About Private Packages](https://discourse.elm-lang.org/t/about-private-packages/1872/6); [Private Package Tool Spec](https://discourse.elm-lang.org/t/private-package-tool-spec/6779)
- Open upstream issue on the registry's GitHub-username coupling: elm/compiler #2285 "It's possible to publish new packages with old GitHub username" (search snippet only). — [elm/compiler issues](https://github.com/elm/compiler/issues)
- Missing libraries: Rakuten wrote its own HTML form library because no suitable one existed or was maintained. — [InfoQ, 2021](https://www.infoq.com/news/2021/10/elm-lessons-learnt-production/)
- Component libraries: grrinchas says developers struggled to apply The Elm Architecture to component libraries and experienced developers prefer plug-and-play tools. — [Elm Discourse 6390](https://discourse.elm-lang.org/t/reasons-that-people-were-forced-to-move-from-elm-to-something-else/6390)
- Culture Amp lists localisation, CSS, SSR and testing among areas served by slow-moving community tooling. — [Kevin Yank](https://kevinyank.com/posts/on-endings-why-how-we-retired-elm-at-culture-amp/)
- HN July 2026: crote says 0.19 "essentially killed" the ecosystem by blocking native interop for third parties; hobofan and idoubtit say bugs and PRs went unanswered for years; several say the compiler was fine but core packages needed fixes; 1-more notes no good solution for Set/Dict with custom keys. Counter-view: jfmengels1 says custom kernel code "was never meant as a feature"; miniBill says FFI remains ports or web components and is likely to stay. — [HN mirror](https://hn.svelte.dev/item/48803364)
- Positive side of the same design: enforced semver means breaking API changes force a major bump (Rakuten "like"); Culture Amp contrasts Elm's low dependency churn favourably with npm. — [InfoQ](https://www.infoq.com/news/2021/10/elm-lessons-learnt-production/); [Kevin Yank](https://kevinyank.com/posts/on-endings-why-how-we-retired-elm-at-culture-amp/)
- Forks/successors are numerous: bbkane counts at least six forks; the Derw author lists Roc, Derw and Gren as languages started by former Elm community/core members and frames it as healthy forking. — [HN mirror](https://hn.svelte.dev/item/48803364); [Derw Substack, 13 Feb 2023](https://derw.substack.com/p/whatever-happened-to-elm-anyway)
- 2026 practitioner tooling picks mentioned on Discourse: elm-pages (and its starter), elm-tailwind-classes, elm-css, lydell/elm-safe-virtual-dom, Nix/elm2nix with Parcel; no ecosystem complaints were raised in that thread. — [Elm Discourse "Elm 'best practices' in 2026"](https://discourse.elm-lang.org/t/elm-best-practices-in-2026/10592)

### Inferences
- Whether the package ecosystem is "small but high quality" or "small and stagnant" is disputed along predictable lines: stayers value semver enforcement and low churn; leavers cite the inability to patch or privately host.
- Community workarounds (Zokka, elm-safe-virtual-dom, patched package servers) show the gaps are being filled outside the official toolchain, which itself is a risk factor cited by risk-averse teams.

### Gaps
- No verified count of packages on package.elm-lang.org, publish-rate trend, or share of abandoned packages was obtained.
- The "registry only accepts GitHub-hosted packages" claim is consistent with issue #2285's title but I did not open a primary source stating it; treat as unverified here.
- No sourced detail on date/time, chart, or UI-kit library gaps specifically (only forms, i18n, and component libraries are sourced).
- Whether 0.19.2/0.19.3 changed anything about registry configuration or private packages is not confirmed; the 0.19.2 post describes only performance work.

## 3. Tooling complaints (compiler, debugger, editor, build, bundle)

### Takeaway
Before July 2026 the dominant tooling complaint was neglect: no compiler release for ~7 years and known bugs unfixed, with editor/SSR/testing tooling left to volunteers. Compiler speed itself is not a credible complaint (0.19.2 compiles 850k lines in 5.7 s); the sourced technical gaps are code splitting, debugger limits on large data, and build-integration friction.

### Cited Findings
- Release history: 0.19.1 in Oct 2019; "Elm hasn't seen an update since 0.19.1" (written Feb 2023). — [Derw Substack](https://derw.substack.com/p/whatever-happened-to-elm-anyway)
- 0.19.2 (6 July 2026): patch release, compatible with existing projects; 850k lines compile from scratch in 5.7 s, incremental under 350 ms; 20% less GC copying, 10% lower peak memory, 7% faster overall; a 351-module project went from 4.981 s to 2.595 s (1.9x). Roadmap: a series of small non-breaking releases, then 1.0; planned `equatable` and `hashable` types. The author links the work to Acadia, a database-related compiler in private alpha. — [elm-lang.org source](https://raw.githubusercontent.com/elm/elm-lang.org/master/pages/news/faster-builds.elm)
- A Discourse post titled "Elm 0.19.3 is out for real now" is listed around early Oct 2026 (title only; contents not read). — [Elm Discourse latest](https://discourse.elm-lang.org/latest)
- Known unfixed compiler bug example: elm/compiler #2017, closures in recursive calls get shadowed causing stack overflows, listed as open (search snippet only; current state after 0.19.2/0.19.3 not checked). — [elm/compiler issues](https://github.com/elm/compiler/issues)
- Debugger: k_bx wants filtering for large data and reports "recursion limit" failures on big data; fpoling praises the compiler error messages and time-travel debugger. — [HN mirror](https://hn.svelte.dev/item/48803364)
- Code splitting: not supported by the compiler; a gist by Lamdera's supermario explains that Elm's dead-code elimination design keeps it from being low-hanging fruit; Discourse threads (2018, 2023, 2024) discuss per-program splitting as the only workaround, while others argue it is rarely needed because Elm assets are very small (search snippets only). — [supermario gist](https://gist.github.com/supermario/629b4135657df19e6f4ff18bfcbbeb72); [Discourse: code splitting of Elm programs](https://discourse.elm-lang.org/t/code-bundle-splitting-of-elm-programs/9693); [Discourse: splitting and native ESM](https://discourse.elm-lang.org/t/anybody-experimenting-with-splitting-and-native-esm/8800)
- Editor tooling: Culture Amp names the language server and editor integrations as community-maintained and slow-moving, requiring the company to contribute fixes. An older Discourse thread reports the VS Code extension working for only one Elm application per workspace (search snippet only, ~2020). A thread "New version of my language server" appears in 2026, indicating alternative language-server work (title only). — [Kevin Yank](https://kevinyank.com/posts/on-endings-why-how-we-retired-elm-at-culture-amp/); [Discourse 5045](https://discourse.elm-lang.org/t/elm-extension-for-vscode-by-elm-tooling-only-works-for-one-elm-application/5045); [Discourse 10617](https://discourse.elm-lang.org/t/new-version-of-my-language-server/10617)
- Build integration: one production report calls the webpack setup "a real pain" costing hours (search snippet only, older). Rakuten reports the opposite for the default path: `--optimize` gives small, fast output with little configuration. — [HackerNoon, "Elm in production... 34k lines"](https://sia.hackernoon.com/elm-in-production-developer-reflections-after-34k-lines-of-code-ok9h3v95); [InfoQ](https://www.infoq.com/news/2021/10/elm-lessons-learnt-production/)
- Upgrade cost: Culture Amp's 0.18 to 0.19 migration took about a year of volunteer effort; Chadtech also cites a difficult 0.19 upgrade. — [Kevin Yank](https://kevinyank.com/posts/on-endings-why-how-we-retired-elm-at-culture-amp/); [Discourse 6390](https://discourse.elm-lang.org/t/reasons-that-people-were-forced-to-move-from-elm-to-something-else/6390)
- Positive: a Theodo write-up says Elm's fast typecheck/compile enables live recompiling that TypeScript lacks (search snippet only, 2021). — [Theodo blog](https://blog.theodo.com/2021/10/intro-to-elm-for-react-devs)
- AI-agent angle (2025–2026, anecdotal): several HN commenters and Discourse posters say coding agents work well with Elm because the compiler gives a tight feedback loop (metaketa, RussianCow, auslegung, rupert); rapind reported weak results in earlier tests related to whitespace. — [HN mirror](https://hn.svelte.dev/item/48803364); [Discourse 10592](https://discourse.elm-lang.org/t/elm-best-practices-in-2026/10592)

### Inferences
- "Slow compiler" is not a supported criticism; "unmaintained compiler" was, and is partly answered by the 2026 releases. Reports written before July 2026 should be dated accordingly.
- Bundle-size/runtime-performance claims are mostly made by proponents; I found no production report disputing them, and the code-splitting gap is debated rather than universally felt.

### Gaps
- No sourced material found this session on: lack of source maps, elm-format non-configurability, elm-test/testing-tool limits, Vite integration specifics, or independent bundle-size/runtime benchmarks. These are commonly asserted but unverified here.
- Did not confirm which long-open compiler/core bugs were fixed by 0.19.2/0.19.3.
- Current maintenance status of elm-language-server, elm-review, elm-land, elm-pages, Lamdera (last release dates, open issue counts) was not checked.

## 4. Hiring, onboarding, and team/business risk

### Takeaway
Reports split cleanly: teams that stayed say Elm is easy to teach and even a recruiting advantage; teams that left describe a few unwilling developers, management preference for the mainstream, and dependence on one maintainer as the deciding factors.

### Cited Findings
- Recruiting advantage: Culture Amp says Elm helped it stand out in Melbourne and Yank estimates at least a dozen hires came through Elm. — [Kevin Yank](https://kevinyank.com/posts/on-endings-why-how-we-retired-elm-at-culture-amp/)
- Onboarding: CrowdStrike/Humio says hiring worries did not materialise because Elm is simple to learn (search snippet only); Vy's interns shipped production Elm with no prior experience (search snippet only). — [CrowdStrike](https://www.crowdstrike.com/en-us/blog/why-we-chose-elm-for-humios-web-ui/); [InfoQ 2019](https://www.infoq.com/news/2019/10/elm-vy-norway-rewrite-website)
- Resistance: one Discourse poster says there were always at least a few people at their company who really disliked Elm, repeatedly reopening the debate (search snippet); gampleman's teammates would not learn Elm; lucamug quotes a departing developer: "I want to become very good at React". — [Discourse 6390](https://discourse.elm-lang.org/t/reasons-that-people-were-forced-to-move-from-elm-to-something-else/6390)
- Management: ChristophP paraphrases the management argument as "React is stable, backed by Facebook, enterprise"; G4BB3R's rewrite was driven by sales having sold a React app. — [Discourse 6390](https://discourse.elm-lang.org/t/reasons-that-people-were-forced-to-move-from-elm-to-something-else/6390)
- Talent-pool risk framed generally: "nobody was ever fired for choosing TypeScript" and "TypeScript can do that for you 90% of the way". — [Derw Substack, Feb 2023](https://derw.substack.com/p/whatever-happened-to-elm-anyway)
- Maintainer dependence: Plant says "only they are able to fix certain kinds of bugs and missing libraries" (the core team). An Atomic Object post that still recommends learning Elm concedes teams worried about bus factor or needing extensive JS interop have reason to hesitate (search snippet only). — [Luke Plant](https://lukeplant.me.uk/blog/posts/why-im-leaving-elm/); [Atomic Object](https://spin.atomicobject.com/recommend-learning-elm/)
- Turnover/handover: Aurornis says "there is no way I would ever allow this near a production website" and warns about developer turnover; bingemaker says a client disliked the Elm codebase after the team left. — [HN mirror](https://hn.svelte.dev/item/48803364)
- Fewer community answers online (Google/Stack Overflow) is a Rakuten dislike. — [InfoQ](https://www.infoq.com/news/2021/10/elm-lessons-learnt-production/)

### Inferences
- Learning curve is rarely the cited blocker; willingness and career incentives ("I want to become very good at React") are.
- The bus-factor concern is tied to the single-maintainer release model; the 2026 releases reduce "is it dead?" anxiety but not the structural dependence (also noted via the Acadia link: Elm work is a by-product of another project, per HN commenter iamwil — [HN mirror](https://hn.svelte.dev/item/48803364)).

### Gaps
- No job-posting counts or salary data found.
- No quantitative onboarding data (time-to-productivity) beyond anecdotes.

## 5. Quantitative adoption signals and trend

### Takeaway
Hard numbers are thin and mostly old: State of JS 2018 reported 4.3% of respondents had used Elm and would use it again; 2023 community-size proxies were ~23k Slack members, ~7k compiler stars, ~30k weekly npm downloads. I could not extract Elm figures from later State of JS or any Stack Overflow survey, so no sourced trend line through 2026 exists in these notes.

### Cited Findings
- State of JS 2018: "On average, 4.3% of respondents have used Elm and would be happy to use it again." — [State of JS 2018, Elm](https://2018.stateofjs.com/javascript-flavors/elm/)
- State of JS 2020 lists Elm in its "JavaScript flavors" experience-over-time charts and states "TypeScript is the uncontested leader in that category" (Elm values not extractable from page text). — [State of JS 2020](https://2020.stateofjs.com/en-US/technologies/javascript-flavors/)
- State of JS 2021 moved compile-to-JS languages to an "Other tools" question with 11,258 respondents (Elm's count not extractable). — [State of JS 2021, other tools](https://2021.stateofjs.com/en-US/other-tools/)
- State of JS 2024 (14,015 responses, 13 Nov–10 Dec 2024): search of results surfaced no Elm-specific data. — [State of JS 2024](https://2024.stateofjs.com/en-US/usage/)
- Community reaction to State of JS: an Elm Discourse thread argued most respondents are not interested in or have never heard of functional alternatives to JS (search snippet only). — [Discourse: The State of JS^H^HElm](https://discourse.elm-lang.org/t/the-state-of-js-h-helm/6755)
- Feb 2023 proxies (one author's figures): Elm Slack ~23,000 members (author estimates ~15,000 at Elm's activity peak); compiler ~7,000 GitHub stars; ~30,000 npm downloads/week (npm not the recommended install path, so "a bit off"); comparison: Svelte ~350,000/week and ~65,500 stars; Google Trends for "Elm" shows a small downward trend over 5 years. — [Derw Substack](https://derw.substack.com/p/whatever-happened-to-elm-anyway)
- 2026 attention signal: the 0.19.2 announcement drew 350 points on HN per the mirror (a secondary blog recorded 209 points / 86 comments at its time of writing). — [HN mirror](https://hn.svelte.dev/item/48803364); [Developers Digest, 6 Jul 2026](https://www.developersdigest.tech/blog/elm-1-0-roadmap-faster-builds)
- Conferences: Elm Camp (unconference format) is the continuing community event — 2023 and 2024 in Europe, 2025 in the US, 2026 on 15–18 June in Olomouc, Czechia, with tickets sold (search snippets only). — [Elm Camp 2026 announcement](https://discourse.elm-lang.org/t/elm-camp-2026-czech-republic/10536); [tickets](https://discourse.elm-lang.org/t/elm-camp-2026-czechia-tickets-are-on-sale/10573); [2025 announcement](https://discourse.elm-lang.org/t/announcing-elm-camp-2025/10032)
- Community strategy discussion: a "Rethinking our Adoption Strategy" talk from Lambda Days was posted to Discourse in 2025 (title only). — [Discourse 10301](https://discourse.elm-lang.org/t/rethinking-our-adoption-strategy-talk-from-lambda-days/10301)
- A new production announcement in 2025: "Elm in production: Gatling Estimator" (title only). — [Discourse 10300](https://discourse.elm-lang.org/t/elm-in-production-gatling-estimator/10300)

### Inferences
- Elm disappearing from State of JS headline charts after ~2020–2021 is itself a signal of marginal share, but that is an inference from failing to find data, not a sourced statement.
- The shift from Elm Conf/Elm Europe-style conferences to a small unconference (Elm Camp) suggests a smaller, stable core community rather than growth.

### Gaps
- State of JS per-year Elm usage/retention/interest percentages (2016–2022) are in charts I could not read; the report writer should not quote trend numbers beyond the 2018 4.3% figure without checking the charts directly.
- No Stack Overflow Developer Survey figure for Elm was found for any year.
- No Elm Camp attendance numbers; no confirmation of when Elm Conf and Elm Europe last ran.
- No package-registry activity series, GitHub activity series, or job-posting counts.

## 6. What people miss / don't miss after leaving, and recommended alternatives (2025–2026)

### Takeaway
Leavers consistently miss reliability (no runtime exceptions), low dependency churn, and readable old code; they do not miss two-stack overhead, ports-only interop, waiting on upstream fixes, or justifying the choice to colleagues. In the July 2026 HN thread, the alternatives named most are Gleam + Lustre and Gren, with TypeScript-based Elm-architecture libraries for teams that must stay mainstream.

### Cited Findings
- Missed / praised by leavers: error-free production from first deploy, little dependency upkeep versus npm, simplicity that keeps forgotten codebases readable. — [Kevin Yank](https://kevinyank.com/posts/on-endings-why-how-we-retired-elm-at-culture-amp/)
- gampleman notes the React+Redux port lost some of Elm's guarantees. — [Discourse 6390](https://discourse.elm-lang.org/t/reasons-that-people-were-forced-to-move-from-elm-to-something-else/6390)
- A 120k+ line Elm codebase reporting "entire months with zero runtime exceptions" in Elm code (search snippet only; source: Leanpub "Elm for React Devs"). — [Leanpub](https://leanpub.com/read/elm-for-react-devs/why-elm)
- Not missed: maintaining duplicate components across stacks and slow community tooling (Culture Amp); inability to patch packages or wait-for-core-team bug fixes (Plant); interop friction for third-party-JS-heavy work (Rakuten, solificati). — [Kevin Yank](https://kevinyank.com/posts/on-endings-why-how-we-retired-elm-at-culture-amp/); [Luke Plant](https://lukeplant.me.uk/blog/posts/why-im-leaving-elm/); [InfoQ](https://www.infoq.com/news/2021/10/elm-lessons-learnt-production/)
- "TypeScript covers 90%" view: [Derw Substack](https://derw.substack.com/p/whatever-happened-to-elm-anyway); Culture Amp likewise says TypeScript + React matured enough to cover much of what drew it to Elm. — [Kevin Yank](https://kevinyank.com/posts/on-endings-why-how-we-retired-elm-at-culture-amp/)
- Alternatives named in the July 2026 HN thread: Gleam + Lustre (bbkane), Gren (ethagnawl, "capable successor with an active community"), Foldkit for TypeScript (gregwebs), hypertea for TypeScript (rapind), PureScript (ff_), Haskell + miso (int_19h), Rust Yew/Iced (song_synth, 1024bits), ClojureScript for stability (kccqzy), Sky compiling to Go (tpoindex). bbkane characterises Elm as "more of an incredibly influential research language". — [HN mirror](https://hn.svelte.dev/item/48803364)
- Earlier destinations: React + TypeScript (Culture Amp), React+Redux, TypeScript, ReasonML/PureScript, Elixir LiveView (one team chose it over Elm to avoid re-inventing wheels; search snippet). — [Discourse 6390](https://discourse.elm-lang.org/t/reasons-that-people-were-forced-to-move-from-elm-to-something-else/6390)
- Roc, Derw and Gren as Elm-descended languages by former community members. — [Derw Substack](https://derw.substack.com/p/whatever-happened-to-elm-anyway)
- A returning user in late 2026, prompted by 0.19.2, is weighing Elm against Roc; replies point to a community tooling overview by lue-bird (search snippet only). — [Discourse 10860](https://discourse.elm-lang.org/t/coming-back-to-elm-a-bit-confused-about-current-state/10860)

### Inferences
- Alternatives split into "Elm-like language with an open ecosystem" (Gleam/Lustre, Gren, PureScript) and "Elm architecture inside TypeScript" (Foldkit, hypertea, the archived elm-ts), matching the two reasons people leave: ecosystem control versus hiring/mainstream pressure.
- Recommendations come from a single HN thread; frequency there is not a measure of real-world adoption of those alternatives.

### Gaps
- No 2024–2026 long-form "what we miss after leaving Elm" post from a named company was found; the "miss" list rests on Culture Amp (2023) plus forum anecdotes.
- r/elm and Lobsters threads were not retrieved.
