# Haskell pain points: learning curve, adoption, community culture, industrial use

Notes compiled 2026-12-29. Scope: learning, adoption, community and industry. Language design, tooling and runtime performance appear only as reasons cited by people who left.

Reading guide:
- "FACT" = a verifiable event or number in a primary source. "OPINION" = an author's view. "SENTIMENT" = forum discussion.
- Every finding was read this session unless marked otherwise. Search-snippet-only findings are marked "(snippet only)".
- Items I could recall but not re-open this session are listed under Gaps as leads, not as findings.

## 1. Learning curve

### Takeaway
The best evidence says beginners are blocked by a small set of poorly understood compiler errors, syntax (precedence, function application) and laziness, and anecdotally by monads/do-notation and category-theory vocabulary. The community itself still says (2026) that learning materials are scattered and outdated and that there is an on-ramp problem.

### Cited Findings
- FACT (academic, JFP 2015): in an introductory Haskell course, most student errors, whatever their cause, were reported through three compiler error messages that students did not understand well; precedence, function-application syntax and deep nesting caused trouble throughout the course (snippet only) — [Understanding beginners' mistakes with Haskell, JFP](https://www.cambridge.org/core/journals/journal-of-functional-programming/article/understanding-beginners-mistakes-with-haskell/244DB6807F3BD77E14CE7D627514D6D3)
- FACT (academic, 2019, Eötvös Loránd University): the paper states Haskell "is considered to be a difficult programming language to learn" and attributes it to strict type checking, its functional nature and non-intuitive lazy evaluation (snippet only) — [Investigating Compilation Errors of Students Learning Haskell, arXiv 1906.11450](https://arxiv.org/pdf/1906.11450)
- Anecdote in a teaching paper (Glasgow MOOC, TFPIE 2017): a learner reports always getting stuck at monads and do-notation (snippet only; not a controlled study) — [TFPIE 2017 paper 5](https://www.cs.kent.ac.uk/people/staff/sjt/TFPIE2017/TFPIE_2017/Papers/TFPIE_2017_paper_5.pdf)
- Research groups built a separate beginner compiler (Helium) and type-error-diagnosis tooling because GHC's type errors are hard for novices (snippet only) — [Utrecht University, Type Error Diagnosis](https://www.uu.nl/en/research/software/software-technology/research-themes/compiler-technologies-and-tools/type-error-diagnosis)
- OPINION (Brent Yorgey, 2012): the "plethora of monad tutorials has been intimidating Haskell beginners for years", and the community sometimes over-corrects by insisting monads are easy (snippet only). This post refers back to his 2009 "monad tutorial fallacy" essay — [Monads: easy or hard?](https://byorgey.github.io/blog/posts/2012/07/19/monads-easy-or-hard.html)
- OPINION (Entropic Thoughts): the deeper problem is the question "what are monads?" itself; analogies do not help, and learners should ask about concrete instances such as `>>=` for `Either e` (snippet only) — [The "what are monads" fallacy](https://entropicthoughts.com/the-what-are-monads-fallacy)
- FACT (State of Haskell 2025, published 2026-03-02): of 197 former users who answered, 14.72% stopped within a day, 17.26% used it 1 month to 1 year, 42.13% more than a year. HF's jmct reads the "less than 1 day" hump as a sign "we still have on-ramp issues" — [State of Haskell 2025 results](https://discourse.haskell.org/t/state-of-haskell-2025-results/13755)
- SENTIMENT (Haskell Discourse, 2026-07-09): user slow-dive asks for an official guide like the Rust Book because learning resources are scattered and outdated — [Haskell Foundation 2026 Update thread](https://discourse.haskell.org/t/haskell-foundation-2026-update/14136)
- FACT (HF blog analysis of the 2025 survey's free-text Q77): complexity of the language itself was a recurring theme in what respondents want changed; records were a frequent complaint (snippet only) — [What Would You See Changed in Haskell?](https://blog.haskell.org/what-would-you-see-changed-in-haskell/)
- OPINION (Mercury, 2026-03-30): "On day one, you are slower"; error messages "occasionally read like the screed of a madman who knows exactly what is wrong"; no batteries-included framework like Rails or Next.js — [A Couple Million Lines of Haskell](https://blog.haskell.org/a-couple-million-lines-of-haskell/)
- SENTIMENT (Hacker News, 2021): a commenter says the community tries to convince a newcomer he needs "a wall of jargon from a relatively obscure branch of maths" to program effectively; replies say every community has jargon (snippet only) — [HN item 28188822](https://news.ycombinator.com/item?id=28188822)
- OPINION (Chris Dornan, HF board, 2023-12): "many ways to do everything" shows up in industry as excess cleverness; Andrew Lelechenko says Template Haskell and type families "do not scale" — [HF board thread on Hasura](https://groups.google.com/a/haskell.foundation/g/board/c/3IO7qEuOzyI)

### Inferences
- The hard evidence points at error messages and syntax more than at monads. Monads dominate the folklore; the studies that exist measure other things.
- The gap between toy programs and real applications is described by production users (Mercury: slower on day one, no framework) rather than measured.
- A 14.7% "gone within a day" figure among former users is a self-selected number from people who still answered a Haskell survey, so the true first-day drop-off is probably higher.

### Gaps
- No controlled study found that isolates monads as the main obstacle.
- Not re-opened this session: Yorgey's original 2009 essay "Abstraction, intuition, and the 'monad tutorial fallacy'" (believed to be at https://byorgey.wordpress.com/2009/01/12/abstraction-intuition-and-the-monad-tutorial-fallacy/).
- No survey question found that asks learners directly what they struggled with. The 2025 survey results post did not include "why did you stop" reasons.

## 2. Experience reports: companies that left and companies that stayed

### Takeaway
Departures cite compile times and memory, GC pauses, over-clever type-level code that could not be refactored, and (new in 2026) slow feedback loops for AI agents. Companies that stayed (Mercury, H-E-B) succeed by restricting the language to a "boring" subset and still list error messages, library quality and cultural idealism as costs.

### Cited Findings

Left or moved away:
- FACT: Hasura announced an open-source v3 engine whose core is written in Rust, "moving away from Haskell" (snippet only; the announcement gives no detailed rationale) — [Hasura blog, Announcing open source Hasura GraphQL Engine v3](https://hasura.io/blog/announcing-open-source-hasura-graphql-engine-v3)
- Secondhand account (Tom Ellis paraphrasing Hasura developer Lyndon Maydwell, 2023-12-22). Reasons given for v2's problems: GC pause times in a low-latency system; "enormous" build time and memory; an architecture built on "make invalid states unrepresentable" that caused high startup memory and unserialisable closure-heavy caches; a vicious cycle of clever type-level code, slow compiles, hard refactoring and flaky tooling; few outside contributions because few people know Haskell. The driver for v3 was a new architecture that needed a rewrite anyway; Rust was picked partly because it is harder to over-engineer in — [HF board thread](https://groups.google.com/a/haskell.foundation/g/board/c/3IO7qEuOzyI)
- SENTIMENT: a 70+ post Discourse thread speculates about space leaks and hiring as Hasura's reasons; these are not Hasura's statements — [Hasura migrating to Rust?](https://discourse.haskell.org/t/hasura-migrating-to-rust/6620)
- FACT (2026-07-10): Scarf CEO Avi Press published "After 7 years in production, Scarf has reluctantly moved away from Haskell". Stated reasons: agent-driven workflows with many worktrees where "cold start time matters a lot"; "AI is here to stay"; build times that caching, Nix and avoiding advanced extensions did not fix. Scarf Gateway stays on Haskell; the move covers general web APIs — [Original post](https://avi.press/posts/2026-07-10-after-7-years-in-production-scarf-has-reluctantly-moved-away-from-haskell.html); [Discourse thread](https://discourse.haskell.org/t/after-7-years-in-production-scarf-has-reluctantly-moved-away-from-haskell/14380)
- Conflict: secondary coverage says Scarf moved to Python (snippet only) — [developersdigest](https://www.developersdigest.tech/blog/scarf-haskell-python-migration-ai-llm); the Discourse excerpts I read do not name the target language, only that commenters inferred Python.
- FACT (2024): Dmitrii Kovanikov (chshersh), a well-known Haskell library author, wrote "8 months of OCaml after 8 years of Haskell in production". Themes per the threads: more features lead to over-complication; he felt more productive in OCaml (snippet only; original post not opened) — [dev.to copy](https://dev.to/chshersh/8-months-of-ocaml-after-8-years-of-haskell-in-production-h96); [Discourse thread](https://discourse.haskell.org/t/8-months-of-ocaml-after-8-years-of-haskell-in-production/8405)
- SENTIMENT (Discourse): "some visible companies and once highly involved people have moved on, for example to Rust, over the last years" (snippet only) — [How to grow the (commercial) Haskell user base?](https://discourse.haskell.org/t/how-to-grow-the-commercial-haskell-user-base/11930)
- FACT: Epic's Verse is not Haskell. Simon Peyton Jones says Tim Sweeney knows and loves Haskell, but Verse "isn't a Haskell clone by any means" and its first compiler was to be written in C++ (snippet only) — [Haskell Interlude 11, Simon Peyton Jones](https://haskell.foundation/podcast/11/)
- OPINION (Stephen Diehl, 2020): build times and memory use are "the singularly biggest issue" for industrial users (snippet only) — [Haskell Problems For a New Decade](https://www.stephendiehl.com/posts/decade)

Stayed:
- FACT (Mercury, 2026-03-30, still on Haskell): about 2 million lines of Haskell, "hundreds of engineers", about 1,500 employees. Acknowledged costs: slower on day one, hard error messages, diffuse ecosystem stewardship (`http-client` is HTTP/1.1 only), "an alarming number of Haskell libraries on Hackage have few or no tests", they write their own API clients because Hackage ones cannot be instrumented. Rules: "Resist the urge to model your entire domain in types"; "The type system is a power tool, not a religion" — [A Couple Million Lines of Haskell](https://blog.haskell.org/a-couple-million-lines-of-haskell/)
- FACT (H-E-B, 2026-07-16, still on Haskell): nearly a million lines, eight years in production for supply-chain systems. Went wrong: two projects did not stick (one team with no Haskell experience copied a template and hit a space leak; another lost its advocates), double-free bugs from custom reference counting, a runaway space leak, hard-to-find infinite loops. Went right: "The GHC runtime itself has never been the root cause of a production outage for us"; no fear of space leaks since GHC 9.2 info-table profiling. Haskell "can empower one team while disempowering another" — [Enterprise Haskell at H-E-B](https://blog.haskell.org/enterprise-haskell-at-h-e-b/)
- FACT (GitHub Semantic): team formed 2015; a 2022 experience report covers seven years of the Haskell-based program-analysis framework (snippet only) — [arXiv 2206.09206](https://arxiv.org/abs/2206.09206v1)
- OPINION (Scrive, Serokell interview): onboarding "is not so difficult" once the basics are understood (snippet only) — [Haskell in Production: Scrive](https://serokell.io/blog/haskell-in-production-scrive)

### Inferences
- The most detailed departure account (Hasura) blames the team's own use of advanced type features as much as the language. Advocates read this as "use boring Haskell"; critics read it as "the language invites this".
- 2026 added a new reason to leave: agentic coding rewards fast cold builds. This is one company's report and was contested in the same thread.
- Staying companies are large enough to fund internal training, internal libraries and a platform team. Their reports say little about whether a 5-person startup can do the same.

### Gaps
- Could not find or verify this session: Wire, Tsuru Capital, Bump, and the current status of GitHub Semantic (the project's maintenance state in 2026 is unknown to me).
- Wagon: an InfoQ item titled "Haskell in production: retrospective" exists at https://www.infoq.com/news/2016/08/haskell-production-retrospective but I did not open it.
- Stephen Diehl's "The Joy and Agony of Haskell in Production" exists at https://www.stephendiehl.com/posts/production/ but I did not open it; do not quote it without reading.
- Evan Czaplicki's "Let's be mainstream!" talk (Curry On 2015) was not found by search; no URL verified.
- Standard Chartered, Meta Sigma, IOHK, Bellroy, Channable, Tweag/Modus: no first-hand pain-point reports retrieved this session.
- Whether Hasura v2 (Haskell) is still maintained in 2026 was not checked.

## 3. Hiring and team scaling

### Takeaway
Employers who use Haskell consistently say hiring is easy because demand for Haskell jobs exceeds supply; the real costs are onboarding, the "idealist" disposition of the pool, and containing advanced features. The view from job seekers is the mirror image: few jobs.

### Cited Findings
- FACT/OPINION (Mercury, 2026): backend Haskell is "the easiest role to hire for in all of Mercury"; engineering "largely hires generalists" and "most of them have never written a line of Haskell before joining"; training gets newcomers productive "in six to eight weeks"; the hiring risk is disposition: "Haskell attracts idealists" — [A Couple Million Lines of Haskell](https://blog.haskell.org/a-couple-million-lines-of-haskell/)
- OPINION (H-E-B, 2026): "Hiring for a Haskell role has never been the problem that leaders think it will be"; "Pitching a programming language as a business solution is an uphill battle"; each team kept a curated extension list as "a complexity budget", which libraries such as `servant` and `haxl` consumed; "boring Haskell" conventions, biweekly meetups and internal libraries were used against bus-factor risk — [Enterprise Haskell at H-E-B](https://blog.haskell.org/enterprise-haskell-at-h-e-b/)
- OPINION (Mercury, earlier Serokell interview): interest in Haskell is a decent proxy for developer quality, and Haskell was a draw before Mercury had a reputation (snippet only) — [Haskell in Production: Mercury](https://serokell.io/blog/haskell-in-production-mercury)
- FACT (State of Haskell 2025, n=984): 30.89% use Haskell at work most of the time, 18.29% some of the time, 42.68% do not but would like to, 7.42% do not want to — [State of Haskell 2025 results](https://discourse.haskell.org/t/state-of-haskell-2025-results/13755)
- OPINION (Ryan Trinkle, Obsidian, 2023-12): preventing overly clever code is "a major cultural effort"; "simple Haskell" helps but needs local enforcement — [HF board thread](https://groups.google.com/a/haskell.foundation/g/board/c/3IO7qEuOzyI)
- OPINION (Lyndon Maydwell via Tom Ellis): Hasura got few open-source contributions because few people know Haskell — [HF board thread](https://groups.google.com/a/haskell.foundation/g/board/c/3IO7qEuOzyI)
- SENTIMENT (Discourse): senior Haskellers are expensive and talented juniors often leave quickly; the job market is "mostly barren outside of spikes" (snippet only, individual commenters) — [8 months of OCaml thread](https://discourse.haskell.org/t/8-months-of-ocaml-after-8-years-of-haskell-in-production/8405)
- OPINION: "Simple Haskell is best Haskell" is an existing position inside the community (title only) — [fommil on Medium](https://medium.com/@fommil/simple-haskell-is-best-haskell-6a1ea59c73b)

### Inferences
- Both sides can be right: 42.68% of surveyed work-age users want a Haskell job and lack one, so employers see a deep pool and candidates see a thin market.
- The fancy-types versus simple-Haskell tension is the most repeated team-scaling risk across Hasura, Mercury, H-E-B and the HF board. All three production users manage it with explicit rules.

### Gaps
- No source found for the exact phrase "every senior Haskeller writes a different Haskell".
- No job-board counts or salary data retrieved.

## 4. Community and culture criticism

### Takeaway
Criticism centres on jargon and perceived elitism, a culture that prizes cleverness, long-running tooling politics (Stack versus Cabal on haskell.org), and a thinly funded foundation that lost its executive director in June 2026 and reorganised around a volunteer technical committee.

### Cited Findings
- FACT: "avoid success at all costs" was coined by Simon Peyton Jones; his 2012 Cambridge talk is titled "(Failing to) avoid success at all costs" (snippet only). A Haskell-cafe gloss reads it as wanting users but not so many that the language can no longer change — [Cambridge talk listing](https://www.talks.cam.ac.uk/talk/index/35679/)
- SENTIMENT: a community thread argues Haskell intentionally avoids mainstream developers (snippet only) — [NeoHaskell thread](https://discourse.haskell.org/t/introducing-neohaskell-a-beacon-of-joy-in-a-greyed-tech-world/7688/125)
- SENTIMENT (Haskell-cafe, 2007): a newcomer wrote a beginner monad tutorial, was mocked by "Top Gurus" on #haskell IRC, and left (snippet only) — [haskell-cafe message](https://mailman.haskell.org/archives/list/haskell-cafe@haskell.org/message/UCX3XIPX3W4CGUXUOWIHKXBVHD5BKA7Q)
- OPINION (Chris Dornan, 2023-12): Haskellers tend toward excess cleverness, which is risky at scale; he called the Hasura case "extremely sobering and valuable" — [HF board thread](https://groups.google.com/a/haskell.foundation/g/board/c/3IO7qEuOzyI)
- FACT (2015–2016): the haskell.org downloads page was contested between Haskell Platform and Stack advocates; Chris Allen wanted Platform off the page, Snoyman argued the page should serve new users (snippet only) — [haskell-community thread](https://mailman.haskell.org/archives/list/haskell-community@haskell.org/thread/GHAF4JTUUS6CK6KSHRL4NCH5T4PCAG6V)
- SENTIMENT (Discourse, about 2022): it is "politically untenable to treat ghcup and stack on anything other than an equal footing" (snippet only) — [GHCup button on haskell.org](https://discourse.haskell.org/t/ghcup-button-on-www-haskell-org/4765?page=3)
- FACT (survey charts, approximate): Stack about 80% and Cabal about 40% in 2016; about 60%/60% in 2021; Cabal about 80% and Stack about 40% in 2025 — [State of Haskell 2025 results](https://discourse.haskell.org/t/state-of-haskell-2025-results/13755)
- FACT (2026-05-20): HF chair Laurent P. René de Cotret announced executive director José Calderón steps away in June 2026 and HF will have no ED "for the foreseeable future"; duties split between the board and a part-time financial-sustainability role; most funds to go to technical work. Board departures in April 2026: Andres Löh, Hazel Weakly, Josh Meredith; joining: Dominik Schrempf, Simon Marlow. No budget figures given; post says HF "is in good shape" and credits "personal sacrifices" for surviving hard times — [Haskell Foundation 2026 Update](https://discourse.haskell.org/t/haskell-foundation-2026-update/14136)
- SENTIMENT (same thread): hasufell doubts volunteers can cover infrastructure, comms, events and vision; silky says HF "should absolutely not focus on technical work" and that Haskell lacks an inspiring vision; mchav says technical gaps drive "dedoption"; simonpj says companies struggle to justify donations to a CFO — [Haskell Foundation 2026 Update](https://discourse.haskell.org/t/haskell-foundation-2026-update/14136)
- FACT (2026-08-10): HF is hiring a (possibly part-time) Head of Development for fundraising — [HF news](https://haskell.foundation/news/2026-08-10/head-of-development.html)
- FACT (2026-10-13): a Technical Leadership Committee replaced the Technical Working Group; inaugural members Julian Ospald (chair), Simon Marlow (board liaison), Joshua Miller, Rodrigo Mesquita (snippet only) — [Launching the Technical Leadership Committee](https://discourse.haskell.org/t/launching-the-technical-leadership-committee/14841)
- FACT (2025): HF applied for an NSF POSE grant for sustainability (snippet only) — [HF Q1 2025 update](https://discourse.haskell.org/t/haskell-foundation-q1-2025-update/11835)
- SENTIMENT: a thread notes the tension between being beholden to sponsors and losing them; a commenter says IOG funds the JavaScript backend, performance work and haskell.nix, while Serokell does dependent-types work (snippet only) — [The evolution of GHC](https://discourse.haskell.org/t/the-evolution-of-ghc/4008?page=3)
- OPINION (Mercury, 2026): ecosystem stewardship is diffuse and some core libraries are stable but slow to evolve — [A Couple Million Lines of Haskell](https://blog.haskell.org/a-couple-million-lines-of-haskell/)

### Inferences
- The ED departure, the fundraising hire and the phrase about "personal sacrifices" together suggest money is tight, although HF says it is in good shape. No figures were published in what I read.
- The Stack/Cabal split has largely resolved in Cabal's favour by usage, but the political residue still shaped website decisions into the 2020s.

### Gaps
- No sourced account found this session of: Core Libraries Committee disputes, GHC Steering Committee controversies, specific maintainer-burnout statements, or a documented claim that IOHK/crypto funding distorts priorities.
- Snoyman's "Haskell: The Bad Parts" series and the 2018 SLURP dispute were searched for and not retrieved.
- HF annual report numbers (income, sponsor count) not retrieved.

## 5. Adoption data and trends

### Takeaway
Haskell is a small, stable niche: about 1,400 survey respondents, TIOBE rank about 27 at 0.11%, out of RedMonk's top 20, and no longer a listed option in the 2025 Stack Overflow survey. Community data shows slow growth in respondents, not decline; newer languages (Rust, Gleam, Zig, Elixir) get the attention.

### Cited Findings
- FACT (State of Haskell 2025, published 2026-03-02, first survey since 2022, run by HF): 1,413 answered Q1 (about 1,000 in 2022); 72.26% current users, 16.28% former, 11.46% never used; 49.17% have used Haskell for fewer than 6 years; 27.08% had code broken by a compiler upgrade in the last year — [State of Haskell 2025 results](https://discourse.haskell.org/t/state-of-haskell-2025-results/13755)
- SENTIMENT (same thread): dschrempf: the community "is growing, albeit slowly"; sclv reads the fall in editor counts as "a sign something has gone very wrong" — [State of Haskell 2025 results](https://discourse.haskell.org/t/state-of-haskell-2025-results/13755)
- FACT (Stack Overflow Developer Survey 2025): Haskell is absent from the main language list and appears only as a write-in at 0.1%. Same survey: Rust 14.8%, Elixir 2.7%, Scala 2.6%, Zig 2.1%, F# 1.3%, OCaml 1.2%, Gleam 1.1%. Most admired: Rust 72%, Gleam 70%, Elixir 66%, Zig 64% — [Stack Overflow 2025, Technology](https://survey.stackoverflow.co/2025/technology/)
- FACT (TIOBE, March 2026, via a third-party table): Haskell rank 27, rating 0.11% (snippet only; hard-to-parse table) — [statisticstimes](https://statisticstimes.com/tech/top-computer-languages.php)
- FACT (RedMonk January 2026 ranking, published 2026-04-14): Rust is at #20; a secondary report says Haskell dropped out of the top 20 (snippet only; Haskell's exact rank not confirmed) — [RedMonk rankings 1/26](https://redmonk.com/sogrady/2026/04/14/language-rankings-1-26/)
- SENTIMENT (2022 thread "I feel like Haskell is dying"): replies say TIOBE and PYPL show Haskell unpopular but not declining (snippet only) — [Discourse thread](https://discourse.haskell.org/t/i-feel-like-haskell-is-dying/4180)
- OPINION (Scarf CEO, 2026-07): Haskell's impact "is not growing nearly as much as it could be" — [Scarf post](https://avi.press/posts/2026-07-10-after-7-years-in-production-scarf-has-reluctantly-moved-away-from-haskell.html)
- Secondary: Gleam coverage says developers from Haskell, Scala and F# are moving to the BEAM through Gleam (snippet only, low-quality outlet) — [byteiota](https://byteiota.com/gleam-hits-70-developer-admiration-stack-overflow-survey/)

LLM coding assistants:
- FACT (arXiv, January 2026): FPEval/FPBench, 721 tasks across Haskell, OCaml and Scala on GPT-3.5, GPT-4o and GPT-5. Error rates stay higher in Haskell and OCaml than in Scala or Java, and models often write non-idiomatic, imperative-style code (snippet only) — [arXiv 2601.02060](https://arxiv.org/abs/2601.02060v1)
- FACT (arXiv, 2024): a Haskell case study attributes weak LLM results to code datasets with little functional code (snippet only) — [arXiv 2403.15185](https://ar5iv.labs.arxiv.org/html/2403.15185)
- SENTIMENT (Discourse, 2026): an Advent-of-Code benchmark concludes current LLMs code in Haskell "reasonably well" (snippet only) — [Benchmarking Haskell LLM proficiency](https://discourse.haskell.org/t/benchmarking-haskell-llm-proficiency-with-aoc-puzzles/13736)
- SENTIMENT (Scarf thread, 2026-07): arybczak calls Haskell an excellent target for LLM-assisted development because of the type system and reports a 330k-line app building in under 3 minutes at `-O0`; lorenzo's team runs parallel agents on separate GHCi sessions; hasufell (HF thread) says LLMs reduce collaborative learning — [Scarf Discourse thread](https://discourse.haskell.org/t/after-7-years-in-production-scarf-has-reluctantly-moved-away-from-haskell/14380)

### Inferences
- "Flat to slowly growing in absolute terms, shrinking in relative share" fits all the data found: more survey respondents, but lower rank positions and removal from Stack Overflow's list.
- Survey respondent counts depend on promotion and on a three-year gap, so 1,000 to 1,413 is weak evidence of growth.
- LLMs cut both ways: types help verification, but less training data and slow builds hurt. Published benchmarks show a gap that is narrowing with newer models.

### Gaps
- JetBrains State of Developer Ecosystem figures for Haskell: not found.
- State of Haskell "would recommend" numbers and year-by-year respondent counts before 2022: not retrieved (the 2025 post did not include them).
- GitHub Octoverse data, job-posting counts: not retrieved.
- Haskell's 2024 Stack Overflow percentage, for a like-for-like comparison: not retrieved.
- No data found on Lean or TypeScript specifically drawing users from Haskell.

## 6. "Haskell's ideas succeeded elsewhere"

### Takeaway
Haskell's own designers describe it as an ideas factory whose best ideas migrate to the mainstream. I found the premise well sourced, but did not retrieve a strong primary source making the critical conclusion that this removes the reason to use Haskell.

### Cited Findings
- OPINION (Simon Peyton Jones, Red Gate interview): Haskell is a place where type systems and techniques are explored and the best ideas migrate into the mainstream; F# took monads as "workflows"; STM is one of Haskell's significant ideas (snippet only) — [Simon Peyton Jones: Geek of the Week](https://www.red-gate.com/simple-talk/opinion/geek-of-the-week/simon-peyton-jones-geek-of-the-week/)
- FACT: Verse, designed at Epic with Peyton Jones and Lennart Augustsson, draws on functional, logic and imperative programming and is not a Haskell clone (snippet only) — [Haskell Interlude 11](https://haskell.foundation/podcast/11/)
- OPINION (Tom Ellis relaying Hasura): Rust was chosen partly because it makes over-engineering harder; a Discourse commenter adds that most Haskell-capable developers are Rust-capable (snippet only for the latter) — [HF board thread](https://groups.google.com/a/haskell.foundation/g/board/c/3IO7qEuOzyI); [Hasura migrating to Rust?](https://discourse.haskell.org/t/hasura-migrating-to-rust/6620)
- OPINION (chshersh, 2024): a smaller language (OCaml) delivered what he needed with less over-complication (snippet only) — [8 months of OCaml thread](https://discourse.haskell.org/t/8-months-of-ocaml-after-8-years-of-haskell-in-production/8405)

### Inferences
- The argument in practice is made by behaviour: Hasura to Rust, chshersh to OCaml, Epic building Verse rather than adopting Haskell. Each kept typed functional ideas and dropped Haskell's costs.
- Purity and laziness by default are the parts that did not migrate, so the criticism amounts to "the unique remainder is not worth the price".

### Gaps
- No primary source retrieved that maps specific features (type classes to Rust traits, ADTs and pattern matching, Option types, type inference) to mainstream languages with dates. This is common knowledge but uncited here.
- No retrieved essay states the "no reason left to use Haskell" thesis outright.

## 7. Common rebuttals from Haskell advocates

### Takeaway
Advocates answer that the failures come from misuse (fancy types, poor architecture) rather than the language, that hiring is easier than managers fear, that the runtime is reliable, and that the niche is stable rather than dying.

### Cited Findings
- "Use boring Haskell": Mercury and H-E-B both run large systems by restricting advanced features and treating types as "a power tool, not a religion" — [Mercury](https://blog.haskell.org/a-couple-million-lines-of-haskell/); [H-E-B](https://blog.haskell.org/enterprise-haskell-at-h-e-b/)
- "Hiring is not the problem": Mercury calls it the easiest role to fill; H-E-B says it "has never been the problem that leaders think it will be" — same sources as above.
- "Onboarding is bounded": six to eight weeks at Mercury for people with no Haskell — [Mercury](https://blog.haskell.org/a-couple-million-lines-of-haskell/)
- "The runtime is solid and tooling improved": H-E-B reports no outage rooted in the GHC runtime and no fear of space leaks since GHC 9.2 — [H-E-B](https://blog.haskell.org/enterprise-haskell-at-h-e-b/)
- "Hasura's problem was architecture and second-system effect": HF board members; Lelechenko separates manageable features (GADTs, DataKinds) from ones that do not scale (Template Haskell, type families) — [HF board thread](https://groups.google.com/a/haskell.foundation/g/board/c/3IO7qEuOzyI)
- "Slow builds are a project-architecture choice": TeofilC and arybczak in the Scarf thread blame type-family-heavy libraries such as `beam`, and point to GHCi-based agent loops — [Scarf Discourse thread](https://discourse.haskell.org/t/after-7-years-in-production-scarf-has-reluctantly-moved-away-from-haskell/14380)
- "Not dying": respondents up from about 1,000 to 1,413; almost half of users have under six years' experience, which jmct says contradicts the usual narrative of an ageing community; upgrades to recent GHC are now fast (9.10 and 9.12 near 45% each) — [State of Haskell 2025 results](https://discourse.haskell.org/t/state-of-haskell-2025-results/13755)
- "Avoid success at all costs" is read by its author as a joke about keeping freedom to change, with the talk titled "(Failing to) avoid success" (snippet only) — [Cambridge talk listing](https://www.talks.cam.ac.uk/talk/index/35679/)
- "Target a niche first": Gabriella Gonzalez argues, using Crossing the Chasm, that Haskell is stuck with early adopters and must win one narrow mainstream use case (snippet only, from a podcast interview rather than the talk itself) — [CoRecursive 040](https://corecursive.com/040-tech-evangelism-with-gabriel-gonzalez/)
- Counter-rebuttal from inside (Stephen Diehl): without more industrial use the language cannot progress, and engineer-written manifestos will not change adoption (snippet only) — [On Marketing Haskell](https://www.stephendiehl.com/posts/marketing.html)

### Inferences
- Most rebuttals concede the criticism in a narrower form: "boring Haskell" admits that idiomatic advanced Haskell does not scale to teams.
- The rebuttals come from companies with hundreds of engineers and platform teams; they do not answer the small-team case directly.

### Gaps
- The Gonzalez talk "How to market Haskell to a mainstream programmer" itself was not opened; only an interview summarising its argument.
