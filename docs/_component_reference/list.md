---
title: "«list» Component Type"
layout: chapter
description: "Represent JSON arrays with SmarkForm lists, defining item templates, limits, drag behavior, and add/remove actions."
permalink: "/component_reference/list"
nav_order: 3
redirect_from:
  - "/component_types/type_list"
---


{% include links.md %}
{% include components/sampletabs_ctrl.md %}

{% raw %} <!-- capture generic_sample_css {{{ --> {% endraw %}
{% capture generic_sample_css -%}
/* Make disabled buttons more evident to the eye */
button:disabled {
    opacity: .5;
}{%
endcapture %}
{% raw %} <!-- }}} --> {% endraw %}

# {{ page.title }}

<details class="chaptertoc">
<summary>
<strong>📖 Table of Contents</strong>
</summary>

  {% include chaptertoc/type_list.html %}

</details>



Introduction
------------

The List component in SmarkForm allows you to dynamically manage a list of
items within your form.

👉 All lists direct children (before rendering) are considered *templates* with
different *roles*.

👉 Default role is "item", which is used as a template for each item in the
list. This template is mandatory.

👉 Other available roles are:

  * `empty_list`: Displayed when the list is empty (removed when items are added).
  * `header`: Persistent header element prepended once to the list. Can contain triggers but **not** SmarkForm fields.
  * `footer`: Persistent footer element appended once to the list. Can contain triggers but **not** SmarkForm fields.
  * `separator`: Template cloned between each pair of adjacent items (removed when only one item remains).
  * `last_separator`: Like `separator` but used only before the last item. Falls back to `separator` if not provided.
  * `placeholder`: Visual placeholder slot used only when `max_items` is set. One placeholder is shown for each slot not yet occupied by a real item.

### Empty and separator roles

Use `empty_list` to explain an empty collection and `separator` / `last_separator`
to format inline lists. The final separator is distinct only when at least three
items are present.

{% raw %}<!-- hotkeys_reveal_css {{{ -->{% endraw %}
{% capture hotkeys_reveal_css -%}
{{""}}#myForm$$ [data-hotkey] { position: relative; }
{{""}}#myForm$$ [data-hotkey]::after {
    content: "Ctrl+" attr(data-hotkey);
    position: absolute;
    top: 0.75em;
    left: 0;
    padding: 1px 4px;
    border-radius: 3px;
    background: #333;
    color: white;
    font-size: .7em;
    white-space: nowrap;
}
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- schedule_list_html {{{ -->{% endraw %}
{% capture schedule_list -%}
<div id="myForm$$">
  <p class="schedule-controls">
    <button data-smark='{"action":"removeItem","context":"schedule","hotkey":"-"}' title="Remove interval" type="button">➖</button>
    <button data-smark='{"action":"addItem","context":"schedule","hotkey":"+"}' title="Add interval" type="button">➕</button>
    <strong data-smark="label">Schedule:</strong>
    <span data-smark='{"type":"list","name":"schedule","of":"form","min_items":0,"max_items":3,"export_empties":true}'>
      <span>
        <input class="small" data-smark type="time" name="start"> to
        <input class="small" data-smark type="time" name="end">
      </span>
      <span data-smark-role="empty_list">(Closed)</span>
      <span data-smark-role="separator">, </span>
      <span data-smark-role="last_separator"> and </span>
    </span>
  </p>
</div>{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- schedule_list_css {{{ -->{% endraw %}
{% capture schedule_list_css -%}
{{ hotkeys_reveal_css }}
{{""}}#myForm$$ .schedule-controls { display: flex; flex-wrap: wrap; align-items: center; gap: .35em; }
{{""}}#myForm$$ input.small { width: 7.5em; }
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- schedule_list_notes {{{ -->{% endraw %}
{% capture schedule_list_notes -%}
👉 **Three template roles.** `empty_list` shows **(Closed)** when there are no
intervals. The first gap uses `separator` (a comma); the last uses
`last_separator` (“and”). Try removing all rows, then add them back.

👉 **Bounds.** The list permits zero through three intervals. SmarkForm disables
the Add and Remove triggers automatically at the corresponding limits.

👉 **Try it!** Remove an interval and watch the wording update. Hold **Ctrl** to
see the optional `+` / `-` hotkeys.
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- schedule_list_demoValue {{{ -->{% endraw %}
{% capture schedule_list_demoValue -%}
{
  "schedule": [
    {"start":"09:00:00","end":"12:00:00"},
    {"start":"13:00:00","end":"15:00:00"},
    {"start":"15:30:00","end":"18:00:00"}
  ]
}
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- schedule_list_js {{{ -->{% endraw %}
{% capture schedule_list_js -%}
// The list, role templates, limits, and trigger behavior are declarative.
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- schedule_list_tests {{{ -->{% endraw %}
{% capture schedule_list_tests -%}
export default async ({ expect, root, readField, writeField }) => {
    await expect(root).toBeVisible();
    await writeField('schedule', [
        { start: '09:00:00', end: '12:00:00' },
        { start: '13:00:00', end: '15:00:00' },
        { start: '15:30:00', end: '18:00:00' },
    ]);
    expect(await readField('schedule')).toHaveLength(3);
    await expect(root.locator('[data-role="separator"]')).toHaveCount(1);
    await expect(root.locator('[data-role="last_separator"]')).toHaveCount(1);

    const add = root.locator('button[title="Add interval"]');
    const remove = root.locator('button[title="Remove interval"]');
    await expect(add).toBeDisabled();
    await remove.click();
    await expect(add).toBeEnabled();
    await add.click();
    await expect(add).toBeDisabled();

    await remove.click();
    await remove.click();
    await remove.click();
    await expect(remove).toBeDisabled();
    await expect(root.locator('[data-role="empty_list"]')).toBeVisible();
    expect(await readField('schedule')).toEqual([]);
};
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% include components/sampletabs_tpl.md
    formId="schedule_list"
    showcase_order=2
    title="Set a daily schedule using time intervals"
    htmlSource=schedule_list
    cssSource=schedule_list_css
    jsSource=schedule_list_js
    notes=schedule_list_notes
    demoValue=schedule_list_demoValue
    showEditor=true
    selected="preview"
    tests=schedule_list_tests
%}

👉 Likewise [forms]({{ "component_reference/form" | relative_url }}), *list*
inputs can be created over any HTML tag <a aria-hidden="true" href="#example-simple_list" style="cursor:pointer" title="Search for «☛ 1» in the code comments">(☛ 1)</a>  **except for actual HTML form
field elements** (`<input>`, `<textarea>`, `<select>`, `<button>`...).


### List items

👉 Lists can contain a variable number of unnamed inputs (list items) of a given
type.

👉 However, in its html source, **lists must only contain templates of supported roles as direct
children** <a aria-hidden="true" href="#example-simple_list" style="cursor:pointer" title ="Search for «☛ 2» in the code comments">(☛ 2)</a>, being the "item" role required and the rest optional.

👉 The user will (or won't) be able to, at its own discretion (and according
certain configurable rules), add or remove items to the list.

👉 Every time a new item is added to the list, **its item template is
automatically rendered as a *SmarkForm* field** (no matter if we explicitly
specified the *data-smark* attribute or not).

👉 If *data-smark* attribute is not provided (or it does not specify the
*type* property), the type "form" is automatically taken by default <a aria-hidden="true" href="#example-simple_list" style="cursor:pointer" title ="Search for «☛ 3» in the code comments">(☛ 3)</a>.

**Example:**

{% raw %} <!-- capture simple_list_example {{{ --> {% endraw %}
{% capture simple_list_example -%}
<div id="myForm$$">
  <section data-smark='{"type":"list","name":"users"}'><!-- ☛ 1 -->
    <fieldset style="text-align:right"><!-- ☛ 2, 3, 6 -->
      <p><label data-smark>User name:</label><input name='name' type='text' data-smark/></p>
      <p><label data-smark>Phone number:</label><input name='phone' type='tel' data-smark/></p>
      <p><label data-smark>Email:</label><input name='email' type='text' data-smark/></p>
      <button data-smark-action="removeItem" title='Remove User'>➖</button>
    </fieldset>
  </section>
  <button data-smark='{"action":"addItem","context":"users"}' title='Add User'>➕</button>
</div>{%
endcapture %}
{% raw %} <!-- }}} --> {% endraw %}

{% raw %} <!-- capture simple_list_example_notes {{{ --> {% endraw %}
{% capture simple_list_example_notes -%}
👉 With *export_empties* option set to false (default), lists won't export empty
   items.

👉 ...unless there are too few non-empty items to satisfy `min_items`, in which
    case enough empty items are exported to meet that minimum.
{%- endcapture %}
{% raw %} <!-- }}} --> {% endraw %}

{% capture demoValue -%}
{
    "users": [
        {
            "name": "Alice Johnson",
            "phone": "+1 555 234 5678",
            "email": "alice.j@example.com"
        },
        {
            "name": "Bob Smith",
            "phone": "+1 555 876 4321",
            "email": "bob.smith@example.com"
        }
    ]
}
{%- endcapture %}

{% include components/sampletabs_tpl.md
    formId="simple_list"
    htmlSource=simple_list_example
    cssSource=generic_sample_css
    notes=simple_list_example_notes
    demoValue=demoValue
    showEditor=true
    tests=false
%}


### Scalar item types

👉 Other field types can be used too as *item template*
<a aria-hidden="true" href="#example-scalar_list" style="cursor:pointer" title ="Search for «☛ 4» in the code comments">(☛ 4)</a>.

Scalar fields are useful when each item is one value. To put row-specific
labels and triggers beside a scalar value, wrap its native input in a
[singleton]({{ "/guides/the_singleton_pattern" | relative_url }}).

The following scalar-list example places Add and Remove buttons outside the
list; without a row target, `removeItem` uses its default target (the last item).


**Example:**

{% raw %} <!-- capture scalar_list_example {{{ --> {% endraw %}
{% capture scalar_list_example -%}
<div id="myForm$$">
  <section style="display:grid" data-smark='{"type":"list","name":"phones"}'>
    <input placeholder='Phone number' type='tel'/><!-- ☛ 4, 6 -->
  </section>
  <button data-smark='{"action":"addItem","context":"phones"}' title='Add Phone'>➕</button>
  <button data-smark='{"action":"removeItem","context":"phones"}' title='Remove Phone'>➖</button> <!-- ☛ 5 -->
</div>{%
endcapture %}
{% raw %} <!-- }}} --> {% endraw %}

{% capture demoValue -%}
{
    "phones": [
        "+1 555 100 2000",
        "+1 555 200 3000"
    ]
}
{%- endcapture %}

{% include components/sampletabs_tpl.md
    formId="scalar_list"
    htmlSource=scalar_list_example
    cssSource=generic_sample_css
    demoValue=demoValue
    showEditor=true
    tests=false
%}

{: .hint}
> The scalar item template has no `name`; SmarkForm assigns each item its
> position-based path as items are added, moved, or removed.

Without a target, `removeItem` defaults to the last item. A singleton item can
contain its own remove trigger so each row can target itself, as shown below.


### Applying the singleton pattern


Thankfully, all *Scalar field types* implement the
[Singleton Pattern]({{ "/guides/the_singleton_pattern" | relative_url }})
so that we can use any other html tag in place and just put the form field tag
inside.

**Example:**

{% raw %} <!-- capture singleton_list_example {{{ --> {% endraw %}
{% capture singleton_list_example -%}
<div id="myForm$$">
  <ul data-smark='{"name": "phones", "of": "input", "max_items": 3}'>
    <li>
      <input placeholder='Phone Number' type="tel" data-smark>
      <button data-smark-action="removeItem" title='Remove Phone'>➖</button>
    </li>
  </ul>
  <button data-smark='{"action":"addItem","context":"phones"}' title='Add Phone'>➕</button>
</div>{%
endcapture %}
{% raw %} <!-- }}} --> {% endraw %}

{% capture demoValue -%}
{
    "phones": [
        "+1 555 100 2000",
        "+1 555 200 3000"
    ]
}
{%- endcapture %}

{% include components/sampletabs_tpl.md
    formId="singleton_list"
    htmlSource=singleton_list_example
    cssSource=generic_sample_css
    demoValue=demoValue
    showEditor=true
    tests=false
%}


{: .info}
> In this example we have omitted the `type: "list"` bit and still works because
> *SmarkForm* automatically inferes the type from the HTML tag.
> 
> {: .warning}
> > This is handy for fast developping but it is **not a recommended practice**
> > since our designer may decide to change the tag for the template and different
> > type could be infered.


### Nesting lists

Since they're just smarkform fields, *lists* can be nested as needed.

Now we are prepared to extend our initial *Users list* example by providding,
say, up to three phone numbers and up to three emails.


**Example:**

{% raw %} <!-- capture nesting_list_example {{{ --> {% endraw %}
{% capture nesting_list_example -%}
<div id="myForm$$">
  <section data-smark='{"type":"list","name":"users"}'>
    <fieldset>
      <legend>User</legend>
      <button data-smark-action="removeItem" title='Remove User'>➖</button>
      <input name='name' placeholder='User name' type='text' data-smark/>
      <fieldset>
        <legend>
          <span
          data-smark='{"action":"addItem","context":"phones"}'
          title='Add Phone'
          style="background: lightgray; padding:.3em; border-radius:3px; margin: .4em"
          >➕</span>
        Phone Numbers
      </legend>
      <ul data-smark='{"type": "list", "name": "phones", "of": "input", "max_items": 3}'>
        <li>
          <input type="tel" data-smark>
          <button data-smark-action="removeItem" title='Remove Phone'>➖</button>
        </li>
      </ul>
    </fieldset>
  </fieldset>
  </section>
  <button data-smark='{"action":"addItem","context":"users"}' title='Add User'>➕ Add user</button>
</div>{%
endcapture %}
{% raw %} <!-- }}} --> {% endraw %}

{% capture demoValue -%}
{
    "users": [
        {
            "name": "Alice Johnson",
            "phones": [
                "+1 555 234 5678",
                "+1 555 876 4321"
            ]
        }
    ]
}
{%- endcapture %}

{% include components/sampletabs_tpl.md
    formId="nesting_list"
    htmlSource=nesting_list_example
    minHeight=45
    cssSource=generic_sample_css
    demoValue=demoValue
    showEditor=true
    tests=false
%}

{: .hint}
> As you can see here, phones and emails lists share almost the same layout.
> 
> With **SmarkForm native mixins** you can define this pattern once and reuse
> it everywhere.  The
> [Mixin Types → Labelled list of inputs]({{ "/guides/mixin_types" | relative_url }}#labelled-list-of-inputs-inputlist)
> example shows a ready-to-use `#inputlist` template — one `<template>` element
> and two lines per usage site instead of repeating the full list markup.



#### Deep nested forms and cross-list moves

Manage school groups, students, and subject grades. The accordions keep the
three-level form compact; drag a student between classes to move their grades
with them.

{% raw %}<!-- deep_school_groups_html {{{ -->{% endraw %}
{% capture deep_school_groups_html -%}
<div id="myForm$$">
  <div class="school-groups">
    <div class="school-header">
      <input name="name" placeholder="School name" type="text" data-smark>
      <input name="level" placeholder="Level (e.g. Primary)" type="text" data-smark>
      <input name="year" placeholder="Academic year" type="text" data-smark>
    </div>
    <ul data-smark='{"type":"list","name":"groups","sortable":true,"min_items":0}'>
      <li data-smark='{"role":"empty_list"}' class="empty">No groups yet</li>
      <li>
        <div class="group-card">
          <details>
            <summary>
              <span data-smark='{"action":"position"}'>#</span>
              <input name="name" placeholder="Group name" type="text" data-smark>
              <div class="card-actions">
                <button type="button" class="card-menu-trigger" data-smark-role="drag-handle" aria-expanded="false" title="Group actions" aria-label="Group actions">☰</button>
                <div class="card-menu" data-card-menu role="group" aria-label="Group actions">
                  <button type="button" data-smark='{"action":"previous","depth":0,"hotkey":","}' title="Move up one group"><span aria-hidden="true">↑</span> Move Up</button>
                  <button type="button" data-smark='{"action":"next","depth":0,"hotkey":"."}' title="Move down one group"><span aria-hidden="true">↓</span> Move Down</button>
                  <button type="button" data-smark='{"action":"removeItem","hotkey":"-"}' title="Remove group"><span aria-hidden="true">➖</span> Remove Group</button>
                </div>
              </div>
            </summary>
            <div class="group-body">
              <label class="tutor">Tutor: <input name="tutor" placeholder="Tutor name" type="text" data-smark></label>
              <div class="students">
                <strong>Students</strong>
                <ul data-smark='{"type":"list","name":"students","sortable":true,"moving_depth":2,"min_items":0}'>
                  <li data-smark='{"role":"empty_list"}' class="empty">No students yet</li>
                  <li>
                    <details>
                      <summary>
                        <input name="name" placeholder="Student name" type="text" data-smark>
                        <div class="card-actions">
                          <button type="button" class="card-menu-trigger" data-smark-role="drag-handle" aria-expanded="false" title="Student actions" aria-label="Student actions">☰</button>
                          <div class="card-menu" data-card-menu role="group" aria-label="Student actions">
                            <button type="button" data-smark='{"action":"next","depth":2,"hotkey":"]"}' title="Move to the next class"><span aria-hidden="true">→</span> Go Next</button>
                            <button type="button" data-smark='{"action":"previous","depth":2,"hotkey":"["}' title="Move to the previous class"><span aria-hidden="true">←</span> Go Previous</button>
                            <button type="button" data-smark='{"action":"previous","depth":0,"hotkey":","}' title="Move up one student"><span aria-hidden="true">↑</span> Move Up</button>
                            <button type="button" data-smark='{"action":"next","depth":0,"hotkey":"."}' title="Move down one student"><span aria-hidden="true">↓</span> Move Down</button>
                            <button type="button" data-smark='{"action":"removeItem","hotkey":"-"}' title="Remove student"><span aria-hidden="true">➖</span> Remove Student</button>
                          </div>
                        </div>
                      </summary>
                      <div data-smark='{"type":"form","name":"grades"}' class="grades">
                        <div class="grade-column">
                          <strong>Math</strong>
                          <ul data-smark='{"type":"list","name":"math","min_items":0}'><li><input name="grade" type="number" step="0.1" min="0" max="10" data-smark></li></ul>
                          <button data-smark='{"action":"removeItem","context":"math"}' title="Remove grade">➖</button>
                          <button data-smark='{"action":"addItem","context":"math"}' title="Add grade">➕</button>
                        </div>
                        <div class="grade-column">
                          <strong>Literature</strong>
                          <ul data-smark='{"type":"list","name":"literature","min_items":0}'><li><input name="grade" type="number" step="0.1" min="0" max="10" data-smark></li></ul>
                          <button data-smark='{"action":"removeItem","context":"literature"}' title="Remove grade">➖</button>
                          <button data-smark='{"action":"addItem","context":"literature"}' title="Add grade">➕</button>
                        </div>
                        <div class="grade-column">
                          <strong>Science</strong>
                          <ul data-smark='{"type":"list","name":"science","min_items":0}'><li><input name="grade" type="number" step="0.1" min="0" max="10" data-smark></li></ul>
                          <button data-smark='{"action":"removeItem","context":"science"}' title="Remove grade">➖</button>
                          <button data-smark='{"action":"addItem","context":"science"}' title="Add grade">➕</button>
                        </div>
                      </div>
                    </details>
                  </li>
                </ul>
                <button data-smark='{"action":"addItem","context":"students"}' title="Add student">➕ Add Student</button>
              </div>
            </div>
          </details>
        </div>
      </li>
    </ul>
    <button data-smark='{"action":"addItem","context":"groups"}' title="Add group">➕ Add Group</button>
  </div>
</div>{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- deep_school_groups_css {{{ -->{% endraw %}
{% capture deep_school_groups_css -%}
{{""}}#myForm$$ .school-groups { max-width: 520px; font-size: .95em; }
{{""}}#myForm$$ .school-groups ul { list-style: none; padding: 0; margin: 0; }
{{""}}#myForm$$ .school-header { display: flex; gap: .5em; margin-bottom: .6em; flex-wrap: wrap; }
{{""}}#myForm$$ .school-header input { flex: 1; min-width: 120px; padding: .35em .5em; }
{{""}}#myForm$$ .group-card { border: 1px solid #ddd; border-radius: 8px; margin: .4em 0; background: #fafafa; overflow: hidden; }
{{""}}#myForm$$ .group-card summary { display: flex; align-items: center; gap: .4em; padding: .35em .5em; background: #fff; }
{{""}}#myForm$$ .group-card details > summary, #myForm$$ .students details > summary { cursor: pointer; list-style: none; }
{{""}}#myForm$$ .group-card details > summary::-webkit-details-marker, #myForm$$ .students details > summary::-webkit-details-marker { display: none; }
{{""}}#myForm$$ .group-card details > summary::before, #myForm$$ .students details > summary::before { content: "▸"; flex: 0 0 .9em; color: #42637a; transition: transform .15s ease; }
{{""}}#myForm$$ .group-card details[open] > summary::before, #myForm$$ .students details[open] > summary::before { transform: rotate(90deg); }
{{""}}#myForm$$ .group-card details[open] summary { border-bottom: 1px solid #eee; }
{{""}}#myForm$$ .group-card summary input { flex: 1; min-width: 0; }
{{""}}#myForm$$ .group-body { padding: .4em .5em .2em 1.8em; }
{{""}}#myForm$$ .tutor { display: flex; gap: .4em; margin-bottom: .3em; }
{{""}}#myForm$$ .tutor input { flex: 1; min-width: 0; }
{{""}}#myForm$$ .students { margin-top: .3em; }
{{""}}#myForm$$ .students > strong { display: block; font-size: .85em; margin-bottom: .2em; }
{{""}}#myForm$$ .students ul {
{{""}}  max-height: 240px;
{{""}}  overflow-y: auto;
{{""}}  padding: .2em .3em;
{{""}}  border: 1px solid #eee;
{{""}}  border-radius: 4px;
{{""}}  background: #fff;
{{""}}}
{{""}}#myForm$$ .students li { margin: .15em 0; }
{{""}}#myForm$$ .students summary {
{{""}}  display: flex;
{{""}}  align-items: center;
{{""}}  gap: .3em;
{{""}}  padding: .2em .3em;
{{""}}  border: 1px solid #eee;
{{""}}  background: #fafafa;
{{""}}}
{{""}}#myForm$$ .students summary input { flex: 1; min-width: 0; }
{{""}}#myForm$$ .grades { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; padding: .3em; }
{{""}}#myForm$$ .grade-column { display: flex; flex-direction: column; gap: 2px; }
{{""}}#myForm$$ .grade-column strong { text-align: center; font-size: .85em; border-bottom: 1px solid #ddd; }
{{""}}#myForm$$ .grade-column input { width: 100%; box-sizing: border-box; }
{{""}}#myForm$$ .empty { color: #999; font-style: italic; padding: .5em; }
{{""}}#myForm$$ .school-groups button { padding: .2em .6em; }
{{""}}#myForm$$ .card-actions { position: relative; display: flex; flex-shrink: 0; }
{{""}}#myForm$$ .card-menu-trigger { padding: 0 .4em; }
{{""}}#myForm$$ .card-menu {
{{""}}  display: none; position: absolute; top: 100%; right: 0; z-index: 10;
{{""}}  min-width: 13em; padding: .25em;
{{""}}  background: Canvas; color: CanvasText;
{{""}}  border: 1px solid ButtonBorder; border-radius: 4px;
{{""}}  box-shadow: 0 2px 8px rgba(0,0,0,.2);
{{""}}}
{{""}}#myForm$$ .card-actions.menu-open .card-menu,
{{""}}#myForm$$ .card-actions:has([data-hotkey]) .card-menu { display: block; }
{{""}}#myForm$$ .card-menu button {
{{""}}  display: block; width: 100%; text-align: left;
{{""}}  border: 0; background: transparent; padding: .35em .5em;
{{""}}}
{{""}}#myForm$$ .card-menu button:disabled { opacity: .45; }
{{""}}#myForm$$ .card-menu-trigger[data-smark-role="drag-handle"] { cursor: grab; }
{{""}}#myForm$$ .school-groups input,
{{""}}#myForm$$ .school-groups button { cursor: auto; }
button[data-hotkey]::after {
    position: absolute;
    top: .75em;
    left: 0;
    padding: 1px 4px;
    border-radius: 3px;
    background: #333;
    color: #fff;
    content: "Ctrl+" attr(data-hotkey);
    font-size: .7em;
    white-space: nowrap;
}
button { position: relative; }
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- deep_school_groups_notes {{{ -->{% endraw %}
{% capture deep_school_groups_notes -%}
👉 **Nested data.** The export contains a school, groups, students, and separate
lists of Math, Literature, and Science grades for each student.

👉 **Keyboard and drag movement.** Use a student's <kbd>☰</kbd> button to open
the actions menu or drag the student. On touch screens, press and hold the
button before dragging; other fields and controls remain interactive.
The sibling distance between student lists is 2, so cross-class actions use
`moving_depth:2`. Group order has its own depth-zero menu actions.

👉 **Try it!** Open a class and student, use **Go Next** to move Bart to Class B,
then add a grade. The JSON editor shows the updated nested value.

Enable **Edit** mode and uncomment the marked optional blocks to see a fuller
production-style version (outside-click dismissal and focus return on Escape).

{: .hint}
> Touch devices may need a drag-and-drop polyfill such as
> [DragDropTouch](https://github.com/drag-drop-touch-js/dragdroptouch). See it
> in action in the [Showcase Kanban]({{ "/showcase_examples/showcase" | relative_url }}#project-kanban-board).
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- deep_school_groups_demoValue {{{ -->{% endraw %}
{% capture deep_school_groups_demoValue -%}
{
  "name": "Springfield Elementary",
  "level": "Primary",
  "year": "2025/2026",
  "groups": [
    {"name":"Class A","tutor":"Mr. Smith","students":[
      {"name":"Lisa Simpson","grades":{"math":[{"grade":9.5},{"grade":8.0}],"literature":[{"grade":7.3}],"science":[{"grade":8.8}]}},
      {"name":"Bart Simpson","grades":{"math":[{"grade":4.0}],"literature":[{"grade":5.5}],"science":[{"grade":3.0}]}}
    ]},
    {"name":"Class B","tutor":"Ms. Johnson","students":[
      {"name":"Milhouse Van Houten","grades":{"math":[{"grade":6.0}],"literature":[{"grade":7.0}],"science":[{"grade":6.5}]}}
    ]}
  ]
}
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- deep_school_groups_js {{{ -->{% endraw %}
{% capture deep_school_groups_js -%}
/* SmarkForm owns the actions/hotkeys; this only toggles the disclosure. */
{
  const root = myForm.targetNode;
  const sync = () => {
    // Mirror the manual/Ctrl disclosure state in ARIA and sequential focus.
    for (const actions of root.querySelectorAll(".card-actions")) {
      const expanded = (
        actions.classList.contains("menu-open")
        || !! actions.querySelector("[data-hotkey]")
      );
      actions.querySelector(".card-menu-trigger")
        ?.setAttribute("aria-expanded", String(expanded));
      for (const action of actions.querySelectorAll(".card-menu button[data-smark]")) {
        action.tabIndex = expanded ? 0 : -1;
      };
    };
  };
  const close = () => {
    // Remove only manual-open state; sync() preserves any Ctrl reveal.
    root.querySelectorAll(".card-actions.menu-open")
      .forEach(actions => actions.classList.remove("menu-open"));
    sync();
  };
  root.addEventListener("click", ev => {
    const trigger = ev.target.closest?.(".card-menu-trigger");
    if (trigger && root.contains(trigger)) {
      const actions = trigger.parentElement;
      const opening = actions.classList.toggle("menu-open");
      if (opening) root.querySelectorAll(".card-actions.menu-open")
        .forEach(other => { if (other !== actions) other.classList.remove("menu-open"); });
      sync();
      return;
    };
    if (! ev.target.closest?.(".card-actions.menu-open")) close();
  });
  for (const eventName of ["keydown", "keyup", "focusin", "focusout"]) {
    root.addEventListener(eventName, sync);
  };
  root.addEventListener("keydown", ev => {
    if (ev.key !== "Escape") return;
    const trigger = root.querySelector(".card-actions.menu-open .card-menu-trigger");
    if (!trigger) return;
    // Escape closes the manual disclosure.
    ev.preventDefault();
    close();
    // Optional: restore focus to the disclosure trigger for keyboard users.
    // trigger.focus();
  });
  // Optional: dismiss an open menu when the pointer is pressed outside the form.
  // document.addEventListener("pointerdown", ev => {
  //   if (!root.contains(ev.target)) close();
  // });
};
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- deep_school_groups_tests {{{ -->{% endraw %}
{% capture deep_school_groups_tests -%}
export default async ({ page, expect, root, readField, writeField }) => {
    await expect(root).toBeVisible();
    await writeField('/', {
        name: 'Springfield Elementary',
        level: 'Primary',
        year: '2025/2026',
        groups: [
            {name: 'Class A', tutor: 'Mr. Smith', students: [
                {name: 'Lisa Simpson', grades: {math: [{grade: 9.5}, {grade: 8.0}], literature: [{grade: 7.3}], science: [{grade: 8.8}]}},
                {name: 'Bart Simpson', grades: {math: [{grade: 4.0}], literature: [{grade: 5.5}], science: [{grade: 3.0}]}},
            ]},
            {name: 'Class B', tutor: 'Ms. Johnson', students: [
                {name: 'Milhouse Van Houten', grades: {math: [{grade: 6.0}], literature: [{grade: 7.0}], science: [{grade: 6.5}]}},
            ]},
        ],
    });

    const before = await readField('/');
    expect(before.groups[0].students[1].grades.math[0].grade).toBe(4);
    const groupDetails = root.locator('.group-card details').first();
    expect(await groupDetails.locator(':scope > summary').evaluate(summary =>
        getComputedStyle(summary, '::before').content
    )).toBe('"▸"');
    await groupDetails.evaluate(details => { details.open = true; });
    const studentDetails = root.locator('.students details').first();
    expect(await studentDetails.locator(':scope > summary').evaluate(summary =>
        getComputedStyle(summary, '::before').content
    )).toBe('"▸"');
    const studentLists = root.locator('.students > ul[data-smark]');
    const bart = studentLists.nth(0).locator(':scope > li').nth(1);
    await bart.getByRole('button', { name: 'Student actions' }).click();
    await bart.locator('[data-card-menu]').getByRole('button', { name: /Go Next/ }).click();

    let after = await readField('/');
    expect(after.groups[0].students.map(item => item.name)).toEqual(['Lisa Simpson']);
    expect(after.groups[1].students.map(item => item.name)).toEqual(['Milhouse Van Houten', 'Bart Simpson']);
    expect(after.groups[1].students[1].grades.math[0].grade).toBe(4);

    const groups = root.locator('.school-groups > ul[data-smark]');
    const firstGroup = groups.locator('li').first();
    await firstGroup.getByRole('button', { name: 'Group actions' }).click();
    await firstGroup.locator('[data-card-menu]').getByRole('button', { name: /Move Down/ }).click();
    after = await readField('/');
    expect(after.groups.map(group => group.name)).toEqual(['Class B', 'Class A']);
    expect(after.groups[0].students[1].grades.math[0].grade).toBe(4);
};
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% include components/sampletabs_tpl.md
    formId="deep_school_groups"
    showcase_order=4
    title="Manage school groups, students, and grades"
    htmlSource=deep_school_groups_html
    cssSource=deep_school_groups_css
    jsSource=deep_school_groups_js
    notes=deep_school_groups_notes
    demoValue=deep_school_groups_demoValue
    showEditor=true
    selected="preview"
    tests=deep_school_groups_tests
    minHeight=45
%}

For more information on using the List component and its available methods,
please refer to the [API Reference](#api-reference).


API Reference
-------------

### Options

#### value

Sets the initial default items for the list. These defaults are restored when `reset()` is called and are updated by `import()` (unless `set_default: false` is passed).

  * **Type:** Array
  * **Default value:** `[]`

> See: [Setting defaults via `value`]({{ "/guides/data_import_and_export" | relative_url }}#setting-defaults-via-value) for details on how defaults work.

#### min_items

Establishes the minimum number of items allowed.

  * **Type:** Number
  * **Default value:** 1
  * **Minimum value:** 0


#### max_items

Establishes the maximum number of items allowed.

  * **Type:** Number
  * **Default value:** Infinity
  * **Minimum value:** `min_items`

{: .info }
> Trigger buttons targeting the list (e.g. `addItem` / `removeItem`) are
> **automatically disabled** when the list reaches its `min_items` or
> `max_items` boundary — the add button greys out at `max_items`, the
> remove button greys out at `min_items`. This is handled by SmarkForm
> with no additional code required.

#### sortable

Controls whether the list can be user-sorted by dragging and dropping list
items. It also enables the `next` and `previous` actions at `depth:0`.

  * **Type:** Boolean
  * **Default value:** false

When `sortable` is `true` without setting
[`moving_depth`](#moving_depth-cross-list-drag-scope), only same-list
reordering is allowed. Cross-list movement requires the source and destination
lists to permit the move through `moving_depth`.

Sorting relies on the browser's native HTML drag-and-drop API.  Each list item
becomes a drag source (or exposes drag handles — see below), and the list
container is the drop target.

Same-list reordering also preserves the open/closed state of native `<details>`
disclosures inside the moved item.

**Drag handles**

SmarkForm chooses drag handles per list item:

- Any *SmarkForm label component* (an element rendered with `data-smark` and
  resolved as type `label`, including `<label>`, `<legend>`, or another tag
  explicitly typed as `label`) is automatically a handle.
- Any element inside an item with the `drag-handle` role is also a handle. Set
  it with `data-smark-role="drag-handle"` or the `role` property in `data-smark`
  JSON. Role-only annotations do not make ordinary elements into components.
- When one or more handles are present, the item root remains the native drag
  source, but a drag can start only from one of those handles. SmarkForm marks
  label handles with `data-smark-label`. Use the `data-smark-role` shorthand or
  a class to style an explicit handle.

{: .warning}
> **Upgrade from 0.26.0:** `data-sf-drag-handle` is no longer recognized in
> SmarkForm 0.27.0. Replace it with `data-smark-role="drag-handle"` or
> `data-smark='{"role":"drag-handle"}'`. This is distinct from the standard
> HTML `role` attribute.

If an item has no label or explicit `drag-handle` role inside it, SmarkForm
falls back to the original behaviour: the entire item root is a drag handle
(backward compatible). Interactive fields and controls remain excluded as
drag-start targets.

Direct children of a list are exclusively list templates, so `drag-handle` is
not a valid role on those children. Put an explicit handle inside the item
template; otherwise the item root is the fallback. See the
[SmarkForm Roles guide]({{ "/guides/roles" | relative_url }}) for role discovery
and the other supported role contexts.

**Interactive drag handles**

Mark an interactive control itself with `data-smark-role="drag-handle"` when
that control also serves as the drag affordance—for example, a native menu
button. The marked control itself can start a drag, including when it is also a
SmarkForm label handle. The role does not change the control's semantics or its
click and keyboard behavior when the user is not dragging. SmarkForm still
blocks interactive descendants inside a marked wrapper, such as an input inside
a drag region. `drag-handle` roles belong inside the item; the item root is
otherwise the fallback drag surface.

```html
<button type="button" data-smark-role="drag-handle" aria-label="Task actions">☰</button>
```

{: .hint}
> **Recommended layout for sortable lists with inputs:** Add a `<label
> data-smark>` (or another label component) inside each list item as a drag
> handle.  A small icon — emoji, an inner `<span>`, or an `<img>` — makes an
> effective visual affordance without requiring extra markup.
>
> ```html
> <li>
>   <label data-smark title="Drag to reorder">☰</label>
>   <input data-smark name="value" placeholder="…">
>   <button data-smark-action="removeItem">✕</button>
> </li>
> ```
>
> SmarkForm label components are **non-selectable by default** (`user-select:
> none`), which is exactly the right behaviour for a drag handle.  If you need
> selectable label text separately, add a second label component dedicated to
> the handle.

{: .hint}
> **Scalar-only list items with no labels** (i.e. items that consist of a
> single input field and nothing else) fall back to the whole-item-draggable
> mode.  The most advisable way to lay out single-field sortable lists is to
> use the *singleton* pattern, which wraps the field in a richer item template
> that can include a label handle.

{: .hint}
> Native HTML drag-and-drop support varies across touch browsers and devices.
> Test target platforms if touch reordering is required.
>
> A polyfill can emulate the interaction; one option is the
> [DragDropTouch library](https://github.com/drag-drop-touch-js/dragdroptouch).
> The [Showcase Kanban]({{ "/showcase_examples/showcase" | relative_url }}#project-kanban-board)
> demonstrates loading it in an isolated preview iframe and warming its cache
> with a page-scoped `modulepreload` hint.


#### moving_depth (Cross-List Movement scope) {#moving_depth-cross-list-drag-scope}

Controls cross-list drag-and-drop and the `next` / `previous` actions by
enforcing a maximum *sibling distance* between source and destination lists.

  * **Type:** Number \| true \| false
  * **Default value:** 0 (disabled)

When `moving_depth` is set to a positive number or `true` on a list, its items
become draggable even if `sortable` is `false`. However, same-list reordering
and the depth-zero `next` / `previous` actions are only allowed when `sortable`
is enabled.

**Sibling distance** is the number of nesting levels from the first divergent
list-item ancestor between two lists.  For example, in a `departments →
employees` nested structure, two employees from different departments have a
sibling distance of 2 (department item → employees → employee).  Items within
the same employees list have distance 0.

A cross-list move is only allowed when the sibling distance between the source
and destination list is **less than or equal to** `moving_depth` on **both**
lists.  A value of `true` grants unlimited reach.
Cross-list movement also preserves the source's `min_items` and is refused when
the destination has reached `max_items`.

The `next` and `previous` actions provide a keyboard-friendly alternative to
dragging. Their positive `depth` option limits which candidate lists they can
reach; each activation moves to only the next eligible list in rendered order,
and appends the item there. A candidate must also accept the move under its own
`moving_depth` and `max_items` settings. The actions are disabled when no
eligible candidate remains in that direction.
For candidate sequencing, distinct lists using the same mixin template count as
one keyboard step, matching the existing same-template drag compatibility rule.

{: .info}
> **Sortable vs moving_depth**
>
> | `sortable` | `moving_depth` | Behaviour |
> |---|---|---|
> | `false` (default) | `0` (default) | Static list — no drag at all |
> | `true` | `0` (default) | Same-list drag and depth-zero action reorder only |
> | `false` | `1+` or `true` | Items draggable; same-list drops ignored; cross-list allowed up to distance limit |
> | `true` | `1+` or `true` | Same-list reorder AND cross-list up to distance limit |

**Programmatic moves**

You can still trigger a cross-list move programmatically via `move()` by
passing a `target_list` option pointing to the destination list instance.  The
same distance, source-minimum, and destination-capacity guards apply:

```js
await sourceList.move({
    from: srcItem,          // component to move
    to: dstItem,            // component in the target list (position reference)
    target_list: destList,   // the destination list instance
    position: "before",     // or "after" (default)
});
```

**Example — Cross-list drag between nested lists:**

In this example, the outer `departments` list has `sortable:true` (same-level
reorder), while each inner `employees` list has `sortable:true` and
`moving_depth:2`. Use each row's actions menu to reorder departments or
employees by keyboard, and to move employees between departments. The sibling
distance between employee lists is 2 (department item → employees → employee).

{% raw %} <!-- capture cross_list_drag_example {{{ --> {% endraw %}
{% capture cross_list_drag_example -%}
<div id="myForm$$">
  <div class="cdd">
    <ul data-smark='{"type":"list","name":"departments","sortable":true,"min_items":1}'>
      <li>
        <div class="cdd-dept">
          <div class="cdd-dept-head">
            <span data-smark-action="position">N</span>
            <input name='name' placeholder='Dept. name' type='text' data-smark/>
            <div class="card-actions">
              <button type="button" class="card-menu-trigger" data-smark-role="drag-handle" aria-expanded="false" title="Department actions" aria-label="Department actions">☰</button>
              <div class="card-menu" data-card-menu role="group" aria-label="Department actions">
                <button type="button" data-smark='{"action":"previous","depth":0,"hotkey":","}' title="Move up one department"><span aria-hidden="true">↑</span> Move Up</button>
                <button type="button" data-smark='{"action":"next","depth":0,"hotkey":"."}' title="Move down one department"><span aria-hidden="true">↓</span> Move Down</button>
                <button type="button" data-smark='{"action":"removeItem","hotkey":"-"}' title="Remove department"><span aria-hidden="true">➖</span> Remove Department</button>
              </div>
            </div>
          </div>
          <div class="cdd-employees">
            <ul data-smark='{"type":"list","name":"employees","sortable":true,"moving_depth":2,"min_items":0}'>
              <li data-smark-role="empty_list" class="cdd-empty">No employees yet</li>
              <li>
                <input name='value' placeholder='Employee name' type='text' data-smark>
                <div class="card-actions">
                  <button type="button" class="card-menu-trigger" data-smark-role="drag-handle" aria-expanded="false" title="Employee actions" aria-label="Employee actions">☰</button>
                  <div class="card-menu" data-card-menu role="group" aria-label="Employee actions">
                    <button type="button" data-smark='{"action":"next","depth":2,"hotkey":"]"}' title="Move to the next department"><span aria-hidden="true">→</span> Go Next</button>
                    <button type="button" data-smark='{"action":"previous","depth":2,"hotkey":"["}' title="Move to the previous department"><span aria-hidden="true">←</span> Go Previous</button>
                    <button type="button" data-smark='{"action":"previous","depth":0,"hotkey":","}' title="Move up one employee"><span aria-hidden="true">↑</span> Move Up</button>
                    <button type="button" data-smark='{"action":"next","depth":0,"hotkey":"."}' title="Move down one employee"><span aria-hidden="true">↓</span> Move Down</button>
                    <button type="button" data-smark='{"action":"removeItem","hotkey":"-"}' title="Remove employee"><span aria-hidden="true">➖</span> Remove Employee</button>
                  </div>
                </div>
              </li>
            </ul>
            <button data-smark='{"action":"addItem","context":"employees"}' title='Add employee'>➕ Add Employee</button>
          </div>
        </div>
      </li>
    </ul>
    <button data-smark='{"action":"addItem","context":"departments"}' title='Add department'>➕ Add Department</button>
  </div>
</div>{%
endcapture %}
{% raw %} <!-- }}} --> {% endraw %}

{% raw %} <!-- capture cross_list_drag_css {{{ --> {% endraw %}
{% capture cross_list_drag_css -%}
{{""}}#myForm$$ .cdd { max-width: 500px; font-size: 0.95em; }
{{""}}#myForm$$ .cdd ul { list-style: none; padding: 0; margin: 0; }
{{""}}#myForm$$ .cdd-dept {
    border: 1px solid #ddd; border-radius: 6px;
    margin: 0.4em 0; padding: 0;
    background: rgba(165, 165, 165, .25);
}
{{""}}#myForm$$ .cdd-dept-head {
    display: flex; align-items: center; gap: 0.4em;
    padding: 0.35em 0.5em;
    border-bottom: 1px solid #eee;
    background: rgba(168, 168, 168, .25); border-radius: 6px 6px 0 0;
}
{{""}}#myForm$$ .cdd-dept-head input[type="text"] {
    flex: 1; padding: 0.25em 0.4em;
    border: 1px solid #ccc; border-radius: 4px;
}
{{""}}#myForm$$ .cdd-employees {
    padding: 0.4em 0.5em 0.3em 1.8em;
    display: flex; flex-direction: column; gap: 0.25em;
}
{{""}}#myForm$$ .cdd-employees ul li {
    display: flex; align-items: center; gap: 0.4em; padding: 0.1em 0;
}
{{""}}#myForm$$ .cdd-employees ul li input[type="text"] {
    flex: 1; padding: 0.2em 0.4em;
    border: 1px solid #ccc; border-radius: 4px;
}
{{""}}#myForm$$ .cdd-employees ul li.cdd-empty { display: block; font-style: italic; color: #aaa; padding: 0.3em 0; }
{{""}}#myForm$$ .cdd button {
    padding: 0.15em 0.6em; border: 1px solid #ccc; border-radius: 4px;
    background: #fff; cursor: pointer; line-height: 1.5;
}
{{""}}#myForm$$ .cdd button:disabled { opacity: 0.4; }
{{""}}#myForm$$ .card-actions { position: relative; display: flex; flex-shrink: 0; }
{{""}}#myForm$$ .card-menu-trigger { padding: 0 .4em; }
{{""}}#myForm$$ .card-menu {
{{""}}  display: none; position: absolute; top: 100%; right: 0; z-index: 10;
{{""}}  min-width: 13em; padding: .25em; background: Canvas; color: CanvasText;
{{""}}  border: 1px solid ButtonBorder; border-radius: 4px;
{{""}}  box-shadow: 0 2px 8px rgba(0,0,0,.2);
{{""}}}
{{""}}#myForm$$ .card-actions.menu-open .card-menu,
{{""}}#myForm$$ .card-actions:has([data-hotkey]) .card-menu { display: block; }
{{""}}#myForm$$ .card-menu button {
{{""}}  display: block; width: 100%; text-align: left; border: 0;
{{""}}  background: transparent; padding: .35em .5em;
{{""}}}
{{""}}#myForm$$ .card-menu button:disabled { opacity: .45; }
{{""}}#myForm$$ .card-menu-trigger[data-smark-role="drag-handle"] { cursor: grab; }
{{""}}#myForm$$ .cdd input,
{{""}}#myForm$$ .cdd button { cursor: auto; }
button[data-hotkey]::after {
    position: absolute;
    top: .75em;
    left: 0;
    padding: 1px 4px;
    border-radius: 3px;
    background: #333;
    color: #fff;
    content: "Ctrl+" attr(data-hotkey);
    font-size: .7em;
    white-space: nowrap;
}
button { position: relative; }{%
endcapture %}
{% raw %} <!-- }}} --> {% endraw %}

{% raw %} <!-- capture cross_list_drag_demoValue {{{ --> {% endraw %}
{% capture cross_list_drag_demoValue -%}
{
    "departments": [
        {
            "name": "Engineering",
            "employees": [
                {"value": "Alice Johnson"},
                {"value": "Bob Smith"}
            ]
        },
        {
            "name": "Design",
            "employees": [
                {"value": "Carol White"},
                {"value": "Dave Brown"}
            ]
        },
        {
            "name": "Marketing",
            "employees": []
        }
    ]
}
{%- endcapture %}
{% raw %} <!-- }}} --> {% endraw %}

{% raw %} <!-- capture cross_list_drag_js {{{ --> {% endraw %}
{% capture cross_list_drag_js -%}
/* SmarkForm owns the actions/hotkeys; this only toggles the disclosure. */
{
  const root = myForm.targetNode;

  // Keep the trigger's ARIA state and menu Tab stops in sync with Ctrl hints.
  const sync = () => {
    for (const actions of root.querySelectorAll(".card-actions")) {
      const expanded = (
        actions.classList.contains("menu-open")
        || !! actions.querySelector("[data-hotkey]")
      );
      actions.querySelector(".card-menu-trigger")
        ?.setAttribute("aria-expanded", String(expanded));
      for (const action of actions.querySelectorAll(".card-menu button[data-smark]")) {
        action.tabIndex = expanded ? 0 : -1;
      };
    };
  };
  const close = () => {
    // Close only manually opened groups; Ctrl can reveal them again.
    root.querySelectorAll(".card-actions.menu-open")
      .forEach(actions => actions.classList.remove("menu-open"));
    sync();
  };
  root.addEventListener("click", ev => {
    const trigger = ev.target.closest?.(".card-menu-trigger");
    if (trigger && root.contains(trigger)) {
      const actions = trigger.parentElement;
      const opening = actions.classList.toggle("menu-open");
      if (opening) root.querySelectorAll(".card-actions.menu-open")
        .forEach(other => { if (other !== actions) other.classList.remove("menu-open"); });
      sync();
      return;
    };
    if (! ev.target.closest?.(".card-actions.menu-open")) close();
  });
  for (const eventName of ["keydown", "keyup", "focusin", "focusout"]) {
    root.addEventListener(eventName, sync);
  };
  root.addEventListener("keydown", ev => {
    if (ev.key !== "Escape") return;
    const trigger = root.querySelector(".card-actions.menu-open .card-menu-trigger");
    if (!trigger) return;
    // Escape closes the manual disclosure.
    ev.preventDefault();
    close();
    // Optional: restore focus to the disclosure trigger for keyboard users.
    // trigger.focus();
  });
  // Optional: dismiss an open menu when the pointer is pressed outside the form.
  // document.addEventListener("pointerdown", ev => {
  //   if (!root.contains(ev.target)) close();
  // });
};
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %} <!-- capture cross_list_drag_notes {{{ --> {% endraw %}
{% capture cross_list_drag_notes -%}
👉 **Move by keyboard or drag.** Department menus reorder departments; employee
menus reorder employees or move them to the next/previous department. The <kbd>☰</kbd>
button is also the drag handle; on touch, press and hold before moving. Cross-list
actions step one destination at a time and append the employee.

👉 **Hotkeys.** Hold <code>Ctrl</code> to reveal the available actions. Use
<kbd>Ctrl</kbd>+<kbd>]</kbd> / <kbd>Ctrl</kbd>+<kbd>[</kbd> to move between
departments, <kbd>Ctrl</kbd>+<kbd>.</kbd> / <kbd>Ctrl</kbd>+<kbd>,</kbd> to
reorder, and <kbd>Ctrl</kbd>+<kbd>-</kbd> to remove.

Enable **Edit** mode and uncomment the marked optional blocks to see a fuller
production-style version (outside-click dismissal and focus return on Escape).

{: .hint}
> Touch devices may need a drag-and-drop polyfill such as
> [DragDropTouch](https://github.com/drag-drop-touch-js/dragdroptouch). See it
> in action in the [Showcase Kanban]({{ "/showcase_examples/showcase" | relative_url }}#project-kanban-board).
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %} <!-- capture cross_list_drag_tests {{{ --> {% endraw %}
{% capture cross_list_drag_tests -%}
export default async ({ page, expect, id, root, readField, writeField }) => {
    await expect(root).toBeVisible();

    // Import demo data to have a known starting state
    await page.evaluate(async () => {
        await myForm.import({
            departments: [
                {name: "Engineering", employees: [{value: "Alice Johnson"}, {value: "Bob Smith"}]},
                {name: "Design",      employees: [{value: "Carol White"},  {value: "Dave Brown"}]},
                {name: "Marketing",   employees: []},
            ],
        });
    });

    const employeeLists = root.locator('.cdd-employees > ul[data-smark]');
    const alice = employeeLists.nth(0).locator(':scope > li').first();
    await alice.getByRole('button', { name: 'Employee actions' }).click();
    await alice.locator('[data-card-menu]').getByRole('button', { name: /Go Next/ }).click();
    expect(await readField('departments')).toEqual([
        {name: 'Engineering', employees: [{value: 'Bob Smith'}]},
        {name: 'Design', employees: [{value: 'Carol White'}, {value: 'Dave Brown'}, {value: 'Alice Johnson'}]},
        {name: 'Marketing', employees: []},
    ]);

    // A second activation advances one more list and again appends the employee.
    const designAlice = employeeLists.nth(1).locator(':scope > li').nth(2);
    await designAlice.getByRole('button', { name: 'Employee actions' }).click();
    await designAlice.locator('[data-card-menu]').getByRole('button', { name: /Go Next/ }).click();
    expect(await readField('departments')).toEqual([
        {name: 'Engineering', employees: [{value: 'Bob Smith'}]},
        {name: 'Design', employees: [{value: 'Carol White'}, {value: 'Dave Brown'}]},
        {name: 'Marketing', employees: [{value: 'Alice Johnson'}]},
    ]);

    const marketingAlice = employeeLists.nth(2).locator(':scope > li').first();
    await marketingAlice.getByRole('button', { name: 'Employee actions' }).click();
    await marketingAlice.locator('[data-card-menu]').getByRole('button', { name: /Go Previous/ }).click();
    const designAliceAgain = employeeLists.nth(1).locator(':scope > li').nth(2);
    await designAliceAgain.getByRole('button', { name: 'Employee actions' }).click();
    await designAliceAgain.locator('[data-card-menu]').getByRole('button', { name: /Go Previous/ }).click();
    expect(await readField('departments')).toEqual([
        {name: 'Engineering', employees: [{value: 'Bob Smith'}, {value: 'Alice Johnson'}]},
        {name: 'Design', employees: [{value: 'Carol White'}, {value: 'Dave Brown'}]},
        {name: 'Marketing', employees: []},
    ]);
    expect((await readField('departments'))[0].employees[1].value).toBe('Alice Johnson');

    const departments = root.locator('.cdd > ul[data-smark]');
    const engineering = departments.locator(':scope > li').first();
    await engineering.getByRole('button', { name: 'Department actions' }).click();
    await engineering.locator('[data-card-menu]').getByRole('button', { name: /Move Down/ }).click();
    expect((await readField('departments')).map(department => department.name)).toEqual([
        'Design', 'Engineering', 'Marketing',
    ]);
};
{%- endcapture %}
{% raw %} <!-- }}} --> {% endraw %}

{% include components/sampletabs_tpl.md
    formId="cross_list_drag"
    htmlSource=cross_list_drag_example
    minHeight=60
    cssSource=cross_list_drag_css
    jsSource=cross_list_drag_js
    notes=cross_list_drag_notes
    demoValue=cross_list_drag_demoValue
    showEditor=true
    tests=cross_list_drag_tests
%}


#### export_empties

Controls whether unfilled list items should be exported or not. This allows for
neater arrays when the user adds more items to the list than are used.

  * **Type:** Boolean
  * **Default value:** false

When `false`, the list asks each item type whether it is empty before exporting
it. The generic `input` type currently treats checkboxes as empty even when
checked, so a checkbox-only row may be omitted; see the
[Input reference]({{ "/component_reference/input" | relative_url }}). No focused
automated test currently covers checked checkboxes in this path.


#### of

Specify a field type for list items. Handy to avoid specifying a whole
*data-smark* attribute in the template to just specify the field type when
needed.

  * **Type:** string
  * **Default value:** undefined

For file-like item types (`file`, `image`, `video`, `audio`), `addItem()` can
open a batch picker and operating-system file drops append new rows. A drop on
an existing media row does not replace that row's value. Set list-level
`file_drop:false` to disable drop-to-append. See the linked media references
for type-specific filtering and acquisition behavior.


### Actions

{{ site.data.definitions.actions.intro }}

The `list` component type supports the following actions:

For full action context/target resolution, see the
[Trigger reference]({{ "/component_reference/trigger" | relative_url }}) and
[Form Traversing]({{ "/guides/form_traversing" | relative_url }}).


#### (Async) export (Action)

##### Options (export)

  * **action:** (= "export")
  * {{ site.data.definitions.actions.options.origin }}
  * {{ site.data.definitions.actions.options.context }}
  * {{ site.data.definitions.actions.options.target_export }}


#### (Async) import (Action)

##### Options (import)

  * **action:** (= "import")
  * {{ site.data.definitions.actions.options.origin }}
  * {{ site.data.definitions.actions.options.context }}
  * {{ site.data.definitions.actions.options.target_import }}
  * **data:** (array / any¹)
  * **focus:** (boolean, default true)
  * **set_default:** (boolean, default `true`) — When `true` (the default), the imported data becomes the new default restored by `reset()`. Pass `false` to import data without changing the reset target.


{: .hint}
> ¹) If non array value is provided as *data*, then it is automatically wrapped
> as such as a failback.

#### (Async) clear (Action)

`clear` imports the empty array without changing the list's stored default. It
removes rows above `min_items`. Any rows retained to satisfy the minimum are
reset to their own defaults. With `min_items:0`, the list becomes empty.

**Example use case:** A "Clear All" button that removes all items from the list.

##### Options (clear)

  * **action:** (= "clear")
  * {{ site.data.definitions.actions.options.origin }}
  * {{ site.data.definitions.actions.options.context }}


#### (Async) reset (Action)

Reverts the list to its default structure. The default is initially set by the
`value` option and is updated by `import()` with `set_default:true` (the
default). If the default contains fewer rows than `min_items`, the remaining
minimum rows are reset to their own defaults.

**Example use case:** A "Reset" button that restores the list to its last loaded state.

##### Options (reset)

  * **action:** (= "reset")
  * {{ site.data.definitions.actions.options.origin }}
  * {{ site.data.definitions.actions.options.context }}


#### (Async) addItem (Action)

##### Options (addItem)

  * **action:** (= "addItem")
  * {{ site.data.definitions.actions.options.origin }}
  * {{ site.data.definitions.actions.options.context }}
  * **target:** Path to the item used as the insertion reference. It resolves
    from the effective context; if omitted, the new item is appended.
  * **position:** (= "after" (default) / "before") Determines where the new item will be inserted in relation to the target.
  * **source:** (Path★  (absolute or relative **to the newly created item**).
    If provided, the matched component value (result of its *export* action)
    will be imported to the new item.
  * **silent:** (boolean) Suppresses `BeforeAction_addItem` / `AfterAction_addItem`;
    for `addItem`, it also skips automatic `<details>` opening and focus on the
    new item.
  * **autoscroll:** (= "elegant" / "self" / "parent" / *falsy*). A falsy
    value disables extra list-controlled scrolling; it does not prevent the
    browser's normal scroll when a newly focused field is outside the visible
    area. Use `silent:true` to skip automatic focus too.
  * **failback:** (= "none" / "throw" (default)) Avoid emitting the "LIST_MAX_ITEMS_REACHED" event when the maximum number of items is reached.

#### (Async) removeItem (Action)



##### Options (removeItem)

  * **action:** (= "removeItem")
  * {{ site.data.definitions.actions.options.origin }}
  * {{ site.data.definitions.actions.options.context }}
  * **target:** Path to the item to remove, resolved from the effective context.
    If omitted, the last item is removed.
  * **autoscroll:**  (= "elegant" / "self" / "parent" / *falsy*)
  * **preserve_non_empty:** (boolean)
  * **failback:** (= "none" / "clear" / "throw" )


#### (Async) next (Action)

Moves the selected item one step forward. With the default `depth:0`, it moves
the item down one position in the same list. A positive depth moves it to the
next eligible candidate list in rendered order and appends it to that list. It
does not wrap at the end of a list or candidate sequence.

The selected item is inferred when the trigger is inside that item. A trigger
outside an item must specify `target` to identify the item to move.

##### Options (next)

  * **action:** (= "next")
  * {{ site.data.definitions.actions.options.origin }}
  * {{ site.data.definitions.actions.options.context }}
  * **target:** The item to move; normally inferred from a trigger inside that
    item.
  * **depth:** (finite non-negative number, default `0`; numeric strings are
    accepted). Invalid values do not enable movement. At `0`, requires
    `sortable:true` and is disabled for the last item. Above `0`, the value must
    not exceed the source list's `moving_depth`; the source must also remain at
    or above `min_items`. The action chooses the next destination whose sibling
    distance is no greater than `depth`, whose `moving_depth` permits the move,
    and whose `max_items` has room. Ineligible candidates are skipped.
  * **focus:** (boolean, default `true` when triggered); set `false` to leave
    focus where it is.


#### (Async) previous (Action)

Moves the selected item one step backward. With the default `depth:0`, it moves
the item up one position in the same list. A positive depth moves it to the
previous eligible candidate list in rendered order and appends it to that list.

The selected item is inferred when the trigger is inside that item. A trigger
outside an item must specify `target` to identify the item to move.

##### Options (previous)

  * **action:** (= "previous")
  * {{ site.data.definitions.actions.options.origin }}
  * {{ site.data.definitions.actions.options.context }}
  * **target:** The item to move; normally inferred from a trigger inside that
    item.
  * **depth:** (finite non-negative number, default `0`; numeric strings are
    accepted). Invalid values do not enable movement. At `0`, requires
    `sortable:true` and is disabled for the first item. Above `0`, the value
    must not exceed the source list's `moving_depth`; the source must also remain
    at or above `min_items`. The action chooses the previous destination whose
    sibling distance is no greater than `depth`, whose `moving_depth` permits
    the move, and whose `max_items` has room. Ineligible candidates are skipped.
  * **focus:** (boolean, default `true` when triggered); set `false` to leave
    focus where it is.


#### count (Action)

##### Options (count)

  * **action:**: (= "count")
  * **delta:**: (default 0)


#### position (Action)

##### Options (position)

  * **action:**: (= "position")
  * **offset:**: (default 1)
