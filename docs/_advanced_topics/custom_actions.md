---
title: "Custom Actions"
layout: chapter
description: "Register application-specific SmarkForm actions and manage their component-scoped setup, dispatch, and teardown lifecycles."
permalink: "/advanced_topics/custom_actions"
nav_order: 2
---

{% include links.md %}

# {{ page.title }}

<details class="chaptertoc">
<summary>
<strong>📖 Table of Contents</strong>
</summary>

  {% include chaptertoc/custom_actions.html depth=3 %}

</details>

## Overview

Custom actions let an application add behavior to SmarkForm triggers without
changing built-in component actions. Register a custom action with
`SmarkForm.registerCustomAction()` before constructing forms that use it, then
invoke it from a trigger with a type-qualified `action` name.

Custom actions use a separate registry. They do not replace built-in actions,
and they do not automatically emit the built-in `BeforeAction_*` or
`AfterAction_*` events.

## Register an action

Use the name format `<component-type>:<namespace.action>`. The type must be a
registered SmarkForm component type, or `*` for a wildcard action. For example,
`form:catalog.toggleDialog` registers a custom action for form components.
Names must be qualified; duplicate registrations are rejected. The former
`customActions` constructor option is not supported.

The API is `SmarkForm.registerCustomAction(name, handler, options?)`. The
optional `options` object may contain any combination of `setup`, `teardown`, and
`allowedPaths`.

```javascript
SmarkForm.registerCustomAction("form:catalog.inspect", function (data, options) {
    console.log("Custom action context:", options.context);
    console.log("Trigger:", options.origin);
    console.log("Target:", options.target);
});

const myForm = new SmarkForm(document.getElementById("myForm"));
```

Use the same qualified name in the trigger:

```html
<button data-smark-action="form:catalog.inspect">Inspect catalog</button>
```

The handler receives `(data, options)`. `options` includes the resolved
`context`, the trigger `origin`, and the optional `target`. The handler's `this`
scope is described in [Setup and teardown](#setup-and-teardown).
The handler may be asynchronous; SmarkForm awaits its result.

## Resolve custom actions

SmarkForm searches the trigger's enclosing component ancestry for an eligible
registration. The qualifier in the trigger's action controls which
registrations are eligible:

- A typed trigger such as `form:catalog.toggleDialog` matches only that exact
  component type. It does not fall back to a `*:` registration.
- A wildcard trigger such as `*:catalog.toggleDialog` checks components from
  nearest to farthest. At each component it tries that component type's exact
  registration before the wildcard registration. A wildcard registration on a
  nearer component can therefore win over a type-specific registration on a
  farther ancestor.

An explicit `context` path disables ancestor fallback and must resolve to an
eligible component. The path starts from the trigger's enclosing field
component, as it does for built-in trigger actions. A wildcard context path can
match multiple components; SmarkForm dispatches sequentially to each eligible
match in path order and skips ineligible matches. An unmatched custom action
fails with `UNKNOWN_ACTION` when activated.

Built-in action lookup remains separate and unchanged. For example,
registering `form:catalog.export` does not replace the built-in `export` action.
See [Triggers]({{ "/component_reference/trigger" | relative_url }}) for the
general context and target path rules.

## Restrict trigger paths

By default, a registration is eligible wherever its type and action name match.
Use `allowedPaths` to limit where its trigger may appear:

```javascript
SmarkForm.registerCustomAction("form:catalog.inspect", inspectCatalog, {
    allowedPaths: ["/foo/bar", "baz/qux"]
});
```

Paths are matched against the trigger's enclosing component path (the path
available as `options.origin.getPath()` in the handler):

- An absolute entry, beginning with `/`, must match the full path exactly. In
  this example, `/foo/bar` allows only a trigger inside that component path.
- A relative entry matches a suffix of the path by complete component segments.
  `baz/qux` allows `/baz/qux` and `/foo/baz/qux`, but not `/foo/notbaz/qux`.
- Path entries are literal; `*`, `?`, `.` and `..` path segments are rejected.
- Omitting `allowedPaths` allows any path. An empty array allows none.

A path-ineligible registration is skipped during normal resolution. SmarkForm
may select another eligible registration according to the type and wildcard
rules above. If no registration remains for a typed trigger or single resolved
context, activation raises `UNKNOWN_ACTION`. For an explicit wildcard `context`
that resolves to multiple components, disallowed matches are skipped and the
trigger is a no-op if none remain.

## Setup and teardown

The optional `options` object may contain `setup` and `teardown` callbacks.
Each is independent, and either may be asynchronous; SmarkForm awaits them.

SmarkForm runs and awaits `setup` once for each eligible component after that
component and its children have rendered. It receives `{action, context, root}`.
Its `this` scope exposes three separate state objects:

- `this.global` — shared by this registration across all forms.
- `this.root` — shared by this registration within one root form.
- `this.component` — private to this registration and component instance.

The scope also provides `this.context` and `this.rootForm` component references.
Return `undefined` when setup needs no component state, a plain object to
shallow-merge into `this.component`, or `false` to decline this registration for
the current component. The action handler runs with the same scope as setup.

SmarkForm awaits `teardown(state)`, which receives the component's
`this.component` state and uses the same scope. Use it to release listeners,
close dialogs, or clean up other component-owned resources:

```javascript
SmarkForm.registerCustomAction(
    "form:catalog.toggleDialog",
    function (_data, options) {
        const {dialog} = this.component;
        if (!dialog) return;
        if (dialog.open) {
            dialog.close();
            return;
        }
        this.component.returnFocus = options.origin.targetNode;
        dialog.showModal();
    },
    {
        setup({context}) {
            const dialog = context.targetNode.querySelector("dialog");
            if (!dialog) return false;
            return {dialog, returnFocus: null};
        },
        teardown(state) {
            if (state.dialog.open) state.dialog.close();
        },
    }
);

const myForm = new SmarkForm(document.getElementById("myForm"));
```

`beforeRemoval` is emitted before teardown while the component's DOM remains
connected. Nested components are cleaned up before their parents. SmarkForm
continues cleanup if a callback throws, completes removal bookkeeping, then
reports collected errors. If setup fails, previously initialized scopes on that
component are torn down before SmarkForm handles the render error; the error code
is [`CUSTOM_ACTION_SETUP_ERROR`]({{ "/advanced_topics/error_codes" | relative_url }}#custom_action_setup_error).

For the full removal-event sequence, see
[Component Removal Lifecycle]({{ "/guides/events" | relative_url }}#component-removal-lifecycle).

## Related references

- [Trigger reference]({{ "/component_reference/trigger" | relative_url }}) —
  trigger markup, context and target paths, and built-in action dispatch.
- [SmarkForm Constructor]({{ "/advanced_topics/the_smarkform_constructor" | relative_url }}) —
  constructor options and static members.
- [Product Catalog example]({{ "/showcase_examples/examples" | relative_url }}#product-catalog-back-office) —
  a working custom action with per-product setup and teardown.
