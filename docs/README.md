# SmarkForm Documentation Site

> **Note**: This README is about setting up and building the SmarkForm
> documentation website. If you're looking for information about **using
> SmarkForm** itself, please see the main documentation at
> [index.md](index.md).


## Documentation Source

Documentation source can be found in [/docs](/docs) directory of this
repository.

It uses [Jekyll](https://jekyllrb.com/) and
[just-the-docs](https://just-the-docs.github.io/just-the-docs/) Jekyll layout
and it is automatically deployed by GitHub infrastructure anytime new revision
is pushed..


## Documentation Building

To build SmarkForm documentation localloy you first need to install follow this
instructions:

  * [Install Jekyll prerequisites](https://jekyllrb.com/docs/installation/)

  * Execute `gem install jekyll bundler`.

  * Run `npm run doc`.

Then you will be able to see the documentation at `http://localhost:4000` or
`http://<your-ip>:4000`.


## Code Snippets

Code snippets included in the documentation are defined inline through Jekyll
`{% capture %}` blocks and then included in the documentation. They are
rendered by including the `docs/_includes/components/sampletabs_tpl.md`.

> 📌 For this to work, also the file
> `docs/_includes/components/sampletabs_ctrl.md` need to be included earlier in
> the document (typically at the begginning of the file).

Parameters supported by `sampletabs_tpl.md` include:

  * formId (mandatory): Id to insert as "-suffix" in all "$$" hooks;
  * htmlSource (mandatory)
  * cssSource
  * jsHead: JS initialization code.
  * jsHidden: Example JS already discussed elsewhere. The JS tab shows an
    explanatory placeholder rather than this code; do not use it for sampletab
    controller/runtime code, which is not reader-facing example code.
  * jsSource: Actual JS example code to be rendered in the "JS Source" tab.
  * title: Optional short description of what the example form does; displayed in its Notes tab.
  * notes: Optional notes for further clarifications.
  * selected: Default selected tab (defaults to "html").
  * showcase_order: Optional number that includes the sample in the generated Showcase
    collection. Examples are sorted numerically and link back to their original page.
  * showEditor: Whether the JSON editor starts visible in the preview (defaults
    to false). The preview's **Show playground editor** checkbox affects only
    the preview. Edit mode's **Include playground editor** checkbox always
    starts unchecked and independently adds the scaffold to editable HTML/JS;
    explicit `false` disables both checkboxes.
  * showEditorSource: Legacy collector flag with no current rendering effect. To inspect the generated
editor scaffold, use Edit → Include playground editor.
  * addLoadSaveButtons: Whether to add the "Load" and "Save" buttons (defaults to false)

Examples with a numeric `showcase_order` are copied into the curated collection
at the bottom of the Showcase page by `scripts/collect-docs-examples.js`. The
collector uses `title` for the heading (or the nearest preceding Markdown
heading as a fallback), orders copies by number, selects Preview, and links back
to the original sampletab.

Example links can target a tab with `#example-<formId>:<tab>`. Append `_fs` to
open that tab directly in fullscreen (for example,
`#example-contact:preview_fs`); `#example-<formId>_fs` opens the default tab
fullscreen. A link ending at `#example-<formId>` opens the tab selected by
default.

Every example automaically includes a JavaScript line to enhance a form with
predefined `formId` So that *jsSource* can be omitted for simple examples.

This means that, for introductory examples that don't have to be enhanced as
SmarkForm forms, *jsSource* should be set to `-` to explicitly disable
SmarkForm enhancement.


## Smoke Tests for Documentation Examples

All documentation examples are automatically collected and tested through a
custom test suite.

Smoke tests are automatically performed for all documentation examples to ensure
that they render without errors.

The only exceptions are examples that explicitly disables SmarkForm
enhancenment by setting `jsSource="-"` in the include block.

For more information about the implementation of the test suite, please see
[WRITING_TESTS.md](WRITING_TESTS.md).


## Co-Located Custom Tests

Additionally, documentation examples are expected to include co-located custom
tests to validate their specific behavior.

Those tests are defined inline in the documentation using Jekyll
`{% capture %}` blocks and then referenced in the `tests=` parameter of the
`sampletabs_tpl.md` include.

In case of examples that don't need custom tests (e.g., simple illustrative
examples or some that could be repetitive), tests can be explicitly disabled by
setting `tests=false` in the include block.

For a detailed explanation of how to write co-located custom tests, please see
[CO_LOCATED_TESTS.md](CO_LOCATED_TESTS.md).
