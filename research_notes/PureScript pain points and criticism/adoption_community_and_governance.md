# PureScript pain points: adoption, community, governance, momentum and production experience

Research date: 2026-12-29. Every account below is dated; "current" means verified against a source dated 2026. Numbers that came from an API were read on 2026-12-29.

Source-quality caveat that applies throughout: most evidence is self-reported forum posts from people who still use PureScript (survivorship bias). I found very few published "why we left" postmortems; absence of postmortems is not evidence that nobody left.

## 1. Which companies used PureScript in production, what did they report, and who migrated away?

### Takeaway
Publicly documented production users are mostly small teams (2-5 developers, 10k-130k LOC) plus a handful of larger ones (Arista/Awake, id3as, CollegeVine, Juspay); their published reports are largely positive. I found no first-party "why we moved off PureScript" postmortem; the documented negative signals are a decision *not* to adopt (Hasura, 2020), one consultancy's claim of porting a Juspay service from PureScript to Haskell (2026, no reason given), and one PoC team expecting no further commitment (Quanterall, 2023).

### Cited Findings

Positive / ongoing use (all self-reported, March 2023 unless stated):
- Arista Networks (ex-Awake Security): "We use PureScript pervasively at Arista Networks", more than 100,000 lines in production — Thomas Honeyman (core team member), 8 Mar 2023 — [PureScript in Industry thread](https://discourse.purescript.org/t/purescript-in-industry/3424)
- id3as: about 100,000 LOC, mostly on the Erlang backend (purerl); "We've had stuff live in production for around 4 years" — srstrong, 8 Mar 2023 — [same thread](https://discourse.purescript.org/t/purescript-in-industry/3424)
- CollegeVine: about 127,000 LOC across 142 bundles, most UI in PureScript with a Rails backend; "these days most people are heavily biased in favor of PureScript even from the start" — fsoikin, 11 Mar 2023 — [same thread](https://discourse.purescript.org/t/purescript-in-industry/3424)
- Panoramic Software (Irvine, CA): 5 PureScript developers, 2 Elm developers being retrained; "all new projects are going to be written in PureScript" — cscalfani, 13 Mar 2023 — [same thread](https://discourse.purescript.org/t/purescript-in-industry/3424)
- Marquette Energy Analytics: 3 developers, about 30,000 LOC frontend with an F# backend — ntwilson, 8 Mar 2023 — [same thread](https://discourse.purescript.org/t/purescript-in-industry/3424)
- Small web shop near Waterloo, Ontario: 3 developers, about 100,000 LOC over 2 production apps; "When used correctly, PureScript is great for complex business logic." — JeevesBond, 20 Mar 2023 — [same thread](https://discourse.purescript.org/t/purescript-in-industry/3424)
- Wiegand-Glas (Germany), 3 developers; Meeshkan ("on and off"); LovelaceAcademy (Cardano/Project Catalyst funded, Halogen); a purerl shop using it for "almost all our production code" (drathier, 18 Sep 2023) — [same thread](https://discourse.purescript.org/t/purescript-in-industry/3424)
- Two unnamed companies, 2020-2023: one ran backend services plus a React frontend, another converted a TypeScript graph editor to PureScript "within two to three weeks"; gradual migration "one React component at a time" was cited as the enabler — Zelenya, 14 Feb 2023 — [PureScript in Production](https://dev.to/zelenya/purescript-in-production-oc8)
- Still hiring in 2026: "Hiring PureScript engineers at Aykua Health (Cambridge, UK, hybrid)", posted 23 Oct 2026 — [PureScript Discourse latest](https://discourse.purescript.org/latest)
- A community-maintained list of companies exists (ajnsit/purescript-companies), referenced by ajnsit on 2 Apr 2023 — [PureScript in Industry thread](https://discourse.purescript.org/t/purescript-in-industry/3424)

Negative / departing signals:
- Hasura (18 Mar 2020) evaluated PureScript, TypeScript, ReasonML and Elm for its console and chose TypeScript. Stated criteria: a language that "works well with the existing JavaScript code", and not wanting to "force developers to learn a new and completely different language". The post calls PureScript's ecosystem "decent". This is a non-adoption decision, not a migration away: the post includes a PureScript setup walkthrough but does not say PureScript shipped in the console — [Hasura blog](https://hasura.io/blog/why-we-chose-typescript-for-hasura-console)
- Juspay: MLabs (a consultancy) wrote on 2 Dec 2026 that it "hand-ported the customer API service from PureScript to Haskell and took it to production" for Juspay. No reason is given, it is one service, and it is a vendor's self-description in a hiring thread, not a Juspay statement — [HN comment 50734460](https://hn.algolia.com/api/v1/items/50734460)
- Quanterall: 2 developers, 8-10k LOC of PoCs; "it seems unlikely that further commitment is expected", for reasons the poster says are unrelated to PureScript — gonz, 8 Mar 2023 — [PureScript in Industry thread](https://discourse.purescript.org/t/purescript-in-industry/3424)
- Hootsuite shortlisted PureScript but judged its learning curve steeper than Elm's and chose TypeScript (as summarised in search results; article not opened) — [Hootsuite engineering](https://medium.com/hootsuite-engineering/thoughts-on-migrating-to-typescript-5e1a04288202)
- Why individuals leave, per former prolific library author Justin Woo (14 Dec 2021): users hit by repeated breaking changes "often choose to stop using PureScript rather than attempt to update their libraries and projects" and "find the effort to keep using PureScript more burdensome than the benefits provided"; he himself gave up "not because of the technical problems, but because of the social ones" — [Justin Woo blog post](https://github.com/justinwoo/my-blog-posts/blob/master/posts/2021-12-14-problems-with-updating-purescript-libraries.md)

### Inferences
- The typical documented PureScript shop is a team of 2-5 with one or two strong advocates. Large-company use (Arista, Juspay) exists but is rare, which matches the survey finding that "not enough usage in industry" is the top worry (section 4).
- Departures appear to be quiet: teams stop posting rather than publish postmortems. The Juspay port suggests at least partial consolidation onto Haskell at one of the largest historical users, but the evidence is thin and second-hand.
- The stated reasons for not adopting (Hasura, Hootsuite) are about adoption cost and JS interop friction, not language quality.

### Gaps
- No primary source found, in this session, for the current status of PureScript at Lumi (Medium article returned HTTP 403), SlamData, CitizenNet/Conde Nast, Restaumatic, IOHK (Plutus/Marlowe playgrounds), Flipkart, Digital Asset, Kaluza or Oy. Do not state that any of these migrated away without a source.
- No published "why we moved off PureScript" postmortem was found despite targeted searches. A search of company engineering blogs by name would be the next step.
- The purescript-companies list was not opened, so I cannot say how current it is.

## 2. Hiring, onboarding, team buy-in and niche-language business risk

### Takeaway
The community's own survey shows the job market is the weakest point: in 2023 only 18% of regular users worked at companies planning to hire PureScript developers. Practitioners describe adoption as something that is "sneaked in" by advocates and then defended in long conversations with employers and clients.

### Cited Findings
- Only 18% of regular users work at companies planning to hire PureScript developers; 25% strongly disagree that qualified applicants can easily find PureScript jobs — State of PureScript 2023, posted 24 May 2023 by mikesol for the core team — [2023 survey results](https://discourse.purescript.org/t/the-state-of-purescript-survey-2023-the-results-are-in/3523)
- Documentation "remains the biggest barrier to entry" for non-users; named gaps were outdated official docs, unclear project setup guidance and unclear tooling status/deprecation plans — [2023 survey results](https://discourse.purescript.org/t/the-state-of-purescript-survey-2023-the-results-are-in/3523)
- Team buy-in: one interviewee's only challenge was "Sneaking it into the company"; others cited "Lack of best practices and guidance for newcomers" and "a limited amount of information available on how to start using PureScript" — Zelenya, 14 Feb 2023 — [PureScript in Production](https://dev.to/zelenya/purescript-in-production-oc8)
- Convincing employers: "Be prepared to long-running-conversations" about why PureScript beats alternatives — klarkc, 4 Aug 2022 — [How is PureScript doing? thread](https://discourse.purescript.org/t/how-is-purescript-doing-want-to-see-if-ml-family-is-doing-well/3096)
- A supporter's own list of niche-language costs: weaker editor support, loss of library maintainers, harder hiring — ntwilson, 28 Jul 2022 — [same thread](https://discourse.purescript.org/t/how-is-purescript-doing-want-to-see-if-ml-family-is-doing-well/3096)
- Training rather than hiring is the reported pattern: Panoramic retrains Elm developers (13 Mar 2023) — [PureScript in Industry thread](https://discourse.purescript.org/t/purescript-in-industry/3424)
- Job postings are rare: one Jobs-category post (Aykua Health, 23 Oct 2026) among the 30 most recently active forum topics — [PureScript Discourse latest](https://discourse.purescript.org/latest)
- PureScript appears as a listed skill in HN "Who wants to be hired?" posts in March, May and September 2026, i.e. on the supply side — [HN comment search](https://hn.algolia.com/api/v1/search?query=%22purescript%22&tags=comment&numericFilters=created_at_i%3E1735689600&hitsPerPage=50)

### Inferences
- The hiring problem is two-sided: few employers hire for it, so few developers invest in it. Teams that succeed hire for general FP aptitude (Haskell, Elm) and train.
- Bus-factor risk sits at the team level (the internal advocate leaving) as much as at the language level.

### Gaps
- No job-board counts (LinkedIn, Indeed) were collected; I have no quantitative job-posting figure.
- No post-2023 survey data on hiring was found; I found no evidence that a State of PureScript survey ran in 2024, 2025 or 2026.
- No first-hand account of a team abandoning PureScript specifically because of hiring was found.

## 3. Governance and momentum

### Takeaway
PureScript is alive but run entirely by a small unpaid core team with no foundation; the compiler has stayed on the 0.15.x line since April 2022 with no 1.0 announced. As of late 2026 the visible energy is in tooling (Registry and Spago 1.0 reached general availability in early 2026) and in a burst of community alternate backends, not in the core language.

### Cited Findings

People and structure:
- Creator Phil Freeman had stepped back by early 2019: "I know that Phil retired from actively developing the language" (Travis Whitton); "Phil's departure hasn't seemed to have much of a negative effect on the community" (dustinwhitney); "the core maintainers are stretched thin"; "No roadmap or guiding principles right now" (chexxor) — chat cross-posted 8 Feb 2019 — [Chatroom Q: Status of PureScript?](https://discourse.purescript.org/t/chatroom-q-status-of-purescript/624)
- In the same 2019 chat, kritzcreek said the change rate "has been slowing down for 2 years or so", attributing it to the language already doing most of what is needed — [same thread](https://discourse.purescript.org/t/chatroom-q-status-of-purescript/624)
- Harry Garrood left the core team on 1 Oct 2021: "the role involves a lot of small, annoying things that eventually add up", it "has felt too much like work to me", and "spending more than 40 hours per week thinking about code is not good for me" — [Stepping down from the PureScript core team](https://discourse.purescript.org/t/stepping-down-from-the-purescript-core-team/2623)
- Jordan Martinez partially stepped down on 26 Jun 2024: "My free time is significantly less due to the stage of life I'm currently in"; he wants to explore "dependently-typed languages like Lean 4" and hopes "someone else" will "step up in my place". His duties had included updating Try PureScript and Pursuit, maintaining core/contrib/node/web libraries and reviewing compiler PRs; he does not plan to update his widely used reference site — [Leaving the Core Team](https://discourse.purescript.org/t/leaving-the-core-team/4003)
- Replies to that post: "if only this job was paid …" (srghma, 4 Oct 2024); "Perhaps we can start some kind of (informal at first) foundation." (harryprayiv, 12 Apr 2025). Thomas Honeyman replied on 15 Apr 2025 that there is no foundation, only an Open Collective that covers infrastructure costs such as servers — [same thread](https://discourse.purescript.org/t/leaving-the-core-team/4003)
- A foundation was floated and declined in 2021: Garrood mentioned a foundation "with enough funding to actually employ people", then said it "is not being considered right now" (29-30 Jun 2021) — [Release prioritisation and cadence](https://discourse.purescript.org/t/release-prioritisation-and-cadence/2443)
- In 2022, 53% of survey respondents chose "Developers/maintainers of the language are not properly supported" as a top concern — [State of PureScript 2022](https://discourse.purescript.org/t/the-state-of-purescript-survey-2022-the-results-are-in/2966)

Release cadence:
- Community complaint, 29 Jun 2021: "I think the main underlying issue here is lack of transparency/predictability" and "I don't think anybody knows when 0.15 might be released" (i-am-the-slime). Maintainer responses: breaking releases are "a lot of work and one I don't want to do too frequently" (Jordan Martinez); there is "a limit to how much time the core/compiler team should spend justifying the decisions" (Garrood); Martinez "got sick of that tedious work" updating libraries after 0.14 — [Release prioritisation and cadence](https://discourse.purescript.org/t/release-prioritisation-and-cadence/2443)
- 0.15.0 shipped 29 Apr 2022 with the ES modules migration; "most code that compiles with PureScript 0.14 does not compile on PureScript 0.15" — [PureScript v0.15.0 Released](https://discourse.purescript.org/t/purescript-v0-15-0-released/2989)
- Current: the compiler is still on 0.15.x. 0.15.17 was announced on the forum on 14 Nov 2026 — [PureScript Discourse latest](https://discourse.purescript.org/latest). The GitHub releases page shows a v0.15.18-4 pre-release dated 29 Dec — [GitHub releases](https://github.com/purescript/purescript/releases). That is about 4 years 8 months on one minor line with no breaking compiler release.
- 0.15.16: Wikipedia gives 15 March 2026; the forum announcement is listed as April 2026 (minor conflict, not resolved) — [Wikipedia](https://en.wikipedia.org/wiki/PureScript); [Discourse announcements](https://discourse.purescript.org/c/announcements/6)
- No 1.0 compiler release or dated plan was found. In 2021 a user asked whether ES modules "will be a blocker for v1.0?" without a recorded answer — [Release prioritisation and cadence](https://discourse.purescript.org/t/release-prioritisation-and-cadence/2443)

Current momentum (2026):
- Registry moved from alpha to general availability and Spago 1.0.0 shipped; announced 22 Jan 2026 by f-f, completed 1 Feb 2026 by Thomas Honeyman, who said they had been "working day and night over the last few weeks". Funding is not mentioned — [Registry and Spago 1.0 Launch](https://discourse.purescript.org/t/registry-and-spago-1-0-launch-its-happening/5005)
- "Core libraries migrated to Spago", 19 Oct 2026 — [PureScript Discourse latest](https://discourse.purescript.org/latest)
- Most-active forum threads in H2 2026 are community alternate backends: Go (82 replies), Rust (36), WebAssembly (28), PHP (21), plus Chez Scheme, WGSL and Elisp — [PureScript Discourse latest](https://discourse.purescript.org/latest)
- A user with the handle ff_ replied to "is anyone still using PureScript?" on 6 Jul 2026: "There are a few of us still at it :)" and that with LLMs "it became very easy to spin up alternate backends for it, so it's very much alive outside of JS as well" — [HN comment 48804455](https://hn.algolia.com/api/v1/items/48804455)
- Foundation debate reopened in 2026 by community members, with no core team reply in the thread: PureScript "relies entirely on the free time and unpaid work of passionate volunteers" (31 Aug 2026); suggested lighter step of "a public roadmap and maintainer-owned working groups" (lucasthomas, 13 Nov 2026) — [Visibility and Approachability of PureScript](https://discourse.purescript.org/t/visibility-and-approachability-of-purescript)
- "Is it dead?" framing persists: a Fediverse post laments that it is "heartbreaking" to see PureScript labelled a "dead" language (as summarised in search results; post not opened, date unknown) — [hollo.social post](https://hollo.social/@hongminhee/019d1b18-0daf-74d2-9fc9-89ba2398cc6a)

### Inferences
- The pattern across 2019, 2021 and 2024 is the same: a key volunteer leaves citing unpaid, tedious maintenance work, and nobody is paid to replace them. The word "burnout" is not used by the people leaving, but the descriptions fit it.
- Long stability on 0.15.x can be read two ways: supporters see a mature, non-breaking compiler; critics see stagnation and a 1.0 that never arrives. Both readings are consistent with the evidence.
- The 2026 backend boom is community-driven and reportedly LLM-assisted; it shows enthusiasm but is not core-team roadmap work, and none of it is an official release.
- Governance has no funded entity, no public roadmap confirmed as current, and no visible decision process for the foundation proposals.

### Gaps
- Dates of 0.13.0 and 0.14.0 were not sourced this session (from memory: May 2019 and February 2021; unverified). Check [GitHub releases](https://github.com/purescript/purescript/releases).
- Current core team membership and size were not verified; the purescript/governance repo was not opened.
- No first-party statement by Phil Freeman about stepping back was found, only third-party remarks.
- Open Collective income figures were not retrieved.
- The purescript/roadmap repository returned no usable content via search; whether a current roadmap exists is unconfirmed.

## 4. Quantitative indicators

### Takeaway
The numbers describe a small, stable niche: about 8.9k GitHub stars after 13 years, roughly 11k npm downloads a week for the compiler, a 660-response community survey at its peak, and no visible presence in the mainstream developer surveys.

### Cited Findings
- purescript/purescript on GitHub, read 29 Dec 2026: 8,943 stars, 578 forks, 313 open issues, 147 watchers, created 30 Sep 2013, last push 29 Dec 2026 — [GitHub API](https://api.github.com/repos/purescript/purescript)
- npm `purescript` downloads, Dec 2025 to Dec 2026: between about 29k and 54k per month (low Dec 2025 at 28,778; peak Mar 2026 at 53,618; 42-49k per month from Jun to Nov 2026); about 11,100 per week over the four weeks to 27 Dec 2026. Monthly sums were computed by a summarising model from daily data, so treat them as approximate — [npm downloads API](https://api.npmjs.org/downloads/range/2025-12-01:2026-12-27/purescript)
- npm `spago` downloads: 353,674 for 29 Dec 2025 to 28 Dec 2026 (about 6,800 per week) — [npm downloads API](https://api.npmjs.org/downloads/point/last-year/spago)
- State of PureScript 2022 (31 Mar 2022): 660 respondents; 26.42% currently use it, 43.6% never used it, 29.98% stopped temporarily or permanently; only 163 said they currently use it; top concerns "Not enough usage in industry" (57%) and maintainers "not properly supported" (53%) — [2022 survey results](https://discourse.purescript.org/t/the-state-of-purescript-survey-2022-the-results-are-in/2966)
- State of PureScript 2023 (24 May 2023): 70% of current developers name "Not enough usage in industry" as their biggest concern, 25 points ahead of the next; 56% of those who stopped cite lack of large companies using it in production, 22 points ahead of the next; 42% of industry users say their company uses it for a large portion of production projects; 97% find it fun, 84% say it leads to significantly fewer bugs. Respondent count not stated in the post — [2023 survey results](https://discourse.purescript.org/t/the-state-of-purescript-survey-2023-the-results-are-in/3523)
- State of JS had a dedicated PureScript page in 2019 — [State of JS 2019](https://2019.stateofjs.com/javascript-flavors/purescript). The 2025 edition (13,002 responses) results pages seen in search list JavaScript and TypeScript tooling and do not show PureScript, Elm or ReScript — [State of JS 2025 usage](https://2025.stateofjs.com/en-US/usage/)
- Hacker News since Jan 2024: only 8 of the first 40 story hits for "purescript" are about PureScript, and none exceeds 2 points; "Ask HN: Who is still using PureScript?" (5 Mar 2024) got 2 points and 1 comment; the Spago 1.0 story (14 Mar 2026) got 1 point — [HN Algolia search](https://hn.algolia.com/api/v1/search?query=purescript&tags=story&numericFilters=created_at_i%3E1704067200&hitsPerPage=40)
- Discourse activity, 29 Dec 2026: about 30 topics active between June and December 2026; the Spago/Registry 1.0 announcement drew 17 likes — [PureScript Discourse latest](https://discourse.purescript.org/latest); [Registry launch thread](https://discourse.purescript.org/t/registry-and-spago-1-0-launch-its-happening/5005)

### Inferences
- npm downloads are inflated by CI, so 11k per week implies an active user base in the low thousands at most. The 2022 survey's 163 self-declared current users is a floor, not an estimate.
- The same top concern ("not enough usage in industry") rose from 57% (2022) to 70% (2023), though the two figures may use different respondent bases.
- PureScript has fallen out of mainstream developer discourse: near-zero HN story traction in 2024-2026 compared with its presence in State of JS in 2019.

### Gaps
- No star-history or commit-frequency time series was collected; only a point-in-time snapshot.
- No multi-year npm trend (pre-2025) was collected, so I cannot say whether downloads are rising or falling over the long run.
- State of JS 2019 percentages for PureScript did not render; the year PureScript was dropped from State of JS was not established.
- Stack Overflow Developer Survey presence for PureScript was not confirmed either way.
- Registry package count, Discord member count, r/purescript subscriber count and job-posting counts were not retrieved.
- No State of PureScript survey after 2023 was found.

## 5. Community culture and positioning

### Takeaway
The recurring positioning complaint is that PureScript has no marketing and reads as an "ivory tower" to JS/TS developers, while TypeScript took the mainstream slot it and Elm once competed for. In 2026 the unfavourable comparison is still to Elm's website and onboarding, and the stated cause is volunteer time, not intent.

### Cited Findings
- "Its main competition back in the day was Elm, but Typescript has now taken over." — throwaway81523, HN, 3 Jun 2026; the same user on 11 Jun 2026: "I did like what I saw of Purescript but it never caught on." — [HN comment search](https://hn.algolia.com/api/v1/search?query=%22purescript%22&tags=comment&numericFilters=created_at_i%3E1735689600&hitsPerPage=50)
- "There was a time for CoffeeScript, PureScript, Elm, Ruby and whatever else you can think of." — pjmlp, HN, 23 Aug 2026 — [same search](https://hn.algolia.com/api/v1/search?query=%22purescript%22&tags=comment&numericFilters=created_at_i%3E1735689600&hitsPerPage=50)
- A community member worries PureScript is seen as an "ivory tower" by JS/TS and OOP developers and wants to explain it "without overwhelming beginners with category theory jargon" (21 Jun 2026) — [Visibility and Approachability of PureScript](https://discourse.purescript.org/t/visibility-and-approachability-of-purescript)
- An evaluator says Elm "has been exceedingly successful making itself visible and inviting" and asks what PureScript can learn from its website (dogweather, 31 Aug 2026); reply: "We could definitely market it better" — [same thread](https://discourse.purescript.org/t/visibility-and-approachability-of-purescript)
- Hasura's 2020 comparison shows the pitch problem against TypeScript: gradual adoption, built-in editor support and no need to learn "a new and completely different language" outweighed PureScript's "sound and robust type system" — [Hasura blog](https://hasura.io/blog/why-we-chose-typescript-for-hasura-console)
- Supporters concede the gap: editor integration "may never match TypeScript's" (JeevesBond, 2 Aug 2022, paraphrased) — [How is PureScript doing? thread](https://discourse.purescript.org/t/how-is-purescript-doing-want-to-see-if-ml-family-is-doing-well/3096)
- Social friction inside the community: Justin Woo (14 Dec 2021) accused library authors of unnecessary breaking changes to "encourage correctness" and of living "in some kind of delusional world"; he left over "social" problems — [Justin Woo blog post](https://github.com/justinwoo/my-blog-posts/blob/master/posts/2021-12-14-problems-with-updating-purescript-libraries.md)
- Inclusion: 13% of 2022 respondents felt being part of an underrepresented or marginalized group made participation difficult at times or often — [2022 survey results](https://discourse.purescript.org/t/the-state-of-purescript-survey-2022-the-results-are-in/2966)
- Forum hygiene signal: "Why are we suddenly being overrun with bot accounts that post nonsense?" (thread active 18 Nov 2026); a new moderator was appointed 11 Nov 2026 — [PureScript Discourse latest](https://discourse.purescript.org/latest)
- Positive counterpoints from 2026: "PureScript is truly underrated as a language and as a gateway to the entire JS ecosystem!" (haskman, 9 Apr 2026); "I tried switching to Gren for a while, but I've ended up with PureScript and have been very happy with it so far." (10 Dec 2026) — [HN comment search](https://hn.algolia.com/api/v1/search?query=%22purescript%22&tags=comment&numericFilters=created_at_i%3E1735689600&hitsPerPage=50)

### Inferences
- PureScript's original pitch (types for JavaScript) was absorbed by TypeScript; its remaining pitch (Haskell-grade types, row polymorphism, strictness) appeals mainly to people who already know Haskell.
- Elm is repeatedly cited as better at onboarding, while PureScript is cited as more capable: positioning problem, not capability problem.
- The 2026 shift toward non-JS backends suggests part of the community is repositioning PureScript as a portable strict Haskell-like language instead of a JS alternative.

### Gaps
- I found no sourced, specific accusations of elitism beyond the "ivory tower" worry and Woo's post; r/purescript, r/haskell and Lobsters threads were not searched.
- No direct comparison threads with Gleam, Roc, ReScript, Effect-TS or fp-ts were retrieved; claims that Effect-TS/fp-ts eroded PureScript's value proposition are unsourced here.
- The 2026 thread on visibility had no core team reply, so the maintainers' position on marketing is unknown.

## 6. What critics and supporters conclude about when PureScript is a good choice (2025-2026)

### Takeaway
Supporters say it works well for small FP-experienced teams building complex frontends or business logic who can train their own people and absorb ecosystem gaps. Critics say it "never caught on", that TypeScript won, and that industry adoption and hiring make it a hard sell for anyone else.

### Cited Findings
Supporters:
- Users report high satisfaction: 97% find it fun, 97% see a real benefit over other languages, 84% report significantly fewer bugs, 75% say they are more productive (2023) — [2023 survey results](https://discourse.purescript.org/t/the-state-of-purescript-survey-2023-the-results-are-in/3523)
- "great for complex business logic" when used correctly (JeevesBond, 20 Mar 2023) — [PureScript in Industry thread](https://discourse.purescript.org/t/purescript-in-industry/3424)
- Tooling improved: "I find the tooling extremely good now." (naglalakk, 24 Oct 2023); Registry and Spago reached 1.0 in early 2026 — [2023 survey results](https://discourse.purescript.org/t/the-state-of-purescript-survey-2023-the-results-are-in/3523); [Registry launch](https://discourse.purescript.org/t/registry-and-spago-1-0-launch-its-happening/5005)
- Recommended as a more approachable Haskell: "If you're looking for something approaching Haskell's expressiveness but with fewer of these issues, check out PureScript." (the-grump, HN, 21 May 2026) — [HN comment search](https://hn.algolia.com/api/v1/search?query=%22purescript%22&tags=comment&numericFilters=created_at_i%3E1735689600&hitsPerPage=50)
- "These FP languages aren't going away anytime soon." (ntwilson, 28 Jul 2022) — [How is PureScript doing? thread](https://discourse.purescript.org/t/how-is-purescript-doing-want-to-see-if-ml-family-is-doing-well/3096)
- Still chosen for new work in 2026: Aykua Health hiring (Oct 2026); TeamTavern full-stack PureScript site (Oct 2026) — [PureScript Discourse latest](https://discourse.purescript.org/latest)

Critics and cautions:
- "it never caught on" and "Typescript has now taken over" (HN, June 2026) — [HN comment search](https://hn.algolia.com/api/v1/search?query=%22purescript%22&tags=comment&numericFilters=created_at_i%3E1735689600&hitsPerPage=50)
- Even among users, the top worry is industry adoption (70%, 2023) and few employers hire for it (18%) — [2023 survey results](https://discourse.purescript.org/t/the-state-of-purescript-survey-2023-the-results-are-in/3523)
- Backend libraries are "a bit lacking" and "less established", so expect to write FFI (ntwilson and monoidmusician, 28 Jul 2022) — [How is PureScript doing? thread](https://discourse.purescript.org/t/how-is-purescript-doing-want-to-see-if-ml-family-is-doing-well/3096)
- Teams should expect to build their own templates and shared infrastructure; edge cases "blow up from time to time" (Zelenya, Feb 2023) — [PureScript in Production](https://dev.to/zelenya/purescript-in-production-oc8)
- For existing JS codebases needing gradual migration and low retraining cost, TypeScript wins (Hasura, Mar 2020) — [Hasura blog](https://hasura.io/blog/why-we-chose-typescript-for-hasura-console)

### Inferences
- Good fit (2026): a small team with existing Haskell/Elm experience, a long-lived product with complex domain logic, willingness to train hires, and tolerance for a volunteer-run toolchain with no funded maintainer.
- Poor fit: organisations that need to hire at scale, need vendor-style support or a predictable roadmap, have a large existing JS/TS codebase, or need a deep library ecosystem on the backend.
- The risk has shifted since 2021: breaking-change churn is no longer the main complaint (0.15.x has been stable since 2022); maintainer capacity and the absence of funding are.

### Gaps
- No 2025-2026 long-form "PureScript in 2026: should you use it?" article from either side was found; conclusions are assembled from forum and HN comments.
- No source in this session ties AI coding assistants to PureScript adoption beyond one user's "hunch" and the claim that LLMs made alternate backends easy to build.
