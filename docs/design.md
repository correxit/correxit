# Correxit design principles

This document describes the architectural decisions, data flow, and technical
principles of Correxit. It is written for anyone reading or working on the
codebase.

## Security

Correxit workbooks are Jupyter notebooks (`.ipynb` files) with rubric data in
their metadata. Because these files are shared between authors and students,
integrity is paramount. Correxit only writes locked rubric contents to the
notebook metadata.

An author _can_ save a workbook while it is unlocked. Reference cells will
remain decrypted and readable, but the rubric itself stays locked and secure.
It is the author's responsibility to lock a workbook before distributing it.

Cryptographic keys are never serialized to notebook metadata or assignment
files. They enter via user input or the configured `Unlocker`; the shipped
secrets-manager connector is in-memory, while deployments may intentionally
provide different key custody.

Correxit uses `openpgp.js` for symmetric encryption/decryption and PGP
Curve25519 asymmetric encryption (sealed submissions), and native
`window.crypto` for HMAC-SHA-256 signing and PBKDF2 key derivation. All fields
use explicit nulls (`field: Type | null`) rather than optional markers
(`field?: Type`) to ensure stable JSON serialization, which is required for
deterministic cryptographic checks. The plaintext PGP private key exists
only in local scope during `unlock` and is discarded when the function returns.

## Architecture

Correxit is entirely client-side, there is no backend. All logic runs in the
browser.

Jupyter/Lumino commands serve as the controller layer. All user interactions and
long-running operations are mediated by a small API of commands that drive
multiple UI surfaces:

- the Correxit sidebar
- the Corrector widget for batch grading
- the Reviewer widget for per-cell manual review
- cell and notebook toolbar buttons and decorations

The architecture is divided into three layers:

- **User Interface**: displays state, accepts user input, and executes
  commands. It stays declarative except for minimal `ReactWidget` glue.
  Modules: `src/ui/`, `src/corrector/`, `src/correxit/input.ts`,
  `src/correxit/use-command.ts`.
- **Commands**: define permissible actions and route them into the
  business logic. They orchestrate the `Rubric` and `Workbook` APIs.
  Modules: `src/correxit/commands.ts`,
  `src/corrector/commands.ts`, `src/corrector/session.ts`.
- **`Rubric` & `Workbook`**: manage mutable notebook state, immutable
  rubric operations, cryptography, file manipulation, and kernel
  communication. Modules: `src/correxit/rubric.ts`,
  `src/correxit/workbook.ts`, and related helpers.

## Accessibility

Expose every user action through a documented JupyterLab command. Prefer native
HTML controls so users can invoke the same command with a keyboard, a pointer,
or assistive technology. Use semantic markup that exposes each control's name,
role, and state. Keep keyboard focus visible and present status changes as text
that screen readers can announce.

**Principle:** _All state mutations and actions flow through commands._ UI
components are declarative. They render state and execute commands, but never
call model functions directly.

### Assignment drafts

Assignment editing separates pure transitions (`src/ui/draft.ts`) from the
controller (`src/ui/drafts.ts`), which owns debounce, notebook subscriptions,
and command execution. `SidebarWidget` owns the controllers; React reads their
snapshots through `useSyncExternalStore` and submits edits.

Each notebook view keeps its own draft across tab switches. Lock boundaries
reset drafts; owner disposal or rubric replacement releases them. Each save
records its identity and submitted fields, so its completion cannot acknowledge
a replacement draft or discard later edits.

Drafts preserve explicit intent separately from observed state, including
reversions to an earlier value. Roster formatting and automatic assignee
normalization remain separate from input history. Coupled choices, such as
late policy and penalty or a registration's fields, save together. Registrar
initialization is separate from user selection. Failed saves retain edits for
retry or new input, without repeatedly retrying unchanged failures.

## Data model: `Rubric` (`rubric.ts`)

The central data structure is the `Rubric`, stored in notebook metadata under
the key `correxit`. A Correxit `Workbook` is a Jupyter notebook that has a
`Rubric`, which describes how to grade and assign it.

The required `cxtformat` field identifies the persisted Correxit metadata
format independently of the Correxit package version. New workbooks use
`cxtformat: 2`, with an authenticated `contents` manifest for issued cell types,
relative order, and keyed commitments to fixed sources. Rubric cell sources
remain editable. Secret references are checked as plaintext, so encryption's
randomness does not affect their identity.

Format 1 was a draft with no usage in the wild. Format 2 supersedes it and is
the only supported format. Missing, draft, and unknown formats fail closed;
opening or scanning never migrates metadata. See [SECURITY](security.md) for
the serialization contract.

A rubric is immutable. Each mutation returns a new instance (with a new
`revised` timestamp) via functions in `rubric.ts`.

A rubric exists in one of two mutually exclusive states:

### Locked and Unlocked

1. **`Rubric.Unlocked`**: The working state. Contains the decryption `key` and
   a decrypted `assignment.roster`. Used for editing, configuring, assigning,
   and certifying.

2. **`Rubric.Locked`**: The persisted state stored in notebook metadata. The
   `key` field is `null` and the `assignment.roster` is an encrypted string.
   Used for distribution and correction.

The `locked` boolean serves as the discriminator for TypeScript narrowing.

## Data model: `Workbook` (`workbook.ts`)

`Workbook` is an abstraction over Jupyter notebooks. A `Headed` workbook
is backed by an active `NotebookPanel` visible in the UI. It exposes only
its `content` widget and document `context`. A `Headless` workbook has
only a `context` and `content: null`. It is used for batch grading and
scanning.

### Caching

`workbook.ts` uses a `WeakMap` to cache the current `Rubric` instance, avoiding
repeated decryption. Cloned views share this cache and metadata-write ownership.
`state.ts` maintains an in-memory `Map` of cell scores with FIFO eviction, the
active reviewer cursor cell, and a `refreshed` signal that triggers sidebar
re-renders when cursor or state changes.

### Persistence

Workbook mutations must propagate the promise from `Workbook.update()`. The
cache is optimistic: matching it does not prove metadata was written.
Superseded updates follow the latest metadata write's outcome. The returned
rubric is the invocation's audited snapshot and may already have been superseded.

Assignment signing rebases ordinary concurrent changes and rejects rubric
replacement or a lock/unlock boundary. This is narrower than serializing every
model operation.

Writing metadata and saving the notebook file are separate. Commands perform
follow-up saves and undo-history clearing only after metadata succeeds, using
the context they resolved at the start.

Conversion prepares a rubric in memory before requesting credentials. The
provider receives its proposed identity, and conversion retains that ID through
key derivation, storage, and metadata writes. No workbook metadata or format
upgrade is committed before key storage succeeds. The command excludes
overlapping conversions of the same notebook; cancellation releases the
proposal, and a later attempt receives a fresh identity.

### Active workbook

Command arguments must be serializable. Notebook and cell toolbars pass the
notebook panel's `widgetId` when available. For both command state and
execution, `resolve()` finds the panel in the notebook tracker and captures
its active cell for cell toolbar commands. `reify()` uses that result before
yielding, so a change of focus or selection cannot redirect the command.

Without an explicit target, commands follow the monitor. Corrector and
Reviewer can select a headless workbook or clear the selection while a
notebook is open. Submission, revision, grading, and locking commands need
a panel or an explicit path. Reset always needs a panel.

Draft saves, enrollment, and score edits share the editor's target.
The progress widget retains its own target until propagation ends. Each
target identifies a panel by `widgetId` or a headless workbook by `context`.
An expired target never falls back to the path or focus. Path-only commands
fetch a fresh headless context.

Use `Workbook.open()` to retrieve the current rubric.

## Discriminated unions

Correxit uses TypeScript discriminated unions to encode mutually exclusive
states, enabling the compiler to enforce correctness:

- **`Rubric.Locked | Rubric.Unlocked`**: discriminated by `locked`.
- **`Headed | Headless`**: discriminated by `content`.
- **`Reified`** (in `commands.ts`): encodes three possible states when
  resolving a workbook from command arguments. After `if (!rubric) return`,
  TypeScript knows `workbook` is non-null.

This eliminates classes of runtime errors by making invalid states
unrepresentable.

`Workbook.Grade` also discriminates command results with `verified: true |
false`. Only authenticated grading or collection produces verified scores;
`Workbook.Graded` requires that provenance but may still await manual review.
`Workbook.Certified` pairs a verified grade with its locked rubric and the
notebook revision at certification. Collection checks both before sending the
grade and before recording the receipt. The verification flag lives in memory.
Batch cache reuse follows authentication inside the same bounded grading action,
and CSV exports consume verified results instead of falling back to scanned reports.

## Asynchronous patterns

Long-running operations (propagation, grading, scanning) are implemented as
cold `async function*` generators. They do no work until iterated. Each `yield`
suspends execution until the caller pulls the next value, providing automatic
backpressure.

### Generator pipelines

Each pipeline is a pull-driven chain of generators. Nothing moves until asked.

**Assignment propagation:** the propagator defines the roster loop, creates the
local notebooks unconditionally, and optionally calls a distributor leaf
function per assignee:

```mermaid
flowchart TB
  classDef ui fill:#e0f2fe,stroke:#0284c7,color:#0c4a6e,stroke-width:1px
  classDef gen fill:#f8fafc,stroke:#64748b,color:#0f172a,stroke-width:1px
  classDef src fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:1px

    UI(["useCommand"]):::ui
    P["propagator()"]:::gen
    D["distributor()"]:::gen
    R{{"roster loop"}}:::src

  UI -->|for await| P
  P -->|call| D
  R -. notebook .-> P
  P -. progress .-> UI
```

**Corrector runs:** one cold run stream lists candidate paths and interleaves
bounded per-workbook generators. Discovery, processing, results, diagnostics,
and completion produce discriminated events. Commands apply each event once to
the displayed session before yielding it. The table reads that session rather
than replaying the event history. One pending source
read competes with active job completions, so slow reads cannot hold completed
grades back. The existing scan, batch, and collect commands adapt this same
orchestration to their original result shapes.

`run.ts` describes scan, grade, and collect as a discriminated `Run` union.
Scanning has no processing operation. Grading supplies `grade`, concurrency,
and retries; collection supplies `collect` and runs serially without retries.
Commands own each operation and authenticate before cached-report reuse,
execution, or collection. Authentication and invalid-workbook failures end that
workbook's attempt immediately; processing failures may use the configured
grading retries. Events carry diagnostic codes, never raw exception messages.
`pool.ts` owns only interleaving and draining the cold jobs.

A result's `completed` flag records completion of the requested operation,
including authenticated grade reuse. False means collection was skipped; it
does not describe whether notebook contents changed.

Run identities route stop requests to in-memory cancellation state. Stop prevents
new jobs and retries, then drains active operations. Runs retain source contexts
for the table and Reviewer until explicitly released; widget disposal requests
release after pending reads, saves, and staging cleanup settle. A new run clears
previous verification until its own authentication succeeds.

Every pipeline is pull-driven and cold. The one intentionally _hot_ async
iterable is the `Monitor` plugin, which emits workbook changes as the user
switches tabs. It is backed by a Lumino `Stream`.

### `useCommand` (`use-command.ts`)

`useCommand` bridges async generators and React. It executes a command, iterates
its output via `for await`, buffers results, and flushes to component state at
~60fps via a `Throttler`. It handles cleanup on unmount.

### Corrector session (`session.ts`)

Commands own the displayed run's current results. Each path has one entry with
its workbook context, grade, processing phase, and diagnostic. The Corrector,
Reviewer, and CSV export read these same entries. React subscribes through
`useSyncExternalStore`; it does not publish grading state.

Manual review invalidates the entry's grade, authenticates the workbook, applies
the intervention, and saves before recording its result. Replacing that entry
also refreshes the Reviewer's view of the workbook. Other entries retain their
identity, so later batch results neither overwrite a review nor reset its inputs.

Starting a new displayed run clears the previous results. Run identities reject
late events and releases from older runs; exact workbook identity rejects late
review results. Release immediately clears the session and closes its Reviewer;
contexts are disposed only after active operations have drained. Background scan, batch, and collect commands
retain their own contexts without replacing the displayed session. The Reviewer
also shares its navigation cursor through the session.

## Kernel pool concurrency model

The kernel pool (`kernels.ts`) manages bounded concurrency for batch
grading. It uses a semaphore-like `acquire()` mechanism to limit active
and recycling kernels. Released kernels are restarted and cached with a
time-to-live (TTL) to avoid the cost of starting fresh kernels for later
workbooks.

```mermaid
stateDiagram-v2
  state "Wait Queue" as WaitQueue
  state "Active Lease" as ActiveLease
  state "Idle Pool" as IdlePool
  state "Recycling" as Recycling

  [*] --> WaitQueue : lease()

  WaitQueue --> ActiveLease : slot available (start new)
  WaitQueue --> ActiveLease : slot available (take idle)

  IdlePool --> ActiveLease : take idle

  ActiveLease --> Recycling : release()
  ActiveLease --> [*] : timeout (dispose)

  Recycling --> IdlePool : restart success
  Recycling --> [*] : restart fail (dispose)

  IdlePool --> [*] : TTL expires (dispose)
```

## Style

Correxit is built with functions, namespaces, and pure data. Classes appear only
where Jupyter APIs require them (e.g., `ReactWidget` wrappers). React's
functional components and hooks fit naturally.

Logic is expression-oriented: `map`, `filter`, `find`, `Object.fromEntries`
rather than imperative loops or `reduce` with spread.

Names should be single, distinct English words drawn from the domain:
`propagate`, `certify`, `lease`, `inject`, `reify`. In the core codebase,
pattern words like `producer`, `handler`, `manager` are avoided, though plugin
authors are free to use whatever idioms match their environment. Compound
identifiers are acceptable when convention demands it (e.g., `useCommand`,
`setState`) but the core default is brevity.

## Plugins

Correxit's public integration points use Lumino tokens from
`@correxit/contracts`. Plugins receive plain-data payloads without depending on
internal `Workbook` or `Rubric` models. Core logic is decoupled from IO: replacing
a distributor requires no changes to the propagator loop or commands.

- **`Distributor`**: delivers one propagated workbook payload. Default: manual
  no-op.
- **`Collector`**: records certified grades. Default: digest receipt.
- **`Registrar`**: provides assignment registrations. Default: `null`
  for manual entry.
- **`Submitter`**: delivers sealed submissions and returns receipts. Default:
  digest receipt without external delivery.
- **`Unlocker`**: yields credentials for creation, unlocking, submission,
  revision, and recovery; stores author keys. Core handles cryptographic
  authentication and decryption. Default: passphrase prompts and in-memory
  `SecretsManager`. Hosted providers can supply keys directly.

The internal **`Monitor`** token yields the active workbook as the user switches
tabs. It uses a `Stream`-based async iterable and is not part of
`@correxit/contracts`.

Default implementations are in `src/plugins.tsx`. See [PLUGINS.md](plugins.md)
for the full integration API.

## Design philosophy

Correxit is dense by design. Files are self-contained, and functions say
exactly what they do with the fewest tokens necessary. A function carries
significant meaning per line, but remains independently readable. The goal is
to let you understand a module without holding the rest of the system in your
head.

Some guiding principles:

- **Say the most with the fewest words.** Every name, every line, every
  structural choice should earn its place. If something can be removed without
  loss, remove it.
- **Vocabulary discipline.** Each word in the codebase has exactly one meaning.
  `workbook`, `rubric`, `grade`, `cell`, `lease`: these are domain terms with
  stable definitions. Naming is load-bearing.
- **Pull over push.** Async generators compose via `yield*` delegation. The
  caller controls the pace. This is simpler and more composable than signal
  graphs or event emitters.
- **Framework seams.** Correxit integrates with JupyterLab's core primitives
  (commands, widget lifecycle, plugin tokens) while adopting functional
  patterns (generators, pure data structs, external stores) for state and
  data flow.
- **Readable reliability.** Security hardening should not obscure the
  lifecycle. A future contributor should be able to audit intentional lines in
  order: terms, MAC, validation; unlock, verify, unseal; scan, authenticate,
  grade or collect. Brevity and readability are part of Correxit's reliability
  posture.
