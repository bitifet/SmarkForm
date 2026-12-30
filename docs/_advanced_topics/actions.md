---
title: "Actions"
layout: chapter
description: "Reference for every built-in SmarkForm action: global and field-specific behaviors, options, auto-disabling rules, and lifecycle events."
permalink: "/advanced_topics/actions"
nav_order: 2
---

{% include links.md %}

# {{ page.title }}

<details class="chaptertoc">
<summary><strong>📖 Table of Contents</strong></summary>

  {% include chaptertoc/actions.html depth=3 %}

</details>

## What Is an Action?

{{ site.data.definitions.actions.intro }}

An **action is a function**, not a component. Field components provide functions
such as `clear`, `import`, or `addItem`; a trigger component names one of those
functions and dispatches it to the component resolved as its context. The
context performs the action, while an optional target identifies another
component the function acts on or exchanges data with.

A [trigger]({{ "/component_reference/trigger" | relative_url }}) names an
action in its `data-smark` object — or with the shorthand
`data-smark-action="<name>"`:

```html
<button data-smark='{"action":"clear"}'>Clear</button>
<button data-smark-action="clear">Clear</button>
```

The same action functions are callable in JavaScript through the provider
component's `actions` map, which dispatches the action and emits its
`BeforeAction_*` and `AfterAction_*` events:

```js
await myForm.find('/profile').actions.clear();
```

Calling the raw method (`myForm.find('/profile').clear()`) skips that wrapper.
The [Trigger reference]({{ "/component_reference/trigger" | relative_url }})
covers trigger components, context/target resolution, and dispatch; this page
catalogs the functions components provide.

### Common Options

  * {{ site.data.definitions.actions.options.origin }}
  * {{ site.data.definitions.actions.options.context }}
  * {{ site.data.definitions.actions.options.target_export }}
  * {{ site.data.definitions.actions.options.target_import }}
  * **data:** Action-specific payload; replaced by the target's `export()` when
    `target` is used with `import` (or by the exported value of `origin` with
    `import_from_target`).
  * **focus:** (boolean, default `true` for triggers) Focus the target component
    after the action completes.
  * **silent:** (boolean, default `false`) Suppress `BeforeAction_*` and
    `AfterAction_*` events.
  * **set_default:** (boolean, default `true` on `import`) Update the field's
    `defaultValue`, which `reset()` restores.

## Global Actions

All field types inherit `clear` and `reset` from `SmarkField`; `form` and every
type derived from it (`input`, `number`, `date`, `time`, `datetime-local`,
`color`, `radio`, `file`, `image`, `audio`, `video`) also provide `export`,
`import`, and `submit`.

| Action | What it does |
|--------|--------------|
| `clear` | Imports the type-level empty value with `set_default:false`, ignoring configured defaults. Form `{}` passes `undefined` to omitted children; list `[]` removes rows above `min_items` and resets retained minimum rows to their own defaults. |
| `reset` | Imports `undefined`, restoring `defaultValue` — the initial `value` option or the last import with `set_default:true`. |
| `export` | Returns the field's value: object for forms, array for lists, typed/coerced value for inputs, self-describing data URL or JSON object for media fields. `export_empties` controls whether empty children/rows are included. Can pipe to `target.import()` via `target`. |
| `import` | Accepts a value matching the field's type; `undefined` restores the default. Forms require a plain object (or JSON string); lists wrap scalar values into an array. Updates `defaultValue` unless `set_default:false`. Can read from `target.export()` via `target`. |
| `submit` | Exports the root form and submits it using native form encoding (`application/x-www-form-urlencoded` by default), honoring `formaction`/`formmethod`/`formenctype`/`formtarget` on the submitter. JSON encoding requires root-level `enable_json_encoding:true`. Always dispatches on the root form. |

See [Data Import & Export]({{ "/guides/data_import_and_export" | relative_url }}#default-values-clear-and-reset)
for the difference between `clear` and `reset`, and
[Form Actions]({{ "/component_reference/form" | relative_url }}#actions)
for form-specific details.

### Empty-State Disabling of `clear` Triggers

A `{"action":"clear"}` trigger is automatically **disabled** when its context
has nothing left to clear — that is, when `isEmpty()` is `true` or the current
value matches the state recorded by the last `clear()`. It becomes enabled
again as soon as a DOM `change`/`input` event or a programmatic `import()`,
`clear()`, or `reset()` changes the value.

{: .info }
> `clear()` imports the type-level empty state without changing a child's own
> configured default. A field such as `<input type="color" value="#3498db">`
> therefore still holds `#3498db` after clearing; the cleared-state check keeps
> its `clear` trigger disabled until the field differs from that cleared state.

## Field-Specific Actions

### Form Actions

`form` implements `export`, `import`, and `submit` (delegated to the root form),
and inherits `clear` and `reset`. Options for each are documented in
[«form» Component Type]({{ "/component_reference/form" | relative_url }}#actions).

### List Actions

`list` inherits `clear` and `reset` and adds structural actions. See
[«list» Component Type]({{ "/component_reference/list" | relative_url }}#actions)
for complete examples and option lists.

  * **`addItem`** — Inserts a new item (`target`, `position:"after"|"before"`,
    `source`, `data`, `autoscroll`, `failback:"throw"|"none"`, `silent`).
    Automatically disabled when `children.length >= max_items`.
  * **`removeItem`** — Removes an item (`target`, `preserve_non_empty`,
    `autoscroll`, `failback:"throw"|"clear"|"none"`, `silent`). Automatically
    disabled at `min_items`, **except** with `failback:"clear"`: at `min_items`
    that action delegates to the target item's `clear` action (silently) instead
    of removing the item. Its trigger is disabled while the item that would be
    cleared has nothing to clear, and re-enabled when the item gets a value.
  * **`next` / `previous`** — Move an item one position within a `sortable:true`
    list (`depth:0`) or to the next/previous eligible sibling list
    (`depth > 0`). Disabled when no valid candidate exists; bounded by
    `min_items`, `max_items`, and `moving_depth`. See
    [List Keyboard Movement]({{ "/accessibility/keyboard_navigation" | relative_url }}).
  * **`count` / `position`** — Lightweight actions returning the item count
    (`delta`) or an item's numeric position (`target`, `offset`). Their presence
    allows reinjecting list contents from triggers.

Lists also accept `clear` and `import` of an array: rows above `min_items` are
removed and retained minimum rows reset to their own defaults. With
`min_items:0` a list can become completely empty.

### Input Actions

`input` implements `export` and `import`, and inherits `clear` and `reset`.
Text-like values export as strings; generic checkbox inputs export booleans.
See [«input» Component Type]({{ "/component_reference/input" | relative_url }}).

### Number, Date, Time, and Color Actions

These types inherit the input actions and specialize import/export coercion for
their native values; they add no separate built-in actions. See
[number]({{ "/component_reference/number" | relative_url }}),
[date]({{ "/component_reference/date" | relative_url }}),
[time]({{ "/component_reference/time" | relative_url }}),
[datetime-local]({{ "/component_reference/datetime-local" | relative_url }}),
and [color]({{ "/component_reference/color" | relative_url }}).

### Radio and Select Actions

These types inherit `export`, `import`, `clear`, and `reset`; their values
represent the selected option or radio value. See
[radio]({{ "/component_reference/radio" | relative_url }}) and
[select]({{ "/component_reference/select" | relative_url }}).

### File and Media Actions

`file` and its derived media types keep the same `import`/`export` value
contract. They add **`download`**; **image**, **audio**, and **video** also add
**`rename`**; **audio** and **video** add **`pick`** to open the native file
picker. See [file]({{ "/component_reference/file" | relative_url }}#downloading-a-file),
[image]({{ "/component_reference/image" | relative_url }}),
[audio]({{ "/component_reference/audio" | relative_url }}), and
[video]({{ "/component_reference/video" | relative_url }}).

## Action Reference Table

| Action | Available on | Key options / data | Auto-disabled when |
|--------|--------------|--------------------|--------------------|
| `clear` | All fields | `context`, `origin`, `focus`, `silent` | Context `isEmpty()` or equals its cleared state |
| `reset` | All fields | `context`, `origin`, `focus`, `silent` | — |
| `import` | `form`, `list`, `input` and derived types | `data`, `target`, `set_default`, `focus`, `silent` | — |
| `export` | `form`, `list`, `input` and derived types | `target`, `export_empties`, `focus`, `silent` | — |
| `submit` | All `form`-derived types (runs on root) | `submitter`, `data`, `focus`, `silent` | — |
| `addItem` | `list` | `target`, `position`, `source`, `data`, `autoscroll`, `failback`, `silent`, `multiple` | `children.length >= max_items` |
| `removeItem` | `list` | `target`, `preserve_non_empty`, `failback`, `autoscroll`, `silent` | At `min_items` (unless `failback:"clear"`, then when the clear target has nothing to clear) |
| `next` | `list` | `depth`, `target`, `focus`, `silent` | No valid destination / `min_items` or `max_items` reached |
| `previous` | `list` | `depth`, `target`, `focus`, `silent` | No valid destination / `min_items` or `max_items` reached |
| `count` | `list` | `delta` | — |
| `position` | `list` | `target`, `offset` | — |
| `download` | `file`, `image`, `audio`, `video` | `filename`, `context`, `origin`, `focus`, `silent` | — (empty field is a no-op) |
| `rename` | `image`, `audio`, `video` | `context`, `origin`, `focus`, `silent` | — |
| `pick` | `audio`, `video` | `context`, `origin`, `focus`, `silent` | — |

{: .hint }
> Disabled buttons stay visually distinct thanks to the shared disabled-button
> baseline in sampletab previews, and disabled triggers also ignore their
> [hotkeys]({{ "/accessibility/hotkeys" | relative_url }}).

## Lifecycle and Custom Actions

Every built-in action is wrapped by `@action`, which emits
`BeforeAction_<name>` (cancellable with `preventDefault()`) and
`AfterAction_<name>` unless `options.silent` is set. Application-specific
actions can be added with `SmarkForm.registerCustomAction()` using qualified
`<type>:<namespace.action>` or `*:<namespace.action>` names.

See [Events]({{ "/guides/events" | relative_url }}#action-lifecycle-events),
[Custom Actions]({{ "/advanced_topics/custom_actions" | relative_url }}),
[Trigger]({{ "/component_reference/trigger" | relative_url }}), and the
[Developer Cheatsheet]({{ "/component_reference/cheatsheet" | relative_url }}#actions).
