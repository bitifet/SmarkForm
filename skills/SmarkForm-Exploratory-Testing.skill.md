---
name: smarkform-exploratory-testing
description: Explore SmarkForm interactively with Playwright to discover and reproduce unknown behavioral, action-interaction, console, render, and liveness bugs. Use for focused investigations or blind randomized exploration; do not fix product code.
---

# SmarkForm Exploratory Testing — Optional Skill

## Goal

Find bugs that existing tests do not already describe. Autonomously inspect the
repository and available UI, infer likely behavior from contracts and source,
invent varied forms and action sequences, exercise them in real browser pages,
and preserve exact evidence for failures. The requester may give a focused clue
(for example, "Clear/Reset in the sampletab playground sometimes stops list
actions") or ask for a blind exploration pass. Do not require the requester to
write a scenario matrix first.

This is exploratory testing, not a repeated fixed test suite. Each new pass
should generate fresh forms and sequences; a recorded seed/sequence exists to
replay and minimize a finding, not to constrain future passes to the same
cases.

## Non-negotiable Rules

1. **Do not fix the issue.** Do not edit `src/`, generated `dist/`, docs, package
   scripts, Playwright configuration, dependencies, or existing tests while
   exploring. Do not install packages. A confirmed bug may produce a minimal
   candidate regression test as a separate, uncommitted artifact only; do not
   integrate or commit it unless asked.
2. **Preserve user work.** Before running anything, inspect the current branch
   and `git status`. Treat every existing modification, including lockfile and
   generated-file changes, as user-owned. Never reset, clean, checkout over, or
   stage unrelated files. Put logs, generated scenarios, traces, and reports
   under `/tmp/opencode/smarkform-exploration/<run-id>/` unless the requester
   specifies another location.
3. **Infer; do not pretend certainty.** Separate documented/tested contracts
   from behavior inferred from implementation and from exploratory hypotheses.
   Label the confidence of important expectations. Source code is evidence for
   how behavior currently works, not automatically proof of intended behavior.
4. **Keep exploration bounded and safe.** Use a time/action budget, isolated
   pages for independent episodes, and safe local-only forms. Do not submit to
   real endpoints, send email, upload real files, navigate away, or trigger
   other external side effects. Do not add broad console-error allowlists.
5. **Report, do not silently discard.** Preserve unexpected errors, hangs,
   inconsistent state, and plausible false positives with evidence. State
   explicitly when a suspicion could not be confirmed.

## Modes

### Focused investigation

Use the user's clue as a search bias, not as a complete test specification.
Inspect the implicated docs, demos, existing tests, action decorators, import
and render paths, and wrapper/page code. Derive related action combinations and
edge cases the requester may not have tried. For a sampletab clue, test both
the example's own controls and the playground/editor controls surrounding its
preview. In particular, when applicable, vary sequences that interleave the
wrapper's Import, Export, Clear, or Reset controls with actions inside the
preview (such as clear/reset, list add/remove, and editing fields).

### Blind exploration

Choose a SmarkForm subsystem by inspecting source, docs, and tests, then explore
it without a user-provided scenario. Favor action composition and state changes
that cross component boundaries: form/list imports, defaults, clear/reset,
trigger dispatch, list limits, nested fields, and UI/editor wrappers. Rotate
subsystems and interaction shapes between runs. If prior exploration reports
are available, use them to avoid spending the whole pass on already-covered
sequences; do not suppress a previously unresolved issue.

## Exploration Workflow

### 1. Establish the baseline

- Record the branch, commit, dirty-file list, browser projects, and whether the
  built `dist/` appears to correspond to this checkout. Do not overwrite a
  stale or user-modified build. If the correct test bundle cannot be used
  without altering user files, stop and ask before building in place; prefer a
  disposable worktree when available.
- Read this repository's `AGENTS.md`, relevant type/action docs, source, and
  tests. Start from any user-named example, but also inspect adjacent action
  paths that can mutate the same component tree.
- Use the installed Playwright and existing repository helpers where useful.
  `src/lib/test/helpers.js` exports `renderPug({title, src, ...options})` for
  temporary local pages; `test/*.tests.js` show browser setup and assertions.
  Use the existing browser projects rather than introducing a new dependency.
- Capture a clean-start baseline: initial render, component tree or visible
  controls, initial exported data when available, console/page errors, and
  render-error nodes. Record any pre-existing noise before interacting.

### 2. Derive provisional expectations

Triangulate likely behavior in this order:

1. Public component/action documentation and specifications.
2. Existing tests and runnable documentation examples.
3. Type-specific behavior in source (including `emptyValue`, `isEmpty()`,
   import defaults, trigger resolution, decorators, and render/removal hooks).
4. Native browser semantics and conservative user-facing invariants.

Use a small expectation ledger in the run report with labels such as
**documented**, **tested**, **source-derived**, or **hypothesis**. Examples of
useful general invariants include: an enabled add operation should not exceed a
documented `max_items`; removal should respect `min_items` except where an
explicit failback changes the operation; clear/reset should follow the target
type's documented empty/default behavior; and a completed action should not
leave unrelated controls permanently unusable. Inspect actual type semantics
before asserting that `null`, `""`, `false`, or a default means “empty”.

If docs, tests, and source disagree, do not choose silently. Exercise both
plausible outcomes, record the discrepancy, and classify the finding as a
contract ambiguity unless the observable behavior independently violates a
strong invariant.

### 3. Generate varied forms and interaction sequences

Invent scenarios during the run rather than cycling a fixed catalogue. Use a
fresh random seed by default (for example, a timestamp mixed with the commit
hash); print and save it before the first episode. Accept an explicit seed only
for replay. Use bounded random generation with coverage guidance: favor
component/action combinations not yet tried in this run, while retaining a
random choice among eligible next steps.

At the start of each episode, randomly choose and then vary a structural shape
(for example, a simple form, list-heavy form, nested form/list, action-dense
form, or a docs-example-derived form). Randomize valid field types, defaults,
list bounds, and trigger placement. At each step, choose from operations that
are currently meaningful in the rendered UI/state; do not generate only a
prewritten script. Track a lightweight coverage key such as
`(component type, action, empty/populated/defaulted state, list-size bucket,
wrapper/editor mode)`. Prefer under-visited keys and transitions, break ties
randomly, and occasionally revisit a prior state to probe repeatability. This
keeps exploration diverse without making the same sequence recur every run.

Vary both the structure and sequence, for example:

- Native scalar controls, checkboxes/radios/selects, nested forms, scalar and
  form-item lists, and multiple sibling lists.
- Empty, populated, defaulted, minimum-row, maximum-row, and just-over-limit
  states; field defaults that differ from type-level empty values.
- Natural and explicit trigger contexts/targets, triggers inside and outside
  item templates, repeated triggers, and supported hotkey/button activation.
- Interleavings of user edits, programmatic or UI imports, export, clear, reset,
  add/remove, list clear, and rerender/recreation. Re-resolve components after
  structural changes; do not keep stale item references across list imports.
- Realistic examples drawn from the docs and intentionally awkward but valid
  compositions generated from the same API. Keep invalid markup/configuration
  in separate negative episodes with an explicit expected error.

Avoid unrelated noise (external scripts, network-dependent masks, real file
pickers, form submission) unless it is part of the clue. If a docs sampletab has
an editor or wrapper controls, exercise those controls as first-class SmarkForm
interactions and alternate them with preview interactions; do not test only the
isolated inner form. Reacquire the iframe, controls, and SmarkForm instance
after a wrapper toggle that rerenders the preview.

Use fresh pages/contexts for independent episodes. A short default pass should
be time-boxed (roughly 10 minutes unless the requester asks otherwise), with
each episode capped at a reasonable number of operations. Stop early to capture
and minimize a credible failure. A longer blind soak can be requested
separately. Never claim exhaustive coverage.

### 4. Check behavior and liveness after every operation

Before each operation, log its intent and a compact snapshot; after it, wait
for a bounded settling interval and record the result. Snapshots may include
visible button disabled states, list row counts, field values, exported data,
and relevant action lifecycle events. Use public APIs where possible; inspect
internal state only to explain a failure, not as the only success oracle.

Check progress in two distinct ways:

- **Browser responsiveness:** use bounded Playwright calls and, where practical,
  a lightweight page heartbeat/probe. A timed-out probe or stalled page may
  indicate a main-thread freeze; capture the timeout, last successful probe,
  screenshot, and trace.
- **Operation completion:** a page can remain responsive while an async action
  never reaches its expected postcondition. Bound each action's expected state
  transition (and supported `AfterAction_*` signal where observable). Report an
  action that stays pending separately from a frozen browser or a wrong state.

After every structural operation, verify that expected controls still work:
try a harmless field edit and, where valid, an independent list add/remove or
trigger. This helps detect the reported “everything stopped working” pattern
even when the preceding action looked successful. Also verify the actual state
and disabled status rather than treating a click that returned as proof of
success. Use per-operation timeouts; do not let one stuck episode consume the
whole run budget.

### 5. Capture errors precisely

Attach Playwright listeners before page navigation/interactions and record
timestamp, episode, and preceding operation for:

- `console` errors and warnings (retain the original text and location),
- uncaught page errors,
- failed requests/navigation, and dialogs,
- SmarkForm render-error nodes in the DOM, both at initial render and after each
  operation. In this codebase, error-node text commonly ends with `↧`; inspect
  the actual node and source helper rather than relying on that marker alone.

Treat an error as expected only when the episode intentionally provokes that
specific failure and the observed error matches the expected code/location.
An expected render failure should actually render the expected error node; a
logged error without the expected UI (or vice versa) is evidence too. Do not
globally ignore a message just because it happened in a prior run. Separate
environmental failures (missing browser, unavailable CDN, server errors) from
SmarkForm failures and rerun locally when feasible.

### 6. Reproduce and minimize findings

When something suspicious happens:

1. Freeze the exact form source, seed, browser/project, action sequence,
   snapshots, event/error log, and trace before changing the page.
2. Replay that exact sequence in a fresh page at least once. If it is
   intermittent, repeat with the same seed and record frequency; then try a
   fresh seed nearby rather than declaring it fixed.
3. Reduce the sequence and form while retaining the failure (remove irrelevant
   operations/fields, simplify nested structure, and shorten waits). Preserve
   the original full case as well as the minimized one.
4. Produce a functional Playwright regression-test candidate that asserts the
   observed failure condition and expected contract. Save it as a separate
   uncommitted artifact or include its complete source in the report. Do not
   edit production code or silently add the test to the permanent suite.
5. Offer likely causes as ranked hypotheses, with the evidence for and against
   each. Do not present guesses as root cause without verification.

## Required Report

For each credible finding, report:

- Short title and category: wrong behavior, async action stall, browser freeze,
  unexpected error/render error, or contract ambiguity.
- Environment: branch/commit, browser/project, viewport, seed, and exact run
  command or invocation.
- Minimal setup (HTML/template, options, initial data, and relevant wrapper or
  sampletab context).
- Numbered, exact reproduction sequence with user-visible outcomes after each
  step, including the last successful operation and the first failure.
- Expected versus actual behavior, with the expectation's evidence/confidence.
- Captured console/page/render errors, timing, relevant snapshots, and paths to
  screenshot/trace/full logs.
- Whether fresh-page replay reproduced it and how often.
- A minimal candidate Playwright test and ranked diagnostic hypotheses.

Also summarize exploration volume and coverage at a useful level (forms,
operations, action families, browser projects, and unconfirmed suspicions).
If no issue is found, say so plainly and include the seeds/areas explored; do
not imply proof of correctness.

## Distribution Notes

- This file is the canonical exploratory-testing skill artifact in-repo. The
  YAML front matter uses OpenCode-compatible fields; other tools may need minor
  metadata adaptation.
- Keep `skills/smarkform-exploratory-testing/SKILL.md` in sync with this spec.
