# Documentation Examples — Agent Knowledge

This document describes how the Jekyll documentation example playground works and how to add/update examples. It is intended to help coding agents make correct changes to documentation.

## Two Kinds of Examples

The site has a read-only archive of the original standalone forms and actively
maintained sampletab examples. They serve different purposes and use different
mechanisms.

### 1. Legacy standalone examples (read-only archive)

The original Pug sources and their Rollup/Sass build were retired. Their
generated HTML and CSS are preserved in
`docs/_showcase_examples/.legacy_examples/`; the public
`/showcase_examples/legacy_examples` page uses `docs/_data/legacy_examples.csv`
to browse them. `scripts/sync_documentation_assets.sh` copies that committed
archive to the public static path `docs/assets/legacy-examples/`.

Do not add new examples to this archive or restore its old compiler pipeline.
The legacy page is intentionally excluded from navigation, search, and the
sitemap; the current Examples page links to it for historical reference. The
download page and CDN guide still use the archived stylesheet and blank-template
assets. Pug remains a development dependency because Playwright fixture helpers
use it, not to build the archived pages; Sass is no longer a root npm dependency.

### 2. Inline Jekyll Playground examples (co-located in `.md` docs)

### 2. Inline Jekyll Playground Examples (co-located in `.md` docs)

These are embedded directly inside Markdown documentation pages using the `sampletabs_tpl.md` Liquid include. They render a tabbed preview+editor widget right inside the doc page.

---

## Architecture Overview (Inline Playground)

Documentation examples are rendered by two Liquid template files in `docs/_includes/components/`:

- **`sampletabs_tpl.md`**: The main template — renders the tabbed HTML/CSS/JS/Assets preview with all controls
- **`sampletabs_ctrl.md`**: The control logic (JS/CSS for tabs, playground buttons, hints)

Example usage in a `.md` doc file:

```liquid
{% capture myHtml %}
<form data-smark='{"name":"myForm"}'>
  <input data-smark type="text" name="name">
</form>
{% endcapture %}

{% include components/sampletabs_tpl.md
    formId="my_example"
    htmlSource=myHtml
    showEditor=true
%}
```

### Required: `id="myForm$$"` Root Wrapper

**Every sampletabs example MUST use `id="myForm$$"` as the root wrapper element ID.** The template strips `$$` at render time (both in Liquid and JavaScript), so the runtime ID becomes `id="myForm"`.

The auto-generated `jsHead` calls `new SmarkForm(document.getElementById("myForm$$"))`. If the example provides a custom `jsHead`, it must use `document.getElementById("myForm$$")` — never a literal `#id` selector — as the SmarkForm constructor argument.

**Correct pattern (playable example inside a capture):**
```html
<div id="myForm$$">
  <div data-smark='{"type":"form","name":"myFormName"}'>
    <input data-smark='{"name":"fieldName","mask":"someMask"}'>
  </div>
</div>
```
```javascript
SmarkForm.registerMask("someMask", (node) => { ... });
const myForm = new SmarkForm(document.getElementById("myForm$$"));
```

**Do NOT use:**
- Custom IDs like `id="payment"`, `id="product"` as the root — these break the playground editor's "demo" subform wrapping mechanism.
- `new SmarkForm("#customId")` — always use `document.getElementById("myForm$$")`.
- `data-smark` on the `id="myForm$$"` wrapper itself — the wrapper should be a plain DOM container. The `data-smark` belongs on the inner form element(s).

**CDN `<script>` tags** for external libraries (e.g. IMask) should be placed **before** the `id="myForm$$"` wrapper, not inside it. The test runner's `isFormRoot()` function now skips leading `<script>` tags when detecting the root wrapper, so `htmlSource` starting with `<script>` followed by `<div id="myForm$$">` is correctly recognised as having a root — no extra wrapper is added.

For an external ES module needed only inside the preview iframe, a page-scoped
`<link rel="modulepreload">` can warm the browser's HTTP cache while keeping a
normal static module import in the example. Mark only the pages containing that
example in front matter and condition the hint in `docs/_includes/head_custom.html`;
avoid site-wide preloads for example-only dependencies. Match the exact module
URL and CORS credentials mode (`crossorigin="anonymous"` for public CDNs). The
preloaded document's module map is separate from the iframe's, so this helps
through the shared HTTP cache rather than sharing an evaluated module; caching
is still subject to the browser and CDN response headers.

**Why this matters:** When `showEditor=true`, the playground wraps the example in a "demo" subform. The `smarkformBuildEditorHtml()` function in the controller extracts the wrapper (found by `id="myForm$$"`) and inserts the demo subform inside it. A custom ID breaks this extraction, causing incorrect export nesting (e.g. `{cardNumber: null}` instead of `{payment: {cardNumber: null}}`).

**The `demo` wrapper also shifts *inline trigger buttons* one level deeper**, so any example-local trigger (`data-smark` with `action`) that targets a sibling field must use a **relative `context`** (e.g. `"context":"report"`), NOT an absolute path (`"/report"`). Absolute paths resolve from the whole form root and fail with `UNKNOWN_ACTION` in the editor preview even though the co-located tests (which do not use the editor wrapper) pass. This bit the `file` chapter's `download` buttons. Example-local buttons that precede/contain the field are unaffected. The sampletab's own `export`/`import`/`clear` controls already use relative `context:"demo"` for the same reason.

**Malformed sibling HTML silently breaks the playground buttons.** A stray or missing closing tag inside the example body (e.g. a leftover `</p>` after an edit) changes how the browser recovers the DOM, so the sampletab's own `Export`/`Import`/`Clear` buttons can end up **nested inside a component** (typically a singleton container) instead of staying siblings of the `demo` subform. Their `context:"demo"` then resolves against that component and every click throws `RenderError: Unknown action export/import/clear`, replacing the whole form. `Reset` keeps working because it has no `context` and walks up to the `demo` form. Co-located tests still pass (no editor wrapper), so rely on the real preview, not just the tests. Check that every `data-smark` container is properly closed when symptoms like this appear.

## Include Parameters

| Parameter | Default | Description |
|-----------|---------|-------------|
| `formId` | (required) | Unique ID suffix for this example. Used to generate `myForm-<formId>` element ID. |
| `htmlSource` | `'-'` | HTML source string. Pass an undefined variable to show a "Missing Example" placeholder (used to plan future examples). |
| `assetsSource` | `'-'` | Optional HTML asset snippets (for example, external module imports). Shown in the Assets tab and injected after example markup in the preview and co-located tests. |
| `cssSource` | `'-'` | CSS source string |
| `jsHead` | (generated) | JS initialization code. The displayed demoValue variant parses the copyable `demo-data` script before constructing the form. |
| `notes` | `'-'` | Markdown/HTML notes shown below the example |
| `title` | omitted | Short description of what the example's form does. Prepended to its Notes tab and used as the heading in the generated Showcase collection. |
| `showEditor` | `false` | Initial preview-only JSON editor state. “Show playground editor” starts checked for `true` and unchecked when omitted; explicit `false` disables it. Edit mode's separate “Include playground editor” checkbox always starts unchecked and is also disabled by explicit `false`. |
| `selected` | `'html'` | Which tab is initially active |
| `minHeight` | auto | Minimum preview iframe height as a percentage of the viewport, **clamped to 25–90**. The iframe auto-sizes to its **measured** content on the first render and remeasures when the playground editor is included or removed, never below this floor and never above 90% of the viewport. If omitted, a small absolute floor (75px) is used — the height is never guessed from the HTML source. |
| `showcase_order` | omitted | Numeric order in the generated Showcase collection. Only marked examples appear there; each is rendered with the Preview tab selected and links back to its original example anchor. Equal values are ordered by source path and document order. |

The collector resolves the example's captures, finds the closest preceding
Markdown heading, and writes a generated Liquid/Markdown include at
`docs/_includes/showcase_examples.md`. That include is rendered at the bottom
of the Showcase page. Do not edit it directly; rerun
`node scripts/collect-docs-examples.js` after changing marked examples.

Use `showEditor=true` when the JSON editor should appear on initial preview.
Omit the option when it is unnecessary for the example but readers may still
benefit from it; the preview starts without it and the Show checkbox can add it.
Set `showEditor=false` only when adding the editor would conflict with the
example (for example, when its own Import/Export handlers or focus sequence
would be changed).

Outside Edit mode, the **Show playground editor** checkbox affects only the
preview; the HTML and JavaScript tabs always show the original example source.
Inside Edit mode, **Include playground editor** always starts unchecked,
independent of the Show checkbox. Checking it updates the editable HTML/JS and
preview together. The editor-wrapped source is generated by
`smarkformBuildEditorHtml()` in `sampletabs_ctrl.md`. The per-example `❓` link
points to the shared Playground guide rather than opening a repeated help tab.
The adjacent Maximize/Restore button expands the entire sampletab over the
viewport, makes the background inert, and supports Escape to close. In a
maximized landscape preview, the playground editor moves to a right-hand pane
and the Export/Import/Reset/Clear rail rotates counterclockwise; portrait keeps
the editor stacked. Notes moves alongside the other tabs, while a color-scheme-
aware SmarkForm logo occupies the right edge and switches between full and
compact assets based on available width. The transition honors reduced-motion
preferences. The outer layout and iframe each carry their own
`smarkform-maximized` state class so their CSS can adapt together.
Toggling editor inclusion remeasures the iframe because its layout changes;
source-only edits keep the established height, and a manual preview resize is
retained as a floor when the editor is toggled.

Tab links use `#example-<formId>:<tab>` (for example,
`#example-contact:preview`). Each ordinary suffixed fragment has a real anchor
target, so an external link scrolls natively to the tab row and selects that
tab. Append `_fs` to open the same example directly in fullscreen, such as
`#example-contact:preview_fs`; `#example-contact_fs` opens the configured
default tab fullscreen. The `_fs` target is handled by the controller and
scrolls to the example before opening so Escape restores the page at that spot.
Clicking tabs updates the hash and selection without adding a history stop; tab
changes while maximized retain `_fs`, and Restore/Escape remove it. A bare
`#example-<formId>` link scrolls to the example and selects its configured
default tab. The controller still accepts the legacy `@` separator, including
with `_fs`, using a scroll fallback for existing links.

### `minHeight` and iframe Auto-sizing

`minHeight` replaces the old `height` parameter (which was a **maximum** cap). In normal mode, the preview iframe grows/shrinks to fit its **measured, rendered content** on the first render. Maximized mode instead fills the overlay's available preview pane:

```
finalHeight = max(minHeight, min(measuredContentHeight + 20, 90% of viewport))
```

- **Floor**: `minHeight`% of the viewport (clamped to 25–90); it only binds when the measured content is shorter than it. If omitted, a fixed 75px absolute floor (matching the `.smarkform-preview-frame` CSS `min-height`) is used — there is **no default derived from the HTML line count**, so a small/empty example is never inflated by a guessed percentage.
- **Measurement**: the iframe is temporarily collapsed to 0px so `scrollHeight` reflects the real content instead of the iframe's own height (which would otherwise stretch `html`/`body` to it). Editor mode additionally overrides the `editorCss` flex rules (`height:auto`/`overflow:visible` on `html`/`body`/`#myForm`/its flex child) before reading `scrollHeight`.
- **Async growth**: after the first measurement the content is re-sampled briefly (3 retries, 150ms apart) and the **largest** measurement wins, so async-initializing examples (mixins, masks, lists) are sized to their final content rather than a premature small height.
- **Ceiling**: a hard `SMARKFORM_AUTOSIZE_MAX_PCT = 90` (% of viewport) — an example can never render so tall that it pushes the page's tabs or controls out of view.
- **Re-render behavior**: source edits and Run keep the established preview height. Changing whether the JSON editor is included remeasures the iframe, since the editor can be taller than the example; a manually resized height is retained as a lower bound during that mode change.

Call sites use `minHeight=NN` (e.g. `minHeight=45`); doctabs keep their own `height` parameter.

## `demoValue` Parameter — How It Works

The Assets tab appears when `demoValue` or `assetsSource` is provided. When
`demoValue` is present:

1. **Sample data asset:** The Assets tab shows the complete, copyable script
   element with pretty-printed JSON:
   ```html
   <script id="demo-data" type="application/json">
   <demoValue JSON>
   </script>
   ```
   The preview injects the same script before the example's `myForm$$` root.
   `assetsSource` adds additional HTML assets, shown in a separate section of
   this tab and injected after the example markup. The HTML tab remains focused
   on the example markup; in Edit mode the sample-data and additional-asset
   sections become separate editors, and Run uses their current contents. Treat
   `demo-data` as a reserved ID; don't author another element with that ID in
   the example.

2. **Displayed JS:** Read the payload from that script instead of copying a large
   JSON object into the JS tab:
   ```javascript
   const value = JSON.parse(document.getElementById("demo-data").textContent);
   const myForm = new SmarkForm(document.getElementById("myForm-example"), {value});
    ```
    The reader-facing Assets tab keeps the plain sample-data payload and
    pretty-prints and syntax-highlights JSON with two-space indentation when Edit
    mode is off, even if Show playground editor is checked. In Edit mode, its
    JSON follows the Include
   playground editor toggle and wraps under `demo` when checked. The preview
   script follows whichever editor mode is active. The JS accessor and
   constructor code remain the same; only the script's JSON value changes.

3. **Reset behavior:** The Reset button has no `context` — it resets the **root**
   form. With the playground editor included, the root default contains
   `{demo: demoValue}`; Reset restores the sample values and clears the editor
   textarea. `set_default` does not propagate to child forms.

4. **Test isolation:** The regular co-located smoke test starts empty. If an
   example's custom `jsHead` reads `demo-data`, the harness provides an empty
   `{}` script. The auto-generated `demoValue round-trip` test provides the real
   payload in that script and verifies the export matches it.

### Example

```liquid
{% capture demoValue %}{"name": "Alice Johnson", "email": "alice@example.com"}{% endcapture %}

{% include components/sampletabs_tpl.md
    formId="contact_form"
    htmlSource=myHtml
    showEditor=true
    demoValue=demoValue
%}
```

### When to Skip `demoValue`

`demoValue` is the **default way to preload data** in every sampletabs-based
documentation example. It keeps co-located tests value-independent (they always
see an empty form), avoids the playground-editor `demo`-subform wrapping bug
that a hardcoded `jsHead` value introduces, and enables the auto-generated
`demoValue round-trip` smoke test. Only skip it in the following cases:

- **Error demonstration examples** (`expectedPageErrors=1`): Adding a `demoValue` is pointless unless the error itself could be triggered by the default value.
- **Undefined `htmlSource` (placeholder examples)**: When `htmlSource` is an undefined variable, the template renders a "Missing Example" placeholder; there's nothing to pre-populate.
- **Inline value already set**: Examples that already set initial values via an inline HTML `value` attribute or `data-smark='{"value":...}'` (e.g., `clear_reset_form`). Don't add `demoValue` on top of an existing inline value to avoid confusion.

### Tip: Harvesting Realistic Demo Data

The easiest way to produce a correct `demoValue` JSON for an existing example:
1. Open the documentation page in a browser (use `npm run servedoc`)
2. Fill in realistic data directly in the **Preview** tab
3. Click the **⬇️ Export** button
4. Copy the JSON from the editor textarea
5. Paste as the `demoValue` capture in Liquid, tweaking as needed

This ensures the JSON structure exactly matches what the form expects. One common tweak: if a list uses `export_empties:false`, the exported JSON will omit empty items — but if you want Reset to restore a list with one empty item, provide `[{}]` in `demoValue` for that list.

## Playground Buttons

The standard playground buttons (in order) are:
```
⬇️ Export | ⬆️ Import | ♻️ Reset | ❌ Clear
```

The Reset button has **no context** — it targets the root form (not just `demo`). This means it restores `demoValue` AND clears the editor textarea (both are children of the root). The root form's `defaultValue` is set via `value: {"demo": demoValue}` in the JS constructor.

Print styles hide all four buttons (`display: none !important`).

## The Demo/Editor Structure

The playground renders a root SmarkForm with two children:
- `demo` — the form container for the example's HTML
- `editor` — the JSON textarea (shown when `showEditor=true`)

```html
<div id="myForm-<formId>">          <!-- root form (defaultValue includes demoValue) -->
  <div data-smark='{"name":"demo"}'>
    <!-- the example's HTML goes here -->
  </div>
  <textarea data-smark='{"name":"editor"}'></textarea>  <!-- if showEditor=true -->
</div>
```

The ⬇️ Export and ⬆️ Import buttons target `context:"demo"` to operate on the demo subform only. The ♻️ Reset button has no context and targets the root form. The ❌ Clear button targets `context:"demo"` to clear the demo subform only.

In normal preview mode, the root (`#myForm`) and generated editor stack use
`98vw` in the iframe so a short or intrinsically narrow example does not make
the form, controls, and JSON editor appear as a narrow column. Maximized mode
overrides those widths; in landscape the editor is a right-side pane. Keep the
shared layout rules in `sampletabs_ctrl.md`; custom example CSS may still
override them intentionally outside maximized mode.

When relocating or consolidating an example, preserve its visual appeal and
realistic cues as well as its behavior. Prefer domain-specific labels (for
example, numbered telephone rows), compact accessible controls, and light
visual grouping over verbose button text, default list bullets, or unnecessary
nested frames. Use the sample's Notes tab for a short “Try it” prompt and links
to related features rather than stripping those features out solely to keep the
example minimal.

Set `showcase_order=<number>` only for examples that belong in the curated
cross-document collection at the bottom of the Showcase page. Provide a concise
`title` describing the form itself; the collector uses it for the gallery
heading and the sample's Notes tab. If the title is omitted, it uses the closest
preceding Markdown heading. The source link omits the tab suffix, preserving the
original sample's default-tab behavior.

## Co-located Tests

Tests are JavaScript strings captured in Liquid and passed via `tests=`:

```liquid
{% capture myTests %}
export default async ({ page, expect, id, root, readField, writeField }) => {
    await expect(root).toBeVisible();
    // ...
};
{% endcapture %}

{% include components/sampletabs_tpl.md
    formId="my_example"
    htmlSource=myHtml
    tests=myTests
%}
```

### Test Helper Functions

| Function | Description |
|----------|-------------|
| `readField('/path')` | Export the field at path (returns its current value) |
| `writeField('/path', value)` | Import value into field at path |
| `page.getByTitle('...')` | Locate button by title attribute |
| `page.getByRole('button', { name: '...' })` | Locate button by text |
| `root` | Playwright locator for the form's root element |

### Avoid Exact `data-smark` String Locators

SmarkForm **transposes allowed HTML attributes into the `data-smark` options object at render**, so the rendered `data-smark` value can differ from the authored string — it only happens when the tag actually carries a transposable HTML attribute, which is why the resulting test failure is intermittent ("passes sometimes, not always"). An exact-string attribute locator like `[data-smark='{"action":"clear"}']` is therefore fragile.

Prefer role/text/class/structural locators:

```javascript
await page.getByRole('button', { name: 'Clear' }).click();      // ✓
// await page.click(`[data-smark='{"action":"clear"}']`);       // ✗ fragile
```

This bit the singleton chapter's `reset`/`addItem` buttons in `the_singleton_pattern.md` (`singleton_color_reset` and `singleton_phones`). Always reach for `getByRole('button', { name: ... })`, text, or class selectors over exact `data-smark` JSON strings when writing co-located tests.

### Bare-Emoji Buttons: `getByRole` Name = the Emoji, Not the `title`

Buttons rendered as **bare emoji** (`<button title='Reset'>❌</button>`, `➕`, `➖`) expose the emoji glyph itself as the accessible name — Playwright sees `button "❌"`. The `title` attribute only provides the tooltip and is **not** used for the accessible name (visible text content wins), so `getByRole('button', { name: 'Reset' })` fails even though the `title` exists. Use `page.getByTitle('Reset')` (or match the glyph: `{ name: '❌' }`) instead. This combination — bare emoji + `title` for a11y/Tooltip and `getByTitle` in tests — is the canonical pattern used in the singleton chapter.

### Important: Tests See Empty Forms (co-located tests)

The regular co-located test still starts with an **empty form**, regardless of `demoValue`. Tests should NOT assume data is pre-loaded.

A separate **demoValue round-trip** test (auto-generated) initialises the form with the demoValue and verifies the export matches. This is a different test with a different purpose.

If a test needs non-null values, use `writeField` to set them explicitly:
```javascript
await writeField('/fieldname', 'some value');
```

### `export_empties` in Tests

When lists have `export_empties:false`, null/empty items are stripped from the exported array:
```javascript
// 3 null intervals in DOM → exported as []
expect(await readField('/myList')).toEqual([]);
```

To test duplication proves data is copied (not reset), write actual values first:
```javascript
await writeField('/items/0/name', 'Test Name');
await page.getByRole('button', { name: '✨' }).click();
expect(await readField('/items/1/name')).toBe('Test Name'); // copied, not null
```

## Collector (`scripts/collect-docs-examples.js`)

The collector scans all `.md` files in `docs/` looking for `include components/sampletabs_tpl.md` calls and extracts parameters into a test manifest (`test/.cache/docs_examples.json`).

### `DOCS_ONLY_PARAMS`

Previously, the `demoValue` parameter was listed in `DOCS_ONLY_PARAMS` and filtered out before building the manifest. **This has changed**: `demoValue` is now collected and stored in the manifest, and a dedicated demoValue round-trip smoke test is generated for every example that declares one.

There are currently no parameters in `DOCS_ONLY_PARAMS`.

### Media Examples

Media examples depend on URL imports being fetched and embedded at runtime. Use `demoValue` with a **same-origin/CORS URL** when demonstrating `image`, `video`, or a future audio field. Authors of examples should:

- Reserve layout space with `width`/`height` attributes or CSS `aspect-ratio` to avoid layout shift.
- Keep trigger contexts **relative** (`"context":"demo"`) — the editor wraps the example in a `demo` subform, so absolute paths break in preview.
- Remember that `demoValue` round-trip smoke tests compare the exported JSON. Large embedded media values inflate the JSON textarea and may be slow to render; prefer small demo assets.
- Use `action:"rename"` for gallery/singleton filename controls. Legacy `contenteditable` captions still work but lack the trigger action regularity.

### `smarkformOptions` — security and behaviour options

SmarkForm applies a **secure-by-default** policy for features that carry a security risk.
Examples that need these features must explicitly opt in via `smarkformOptions`:

```liquid
{% include components/sampletabs_tpl.md
    formId="my_mixin_example"
    htmlSource=my_mixin_example_html
    smarkformOptions='{"allowLocalMixinScripts":"allow"}'
    tests=my_mixin_example_tests
%}
```

The `smarkformOptions` JSON is:
- Merged into the generated `default_jsHead` constructor call in the iframe preview.
- Stored in the test manifest and injected into the test harness for both smoke tests and demoValue round-trips.

**Commonly needed options:**

| Option | Values | Default | When needed |
|--------|--------|---------|-------------|
| `allowLocalMixinScripts` | `"block"` / `"noscript"` / `"allow"` | `"block"` | Examples using `<script>` inside a local (`#id`) mixin template |
| `allowSameOriginMixinScripts` | `"block"` / `"noscript"` / `"allow"` | `"block"` | Examples using `<script>` inside a same-origin external mixin template |
| `allowCrossOriginMixinScripts` | `"block"` / `"noscript"` / `"allow"` | `"block"` | Examples using `<script>` inside a cross-origin mixin template |
| `allowExternalMixins` | `"block"` / `"same-origin"` / `"allow"` | `"block"` | Examples using mixin type references with an external URL |
| `enable_json_encoding` | `true` / `false` | `false` | Examples using `enctype="application/json"` form submission |

**Important:** `smarkformOptions` only works with the auto-generated `default_jsHead`. If you
provide a custom `jsHead`, you must incorporate the security options into it manually.

### demoValue in the manifest

The manifest includes the parsed `demoValue` and a `hasDemoValue` flag. The flag
distinguishes an omitted parameter from a provided JSON `null`. The collector
processes captures and includes in **document order**, so each include sees only
the captures defined before it in the file. This correctly handles files like
`showcase.md` where the capture variable is redefined multiple times.

When writing a `demoValue`, use canonical data formats:
- **Time fields**: `"HH:MM:SS"` (e.g. `"14:30:00"`) — SmarkForm normalises shorter strings to include seconds on export.
- **Number fields**: plain numbers (e.g. `3`, not `"3"`) — `type="number"` inputs export numbers, not strings.

### demoValue round-trip smoke test

For every example with a `demoValue`, the test runner automatically generates a `(demoValue round-trip)` test that:

1. Embeds the payload in `<script id="demo-data" type="application/json">` and initializes the form by parsing that script.
2. Waits for `myForm.rendered` then re-imports demoValue to ensure nested sub-forms receive the value.
3. Exports and compares using `deepFilterFalsy()` which filters falsy items out of arrays (to handle `export_empties:false`).

Existing co-located tests are unaffected — they still start with an empty form.

Sampletabs show the complete JSON script and optional supporting source in an
**Assets** tab immediately before Preview. The preview inserts the demo script
before the example's `myForm$$` root, so custom JS can read it with
`JSON.parse(document.getElementById("demo-data").textContent)`. The shared
controller pretty-prints plain and editor-wrapped payloads with two-space
indentation; source `demoValue` captures can remain compact.

## Adding Realistic Demo Data

To add pre-populated data to an existing example:

1. Capture the JSON value in Liquid:
   ```liquid
   {% capture demoValue %}{"field1": "value1", "field2": "value2"}{% endcapture %}
   ```

2. Pass it to the include:
   ```liquid
   {% include components/sampletabs_tpl.md
       formId="..."
       demoValue=demoValue
       ...
   %}
   ```

3. The JSON must match the structure expected by the demo form's HTML.

4. For list fields: provide an array, e.g., `[{"name": "Alice"}, {"name": "Bob"}]`

5. For nested forms: match the nesting, e.g.:
   ```json
   {"user": {"name": "Alice", "email": "alice@example.com"}}
   ```

## Updating `sampletabs_tpl.md`

Key sections in the template (refer to named captures rather than line numbers):

- `default_jsHead` / `default_jsHead_display` conditional block — generates the two JS variants based on `demoValue`
- `jsHead` / `jsHead_display` assignment (supports `include.jsHead` override)
- `default_buttons` capture — the four action buttons
- `rendered_jsSource` uses `jsHead_display` for the JS tab display
- Actual form initialization uses `jsHead` (the executed version)
- `full_htmlSource` wraps the example HTML in the `demo` subform div, injecting `demoValue_inner` if set
- Live iframe rendering and auto-sizing logic lives in `sampletabs_ctrl.md` under functions such as `smarkformBuildEditorHtml`, `smarkformRenderIframe`, `smarkformAutosize`, and `smarkformRenderScheduler`

## Updating Print Styles

In `sampletabs_ctrl.md`, the print style block hides all interactive controls. To hide a new button type, add it to the list:
```css
button[data-smark*='"action":"reset"'] {
  display: none !important;
}
```

## Critical Constraint: Preserve the SmarkForm-Based Playground Editor

**DO NOT** replace the playground editor's SmarkForm components (`demo` subform, `data-smark` buttons, `data-smark` editor textarea) with plain HTML elements + JS helpers. The SmarkForm-based editor is a deliberate design that demonstrates SmarkForm's power — the editor itself is a SmarkForm form.

The `demo` subform isolates the example's fields from the editor textarea:
- Export/Import buttons operate on `context:"demo"` (target the demo subform)
- The editor is a sibling `<textarea data-smark='{"name":"editor","type":"input"}'>`
- Reset targets the root form (no context), restoring demo values AND clearing editor

**Lesson learned**: Before making deep changes to the playground editor architecture, always ask the user. The old implementation is intentionally built this way.

### The `find()` Path Problem

Because the example's HTML is nested under a `demo` subform, example JS code using absolute paths like `find("/cardNumber")` will fail — the actual path is `/demo/cardNumber`. This is a known trade-off. Solutions should preserve the SmarkForm-based editor approach.

## Singleton + List Pattern in Co-located Examples

The `field_masking.md` Custom Mask example demonstrates a phone list with singleton-wrapped fields inside a list template:

```html
<template id="phoneTmpl">
  <p style="display:flex;gap:8px;margin:4px 0;align-items:center">
    <span data-smark='{"type":"input","name":"phone","mask":"digits"}'>
      <input data-smark type="tel" placeholder="Phone number">
    </span>
    <button data-smark='{"type":"removebutton"}' title="Remove">✕</button>
  </p>
</template>
```

Key details:
- **Singleton wrapper**: `<span data-smark='{"type":"input"…}'>` is not an INPUT tag, so SmarkForm treats it as a singleton — a form containing exactly one field. The inner `<input data-smark>` inherits options (including `mask`) from the singleton.
- **Mask on wrapper**: The `mask` property is set on the singleton wrapper, not on the inner `<input>`. It is inherited automatically.
- **`type:"input"` is safe for singletons**: Unlike `type:"number"`, the `input` type has no `validateInputType()` call, so there is no timing issue with mask application (the mask schedules `_applyMask()` via `onRendered`, which fires after render completes).
- **List with singleton items**: The `<template>` creates list items where each phone is a singleton field. The list's add/remove buttons work normally alongside masking.
- **Test with empty list**: The co-located test checks the list starts empty (`readField('/contacts/phones')` returns `[]`). Tests that interact with list items must use paths like `/contacts/phones/0/phone`.
