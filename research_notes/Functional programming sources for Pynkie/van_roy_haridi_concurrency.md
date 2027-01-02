# Van Roy and Haridi, CTM (2003): concurrency, state and failure notes for Pynkie

Source: *Concepts, Techniques, and Models of Computer Programming*, draft dated 5 June 2003, extracted text. Page locators are the PDF page markers in that text.

Read: preface (p27-40, teaching and approach); ch1 sections on concurrency to atomicity (p59-66); ch4 streams, threads, concurrent composition, time, limits of declarative programming, exceptions (p280-325, p352-379, skimming Haskell); ch5 ports, port objects, protocols, design method, Erlang (p396-453); ch6 state, system building, design in the large, limits (p456-470, p476-477, p496-508, p527-529); ch8 approaches, locks, tuple spaces, monitors, start of transactions (p620-657, in parts); 11.8 partial failure (p787-795); appendix D (p888-895).

Skipped: declarative model, abstract types and laziness (another note covers them); most of the lift example's code; case studies in 6.8; 6.5-6.6; ch7, 9, 10, 12, 13; the rest of ch11. Diagrams were not seen. No code was run.

Claims marked "(memory)" are unverified. "Not in the ADRs" means a grep and partial read of `docs/adr` found nothing, not that every ADR was read.

## 1. Concurrency that cannot change the answer

- With single-assignment variables and threads only, putting any part of a program in a thread does not change its result; it only lets output appear incrementally. There are no races (p280-281, p290-292).
- This property is lost as soon as an operation can choose whether to wait, or wait on whichever of two things comes first (p286, p363-365, p446-449). Exceptions also expose it, since which binding fails depends on scheduling (p375-376).
- A fixed-shape stream network is still deterministic. Two independent clients of one server cannot be written in it; that needs a port or a merge (p363-364, p446-450).

### For Pynkie
- Name the deterministic subset in the library and docs. Parallel `all` and parallel map that return results in input order, plus one-producer pipelines, give the same values as the sequential program. `race`, merge, queues and shared state do not (ADR 0006, ADR 0010).
- Failure is where determinism leaks: two parallel steps can both fail. Specify which failure case comes out. One way that keeps speed: run all, and on a failure cancel only the later-listed tasks, wait for the earlier ones, and report the first in input order. A separate "fail fast" form can state that it is timing-dependent (ADR 0006, ADR 0014 for crashes).

## 2. The least expressive model per component

- Rule: write each component in the least expressive model in which it stays natural (p366). The approaches rank roughly sequential, deterministic concurrency, message passing, shared state (p624-628); message passing and shared cells can express each other but suit different programs (p626-627).
- A weak component can be plugged into a stronger setting through one adapter: a serializer makes a sequential component safe for concurrent callers (p368-369).
- Threads do not compose safely with state by default: interleavings grow exponentially (p620). Two remedies: one thread owning the state and reading messages, or coarse atomic actions (p621-622).

### For Pynkie
- The library can follow this ladder in its module names and docs order: `all`, streams, `race`, queue and actor, `Ref`, transactions. Each step up is one new type (ADR 0029 names none of these yet).
- A serializer is a small first-party function, `(request -> Effect<reply>) -> Effect<request -> Effect<reply>>`. It turns any service implementation into a concurrency-safe one, including fakes (ADR 0014, ADR 0038).

## 3. Dataflow variables and streams

- A write-once variable is a channel carrying one message to any number of readers; readers block until it is bound (p380-381). The book builds joins, barriers, order-preserving queues and locks from it (p324-325, p629-630, p642-643).
- A stream is a list with an unbound tail; producers and consumers are recursive functions, and extra readers cost nothing in code (p304-306).
- Flow control is a design decision, not a detail: eager producers pile up memory, pure demand loses throughput, a bounded buffer sits between, and the two extremes are buffer size infinite and zero (p309-312). Tuning priorities to fix it is fragile (p312-313).
- A stream object is a state machine: input message plus state gives output plus next state (p313-314).

### For Pynkie
- Provide a write-once cell (`Deferred` or similar) as the primitive under join, queues and reply channels (ADR 0006).
- `List` is an array (ADR 0021), so the book's list-as-stream does not carry over. `Stream` needs its own type, a library over `Effect` and `loop` (ADR 0022); it should be pull-based with an explicit buffer size, so that nothing is unbounded by accident.
- A stream step that fails or needs a service must carry both in its type: `Stream<a, failures, services>`, value first as ADR 0010 requires.
- Buffers and stages are long-lived tasks; tie their lifetime to the consumer's scope so that stopping early releases the producer (ADR 0006).

## 4. Tasks: joining, fairness, cancellation

- Waiting for n threads is easy when n is fixed (p324-325). When children spawn children, the book needs a counting protocol that is correct only under an assumption about send ordering that distribution breaks (p433-435).
- The model assumes fair, preemptive scheduling: a ready thread eventually runs (p286, p300-302).
- A scheduler that preempts by counting steps is deterministic and repeatable; a timer is not (p300).

### For Pynkie
- The scoped child tasks of ADR 0006 remove the termination-detection problem. A task meant to outlive its caller can be forked into a longer-lived scope that is passed in as a service.
- Fairness is not automatic on JavaScript, where nothing preempts running code (memory). The effect runtime can yield after a fixed number of steps, using the driver that ADR 0013 already has. `scheduler.yield` is not Baseline (`research_notes/Current JavaScript for Pynkie design/verification.md`, row 21), so it needs a fallback. A long pure call cannot be interrupted this way; a worker-backed `Effect` for heavy pure work solves that later.
- A test runtime with a counting or seeded scheduler would make interleaving bugs reproducible and shrinkable (ADR 0025, ADR 0038).
- "Stopped only between steps" (ADR 0006) means one long foreign call delays cancellation. A foreign clause that hands the call an `AbortSignal`, and a way for a JavaScript caller to pass one to `run`, would close this (ADR 0028, ADR 0019; not in the ADRs). A foreign call that ignores the signal can still only be abandoned, not stopped (memory).
- The types of fork and join are not specified: a task handle needs its failure cases in its type so that `join` adds them, and the child's services must be required at the fork. Worth running through the row checker (ADR 0006).

## 5. Message passing

- A port is an asynchronous FIFO channel with many senders; order is kept per sender, not across senders (p397-398).
- A port object is one thread folding `(message, state) -> state`. Its operations run one at a time, so an invariant can be proved by induction (p401-404).
- A reply channel travels inside the request (p405-406). Waiting for a reply inside a handler deadlocks when the server calls back; the fixes are to wait in a new task or to pass a continuation (p407-410).
- Erlang adds selective receive with a timeout over a mailbox, and links that turn a peer's death into a message (p437-445).
- Design method: specification, list of concurrent activities, message protocols, state diagram per component (p415-416).

### For Pynkie
- An actor is a small library: an initial state and `(state, message) -> Effect<state>`, with messages as a sum type so that every case is handled (ADR 0003). A `call` helper that creates the reply cell and a `send` helper make the two protocols visible; document the callback deadlock beside `call`.
- A supervisor is a library over the `Crashed(report)` observation at the task boundary (ADR 0014), which is Erlang's link in typed form. Restarting from the initial state is safe when the state is the fold's argument, not a shared `Ref`.
- Selective receive can be a queue operation that takes a function returning `Option`.

## 6. Explicit state: when to add it

- The reason to add state is modularity. Adding a call counter or a memo table to a component without state changes the signature of every function on the path; with an encapsulated cell nothing outside changes (p357-361). Threading state through accumulators works but is slow to write and change (p358-362).
- A preprocessor that hides the threading only rebuilds state inefficiently (p362).
- A stateful implementation can behave as a pure one when the cell never escapes (p468).
- Keep state in a few chosen components, behind an invariant (p462-463). The interface should not depend on whether the implementation is stateful (p503-504).
- Cells add identity: two cells with equal contents are different, and aliases see each other's writes (p469-470).
- Forms of state in order of power: none, single assignment, single assignment with "is it bound yet", multiple assignment (p893-894).

### For Pynkie
- The book's last principle conflicts with ADR 0002 and 0006: in Pynkie a function that gains a `Ref` becomes an `Effect` and its callers change. The cost falls on instrumentation, memoising and local algorithms, and each has a route that keeps purity:
  - instrumentation: `dbg` and tracepoints already do it without changing types (ADR 0014); call counts can be a tracepoint feature;
  - memoising: a library `memo` that is observationally pure, implemented with a trust marker (ADR 0005, ADR 0021). Whether a generic higher-order foreign function can carry the marker is unchecked; its cache needs a stated bound and key equality;
  - local mutation: library builders and fast replacements (ADR 0021) cover the reverse-with-a-cell case; if they fall short, a scoped builder that cannot escape is the next step.
- `Ref` is the primitive ADR 0038 says is missing for fakes that remember. Specify it: creation is an `Effect`, equality is identity if `Eq` is given at all, and `Ref.update(ref, pureFunction)` is one atomic step.
- A read followed by a write in two `<-` steps can interleave (p65-66). Offer `update` and `modify` first in the docs, and consider a diagnostic for get-then-set on one `Ref` (ADR 0007).

## 7. Shared-state concurrency

- A single atomic exchange is enough for a correct concurrent stack; two cell operations are not (p628-629, p636).
- A lock must release when its body raises (p642). Monitor waits must re-check their condition in a loop, because another thread can run between wake-up and entry (p645-647). The book says dataflow is usually simpler than monitors (p648).
- Transactions give all-or-nothing updates across several cells; naive locking deadlocks when two take locks in opposite order (p655-657).
- A tuple space lets readers and writers stay unknown to each other, and taking a tuple is itself mutual exclusion (p637-640).

### For Pynkie
- Ship bounded queues, semaphores and `withLock` built on scoped cleanup, so that no user writes a wait loop; cancellation and crashes must release them (ADR 0006, ADR 0014).
- A crash between two related updates leaves shared state half written, and the parent carries on (ADR 0014). Holding related values in one `Ref` and updating it once avoids that; transactional references are the library answer for several.
- Atomicity of `update` comes free on one JavaScript thread (memory). State the guarantee per target, since a threaded target or shared memory would need more (ADR 0005).

## 8. Failure handling and time

- Report a server's error to the caller as a value in the reply, then raise it there (p410-411).
- Do not time out by default at a low level: the decision is irreversible and hides from the layers that could recover. Let the application choose to wait, abort or ask (p506, p788-789).
- Slow and dead are different reports: a temporary fault can clear, a permanent one cannot (p788-791).
- Asynchronous sends run faster but let a fault spread further before anyone notices; confine faults by design, with narrow interfaces between parts (p794-795).
- `finally`-style release matters for locks (p642); finalizers run at an unpredictable time and are a weak tool for external resources (p528-529).

### For Pynkie
- `Effect.timeout` is applied by the caller and adds a `TimedOut` case to the type, which is the book's advice made visible. First-party service implementations should not impose their own limits silently (ADR 0006, ADR 0014).
- Retry and backoff fit the same shape: combinators over an effect, chosen by the caller, over typed failures.
- Scope cleanup (ADR 0006) is better than finalizers; keep it the only advertised way.
- A failed remote or foreign call belongs in the typed channel when the program expects it (`mismatch` clause, ADR 0014, ADR 0028).

## 9. Teaching order

- One concept is added at a time, and only when programs become complicated for reasons unrelated to the problem (creative extension principle, p28, p889).
- Order: pure sequential, then deterministic concurrency, then message passing, then state, and shared-state concurrency last. The authors recommend teaching the two simpler concurrency forms before the stateful one (p36).
- Opening chapter previews every idea in a page each, including a two-thread counter that can end at 1 (p65-66).
- Their complaint about pure functional languages is that threading state through the program makes it intricate and less modular (p35, p379).

### For Pynkie
- A docs order that fits: values and functions; `Effect`; running effects in parallel with `all`; streams; queues and actors; `Ref`; shared-state tools. Each page opens with the program that the previous tools handle badly.
- TypeScript readers already know `await` and `Promise.all` (memory). Start parallelism there, then show what differs: nothing runs until performed, and children cannot outlive the parent.
- The two-increment race is a good page for `Ref.update`: it also happens across `await` in TypeScript (memory).
- Answer the p35 complaint with section 6 in the docs: where state goes, and what to use for counting and caching.
