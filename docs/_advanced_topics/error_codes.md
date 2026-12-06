---
title: "Error Codes"
layout: chapter
description: "Reference SmarkForm's named errors, their causes and recovery guidance for rendering, imports, mixins, media and actions."
permalink: "/advanced_topics/error_codes"
nav_order: 99
redirect_from:
  - "/advanced_concepts/error_codes"
---


{% include links.md %}

# {{ page.title }}

<details class="chaptertoc">
<summary>
<strong>📖 Table of Contents</strong>
</summary>

  {% include chaptertoc/error_codes.html depth=3 %}

</details>


## Overview

SmarkForm uses named error codes so that application code can distinguish error
causes programmatically.  Every error thrown by SmarkForm's `renderError`
helper includes:

* `code` — the constant string identifier listed in this reference.
* `message` — a human-readable explanation of what went wrong.
* `path` — the component path (e.g. `/person/firstName`) where the error occurred.

Errors fired through the event system (e.g. when a list tries to exceed
`max_items`) are delivered as `"error"` events carrying `{ code, message }`
rather than thrown exceptions; you can intercept them with an `onError`
listener.

---

## Component (Core)

These errors come from the core component lifecycle in `src/lib/component.js`.

### `INVALID_PARENT`

A SmarkForm component was constructed without a valid SmarkForm parent.  This
is an internal consistency error that should not occur in normal usage.

---

### `CUSTOM_ACTION_SETUP_ERROR`

A custom-action `setup` callback threw, rejected, or returned a value other than
an object, `false`, or `undefined` while a component was rendering. Any earlier
custom-action scopes initialized for that component are torn down before the
render error is handled.

**Fix:** Check the setup callback and return a state object, `false` to decline
that registration for the component, or `undefined` for an empty state. See
[Custom Actions]({{ "/advanced_topics/custom_actions" | relative_url }}#setup-and-teardown)
for the callback contract and cleanup behavior.

---

### `INVALID_OPTIONS_OBJECT`

The `data-smark` attribute value is neither a valid JSON object nor a plain
type-name shorthand (a string matching `[A-Za-z0-9_-]+`).

**Example:** `data-smark='not-json-but-has-spaces'`

**Fix:** Use a valid JSON object (`data-smark='{"type":"input"}'`) or a bare
type name (`data-smark="input"`).

---

### `SINGLETON_OPTION_CONFLICT`

A Singleton Pattern component and its only child both specify the same
`data-smark` option key.  Options must appear at exactly one level.

**Fix:** Remove the duplicated key from either the parent or child element.

---

### `ACTION_IN_NON_TRIGGER`

A `data-smark` object contains an `"action"` property alongside an explicit
`"type"` that is not `"trigger"`.  Buttons that trigger actions must either
omit `"type"` (it will be inferred as `"trigger"`) or set `"type":"trigger"`
explicitly.

**Fix:** Remove the `"type"` override or change it to `"trigger"`.

---

### `NO_TYPE_PROVIDED`

A non-action element has no determinable type: neither `"type"` was set in
`data-smark`, nor could a type be inferred from the HTML element tag.

**Fix:** Add a `"type"` property to the element's `data-smark` attribute.

---

### `UNKNOWN_TYPE`

The `"type"` string in `data-smark` does not correspond to any registered
SmarkForm component type and is not a mixin reference (i.e. it does not start
with `#`).

**Fix:** Use a valid built-in type name (`"input"`, `"form"`, `"list"`,
`"label"`, `"trigger"`, `"color"`, `"date"`, `"datetime-local"`, `"time"`,
`"number"`, `"radio"`) or a registered mixin reference.

---

### `UNKNOWN_ACTION`

A trigger element specifies an `"action"` that does not exist on the resolved
`context` component.

**Fix:** Verify the `"action"` name is correctly spelled and that the
`"context"` path resolves to a component that exposes that action.

---

## Form

### `REPEATED_FIELD_NAME`

Two or more fields at the same form level share the same `name`.  Field names
within a form must be unique.

**Fix:** Give each field a distinct `"name"` in its `data-smark` options (or
remove the `name` from the duplicate and rely on the auto-generated name).

---

## List

### `LIST_CONTAINS_HTML_TEMPLATE`

A native `<template>` element appears as a direct child of a `list`. Lists
reserve direct children for their role templates; a native template element
cannot be used as one.

**Fix:** Move the mixin definition outside the list and reference it from the
list's item template.

---

### `LIST_DUPLICATE_TEMPLATE`

Two children of a `list` component declare the same template role
(`data-smark='{"role":"item"}'`, `"header"`, `"footer"`, etc.).

**Fix:** Each role may only appear once inside a list.  Remove the duplicate.

---

### `LIST_UNKNOWN_TEMPLATE_ROLE`

A child element of a `list` component has a `data-smark` role that is not
one of the recognised list template roles (`"item"`, `"header"`, `"footer"`,
`"separator"`, `"last_separator"`, `"empty_list"`, `"placeholder"`).

**Fix:** Use a valid role name, or remove `"role"` to default to `"item"`.

---

### `LIST_CONTAINS_ID`

The list `item` template contains one or more elements with an `id` attribute.
IDs inside templates are forbidden because each cloned list item would produce
duplicate IDs in the page, breaking HTML validity.

**Fix:** Remove all `id` attributes from the item template.  Use `class`
or `data-*` attributes for styling and scripting hooks instead.

---

### `LIST_ITEM_TYPE_MISMATCH`

The list declares an `"of"` type option but the item template's root element
has a different type.

**Fix:** Either remove `"of"` from the list options or update it to match the
item template's actual type.

---

### `FIELD_IN_WRONG_LIST_TEMPLATE`

A data field was found inside a list's `"header"` or `"footer"` template.
Only the `"item"` template (and its clones) may contain data fields.

**Fix:** Move all data fields into the item template.  Header and footer
templates are for structural/decorative content only.

---

### `LIST_IMPORT_OVERFLOW` *(event, not exception)*

Delivered as an `"error"` event when `import()` is called with an array
that has more items than the list's `max_items` setting.  Items beyond the
limit are silently discarded after the event fires.

**Handle with:**

```js
const list = await myForm.find('/items');
list.on('error', ({ code, message }) => {
  if (code === 'LIST_IMPORT_OVERFLOW') {
    console.warn('Import truncated:', message);
  }
});
```

---

### `LIST_MAX_ITEMS_REACHED` *(event, not exception)*

Delivered as an `"error"` event when `addItem()` is called but the list
already has `max_items` items and `failback` is `"throw"` (the default).

**Handle with:** Listen for `"error"` events on the list component, or set
`failback: "none"` in the `addItem` call to silently ignore the limit.

---

### `LIST_MIN_ITEMS_REACHED` *(event, not exception)*

Delivered as an `"error"` event when `removeItem()` is called but the list
already has `min_items` items and `failback` is `"throw"` (the default).

**Handle with:** Listen for `"error"` events on the list component, or set
`failback: "none"` (or `"clear"`) in the `removeItem` call.

---

### `LIST_WRONG_ADDITEM_POSITION`

The `position` option passed to `addItem()` is not `"before"` or `"after"`.

**Fix:** Use `position: "before"` or `position: "after"` (the default).

---

## Scalar Fields 

### `VALUE_CONFLICT`

An element has both a `"value"` key in its `data-smark` options **and** an
HTML `value` attribute.  Both cannot be used simultaneously.

**Fix:** Remove one of the two: either the `"value"` from `data-smark` or the
HTML `value=""` attribute.

---


### `NOT_A_SINGLETON`

A form component using the Singleton Pattern (only one child is expected) was
found to contain more than one data field child.

**Fix:** A Singleton must wrap exactly one field.  Remove or relocate extra
fields.

---

### `SINGLETON_TYPE_MISMATCH`

A Singleton component declares a `"type"` in its own `data-smark` that
conflicts with the actual type of its single child field.

**Fix:** Ensure the Singleton wrapper's `"type"` matches the inner field's
type, or omit it and let SmarkForm infer it.

---

### `MASK_NOT_FOUND`

A field's `mask` option names no factory in the scoped or global registry. By
default this is a render error. Setting root option
`smark_mask_throw_on_missing:false` warns and leaves the field unmasked.

**Note:** The option handles missing registrations only. An exception thrown by
a registered factory currently propagates from mask application and is not
wrapped as a SmarkForm error code. See [Field Masking — Error Handling]({{ "/guides/field_masking" | relative_url }}#error-handling).

---

## Native Input Type Validation

These errors mean a SmarkForm scalar type was applied to an incompatible native
input. Use an `<input>` whose `type` matches the declared SmarkForm type:

| Code | Required native input |
|---|---|
| `NOT_A_NUMBER_FIELD` | `<input type="number">` |
| `NOT_A_DATE_FIELD` | `<input type="date">` |
| `NOT_A_TIME_FIELD` | `<input type="time">` |
| `NOT_A_DATETIME_LOCAL_FIELD` | `<input type="datetime-local">` |
| `NOT_A_COLOR_FIELD` | `<input type="color">` |
| `NOT_A_RADIO_FIELD` | `<input type="radio">` |

---

## Media Field Errors

These errors indicate an incompatible element or an invalid media singleton:

| Code | Cause | Fix |
|---|---|---|
| `IMAGE_TYPE_ON_INPUT` | `<input type="image">` was declared as a SmarkForm image field. | Use an `<img>` field or a singleton containing one unnamed `<img>`. |
| `IMAGE_MISSING_IMG` | An image singleton has no inner `<img>` or has the wrong element. | Include exactly one unnamed `<img>` field. |
| `VIDEO_TYPE_ON_INPUT` | A video field was declared on an `<input>`. | Use a `<video>` field or a singleton containing one unnamed `<video>`. |
| `VIDEO_MISSING_VIDEO` | A video singleton has no inner `<video>` or has the wrong element. | Include exactly one unnamed `<video>` field. |
| `AUDIO_TYPE_ON_INPUT` | An audio field was declared on an `<input>`. | Use an `<audio>` field or a singleton containing one unnamed `<audio>`. |
| `AUDIO_MISSING_AUDIO` | An audio singleton has no inner `<audio>` or has the wrong element. | Include exactly one unnamed `<audio>` field. |

---

## Label

### `EXTRA_FIELD_IN_LABEL`

A `label` component found more than one data-field child.  A label can wrap
at most one target field.

**Fix:** Keep only one field inside the label component.

---

### `LABEL_EXPLICIT_TARGET`

A `label` component that wraps its target field also specifies an explicit
`"target"` option in `data-smark`.  These two ways of associating a label
with a field are mutually exclusive.

**Fix:** Either wrap the field directly (no `"target"`) or use a `"target"`
path to point at a field elsewhere (no wrapped field child).

---

### `LABEL_FOR_NONFIELD`

A native HTML `<label for="…">` element (rendered as a SmarkForm `label`
component) targets a component that does not have a native form field node
(`targetFieldNode`).  Native `<label>` can only point to natively focusable
field elements.

**Fix:** Use a different HTML tag (e.g. `<span>`) for labels that target
non-native SmarkForm components, or ensure the target component renders a
native field element.

---

### `SUMMARY_AS_LABEL`

A `<summary>` element was used directly as a SmarkForm label. Clicking it would
both focus the related field and toggle its parent `<details>` element.

**Fix:** Use a non-native SmarkForm label element, such as
`<span data-smark="label">`, inside `<summary>`.

---

### `LABEL_INSIDE_SUMMARY`

A native `<label>` element appears inside `<summary>`. Browsers suppress the
`<details>` toggle for interactive content placed there.

**Fix:** Use a non-native SmarkForm label element (for example, a `<span>`)
inside `<summary>`.

---

## Mixin Types

These errors are thrown during mixin template expansion (see
[Mixin Types]({{ "/guides/mixin_types" | relative_url }})).

### `MIXIN_TYPE_MISSING_FRAGMENT`

A mixin type reference does not contain a `#<templateId>` fragment.

**Example:** `"type": "widgets.html"` — no `#id` after the URL.

**Fix:** Always include a `#templateId` fragment, e.g. `"type": "widgets.html#myWidget"`.

---

### `MIXIN_EXTERNAL_FETCH_BLOCKED`

The mixin type reference includes a URL part but `smark_mixin_allow_external` is
`"block"` (the default).  No network request was made.

**Fix:** Set `smark_mixin_allow_external: "same-origin"` or `"allow"` on the root
SmarkForm instance to permit external template loading.  For fine-grained
control, pass a per-origin object such as
`{ 'https://trusted.example.com': 'allow', '*': 'block' }`.  See
[Security Considerations]({{ "/advanced_topics/security_considerations" | relative_url }}#mixin-external-template-loading-smark_mixin_allow_external).

---

### `MIXIN_CROSS_ORIGIN_FETCH_BLOCKED`

The mixin type reference points to a cross-origin URL but `smark_mixin_allow_external`
is `"same-origin"`.

**Fix:** Either move the template to the same origin, set
`smark_mixin_allow_external: "allow"` if you trust all remote origins, or use a
per-origin policy object to allow only specific trusted origins:
`{ 'https://trusted-cdn.example.com': 'allow', '*': 'block' }`.

---

### `MIXIN_FETCH_ERROR`

An HTTP error occurred while fetching an external mixin template (e.g. a 404
or 500 response).

**Fix:** Verify the template URL and that the server is reachable and returns
the expected HTML document.

---

### `MIXIN_CIRCULAR_DEPENDENCY`

A mixin references itself directly or indirectly (e.g. template A expands
template B which expands template A again).

**Fix:** Restructure the mixin templates to remove the cycle.

---

### `MIXIN_TEMPLATE_NOT_FOUND`

No `<template>` element with the given `id` exists in the target document
(either the current page or the fetched external document).

**Fix:** Make sure the `id` in the `#fragment` matches an actual `<template
id="…">` element in the document.

---

### `MIXIN_TEMPLATE_INVALID_ROOT`

The `<template>` does not contain exactly one root element.  Top-level
`<style>` and `<script>` elements are excluded from this count, but any other
content (zero elements, or two or more non-style/script elements) is invalid.

**Fix:** Ensure the template has exactly one root element node (plus optional
top-level `<style>` and `<script>` siblings).

---

### `MIXIN_TEMPLATE_ROOT_HAS_NAME`

The template root element's `data-smark` options specify a `name` property.
Names may only be set on the placeholder (the usage site), not on the template
root itself.

**Fix:** Remove `"name": "…"` from the template root's `data-smark`; set the
name on the placeholder element instead.

---

### `MIXIN_SCRIPT_LOCAL_BLOCKED`

The mixin template (loaded from a local in-page `<template>`) contains a
top-level `<script>` and `smark_mixin_allow_local_scripts` is `"block"` (the default).

**Fix:** Set `smark_mixin_allow_local_scripts: "allow"` to execute the script, or
`"noscript"` to silently discard it.  See
[Security Considerations]({{ "/advanced_topics/security_considerations" | relative_url }}#mixin-script-execution-smark_mixin_allow_local_scripts-smark_mixin_allow_same_origin_scripts-smark_mixin_allow_cross_origin_scripts).

---

### `MIXIN_SCRIPT_SAME_ORIGIN_BLOCKED`

The mixin template was fetched from a same-origin URL and contains a top-level
`<script>`, but `smark_mixin_allow_same_origin_scripts` is `"block"` (the default).

**Fix:** Set `smark_mixin_allow_same_origin_scripts: "allow"` (or `"noscript"`), or pass
a per-origin object for fine-grained control.

---

### `MIXIN_SCRIPT_CROSS_ORIGIN_BLOCKED`

The mixin template was fetched from a cross-origin URL and contains a top-level
`<script>`, but `smark_mixin_allow_cross_origin_scripts` is `"block"` (the default).

**Fix:** Set `smark_mixin_allow_cross_origin_scripts: "allow"` (or `"noscript"`).
Only use `"allow"` if you fully control and trust that external origin.
For fine-grained per-origin control, pass an object such as:
`{ 'https://trusted.example.com': 'allow', '*': 'block' }`.

---

### `MIXIN_NESTED_SCRIPT_DISALLOWED`

A `<script>` element was found *inside* the template's root subtree.  Nested
scripts are unconditionally forbidden; scripts must be direct siblings of the
root element inside the `<template>`, not children of it.

**Fix:** Move the `<script>` out of the root element to the top level of the
`<template>` (as a sibling of the root):

```html
<template id="myWidget">
  <div data-smark='{"type":"input"}'>…</div>
  <script>/* sibling of root — OK */</script>
</template>
```

---

## Media Notice Codes (events, not exceptions)

Media notices are dispatched as cancellable custom events rather than as
render errors or generic `error` events:

| Event | Detail codes | Meaning |
|---|---|---|
| `smark:imageNotice` | `IMAGE_FORMAT_UNSUPPORTED`, `IMAGE_RESIZE_UNSUPPORTED`, `IMAGE_DIMENSIONS_UNKNOWN` | A requested image conversion or constraint cannot be applied or verified. |
| `smark:videoNotice` | `VIDEO_TOO_LARGE` | An acquired video exceeds its configured size limit. |
| `smark:audioNotice` | `AUDIO_TOO_LARGE` | An acquired audio file exceeds its configured size limit. |

Call `preventDefault()` on the notice event to suppress its in-page toast. See
the [Image]({{ "/component_reference/image" | relative_url }}),
[Video]({{ "/component_reference/video" | relative_url }}), and
[Audio]({{ "/component_reference/audio" | relative_url }}) references for
acquisition behavior.
