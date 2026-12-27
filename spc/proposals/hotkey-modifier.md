# Direct-Command Hotkeys via `hotkey` Modifier Prefixes (Proposal)

Status: Draft proposal (not implemented). Keep for future consideration; do not
implement before the hotkey-boundary/leakage semantics are clearly designed.

## Summary

SmarkForm trigger hotkeys are currently activated with `Ctrl` (and `Ctrl+Alt`
for second-level disambiguation). This is a good default: discoverable,
conflict-aware, and safe around text input.

This proposal extends the syntax of the existing `hotkey` option with an
optional modifier prefix so developers can declare direct-command shortcuts
without adding a separate modifier property:

| Syntax | Modifier | Discoverable? | Boundary required? |
|---|---|---|---|
| `"+"` (no prefix, default) | `Ctrl` | Yes (hold Ctrl reveals) | No |
| `"c-+"` | `Ctrl` | No | **Yes** |
| `"a-F2"` | `Alt` | No | **Yes** |
| `"s-Delete"` | `Shift` | No | **Yes** |
| `"--F2"` | None (`""`) | No | **Yes (DANGEROUS)** |

Key rules:

- **Default behavior is unchanged.** Bare `hotkey` values keep today's exact
  behavior (Ctrl + reveal, no boundary required).
- **Any explicit prefix opts into direct-command mode.** That includes `"c-"`,
  which produces the same key combination as the default but turns off
  discoverability and requires a hotkey boundary. This is intentional: use the
  bare key (`"+"`) unless you explicitly want to avoid discoverability or
  confine the shortcut to a boundary.
- **Mandatory boundary:** if a prefixed hotkey is declared without a detectable
  boundary in its component ancestry, SmarkForm throws an error at render time.
- **No separate modifier property and no modifier inheritance.** The modifier
  is written inline on the trigger that owns the hotkey. The *boundary* itself
  can still be set once on an ancestor component.

## Motivation

Some focused interfaces benefit from direct key commands (function keys,
Delete, arrows, or keypad-like commands) without requiring `Ctrl`. Today, that
pushes authors toward imperative `keydown` handlers, which move command
declarations away from the trigger components that define the actions.

Extending `hotkey` with an inline prefix keeps the single source of truth on
trigger components (the same button can be clicked and keyed), reuses
SmarkForm's existing trigger/action wiring and context model, and makes
direct-command hotkeys visually obvious in the markup.

The calculator examples showed both the appeal and the limits of this idea.

## Goals

- Allow per-hotkey modifier selection without introducing a new modifier
  property.
- Preserve current behavior completely when no prefix is used.
- Make non-discoverable, direct-command shortcuts an explicit, reviewable
  choice in markup.
- Prevent outward leakage by requiring a boundary whenever a prefix is used.
- Keep the compact, no-extra-property syntax easy to read.

## Non-goals

- Replacing SmarkForm's `keydown` event for general key-capture UIs.
- Adding key pass-through, remapping, or automatic character reinjection.
- Making prefixed/no-modifier hotkeys discoverable via hold-Ctrl reveal.
- Changing default modifier behavior or existing `hotkey` declarations.
- Supporting `Meta`/`Cmd` in the initial design (browser/OS conflicts).
- Inheriting modifiers from ancestor components (inline prefix makes this
  unnecessary).

No reinjection is intended by default: a matched prefixed hotkey captures the
key. A possible future escape hatch (e.g. letting a handler call
`preventDefault()` to "prevent the prevention" / allow the native key effect)
is left open, but may be confusing and is **not designed now**. For conditional
reinjection or fine-grained key handling, use `keydown` and application code.

## Current behavior (baseline)

Relevant current behavior in `src/lib/hotkeys.js` and docs:

- Hotkeys are opt-in (`hotkey` option on a trigger).
- Activation/reveal is driven by `Ctrl` (`ctrlKey` / `Control` key). SmarkForm
  does not treat macOS `Meta`/`Cmd` as the hotkey modifier.
- `Alt` is used as a second-level disambiguation (`Ctrl+Alt`) when revealing
  candidate hotkeys.
- Matching compares `KeyboardEvent.key` to `t.options.hotkey` exactly.
- When a hotkey matches, SmarkForm prevents default and stops propagation, then
  clicks the trigger (even if disabled, it still prevents default to avoid
  browser-side surprises such as zoom on `+`).
- Hotkeys are context-sensitive and resolved outside-in: active contexts are
  collected from the focused component and candidate triggers are selected by
  distance/containment rules. This allows hotkeys to work from outer/sibling
  focus scopes when appropriate.
- While `Ctrl` is held, matching triggers receive a `data-hotkey` attribute.
  Example CSS renders it as `Ctrl+` + `attr(data-hotkey)`. The badge is visual
  CSS content; docs already note assistive-technology exposure is not verified.

These behaviors must remain unchanged for unprefixed `hotkey` values.

## Proposed syntax and parsing rules

### Prefix grammar

A prefix is recognized when the `hotkey` string starts with `c-`, `a-`, `s-`,
or `--` and has **at least one more character** after that prefix (the key
part):

- `c-<key>` → `Ctrl` + `<key>` (explicit direct-command mode)
- `a-<key>` → `Alt` + `<key>`
- `s-<key>` → `Shift` + `<key>`
- `--<key>` → no modifier + `<key>`
- `<key>` (anything else) → default `Ctrl` + `<key>`, discoverable, no boundary

Using `--` for the no-modifier case preserves backward compatibility: a bare
`"-"` does **not** start with `--` followed by a key part, so it remains the
legacy default Ctrl+`-` hotkey.

Parsing should be case-sensitive on prefixes (`c-`, `a-`, `s-`) or explicitly
normalized (open question); lowercase canonical syntax is recommended.

### Compatibility with the existing `"-"` hotkey (critical)

Bare `"hotkey": "-"` is already used across the documentation and Showcase to
mean **Ctrl + `-`** (e.g. `removeItem` triggers in Hotkeys, Keyboard
Navigation, Kanban menus, and the legacy examples). It must keep that meaning.

Because the no-modifier prefix is `--` (double dash), there is no collision:

| Value | Meaning |
|---|---|
| `"-"` | Legacy default: Ctrl + `-`, discoverable, no boundary |
| `"c--"` | Explicit prefix: Ctrl + `-`, no reveal, boundary required |
| `"---"` | No modifier + `-` (`--` prefix + key part `-`), boundary required (DANGEROUS) |
| `"--F2"` | No modifier + `F2`, no reveal, boundary required (DANGEROUS) |
| `"--+"` | No modifier + `+`, no reveal, boundary required (DANGEROUS) |

No new syntax is needed for the legacy case, and no existing example breaks.
Docs must still call out the `"---"` case (no-modifier minus) because it looks
odd but is mechanically consistent.

Invalid declarations (e.g. `""`, `"c-"`, `"a-"`, `"s-"`, `"--"`, or a key part
that is not a valid `KeyboardEvent.key` value) should be rejected at render
time with a clear error. Note that lone `"-"` is valid legacy syntax (default
Ctrl+`-`), not a malformed prefix.

### Why `"c-"` exists

`"c-+"` uses the same key combination as bare `"+"`, but it declares
*direct-command mode*: no Ctrl-reveal hint, mandatory boundary, and explicit
opt-in to the same scoping contract as `"a-"`/`"s-"`/`"--..."`. This is
intentional. Use the bare key (`"+"`) unless you explicitly want to avoid
discoverability or confine the hotkey to a boundary. Docs should state this
plainly to avoid accidental use of `"c-"` when the default is intended.

## Boundary requirement (main design problem)

SmarkForm hotkey discovery is outside-in: a trigger can be active when focus is
in an ancestor or sibling scope, depending on context resolution. That is
useful for normal discoverable `Ctrl` shortcuts, but dangerous for
direct-command shortcuts: a no-modifier hotkey declared inside an embedded
widget could steal keys while the user is typing elsewhere in a larger form.

### Mandatory boundary for prefixed hotkeys

Any prefixed hotkey (`c-`, `a-`, `s-`, `--`) must have a detectable hotkey
boundary in its component ancestry; otherwise SmarkForm throws a render error
(e.g. `HOTKEY_BOUNDARY_REQUIRED`, name/code TBD). Unprefixed hotkeys never
require a boundary.

Proposed boundary option (name TBD, e.g. `hotkey_boundary:true`):

- Inheritable component option set on an ancestor (or the trigger itself).
- Means hotkeys defined inside the boundary cannot be revealed or activated
  when focus is outside that boundary.
- Applies to all hotkeys inside the boundary (including unprefixed ones), or
  specifically to prefixed ones (open question).
- Detected during render/enhancement when trigger hotkeys are processed, so a
  missing boundary fails loudly with the trigger path in the error message.

This is the only new component option needed. The modifier property from the
earlier proposal is gone; the boundary remains necessary.

### Candidate boundary mechanisms

1. **Explicit boundary option on an ancestor (recommended).**
   `hotkey_boundary:true` on the widget root; inherited by descendants.
   Composes naturally with inline prefixed hotkeys and is easy to review.
2. **Local-only activation for prefixed hotkeys.**
   Restrict prefixed hotkeys to the declaring scope without a new option.
   Simpler in principle, but "inside" needs a precise definition and does not
   help contain ordinary discoverable hotkeys.

The explicit boundary (option 1) is preferred.

## Discoverability and reveal

- **Only bare (unprefixed) hotkeys** participate in hold-Ctrl reveal
  (`data-hotkey` + CSS `Ctrl+` badges) and current level-1/level-2
  disambiguation.
- **Prefixed hotkeys are excluded from reveal entirely.** There is no
  "hold Alt" or "hold Shift" discovery mode in this proposal, and no badge for
  no-modifier keys. Authors must advertise them explicitly if needed.
- `data-hotkey` and CSS examples remain fully backward compatible; no
  modifier-aware badge contract is needed.

## Key matching details (open implementation questions)

- Matching should still compare against `KeyboardEvent.key`.
- **Shift caveat:** on many layouts, `Shift+1` produces `ev.key === "!"` and
  `Shift+a` produces `"A"`, not `"1"`/`"a"`. For `s-` prefixes, the
  implementation should define whether it compares normalized lowercase
  letters / uses `ev.code` for digits, or expects authors to spell the
  resulting `ev.key`. This must be decided and documented.
- **Alt caveat:** Alt modifies `ev.key` on some platforms (e.g. macOS special
  characters, AltGr). Needs the same explicit normalization/mapping decision.
- **No-modifier + editable targets:** inside the boundary, no-modifier keys
  intentionally capture input; this includes typing in text fields inside the
  widget. The DANGEROUS warning covers this; no pass-through is added.
- Matched prefixed hotkeys follow the existing behavior: prevent default,
  stop propagation, click the trigger (unless disabled, in which case only
  prevent default/stop propagation).
- No `Meta`/`Cmd` support initially.
- Interaction with current `Ctrl+Alt` level-2 reveal: prefixed hotkeys are not
  in the reveal candidate set, so they do not affect level-1/level-2
  disambiguation at all.

## Candidate use cases

### Good fit (normal use case): function-key commands in a bounded widget

A dense form/list/grid widget can declare a few no-modifier function keys for
local commands, e.g. `F2` edit selected row, `F8` duplicate row, `F9` open
picker, with `hotkey_boundary:true` on the widget root:

```html
<div data-smark='{"hotkey_boundary":true}'>
  <button data-smark='{"action":"custom.edit","hotkey":"--F2"}'>Edit</button>
  <button data-smark='{"action":"custom.duplicate","hotkey":"--F8"}'>Duplicate</button>
</div>
```

Function keys rarely conflict with text entry, are not discoverable via the
Ctrl gesture but easy to advertise in a toolbar/help, and stay confined to the
widget by the boundary. This is a much more "normal" fit than a calculator
because it is a small number of auxiliary commands rather than full key
capture.

### Good fit with care: bounded widget command keys

A focused list/grid panel may use `Delete`, arrows, or `Enter` as
no-modifier/alt/shift commands when focus is inside the widget, provided the
boundary is set and the author avoids conflicting with text editing inside it.

### Edge case: calculator keypad

Under this syntax, a calculator's buttons would declare inline no-modifier
hotkeys (`"--1"`, `"--+"`, `"--Enter"`, …) and the singleton would set
`hotkey_boundary:true` once:

```html
<div data-smark='{"type":"input","name":"display","hotkey_boundary":true}'>
  <button data-smark='{"action":"import","data":"1","hotkey":"--1"}'>1</button>
  <button data-smark='{"action":"import","data":"+","hotkey":"--+"}'>+</button>
</div>
```

This is compact per trigger, but repeating prefixes on ~20 buttons is more
verbose than adding a single `hotkey_modifier:""` in the earlier proposal. It
would likely make the minimalist calculator less minimalist, and an
intermediate example would add noise.

The keydown-based supercalculator still cannot be cleanly replaced:

- The simple calculator intentionally lets users type digits directly into
  the display while using Ctrl hotkeys for operations. Adding no-modifier
  digit/operator hotkeys would capture those keys and change that UX.
- The supercalculator intentionally captures keypad keys, prevents native
  caret editing, normalizes aliases (`Enter` => `=`, `Delete` => clear,
  lowercase), ignores unrelated keys (leaving Tab/browser behavior alone), and
  uses one explicit `updateDisplay()` reducer for both button and keyboard
  paths.
- Hotkeys match declared keys and click triggers; they do not provide a general
  pass-through/alias/reducer model.

Conclusion: prefixed hotkeys could enable a purpose-built declarative keypad,
but they do not improve either calculator example as currently designed. Keep
the existing split: minimal SmarkForm-native hotkeys/import example +
explicit `keydown` example for free-form keyboard UX.

## Documentation requirements (if implemented)

- Document the prefix grammar in `docs/_accessibility/hotkeys.md` and the
  trigger reference, including the lone-`"-"` legacy rule and `"---"` for
  no-modifier minus.
- Strong **DANGEROUS** warning for `"--"` (no-modifier) prefixes: captures
  normal typing, no pass-through/reinjection by default, developer owns
  consequences.
- Clearly contrast bare `"+"` (discoverable, no boundary) vs `"c-+"`
  (same key combo, no reveal, boundary required).
- Document mandatory boundary, its error, and inheritance of the boundary
  option.
- Document non-discoverability of prefixed hotkeys and author responsibility
  for advertising them.
- Include the bounded function-key command example as the primary use case;
  cross-link the calculator examples as an edge case, not the model to copy.

## Implementation touch points (if implemented)

- `src/lib/hotkeys.js`: parse prefix, derive modifier + key part, skip
  prefixed triggers in reveal, filter activation by boundary, enforce the
  boundary requirement, and preserve Ctrl/Alt level-2 behavior.
- Trigger/component option plumbing for the boundary option and render-time
  error reporting (with trigger/component path).
- `docs/_accessibility/hotkeys.md`, trigger reference, and error-code
  reference docs.
- Tests: all existing hotkey tests (especially `"-"` triggers) must remain
  green; add coverage for each prefix, missing-boundary error, containment
  (no leak outside boundary), reveal exclusion, and shift/alt key normalization.

## Recommendation

Keep this as a proposal; do not implement now.

Compared with the earlier `hotkey_modifier` property, this inline prefix syntax
is simpler (no modifier property or inheritance), makes dangerous opt-ins
visible per trigger, and cleanly ties discoverability to the default syntax.
The two things to settle before coding are:

1. The exact boundary option and how/when the missing-boundary error is thrown.
2. Shift/Alt `KeyboardEvent.key` matching normalization.

Once those are decided, implementation can be done with low regression risk to
existing bare hotkeys.
