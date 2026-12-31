# AGENTS.md

## Purpose

This document describes the automated agents, CI/CD workflows, test runners, and helper scripts used by the SmarkForm project. It explains what runs automatically, where configuration lives, how to run things locally, and how to add or change automation safely.

## Overview

- **Playwright test runner**: end-to-end and co-located docs example tests.
- **Collector**: script that extracts docs examples into a test manifest and a generated, orderable sampletab collection for the Showcase.
- **Chapter TOC generator**: build-time script that generates the per-page chapter TOC include files with real kramdown-GFM anchors.
- **Build & bundle agents**: rollup-based bundling and scripts to produce dist/.
- **Documentation build and deploy**: Jekyll site, built locally or via GitHub Pages workflow.
- **Local live-serve helpers**: scripts to run dev servers and watchers.
- **GitHub Pages workflow**: deploy docs site from stable branch.
- **Dependabot**: monitors npm (devDependencies) and GitHub Actions to propose updates.

### Agent Behavior Preferences

- **Never push without an explicit request.** Committing locally as part of your work is fine, but leave pushing (and force-pushing) entirely to the user, who reviews everything personally before publishing. It is fine to *remind* the user when a lot of work is sitting unpushed, but never push on your own initiative.

- **Default to opening a PR** for all changes unless the user explicitly says otherwise. Always use `report_progress` to commit changes to a PR branch. Pushing that branch still requires an explicit request — see the rule above.

- **Make step commits**: When several steps are specified in the task, make at least one commit per each step. In case of bug fixes, a commit with failing tests should come first, then a commit with the fix, and finally a commit with documentation updates, etc... if needed. These are minimums: There can be more intermediate commits if it makes sense to break down the work into smaller steps or there is something that needs to be fix in an already committed change, but there should not be fewer than one commit per step.

### Project Plans and Prompt Drafts

The Roadmap in `docs/_about/roadmap.md` is the user-facing list of planned
capabilities to implement in the SmarkForm library itself; entries are not
release commitments. Do not include documentation work, guides, examples, or
framework wrappers as Roadmap items. Keep this scope as an internal authoring
rule; the Roadmap does not need to explain its scope to readers. Technical
designs and unresolved implementation details belong in the relevant `spc/`
specs or proposal files.

`PROMPTS.md` is a personal archive of prompt drafts, not a roadmap or TODO list.
Agents must not treat its contents as approved work or implement them unless
the user explicitly directs them to a specific prompt.

## Quick checklist (update AGENTS.md when these change)

When you change or add any of the following, please update this file to reflect the change:
- package.json scripts (build, test, pretest, dev)
- playwright.config.js or files under test/
- scripts/* (collector, build scripts, live-serve helpers)
- rollup.config.js or Rollup-related dependencies/scripts
- docs/ content, co-located examples, or test collection logic
- skills/* (installable AI skill specifications)
- .github/workflows/* (CI / Pages deployment)

For convenience, include this exact sentence in the PR description when you want the assistant to update AGENTS.md automatically:

**"Please update AGENTS.md to reflect the changes in this PR."**

## Detailed Component Documentation

### Field Masking

SmarkForm's declarative masking API allows integrating external masking libraries via `SmarkForm.registerMask(name, factory)` and `<script type="smark-mask">` elements. Masks are applied to fields using the `mask` property in `data-smark`. The mask instance is stored in `_maskInstance` and provides `unmaskedValue` for clean exports.

**Key API**:
- `SmarkForm.registerMask(name, factory)`: Registers a mask factory globally before form construction. Factories may be `async` — SmarkForm awaits them via `_applyMask()`.
- `<script type="smark-mask" data-name="...">`: Declarative mask registration — scanned by `_scanGlobalMasks()` in the constructor
- `data-smark mask` property: e.g., `<input data-smark='{"name":"card","mask":"digits"}'>`
- `export()`: Returns `_maskInstance.unmaskedValue` when available, else `nodeFld.value`
- `import()`: Dispatches `input` event when `_maskInstance` exists, so masks stay synchronized
- Singleton handling: delegates to inner field, `_maskInstance` lives on inner field
- Mixin-scoped masks: `<script type="smark-mask">` inside `<template>` is scoped, not global; requires `allowLocalMixinScripts: 'allow'`
- `smark_mask_throw_on_missing` controls missing registry entries only: `true` throws `MASK_NOT_FOUND`; `false` warns and returns before changing the input type. A registered factory exception currently propagates from mask application; source does not wrap it as `MASK_APPLY_ERROR` or restore the input type.
- **Focus restoration**: `_applyMask()` saves `document.activeElement` before calling the factory and restores it afterward. If a mask library focuses the field asynchronously (e.g. Inputmask via `setTimeout`), the factory must `await` a macrotask yield before returning so the deferred focus fires before SmarkForm restores focus. See the "Focus and Mask Factories" section in `docs/_guides/field_masking.md`.

**Configuration file locations**:
- Tests: `test/declarative_mask.tests.js`, `test/mask.tests.js`
- Implementation: `src/main.js` (registry), `src/lib/mixin.js` (scoped mask filtering), `src/lib/component.js` (propagation), `src/types/input.type.js` (`_applyMask`, export/import integration)

### Generic Input Field

`input` wraps native `<input>`, `<textarea>`, and `<select>` controls. Text and
select values export as strings; generic checkbox inputs export booleans. The
current `input.isEmpty()` implementation returns `true` for every checkbox,
even when checked. A checkbox-only list row may therefore be omitted when
`export_empties:false`; there is no focused automated test for that case. See
`docs/_component_reference/input.md` and `docs/_component_reference/list.md`.

Form/list clear behavior follows each component's import implementation: forms
import `{}` and pass `undefined` to omitted children (which is type-specific),
while lists import `[]` (rows above `min_items` are removed, while retained
minimum rows reset to their own defaults). Current date/time/datetime-local
imports map `undefined` to `null`, and radio imports deselect; see their type
references and the Step 14 transfer map. These four type overrides do not
currently honor a direct field-local default through `import(undefined)`;
enclosing Form defaults supplied as explicit values still work.

### Clear Trigger Auto-Disabling

`{"action":"clear"}` triggers and `{"action":"removeItem","failback":"clear"}`
triggers are automatically disabled when their resolved clear target has nothing
to clear: `target.isEmpty()` is `true`, or the target's current exported value
equals the state recorded by the last `clear()`. User `change`/`input` events,
`import()`, `clear()`, `reset()`, and list `updateTriggers()` refresh the state.
`failback:"clear"` delegates to the target item's `clear` action with
`silent:true` (so no `BeforeAction_clear`/`AfterAction_clear` events), while
preserving `focus`. Triggers with no clear target return `null` from the helper
so count-based `smartdisabling` rules remain untouched; custom (`:`) actions are
skipped. Because `clear()` imports the type-level empty state without erasing a
child's own default (e.g. `<input type="color" value="#3498db">`), the recorded
cleared-state signature is needed alongside `isEmpty()`.

Clear-trigger refreshes can export a target that contains the list currently
being mutated. Never await that root-wide scan while holding the same
`list_mutating` mutex: the export would queue behind the mutation while the
mutation waits for the scan. `mutex.deco.js` tracks active and queued
`list_mutating` holders per root; refresh requests during that interval are
coalesced and flushed after the final lock releases. Keep the list
`@smartdisabling` decorator outside the `@mutex("list_mutating")` wrapper on
`addItem` and `removeItem`, so its post-mutation refresh runs after unlock.

**Configuration file locations**:
- Tests: `test/clear_trigger_disabling.tests.js`, `test/clear_reset.tests.js`,
  `test/sampletabs_maximize.tests.js` (playground Clear/Reset with list actions);
  co-located assertions in `race_tests` (`docs/_showcase_examples/showcase.md`)
  and `clear_reset_example_tests` (`docs/_component_reference/form.md`).
- Implementation: `src/lib/clear_triggers.js` (central refresh, cleared-state
  WeakMap, and mutation-lock deferral), `src/decorators/mutex.deco.js` (root
  mutation depth), `src/lib/component.js` (`getAllTriggers()`), `src/lib/field.js`
  (`clear()` records cleared state and refreshes triggers), `src/main.js`
  (`clearTriggers_handler`, `onRendered`), `import()` hooks in `form.type.js`,
  `list.type.js`, `input.type.js`, `failback:"clear"` delegation and decorator
  ordering in `list.type.js`, `updateTriggers` hook in `smartdisabling.deco.js`.
- Documentation: `docs/_advanced_topics/actions.md`.

### List Keyboard Movement

The `list` type exposes `next` and `previous` actions through the
`moveActions` class decorator in `src/types/list.decorators/move_actions.deco.js`.
`depth:0` moves one position within a `sortable:true` list; positive depths
step one eligible sibling list at a time and append the item to the destination.
Depth accepts finite non-negative numbers (or numeric strings); booleans are not
unlimited sentinels. The action depth must not exceed the source list's
`moving_depth`, the source must remain at/above `min_items`, and each destination
must permit the actual move and have `max_items` capacity. The shared `move()`
rechecks source and destination bounds before removing an item, restores the
source after a capacity race or destination import failure, and honors
`focus:false`.
The same-mixin compatibility exception used by drag movement counts as one
keyboard candidate step. Movement-action availability is refreshed across live
peer lists when lists render or their contents change; do not move candidate
rules back into `list.type.js` or the sortable drag decorator.
Same-list drag reordering recreates items from their template; the sortable
decorator snapshots and restores native `<details>.open` states after import so
folded/unfolded UI survives the move.

**Configuration file locations**:
- Tests: `test/type_list_next_previous.tests.js`, `test/type_list.tests.js`;
  documentation menu examples
  also have co-located coverage in `test/co_located_tests.tests.js`.
- Implementation: `src/types/list.decorators/move_actions.deco.js` (actions,
  candidate discovery and trigger state), `src/types/list.decorators/move_options.js`
  (depth parsing), `src/types/list.decorators/sortable.deco.js` (shared
  `siblingDistance()`, transfer primitive, and disclosure-state preservation), and
  `src/types/list.decorators/smartdisabling.deco.js` (refresh hook).
- Documentation: List actions and the `deep_school_groups` /
  `cross_list_drag` examples in `docs/_component_reference/list.md`; Kanban
  menus in `docs/_showcase_examples/showcase.md` and
  `docs/_guides/form_traversing.md`.

The documentation menus are authored as native disclosure buttons controlling
ordinary button groups, not `role="menu"` widgets. Their author-side JavaScript
keeps `aria-expanded` synchronized when SmarkForm reveals `data-hotkey` hints;
CSS uses `:has([data-hotkey])` to reveal the group while Ctrl is held. Keep
Escape/outside-pointer closing and ensure actions stay out of the Tab sequence
while the disclosure is closed.
Both Showcase Kanbans offer an `addItem` menu action with `hotkey:"+"` targeted
at the current task, inserting immediately after it; the list-header Add action
continues to append. Menu hotkey badges are positioned at the right of their
corresponding action row, with reserved padding so they do not overlap its label.

Sortable lists normally use SmarkForm label components as drag handles. For a
dual-purpose interactive handle (such as the native Kanban menu button), mark
the exact control with `data-smark-role="drag-handle"`. A role-only annotation
does not create a component; adding another SmarkForm option still does. List
direct children are reserved for template roles, so an item template root is
the fallback drag surface when no explicit handle is present inside it. The
sorter permits the marked control itself to start a drag but still blocks
interactive descendants inside a marked wrapper.

The Showcase Kanban and the Product Catalog example import the pinned
`@dragdroptouch/drag-drop-touch` ES module inside their isolated preview iframes,
enabling it only on touch-capable devices. A page-specific `modulepreload` in
`docs/_includes/head_custom.html` warms the shared browser cache without
executing the polyfill in the parent documentation page. Other sortable/moving
examples link to the polyfill and a working example instead of loading it.
Press-hold mode lets ordinary touch swipes scroll. Do not load the polyfill
globally or add it to SmarkForm's runtime bundle without a separate design
decision. The co-located touch tests simulate dragging on mobile projects.

### Custom Actions and Component Removal

Custom actions are separate from built-in `actions` and register only as
`<type>:<namespace.action>` or `*:<namespace.action>`. A typed trigger only
matches its exact component type; a wildcard trigger checks the nearest
component first, trying that component's exact-type registration before the
wildcard registration. Do not alter built-in action lookup while changing this
resolver.

Register through `SmarkForm.registerCustomAction(name, handler, options?)`.
`setup` and `teardown` are optional properties of the third-argument options
object; lifecycle callbacks are no longer positional arguments. `allowedPaths`,
when supplied, matches absolute trigger paths exactly and relative paths as
component-segment suffixes; do not conflate this with trigger `context` paths.

`setupCustomActions()` runs after a component and its children finish rendering.
It stores one scope per component/registration; root and registration-global
state live separately. If a later setup fails, previously initialized scopes on
that component are torn down before the render-error path replaces its node.
During removal, keep `beforeUnrender` root-only and awaited for visual exits.
Then traverse SmarkForm children depth-first, emit bubbling non-cancelable
`beforeRemoval`, and run each component's custom teardowns while its DOM remains
connected. Continue the cleanup pass after callback errors, detach the subtree
root once, finish list bookkeeping, and report collected failures afterward.

**Configuration file locations**:
- Tests: `test/custom_actions.tests.js`, `test/component_removal.tests.js`
- Implementation: `src/lib/custom_actions.js`, `src/lib/component.js`,
  `src/lib/events.js`, `src/main.js`, `src/types/trigger.type.js`,
  `src/types/list.type.js`
- User documentation: `docs/_advanced_topics/custom_actions.md` (main guide),
  the constructor, trigger, events, error-code reference, cheatsheet, and FAQ
  pages;
  the Product Catalog custom-action example is in
  `docs/_showcase_examples/examples.md`

### File Field Type

SmarkForm's `file` field type turns a field into a whole-file uploader with a
native picker, drag & drop, and paste — exporting the file plus its metadata as
a self-describing data-URL string by default, or as a structured object with
`format:"json"`.

**Key API**:
- Declaration: `<input data-smark='{"type":"file","name":"cv"}'>` (real field, tuned to a text field showing the editable file name) or a **singleton container** `<div data-smark='{"type":"file","name":"cv"}'>` wrapping exactly one inner field.
- Options: `accept` (native filter, also filters drops/pastes), `format` (`"raw"` default → data-URL string | `"json"` → object), `encoding` (`"base64"` | `"base64url"` | `"hex"` — payload byte encoding for the object form and bare-string imports; a `data:` URL is always base64), and `smark_file_open` / `smark_file_drop` / `smark_file_paste` (boolean toggles, default `true`).
- `export()` shapes: raw → `"data:image/png;name=photo.png;size=123456;lastModified=1690000000000;base64,…"`; json → `{name, type, size, lastModified, data}` with `data` per `encoding`; empty → `null`.
- `import()` is inclusive: a raw data-URL string, an **URL string** (same-origin/relative `http(s)://…`, `//host`, `blob:`, `/path`, `./…`, `../…` — fetched and embedded at import time; cross-origin needs CORS; failed fetch warns and yields `null`), a (partial) object, a bare payload string, or a JSON string of an object — all normalized. `size` is always recomputed from the decoded payload bytes.
- **Encoding invariant**: the interior state always stores `data` as *base64*; `encoding` only selects how bytes are written on export (json form) and decoded on bare-string imports. An **acquired** file's object is therefore re-encoded to the field's `encoding` before import (`readFileToObject(file, {encoding})`, threaded through the singleton drop/paste, list `toObjects`, and list `acquire`).
- **Zero-byte values:** direct acquisition on a real file field can retain a zero-byte file and export `size: 0`; a raw data-URL string can also represent it. An object with `data: ""` is normalized to empty, so a JSON export of a zero-byte file does not round-trip through object import. Wrapper-level drops and list acquisition use that object path; a list may retain an empty row.
- Real field: the authored input is rewritten to `type="text"` and a hidden native picker is attached; clicking or pressing `Shift+Space` on that field opens the OS picker (Shift+Space yields to the `<details>` folding convention). In a file singleton, the inner field opens the picker; clicking elsewhere on the wrapper does not. Plain `Space` types normally.
- Singleton: drop/paste are detected over the whole container; drops originating inside the inner field are left to the inner field.
- Lists: `{"type":"list","name":"photos","of":"file"}` → `addItem` opens a multi-file picker unless `multiple:false`; OS file drops auto-**append** items anywhere in the list (list-level `file_drop:false` disables). Inside a file-capable list the item singleton's container drop is suppressed so a drop on an existing item appends instead of replacing that item's file; paste stays item-scoped. `max_items` overflow is confirmed via `window.confirm`.
- **Native file dragover**: `_allowFileDrop()` on the base `file` type calls `preventDefault()` and sets `dataTransfer.dropEffect="copy"` for file drags. `image`, `audio`, and `video` inherit this helper and use it in both real-field and singleton drop targets. This makes browser file drops work over draggable sortable ancestors without changing file-like-list append behavior.
- **Download (action):** `{"action":"download","context":"/cv"}` (or `/cv` relative to a container) triggers a **real browser download** of the stored bytes (Blob + object URL + `<a download>`); works on real fields and singletons (the container delegates to its inner field). Empty field → no-op returning `null`. Name precedence: `filename` trigger option > edited visible name > stored name. Most reliable from a trigger click (user gesture).
- The visible name field is fully editable; a non-empty edited name wins on export over the stored one.
- `format`/`encoding` naming: field-level `{"encoding":"json"}` is the **legacy alias** of `{"format":"json"}` on `input` types (`isJsonFormatted` helper in `src/types/input.type.js` accepts either).

**Configuration file locations**:
- Tests: `test/media_file_drop.tests.js` (copy-drop signaling across file/image/audio/video), `test/co_located_tests.tests.js` (docs examples incl. `docs/_component_reference/file.md`), list integration covered by the co-located examples in `docs/_component_reference/file.md`
- Implementation:
  - `src/types/file.type.js` — field behavior (`readFileToObject`, `acquire`, `toObjects`) and shared `_allowFileDrop()` handling inherited by media fields
  - `src/lib/file_value.js` — value normalization, encoding, URL import/export, download
  - `src/lib/file_caption.js` — singleton caption/rename behavior
  - `src/lib/media_helpers.js` — list/batch helpers
  - `src/types/list.type.js` (`_addFiles`, encoding threading), `src/types/list.decorators/sortable.deco.js` (list-level file drop), `src/types/input.type.js` (format alias)

### Image Field Type

SmarkForm's `image` field type extends `file` and renders the field **in place
on a native `<img>`** (the picture *is* the field), adding decoded-image
validation, optional resize/format conversion with `image_enforce` modes, and
an editable file name via a `rename` action on a `figcaption` (legacy authored
`contenteditable` captions remain supported).

**Key API**:
- Declaration: `<img data-smark='{"name":"photo"}'>` (bare `<img data-smark>`
  is **inferred** as `image` by `inferType()`) or a **singleton container**
  (any tag, e.g. `<figure>`, wrapping exactly one **unnamed** inner `<img>` —
  a *named* child is form-mounted as a sibling → `NOT_A_SINGLETON`).
- `<input type="image">` raises `IMAGE_TYPE_ON_INPUT` (it is a form submit-
  piece, not an image field).
- Options: `accept` (default `"image/*"`), `image_resize` (exact `[w,h]`/
  `{width,height}`/number = stretch), `image_max_size` (downscale-only cap,
  aspect preserved), `image_format` (`"jpeg"`·`"jpg"`·`"png"`·`"webp"`·
  `"avif"`), `image_enforce` (`"strict"`·`"hard"`·`"warn"`(default)·`"ignore"`),
  `smark_image_validate` (decode gate, default `true`), `smark_image_clear_on_delete`
  (default `true`), `smark_image_open`/`drop`/`paste` (default `true`;
  `smark_file_*` honored as fallbacks), `placeholder` (default: generated
  chessboard SVG data URL; `false` = leave `src` empty).
- **Value contract identical to `file`**: raw data-URL string default,
  `{name,type,size,lastModified,data}` with `"format":"json"`, embedded-only,
  **no width/height metadata**.
- **Acquisition pipeline**: ① decode gate (silent reject), ② resize/maxSize/
  format processing (canvas, ~92% JPEG quality; name re-extended on format
  change; default `image.<ext>` for nameless), ③ `image_enforce` verdict for
  unmet (B) / unverifiable (C) outcomes, ④ `change` event. `import()` skips the
  pipeline and does **not** decode-validate.
- **Notices**: unmet/unverifiable requirements dispatch a bubbling cancellable
  `smark:imageNotice` CustomEvent on `targetNode` (`detail: {kind, code,
  message, mode, name, requirement}`) plus an in-page toast (suppressed by
  `preventDefault()`). `window.alert/confirm` are avoided — blocked in
  sandboxed iframes.
- **Caption = editable name**: on `<figure>` wrappers and per-item in
  galleries, a `rename` action makes the `figcaption` editable and mirrors/edits
  the stored `name` (legacy authored `contenteditable` captions also work;
  edited caption > stored name on export/download). Delete/Backspace never
  clears while focus is inside a caption.
- **Lists**: `{"type":"list","of":"image"}` → flat array of data URLs; `addItem`
  multi-picks and decode-filters the batch; OS drops **append** items (a drop
  on an existing item appends — the item container's drop is suppressed inside
  image-capable lists via `static isFileLike`); paste stays item-scoped.
- **Drop target behavior**: inherited `_allowFileDrop()` explicitly permits OS
  file drops over draggable sortable ancestors. A `form`-template list with an
  image child replaces that field; a file-like list such as `of:"image"` keeps
  the append-on-drop behavior above.
- **Download (action)**: inherited from `file`; name precedence `filename`
  trigger option > edited caption > stored name.
- **Layout (CLS)**: the field only manages `src`/`title` — it never touches
  `width`/`height`/`alt`/`class`/`style`. Docs must always tell authors to
  reserve layout space (`width`/`height` attributes, `sizes`, or CSS).

**Gotchas**:
- `image.render()` must start with `await Promise.resolve()` — `me.eventHooks`
  is created by the events mixin *after* the base constructors return, and
  render() is kicked off synchronously inside them (mirrors `file.render()`'s
  initial `await super.render()`). Without the deferral: `Cannot read
  properties of undefined (reading 'keydown')`.
- Singleton detection: `validName` returns `""` when `me.parent.isSingleton`;
  the container's inner field must be the unnamed `<img>` (`IMAGE_MISSING_IMG`
  otherwise).
- One error-node format to assert in tests: `textContent` is `CODE↧`
  (`replaceWrongNode`, `helpers.js:93-111`), and `console.error` prints
  `RenderError(/path): message` (not the code).

**Configuration file locations**:
- Tests: `test/type_image.tests.js`; `test/co_located_tests.tests.js` (demoValue
  round-trip smoke tests for the sampletabs in `docs/_component_reference/image.md`)
- Implementation: `src/types/image.type.js` (extends `file`), `src/lib/component.js`
  (`inferType` `case "img"`), `src/lib/file_value.js` (normalization, encoding,
  URL import/export and download), `src/lib/file_caption.js` (shared caption and
  rename behavior), `src/lib/media_helpers.js` (file-like list and batch helpers),
  `src/decorators/media_spinner.deco.js` (reference-counted media loading)
- Spec: `spc/image.md` (authoritative design)

### Video Field Type

The `video` field extends `file` and binds an authored `<video>` element (or a
singleton wrapper containing one) to the embedded file value contract. It keeps
the original bytes, displays them through `src`, and uses a generated/native
poster while empty.

**Key API**:
- Bare `<video data-smark>` infers `video`; explicit video fields on `<input>`
  raise `VIDEO_TYPE_ON_INPUT`.
- Options: `accept` (default `video/*`), `placeholder`, `video_max_size`,
  `smark_video_validate`, `smark_video_open`/`drop`/`paste`,
  `smark_video_clear_on_delete`, `smark_video_auto_pick`, and `smark_video_click`
  (`auto`/`pick`/`play`).
- The `pick` action opens the hidden native picker from an explicit trigger,
  which is useful beside a video that has native playback controls.
- Interactive acquisition uses `_acceptFiles()` for byte-cap and metadata probe;
  `import()` trusts embedded input like `file`.
- `smark:videoNotice` is cancellable for size-cap notices; malformed media
  probe failures remain silent.
- Native `controls` is the default player extension point. SmarkForm does not
  capture random thumbnails or open a modal player; frame capture is codec- and
  timing-dependent and remains application-level behavior.
- Singleton/gallery filename controls use
  `data-smark='{"action":"rename"}'`; the media field makes the trigger
  contenteditable and uses its text for export/download. Legacy contenteditable
  captions remain supported.
- Lists use `of:"video"` and inherit file-like append/drop behavior.
- `smark_video_auto_pick:true` requests the hidden picker after render, but
  browsers may block it without a user gesture; explicit `pick` triggers remain
  the reliable fallback.

**Configuration file locations**:
- Tests: `test/type_video.tests.js`
- Implementation: `src/types/video.type.js`, `src/lib/component.js` (inference),
  `src/main.js` (registration), `src/lib/file_value.js` (shared file value
  contract), `src/lib/file_caption.js` (shared rename/caption behavior),
  `src/lib/media_helpers.js` (shared list/batch helpers),
  `src/decorators/media_spinner.deco.js` (loading overlay)
- Documentation: `docs/_component_reference/video.md`
- Spec: `spc/video.md` (authoritative design)

### Mixin Types

SmarkForm's **mixin types** let a component be defined by an HTML `<template>`
blueprint instead of a built-in native type. A `type` value that contains `#`
is treated as a mixin reference, expanded during enhancement by cloning the
template's single root element, merging the placeholder's options/attributes
into the clone, and replacing the placeholder in place.

**Key API**:
- Reference forms: `"#localId"` (template in the current/source document) and
  `"<url>#templateId"` (external document + template id). Every reference
  needs a `#fragment` (`MIXIN_TYPE_MISSING_FRAGMENT` otherwise).
- References resolve against the **source document** they appear in (the page,
  or the external document an enclosing template was loaded from) via an
  inherited `_mixinBase`; sibling templates inside an external file can be
  referenced with `#id`, and further files with relative URLs.
- External documents are fetched **once per page load** (`Map<url, Promise<Document>>`)
  and cached; the expansion stack is keyed `url#templateId` for cycle detection
  (`MIXIN_CIRCULAR_DEPENDENCY`).
- **Eager preloading (`preload`)**: external documents referenced by a form are
  prefetched at render time (including list item templates) without blocking
  render; opt out with `preload:false` (also `data-smark-preload="false"`).
  Preloading obeys the external-fetch policy and is silently skipped when blocked.
- Options/attributes from the placeholder **override** the template defaults
  (option merge) except where a special merge rule applies; template `<style>`
  is deduplicated per template; toggling `data-for`/rename slots is supported.
- **Secure by default** (root-level options): `smark_mixin_allow_external`
  (`block`|`same-origin`|`allow`, or per-origin object) controls external fetch;
  `smark_mixin_allow_local_scripts`, `smark_mixin_allow_same_origin_scripts`,
  `smark_mixin_allow_cross_origin_scripts` (`block`|`noscript`|`allow`, or object)
  control top-level template `<script>` execution.
- Native `<template>` elements as direct children of a SmarkForm `list` raise
  `LIST_CONTAINS_HTML_TEMPLATE`; define mixins outside lists and reference them
  from item templates.

**Configuration file locations**:
- Tests: `test/mixin_types.tests.js`
- Implementation: `src/lib/mixin.js` (expansion engine), `src/lib/component.js`
  (integration, option threading, `inferType`), `src/lib/source_ids.js`
- Documentation: `docs/_guides/mixin_types.md`
- Spec: `spc/mixins.md` (authoritative design); pending proposals C & D are in
  `spc/proposals/mixins.md`

### Playwright Test Runner

**What it does**: Runs end-to-end tests against the built distribution files and validates documentation examples.

**Configuration**: `playwright.config.js`

**Test location**: `test/` directory

**How to run locally**:
```bash
npm test            # all browsers + chromium-mobile (full matrix, default)
npm run test:quick  # one randomly-chosen browser (fast, non-deterministic)
```

**Key details**:
- Test files match pattern: `**/*.tests.js`
- `test/component_removal.tests.js` covers subtree removal: root-only awaited
  `beforeUnrender`, post-order `beforeRemoval` notifications while descendants
  remain connected, import-driven list removal, and cleanup-error reporting
  after DOM/list bookkeeping. Implementation lives in `src/lib/component.js`
  and `src/types/list.type.js`.
- `test/custom_actions.tests.js` covers qualified custom-action registration,
  type/wildcard context precedence, explicit contexts, setup scopes and decline,
  dynamic-list teardown, and setup/teardown failures. Implementation lives in
  `src/lib/custom_actions.js`, `src/main.js`, `src/types/trigger.type.js`, and
  `src/lib/component.js`.
- Co-located test HTML and generated test modules use unique per-process,
  project, worker, and retry filenames under `test/tmp/`; preserve this namespace
  if you change the test generator so browser projects cannot overwrite files.
- The Product Catalog in `docs/_showcase_examples/examples.md` registers its
  `form:catalog.toggleDialog` action in sampletab `jsHead` before constructing
  the form. Per-item setup owns dialog listeners; teardown closes an open dialog
  and releases those listeners before row removal. Its named action callbacks
  parse `value` from the generated `demo-data` script; the sample code does not
  inspect whether the editor wrapper exists. The catalog toolbar's
  `removeItem` trigger uses `preserve_non_empty:true` to remove an empty draft
  first, then falls back to the last product. The co-located test checks
  item-specific dialogs, focus return, empty-item preference, and removal while
  open.
- `test/co_located_tests_validation.tests.js` guards the sampletab editor wrapper: examples with `showEditor=true` must not use absolute trigger `context`/`target` paths (nor absolute `myForm.find('/…')` calls in example JS) — the editor wraps content in a `demo` subform and those break with `UNKNOWN_ACTION` in the preview while co-located tests still pass.
- Sampletabs with `demoValue` have a copyable Assets tab before Preview. The
  tab shows a pretty-printed `demo-data` JSON script and can also show
  `assetsSource` snippets, which the preview injects after the example markup.
  The controller injects the `demo-data` JSON script before the example root in both
  normal and editor previews. The Assets tab shows the plain payload when Edit
  is off, even if Show playground editor is checked; in Edit mode, Include editor
  selects the `{demo: …}` JSON variant. Both variants are pretty-printed with
  two-space indentation and syntax-highlighted. The JS accessor stays identical.
  The Assets tab is editable, and Run uses its current sources. Regular
  co-located tests receive an empty payload, while the round-trip test gets the
  real payload.
  `test/sampletabs_maximize.tests.js` covers these variants and editor behavior.
- The sampletab's reset-preservation handler belongs in internal `jsRuntime`,
  not `jsHidden`: `jsHidden` is author-side code whose JS tab intentionally shows
  a “Code already discussed” placeholder. `jsRuntime` executes after the form
  constructor but never appears in the reader JS tab or editable JS source.
  When the editor wraps example markup, `data-smark-name="demo"` scopes authored
  `#myForm` CSS to the demo instead of playground controls.
- Sampletab `showEditor` controls the preview-only “Show playground editor” checkbox: `true` starts checked, omission starts unchecked, and explicit `false` disables it. Edit mode has a separate “Include playground editor” checkbox that always starts unchecked; enabling it updates the editable HTML/JS and preview, without changing the Show checkbox's state. The toolbar has a Maximize/Restore toggle immediately before the per-example `❓` link; Escape restores, maximized previews lock background interaction, and the geometry transition respects reduced-motion settings. The maximized tabbar moves Notes with the other tabs and shows a full or compact color-scheme-aware SmarkForm logo at the right. Reserve explicit false for real conflicts or behavior changes (custom import/export handlers, own editor/absolute targets, or a focus sequence being taught); visual/data-light examples can omit it and let readers opt in.
- Sampletab previews size the root form and generated editor stack to `98vw` within the iframe; their shared CSS is in `docs/_includes/components/sampletabs_ctrl.md`. `#example-<id>:<tab>_fs` selects a tab and opens that sampletab maximized; bare `#example-<id>_fs` uses the default tab. Tab changes preserve `_fs`, and Restore/Escape clear it. The Showcase Kanban also sets a bounded input width to prevent long task inputs from forcing column overflow.
- When examples move between pages, preserve their domain-specific labels and visual appeal; prefer concise accessible controls, light grouping, and Notes-tab links over stripping useful related features. See `AGENTS/Documentation-Examples.md`.
- `test/examples_page.tests.js` protects the legacy Examples selector from
  inline-script minification regressions and verifies the archive/noindex
  contract. The new Examples page is sampletab-based and covered by
  `test/co_located_tests.tests.js`.
- `test/404_page.tests.js` checks the nested-data media controls and verifies that
  the static poster is used for reduced motion and that playback can be paused.
- `docs/_showcase_examples/playground.md` starts with the `playground-guided-form` workflow and links representative interactive examples; the two calculator examples live in `docs/_guides/beyond_forms.md`, while the Playground explains how to use and inspect the JSON editor.
- `docs/_guides/events.md` includes the tested `events-animated-tasks` example, which uses `afterRender` and `beforeUnrender` for CSS transitions.
- `docs/_guides/mixin_types.md` keeps the `mixin_nested_composition` preview at full width and uses `minHeight=60` so the form and JSON editor have room without an oversized empty floor.
- Sampletab `minHeight` is a viewport-relative minimum, not a requested final height. The iframe follows natural content height without a viewport ceiling and remeasures after DOM/content changes and viewport resizing. In editor mode, measurement considers both `documentElement.scrollHeight` and `body.scrollHeight`; a fixed-height root can otherwise clip a tall demo's editor controls. The manual drag-resize handle is removed; use `minHeight` for an authored floor. Adding a subform row focuses its first field; the browser may scroll the outer docs page to keep that field visible, independently of iframe auto-sizing. Tall previews can extend the outer documentation page.
- The shared JSON editor has a 16em minimum height and a 24em maximum in normal layout. In maximized landscape previews, the editor textarea sits beside the demo and spans the full editor panel; its four action buttons and centered QR share a row beneath it. The QR image itself links to the same fullscreen Preview URL it encodes and is generated by `api.qrserver.com` only while maximized. Dragging the QR toggles a white fullscreen QR overlay (80vmin); dragging again restores its editor-rail position. Portrait maximized previews keep the demo above a shorter editor, with the button stack and QR side-by-side below it. Editor action buttons never rotate; fullscreen changes only the Export/Import arrow direction. Maximized previews horizontally center their content and align it to the top within the available pane; normal preview layout is unchanged. In fullscreen Edit mode, direct source-tab Ace editors (and the contenteditable fallback) fill the active `.tab-content` down to its bottom edge: `minLines`/`maxLines` line-based sizing is disabled while maximized and restored on exit, while nested Assets-tab editors keep their normal line-based height. Update `docs/_includes/components/sampletabs_ctrl.md` and this note together if sizing changes.
- `baseCss` in `docs/_includes/components/sampletabs_ctrl.md` provides a shared `button:disabled{opacity:.45;filter:grayscale(.75);cursor:not-allowed;}` baseline before example CSS so disabled `addItem`/`removeItem` and menu buttons remain visually distinct even in dark mode; examples can override it with their own `:disabled` rules.
- `test/sampletabs_maximize.tests.js` covers the maximize overlay, focus/escape restoration, `_fs` and regular tab deep links, the conditional Assets tab, `demo-data` script and custom asset injection in editor/non-editor previews, invisible shell runtime JS, body/documentElement content-height measurement, preview-content centering, internally scrollable boards with stable rem-based height limits, responsive logo/tabbar alignment, landscape/portrait editor layouts (including the editor action stack and dynamic fullscreen QR), normal-preview authored textarea sizing and JSON editor bounds, fullscreen edit-mode source editor height and restore, baseline disabled-button styling in light/dark schemes, content-driven iframe growth/shrinkage, and reduced-motion animation behavior.
- `test/presentation_timer.tests.js` covers the presentation's global Space navigation toggle, speaker notes growing into the freed bottom space when controls are hidden and restoring their bounds when they return, ArrowUp/ArrowDown scrolling of open notes without changing slides, persistent and editable slide notes with Alt+N JSON export, template-literal note bodies parsed from the JS source, per-slide expected durations based on normalized weights, contextual ringtone help, the introductory slide order/notes, progress endpoints, duration input, confirmation dialogs, countdown reset, progress-bar color restoration, and ensuring repeated video-play shortcut keydowns do not pause playback.
- `docs/_accessibility/keyboard_navigation.md` preloads `nav-tabflow`; `nav-details` models the supported collapsed-section flow, and `nav-composite` covers Ctrl+Enter navigation across sibling forms/lists, scalar-list singleton boundaries, hidden/disabled destinations, `jump-boundary` overrides (which consume navigation at their edges), last-focus restoration, and opening only necessary closed `<details>` ancestors when a destination has no visible eligible field. Ordinary Enter continues to skip folded fields. A bare native summary is not a SmarkForm navigation field. In Playwright, wait at least 20 ms after an explicit `.focus()` before synthesizing Enter so the IME-advance guard does not classify it as an immediate native advance.
- Runnable examples that declare hotkeys should include the Ctrl-hint CSS unless they are intentionally teaching hotkey configuration before reveal (the Hotkeys page's `hk-define` example). Use the centered badge placement (`top:0.75em`) shown in `hk-reveal`; `nav-tabflow` has a co-located test for both the `data-hotkey` attribute and its generated badge.
- The Showcase is at `docs/_showcase_examples/showcase.md` with `just_form`, `kanban`, `race`, and `hotel-schedule` examples. The Kanban column lists use `role:"jump-boundary"` so Ctrl+Enter traverses sibling columns; each task menu also inserts a new task after the current one with `Ctrl++`, while the header Add action appends. Race Registration uses a pinned IMask declarative number mask, a compact identity row, address/email/phone fields, and a comma-separated emergency-phone list with singleton remove triggers; it also demonstrates textarea Ctrl+Enter field navigation. Accessibility-related feature names use the `Accessibility:` prefix. The hotel schedule is organized into date periods and service hours. The calculators are in `docs/_guides/beyond_forms.md`, which applies the component/state model to a non-form interface. See the Step 16/17 transfer maps for previous Showcase dispositions and Step 19 cleanup.
- `docs/_showcase_examples/examples.md` includes `examples_product_catalog`: a sortable product catalog with a bounded 16:9 CSS Grid frame on wider screens (min/max heights alter the ratio at extremes). CSS `auto-fit` adapts columns to width and item count; fixed `.3rem` gaps remain constant while tile cells stretch to fill. The product list uses `export_empties:true`. Co-located coverage checks frame ratio/bounds, constant gaps, density/viewport reflow, and image fill. Product images cover their tiles; a pencil dialog edits/removes. Layout is CSS-only; the whole tile is the drag surface and touch previews use press-hold drag. It is a product picker, not a full POS/backend implementation.
- The Examples page also migrates three legacy scenarios into tested sampletabs: Adventure Tracking keeps origin, intermediate stops, and destination in chronological DOM order, uses `datetime-local` summary fields, and separates required organizers from optional participants; Beach Safety schedules seasonal patrols and observation posts; Personal TODO demonstrates a sortable task list with nested checklists. Their disclosures start collapsed, show explicit chevrons, and list actions provide scoped `Ctrl++`/`Ctrl+-` hints. The participant Add button stays above its full-width list, and TODO card/list widths remain stable when details are opened and checklist steps are empty or populated. The Project Kanban board uses a rem-based scroll cap so viewport-relative sizing cannot interfere with sampletab iframe autosizing. Its `☰` task-action/drag handle floats over the right edge of the title input and only fades in on card hover, focus-within, or Ctrl-revealed menus; idle cards therefore show more of the title, while a revealed card reserves right padding so the handle never covers the caret. Touch previews (`hover: none`) keep the handle visible and its padding reserved; reduced-motion disables the fade. Keep `pointer-events` enabled on the hidden handle so moving the pointer directly onto it reveals it and lets click/drag start immediately.
- `docs/_start_here/quick_start.md` has the `quick_start_first_success` sampletab with `demoValue`; its regular custom test is disabled, but the collector generates the standard demoValue round-trip smoke test.
- `docs/_start_here/core_concepts.md` has the `components_paths` nested-model sampletab with `demoValue`; its custom test is disabled, but the collector generates the standard demoValue round-trip smoke test. Keep trigger paths in captured code relative when editor-wrapped.
- `docs/_component_reference/trigger.md` has the `trigger_context_target` sampletab with relative context/target paths and `demoValue`; its custom test is disabled, but the collector generates the standard round-trip smoke test.
- `docs/_guides/using_smarkform.md` has the `using_smarkform_workshop` sampletab with relative action contexts and `demoValue`; its custom test is disabled, but the collector generates the standard round-trip smoke test.
- `test/mask_imask.tests.js` mirrors the `mask_cc_js` factory and asserts the current `type:"number"` export contract for the full card sample; keep its code aligned when that sample changes.
- `npm test` runs the full matrix: chromium, firefox, webkit, and chromium-mobile (Pixel 5 emulation)
- `npm run test:quick` picks one project at random (see `scripts/test_quick.sh`) — useful for a fast sanity check without committing to a specific browser
- Generates HTML reports
- Screenshots and traces captured on failure
- `forbidOnly` enabled in CI to prevent `.only` commits
- Mobile project (`chromium-mobile`) uses Playwright's Pixel 5 device emulation to catch Android/Brave-specific bugs

**Troubleshooting**:
- If tests fail, check `playwright-report/index.html` for detailed reports
- Use `npm run test:pick` to run specific test files (auto-discovers all projects including mobile)
- Ensure `npm run build` completes successfully before testing

### Collector Script

**What it does**: Extracts documentation examples into a manifest file for Playwright and generates a curated cross-document Showcase include.

**Location**: `scripts/collect-docs-examples.js`

**How to run locally**:
```bash
node scripts/collect-docs-examples.js
```

**Key details**:
- Runs automatically as part of `npm run pretest`
- Scans docs/ for co-located examples
- Creates `test/.cache/docs_examples.json` for the test suite
- Carries an optional `assetsSource` capture into co-located tests and generated Showcase sampletabs so external/module assets execute in the isolated preview.
- The manifest carries `hasDemoValue` separately from the parsed value, so a
  provided JSON `null` remains distinguishable from an omitted `demoValue`.
- For sampletabs with a numeric `showcase_order`, writes the ignored
  `docs/_includes/showcase_examples.md` partial. It sorts by that number,
  uses the closest preceding Markdown heading, forces the Preview tab, and links
  back to the original sampletab anchor.
- Also runs before local Jekyll builds, in the docs watcher, and in the Pages
  workflow; the partial is build-generated and must not be committed.

**Troubleshooting**:
- If tests can't find examples, re-run the collector
- Check that example files exist in docs/ structure

### Cheatsheet Validation Script

**What it does**: Validates the Developer Cheatsheet (`docs/_component_reference/cheatsheet.md`) for structural integrity — verifies the generated TOC include matches the page's real kramdown-GFM heading anchors and all internal cross-reference links resolve to existing doc pages.

**Location**: `scripts/validate-cheatsheet.js`

**How to run locally**:
```bash
node scripts/validate-cheatsheet.js
```

**Key details**:
- Runs automatically as part of `npm run pretest` (after the TOC generator and before the collector)
- Requires the cheatsheet to use the generated `{% include chaptertoc/cheatsheet.html depth=3 %}` tag (no hand-written TOCs)
- When `docs/_includes/chaptertoc/cheatsheet.html` exists (i.e. the generator has run), cross-checks every TOC link against the computed GFM heading ids and every in-depth heading against the TOC links
- Uses the same `gfmId`/`reduceRawText`/`extractHeadings` functions as `scripts/generate-chaptertocs.js` (imported, so both can never drift), including `{#custom-id}` heading IAL overrides
- Validates all `{{ "..." | relative_url }}` references against the real docs/ file tree
- Accounts for Jekyll collection directory naming (`_advanced_concepts` → `advanced_concepts`)
- Exit code 0 = pass, 1 = fail

**Troubleshooting**:
- If validation fails with "Generated TOC link has no matching heading" or "missing from the generated TOC", the cheatsheet headings changed but the generated TOC is stale — rerun `node scripts/generate-chaptertocs.js`
- If validation fails with "does not match any doc page", a `relative_url` link points to a non-existent file
- If a "generated cheatsheet TOC not found" warning appears, the generator hasn't run yet (expected on a fresh checkout before the first docs build)

### Chapter TOC Generator

**What it does**: Replaces hand-maintained `vim-markdown-toc` tables of contents with build-time generated Jekyll include files, so every `href="#…"` anchor exactly matches the id kramdown actually renders for the heading.

**Location**: `scripts/generate-chaptertocs.js`

**How to run locally**:
```bash
node scripts/generate-chaptertocs.js
```

**Key details**:
- Runs automatically as part of `npm run doc`, `npm run servedoc`, the docs `pretest` step, and the GitHub Pages workflow (before `jekyll build`)
- For every docs page carrying `{% include chaptertoc/<slug>.html %}` (with optional `depth=N`), writes `docs/_includes/chaptertoc/<slug>.html` containing the nested `<ul>` TOC
- Replicates the exact id algorithm of **kramdown-parser-gfm 1.1.0** (Jekyll's default `input: GFM`): `downcase` → drop `[^\p{Word}\- \t]` (this keeps underscores, leading digits and accented letters) → each space/tab to `-` → `-N` suffix on duplicates. It is **not** the old kramdown `basic_generate_id` — that one would wrongly strip `_`/leading digits
- Heading text is reduced to kramdown's `raw_text` (codespans, `*`/`**` emphasis, links, HTML entities) before id generation; labels are delegated to Liquid's `markdownify` in the generated include so they always match the rendered headings
- Explicit kramdown id overrides (`## Heading {#custom-id}`) are honored: the id IAL is stripped from the TOC label and used verbatim as the anchor, so renamed headings can preserve legacy fragment links
- `depth=N` truncates the tree (default 4); pages that only list h2 (or h2+h3) declare `depth=2` (or `depth=3`) on their include tag
- Only rewrites a generated file when its content actually changed, so watchers and `jekyll serve --watch` are not forced into spurious rebuilds
- **Dev watch mode**: `scripts/watch-chaptertocs.js` (started by `npm run servedoc` and `npm run dev` alongside Jekyll) reruns the TOC and example collectors whenever any docs `.md` changes; Jekyll then rebuilds affected pages, so TOCs and the Showcase example list update live without restarting the dev server. It debounces (250 ms) and serializes runs, ignores anything outside `.md` (generated `.html` includes never trigger it), and filters `.jekyll-cache`/dotfiles.
- Scans skip fenced code, `{% raw %}`/`{% capture %}`/`{% comment %}` regions, the `chaptertoc` wrapper, raw `<pre>/<script>/<style>` blocks, and `_includes`/`_layouts`/`_data`/`_sass`/`assets`/`node_modules` dirs
- Generated files are git-ignored (`docs/_includes/chaptertoc/`) — never commit them; stale files for removed includes are pruned automatically

**Troubleshooting**:
- Anchors in the generated TOC that don't match the page: rerun the generator after editing headings (ids come from the *rendered* heading text, e.g. a `{#custom-id}` IAL overwrite is respected)
- Content appears inside a sampletab capture: headings inside `{% capture %}`/`{% raw %}` are skipped by design
- The `toplevel` wrapper class on a page has no relation to depth — set `depth=2` on the include tag for flat h2-only TOCs

### Build & Bundle Agents

**What they do**: Bundle the source code using Rollup to produce ESM and UMD distributions in `dist/`.

**Configuration**: `rollup.config.js`

**How to run locally**:
```bash
# Production build
npm run build
# or
scripts/build_production_smarkform.sh

# Build everything (library + examples)
npm run bundle
# or
scripts/build_all.sh

# Watch mode for development
npm run watch
# or
scripts/livebuild_dev_smarkform.sh
```

**Key details**:
- Outputs: `dist/SmarkForm.esm.js` (ES module), `dist/SmarkForm.umd.js` (UMD)
- Uses Babel for transpilation with decorators support
- `babelBundledHelpers()` in `rollup.config.js` supplies `\0rollupPluginBabelHelpers.js`
  to both builds: Rollup 5 filters out virtual (`\0`-prefixed) IDs from
  `@rollup/plugin-babel`'s own filter-based `resolveId`/`load` hooks, so without
  this filter-less shim the bundles keep an unresolved external import and
  `SmarkForm` is `undefined` in the browser. Do not remove it while Rollup 5 +
  `@rollup/plugin-babel` 7.x are used.
- Minification via Terser
- Cleanup plugin for code formatting
- Generates computed metadata (bundle size, last updated)
- Copies root `dist/*` into `docs/resources/dist/` from Rollup's `writeBundle`
  hook so the ESM and UMD outputs are synchronized after each build.
- The Examples page is authored with Jekyll sampletabs and collected by
  `scripts/collect-docs-examples.js`; there is no standalone Pug/Sass examples
  build. The original generated HTML and CSS are preserved in
  `docs/_showcase_examples/.legacy_examples/` as a read-only archive.
- `nextSourceId`/`stampSourceIds` live in their own module
  (`src/lib/source_ids.js`) — not in `component.js` — to avoid a circular
  import between `component.js` and `mixin.js`.

**Troubleshooting**:
- If build fails, check Node.js version compatibility
- Ensure all devDependencies are installed: `npm install`
- Check rollup.config.js for plugin configuration issues
- Review the Rollup configuration and package dependencies for build errors

### Documentation Build and Deploy

**What it does**: Builds the Jekyll documentation site from the `docs/` directory.

**Configuration**: 
- Jekyll config: `docs/_config.yml`
- Workflow: `.github/workflows/pages.yml`

**How to run locally**:
```bash
# Build docs site
npm run doc
# or
scripts/build_documentation_site.sh

# Serve docs with live reload
npm run servedoc
# or
scripts/liveserve_documentation_site.sh

# Run both library and docs in watch mode
npm run dev
# or
scripts/liveserve_all.sh
```

**Key details**:
- Jekyll site in `docs/` directory
- Reader-facing collections follow the documentation IA under `_showcase_examples`, `_start_here`, `_guides`, `_accessibility`, `_component_reference`, `_advanced_topics`, `_about`, `_for_end_users`, `_ai_agents`, and `_community`. Step 19 removed all temporary `_old_*` collections; `/resources/dist/` remains a static download path, not a reader-facing Resources section.
- Generates chapter TOCs and the ordered Showcase example include before Jekyll (`node ../scripts/generate-chaptertocs.js` and `node ../scripts/collect-docs-examples.js`)
- Built library bundles are copied to `/dist/` and `/resources/dist/`;
  `scripts/sync_documentation_assets.sh` also publishes the committed Legacy
  Examples archive from `docs/_showcase_examples/.legacy_examples/` under
  `docs/assets/legacy-examples/`.
- The root `package.json` is copied to the ignored `docs/_data/package.json`
  before local Jekyll builds and by the Pages workflow; the workflow also
  triggers directly on root `package.json` changes.
- The asset sync runs from the local docs build/serve helpers and the Pages
  workflow; it requires the root library `dist/` (run `npm run build` first).
- `jekyll-redirect-from` is enabled through `docs/Gemfile` and `docs/_config.yml` for clean-URL migration aliases; verify redirects and the sitemap in the built site.
- No temporary `/old/` pages or migration controls remain after Step 19. Keep
  only intentional non-discovery pages (for example, the hidden Legacy Examples
  archive and source capture) out of the sitemap and marked noindex; redirects
  stay aliases, not sitemap entries.
- `docs/assets/css/search-overlay.css` (linked from `docs/_includes/head_custom.html`
  after the theme CSS) raises `.search-active .search-overlay` to `z-index: 101`
  and `.search-active .search` to `102` so active search results and the dimming
  overlay paint above `details.chaptertoc` (`position: sticky; z-index: 100` in
  `docs/_layouts/chapter.md`) without shadowing JustTheDocs templates.
  `test/search_overlay.tests.js` guards both the stylesheet load order and the
  stacking behavior.
- Social link previews use the theme's `jekyll-seo-tag`: `docs/_config.yml` sets
  the canonical site `url` and `twitter.username` (`smarkform`). Any page can set
  front-matter `description` and `image` (`path`, `width`, `height`, `alt`) to
  customize its Open Graph/X preview; an image selects `summary_large_image`.
  The landing page uses `docs/assets/hero/social-card.png` (1280×640), also
  suitable for the repository's GitHub social-preview upload.
- Standalone presentation: `docs/presentations/index.html` is a 19-slide plain
  HTML deck at `/presentations/`, with keyboard/touch navigation and presenter
  notes. Its supplied images, ringtone, and generated QR codes live in
  `docs/assets/presentations/`; Space toggles the bottom controls, Enter plays
  or pauses the hero video, Backspace rewinds it, and R toggles the Back to the
  Future ringtone. While notes are open, hiding the controls extends their panel
  into the freed bottom space and showing the controls restores its bounds;
  ArrowUp/ArrowDown scroll those notes without changing slides.
  `PRESENTATION_TEXTS.slides[*].notes.en/es` are authored as JavaScript template
  literals with real line breaks, and their default-English HTML fallback
  mirrors the `en` note body; keep both languages aligned when editing notes.
  R appears in the bottom help only on that ringtone slide; I remains the
  notes-edit shortcut but is not repeated in the bottom help. Each
  speaker-note header shows the slide's expected duration from its normalized
  relative weight when a total duration is set. T opens the expected-duration
  timer and confirmation dialogs; its countdown colors the progress-bar
  endpoint for schedule status. The repetition/problem slide precedes the DRY
  solution slide. Older Impress.js decks live in
  `docs/presentations/old/`; their assets remain in shared sibling folders and
  past-event links point to the archive.
- `jekyll-sitemap` is enabled in `docs/_config.yml` and installed through
  `docs/Gemfile`; it generates the root `sitemap.xml`. `docs/robots.txt` allows
  crawling and points to that sitemap. Keep `sitemap: false` on non-discovery
  pages such as internal notes and presentations. `docs/404.html` is the GitHub
  Pages not-found page and is marked `noindex`; `docs/llms.txt` is a curated,
  static index for AI-agent clients (a voluntary convention, not a ranking API).
- Public documentation landing pages should set a concise, page-specific
  front-matter `description`; otherwise `jekyll-seo-tag` falls back to the site
  description or the page excerpt, which can be only a title or generic text.

**Troubleshooting**:
- If Jekyll fails, ensure Ruby and bundler are installed
- Run `bundle install` in docs/ directory
- Check Jekyll version compatibility
- Review `docs/Gemfile` for dependencies

### Just-The-Docs Sass Shadow Layer

**What it does**: Shadows a handful of `just-the-docs` theme Sass files with
site-local modernized copies, eliminating Dart Sass deprecation warnings that
upstream refuses to fix (their `color.adjust()` fix PR #1548 was closed because
`pages-gem` users lack the `sass:color` module). The compiled CSS is
byte-identical to the unpatched theme.

**Location**:
- Shadow files: `docs/_sass/` (site `_sass` is searched before the theme's `_sass` on the Sass load path, so same-named files win)
- Regenerator script: `scripts/update_just_the_docs_sass_shadow.sh`

**How to run locally**:
```bash
bash scripts/update_just_the_docs_sass_shadow.sh
```

**Key details**:
- Patches two deprecation classes:
  - `[color-functions]`: `darken()/lighten()` → `color.adjust()` (in `buttons.scss`, `support/mixins/_buttons.scss`, `color_schemes/{light,dark}.scss`) with `@use "sass:color"`
  - `[global-builtin]`: `map-get()/map-keys()/length()/variable-exists()` → `map.get()/map.keys()/list.length()/meta.variable-exists()` (in `support/_variables.scss`, `support/mixins/_layout.scss`, `utilities/{_layout,_spacing}.scss`, `layout.scss`, `code.scss`) with the matching `@use "sass:..."`
- The third deprecation class (`[import]` — the theme's `@import`-based architecture, wired through its root Liquid templates) is **silenced by ID** via `sass.silence_deprecations: ["import"]` in `docs/_config.yml` **instead of being patched**: converting the whole graph to `@use` would fork the theme, and upstream is forced to do that migration itself before Dart Sass 3.0.0 removes `@import`. Silencing only this ID keeps all other/future deprecation warnings visible.
- Three kinds of shadow files: **PATCHED** (rewritten with module functions), **REDIRECT** (import-chain files with load-path-relative `@import` paths so unshadowed siblings still resolve to the theme), and **VERBATIM** (copied unchanged)
- `modules.scss`, `support/support.scss`, `support/mixins/mixins.scss` and `utilities/utilities.scss` are redirects because the patched files sit behind their relative import chains
- After a theme upgrade, rerun the script to regenerate the shadow copies from the newly installed gem

**Verification**:
- `cd docs && bundle exec jekyll build 2>&1 | grep -oE "DEPRECATION WARNING \[[a-z-]+\]" | sort | uniq -c` should print **nothing** (the shadow fixes kill `color-functions`/`global-builtin`, and `sass.silence_deprecations` kills `import`)
- CSS must stay byte-identical: compare `docs/_site/assets/css/just-the-docs-{light,dark,default}.css` hashes before/after

**Troubleshooting**:
- If the build fails with "Can't find stylesheet to import", a redirect file's load-path-relative import doesn't resolve — rerun the script and check the generated `_sass/` files
- If warnings reappear after a theme upgrade, rerun `scripts/update_just_the_docs_sass_shadow.sh` with the new gem installed
- If a **new** deprecation class shows up, it's intentional — only `import` is silenced, and new deprecations should be fixed (extend the shadow) rather than silenced

### Auto Color Scheme Implementation

**What it does**: Provides automatic color scheme switching for the documentation site based on user's system preferences.

**Configuration**:
- CSS: `docs/assets/css/auto-color-scheme.css`
- JavaScript: `docs/assets/js/auto-logo-switcher.js`
- Include: `docs/_includes/head_custom.html`
- Documentation: `docs/CUSTOMIZATION.md`

**How it works**:
- CSS media queries detect `prefers-color-scheme` and apply appropriate styles
- JavaScript dynamically switches between light (`smarkform.svg`) and dark (`smarkform_dark.svg`) logos
- Automatically updates when user changes system color scheme preference
- No user configuration needed - works automatically

**Key details**:
- Implemented because JustTheDocs 0.10.1 doesn't support `color_scheme: auto`
- Dark mode colors match JustTheDocs dark theme for consistency
- Supports modern browsers (Chrome 76+, Firefox 67+, Safari 12.1+)
- Falls back to light mode in older browsers
- Includes styles for all common elements (code blocks, tables, links, buttons, etc.)

**Customization files**:
- `docs/assets/css/auto-color-scheme.css` - Color scheme styles
- `docs/assets/js/auto-logo-switcher.js` - Logo switching logic
- `docs/_includes/head_custom.html` - Loads custom CSS and JS
- `docs/CUSTOMIZATION.md` - Full documentation

**Testing**:
1. Build and serve the Jekyll site: `npm run servedoc`
2. Open site in browser
3. Change system color scheme preference
4. Site should automatically update to match

**Troubleshooting**:
- If colors don't change, check browser console for JavaScript errors
- Verify CSS and JS files are loading in browser DevTools Network tab
- Ensure `head_custom.html` is being included by Jekyll
- Check browser supports `prefers-color-scheme` media queries

### Local Live-Serve Helpers

**What they do**: Run development servers with live reload for rapid iteration.

**Available scripts**:
- `npm run watch` / `scripts/livebuild_dev_smarkform.sh` - Watch library source
- `npm run servedoc` / `scripts/liveserve_documentation_site.sh` - Serve docs with Jekyll
- `npm run dev` / `scripts/liveserve_all.sh` - Run both library watcher and docs server

**How to run locally**:
```bash
# Development mode (both library and docs)
npm run dev
```

**Key details**:
- Uses `concurrently` to run multiple processes
- Library changes trigger automatic rebuilds
- **Documentation server provides browser auto-reload**: Jekyll serves internally on port 4001 while `browser-sync` proxies it on the public port **4000** and injects its reload snippet, so edits reload the open browser automatically. Jekyll's `--livereload` (removed in `2f7cb353`) could not be re-enabled: its `eventmachine` native dep fails to load against OpenSSL 3 (`undefined symbol: SSL_get_peer_certificate`) and the pure-Ruby reactor crashes on Ruby 3.2 — hence the Node-based reloader
- `npm run servedoc` / `npm run dev` also start `scripts/watch-chaptertocs.js`, which regenerates TOCs and the Showcase sampletab index when docs Markdown changes — no dev-server restart needed
- **Automatically stops any previously running instance** on startup — running `npm run dev` in a different branch or worktree always cleanly terminates the previous server first, so you never accidentally test against the wrong build
- Stop with **Ctrl+C** in the terminal where it was started

**Troubleshooting**:
- If changes don't appear, check that watchers are running
- Ensure ports are not already in use (Jekyll: **4001**, browser-sync: **4000** public + **3001** UI)
- The browser-sync snippet is only injected on browser-like requests (with `Accept-Encoding`); a `curl` with minimal headers may show un-injected HTML — that's expected
- Check console output for build errors

### GitHub Pages Workflow

**What it does**: Automatically builds and deploys the documentation site to GitHub Pages when changes are pushed to the `stable` branch.

**Configuration**: `.github/workflows/pages.yml`

**Trigger conditions**:
- Push to `stable` branch (not main)
- Changes to `docs/**` paths
- Changes to root `package.json` (which supplies the published version links)
- Manual workflow dispatch

**Key steps**:
1. Checkout code
2. Setup Ruby and install Jekyll dependencies
3. Install npm dependencies (from docs directory with working-directory: docs)
4. Build package with `npm run build` (executed from docs directory)
5. Copy built files from parent directory to docs structure
6. Generate chapter TOCs and the Showcase example include
7. Build Jekyll site
8. Upload and deploy to GitHub Pages

Note: The workflow sets `working-directory: docs` as the default, so npm commands execute from the docs directory.

**Troubleshooting**:
- Check Actions tab in GitHub for workflow run details
- Review workflow logs for build failures
- Ensure `stable` branch is up to date
- Verify GitHub Pages settings in repository configuration

### Dependabot

**What it does**: Automatically creates pull requests to update npm dependencies (devDependencies) and GitHub Actions versions.

**Configuration**: `.github/dependabot.yml`

**Monitored ecosystems**:
- `npm` - devDependencies in package.json
- `github-actions` - Actions used in workflow files

**Key details**:
- Checks daily for npm updates
- Checks weekly for GitHub Actions updates
- No runtime dependencies (only devDependencies)
- Helps keep tooling and CI/CD up to date

**How to manage**:
- Review PRs created by Dependabot
- Test updates locally before merging
- Check for breaking changes in changelogs
- Merge updates regularly to avoid large batches

**Troubleshooting**:
- If Dependabot PRs fail CI, review breaking changes
- Check compatibility with Node.js version
- Review package changelogs for migration guides
- Test locally: `npm install <package>@<version>`

### Media Projects (`media/`)

**What it does**: Holds the sources, build scripts and intermediate artefacts of
produced media. Each project lives in its own `media/<project>/` directory with a
`README.md`; published deliverables go to `docs/assets/<project>/`.

**Current projects**:
- `media/hero/` — the landing-page hero video, README GIF, poster and shared
  1280×640 social-preview card (`social-card.png`).
- `media/business-card/` — editable front/back SmarkForm card artwork, dark and
  printer-friendly white PDFs, and 9-up A4 sheets with crop marks, including a
  portrait-rotated white sheet with 2.5 mm up/down duplex calibration variants.
- `media/readme/` — README animations (`docs/assets/readme/`): `field_model.svg`
  (animated SVG generated by `field_model.py`, vectorised text, pure CSS
  animation) and `nested_data.gif` (Playwright capture of the README snippet
  running against `dist/SmarkForm.umd.js`) plus `nested_data-poster.png` (a
  populated static frame used by the 404 page's reduced-motion fallback). Rebuild
  all three with `media/readme/build.sh`.

**How to run locally**:
```bash
cd media/hero
./setup.sh            # once: .venv with piper-tts + Piper voice models (git-ignored)
./build.sh            # full rebuild (~40 min); see media/hero/README.md for partial steps
./build.sh publish    # copy deliverables to docs/assets/hero/
```

**Key details**:
- `media/hero/timeline.py` is the single source of truth (clip cuts, scene
  durations, on-screen texts, narration); `STORYBOARD.md` mirrors it for review.
- Rendering is a Python (PIL + numpy) frame compositor piping to ffmpeg; narration
  uses Piper TTS. No CI involvement — builds are manual.
- `./build.sh social` regenerates the 2:1 social card from `out/poster.png`;
  `assemble` includes it automatically and `publish` copies it to `docs/assets/hero/`.
- Code shown in the video is re-typeset from the docs sources
  (`docs/_component_reference/image.md`, `docs/_showcase_examples/showcase.md`) by
  `codeimg.py`; if those examples change, rebuild.
- Git-ignored: `.venv/`, `assets/voices/`, `work/scenes/`,
  `work/master_video.mp4`, `work/voice/narration.wav`, `out/`.
- Narration takes are content-addressed and committed (Piper output is not
  bit-for-bit reproducible).
- **Privacy**: screencasts may capture browser autofill popups. Scan recordings
  before committing (see "Privacy redaction" in `media/hero/README.md`).

## Configuration File Locations

| Component | Configuration File(s) |
|-----------|----------------------|
| Playwright | `playwright.config.js` |
| Rollup | `rollup.config.js` |
| Jekyll | `docs/_config.yml`, `docs/Gemfile` |
| GitHub Actions | `.github/workflows/pages.yml` |
| Dependabot | `.github/dependabot.yml` |
| npm scripts | `package.json` (scripts section) |
| Example collector | `scripts/collect-docs-examples.js` — test manifest plus ignored Showcase partial `docs/_includes/showcase_examples.md` |
| Chapter TOC generator | `scripts/generate-chaptertocs.js`, `scripts/watch-chaptertocs.js` (dev live-regen) — output: git-ignored `docs/_includes/chaptertoc/` |
| Documentation assets | `scripts/sync_documentation_assets.sh` — copies library `dist/` to `/dist/` and `/resources/dist/`, then publishes the committed Legacy Examples archive under `docs/assets/legacy-examples/` |
| Cheatsheet validation | `scripts/validate-cheatsheet.js` |
| Just-The-Docs Sass shadow | `scripts/update_just_the_docs_sass_shadow.sh` → generated `docs/_sass/` |
| Hero video (media project) | `media/hero/timeline.py`, `media/hero/build.sh`, `media/hero/setup.sh` — output: `docs/assets/hero/` |
| Auto color scheme | `docs/assets/css/auto-color-scheme.css`, `docs/assets/js/auto-logo-switcher.js`, `docs/_includes/head_custom.html` |
| Legacy Examples archive | `docs/_showcase_examples/legacy_examples.md`, `docs/_showcase_examples/.legacy_examples/`, `docs/_data/legacy_examples.csv` |
| Core AI skill spec | `skills/SmarkForm-Form-Builder.skill.md`, `skills/smarkform-form-builder/SKILL.md` |
| Advanced AI skill spec | `skills/SmarkForm-Advanced-Internals.skill.md`, `skills/smarkform-advanced-internals/SKILL.md` |
| Exploratory Testing skill spec | `skills/SmarkForm-Exploratory-Testing.skill.md`, `skills/smarkform-exploratory-testing/SKILL.md` |

## Common Commands Reference

```bash
# Testing
npm test                    # Run full matrix: chromium + firefox + webkit + chromium-mobile
npm run test:quick          # Run on one randomly-chosen browser (fast sanity check)
npm run test:pick          # Run specific test file(s) interactively
npm run test:help          # Print test suite overview; npm run test:help <topic> for detail
npm run pretest            # Validate cheatsheet, build, and collect examples (runs before test / test:quick)

# Building
npm run build              # Build production library
npm run bundle             # Run tests, build the library, and build docs
npm run watch              # Watch mode for library

# Documentation
npm run doc                # Build documentation site
npm run servedoc           # Serve docs with live reload
npm run dev                # Watch library + serve docs

# Utility
node scripts/collect-docs-examples.js  # Collect docs examples
node scripts/validate-cheatsheet.js    # Validate cheatsheet integrity
node scripts/generate-chaptertocs.js   # Generate chapter TOC include files
```

## Agent Knowledge Directory (`AGENTS/`)

The `AGENTS/` directory at the repository root contains specialised knowledge files for coding agents. These files capture patterns, gotchas, and implementation details that are not obvious from reading the source code.

| File | Contents |
|------|----------|
| `AGENTS/SmarkForm-Usage.md` | Pointer to `docs/_ai_agents/smarkform_usage.md` — component types, list template roles, button context patterns, CSS grid layout, `export_empties` behaviour. Full content kept here for agents that need it without following a link. |
| `AGENTS/SmarkForm-Forms.md` | Pointer to `docs/_ai_agents/smarkform_forms.md` — practical form implementation guide, CDN/npm/downloaded-copy consumption snippets, prompt templates, and an agent checklist |
| `AGENTS/Documentation-Examples.md` | How the playground template works — `demoValue`, `DOCS_ONLY_PARAMS`, co-located test patterns, tips for harvesting realistic demo data |
| `AGENTS/Cheatsheet.md` | Developer Cheatsheet reference — what each section covers, how agents should use it when generating SmarkForm code, and validation details |
| `AGENTS/Documentation-Tracking.md` | Docs-change tracking — whenever an agent creates or modifies a documentation file, add a dated entry to the gitignored `UPDATED_DOCS.md`, **grouped by affected page**: one `## <path>` heading per file (e.g. `## docs/_about/faq.md`) with that file's dated change lines beneath it, so reviewers and fork-maintainers can see each page's history at a glance |
| `AGENTS/File-Access-Errors.md` | File-access error handling — before reporting a missing file or asking for permission, verify the path: check for typos, correct worktree, tilde expansion, case sensitivity, and symlinks |
| `AGENTS/Build-Computed-Data.md` | How the Rollup `computed_plugin` writes `docs/_data/computed.json` (bundle size, timestamps) and how Jekyll exposes it as `site.data.computed` |
| `AGENTS/Documentation-Guidelines.md` | Authoring rules for the Jekyll/Just-the-Docs pages under `docs/` — vim fold markers around `{% capture %}` blocks, sampletabs structure, and other conventions |
| `AGENTS/Release-Process.md` | Step-by-step guide for preparing a SmarkForm release (gather info, version bump, CHANGELOG, `RELEASE_PREP.md`, final squash commit on `main`) |
| `AGENTS/Showcase-Restructure-Plan.md` | Historical prior showcase consolidation (25 → 20 examples); superseded by the Step 16/17 audit maps and Step 19 cleanup report |

**Agents should read the relevant `AGENTS/` files before making changes** to documentation examples, showcase forms, or anything involving SmarkForm component authoring.

### Keeping `AGENTS/` Up to Date

When you discover a new pattern, fix a bug caused by an undocumented constraint, or find that an existing entry in `AGENTS/` is incorrect or incomplete:

1. **Update or create the relevant file** in `AGENTS/` as part of the same commit.
2. **Add new entries** for anything you had to learn the hard way — gotchas, non-obvious constraints, error messages and their root causes.
3. **Correct inaccurate entries** whenever you verify that something documented is wrong.
4. You do not need a special PR description sentence to update `AGENTS/` files — just do it as part of your normal work.

## Documentation Guidelines

When writing or editing documentation pages in `docs/`, follow these conventions
to maintain consistency across the site:

### `data-smark-*` option attributes

Public configuration option names use `snake_case` in `data-smark` JSON,
constructor options, and programmatic option bags. `data-smark-*` suffixes map
literally to option keys; HTML lowercases attribute names, and SmarkForm does
not translate kebab-case or camelCase. Use prefixed attributes for supported
options; values arrive as strings and only known common or option-specific
normalizers convert them. Use JSON for structured values unless an option
documents a prefixed-value parser. Prefixed attributes can mark a component
without bare `data-smark` and override the same key in JSON, except that
`role` by itself is passive metadata and does not create a component. Action
identifiers (for example, `addItem`) are separate from option names and retain
their documented spelling. Function-valued JavaScript event hooks retain their
documented `on...` spelling. See
[`AGENTS/Documentation-Guidelines.md`](AGENTS/Documentation-Guidelines.md).

### Page Structure

- **Front matter**: Always include `title`, `layout: chapter`, `permalink`, and
  `nav_order`. The `title` should be a quoted string for multi-word titles
  (e.g. `title: "Mixin Types"`).
- **`{% include links.md %}`**: Place immediately after the front matter, before
  the chapter heading.
- **`{% include components/sampletabs_ctrl.md %}`**: Include after `links.md`
  on pages that contain playable (sampletabs) examples.
- **Chapter heading**: Use `# {{ page.title }}` to render the title from front
  matter. Do **not** hardcode the heading text.
- **Table of Contents**: Use a `<details class="chaptertoc">` (or `<div class="chaptertoc toplevel">`) wrapper around the generated include for the page:
  `{% include chaptertoc/<page-basename>.html %}`. The include file is generated at build time by `scripts/generate-chaptertocs.js`
  from the page's real headings (kramdown-GFM anchors) and lives in the git-ignored `docs/_includes/chaptertoc/` directory — never hand-edit it.
  To limit depth (e.g. h2+h3 only) add the parameter: `{% include chaptertoc/faq.html depth=3 %}` (default lists h2–h4).

### Playable Examples (Sampletabs)

- Prefer sampletabs (`{% include components/sampletabs_tpl.md %}`) over static
  code blocks wherever possible — they let readers edit and run examples live.
- Each example needs three captures: `html`, `js`, and `notes`.
- Use `{% raw %}<!-- mask_foo_html {{{ -->{% endraw %}` / `{% raw %}<!-- }}} -->{% endraw %}` markers around each capture to delimit them in the source.
- Set `showEditor=true` when a JSON playground should appear initially. Omit the
  option when it is optional and leave `showEditor=false` only for examples where
  editor inclusion conflicts with the example. Set `tests=false` for documentation
  examples whose tests are defined in standalone files under `test/`.
- **Always use `demoValue`** to preload data — never hardcode initial values in
  a custom `jsHead`. Examples with data get a copyable Assets tab containing
  `<script id="demo-data" type="application/json">…</script>`; the preview also
  injects that script before the `myForm$$` root. Read its payload with
  `JSON.parse(document.getElementById("demo-data").textContent)`. When the
  playground wraps the example, the script payload (not the JS) wraps under
  `demo`; the displayed accessor code stays the same. Regular co-located tests
  use an empty payload, and the round-trip test uses the real data. See
  `AGENTS/Documentation-Examples.md` for details.
- Provide a meaningful `notes` capture with a "Try it!" call to action.
- Example-local trigger buttons must use **relative `context` paths** (e.g.
  `"context":"report"`), never absolute (`"/report"`) — the editor wraps the
  example in a `demo` subform, so absolute paths break with `UNKNOWN_ACTION`
  in the preview even though co-located tests pass. See
  `AGENTS/Documentation-Examples.md`.
- Use `minHeight=NN` (percentage of the viewport) to set a **minimum** iframe
  height; the preview auto-sizes to its **measured** content on the first render
  (re-sampling briefly after load so async examples settle), never above 90% of
  the viewport. Changing the playground editor inclusion remeasures the frame so
  the example does not collapse under a taller editor; source edits keep the
  established size. A manual resize is retained as a floor when the editor
  toggles. When omitted a small absolute floor is used — the height is never
  guessed from the HTML line count. The old `height=` parameter (a maximum cap)
  no longer exists. Doctabs keep their own `height` parameter.

### Style & Vocabulary

- Use the active voice and present tense.
- Keep paragraphs short and focused. One idea per paragraph.
- Use descriptive link text (not "click here").
- Sidebar nav hierarchy follows `nav_order`.
- Cross-reference related chapters with `>` callout blocks and `See also:`
  links.

### Liquid Variables

- Use `{{ page.title }}` for the chapter heading.
- Use `{{ "..." | relative_url }}` for relative links to other pages.
- Use `{{ "..." | markdownify }}` for the TOC block.
- Always include `{% include links.md %}` on every page to make link references
  available.

### Cross-Referencing Documentation Pages

When writing links to other documentation pages from within `.md` files:

- Use `{{ "/path/to/page" | relative_url }}#anchor` syntax.
- Fragment anchors are **kramdown-generated** from headings: `### Foo Bar`
  becomes `#foo-bar` (lowercase, spaces → hyphens, punctuation stripped).
- **Always derive anchors from the actual heading text** in the target page.
  Do not guess fragment IDs.  Verify by reading the source `.md` file or the
  rendered page.
- Example: a heading `### The Singleton Pattern.` in
  `_getting_started/core_component_types.md` produces
  `{{ "/component_reference/overview" | relative_url }}#the-singleton-pattern`.

## Agent Skills Directory (`skills/`)

The `skills/` directory contains installable skill specifications that can be
copied into AI tools (opencode and similar) to guide SmarkForm-specific
implementation and exploratory testing.

| File/Directory | Purpose |
|----------------|---------|
| `skills/SmarkForm-Form-Builder.skill.md` | Canonical core skill spec (single-file format) |
| `skills/smarkform-form-builder/SKILL.md` | OpenCode-format export of the core skill |
| `skills/SmarkForm-Advanced-Internals.skill.md` | Canonical advanced skill spec (single-file format) |
| `skills/smarkform-advanced-internals/SKILL.md` | OpenCode-format export of the advanced skill |
| `skills/SmarkForm-Exploratory-Testing.skill.md` | Canonical exploratory-testing skill spec |
| `skills/smarkform-exploratory-testing/SKILL.md` | OpenCode-format export of the exploratory-testing skill |

Maintenance rule:
- When `docs/_ai_agents/smarkform_forms.md` or `docs/_ai_agents/smarkform_usage.md` changes, review and update both skill specs in `skills/` if affected; when in doubt, update both in the same PR so installable skills stay aligned with canonical docs.
- **Update both formats**: when editing a canonical `.skill.md` file, also update the corresponding `skills/<name>/SKILL.md` so both formats stay in sync.


- **Contributing**: See `CONTRIBUTING.md`
- **Documentation**: [https://smarkform.bitifet.net](https://smarkform.bitifet.net)

## Updating This Document

This document should be kept up to date as automation changes. When you make changes to CI/CD, tests, build scripts, or other automation:

1. Update the relevant section(s) in this file
2. Test your changes locally
3. Commit the AGENTS.md update with your changes

**For automated updates**: Include the sentence "Please update AGENTS.md to reflect the changes in this PR." in your PR description, and the GitHub Copilot Chat Assistant will update this file for you.
