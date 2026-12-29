# Elm: governance, development process, release cadence, and community management

Research date: 2026-12-29. "Verified this session" means I fetched the primary page or queried the GitHub API on that date. Anything marked "secondary" or "search summary" was not confirmed against the original.

**Headline correction to the common narrative:** the "no release since 2019" claim stopped being true in 2026. Elm shipped 0.19.2 (2026-07-06), 0.19.3 (2026-10-02) and 0.19.4 (2026-12-03) under an explicit "Road to Elm 1.0" banner. Most of the criticism below was written during the 2019-2026 gap and should be dated accordingly.

## 1. Governance model and the specific criticisms (closed development, bus factor, unmerged PRs, long-open bugs, no roadmap, batch releases)

### Takeaway
Elm is, in practice, a single-maintainer BDFL project: every one of the last 100+ commits to `elm/compiler` is by Evan Czaplicki, only 19 pull requests have been merged since October 2019, and the official roadmap says "There is no timeline with exact dates." Critics object to exactly this (no contribution process, no meta-process, privileged kernel access); the defence is that deliberate, slow, single-vision design is what produced Elm's quality.

### Cited Findings
- All 100 most recent commits to `elm/compiler` (2026-09-29 to 2026-12-07) are authored by Evan Czaplicki; no other author appears (GitHub API, verified this session) — [elm/compiler commits](https://github.com/elm/compiler/commits/master)
- Every GitHub release from 0.16.0 to 0.19.4 was published by the `evancz` account (verified this session) — [elm/compiler releases](https://github.com/elm/compiler/releases)
- PR statistics for `elm/compiler` as of 2026-12-29 (GitHub search API, verified this session): 27 open PRs, 378 merged all-time, 240 closed unmerged; only 19 merged since the 0.19.1 release on 2019-10-21, and only 1 merged in 2026 — [open PRs](https://github.com/elm/compiler/pulls), [merged since 0.19.1](https://github.com/elm/compiler/pulls?q=is%3Apr+is%3Amerged+merged%3A%3E2019-10-21)
- The oldest still-open PR on `elm/compiler` was opened 2016-05-07; the next two date from September and November 2018 (verified this session) — [PR #1366](https://github.com/elm/compiler/pull/1366), [PR #1805](https://github.com/elm/compiler/pull/1805)
- Issue statistics for `elm/compiler` as of 2026-12-29: 284 open issues, 96 of them opened before 0.19.1 (2019-10-21), i.e. open for 7+ years; 33 issues were closed during 2026 (verified this session) — [open issues](https://github.com/elm/compiler/issues), [open issues predating 0.19.1](https://github.com/elm/compiler/issues?q=is%3Aissue+is%3Aopen+created%3A%3C2019-10-21)
- `elm/core` has 48 open PRs and 69 open issues; its latest tag is still 1.0.5 (verified this session; a Japanese tech blog dates 1.0.5 to February 2020, secondary) — [elm/core](https://github.com/elm/core), [issoh.co.jp](https://www.issoh.co.jp/md/tech/7817)
- The official roadmap FAQ (last edited 2021-02-04, verified via commit history) states: "There is no timeline with exact dates", says "doing things *right* is far more valuable than doing things *right now*", and calls scheduling progress "kind of a silly idea" — [elm/projects roadmap.md](https://github.com/elm/projects/blob/master/roadmap.md)
- The same roadmap is quoted in a December 2022 Discourse thread as saying "If you like what you see now, that's pretty much what Elm is going to be for a while" (quoted by user marciofrayze, 2022-12-25) — [Discourse thread 8843](https://discourse.elm-lang.org/t/request-elm-0-19-2-any-update-to-help-adoption-to-prove-that-elm-is-not-dead/8843)
- Luke Plant (2020-04-04) argues Elm has no defined contribution process and instead runs on informal relationships, quoting the phrase "Elm is built on relationships"; he says this favours an "Old Boy's network" and that "A bad process is fixable if there is meta-process, but there is none in Elm" (opinion; second quote as relayed in Discourse) — [Why I'm leaving Elm](https://lukeplant.me.uk/blog/posts/why-im-leaving-elm/), [Discourse thread 5558](https://discourse.elm-lang.org/t/afterthoughts-around-about-kernel-code-and-custom-operators-complaints/5558)
- Plant also quotes an anonymous Hacker News commenter claiming "tons of bugs" in 0.18 that "will never be fixed" and PRs left open over a year (anonymous, unverifiable opinion) — [Why I'm leaving Elm](https://lukeplant.me.uk/blog/posts/why-im-leaving-elm/)
- Discourse user rupert (2022-12) agreed the BDFL model causes the maintenance gap and said businesses "need a way to get patches merged"; user kanishka argued Elm needs a formal industrial group, funding and marketing (opinions) — [Discourse thread 8843](https://discourse.elm-lang.org/t/request-elm-0-19-2-any-update-to-help-adoption-to-prove-that-elm-is-not-dead/8843)
- Discourse user lydell (2022-12-25) clarified that community work on the npm package was a one-time collaboration, "not an informal core team" (paraphrase) — [Discourse thread 8843](https://discourse.elm-lang.org/t/request-elm-0-19-2-any-update-to-help-adoption-to-prove-that-elm-is-not-dead/8843)
- On Hacker News (July 2026, "Road to Elm 1.0", 350 points) bbkane said leadership "is just Evan" and "uninterested in most (any?) community building"; crote objected to an approach where nobody may do something "until Evan himself has made time to come up with a blessed solution" (opinions) — [HN item 48803364](https://hn.svelte.dev/item/48803364)
- Defence on the same thread: goosejuice argued Evan is entitled to step away from open source and that users have unreasonable expectations of maintainers; hombre_fatal said it is "fine to be mad" about a BDFL's trade-offs (opinions) — [HN item 48803364](https://hn.svelte.dev/item/48803364)
- Funding as of October 2026: Evan writes that "Acadia is also the 'Patreon' for Elm", describing it as the route to "a stable and sustainable financial foundation"; a "sponsor button" commit was added to `elm/compiler` on 2026-12-07 — [Another step towards Elm 1.0](https://elm-lang.org/news/another-step-towards-elm-v1), [elm/compiler commits](https://github.com/elm/compiler/commits/master)
- In the Strange Loop 2023 talk "The Economics of Programming Languages" (video posted 2023-10-06), per community paraphrase, Evan discussed language funding models, fear of being undercut by large companies, corporate alliances, and described NoRedInk's sponsorship as "great" (paraphrases by Discourse users, no transcript checked) — [Discourse thread 9376](https://discourse.elm-lang.org/t/the-economics-of-programming-languages-by-evan-czaplicki-strange-loop-2023/9376)
- Even in the revived 2026 process, design input is solicited informally: on 2026-09-24 Evan opened a Discourse thread asking whether to ship 0.19.3 "basically as is" and "Which aspects of this sound more or less interesting?", then shared a feature dependency graph on 2026-09-28 — [Help planning Elm 0.19.3 release](https://discourse.elm-lang.org/t/help-planning-elm-0-19-3-release/10911)

### Inferences
- Bus factor is 1 by commit evidence: the 2026 revival (about 232 commits in 2026 versus roughly 0-34 per year in 2020-2025, approximate counts from GitHub pagination) is entirely one person's work.
- The 2026 releases changed cadence but not governance: there is still no RFC process, no published contribution policy, and almost no external PRs merged (1 in 2026). The "feature tree" in the October 2026 post is the closest thing to a public roadmap Elm has had, and it is still undated.
- "Batch release" philosophy appears to have been explicitly revised: the 2026 posts speak of "a sequence of small releases" and "experimenting with a faster release cycle" (see section 2).
- Funding has moved from employer sponsorship (Prezi, then NoRedInk) to a commercial sibling product (Acadia); this ties Elm's sustainability to one founder-run venture rather than a foundation.

### Gaps
- I did not fetch primary sources for Evan's employment history (Prezi from 2013, NoRedInk from 2016, and when/why NoRedInk employment ended). The posts `elm-and-prezi` and `new-adventures-for-elm` exist on elm-lang.org (file listing verified) but were not read; the end of NoRedInk employment is not documented in anything I fetched.
- The role and current status of the Elm Software Foundation was only mentioned in passing by a forum user; not verified.
- Who besides Evan has commit rights to `elm/*` repositories is not published anywhere I found.
- Acadia's business model, pricing and licensing could not be read (acadia.engineering is client-rendered and returned no text).

## 2. Release timeline, current version (late December 2026), time since last release, official statements about future work

### Takeaway
Current version is **Elm 0.19.4, released 2026-12-03** (26 days before this research). After a gap of about 6 years 8 months with no release (0.19.1 on 2019-10-21 to 0.19.2 on 2026-07-06), Evan shipped three patch releases in five months, all with no language changes, framed as a "Road to Elm 1.0" that backports infrastructure from his Acadia database compiler.

### Cited Findings
- 0.19.0 was published 2018-08-21 (announcement: "Small Assets without the Headache") — [release 0.19.0](https://github.com/elm/compiler/releases/tag/0.19.0)
- 0.19.1 was published 2019-10-21 ("The Syntax Cliff"); "There are no language changes" — [release 0.19.1](https://github.com/elm/compiler/releases/tag/0.19.1)
- 0.19.2 was published 2026-07-06: "some compiler performance upgrades", "There are no language changes" — [release 0.19.2](https://github.com/elm/compiler/releases/tag/0.19.2)
- The accompanying post (dated 2026-07-06, section heading "Road to Elm 1.0") says: "I have a lot of compiler improvements piled up, and the road to 1.0 is essentially to incorporate them into Elm in a sequence of small releases." It reports 850k lines compiling from scratch in 5.7 seconds, with 20% less GC copying, 10% lower peak memory and 7% faster overall — [Faster Builds with Elm 0.19.2](https://elm-lang.org/news/faster-builds)
- Same post on future work: Evan has "been working on a database-related compiler called Acadia", then "in private alpha", to be shared "publicly later this year"; ideas such as `equatable` and `hashable` types are to arrive via "a series of small non-breaking releases, and then go 1.0 for the final touches" — [Faster Builds with Elm 0.19.2](https://elm-lang.org/news/faster-builds)
- 0.19.3 was published 2026-10-02 (blog post dated 2026-10-05): "compiler infrastructure upgrades", no language changes — [release 0.19.3](https://github.com/elm/compiler/releases/tag/0.19.3)
- The 0.19.3 post states "We are also experimenting with a faster release cycle", says the Acadia compiler "is significantly more advanced than the Elm compiler" so infrastructure is being backported, and frames the goal as "the end-to-end Elm experience" across client, server and database; it also mentions `elm-simple-server` — [Another step towards Elm 1.0](https://elm-lang.org/news/another-step-towards-elm-v1)
- The 0.19.3 post reports that the refactor uncovered a long-known but undiagnosed bug in dealiasing nested extensible records — [Another step towards Elm 1.0](https://elm-lang.org/news/another-step-towards-elm-v1)
- 0.19.4 was published 2026-12-03: improved type inference around records, better record-mismatch errors, and the 850k-line test app going "from 2.840 seconds with 0.19.1 to 1.890 seconds with 0.19.4"; Evan says he has "a couple more" techniques to try — [release 0.19.4](https://github.com/elm/compiler/releases/tag/0.19.4)
- 0.19.3 followed a public pre-release cycle on Discourse: planning thread 2026-09-24, pre-release thread about 2026-10-02, "out for real now" thread 2026-10-05 — [planning thread](https://discourse.elm-lang.org/t/help-planning-elm-0-19-3-release/10911), [pre-release thread](https://discourse.elm-lang.org/t/please-try-out-the-pre-release-of-0-19-3/10923), [release thread](https://discourse.elm-lang.org/t/elm-0-19-3-is-out-for-real-now/10926)
- Before the 2026 revival, commit activity on `elm/compiler` was sparse but non-zero: commits by Evan exist from 2025-09 to 2025-12 (e.g. GHC 9.8.2 update on 2025-11-12) — [elm/compiler commits](https://github.com/elm/compiler/commits/master)
- Acadia is described in a secondary summary of a Hacker News story as a language that compiles to SQL, with a public alpha supporting Elm and Haskell; a talk by Evan titled "Dragging SQL into the '90s" was discussed on HN around 2026-12-16 (secondary aggregators only, not verified against primary) — [zeli.app mirror of HN 49342530](https://zeli.app/story/49342530), [zeli.app mirror of HN 50918742](https://zeli.app/story/50918742.md)
- Evan gave a talk "Rethinking our Adoption Strategy" at Lambda Days 2025 (existence verified by thread title and speaker page; content not read) — [Discourse thread 10301](https://discourse.elm-lang.org/t/rethinking-our-adoption-strategy-talk-from-lambda-days/10301), [Lambda Days speaker page](https://www.lambdadays.org/lambdadays2025/evan-czaplicki)
- In January 2024 a Discourse user noted Elm had had "no releases in over four years, including bug fixes" — [Where is Elm going; where is Evan going](https://discourse.elm-lang.org/t/where-is-elm-going-where-is-evan-going/9597)

### Inferences
- Timeline summary: 0.19.0 (2018-08-21) -> 0.19.1 (2019-10-21) -> gap of roughly 6 years 8.5 months -> 0.19.2 (2026-07-06) -> 0.19.3 (2026-10-02) -> 0.19.4 (2026-12-03). The three 2026 releases are about two to three months apart.
- No language-level change has shipped since 0.19.0 in August 2018, over 8 years ago; all four subsequent releases are explicitly "no language changes". Core packages (`elm/core` 1.0.5) have not been re-released.
- 1.0 has no date. The stated plan is infrastructure backports first, then visible features (`equatable`/`hashable`), then 1.0.
- Official silence between 2019 and 2026 was broken mainly through conference talks (Strange Loop 2023, Lambda Days 2025) rather than the news page, which is consistent with critics' "no communication" complaint during that period.

### Gaps
- Exact release dates for 0.17 (commonly given as May 2016) and 0.18 (November 2016) were not verified this session: GitHub shows backfilled 2020-07-14 publish dates for those tags, so they are unusable. Wikipedia or the elm-lang.org posts for those versions should be checked.
- A search summary mentioned a forum thread about profiling "the 0.19.2 compiler" in February 2026, before the July release; I could not confirm it and it may refer to a pre-release or be an error.
- I did not read the 0.19.4 Discourse announcement (if any) or confirm whether a blog post accompanied it; only the GitHub release note was read.
- Content of the Lambda Days 2025 and December 2026 talks was not obtained.

## 3. Notable community conflicts (0.19 kernel restriction, moderation and thread locking, Luke Plant 2020, "The Hard Parts of Open Source")

### Takeaway
The defining conflict is the 0.19 (August 2018) restriction of kernel (native JS) code and custom operators to core-team organisations, which broke existing apps and was felt by critics to be poorly announced and unevenly applied. Luke Plant's April 2020 essay is the canonical critique; Evan's September 2018 Strange Loop talk is the canonical counter-perspective on what constant criticism costs a maintainer. Both sides' accounts are partial and Plant himself admits fault in his own conduct.

### Cited Findings
- Kasey Speakman's "Elm 0.19 Broke Us" argued that removal of native modules was not mentioned in the 0.19 release notes and that native modules still exist but are reserved for a few contributors (opinion; via search summary of the post) — [Elm 0.19 Broke Us](https://dev.to/kspeakman/elm-019-broke-us--khn)
- The core position, as summarised on Discourse, was that native/kernel code was never intended for package authors; the rename from "native" to "kernel" was proposed on elm-dev in 2017 and endorsed by Richard Feldman, who had long advised using ports (search summary) — [Reframing "native" code as "kernel" code](https://groups.google.com/g/elm-dev/c/bAHD_8PbgKE), [Native Code in 0.19](https://discourse.elm-lang.org/t/native-code-in-0-19/826)
- Luke Plant, "Why I'm leaving Elm", published 2020-04-04. Main claims (all his opinion/account): the kernel restriction is "crippleware"; treating existing projects "as collateral damage is unacceptable"; allowing only core organisations to use kernel code and custom operators is "favouritism and unfairness"; leadership is "extremely aggressive and authoritarian" while "almost always very civil" — [Why I'm leaving Elm](https://lukeplant.me.uk/blog/posts/why-im-leaving-elm/)
- Plant's moderation claims: in his first week a post describing a native-module workaround was deleted and he was blocked for a week; a core developer closed an Intl-wrapper thread with "This thread is getting long and fractious"; he says he was told he would be "persona non grata" if he patched the compiler; he cites an anonymous commenter who used a throwaway to avoid being banned (one-sided account) — [Why I'm leaving Elm](https://lukeplant.me.uk/blog/posts/why-im-leaving-elm/)
- Plant's own admissions: "I messed up majorly in my interactions with the Elm core team"; of a private email exchange with Richard Feldman he writes "looking back at my email I'm ashamed"; he concedes the blog post itself may be a mistake — [Why I'm leaving Elm](https://lukeplant.me.uk/blog/posts/why-im-leaving-elm/)
- Plant's post records that Richard Feldman apologised for earlier, more strongly worded comments on a GitHub issue and revised them, though Plant says the intent stayed the same — [Why I'm leaving Elm](https://lukeplant.me.uk/blog/posts/why-im-leaving-elm/)
- Discourse aftermath thread (opened 2020-04-16 by ChristophP). Defending the restriction: rupert, "I really appreciate that kernel code is off limits to package and applications developers", and he attributed criticism to a "small but vocal group". Against: KasMA1990 called it "a clear version of an 'unfair' restriction" since "the core team can utilize it, but the rest of us can't", and said people "have been burnt" with "no place to talk about healing"; gigobyte called the "just fork" answer "absurd and technically incorrect" — [Discourse thread 5558](https://discourse.elm-lang.org/t/afterthoughts-around-about-kernel-code-and-custom-operators-complaints/5558)
- In the same thread rupert reported (secondhand) that Evan had tweeted the episode made him feel like quitting; user dmy asked a critic to respect Evan's wishes not to use the "elm" name for forks or publish patched code to the package server — [Discourse thread 5558](https://discourse.elm-lang.org/t/afterthoughts-around-about-kernel-code-and-custom-operators-complaints/5558)
- A separate Discourse thread, "Why I'm Stepping Away from Elm" (2020, different author), includes a participant warning that the same "Why I'm Leaving Elm" conflict would recur unless people feel heard (search summary) — [Discourse thread 5587](https://discourse.elm-lang.org/t/why-im-stepping-away-from-elm/5587)
- Evan Czaplicki, "The Hard Parts of Open Source", Strange Loop, September 2018. As summarised by without.boats, it identifies three harmful patterns: "Why don't you just..." (obvious-seeming fixes implying maintainers overlooked them), "On whose authority?" (undermining leadership, imputing motives), and "All discussion is constructive" (ignoring the costs of discussion); it ends by sketching a discussion platform designed to steer conversations — [Strange Loop talk page](https://thestrangeloop.com/2018/the-hard-parts-of-open-source.html), [without.boats response](https://without.boats/blog/the-hard-part-of-open-source/)
- without.boats (2018-10-16) praised the talk but criticised its ending as a retreat from ethics into technical problem-solving, arguing maintainers should deliberately cultivate an "open source ethos" — [The hard parts of talking about open source](https://without.boats/blog/the-hard-part-of-open-source/)
- Plant turns the talk's vocabulary back on the core team: he says they use "You must just" in the same way the talk criticises "Why don't you just" (opinion) — [Why I'm leaving Elm](https://lukeplant.me.uk/blog/posts/why-im-leaving-elm/)
- Hacker News, July 2026: Aurornis said 0.19 "broke a lot of apps" and that leadership "dug their heels in"; zoul alleged users were gaslit on official channels; chuckadams said the native-module restriction "pretty well marked the end of Elm" (opinions, six to eight years after the event) — [HN item 48803364](https://hn.svelte.dev/item/48803364)
- Discourse auto-closes threads after inactivity (e.g. the 0.19.3 planning thread auto-closed 2026-10-09, the Zokka thread closed 2024-02-02), which is a platform setting distinct from moderator locking — [Help planning 0.19.3](https://discourse.elm-lang.org/t/help-planning-elm-0-19-3-release/10911), [Zokka thread](https://discourse.elm-lang.org/t/zokka-bug-fixes-for-the-elm-compiler-and-core-packages/9565)

### Inferences
- The grievance is less the technical restriction than its process: no advance deprecation path that critics considered adequate, an exemption for insiders, and no venue for appeal. That pattern (decision, then closed discussion) is what turned a design choice into a governance complaint.
- The two canonical texts talk past each other: Evan's talk describes the emotional cost of entitled criticism; Plant describes the cost of having no legitimate channel for criticism. Both can be true.
- The fact that the 0.19 conflict still dominates a 350-point HN thread in July 2026 suggests reputational damage that the 2026 releases have not yet repaired.
- Some "silencing" complaints may conflate Discourse auto-close with deliberate locking; Plant's specific examples (deleted post, one-week block, thread closed as "fractious") are explicit moderator actions by his account.

### Gaps
- No official core-team response to Plant's essay was found. The talk predates the essay by 18 months, so it is a counter-perspective, not a reply.
- Evan's tweet about feeling like quitting is secondhand (via a forum user); the original was not located.
- Moderation complaints specific to Reddit r/elm and the Elm Slack were not sourced; I found only Discourse-related accounts.
- I did not read Speakman's post or the "Why I'm Stepping Away" thread in full; both are represented by search summaries.
- I could not verify the "why don't you just" framing against the talk video itself, only against without.boats' summary and Plant's reference.

## 4. Is Elm perceived as "dead", "finished/stable", or "on hiatus"? Recurring "Is Elm dead?" discussions

### Takeaway
The question recurred steadily from 2022 to 2026 with a stable split: critics said "unmaintained", defenders said "stable/finished". The July 2026 release reframed it: even critics on HN now say the project was dead but has been "resurrected", while disputing whether a ~7-year silence can retroactively be called stability.

### Cited Findings
- 2022-12-22, Discourse, "Request: Elm 0.19.2: any update to help adoption to prove that Elm is not dead?" (greglearns): companies see a three-year-old release and call the language "possibly dead"; he asked for even a token release — [Discourse thread 8843](https://discourse.elm-lang.org/t/request-elm-0-19-2-any-update-to-help-adoption-to-prove-that-elm-is-not-dead/8843)
- Same thread, "stable" side: cbrake said Elm is "done pretty well"; rgrempel proposed simply declaring 1.0 given Elm's "de facto maturity"; marciofrayze opposed a "dummy release". "Unmaintained" side: Maldus512 said stale issues and missing packages are a real problem and pointed to Gren; kanishka cited compiler space leaks and out-of-memory failures in CI and hoped a fork "sticks" — [Discourse thread 8843](https://discourse.elm-lang.org/t/request-elm-0-19-2-any-update-to-help-adoption-to-prove-that-elm-is-not-dead/8843)
- 2023-04-10: Simon Willison linked Culture Amp's write-up "How we retired Elm at Culture Amp" (existence via search listing; content not read) — [simonwillison.net](https://simonwillison.net/2023/Apr/10/how-we-retired-elm-at-culture-amp/)
- 2023-10: reaction to Evan's Strange Loop talk included KasMA1990 asking what the goal is "if Elm may as well be done as it is", and curiousme arguing "The focus on beginners repels investment" — [Discourse thread 9376](https://discourse.elm-lang.org/t/the-economics-of-programming-languages-by-evan-czaplicki-strange-loop-2023/9376)
- 2024-01-19: "Where is Elm going; where is Evan going" (GordonBGood) proposed a general-purpose Elm; wolfadex replied that Evan "isn't working on a separate language but on Elm itself"; others recommended Roc and Gren — [Discourse thread 9597](https://discourse.elm-lang.org/t/where-is-elm-going-where-is-evan-going/9597)
- 2026-07, Hacker News on "Road to Elm 1.0": hobofan called "stable not dead" "largely cope for being stuck with an unmaintained language" and said "The project was dead" but is now "resurrected"; crote: "She's dead, we've grieved, and we've long since moved on"; pseudocomposer: not needing updates for 6 years "is the definition of stability"; dminik replied that stability differs from going 6+ years without updates; auslegung said Elm "works" and frequent breaking changes are "a bug"; G4BB3R: "Not dead" — [HN item 48803364](https://hn.svelte.dev/item/48803364)
- A community site/repo named "is-elm-dead" exists (sylbru), and a Substack essay "Whatever happened to Elm, anyway?" appears in the same search results (existence only; not read) — [relatedrepos listing](https://relatedrepos.com/gh/sylbru/is-elm-dead), [derw.substack.com](https://derw.substack.com/p/whatever-happened-to-elm-anyway)
- Evidence of a live community in late 2026: the Discourse front page shows daily threads through 2026-12-27, an Elm Town podcast episode 91 (October 2026), a new VS Code test explorer (November 2026), and "A complete formal semantics for Elm" (November 2026) — [Elm Discourse latest](https://discourse.elm-lang.org/latest)

### Inferences
- From October 2019 to mid-2026 "on hiatus with the maintainer working privately on something adjacent" was the most accurate description; "finished" was a community rationalisation rather than an official position, since the roadmap always implied more work would come.
- As of December 2026 the accurate label is "actively maintained by one person again, pre-1.0, no language changes yet". Reports that say "last release 2019" are now out of date.
- The dead/stable argument is partly definitional: defenders measure by whether existing apps keep working; critics measure by bug-fix responsiveness, ecosystem growth and hiring risk.

### Gaps
- No quantitative adoption trend (State of JS, npm downloads) was gathered here; that belongs to the ecosystem researcher.
- Reddit r/elm "is Elm dead" threads were not individually sourced; only Discourse and HN are cited.
- The Culture Amp post, the Substack essay and "is-elm-dead" site were not read.

## 5. Forks, successors, and community workarounds, with status in 2026

### Takeaway
Governance frustration produced a spectrum: patch-only workarounds (elm-janitor, Zokka), compatible supersets (Lamdera), self-hosted reimplementations (Guida, Eco), a diverging fork (Gren), and a from-scratch spiritual successor (Roc). In December 2026 Lamdera, Gren and Roc are clearly active; Zokka and Guida look slow; elm-janitor is alive but small.

### Cited Findings
- **Gren**: first release 0.1.0 on 2022-05-30, started as a fork of Elm's compiler and core packages, citing lack of better Web API support and of official support for running outside the browser — [Gren 0.1.0 is released](https://gren-lang.org/news/220530_first_release/)
- Gren governance: "Gren is no longer developed by a single developer, but by a core team" (2024-07-24); a 2024-08-19 post says "Gren began its life as a fork of Elm" and announces language changes that diverge from Elm — [Gren news](https://gren-lang.org/news), [Upcoming language changes](https://gren-lang.org/news/240819_upcoming_language_changes)
- Gren status: news posts for 24W (2024-12-16), 25S (2025-07-21) and "Gren 26.03: Parser improvements" (2026-03-23); compiler tag 0.6.6 on 2026-06-22; last commit 2026-12-19 by Robin Heggelund Hansen; 511 stars (verified this session) — [Gren news](https://gren-lang.org/news), [gren-lang/compiler](https://github.com/gren-lang/compiler)
- **Zokka**: announced 2024-01-05 by yosteden as a community fork whose "main goal is to offer an easy way for the community to take advantage of work on patches to core libraries and compiler", with no language changes; adds custom package repositories and dependency overrides; fixes include tail-call optimisation bugs; deliberately not named after Elm — [Zokka announcement](https://discourse.elm-lang.org/t/zokka-bug-fixes-for-the-elm-compiler-and-core-packages/9565)
- Zokka status: latest release 0.191.0-beta.0 dated 2024-05-30; last commit 2026-04-05; 108 stars (verified this session) — [Zokka-Dev/zokka-compiler](https://github.com/Zokka-Dev/zokka-compiler)
- **elm-janitor**: described by rupert (2022-12) as a maintenance fork of core packages that documents patches for upstream; Zokka can consume its packages. Its `apply-patches` tool released v1.0.0 on 2025-03-11 and v1.1.0 on 2026-03-19 (verified this session) — [Discourse thread 8843](https://discourse.elm-lang.org/t/request-elm-0-19-2-any-update-to-help-adoption-to-prove-that-elm-is-not-dead/8843), [elm-janitor/apply-patches](https://github.com/elm-janitor/apply-patches)
- **Lamdera**: v1.5.0 announced 2026-10-27 by supermario (Mario Rogic); the compiler is "now built on Elm 0.19.3" and apps at 0.19.1-0.19.3 "all build unmodified"; it makes lydell's `elm-safe-virtual-dom` the default (protecting apps from browser-extension DOM interference) and credits a dozen community contributors — [Lamdera v1.5.0](https://discourse.elm-lang.org/t/lamdera-v1-5-0-elm-0-19-3-faster-wire-safer-virtual-dom-and-tonnes-more/10952)
- Lamdera status: last commit to `lamdera/compiler` 2026-12-25 (verified this session) — [lamdera/compiler](https://github.com/lamdera/compiler)
- **Guida** (Elm compiler rewritten in Elm): tags v1.0.0-alpha, -beta, -beta.2; last commit 2026-06-02; 78 stars (verified this session) — [guida-lang/compiler](https://github.com/guida-lang/compiler)
- **Eco** (native-code Elm compiler built from the Guida codebase): announced on Discourse, with "Eco 0.2.0 released" on 2026-11-11 — [Eco announcement](https://discourse.elm-lang.org/t/eco-compile-elm-to-native-code/10788), [Eco 0.2.0](https://discourse.elm-lang.org/t/eco-0-2-0-released/11067)
- **Roc** (Richard Feldman): first numbered release 0.1.0 on 2026-11-30 after RC1 (2026-11-21) and RC2 (2026-11-25); 6,395 stars; commits on 2026-12-29 (verified this session). Secondary coverage says Feldman began Roc in 2018 as an Elm-inspired language for wider use, and that commenters find it now resembles Rust more than Elm — [roc-lang/roc releases](https://github.com/roc-lang/roc/releases), [zeli.app summary](https://zeli.app/story/50698834)
- Other downstream projects named on HN in July 2026: Sky (Elm syntax compiling to Go), Foldkit (TypeScript), Gleam + Lustre recommended as an alternative; bbkane counted "at least 6" forks. A Rust reimplementation "Alm" also has GitHub releases — [HN item 48803364](https://hn.svelte.dev/item/48803364), [boxed/Alm releases](https://github.com/boxed/Alm/releases)
- A February 2025 r/elm thread lists Zokka, Guida, elm-janitor and Lamdera as the known forks (search summary) — [r/elm mirror](https://reddit.birdcat.cafe/r/elm/comments/1iutxel/any_popular_elm_forks)
- Community objection to Gren as a replacement: rupert said it is not backwards compatible; dta described it as Elm with some bug fixes and features removed (2022-12, opinions) — [Discourse thread 8843](https://discourse.elm-lang.org/t/request-elm-0-19-2-any-update-to-help-adoption-to-prove-that-elm-is-not-dead/8843)

### Inferences
- Motivation map: elm-janitor and Zokka exist because upstream would not merge fixes; Lamdera because upstream would not do full-stack; Gren because upstream would not broaden platform support or share control; Guida/Eco to remove dependence on a single Haskell codebase and maintainer; Roc because its author wanted Elm's ergonomics beyond the browser under different leadership.
- Lamdera rebasing onto 0.19.3 within about three weeks of its release suggests the compatible-superset forks will track upstream rather than be displaced by it; the patch-only forks (Zokka) have the most to lose if upstream starts fixing bugs, and Zokka's activity has in fact tailed off.
- Lamdera shipping `elm-safe-virtual-dom` by default while upstream has not is a current, concrete example of the "community fixes live in forks, not upstream" pattern.
- Gren's move to a named core team in 2024 is a direct governance contrast with Elm.

### Gaps
- Robin Heggelund Hansen's own stated reasons for leaving Elm's core contributor circle were not sourced beyond Gren's first-release post.
- Whether any Zokka or elm-janitor fixes were upstreamed into 0.19.2-0.19.4 is unknown; 33 compiler issues were closed in 2026 but I did not map them to fork patches.
- Roc's governance model (BDFL, foundation, RFCs) was not found in the sources fetched.
- Lamdera's licensing/open-source status and Guida's maintainers were not confirmed.
- I found no project named "elm-community patches" as a distinct effort beyond elm-janitor; elm-community as a package organisation was not researched.

## 6. Comparisons with other languages' governance (Rust RFCs, PureScript, Gleam, etc.)

### Takeaway
Explicit, well-sourced comparisons are thinner than expected. The comparison critics actually make is structural (Elm has no meta-process or contribution path; other projects do), and the most concrete contrasts are with Elm's own descendants (Gren's core team, Zokka's community patches) and with Gleam as the recommended alternative.

### Cited Findings
- Luke Plant's central governance complaint is the absence of any process for changing the process, which he contrasts implicitly with projects that have one: "A bad process is fixable if there is meta-process, but there is none in Elm" (as quoted on Discourse) — [Discourse thread 5558](https://discourse.elm-lang.org/t/afterthoughts-around-about-kernel-code-and-custom-operators-complaints/5558)
- without.boats, a writer prominent in the Rust community, responded to Evan's talk in October 2018 by arguing for a deliberately cultivated "open source ethos" rather than a technical fix; the post itself does not mention Rust or RFCs — [without.boats](https://without.boats/blog/the-hard-part-of-open-source/)
- On HN in July 2026 bbkane recommended Gleam with Lustre as the place to go for Elm-style development, in the same comment that criticised Elm's leadership as "just Evan" — [HN item 48803364](https://hn.svelte.dev/item/48803364)
- Gren explicitly moved from one developer to "a core team" in July 2024 — [Gren news](https://gren-lang.org/news)
- Discourse users proposed alternative governance for Elm: an industry group with funding (kanishka, rupert, December 2022) and a neutral home at the Linux Foundation (novid, October 2023), to which rupert replied that this would probably require a hard fork — [Discourse thread 8843](https://discourse.elm-lang.org/t/request-elm-0-19-2-any-update-to-help-adoption-to-prove-that-elm-is-not-dead/8843), [Discourse thread 9376](https://discourse.elm-lang.org/t/the-economics-of-programming-languages-by-evan-czaplicki-strange-loop-2023/9376)
- Elm's own stated rationale for not operating like schedule-driven projects: languages "live for decades, and there are no take-backs on mistakes", and unplanned exploratory work (the error-message project) produced Elm's best-known feature — [elm/projects roadmap.md](https://github.com/elm/projects/blob/master/roadmap.md)
- Defenders on HN frame slow, non-breaking evolution as a virtue relative to faster-moving ecosystems: frequent breaking changes are "a bug" (auslegung) — [HN item 48803364](https://hn.svelte.dev/item/48803364)

### Inferences
- The defensible comparative claim is: Rust-style RFCs, PureScript's committee stewardship after its creator stepped back, and Gleam's public sponsorship model all provide a visible path from "user with a problem" to "change in the language"; Elm provides none in writing. This is an inference from Elm's documented lack of process, not something I found argued in a single authoritative source.
- The trade-off defenders point to is real and visible in the artefact: Elm's coherence, error messages and no-breaking-change record from 2019 to 2026 are consistent with single-designer control.
- Elm's 2026 funding approach (a commercial sibling product, Acadia, as "the Patreon for Elm") differs from the sponsorship or foundation models used elsewhere and concentrates rather than distributes control.

### Gaps
- I found no source directly comparing Elm with PureScript's governance, and none comparing it point by point with Rust's RFC process; treat those comparisons as the report writer's inference unless another researcher has sources.
- Gleam's governance and funding model was not researched here.
- The identity and Rust role of the without.boats author is not stated on the page fetched.
