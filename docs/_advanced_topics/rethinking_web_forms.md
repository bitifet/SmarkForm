---
title: "Rethinking Web Forms: SmarkForm's Approach"
layout: chapter
description: "Why SmarkForm treats HTML, nested fields, and the live DOM as the source of a form's structure and value, and what that means for complex forms."
permalink: "/advanced_topics/rethinking_web_forms"
nav_order: 3
---

{% include links.md %}
{% include components/sampletabs_ctrl.md %}

# {{ page.title }}

<details class="chaptertoc">
<summary>
<strong>📖 Table of Contents</strong>
</summary>

  {% include chaptertoc/rethinking_web_forms.html depth=2 %}

</details>

## Introduction

HTML already gives us a lot of what a form needs: fields, labels, grouping,
keyboard behavior, browser autofill, and familiar controls. For a flat contact
form, the native model is usually enough.

The friction appears when the data is no longer flat. A real form may contain a
nested address, a variable-length list of phone numbers, a list of line items
where each item has its own nested fields, or a deep configuration object that
must be sent as JSON. At that point, application code often ends up rebuilding
the same structure twice: once in the markup, and once again as JavaScript state
that has to be kept in sync.

SmarkForm explores a different balance. It keeps the form in HTML, treats the
form's structure as data, and uses the live DOM as the working representation of
that structure while the document is open.

## The data model: forms as structured data

SmarkForm's component model is recursive:

- A **field** is the basic unit. It has a name and a value.
- A **form** is a field whose value is an object made of named child fields.
- A **list** is a field whose value is an array. The type of each item is
  determined by the field type used by the list's item template (scalar, form,
  or another list).
- Because forms and lists are fields, they can contain other forms and lists.

This means the same three shapes used by JSON appear directly in the form model:
scalar values, objects, and arrays. A nested form maps to a nested object. A
list maps to an array. A list of forms maps to an array of objects. The
structure is not an afterthought added during submission; it is the shape of the
form.

SmarkForm reads `data-smark` attributes to discover this structure. Native HTML
attributes such as `name`, `type`, and `placeholder` still do their normal job.
The result is a component tree that follows SmarkForm components, not every
layout wrapper in the page.

## The DOM-first approach

SmarkForm is DOM-first: the browser DOM is not treated as a disposable view that
must mirror a separate application-owned form model. The marked-up DOM and its
native controls are the working representation of the form's structure and
current values.

That does **not** mean JavaScript-free. SmarkForm is a JavaScript library, and
its implementation does the work of discovering components, wiring built-in
actions, importing data, exporting data, and coordinating list operations.

It also does **not** mean the DOM is a permanent database. Values live in the
document while that document is alive. A reload, tab discard, browser crash, or
device failure can still lose unsaved work unless the application adds explicit
persistence. The useful distinction is about where the authoritative form state
lives during normal interaction: in a separate application model that must be
synchronized, or in the live DOM that SmarkForm manages.

## What this means in practice

The practical payoff is less JavaScript plumbing. More focus on your
application.

SmarkForm handles much of the complexity of form management, so developers can
focus their JavaScript on what makes their application unique. For a typical
declarative form, that often means writing the markup, adding `data-smark`
where needed, and initializing SmarkForm. Application logic, integrations,
custom interactions, and anything outside the library's built-in capabilities
still belong in application JavaScript.

### A small structural example

This example is a contact record with a nested `address` object and a variable-
length `phones` array. The markup describes the structure; SmarkForm exports the
matching JSON value.

{% raw %}<!-- rethinking_forms_contact_html {{{ -->{% endraw %}
{% capture rethinking_forms_contact_html -%}
<div id="myForm$$">
  <p>
    <label data-smark>Name:</label>
    <input name="name" type="text" data-smark placeholder="Full name">
  </p>

  <fieldset data-smark='{"type":"form","name":"address"}'>
    <legend>Address</legend>
    <p>
      <label data-smark>City:</label>
      <input name="city" type="text" data-smark placeholder="City">
    </p>
    <p>
      <label data-smark>Country:</label>
      <input name="country" type="text" data-smark placeholder="Country">
    </p>
  </fieldset>

  <fieldset>
    <legend>Phones</legend>
    <ul data-smark='{"type":"list","name":"phones","of":"input","min_items":0}'>
      <li>
        <input type="tel" data-smark placeholder="+1 555 0100">
        <button type="button" data-smark='{"action":"removeItem"}'>Remove</button>
      </li>
    </ul>
    <button type="button" data-smark='{"action":"addItem","context":"phones"}'>Add phone</button>
  </fieldset>

  <p>
    <button type="button" data-smark='{"action":"export"}'>Export</button>
    <button type="button" data-smark='{"action":"import","preventDefault":false}'>Import</button>
  </p>
</div>{%- endcapture %}
{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- rethinking_forms_contact_js {{{ -->{% endraw %}
{% capture rethinking_forms_contact_js -%}
// No extra form-management code is needed for this example.
// SmarkForm discovers the structure, manages the phones list,
// and exports/imports the nested JSON value.
{% endcapture %}
{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- rethinking_forms_contact_notes {{{ -->{% endraw %}
{% capture rethinking_forms_contact_notes -%}
**Try it:** Add or remove phone numbers, then use **Export** to inspect the
JSON value. Notice that `address` is an object and `phones` is an array, while
the page is still ordinary HTML controls.
{% endcapture %}
{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- rethinking_forms_contact_demoValue {{{ -->{% endraw %}
{% capture rethinking_forms_contact_demoValue -%}
{
  "name": "Ada Lovelace",
  "address": {
    "city": "London",
    "country": "UK"
  },
  "phones": [
    "+44 20 5555 0100",
    "+44 20 5555 0199"
  ]
}
{% endcapture %}
{% raw %}<!-- }}} -->{% endraw %}

{% include components/sampletabs_tpl.md
    formId="rethinking_web_forms_contact"
    htmlSource=rethinking_forms_contact_html
    jsSource=rethinking_forms_contact_js
    notes=rethinking_forms_contact_notes
    demoValue=rethinking_forms_contact_demoValue
    tests=false
%}

The example is intentionally small, but the same composition rules apply at
every level: a form can mix scalar fields, nested forms, and lists; list items
can be scalars, forms, or lists; and those nested components follow the same
import/export model. The result still exports as ordinary JSON.

## Native HTML as a feature

Because SmarkForm enhances markup instead of replacing it with a renderer,
ordinary HTML remains available:

- **Semantics and accessibility start in markup.** Labels, fieldsets, legends,
  headings, and native controls are authored by the developer. SmarkForm can
  assist with behavior, but it does not make inaccessible markup accessible.
- **CSS stays in your control.** SmarkForm does not impose a widget system or a
  layout. The same structure can be styled as a simple form, a table-like
  editor, or a kanban board.
- **Native controls keep their strengths.** Browser date pickers, select
  behavior, keyboard interaction, autofill, and platform conventions remain part
  of the interface.
- **The UI can be enhanced, not replaced.** A plain list can become a sortable
  board; a file field can become a drop target; an image field can preview a
  value. The underlying data shape remains the same.

## Practical consequences

### JSON as a natural boundary

Import and export give the form a clear data boundary. A form can be loaded
with `import()`, edited by the user, and exported with `export()` as a plain
JavaScript object or array. This fits naturally with JSON APIs, local drafts,
and application state that needs a structured payload.

```javascript
const myForm = new SmarkForm(document.getElementById("myForm"));

await myForm.import({
  name: "Ada Lovelace",
  address: { city: "London", country: "UK" },
  phones: ["+44 20 5555 0100"]
});

const data = await myForm.export();
// data is ready to send as JSON.
```

### No separate form-state synchronization for ordinary cases

In a DOM-first form, the current values already live in the controls that the
user is editing. SmarkForm reads from and writes to that structure. Application
code does not need to mirror every field in a parallel state object just to keep
the UI and data aligned.

This is most valuable for nested and variable-length data, where manual
synchronization code tends to grow quickly.

### Document lifetime and server sessions are different

A form can remain available in an open browser document even when a backend
session has expired. That can support a careful re-authentication flow before
submitting the already-entered data, but only if the backend deliberately
supports it.

This is an application/backend integration pattern, not an automatic SmarkForm
feature. The client-side form state is separate from server authentication, and
server-side validation, authorization, CSRF protection, duplicate-submission
handling, and sensitive-data retention rules still apply.

### Persistence is explicit

SmarkForm does not automatically persist form data across reloads, tab discards,
crashes, or device failures. If an application needs drafts or recovery, it
should add an explicit persistence mechanism and be clear about what it can and
cannot guarantee.

## How this differs from common form workflows

Many form libraries are built around an application-owned state model. That can
be a good fit, especially when the form is only one part of a larger
component-rendered interface.

The trade-off is that the application often owns two representations at once:
the rendered controls and the state model that feeds them. For complex nested
forms, developers may also write glue code for list operations, field
registration, parsing, default values, and submit-time reshaping.

SmarkForm takes a different route for form-heavy interfaces. The markup declares
the structure, the DOM holds the live values, and SmarkForm provides the
component model and operations over that structure. Other approaches may be a
better choice when a form must be generated from a schema, when UI is primarily
driven by framework state, or when a framework's form ecosystem already provides
the exact integrations a project needs.

## Trade-offs and limits

- **DOM-first is not universal.** Applications whose primary state is not a
  form, or whose UI is generated entirely from runtime data, may fit better with
  a state-driven rendering model.
- **JavaScript is still part of the application.** SmarkForm removes a lot of
  repetitive form-management plumbing, but application-specific behavior still
  needs application code.
- **HTML/CSS ownership is a responsibility.** You keep full control over markup
  and presentation, which also means you own layout, visual design, and the
  accessibility quality of that markup.
- **Browser and server limits still apply.** Open-document state is not durable
  storage, and backend rules still decide whether submitted data is accepted.
- **Current capabilities matter.** Validation rules, remote option loading, and
  other roadmap items should be evaluated against the current release, not
  treated as built-in because the architecture could support them.

## Conclusion

SmarkForm combines a recursive, declarative form data model with a DOM-first
implementation. The model makes complex data structures composable. The
DOM-first approach lets those structures work with the browser's native controls
and document lifecycle. The result is not the absence of JavaScript, but a form
architecture where repetitive form-management work is moved into the library and
application JavaScript can focus on what makes the application unique.

## Where to go next

- [Core Concepts]({{ "/start_here/core_concepts" | relative_url }}) — how
  `data-smark` markup becomes a component tree.
- [Component Types Overview]({{ "/component_reference/overview" | relative_url }})
  — the built-in field, form, list, trigger, and label types.
- [When SmarkForm Fits]({{ "/about/when_smarkform_fits" | relative_url }}) —
  a neutral fit guide for SmarkForm, framework form libraries, and schema
  renderers.
- [Showcase]({{ "/showcase_examples/showcase" | relative_url }}) — interactive
  examples, including the [Project Kanban]({{ "/showcase_examples/examples" | relative_url }}#project-kanban)
  and [Product Catalog Back Office]({{ "/showcase_examples/examples" | relative_url }}#product-catalog-back-office).
- [FAQ]({{ "/about/faq" | relative_url }}) and
  [Security Considerations]({{ "/advanced_topics/security_considerations" | relative_url }})
  — common questions and client/server responsibility boundaries.
