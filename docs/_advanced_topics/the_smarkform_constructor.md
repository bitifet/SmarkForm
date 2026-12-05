---
title: "The SmarkForm Constructor"
layout: chapter
description: "Configure SmarkForm during construction, set root options and initial values, and use its rendered promise and instance API."
permalink: "/advanced_topics/the_smarkform_constructor"
nav_order: 1
redirect_from:
  - "/advanced_concepts/the_smarkform_constructor"
---


{% include links.md %}

# {{ page.title }}

<details class="chaptertoc">
<summary>
<strong>📖 Table of Contents</strong>
</summary>

  {% include chaptertoc/the_smarkform_constructor.html depth=3 %}

</details>

---

## Constructor Syntax

```javascript
const form = new SmarkForm(element, options);
```

- **`element`** — a DOM element (typically `<form>`, `<div>`, or any container) to enhance. The root element does not need a `data-smark` attribute — it is enhanced automatically. All descendants with `data-smark` are recursively processed.
- **`options`** *(optional)* — a plain object that configures the form. Options fall into two categories: **pass-through** (forwarded to the root form component) and **constructor-only** (handled by the constructor itself).

---

## Pass-Through Options

Most options you pass to the constructor are forwarded to the root form component — they behave as if you had set them via `data-smark` on the root element:

```javascript
const form = new SmarkForm(element, {
    value: { name: "Alice" },     // initial value (all field types)
    export_empties: false,         // list option
    focus_on_click: false,        // form option
    auto_id: true,                 // component-level option
});
```

These options are documented on their respective component type pages:

| Option | Scope | Documented at |
|--------|-------|---------------|
| `value` | All field types | Sets the initial/default value for any component. See [Form type → `value`]({{ "component_reference/form" | relative_url }}#value), [Data import → defaults]({{ "guides/data_import_and_export" | relative_url }}#setting-defaults-via-value) |
| `export_empties` | List type | [List type → `export_empties`]({{ "component_reference/list" | relative_url }}#export_empties), [Data import → `export_empties` option]({{ "guides/data_import_and_export" | relative_url }}#the-export_empties-option) |
| `on_<event>` / `onLocal_<event>` / `onAll_<event>` | All components | [Event handlers via options]({{ "guides/events" | relative_url }}#via-options-declarative) |
| `focus_on_click` | Form type | [Form type → `focus_on_click`]({{ "component_reference/form" | relative_url }}#focus_on_click) |
| `auto_id` | All components | [Form type → `auto_id`]({{ "component_reference/form" | relative_url }}#auto_id) |
| `enable_json_encoding` | Form type | [Form type → encoding & transport]({{ "component_reference/form" | relative_url }}#encoding-and-transport) |
| `key_style` / `array_style` | Form type | [Form type → data flattening]({{ "component_reference/form" | relative_url }}#data-flattening-options) |

### Merging rules

If the root element also carries a `data-smark` attribute, both sources are merged. The constructor options take precedence.

```html
<form data-smark='{"export_empties":true}'>
  <!-- … -->
</form>
```

```javascript
// export_empties from data-smark is overridden:
const form = new SmarkForm(document.querySelector("form"), {
    export_empties: false, // wins
});
```

Options not specified in either source keep their documented defaults.

---

## Constructor-Only Options

The policies listed here must be supplied to the root `SmarkForm` constructor;
their consumers read them from root options. SmarkForm omits `smark_*` keys when
serializing options back to the DOM. The prefix is a reserved SmarkForm namespace,
not a universal scope marker: media controls such as `smark_file_open` and
`smark_video_auto_pick` are consumed by their corresponding field types.

### Field Masking

- **`smark_mask_throw_on_missing`** — Controls whether a missing mask factory throws an error. Defaults to `true`.

```javascript
// Warn instead of throwing for unregistered masks:
const form = new SmarkForm(element, {
    smark_mask_throw_on_missing: false,
});
```

When `false` and the mask name is not registered, SmarkForm warns and leaves the field unmasked before changing its authored input type. This option does not suppress exceptions from registered factories. See [Field Masking — Error Handling]({{ "guides/field_masking" | relative_url }}#error-handling) for details.

### Mixin security policies

Control whether mixin templates can fetch external content or execute scripts:

- `smark_mixin_allow_external` — fetch templates from external URLs
- `smark_mixin_allow_local_scripts` — execute `<script>` blocks in local templates
- `smark_mixin_allow_same_origin_scripts` — execute same-origin external scripts
- `smark_mixin_allow_cross_origin_scripts` — execute cross-origin external scripts

Each accepts `"block"` (default), `"allow"`, or per-origin object maps. See [Mixin security options]({{ "guides/mixin_types" | relative_url }}#mixin-security-options) for full documentation.

---

## Static Members

### `SmarkForm.registerMask(name, factory)`

Registers a mask factory globally so it can be referenced by name in any form's `data-smark` `mask` property. Must be called **before** constructing any form that uses the mask.

```javascript
SmarkForm.registerMask("card", (node) => {
    return new IMask(node, { mask: "0000 0000 0000 0000" });
});

const myForm = new SmarkForm(element);
// <input data-smark='{"mask":"card"}' ...> now works
```

Masks can also be registered declaratively via `<script type="smark-mask">` elements. See [Field Masking]({{ "guides/field_masking" | relative_url }}) for the full reference.

### `SmarkForm.registerCustomAction(name, handler, setup?, teardown?)`

Registers a type-qualified custom action before constructing forms that use it.
The action name uses `<component-type>:<namespace.action>`; `*` registers a
generic action. Duplicate names and unqualified names are rejected. The former
`customActions` constructor option is not supported.

```javascript
SmarkForm.registerCustomAction(
    "form:catalog.toggleDialog",
    function (_data, options) {
        const dialog = this.component.dialog;
        if (!dialog) return;
        this.component.returnFocus = options.origin.targetNode;
        dialog.showModal();
    },
    function ({context}) {
        const dialog = context.targetNode.querySelector("dialog");
        if (!dialog) return false; // This form does not own a dialog.
        return {dialog, returnFocus: null};
    },
    function (state) {
        if (state.dialog.open) state.dialog.close();
    }
);

const myForm = new SmarkForm(document.getElementById("myForm"));
```

Use the same qualified name on a trigger:

```html
<button data-smark-action="form:catalog.toggleDialog">Edit</button>
```

`setup` runs once per eligible component after that component and its children
are ready. It receives `{action, context, root}` and may be asynchronous. Its
`this` scope contains mutable `global`, `root`, and `component` state objects,
plus the `context` and `rootForm` component references. Returning an object
shallow-merges it into `this.component`; returning `false` declines that
registration for the component.

The handler keeps the `(data, options)` signature and uses the same `this` scope
as setup. Use `options.context`, `options.origin`, and `options.target` to inspect
the resolved components. `teardown(state)` receives `this.component` and uses
the same scope. It runs after `beforeRemoval` while the component DOM is still
connected; nested components are cleaned up before their parents. Use teardown
to remove listeners, close dialogs, and release other per-component resources.

Custom handlers are not automatically wrapped in the built-in
`BeforeAction_*` / `AfterAction_*` lifecycle. See [Trigger contexts and custom
actions]({{ "/component_reference/trigger" | relative_url }}#typed-custom-actions)
for context resolution and wildcard precedence.

---

## How the Component Tree is Built

When you call `new SmarkForm(element, options)`, the constructor creates a **root form component** from the given element and then builds the component tree recursively:

1. The root form scans its **direct** children for `data-smark` attributes and enhances each one into its corresponding component type.
2. Components that can contain children (form and list types) then scan **their own direct children** and repeat the process.
3. Any component without `data-smark` is ignored — only descendants with the attribute are enhanced.

This means the tree depth matches your HTML nesting: a form with a nested list, which in turn has nested fields, produces precisely that three-level component structure.

### Scope boundaries

Each form and list component only sees the `data-smark` children that directly belong to it — it does not reach into nested forms or lists. Those nested containers are responsible for their own children.

```html
<div data-smark='{"type":"form","name":"parent"}'>
  <!-- The root form sees this input as a direct child -->
  <input name="name" data-smark>

  <!-- The root form sees this nested form, but NOT its children -->
  <div data-smark='{"type":"form","name":"address"}'>
    <!-- The nested form sees these children -->
    <input name="street" data-smark>
    <input name="city" data-smark>
  </div>
</div>
```

### Rendering order

Rendering is asynchronous and proceeds outward-in: child components render before their parents are fully resolved. The [`rendered` Promise](#the-rendered-promise) signals when the entire tree has finished rendering, at which point every component is ready for interaction.

---

## The `rendered` Promise

SmarkForm rendering is asynchronous. The `rendered` property returns a Promise that resolves once the full component tree has been rendered:

```javascript
await form.rendered;
const field = form.find("/name"); // safe now
```

Methods like [`find()`]({{ "guides/form_traversing" | relative_url }}), [`export()`]({{ "guides/data_import_and_export" | relative_url }}), and [`import()`]({{ "guides/data_import_and_export" | relative_url }}) depend on the form being fully rendered.
