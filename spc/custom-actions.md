# SmarkForm Custom Actions v2 — Implemented Specification

> **Status:** implemented contract. This specification records the final custom-
> action API and removal lifecycle. Recursive `**` matching remains out of
> scope. The user-facing guide is
> [`docs/_advanced_topics/custom_actions.md`](../docs/_advanced_topics/custom_actions.md).

## 1. Purpose

Custom actions let application code attach behavior to SmarkForm triggers. The
API uses type-qualified registrations and optional per-component setup and
teardown hooks. Registration options also support a literal trigger-path
allowlist.

The design aims to:

- keep built-in action resolution unchanged;
- make custom actions explicit and namespaced by component type;
- resolve a custom action to the nearest eligible component context;
- let reusable custom behavior own resources for a component's lifetime;
- clean up every SmarkForm component in a removed subtree without recursively
  removing descendant DOM nodes or replaying visual exit animations.

## 2. Current behavior and compatibility baseline

Before the typed custom-action implementation,
`SmarkForm.registerCustomAction(name, handler)` registered a handler on the
class-wide custom-action registry. When a root form is constructed, that
registry is merged into the root component's internal action table and handlers
are bound to that root. Trigger lookup walks from the trigger through its
ancestors and selects the nearest component with a matching action; the root's
custom action is consequently a fallback. Custom actions do not use the
built-in `@action` wrapper and do not emit `BeforeAction_*` or `AfterAction_*`
events.

Commit `c162e7de` removed an older `targetType:action` syntax from all actions.
It was undocumented and unused, and type-filtered lookup could change which
ancestor received an existing built-in action. This proposal restores a
type-qualified form **only for custom actions**. Built-in action names and their
nearest-ancestor resolution remain unqualified and unchanged.

## 3. Registration and action-name grammar

The supported custom-action registration form is:

```js
SmarkForm.registerCustomAction(
    "form:catalog.toggleDialog",
    handler,
    {
        setup,
        teardown,
        allowedPaths: ["/foo/bar", "baz/qux"],
    },
);

SmarkForm.registerCustomAction(
    "*:catalog.toggleDialog",
    genericHandler,
);
```

The same qualified name is used by a trigger:

```html
<button data-smark-action="form:catalog.toggleDialog">Edit</button>
```

`setup`, `teardown`, and `allowedPaths` are options properties rather than
positional arguments after `handler`.

Grammar:

- `<type>` is a registered SmarkForm component type, or `*` for a wildcard
  registration/query.
- `<custom-action-name>` is a non-empty custom identifier. Applications and
  libraries should include their own namespace in this part (for example,
  `catalog.toggleDialog`) to avoid collisions with other custom-action
  registrations.
- A colon in an `action` value denotes custom-action dispatch. Built-in actions
  remain unqualified (for example, `removeItem`, `export`, `clear`).
- A custom action without a type qualifier is invalid. This prevents a custom
  action from silently sharing the built-in action namespace.
- Duplicate registration of the same qualified name is an error; registration
  must not silently overwrite an earlier handler.
- Registration still occurs before constructing forms that use the action.

The custom registry is separate from the component built-in action table. A
custom handler cannot replace a built-in method by registering a matching
unqualified name.

## 4. Context discovery and precedence

The trigger's containing component is the first context candidate; the trigger
component itself is not a candidate. Candidates then proceed through its
ancestors toward the root. The resolved component is exposed as `context` to
callbacks. The trigger remains available as `origin`.

### Type-specific trigger

For `form:catalog.toggleDialog`, consider only enclosing components whose type
is `form`, nearest first. Resolve only the matching type-specific registration;
do not fall back to `*:catalog.toggleDialog`. If no eligible `form` context has
the action, trigger dispatch raises `UNKNOWN_ACTION`.

### Wildcard trigger

For `*:catalog.toggleDialog`, consider enclosing components of any type,
nearest first. At each candidate, try the registration for that candidate's
exact type first, then the wildcard registration. The first eligible action
wins. This gives a local type-specific implementation precedence over a generic
one without allowing a more distant component to unexpectedly beat a nearer
context.

If the search reaches the root without an eligible registration, trigger
dispatch raises `UNKNOWN_ACTION`.

### Explicit `context` and `target`

The existing trigger `context` path continues to identify a component using the
documented path rules. If supplied, it does not fall back to ancestor discovery.
The resolved context must satisfy the action's type qualifier and have an
eligible registration, or dispatch raises `UNKNOWN_ACTION`. An explicit
wildcard `context` retains the existing multi-context behavior: dispatch to
eligible matches in order.

The existing `target` option remains a SmarkForm component path resolved from
the action context. It is not a selector for arbitrary DOM nodes. Custom
handlers can inspect `context.targetNode`, `target.targetNode`, and
`origin.targetNode` to reach unmarked DOM such as a native `<dialog>`.

## 5. Callback contract and state scopes

Custom actions accept an optional options object:

```js
SmarkForm.registerCustomAction(name, handler, options?);
```

`options.setup` and `options.teardown` are independently optional lifecycle
callbacks. `options.allowedPaths`, when supplied, limits the trigger locations
for that registration; it does not change setup/teardown scope lifetimes.

### Allowed trigger paths

- An absolute allowed path starts with `/` and matches the trigger's enclosing
  component path exactly.
- A relative allowed path matches a suffix of that path by complete component
  segments. For example, `baz/qux` allows `/baz/qux` and `/foo/baz/qux`.
- Paths are literal; wildcard characters and `.`/`..` segments are rejected.
- Omitting `allowedPaths` allows any trigger path; an empty array allows none.
- A path-ineligible registration is skipped. Existing type and wildcard
  resolution continues; an unmatched typed or single-context trigger reports
  `UNKNOWN_ACTION`, while an explicit multi-context wildcard skips disallowed
  contexts.

### Setup

- `setup` runs once for each component instance eligible for this registration,
  after that component has rendered and its children are ready.
- It receives an options object containing at least `{action, context, root}`.
- Setup may be asynchronous.
- Its `this` value is a shared scope object containing three distinct mutable
  state objects: `this.global`, `this.root`, and `this.component`.
- The scopes have these lifetimes:
  - `global`: one per custom-action registration, shared across forms;
  - `root`: one per registration per SmarkForm root;
  - `component`: one per registration per eligible component instance.
- The scope object also exposes `this.context` (the resolved component) and
  `this.rootForm` (the SmarkForm root). These references are not state objects.
- Setup may return an object to shallow-merge into `this.component`. Returning
  `false` declines this registration for that component; `undefined` means
  eligible with an empty state object. A declined component receives no handler
  or teardown for that registration. For a wildcard query, discovery may still
  try the wildcard registration on that same candidate before moving outward.
- If setup is omitted, the registration is eligible solely according to its
  type and the action-discovery rules.

### Trigger handler

The handler retains the `(data, options)` call shape. `options` contains the
ordinary trigger data, including `action`, `origin`, `context`, and `target`.
The handler's `this` is the same `{global, root, component}` scope object created
for that eligible component instance. It is no longer bound to the root form;
the actual root component is available through the callback context.

Custom handlers remain outside the built-in action lifecycle wrapper and do not
automatically emit `BeforeAction_*` / `AfterAction_*` events.

### Teardown

- `teardown` is optional and receives the component state object as its only
  positional argument; its `this` is the same scope object used by setup and
  handler. If setup is omitted but teardown is provided, teardown receives an
  empty component state object.
- It runs for each successfully set-up component instance during subtree
  removal, while that component's `targetNode` is still connected.
- Teardown is not called for a registration whose setup declined eligibility.
- Teardown may be asynchronous.

Setup-returned state belongs to the custom-action scope, not the general trigger
options object. This avoids collisions with framework-owned options such as
`origin`, `context`, `target`, and `action`.

## 6. Removal lifecycle

### `beforeUnrender` remains unchanged

`beforeUnrender` remains the visual/exit-animation hook. It runs once for the
component whose root is being unrendered, bubbles as it does today, and remains
non-cancelable. Its handlers may await animation time before removal continues.
This event is not a descendant-cleanup hook; descendant components do not each
receive it.

### New `beforeRemoval` event

After the root's `beforeUnrender` handlers complete, SmarkForm traverses the
component subtree and emits `beforeRemoval` for the component being removed and
each SmarkForm component beneath it. The event is non-cancelable and uses the
event system's default bubbling behavior. Each event's `context` identifies the
individual component being prepared for removal. A listener on an ancestor may
therefore observe one event per descendant, not just one event per removed row.

The traversal is a cleanup notification only. SmarkForm removes the subtree's
root DOM node once; it does not call `unrender()` recursively on children and
does not replay descendant exit animations.

Custom-action teardown callbacks run during this cleanup phase. The selected
draft order is depth-first, children before parents, so descendant resources can
be released while ancestor DOM is still present. For each component, its
`beforeRemoval` event is emitted before that component's custom-action teardown
callbacks. All subtree DOM remains connected until the cleanup pass completes.

### Removal failures

The cleanup pass must attempt every applicable teardown and `beforeRemoval`
notification even if one callback throws. The item DOM and list component
collection must remain consistent. Failures are reported after structural
removal/bookkeeping completes, using an aggregate error or equivalent console-
visible reporting. Setup failures use the render-error path and must not leave
the component's `rendered` promise unresolved.

`beforeUnrender` is not cancelable, so there is no cancellation branch between
the two events in this version. A rejected `beforeUnrender` handler continues to
abort unrender according to current awaited-event behavior; cleanup does not run
unless that phase completes successfully.

## 7. Explicit non-goals and future extensions

- Do not reintroduce type filtering for built-in actions.
- Do not add recursive `**` path matching in this version.
- Do not recursively remove descendant DOM nodes as part of cleanup.

The existing `find()` implementation supports `*`/`?` matching of component
names at path levels, but `**` is not currently a recursive globstar. A future
extension may define `**` as matching zero or more component levels, with
explicit semantics for empty matches, multiple matches, and traversal limits.

## 8. Required validation

Tests must cover:

- type-specific, wildcard, and explicit-context discovery;
- absolute exact and relative suffix matching for `allowedPaths`, including
  rejection of disallowed trigger locations and invalid path entries;
- exact-type-before-wildcard precedence at one candidate and nearest-context
  precedence across candidates;
- `UNKNOWN_ACTION` for unmatched typed custom actions and duplicate registration;
- setup once per eligible component, setup decline, state isolation across
  components and roots, and optional setup/teardown;
- teardown access to connected DOM, cleanup of open dialogs, and error handling;
- `beforeUnrender` staying once-per-root and visually unchanged;
- `beforeRemoval` reaching root and every descendant, bubbling, non-cancelability,
  and not removing child DOM individually;
- nested list/item removal, import-driven removal, and animation timing;
- compatibility of all existing built-in triggers and current trigger path rules.

## 9. Implementation map

The maintained implementation and regression coverage are located in:

- `src/lib/custom_actions.js` — registration validation, `allowedPaths`, scoped
  setup/teardown state, and lifecycle cleanup.
- `src/main.js` — public `SmarkForm.registerCustomAction()` API.
- `src/types/trigger.type.js` — custom-action discovery, precedence, context,
  and dispatch.
- `src/lib/component.js` and `src/types/list.type.js` — removal events,
  teardown traversal, and list bookkeeping.
- `test/custom_actions.tests.js` and `test/component_removal.tests.js` — focused
  API, lifecycle, error, and removal tests.
- `docs/_advanced_topics/custom_actions.md` — author-facing API reference.

The implementation plan was a time-bounded coordination document for this work;
its proposed agent assignments and target dates are no longer active.
