{% comment %}

Accepted arguments:
-------------------

  * formId (mandatory): Id to insert as "-suffix" in all "$$" hooks;
  * formOptions: (Removed in v2 — embed SmarkForm options directly in the data-smark attribute on your form container)
  * smarkformOptions: Optional JSON object with root-level SmarkForm constructor options (security/behaviour flags
                      that cannot be embedded in data-smark). Example: '{"smark_mixin_allow_local_scripts":"allow"}'.
                      When provided, the generated default jsHead includes these options so that the interactive
                      preview, the regular smoke test and the demoValue round-trip test all see the same settings.
                      Collected by scripts/collect-docs-examples.js and used by test/co_located_tests.tests.js.
  * showEditor: Whether the JSON editor starts visible in the preview (defaults to false). If omitted,
                the Show checkbox can still enable it; an explicit false disables both editor toggles.
  * showEditorSource: Whether to show or not the Editor implementation (defaults to false)
  * title: Optional short description of the example. Appears in its Notes tab
           and, when `showcase_order` is set, becomes its generated Showcase heading.
  * minHeight: Optional minimum iframe height as a percentage of the viewport (0–100).
                 The iframe auto-sizes to its measured content height and remeasures when
                 rendered content or the viewport changes, never below this minimum. It may
                 grow beyond the viewport; the outer documentation page then scrolls normally.
                 If omitted, a small absolute minimum is used — height is derived from rendered
                 content, never guessed from the HTML source.
  * showcase_order: Optional numeric position in the generated Showcase collection. The
                     collector includes only examples with this parameter, sorts them by
                     number, and links each copy back to this page's sampletab.
  * demoValue: Optional JSON sample data. Examples with a value get an Assets tab and an
                inline <script id="demo-data" type="application/json"> in the preview.
  * assetsSource: Optional HTML snippet (such as external <script> or <link> tags) shown
                  in the Assets tab and included in the live preview.

Additional arguments
--------------------

Arguments other than the above will be ignored by the documentation renderer.
But you may find others like the following:

  * tests
  * expectedConsoleErrors.
  * expectedPageErrors.

This is because examples in documentation are collected for testing purposes. Those additional
arguments are used by the test runner.

For further details, please refer to the following documentation files:

  * test/WRITING_TESTS.md
  * test/CO_LOCATED_TESTS.md
  * test/IMPLEMENTATION_DETAILS.md

{% endcomment %}


{% comment %} ### ################################# ### {% endcomment %}
{% comment %} ### Read arguments and apply defaults ### {% endcomment %}
{% comment %} ### ################################# ### {% endcomment %}

{% capture no_reset_editor_hack -%}
// JSON playground editor hack:
// To avoid the reset button resetting the editor along with the form, we did two things:
//   1. We left the "editor" property undefined in the default value (so it fills with its own default value).
//   2. Import its own contents on every change to keep its default value updated.
// ...this preserves user edits when the "reset" button is clicked.
myForm.rendered.then(function() {
    const editor = myForm.find('/editor');
    if (!editor) return; // No playground editor is included in this preview.
    editor.on('change', async function() {
        // Import its own value to set it as default:
        await this.import(
            await this.export()
        );
    });
});
{%- endcapture %}

{% assign default_htmlSource = '-' %}
{% assign default_cssSource = '-' %}
{% comment %} smarkformOptions: optional JSON object with extra SmarkForm constructor options
  (e.g. '{"smark_mixin_allow_local_scripts":"allow"}').  These are root-level security/behaviour
  flags that cannot be embedded in data-smark and must be passed to the constructor. {% endcomment %}
{% assign sf_opts = include.smarkformOptions | default: '' | strip %}
{% if sf_opts != '' %}
  {% assign sf_opts_base = sf_opts | rstrip %}
  {% assign new_sf_opts_base_size = sf_opts_base.size | minus: 1 %}
  {% assign sf_opts_base = sf_opts_base | slice: 0, new_sf_opts_base_size %}
{% endif %}
{% if include.demoValue and include.demoValue != '-' %}
  {% if sf_opts != '' %}
    {% assign default_jsHead = 'const myForm = new SmarkForm(document.getElementById("myForm$$"), ' | append: sf_opts | append: ');' %}
    {% capture default_jsHead_display %}const value = JSON.parse(document.getElementById("demo-data").textContent);
const myForm = new SmarkForm(document.getElementById("myForm$$"), {{ sf_opts_base }},
    value
});
{{ no_reset_editor_hack }}
{%- endcapture %}
    {% capture default_jsHead_display_with_editor %}const value = JSON.parse(document.getElementById("demo-data").textContent);
const myForm = new SmarkForm(document.getElementById("myForm$$"), {{ sf_opts_base }},
    value
});
{{ no_reset_editor_hack }}
{%- endcapture %}
  {% else %}
    {% assign default_jsHead = 'const myForm = new SmarkForm(document.getElementById("myForm$$"));' %}
    {% capture default_jsHead_display %}const value = JSON.parse(document.getElementById("demo-data").textContent);
const myForm = new SmarkForm(document.getElementById("myForm$$"), {value});
{{ no_reset_editor_hack }}
{%- endcapture %}
    {% capture default_jsHead_display_with_editor %}const value = JSON.parse(document.getElementById("demo-data").textContent);
const myForm = new SmarkForm(document.getElementById("myForm$$"), {value});
{{ no_reset_editor_hack }}
{%- endcapture %}
  {% endif %}
{% else %}
  {% if sf_opts != '' %}
    {% assign default_jsHead = 'const myForm = new SmarkForm(document.getElementById("myForm$$"), ' | append: sf_opts | append: ');' %}
  {% else %}
    {% assign default_jsHead = 'const myForm = new SmarkForm(document.getElementById("myForm$$"));' %}
  {% endif %}
  {% assign default_jsHead_display = default_jsHead %}
  {% assign default_jsHead_display_with_editor = default_jsHead %}
{% endif %}
{% assign default_jsHidden = '-' %}
{% assign default_jsSource = '-' %}
{% assign default_notes = '-' %}
{% assign default_formOptions = '-' %}
{% assign default_demoValue = '-' %}
{% assign default_assetsSource = '-' %}


{% assign formId = include.formId | default: "FIXME" %}
{% assign formId = "-" | append: formId %}


{% assign htmlSource = include.htmlSource | default: default_htmlSource %}
{% assign cssSource = include.cssSource | default: default_cssSource %}
{% assign cssHidden = include.cssHidden | default: '-' %}
{% assign jsHead = include.jsHead | default: default_jsHead %}
{% assign jsHead_display = include.jsHead | default: default_jsHead_display %}
{% assign jsHead_display_with_editor = include.jsHead | default: default_jsHead_display_with_editor %}
{% assign jsHidden = include.jsHidden | default: default_jsHidden %}
{% assign jsSource = include.jsSource | default: default_jsSource %}
{% assign notes = include.notes | default: default_notes %}
{% assign assetsSource = include.assetsSource | default: default_assetsSource %}
{% if include.title and include.title != '-' %}
  {% if notes == '-' %}
    {% capture titled_notes -%}
**{{ include.title | escape }}**
{%- endcapture %}
  {% else %}
    {% capture titled_notes -%}
**{{ include.title | escape }}**

{{ notes }}
{%- endcapture %}
  {% endif %}
  {% assign notes = titled_notes %}
{% endif %}
{% assign demoValue = include.demoValue | default: default_demoValue %}


{% assign current_tab = include.selected | default: "html" %}
{% assign showEditor = false %}
{% if include.showEditor == true or include.showEditor == 'true' %}
  {% assign showEditor = true %}
{% endif %}
{% assign editorToggleDisabled = false %}
{% if include.showEditor == false or include.showEditor == 'false' %}
  {% assign editorToggleDisabled = true %}
{% endif %}



{% comment %} ### ############################################## ### {% endcomment %}
{% comment %} ### Build partial_htmlSource (used as preview)   ### {% endcomment %}
{% comment %} ### ############################################## ### {% endcomment %}

{% raw %} <!-- partial_htmlSource {{{ --> {% endraw %}
{% capture partial_htmlSource %}{{ htmlSource | replace: "█", "    " | lstrip }}
{%- endcapture %}
{% raw %} <!-- }}} --> {% endraw %}

{% comment %}
    Pass the raw include.minHeight value (0 when omitted) to the JSON blob so the
    JavaScript controller can apply the formula, defaults and clamping there.
{% endcomment %}

{% assign preview_source = partial_htmlSource %}

{% if demoValue != '-' %}
  {% assign demo_data_json = demoValue | strip | replace: "<", "\u003c" | replace: ">", "\u003e" | replace: "&", "\u0026" %}
  {% capture demoDataScript -%}
<script id="demo-data" type="application/json">
{{ demo_data_json }}
</script>
{%- endcapture %}
  {% capture demoDataScriptWithEditor -%}
<script id="demo-data" type="application/json">
{"demo": {{ demo_data_json }}}
</script>
{%- endcapture %}
  {% capture rendered_demoDataSource -%}
```html
{{ demoDataScript | strip }}
```
{%- endcapture %}
  {% capture rendered_demoDataSourceWithEditor -%}
```html
{{ demoDataScriptWithEditor | strip }}
```
{%- endcapture %}
{% else %}
  {% assign demoDataScript = '-' %}
  {% assign demoDataScriptWithEditor = '-' %}
  {% assign rendered_demoDataSource = '' %}
  {% assign rendered_demoDataSourceWithEditor = '' %}
{% endif %}

{% if assetsSource != '-' and assetsSource != '' %}
  {% capture rendered_assetsSource -%}
```html
{{ assetsSource }}
```
{%- endcapture %}
{% else %}
  {% assign rendered_assetsSource = '' %}
{% endif %}

{% comment %} ### ##################### ### {% endcomment %}
{% comment %} ### Capture rendered HTML ### {% endcomment %}
{% comment %} ### ##################### ### {% endcomment %}

{% capture rendered_htmlSource | raw %}
```html
{{ partial_htmlSource }}
```
{%- endcapture %}
{% comment %} ### #################### ### {% endcomment %}
{% comment %} ### Capture rendered CSS ### {% endcomment %}
{% comment %} ### #################### ### {% endcomment %}

{% capture rendered_cssSource | raw %}
```css
{{ cssSource | replace: " !important", "" }}
```
{%- endcapture %}
{% comment %}
    👉 We use !important in some css snippets to avoid Jekyll layout's rules
       precedence in the preview tab.
       But those examples would work in a real page outside of Jekyll so we
       hide it in the source window.
{% endcomment %}


{% comment %} ### ################### ### {% endcomment %}
{% comment %} ### Capture rendered JS ### {% endcomment %}
{% comment %} ### ################### ### {% endcomment %}

{% if jsHead != '-' or jsSource != '-' %}
{% capture rendered_jsSource -%}
```javascript
{% if jsHead_display != '-'
%}{{ jsHead_display }}{%
endif %}{% if jsHidden != '-'
%}
/* ... (Code already discussed) ... */
{% endif
%}{% if jsSource != '-' %}{{
    jsSource
}}{% endif %}
```
{%- endcapture %}
{% else %}
{% assign rendered_jsSource = '' %}
{% endif %}





{% comment %} ### ################################## ### {% endcomment %}
{% comment %} ### Render tabbed layout with examples ### {% endcomment %}
{% comment %} ### ################################## ### {% endcomment %}

{% if htmlSource == default_htmlSource %}
<div style="border: solid 3px yellow; padding: 0px 2em 1em 2em; border-radius: 0.5em;">
    <h2>🚧  Missing Example 🚧</h2>
    <p>This section is still under construction and this example is not yet available.</p>
    <p style="opacity:.6">Example id: <b>{{ include.option }}</b>.</p>
    <p>🙏 Thank you for your patience.</p>
</div>
{% else %}
<div id="example{{ formId }}" class="tab-container" data-default-tab="{{ current_tab }}">
  <a href="#example{{ formId }}" class="link-anchor" title="Link">🔗</a>
  <div class="tab-labels">
    <div class="smarkform-tab-label-group">
    {% if current_tab == "html" %}{% assign active_class = "tab-label-active" %}{% else %}{% assign active_class = "" %}{% endif %}
     <a id="example{{ formId }}:html" href="#example{{ formId }}:html" class="tab-label {{active_class}}" data-tab="html" title="HTML Source">🗒️ HTML</a>
    {% if current_tab == "css" %}{% assign active_class = "tab-label-active" %}{% else %}{% assign active_class = "" %}{% endif %}
    {% if cssSource == '-' %}<div class="tab-label {{active_class}}" style="opacity:0.4" title="CSS Source (empty)">🎨 CSS</div>
      {% else %}<a id="example{{ formId }}:css" href="#example{{ formId }}:css" class="tab-label {{active_class}}" data-tab="css" title="CSS Source">🎨 CSS</a>
    {% endif %}
    {% if jsHead != '-' or jsSource != '-' %}
        {% if current_tab == "js" %}{% assign active_class = "tab-label-active" %}{% else %}{% assign active_class = "" %}{% endif %}
          <a id="example{{ formId }}:js" href="#example{{ formId }}:js" class="tab-label {{active_class}}" data-tab="js" title="JS Source">⚙️  JS</a>
    {% endif %}
    {% if demoValue != '-' or assetsSource != '-' %}
        {% if current_tab == "assets" %}{% assign active_class = "tab-label-active" %}{% else %}{% assign active_class = "" %}{% endif %}
        <a id="example{{ formId }}:assets" href="#example{{ formId }}:assets" class="tab-label {{active_class}}" data-tab="assets" title="Sample Data and Supporting Assets">📦 Assets</a>
    {% endif %}
    {% if current_tab == "preview" %}{% assign active_class = "tab-label-active" %}{% else %}{% assign active_class = "" %}{% endif %}
    <a id="example{{ formId }}:preview" href="#example{{ formId }}:preview" class="tab-label {{active_class}}" data-tab="preview" title="Live Preview">👁️ Preview</a>
    {% if notes != '-' %}
        {% if current_tab == "notes" %}{% assign active_class = "tab-label-active" %}{% else %}{% assign active_class = "" %}{% endif %}
        <a id="example{{ formId }}:notes" href="#example{{ formId }}:notes" class="tab-label tab-label-right {{active_class}}" data-tab="notes" title="Notes">📝 Notes</a>
    {% endif %}
    </div>
    <div class="smarkform-maximized-brand">
      <img alt="SmarkForm"
        data-full-light="{{ '/assets/logo/smarkform.svg' | relative_url }}"
        data-full-dark="{{ '/assets/logo/smarkform_dark.svg' | relative_url }}"
        data-compact-light="{{ '/assets/logo/smarkform_compact.svg' | relative_url }}"
        data-compact-dark="{{ '/assets/logo/smarkform_dark_compact.svg' | relative_url }}">
    </div>
  </div>
  <div class="smarkform-edit-toolbar">
    <label><input type="checkbox" class="smarkform-edit-toggle"> ✏️ Edit</label>
    <label class="smarkform-editor-label smarkform-show-editor-label"><input type="checkbox" class="smarkform-show-editor-toggle" {% if showEditor == true %}checked{% endif %}{% if editorToggleDisabled %} disabled{% endif %}> 📋 Show playground editor <span class="smarkform-hint-icon" title="Show or hide the JSON editor in the preview. This does not change the HTML or JS source tabs.">ℹ️</span></label>
    <label class="smarkform-editor-label smarkform-include-editor-label" style="display:none"><input type="checkbox" class="smarkform-include-editor-toggle"{% if editorToggleDisabled %} disabled{% endif %}> 📋 Include playground editor <span class="smarkform-hint-icon" title="Include or remove the playground editor in the preview and editable HTML/JS source.">ℹ️</span></label>
    <button class="smarkform-run-btn" style="display:none">▶️ Run</button>
    <button type="button" class="smarkform-maximize-btn" title="Maximize" aria-label="Maximize" aria-pressed="false">🗖 </button>
    <a class="smarkform-playground-help" href="{{ '/showcase_examples/playground' | relative_url }}#interactive-examples" title="Learn how to use interactive examples" aria-label="Learn how to use interactive examples">❓</a>
  </div>
  {% if current_tab == "html" %}{% assign active_class = "tab-active" %}{% else %}{% assign active_class = "" %}{% endif %}
  <div class="tab-content tab-code tab-content-html {{active_class}}">
    {{ rendered_htmlSource | replace: "$$", "" | markdownify }}
  </div>
  {% if cssSource != '-' %}
      {% if current_tab == "css" %}{% assign active_class = "tab-active" %}{% else %}{% assign active_class = "" %}{% endif %}
      <div class="tab-content tab-code tab-content-css {{active_class}}">
          {{ rendered_cssSource | replace: "$$", "" | markdownify }}
      </div>
  {% else %}
      {% if current_tab == "css" %}{% assign active_class = "tab-active" %}{% else %}{% assign active_class = "" %}{% endif %}
      <div class="tab-content tab-code tab-content-css {{active_class}}">
      </div>
  {% endif %}
  {% if jsHead != '-' or jsSource != '-' %}
      {% if current_tab == "js" %}{% assign active_class = "tab-active" %}{% else %}{% assign active_class = "" %}{% endif %}
      <div class="tab-content tab-code tab-content-js {{active_class}}">
          {{ rendered_jsSource | replace: "$$", "" | markdownify }}
      </div>
  {% endif %}
  {% if demoValue != '-' or assetsSource != '-' %}
      {% if current_tab == "assets" %}{% assign active_class = "tab-active" %}{% else %}{% assign active_class = "" %}{% endif %}
      <div class="tab-content tab-code tab-content-assets {{active_class}}">
          {% if demoValue != '-' %}
          <section class="smarkform-assets-data">
            <h3>Sample data</h3>
            <div class="smarkform-assets-data-source">
              <div class="smarkform-demo-data-variant" data-demo-data-mode="plain">
                  {{ rendered_demoDataSource | markdownify }}
              </div>
              <div class="smarkform-demo-data-variant" data-demo-data-mode="editor" hidden>
                  {{ rendered_demoDataSourceWithEditor | markdownify }}
              </div>
            </div>
          </section>
          {% endif %}
          {% if assetsSource != '-' %}
          <section class="smarkform-assets-extra">
            <h3>Supporting assets</h3>
            <div class="smarkform-assets-extra-source">
                {{ rendered_assetsSource | replace: "$$", "" | markdownify }}
            </div>
          </section>
          {% endif %}
      </div>
  {% endif %}
  {% if current_tab == "preview" %}{% assign active_class = "tab-active" %}{% else %}{% assign active_class = "" %}{% endif %}
  <div class="tab-content tab-content-preview {{active_class}}">
    <div class="smarkform_example" style="overflow: auto">
      <div class="smarkform-preview-spinner"></div>
      <iframe class="smarkform-preview-frame" style="width:100%;border:none;display:none;"></iframe>
      <div class="smarkform-resize-handle" title="Drag to resize preview"></div>
    </div>
  </div>
  {% if notes != '-' %}
    {% if current_tab == "notes" %}{% assign active_class = "tab-active" %}{% else %}{% assign active_class = "" %}{% endif %}
    <div class="tab-content tab-content-notes {{active_class}}">
        {{ notes | markdownify }}
    </div>
  {% endif %}
  <script type="application/json" class="smarkform-src-data">
  {
    "html": {{ preview_source | jsonify | replace: "  ", "\u0020\u0020" | replace: "<", "\u003c" }},
    "htmlSource": {{ partial_htmlSource | jsonify | replace: "  ", "\u0020\u0020" | replace: "<", "\u003c" }},
    "css": {{ cssSource | jsonify | replace: "  ", "\u0020\u0020" | replace: "<", "\u003c" }},
    "cssHidden": {{ cssHidden | jsonify | replace: "  ", "\u0020\u0020" | replace: "<", "\u003c" }},
    "jsHead": {{ jsHead | jsonify | replace: "  ", "\u0020\u0020" | replace: "<", "\u003c" }},
    "jsHeadDisplay": {{ jsHead_display | jsonify | replace: "  ", "\u0020\u0020" | replace: "<", "\u003c" }},
    "jsHeadDisplayWithEditor": {{ jsHead_display_with_editor | jsonify | replace: "  ", "\u0020\u0020" | replace: "<", "\u003c" }},
    "jsHidden": {{ jsHidden | jsonify | replace: "  ", "\u0020\u0020" | replace: "<", "\u003c" }},
    "jsSource": {{ jsSource | jsonify | replace: "  ", "\u0020\u0020" | replace: "<", "\u003c" }},
    "demoDataScript": {{ demoDataScript | jsonify | replace: "<", "\u003c" }},
    "demoDataScriptWithEditor": {{ demoDataScriptWithEditor | jsonify | replace: "<", "\u003c" }},
    "demoValue": {{ demoValue | jsonify }},
    "assetsSource": {{ assetsSource | jsonify | replace: "<", "\u003c" }},
    "showEditor": {{ showEditor | jsonify }},
    "editorToggleDisabled": {{ editorToggleDisabled | jsonify }},
    "minHeight": {{ include.minHeight | plus: 0 }},
    "smarkformUrl": "{{ smarkform_umd_dld_link }}?v={{ site.time | date: '%s' }}"
  }
  </script>
</div>
{% endif %}
