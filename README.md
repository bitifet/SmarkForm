# SmarkForm

<p>
  <a href="https://npmjs.org/package/smarkform"><img src="https://img.shields.io/npm/v/smarkform.svg" alt="NPM Version"></a>
  <a href="https://www.npmjs.com/package/smarkform?activeTab=dependencies"><img src="https://img.shields.io/badge/dependencies-0-green" alt="npm dependencies"></a>
  <a href="https://npmjs.org/package/smarkform"><img src="https://img.shields.io/npm/dm/smarkform.svg" alt="NPM Downloads"></a>
  <a href="https://www.jsdelivr.com/package/npm/smarkform"><img src="https://data.jsdelivr.com/v1/package/npm/smarkform/badge?style=rounded" alt="jsDelivr Hits"></a>
  <a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/license-MIT-brightgreen.svg" alt="License"></a>
</p>

**Less JavaScript plumbing. More focus on your application.**

SmarkForm is a **markup-driven controller for structured HTML forms**. Annotate
your markup with `data-smark`, and the DOM becomes a tree of **fields** that
imports and exports as JSON.

SmarkForm handles much of the complexity of form management, so developers can
focus their JavaScript on what makes their application unique: application
logic, integrations, custom interactions, and anything outside the library's
built-in capabilities.

<!-- 🎬 Hero — animated GIF (docs/assets/hero/SmarkForm_hero.gif, 560×315,
     6 fps) rendered from the full demo video.
     A GIF is used deliberately: it plays everywhere with no codec, autoplay
     or sanitizer rules to fight (GitHub/npm strip <video> from READMEs).
     The still frame is poster.png.
     The click-through target is just the docs home page, with no hash: the
     hero there already starts from the beginning, autoplaying muted and
     looped, so a deep link would add nothing. Linking straight at the MP4 is
     not an option (GitHub refuses to render files that large and the
     repo-relative path would 404 on npm). -->
<p align="center">
  <a href="https://smarkform.bitifet.net">
    <img src="docs/assets/hero/SmarkForm_hero.gif" width="560"
         style="width:min(100%, 560px); height:auto; border-radius:.5rem;"
         alt="SmarkForm demo: HTML annotated with data-smark attributes becomes a live form — fill in a profile with a picture, nest lists inside lists, drag a student to another group, duplicate a schedule period, export everything as a single JSON payload, then discover more features including media fields, hotkeys, masking, accessible controls, AI skills, and more">
  </a>
</p>

In SmarkForm, every value-bearing component is a **field**, and every field
returns a JSON value. A **form** is a field composed of named fields (it returns
an object); a **list** is a field composed of a sequence of fields (it returns
an array); an **input** returns a string, a **number** returns a number, a
**checkbox** a boolean, and so on. Triggers and labels are components too, but
they provide actions and labels rather than values. Forms and lists can contain
other fields and compose into nested JSON structures.

No required component framework. No imposed visual system or CSS.

---

📋 **Quick reference:** See the [Developer Cheatsheet](https://smarkform.bitifet.net/component_reference/cheatsheet) for the full API surface, actions, events, and component types at a glance.

## The idea in one example

Real forms are rarely flat: an order contains line items, a person contains
phones and addresses, a school contains students. Native HTML provides the
controls and submission semantics; composing them into nested data and managing
repeatable rows is behavior the application otherwise has to provide.

SmarkForm describes the structure once, in markup. Here is a **list of nested
objects**:

```html
<div id="form">
  <input name="name" data-smark placeholder="Name">
  <input name="email" data-smark placeholder="Email">

  <ul data-smark='{"type":"list","name":"phones"}'>
    <li><input name="number" type="tel" data-smark placeholder="Phone"></li>
  </ul>

  <button data-smark='{"action":"addItem","context":"phones"}'>➕ Add phone</button>
  <button data-smark='{"action":"removeItem","context":"phones"}'>➖ Remove phone</button>
  <button data-smark='{"action":"export"}'>💾 Save</button>
</div>
```

One line of JavaScript to bring it to life:

```javascript
const form = new SmarkForm(document.querySelector("#form"));
```

Read the data whenever you need it:

```javascript
const data = await form.export();
console.log(data);
```

...or react to the declared `"export"` trigger:

```javascript
form.on("AfterAction_export", ({ data }) => console.log(data));
```

...and this is what comes out of it:

```json
{
  "name": "Alice",
  "email": "alice@example.com",
  "phones": [{ "number": "555-1234" }]
}
```

> **The HTML is your UI. The JSON is your data. SmarkForm connects them.**

SmarkForm discovers and manages the declared components. Forms return objects,
lists return arrays, and the values update as users add, remove, sort, or move
items. Built-in trigger controls are discovered from their action markup and
wired to the appropriate component using their position in the component tree;
use `context` or `target` when you need to specify a different relationship.


## Fields compose into structured values

SmarkForm's value-bearing components are **fields**, and every field produces a
JSON value. Triggers and labels are components too, but do not contribute values:

<!-- 🎞️ Animated field-model diagram (docs/assets/readme/field_model.svg),
     generated by media/readme/field_model.py. -->
<p align="center">
  <img src="docs/assets/readme/field_model.svg" width="880"
       style="width:min(100%, 880px); height:auto;"
       alt="Animated diagram: fields compose into objects and arrays. Forms return objects, lists return arrays, and scalar fields return values. Forms and lists can contain other fields. Triggers and labels are non-field components and do not contribute values.">
</p>

<!-- ASCII source for the animated field-model diagram; kept for readers of the
     raw README, but hidden in rendered Markdown to avoid showing the same model
     twice.
```
                       field
                         │
           ┌─────────────┴─────────────┐
           │                           │
    composite fields                  value fields
    (made of fields)                  (a single value)
           │                           │
    ┌──────┴──────┐                   string · number · boolean
    │             │                   ISO date / time strings
  form          list                  "#RRGGBB"  or null
    │             │                   data URL / object  or null
    ▼             ▼
 { object }   [ array ]
    │             │
    └──────┬──────┘
           ▼
    nested JSON data,
      to any depth
```
-->

The differences between component types are only the *shape* of the value they
return:

| Field type | Returns (JSON) | Notes |
|------------|----------------|-------|
| `form` | object `{ … }` | composed of *named* child fields |
| `list` | array `[ … ]` | a sequence of fields; grows and shrinks at runtime |
| `input` | string | with `format:"json"`, the text parses to any JSON value |
| `number` | number or `null` | string values are coerced |
| `checkbox` | boolean | |
| `radio` | string or `null` | radios sharing a name behave as one field |
| `date`, `time`, `datetime-local` | ISO string or `null` | normalised on import and export |
| `color` | `"#RRGGBB"` or `null` | `null` means *not selected* — impossible with native color inputs |
| `file` | data-URL string, or object with `format:"json"`, or `null` | |
| `image`, `video`, `audio` | same as `file` | specialised `file` fields |

Because a **form** and a **list** are themselves fields, they can contain other
forms and lists. Nest them to any depth and you describe **any JSON data
structure** — including variable-length arrays, optionally clamped to a length
range with `min_items` / `max_items`.

The rest of the model follows from that:

  * A **trigger** is a component that performs an **action** on a field (add an
    item, export data, navigate…) — it holds no data itself.
  * A **label** is a component that only displays text; it holds no data
    either, but it automatically connects to the corresponding field — no manual
    `for="…"` needed.
  * Components are addressed by their place in the SmarkForm **tree**, not the
    DOM.
  * Value fields whose JSON type has no empty form — number, date, color, radio,
    file… — return `null` to mean *unknown* or *not applicable*, instead of a
    misleading value.

That single model is the whole conceptual key. Everything else in the
documentation is a variation of it.


## Nested data and dynamic lists

Because a form and a list are just fields, the real payoff is structure: forms
nested inside forms, lists nested inside lists, and objects nested inside
lists — all described once, in plain HTML.

Here is a three-level structure (groups → students → grades) with no extra
form-wiring code:

```html
<div id="school">
  <input name="name" data-smark placeholder="School name">

  <ul data-smark='{"type":"list","name":"groups"}'>
    <li>
      <input name="tutor" data-smark placeholder="Tutor">

      <ul data-smark='{"type":"list","name":"students"}'>
        <li>
          <input name="name" data-smark placeholder="Student">

          <div data-smark='{"type":"form","name":"grades"}'>
            <input name="math" type="number" data-smark>
            <input name="science" type="number" data-smark>
          </div>
        </li>
      </ul>

      <button data-smark='{"action":"addItem","context":"students"}'>➕ Add student</button>
    </li>
  </ul>

  <button data-smark='{"action":"addItem","context":"groups"}'>➕ Add group</button>
</div>
```

...and the JSON it exports:

```json
{
  "name": "Springfield Elementary",
  "groups": [
    {
      "tutor": "Ms. Krabappel",
      "students": [
        { "name": "Bart", "grades": { "math": 4, "science": 3 } }
      ]
    }
  ]
}
```

The `➕ Add` buttons declare their actions in markup. SmarkForm resolves them
from their component-tree placement (or their explicit `context`) and manages
the list updates. Lists can be reordered and items can be moved between nested
lists, and the data follows.

▶ **[Try the nested school/list example live](https://smarkform.bitifet.net/component_reference/list#deep-nested-forms-and-cross-list-moves)**
with the component markup and exported JSON side by side.

<!-- 🎞️ The snippet above, running for real (docs/assets/readme/nested_data.gif,
     built by media/readme/ against dist/SmarkForm.umd.js): adding groups,
     students and grades while form.export() updates live. -->
<p align="center">
  <img src="docs/assets/readme/nested_data.gif" width="880"
       style="width:min(100%, 880px); height:auto; border-radius:.5rem;"
       alt="The school form above in action: typing a school name, a tutor and students with math and science grades, clicking Add student and Add group, while the exported JSON on the right updates live with every keystroke">
</p>


## Real-world examples

The [Showcase](https://smarkform.bitifet.net/showcase_examples/showcase) is a
curated set of runnable, editable form examples:
[Just a Form](https://smarkform.bitifet.net/showcase_examples/showcase#just-a-form),
[Project Kanban](https://smarkform.bitifet.net/showcase_examples/showcase#project-kanban-board),
[Race Registration](https://smarkform.bitifet.net/showcase_examples/showcase#race-registration-system),
[Hotel Schedule by Period](https://smarkform.bitifet.net/showcase_examples/showcase#hotel-schedule-by-period).
For an example beyond forms, see the
[Simple Calculator](https://smarkform.bitifet.net/guides/beyond_forms#example-calculator:preview)
and [Keyboard Calculator](https://smarkform.bitifet.net/guides/beyond_forms#example-supercalculator:preview).
For individual patterns, see the [deep nested List example](https://smarkform.bitifet.net/component_reference/list#deep-nested-forms-and-cross-list-moves),
[Keyboard Navigation](https://smarkform.bitifet.net/accessibility/keyboard_navigation),
[Hotkeys](https://smarkform.bitifet.net/accessibility/hotkeys),
[Field Masking](https://smarkform.bitifet.net/guides/field_masking), and
[Animations](https://smarkform.bitifet.net/guides/animations). The
[Team Event Planner](https://smarkform.bitifet.net/) is on the home page.

Prefer to start from working code? Download any of the
[ready-to-run examples](https://smarkform.bitifet.net/showcase_examples/examples) —
Company, TO-DO List, Adventure Tracking, Beach Surveillance, Event
Registration, Expense Report, Medical Intake, Property Inspection, Restaurant
Reservation — and edit it locally.


## `data-smark`: the canonical configuration attribute

SmarkForm's canonical configuration lives in one attribute, and it can be
reduced to almost nothing:

```html
<!-- Nothing at all: type and name are inferred from the tag and its attributes -->
<input name="email" data-smark>

<!-- Minimal: a field needs a name; the type is inferred (ul → list) -->
<ul data-smark='{"name":"students"}'> … </ul>

<!-- The same, as a data-smark-<option> attribute -->
<ul data-smark-name="students"> … </ul>

<!-- String shorthand: the value is just the component type. Useful when the
     tag doesn't imply it (a div can be a list); a name is still required. -->
<div data-smark="list" data-smark-name="students"> … </div>

<!-- The type is often inferred from the tag, so data-smark can be bare -->
<label data-smark>Your e-mail</label>
<textarea data-smark></textarea>

<!-- The HTML input type stays native: this is a SmarkForm "input" field of type email -->
<input name="email" type="email" data-smark>

<!-- Inside a list, the item template needs no data-smark at all. With
     of:"input", each <li> wraps one unnamed field (the Singleton Pattern) and
     can still carry its own label and buttons. -->
<ul data-smark='{"name":"emails","of":"input"}'>
  <li>
    <label data-smark>Your e-mail</label>
    <input type="email" data-smark>
    <button data-smark-action="removeItem">➖</button>
  </li>
</ul>

<!-- Full form: any component options, as JSON -->
<input data-smark='{"type":"input","name":"email","placeholder":"you@example.com"}'>

<!-- Per-option attributes: convenient with template engines -->
<input data-smark-type="input" data-smark-name="email" data-smark-placeholder="you@example.com">
```

**Why JSON inside `data-smark`?** SmarkForm deliberately keeps a component's
configuration in **one** attribute so that the markup stays portable: no
framework-specific attribute conventions, and a single, predictable place to
look. The string shorthand (`data-smark="list"`) and supported
`data-smark-<option>` attributes are conveniences layered on top of that JSON
object, not a different model. Prefixed attributes use their suffix literally;
HTML lowercases attribute names, so public option names use `snake_case` across
JSON, constructor options, and programmatic option objects. Action identifiers
such as `addItem` are values, not option names, and keep their documented
spelling. Use JSON for structured values without a documented attribute parser.

👉 Full syntax: [The `data-smark` attribute](https://smarkform.bitifet.net/start_here/core_concepts#the-data-smark-attribute)
and [Shorthand syntaxes](https://smarkform.bitifet.net/start_here/core_concepts#shorthand-syntaxes).


## Contexts, targets and actions

A **trigger** is any element carrying an `action`. By default it acts on the
component it can reach from its own position in the tree:

```html
<ul data-smark='{"type":"list","name":"contacts"}'>
  <li>
    <input name="name" data-smark>
    <button data-smark='{"action":"removeItem"}'>➖</button>
  </li>
</ul>
<button data-smark='{"action":"addItem"}'>➕ Add contact</button>
```

When you need to reach somewhere else, address the component **by name or
path** instead of by DOM position. This is what keeps your code stable when the
layout changes:

```
Form
│
├── customer
│
└── contacts
    ├── contact #1 → name, phones[]
    │
    └── contact #2 → name, phones[]
```

```html
<button data-smark='{"action":"addItem","context":"/contacts"}'>➕ Add contact</button>
<button data-smark='{"action":"export","context":"/invoice"}'>💾 Export invoice</button>
```

Paths traverse the SmarkForm tree, not the DOM, and support parents (`..`),
siblings (`.-1`) and wildcards (`*`).

👉 Full reference: [Form Traversing](https://smarkform.bitifet.net/guides/form_traversing).


## Why SmarkForm?

| Approach | UI defined by | Data model | Dynamic nested lists |
|----------|---------------|------------|----------------------|
| Native HTML | HTML | Application-defined | Application-defined |
| Framework form libraries | Framework components/templates | Varies by library; may use controlled or uncontrolled controls | Library- and application-dependent |
| Schema-driven form generators | Schema and renderer | Schema/form-library model | Renderer-dependent |
| **SmarkForm** | **Authored HTML** | **Component tree exported as JSON** | **Built-in list actions** |

SmarkForm uses **HTML as the form definition**: your markup describes the
interface and component structure, while the JSON data model is composed from
that structure.


## How it works

SmarkForm combines three ideas:

- **A compositional form model.** Fields, forms, and lists compose recursively.
  Forms export objects, lists export arrays, and the same rules apply at any
  nesting level.
- **Declarative trigger discovery.** Put an action on a trigger control and
  SmarkForm discovers and wires it. The trigger's position in the component
  tree selects its natural action context; `context` and `target` options let
  you specify relationships when placement alone is not the right fit.
- **A DOM-first implementation.** The marked-up DOM and native controls are the
  working representation of the form's structure and current values while the
  document is open. SmarkForm manages that structure instead of asking
  application code to keep a parallel form-state model in sync.

These ideas move repetitive form-management plumbing into the library, leaving
your JavaScript for application logic, integrations, custom interactions, and
other behavior that makes your application unique.

👉 Read more: [Rethinking Web Forms](https://smarkform.bitifet.net/advanced_topics/rethinking_web_forms).

## What you get

**Core concepts** — how SmarkForm works:

  * [Markup-driven](https://smarkform.bitifet.net/about/features#markup-agnostic):
    marked elements declare fields, triggers, and labels; fields return values
    while forms and lists compose into structured JSON.
  * [Nested forms](https://smarkform.bitifet.net/about/features#nestable-forms)
    and [variable-length lists](https://smarkform.bitifet.net/about/features#variable-length-lists)
    are themselves fields, so they nest to any depth — of scalars or subforms.
  * Declarative [triggers, actions and contexts](https://smarkform.bitifet.net/guides/form_traversing),
    addressed by relative paths — not by DOM position.
  * [JSON import and export](https://smarkform.bitifet.net/about/features#json-based)
    for the whole form or any sub-tree.

**Benefits** — why you'd want it:

  * Less repetitive wiring between controls and data.
  * Complete freedom over layout and CSS — SmarkForm imposes neither.
  * [Framework independence](https://smarkform.bitifet.net/about/features#markup-agnostic):
    works with whatever renders your HTML.
  * [Keyboard navigation](https://smarkform.bitifet.net/about/features#consistent-user-experience)
    and [accessibility](https://smarkform.bitifet.net/about/features#a11y-friendly)
    built in.

**Secondary properties** — nice to have:

  * [Lightweight and dependency-free](https://smarkform.bitifet.net/about/features#lightweight-yet-highly-compatible).
  * [Context-driven hotkeys](https://smarkform.bitifet.net/about/features#context-driven-hotkeys).
  * [Extendable](https://smarkform.bitifet.net/about/features#flexible-and-extendable)
    with custom component types and HTML
    [mixin templates](https://smarkform.bitifet.net/guides/mixin_types).


## Install

```sh
npm install smarkform
```

Or load it straight from a CDN — as a global UMD script:

```html
<script src="https://cdn.jsdelivr.net/npm/smarkform/dist/SmarkForm.umd.js"></script>
<script>
  const form = new SmarkForm(document.querySelector("#form"));
</script>
```

...or as an ES module:

```html
<script type="module">
  import SmarkForm from "https://cdn.jsdelivr.net/npm/smarkform/dist/SmarkForm.esm.js";
</script>
```

> 📌 The snippets above track the latest published version (handy for
> playgrounds). For production, pin a specific version; see
> [Getting SmarkForm](https://smarkform.bitifet.net/start_here/getting_smarkform).


## Framework agnostic — on purpose

SmarkForm is not a React, Vue or Svelte library, and that is a deliberate
choice. It manages the form markup you already have, so it composes with
whatever rendered it — server-side templates, vanilla JavaScript, Web
Components, or a component framework. Point `new SmarkForm(...)` at a
container and SmarkForm owns that form's **structure and interaction**, not
your rendering.

## What you keep control over

- **HTML and CSS.** SmarkForm enhances the markup you author; it does not
  impose a renderer, a widget system, or a fixed layout.
- **Native semantics.** Labels, fieldsets, native inputs, and browser behavior
  remain part of the interface.
- **Application JavaScript.** SmarkForm handles much of the form-management
  plumbing, but your code still owns business rules, integrations, validation
  flows, persistence, and custom interactions.
- **Backend responsibilities.** Server-side validation, authorization, CSRF
  protection, and data handling remain on the server.


## Scope: structure and interaction, not validation

SmarkForm manages the structure and interaction of your form. It does **not**
replace native HTML validation or your server-side validation. Use the
platform:

```html
<input name="email" type="email" required data-smark>
```


## Accessibility

SmarkForm keeps forms keyboard-navigable, manages focus around dynamically
added and removed items, and fills in missing ARIA attributes where it can.
Semantic labelling remains the responsibility of your markup. Feedback and
bug reports are welcome in the
[A11Y discussion](https://github.com/bitifet/SmarkForm/discussions/25).

👉 See [Smooth navigation](https://smarkform.bitifet.net/accessibility/keyboard_navigation)
and [Context-driven hotkeys](https://smarkform.bitifet.net/accessibility/hotkeys)
for keyboard-first examples.


## Size

**~110 KB minified · ~30 KB gzip · ~26 KB brotli · zero runtime
dependencies**, shipped as both a tree-shakeable ES module and a universal UMD
bundle.

The dependency count is the important number: SmarkForm pulls in nothing else,
so it never becomes the reason you need another framework in your page.


## Status and roadmap

SmarkForm is at **0.x**: the implemented features are stable and in active use,
but the public API may still change before 1.0.

Planned library capabilities are listed in the
[Roadmap](https://smarkform.bitifet.net/about/roadmap). Roadmap entries describe
directions, not release commitments.


## Usage and Documentation

For detailed usage instructions and API reference check out the
[📔 SmarkForm Reference Manual](https://smarkform.bitifet.net).

<a href="https://smarkform.bitifet.net">
<img align="right" alt="Reference Manual" src="docs/assets/ReferenceManual.png" />
</a>

  * [Showcase](https://smarkform.bitifet.net/showcase_examples/showcase) — interactive
    examples of everything SmarkForm can do.

  * [Quick Start](https://smarkform.bitifet.net/start_here/quick_start) —
    from an empty page to a working form.

  * [Rethinking Web Forms](https://smarkform.bitifet.net/advanced_topics/rethinking_web_forms) —
    the architecture behind SmarkForm's form model, trigger routing, and DOM-first design.

  * [Live Examples](https://smarkform.bitifet.net/showcase_examples/examples) —
    downloadable forms you can run locally and tinker with.

  * [Getting SmarkForm](https://smarkform.bitifet.net/start_here/getting_smarkform) —
    ESM and UMD, via npm, GitHub or CDN.

  * [Developer Cheatsheet](https://smarkform.bitifet.net/component_reference/cheatsheet) —
    the whole API at a glance.


## Troubleshooting and FAQ

For troubleshooting tips and frequently asked questions, see the
[Frequently Asked Questions (FAQ)](https://smarkform.bitifet.net/about/faq).


## Community and Support

Open a [discussion on the GitHub repository](https://github.com/bitifet/SmarkForm/discussions)
if you don't find an answer in the docs.

You can also reach out through the [Contact Page](https://smarkform.bitifet.net/community/contact)
or by email at [smarkform@bitifet.net](mailto:smarkform@bitifet.net).

### 🚀 Stay tuned

<div style="display: flex; flex-wrap: wrap; justify-content: center; gap: 1rem; padding: 1rem;">
  <div style="flex: 1; max-width: 20vw; min-width: 250px; text-align: center;">
    <b>News and announcements:</b>
    <a href="https://t.me/smarkform" rel="noopener noreferrer">
    <img src="https://raw.githubusercontent.com/bitifet/SmarkForm/main/docs/assets/Telegram_Channel.png" alt="SmarkForm Telegram Channel" style="width: 100%; height: auto;">
    </a>
  </div>
  <div style="flex: 1; max-width: 20vw; min-width: 250px; text-align: center;">
    <b>Community Chat:</b>
    <a href="https://t.me/SmarkFormCommunity" rel="noopener noreferrer">
    <img src="https://raw.githubusercontent.com/bitifet/SmarkForm/main/docs/assets/Telegram_Community.png" alt="SmarkForm Telegram Community" style="width: 100%; height: auto;">
    </a>
  </div>
</div>


## Contributing

Contributions are welcome! If you find any issues or have suggestions for improvements, please open an issue or submit a pull request.

Before contributing, make sure to read our [contribution guidelines](CONTRIBUTING.md).

Please note that this project is released with a [Contributor Code of Conduct](CODE_OF_CONDUCT.md). By participating in this project you agree to abide by its terms.


## License

  [MIT](LICENSE)


## Keywords

front-end – form – form-controller – form-library – json-form – lightweight –
vanilla – css-agnostic – DOM – html-form – no-dependencies – a11y
