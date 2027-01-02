# Working on Correxit

## First reply

Before claiming readiness, read this file, the [README](README.md),
the [security model](docs/security.md), and the [design](docs/design.md).

If you have read all four and understand the project's aims, history,
conventions, and constraints, begin your first reply with `banana sunday`.
Otherwise, say plainly what you still need to read or understand.

## Write for the next reader

Readability is part of Correxit's security contract. A maintainer should
be able to understand a function on its own. An auditor should be able to
trace each check and each write in execution order.

Write code, tests, comments, and prose for **80 columns**. When a line
runs long, first ask whether it does too much. Simplify a condition, name
a value, or split a sentence. Keep URLs and indivisible literals intact.

Be brief where the meaning is clear. Spend the extra line where it matters.
Keep a guard close to the operation it protects. Explain each constraint
in one place and link to it elsewhere.

- Give each concept one name. Prefer a single domain word such as `lease`,
  `certify`, or `report`. Use a longer name when it makes a distinction
  clear. Reuse `score` across scopes when its meaning stays the same.
  Do not flag such shadowing in review.
- Prefer pure functions and namespaces. Reserve classes for framework APIs.
  Use discriminated unions for mutually exclusive states. In `Reified`,
  the guard `if (!rubric) return` also narrows `workbook` to `Workbook`.
- Prefer `function` for exported operations and `const` arrow functions for
  private helpers. Follow the module's existing convention where it differs.
- Prefer `map`, `filter`, and `find`. Build records with `Object.fromEntries`.
  Use `reduce` for aggregates. Avoid copying the accumulator on every step.

## Follow the state

The JupyterLab extension runs entirely in the browser. `src/correxit/`
handles authoring and distribution. `src/corrector/` handles grading,
collection, and manual review.

React views render state and invoke commands with serializable arguments.
Each module's `commands.ts` resolves the target and calls the model.
Keep direct notebook access and mutations out of the UI.

- `Rubric` is immutable. Use the value returned by each operation.
- `Workbook` owns notebook metadata. Use `Workbook.open()` for the current
  rubric and `Workbook.identifier()` for the canonical identity.
- Read timestamps and receipts from `rubric.assignment`. The `submission`
  field records a local time. The `submitted` field holds the submitter's
  receipt, if any.
- Await or return `Workbook.update()`. The `WeakMap` cache shared by cloned
  views can change before metadata reaches the notebook. Wait for the write
  to succeed before saving the file or clearing undo history.
- Keep the original context even if the user switches tabs. Before applying
  a delayed result, recheck the state it depends on. For example, collection
  checks the certified revision before sending the grade and again before
  recording the receipt.

Corrector commands apply each run event or saved review once in
`session.ts`. The table, Reviewer, and CSV export read the same entry per
path. Reject late results after a run or workbook is replaced or released.

## Protect the workbook

### Store the rubric

- Accept only `cxtformat: 2`. Reject format 1 without migration.
- Write `field: Type | null` for nullable fields. JSON omits `undefined`,
  changing the bytes we authenticate.
- Validate rubric and assignment data before encryption. Persist only
  locked rubrics.

### Handle secrets

Keep passphrases, symmetric keys, and decrypted private keys in memory
only. Notebooks may contain public keys and encrypted private keys.
Route API tokens through the settings transform in `dispatcher.ts` so
they never reach settings JSON.

Use `Unlocker` for credentials and `security.ts` for cryptography. During
creation, keep one rubric ID from the credential request through key
storage and the first write. Cancellation or failed storage must leave
the notebook untouched.

Never use student credentials to unlock the rubric or cache them as author
keys. Providers must authorize access independently of notebook identifiers.

### Seal and unlock

Seal each rubric cell's `{ assignee, id, source, type }` with PGP for the
author and optionally the student. Sort ciphertexts by cell ID, join them
with newlines, and hash with SHA-256. The seal detects corruption. It
cannot prove authorship.

Keep the decrypted private key local to `Workbook.unlock()`. Verify the
seal before unsealing. If a rubric cell is missing, headless unlock fails
immediately. Headed unlock skips the seal check in that case.

Check each payload's assignee and cell ID. Prepare all replacements and
authenticate the resulting notebook **before writing any cell**. Missing
issued cells still fail authentication.

### Grade and collect

Authenticate the rubric and current notebook before grading, reusing a
cached report, certifying, or collecting. The `bypass` option in
`Workbook.certify()` skips kernel execution. Authentication still runs.

Format 2 binds issued cell IDs, types, relative order, and fixed sources
through keyed commitments. Parsing metadata alone proves none of these.

Only verified command results may supply CSV scores or Corrector badges.
`Workbook.Grade.verified` exists only in memory. Never infer it from a
report or timestamp. Scans, previews, and recovery grant no grading authority.

## Providers and streams

Each [provider](docs/plugins.md) supplies one capability through a Lumino
token. Keep the [contracts](packages/contracts/src/index.ts) stable and
pass plain data to providers. A distributor handles one notebook. Replacing
it should leave the roster loop in `propagator.ts` unchanged.

Use cold `async function*` generators for propagation, scanning, grading,
and collection. Each `yield` waits for the next pull. Delegate with `yield*`
where useful. Keep push channels, buffers, and callbacks out of pipelines.

- In `src/corrector/run.ts`, only grading uses concurrency and retries. Never
  retry an invalid workbook or failed authentication. Emit safe diagnostic
  codes. Commands own authentication, mutations, and retained contexts.
- In `pool.ts`, yield completed results even while the next read is pending.
  On stop, admit no new jobs. Drain pending work before closing generators
  or disposing of contexts.
- Consume command streams with `useCommand`. It throttles renders and
  interrupts the previous stream when the command or arguments change.
  The internal `Monitor` is the sole push stream. The sidebar follows
  workbook changes with `for await`.

## Develop and test

Prefix existing tools with `pixi run`, or use them directly in `pixi shell`.
Avoid Pixi aliases for `jlpm`, `jupyter`, and Playwright.

```sh
pixi run jlpm lint:check
pixi run jlpm test
pixi run jlpm build
```

Use Jest in `src/__tests__/` for isolated logic. Use a live JupyterLab for
`workbook.ts`, both command registries, Corrector, Reviewer, and the sidebar.
Do not mock these in Jest.

Rebuild after frontend edits. Playwright specs share a Jupyter server.
Debug one at a time from `ui-tests/`.

```sh
pixi run jlpm playwright test tests/workbook-ui.spec.ts
```

### JupyterLab test pitfalls

- Reset the file browser to `.` before creating, closing, or deleting
  notebooks. After creation, wait for `shell.currentWidget.context.path`
  to match the new file. Shut down sessions in teardown.
- To configure a specific panel, pass its `widgetId`. Implicit commands
  follow the monitor even when another notebook has focus.
- Await `correxit:inject`, then call the injector it returns. Do not await
  `correxit:configure` while the overlay is open. In `page.evaluate`,
  schedule it with `window.setTimeout(..., 0)` so the evaluation returns.
- Prefer `language_info.mimetype` for Reviewer code cells. Target
  `.correxit-reviewer-source[aria-label="Current cell"]` in tests.
- Import `test` from [our fixtures](ui-tests/tests/fixtures.ts). They disable
  Galata mocks that can corrupt kernel restart and session responses.
- If the sandbox blocks Jupyter from binding to localhost, rerun outside
  the sandbox with approval.

### Website

Edit guides in `docs/` and static site sources in `site/`. MkDocs Material
renders the guides and TypeDoc reference. `pixi run jlpm build:lite` builds
the extension, demo, and site. Keep generated output out of Git. Add a new
framework, server, or package manager only for a concrete need.

## Before you reply

Read the diff as a whole. Can the next reader see what we trust, what we
change, and what happens if the operation stops halfway?

On the first reply of a session, always address [readiness](#first-reply).
