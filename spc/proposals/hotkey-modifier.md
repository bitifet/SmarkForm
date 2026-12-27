# Configurable Hotkey Modifier (Proposal)

Status: Draft proposal (not implemented). Keep for future consideration; do not
implement before the hotkey-boundary/leakage semantics are clearly designed.

## Summary

SmarkForm trigger hotkeys are currently activated with `Ctrl` (and `Ctrl+Alt`
for second-level disambiguation). This is a good default: discoverable,
conflict-aware, and safe around text input.

This proposal adds an opt-in way to configure which modifier a hotkey uses,
including the empty string (`""`) for no-modifier keys. The feature would be
useful for confined, keyboard-driven widgets where a modifier would be awkward,
but it is intentionally **dangerous** when used without a boundary and must not
change existing behavior.

## Motivation

Some focused interfaces benefit from direct key commands (function keys, Delete,
arrows, or keypad-like commands) without requiring `Ctrl`. Today, that pushes
authors toward imperative `keydown` handlers.

A declarative option could keep the source of truth on trigger components (the
same trigger can be clicked and keyed), while reusing SmarkForm's existing
trigger/action wiring and context model.

At the same time, the calculator examples showed that this feature is not a
general replacement for explicit key capture. It is a niche, opt-in capability
that needs strong guardrails.

## Goals

- Allow trigger hotkeys to use a configurable modifier.
- Preserve current behavior completely when the option is not used.
- Make no-modifier/alternate-modifier hotkeys possible for confined use cases.
- Reuse existing trigger/action declarations (SSOT) where appropriate.
- Keep the feature explicit and strongly documented.

## Non-goals

- Replacing SmarkForm's `keydown` event for general key-capture UIs.
- Adding key pass-through, remapping, or character reinjection behavior.
- Making no-modifier hotkeys discoverable through the current hold-`Ctrl` UI.
- Supporting `Meta`/`Cmd` in the initial design (browser/OS conflicts).
- Changing the default modifier or any existing hotkey behavior.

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

These behaviors must remain unchanged for existing `ctrl` hotkeys.

## Proposed API

### `hotkey_modifier`

New trigger option. Inheritable through the component tree (read via the normal
option-inheritance mechanism, e.g. `inheritedOption()`), defaulting to `"ctrl"`.

Initial candidate values:

- `"ctrl"` (default): current behavior.
- `"alt"`: Alt-modified hotkey.
- `"shift"`: Shift-modified hotkey.
- `""` (empty string): no modifier. **DANGEROUS**.

Possible later values (only if semantics are fully defined): `"ctrl+shift"`,
`"ctrl+alt"` (already used internally for level-2 reveal), etc. The initial
implementation should keep the set small.

Normalization/case rules should be explicit (e.g. lowercase canonical values).

### Inheritance / ergonomics

Because triggers are leaf components, an inheritable modifier is convenient and
low-risk structurally: a container can set it once instead of repeating it on
every trigger.

```html
<div data-smark='{"type":"input","name":"display","hotkey_modifier":""}'>
  <button data-smark='{"action":"import","data":"1","hotkey":"1"}'>1</button>
  <button data-smark='{"action":"import","data":"+","hotkey":"+"}'>+</button>
</div>
```

This does **not** solve scope leakage by itself; it only avoids repetition.

## Main design problem: outward leakage

This is the key blocker to resolve before implementation.

SmarkForm hotkey discovery is outside-in: a trigger can be active when focus is
in an ancestor or sibling scope, depending on context resolution. That is useful
for normal `Ctrl` shortcuts, but dangerous for no-modifier (or non-default)
shortcuts: a calculator/list widget embedded in a larger form could steal keys
while the user is typing elsewhere in that larger form.

### Candidate solutions

1. **Restrict non-default modifiers to local scope.**
   Only activate/reveal a hotkey whose effective modifier is not the default
   when focus is inside the component scope that defines/owns that modifier.
   Simple in intent, but "inside" and "owns" need precise definitions.

2. **Explicit hotkey boundary (recommended candidate).**
   Add an inheritable boundary option, e.g. `hotkey_boundary:true` (name TBD),
   meaning hotkeys defined inside the boundary cannot be revealed/activated when
   focus is outside that boundary. This composes with `hotkey_modifier:""` and
   is also useful for containing ordinary `Ctrl` hotkeys in embedded widgets.
   The boundary should affect both activation and reveal.

3. **Per-hotkey scope mode.**
   For example `hotkey_scope:"local" | "context"` (name TBD). More explicit, but
   adds API surface and still needs clear interaction with inherited modifiers.

The proposal should pick one primary mechanism before coding. Option 2 is the
most explicit and least surprising.

### Additional safety questions

- Should `hotkey_modifier:""` be allowed only inside an active hotkey boundary?
  (Safer default; maybe warn/ignore otherwise.)
- Should editable targets (`input`, `textarea`, `select`, contenteditable) be
  excluded from no-modifier hotkey capture unless explicitly opted in? This
  would reduce accidents but may conflict with intentional widget designs.
- How are focusable non-text controls (buttons, links) treated?

## Discoverability and reveal

- `Ctrl`-modified hotkeys keep the current hold-`Ctrl` reveal behavior.
- No-modifier hotkeys are **not discoverable** through the current reveal
  gesture. Documentation must state this clearly.
- Non-`Ctrl` modifiers need an explicit reveal story (different gesture/badge,
  or no reveal). Do not silently display them as `Ctrl+...`.
- `data-hotkey` currently stores the key only. If reveal is supported for
  non-default modifiers, the attribute format/CSS contract must be designed
  carefully (backward compatible with existing `attr(data-hotkey)` usage where
  possible).
- A no-modifier hotkey is a command shortcut, not a self-advertising UI label.
  Authors must provide their own affordance when needed.

## Interaction with existing behavior

- **Default unchanged:** no `hotkey_modifier` => behaves exactly as today.
- **Ctrl+Alt level 2:** current code uses Alt as a reveal/disambiguation level.
  Any modifier design must not break this path.
- **Browser defaults:** matched hotkeys prevent default/stop propagation. This
  is already true; for no-modifier keys it becomes more consequential.
- **No pass-through:** intentionally none. Binding a key means capturing it.
- **No reinjection:** intentionally none. If an author wants to conditionally
  reinsert text, they should use `keydown`.
- **Meta/Cmd:** out of scope initially.

## Candidate use cases

### Good fit: function-key commands in a bounded form area

A dense data-entry/list UI can use function keys for local commands, e.g.
`F2` edit row details, `F8` duplicate row, `F9` open picker. Function keys have
little conflict with text entry and are a plausible no-modifier command set.

This is still best with a boundary/scope rule so the keys only apply while focus
is inside the relevant widget.

### Good fit: bounded widget command keys (with care)

A focused list/grid/panel widget may use `Delete`, `Enter`, or arrows for
commands when focus is inside the widget and not inside an editable text field.
This is common app behavior, but it requires clear scope rules and author
awareness.

### Edge case: calculator keypad

The calculator examples are form-adjacent but app-like. A no-modifier hotkey
could make a declarative command-pad version possible (same trigger/import
source of truth), especially if the calculator is treated as a bounded command
surface.

However, this does **not** make the keydown calculator obsolete:

- The simple hotkey calculator currently lets users type digits directly into
  the display while using `Ctrl` hotkeys for operations. Adding no-modifier
  digit/operator hotkeys would capture those keys and change that UX.
- The supercalculator intentionally captures keypad keys, prevents native caret
  editing, normalizes aliases (`Enter` => `=`, `Delete` => clear, lowercase),
  ignores unrelated keys (leaving Tab/browser behavior alone), and uses one
  explicit `updateDisplay()` reducer for both button and keyboard paths.
- Hotkeys match declared keys and click triggers; they do not provide a general
  pass-through/alias/reducer model.

Conclusion: no-modifier hotkeys might help a purpose-built declarative keypad,
but they would likely make the minimalist example less minimalist, and an
intermediate example would add noise. The existing split should remain:
minimal SmarkForm-native hotkeys/import example + explicit keydown example for
free-form keyboard UX.

## Documentation requirements (if implemented)

- Add a strong **DANGEROUS** warning for `hotkey_modifier:""`.
- Document that default behavior is unchanged.
- Document scope/boundary rules and the outward-leak risk.
- Document non-discoverability / reveal behavior.
- State that developers own consequences (captured keys, no reinjection).
- Include a bounded normal use case (e.g. function-key commands in a bounded
  widget) and the calculator caveat.
- Cross-link the calculator examples as an edge case, not the primary model.

## Implementation touch points (if implemented)

- `src/lib/hotkeys.js`: activation, modifier matching, reveal, boundary/scope
  filtering, and compatibility with current Ctrl/Alt level behavior.
- Trigger/component option plumbing for `hotkey_modifier` and boundary option.
- `docs/_accessibility/hotkeys.md` and trigger reference docs.
- Tests: existing hotkey tests must remain green; add coverage for default
  unchanged, no-modifier capture, boundary leak prevention, editable/focus edge
  cases, and reveal behavior.
- CSS/docs examples: avoid implying no-modifier keys show a `Ctrl+` badge.

## Recommendation

Keep this as a proposal. Do not implement now.

If revisited, first produce a concrete design for the boundary/scope mechanism
and reveal semantics. Only then implement code. The leakage problem is solvable,
but it should be solved deliberately, not as an afterthought.
