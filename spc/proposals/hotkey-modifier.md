# Configurable Hotkey Modifier (Proposal)

Status: Draft proposal (not implemented)

## Motivation

SmarkForm trigger hotkeys are currently activated with `Ctrl` (and `Ctrl+Alt`
for second-level disambiguation). This is a good default: it is discoverable
(hold `Ctrl` to reveal hints), conflict-aware, and safe around text input.

Some niche interfaces, such as the calculator examples in
`docs/_guides/beyond_forms.md`, would benefit from declaring ordinary keys as
trigger shortcuts without requiring `Ctrl`. The keydown-based calculator works,
but it moves key handling into imperative code. A declarative opt-in could keep
the SSOT on trigger components while preserving the existing import/action
structure.

## Goals

- Allow trigger hotkeys to use a configurable modifier.
- Preserve current behavior completely when the option is not used.
- Support calculator-like cases where keys should act as direct commands.
- Keep the feature explicit and strongly documented.

## Non-goals

- Replacing SmarkForm's `keydown` event for general key-capture UIs.
- Making no-modifier hotkeys discoverable through the current Ctrl-reveal UX.
- Adding pass-through/remapping behavior. If a developer binds `a` as a
  no-modifier hotkey, capturing it is intentional.

## Proposed API

### `hotkey_modifier`

A new trigger option, inheritable through the component tree
(`inheritedOption`), defaulting to `"ctrl"`.

Allowed values (initial proposal):

- `"ctrl"` (default): current behavior.
- `"alt"`: Alt-modified hotkey.
- `"shift"`: Shift-modified hotkey.
- `"ctrl+alt"`: reserved for compatibility with current level-2 behavior; needs
  explicit semantics.
- `""` (empty string): no modifier. **DANGEROUS**.

The empty string must be documented as dangerous because it can capture normal
typing and browser keys. It is intended for confined, purpose-built interfaces
(function keys, calculator pads, modal command surfaces), not ordinary forms.

Because the option is inheritable, a container such as a calculator singleton
could set it once:

```html
<div data-smark='{"type":"input","name":"display","hotkey_modifier":""}'>
  <button data-smark='{"action":"import","data":"1","hotkey":"1"}'>1</button>
  ...
</div>
```

## The outward-leak problem

SmarkForm hotkeys are resolved by focus context and can be active from
ancestor/sibling scopes (outside-in discovery). That is useful for normal
Ctrl shortcuts, but dangerous for no-modifier shortcuts: a calculator embedded
in a larger form could steal keys while focus is elsewhere in that larger form.

This must be solved before implementation.

### Candidate solutions

1. **Restrict non-default modifiers to local scope.** Only activate a hotkey
   whose effective modifier is not `"ctrl"` when focus is inside the component
   scope that defines that modifier. Simple in intent, but "inside" needs a
   precise definition.

2. **Add a hotkey boundary.** A new inheritable option, e.g.
   `hotkey_boundary: true` (name TBD), would prevent hotkeys defined inside the
   boundary from being revealed/activated when focus is outside that boundary.
   This composes with `hotkey_modifier:""` and is also useful for ordinary
   Ctrl hotkeys in embedded widgets.

3. **Per-hotkey scope mode.** For example `hotkey_scope:"local" | "context"`
   (name TBD). More explicit, but more API surface.

The proposal should pick one primary mechanism. Option 2 is the most explicit
and covers both no-modifier and regular hotkey containment.

## Discoverability

- `Ctrl`-modified hotkeys keep the current hold-Ctrl reveal behavior.
- No-modifier hotkeys are **not discoverable** through the Ctrl reveal UI.
  Documentation must state this clearly.
- Non-Ctrl modifiers need a defined reveal story (or an explicit "no reveal"
  rule). Do not silently reuse the `Ctrl+` badge.
- The `data-hotkey` attribute currently stores the key only; badge rendering is
  CSS-owned. Docs/examples would need modifier-aware patterns.

## Implementation notes

Likely touch points:

- `src/lib/hotkeys.js`: activation condition, key matching, reveal
  behavior, and boundary filtering.
- Trigger option handling / docs for `hotkey` and the new options.
- `docs/_accessibility/hotkeys.md`: strong danger note, scope/boundary rules,
  and calculator example.
- `test/type_trigger.tests.js` or a dedicated hotkeys test.

Existing behavior must remain unchanged when `hotkey_modifier` is absent or
`"ctrl"`.

## Calculator assessment

A no-modifier hotkey feature could remove the need for a manual `keydown`
handler in the simple calculator *if* boundary/scope is solved and the example
is designed as command buttons (not free typing into the display). It would not
fully replace the keydown version's explicit pass-through/normalization model:

- The keydown version intentionally leaves unrelated keys to the browser.
- It normalizes aliases (`Enter` = `=`, `Delete` = clear) in one reducer.
- It can prevent native display editing while still accepting keypad input.
- It makes the "keyboard capture" UX explicit.

Recommendation: keep the keydown example as the UX-friendly/free-keyboard
reference; a future no-modifier hotkey example can show the declarative
alternative once semantics are settled.

## Open questions

- Exact boundary API name and default.
- Should non-default modifiers suppress Ctrl-reveal or use a different reveal?
- How does this interact with current Ctrl+Alt level-2 disambiguation?
- Should modifier values be normalized case-insensitively?
- Should empty-string modifier be allowed only when a boundary is active?
- Should `meta` be supported? (probably not initially; browser/OS conflicts.)
