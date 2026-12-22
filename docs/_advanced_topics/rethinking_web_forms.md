---
title: "Rethinking Web Forms"
layout: chapter
description: "How SmarkForm combines recursive form data, declarative trigger routing, and the live DOM to manage complex HTML forms."
permalink: "/advanced_topics/rethinking_web_forms"
nav_order: 3
---

{% include links.md %}
{% include components/sampletabs_ctrl.md %}

# The DOM Is Not Just a Rendering Target: Rethinking State Management in Web Applications

<details class="chaptertoc">
<summary>
<strong>📖 Table of Contents</strong>
</summary>

  {% include chaptertoc/rethinking_web_forms.html depth=2 %}

</details>

## Introduction

State-driven rendering is a strong fit for many interfaces: application state
can coordinate views, asynchronous data, and interactions across a whole
application. Forms also have a browser-native structure and lifecycle, though,
and some applications benefit from building directly on those capabilities.

HTML controls already manage current input values, checked states, selections,
focus, keyboard behavior, and familiar semantics; native forms also provide a
submission mechanism. As form data becomes nested or variable-length, developers
need a way to compose that interface into structured values and connect its
controls to the operations that manage it.

SmarkForm takes a declarative, DOM-first approach to that problem. Its design
combines a recursive form model, automatic trigger discovery and action routing,
and the live DOM as the working representation of the form while the document
is open.

## The data model: forms as structured data

SmarkForm's component model is recursive:

- A **field** represents a value. A named field contributes a property when it
  is a child of a form.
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

## Declarative discovery and trigger routing

SmarkForm discovers components from the authored DOM and its declarative
metadata. `data-smark` or supported `data-smark-*` attributes mark elements for
SmarkForm; the component hierarchy gives each field its place in the form model,
while options such as `name`, `type`, and `action` specify how it participates.
A `role` describes the role of an already-marked component; by itself it does
not create one.

An element with an `action` is inferred to be a trigger. SmarkForm wires its
built-in activation behavior and resolves the action against the component tree.
By default, the trigger's placement determines its natural context: SmarkForm
walks up the enclosing component hierarchy to the nearest component that
implements the action. In a list item, placement can also identify the item a
`removeItem` trigger should affect. When a trigger sits elsewhere, `context` and
`target` options let the author make the relationship explicit.

This means ordinary built-in action controls are declared in markup rather than
manually registered and connected with DOM selectors or per-button listeners.
Custom actions and application-specific behavior remain available when the
built-in actions are not enough.

## The DOM-first approach

The marked-up DOM and native controls are the working representation of the
form's structure and current values. SmarkForm operates on that structure and
provides the component model, built-in actions, and data import/export around
it. Application code does not need to maintain a competing form-state object
just to mirror every control.

The browser continues to manage each native control's ordinary interaction
state. SmarkForm's JavaScript runtime discovers components, holds component
instances and references, routes actions, and coordinates import, export, and
list operations. The DOM-first design describes the application's form-value
and structure ownership; it does not imply that the library has no internal
runtime state.

The live DOM is a working form, not durable storage. Values remain available
while the document remains alive; reloads, tab discards, browser crashes, and
device failures require an explicit persistence or recovery mechanism if the
application needs one.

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
// The declared triggers manage list actions and data transfer.
// Add application JavaScript for behavior specific to your workflow.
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
JavaScript object or array. This fits naturally with JSON APIs, application-
managed drafts, and other workflows that need a structured payload.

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

## Multi-step presentation

A multi-step experience can keep its fields in one client-side form while the
application controls which sections are visible and how users move between
them. HTML and CSS can express the sections; application JavaScript can manage
step navigation and, where useful, the History API can reflect navigation in
the URL.

This is an application pattern enabled by keeping the form in the live
document. SmarkForm supplies the form model and component actions; it is not a
router or a complete workflow engine.

## State ownership as a design choice

Form architectures make different choices about where structure and current
values are represented. In a DOM-first SmarkForm form, the authored component
hierarchy and native controls hold the live form structure and values. In a
state-driven interface, application or library state may instead drive the
rendered controls. Some libraries also support uncontrolled controls or combine
these approaches; implementation details vary.

SmarkForm's choice is useful when the form is naturally expressed as HTML and
its nested data can follow that hierarchy. The declarative tree also lets
SmarkForm route built-in actions from trigger placement, reducing the amount of
repetitive control-to-component wiring in application code.

A different model can be a better fit when the interface is generated from an
external schema, when application state coordinates a wider interactive view,
or when a framework's form ecosystem supplies integrations the project needs.
The distinction is about choosing an architecture that matches the application,
not ranking one approach above all others.

## Trade-offs and limits

- **Choose the model that fits the interface.** Schema-generated interfaces,
  or applications where state coordinates a wider interactive view, may be
  better served by a schema renderer or state-driven architecture.
- **Application behavior remains application behavior.** Business logic,
  integrations, custom interactions, and behavior outside built-in capabilities
  belong in application JavaScript.
- **HTML/CSS ownership includes author responsibilities.** Developers control
  markup and presentation and remain responsible for semantics, accessibility,
  and validation policy.
- **The document and backend have separate lifecycles.** Open-document values
  are not durable storage; backend rules still determine whether submitted data
  is accepted.
- **Evaluate the current release.** Validation rules, remote option loading,
  and other roadmap items should be checked against the implemented capabilities.

## Conclusion

SmarkForm brings together three ideas: a recursive form model that maps to
structured data, declarative discovery and trigger routing based on markup and
component placement, and a DOM-first approach that works with native controls
and the live document. Together, they move repetitive form-management work into
the library, leaving application JavaScript focused on what makes the
application unique.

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
