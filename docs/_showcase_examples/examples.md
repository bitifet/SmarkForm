---
title: "Examples"
layout: chapter
description: "Explore complete, realistic SmarkForm applications in editable, playable examples."
permalink: "/showcase_examples/examples"
nav_order: 3
preload_dragdroptouch: true
redirect_from:
  - "/resources/examples"
---

{% include links.md %}
{% include components/sampletabs_ctrl.md %}

# {{ page.title }}

The [Showcase]({{ "/showcase_examples/showcase" | relative_url }}) gives a
curated tour of SmarkForm features. This page continues that tour with fuller,
more realistic applications: examples can be larger and more detailed than the
small snippets used to teach one concept. Each sampletab lets you run the form,
edit its source, and inspect or change its JSON data.

## Project Kanban

This sprint board treats tasks as complete work records rather than title-only
cards. Expand a task to edit its description, priority, assignee, due date,
tags, checklist, activity history, and file attachments. The columns use
different status colors, and task numbers update when you reorder or move a
card.

{% raw %}<!-- examples_kanban_html {{{ -->{% endraw %}
{% capture examples_kanban_html -%}
<div id="myForm$$">
  <div class="project-app" data-smark='{"type":"form","name":"project"}'>
    <header class="project-header">
      <div>
        <p class="project-eyebrow">NORTHSTAR · PLATFORM TEAM</p>
        <h2>Release 1.0.0</h2>
        <p>November 24 – December 11 · A focused push to ship the first stable release.</p>
      </div>
      <div class="sprint-status"><span class="status-dot"></span> Sprint 14 · 9 days left</div>
    </header>

    <div class="kanban-board" role="region" aria-label="Release 1.0.0 task board" tabindex="0">
      <section class="kanban-column column-todo" aria-label="To do">
        <header class="column-heading">
          <div><span class="column-indicator"></span><h3>To do</h3></div>
          <p>Queued for the sprint</p>
        </header>
        <div data-smark='{"type":"#projectTaskColumn","name":"todo"}'></div>
      </section>

      <section class="kanban-column column-progress" aria-label="In progress">
        <header class="column-heading">
          <div><span class="column-indicator"></span><h3>In progress</h3></div>
          <p>Actively being worked</p>
        </header>
        <div data-smark='{"type":"#projectTaskColumn","name":"progress"}'></div>
      </section>

      <section class="kanban-column column-done" aria-label="Done">
        <header class="column-heading">
          <div><span class="column-indicator"></span><h3>Done</h3></div>
          <p>Completed this sprint</p>
        </header>
        <div data-smark='{"type":"#projectTaskColumn","name":"done"}'></div>
      </section>
    </div>

    <p class="board-footnote">Hover or focus a card to reveal its ☰ handle for dragging and actions · use arrows to move between columns · expand a card for its full record.</p>
  </div>
</div>

<template id="projectTaskColumn">
  <div class="task-list" data-smark='{"type":"list","role":"jump-boundary","of":"form","sortable":true,"moving_depth":1,"min_items":0,"max_items":12}'>
    <div class="task-list-toolbar" data-smark='{"role":"header"}'>
      <span><strong data-smark-action="count"></strong> tasks</span>
      <button type="button" data-smark='{"action":"addItem","hotkey":"+"}'>＋ Add task</button>
    </div>
    <article class="task-card" data-smark='{"type":"form","role":"item"}'>
      <details class="task-fold">
        <summary class="task-summary">
          <span class="task-position" data-smark-action="position"></span>
          <input data-smark name="title" type="text" placeholder="Untitled task" aria-label="Task title">
          <div class="card-actions">
            <button type="button" class="card-menu-trigger" data-smark-role="drag-handle" aria-expanded="false" aria-label="Task actions" title="Task actions">☰</button>
            <div class="card-menu" data-card-menu role="group" aria-label="Task actions">
              <button type="button" data-smark='{"action":"addItem","hotkey":"+"}' title="Add a task after this one"><span aria-hidden="true">＋</span> Add After</button>
              <button type="button" data-smark='{"action":"previous","depth":0,"hotkey":","}' title="Move task up"><span aria-hidden="true">↑</span> Move Up</button>
              <button type="button" data-smark='{"action":"next","depth":0,"hotkey":"."}' title="Move task down"><span aria-hidden="true">↓</span> Move Down</button>
              <button type="button" data-smark='{"action":"previous","depth":1,"hotkey":"["}' title="Move to previous column"><span aria-hidden="true">←</span> Previous Column</button>
              <button type="button" data-smark='{"action":"next","depth":1,"hotkey":"]"}' title="Move to next column"><span aria-hidden="true">→</span> Next Column</button>
              <button type="button" data-smark='{"action":"removeItem","hotkey":"-"}' title="Remove task"><span aria-hidden="true">×</span> Remove Task</button>
            </div>
          </div>
        </summary>
        <div class="task-details">
          <label class="task-description">Description
            <textarea data-smark name="description" rows="2" placeholder="What needs to happen, and why?"></textarea>
          </label>

          <div class="task-fields">
            <label>Priority
              <select data-smark name="priority">
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>
            <label>Assignee
              <select data-smark name="assignee">
                <option value="Maya Chen">Maya Chen</option>
                <option value="Nico Alvarez">Nico Alvarez</option>
                <option value="Sam Okafor">Sam Okafor</option>
                <option value="Iris Patel">Iris Patel</option>
              </select>
            </label>
            <label>Due date<input data-smark name="due_date" type="date"></label>
          </div>

          <section class="task-section">
            <div class="section-heading"><h4>Tags</h4><span class="section-hint">Keep related work discoverable</span></div>
            <ul class="tag-list" data-smark='{"type":"list","name":"tags","of":"input","min_items":0,"max_items":6}'>
              <li class="tag-item" data-smark-role="item">
                <input data-smark type="text" placeholder="tag">
                <button type="button" data-smark-action="removeItem" aria-label="Remove tag">✖️</button>
              </li>
              <li class="tags-empty" data-smark-role="empty_list">No tags</li>
            </ul>
            <div class="section-actions">
              <button type="button" data-smark='{"action":"addItem","context":"tags"}'>＋ Add tag</button>
            </div>
          </section>

          <section class="task-section">
            <div class="section-heading"><h4>Checklist</h4><span class="section-hint">Break the work into verifiable steps</span></div>
            <ul class="checklist" data-smark='{"type":"list","name":"checklist","of":"form","min_items":0,"max_items":8}'>
              <li class="checklist-item" data-smark='{"type":"form","role":"item"}'>
                <input data-smark name="done" type="checkbox" aria-label="Subtask complete">
                <input data-smark name="task" type="text" placeholder="Checklist item">
                <button type="button" data-smark-action="removeItem" aria-label="Remove checklist item">×</button>
              </li>
              <li class="checklist-empty" data-smark-role="empty_list">No checklist items yet</li>
            </ul>
            <div class="section-actions">
              <button type="button" data-smark='{"action":"addItem","context":"checklist"}'>＋ Checklist item</button>
            </div>
          </section>

          <section class="task-section">
            <div class="section-heading"><h4>Activity</h4><span class="section-hint">Recent comments and decisions</span></div>
            <div class="activity-scroll" role="region" aria-label="Task activity" tabindex="0">
              <div class="activity-list" data-smark='{"type":"list","name":"activity","of":"form","min_items":0,"max_items":20}'>
                <article class="activity-entry" data-smark='{"type":"form","role":"item"}'>
                  <div class="activity-meta">
                    <input data-smark name="author" type="text" readonly aria-label="Comment author">
                    <input data-smark name="date" type="date" readonly aria-label="Comment date">
                  </div>
                  <textarea data-smark name="message" rows="2" readonly aria-label="Activity comment"></textarea>
                </article>
                <div class="activity-empty" data-smark-role="empty_list">No activity yet</div>
              </div>
            </div>
            <div class="section-actions">
              <button type="button" data-smark='{"action":"addItem","context":"activity"}'>＋ Add update</button>
            </div>
          </section>

          <section class="task-section">
            <div class="section-heading"><h4>Attachments</h4><span class="section-hint">Specs, notes, and supporting files</span></div>
            <div class="attachments" data-smark='{"type":"list","name":"attachments","of":"file","accept":".txt,.md,.pdf","min_items":0,"max_items":4}'>
              <div class="attachment-item" data-smark='{"type":"file","role":"item"}'>
                <input data-smark type="file" accept=".txt,.md,.pdf" aria-label="Choose attachment">
              </div>
              <div class="attachments-empty" data-smark-role="empty_list">No files attached</div>
            </div>
            <div class="section-actions">
              <button type="button" data-smark='{"action":"addItem","context":"attachments"}'>＋ Attach files</button>
              <button type="button" data-smark='{"action":"removeItem","context":"attachments"}'>− Remove last</button>
            </div>
          </section>
        </div>
      </details>

    </article>
    <div class="task-list-empty" data-smark-role="empty_list">No tasks in this column. Add a card or move one here.</div>
  </div>
</template>
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_kanban_css {{{ -->{% endraw %}
{% capture examples_kanban_css -%}
{{""}}#myForm$$ {
{{""}}  --ink: #203044;
{{""}}  --muted: #5c6d7d;
{{""}}  --line: #d8e0e7;
{{""}}  --card: #fff;
{{""}}  box-sizing: border-box;
{{""}}  max-width: 90rem;
{{""}}  margin: 0 auto;
{{""}}  padding: 1rem;
{{""}}  color: var(--ink);
{{""}}  font: 1rem/1.45 system-ui, sans-serif;
{{""}}}
{{""}}#myForm$$ *,
{{""}}#myForm$$ *::before,
{{""}}#myForm$$ *::after { box-sizing: inherit; }

{{""}}/* Board frame and three status columns. */
{{""}}#myForm$$ .project-app {
{{""}}  padding: clamp(.8rem, 2.5vw, 1.5rem);
{{""}}  border: 1px solid var(--line);
{{""}}  border-radius: 1rem;
{{""}}  background: #f6f8fa;
{{""}}}
{{""}}#myForm$$ .project-header {
{{""}}  display: flex;
{{""}}  align-items: center;
{{""}}  justify-content: space-between;
{{""}}  gap: 1rem;
{{""}}  margin-bottom: 1.2rem;
{{""}}}
{{""}}#myForm$$ .project-header h2 { margin: .15rem 0; font-size: clamp(1.3rem, 2vw, 1.8rem); }
{{""}}#myForm$$ .project-header p { margin: 0; color: var(--muted); }
{{""}}#myForm$$ .project-eyebrow { color: #56687b; font-size: .7rem; font-weight: 800; letter-spacing: .13em; }
{{""}}#myForm$$ .sprint-status {
{{""}}  flex: 0 0 auto;
{{""}}  padding: .5rem .8rem;
{{""}}  border: 1px solid #ccd7df;
{{""}}  border-radius: 99px;
{{""}}  background: white;
{{""}}  color: #3b5063;
{{""}}  font-size: .8rem;
{{""}}  font-weight: 700;
{{""}}}
{{""}}#myForm$$ .status-dot {
{{""}}  display: inline-block;
{{""}}  width: .55rem;
{{""}}  height: .55rem;
{{""}}  margin-right: .35rem;
{{""}}  border-radius: 50%;
{{""}}  background: #2f855a;
{{""}}}
{{""}}#myForm$$ .kanban-board {
{{""}}  display: grid;
{{""}}  grid-template-columns: repeat(3, minmax(15rem, 1fr));
{{""}}  align-items: start;
{{""}}  gap: .65rem;
{{""}}  max-height: 38rem;
{{""}}  overflow: auto;
{{""}}  overscroll-behavior: contain;
{{""}}  padding: 1rem .5rem 12rem;
{{""}}}
{{""}}#myForm$$ .kanban-column {
{{""}}  --accent: #43556a;
{{""}}  --wash: #f4f6f8;
{{""}}  min-width: 0;
{{""}}  padding: .65rem;
{{""}}  border: 1px solid var(--line);
{{""}}  border-radius: .9rem;
{{""}}  background: linear-gradient(155deg, var(--wash), white 72%);
{{""}}}
{{""}}#myForm$$ .column-todo { --accent: #8a2c2c; --wash: #fff0ee; border-color: #e5b7b2; }
{{""}}#myForm$$ .column-progress { --accent: #78540b; --wash: #fff7df; border-color: #e5d39a; }
{{""}}#myForm$$ .column-done { --accent: #216343; --wash: #eaf7ef; border-color: #b5d8c2; }
{{""}}#myForm$$ .column-heading { padding: .35rem .25rem .7rem; color: var(--accent); }
{{""}}#myForm$$ .column-heading > div { display: flex; align-items: center; gap: .5rem; }
{{""}}#myForm$$ .column-heading h3 { margin: 0; font-size: 1rem; }
{{""}}#myForm$$ .column-heading p { margin: .15rem 0 0 1.15rem; color: var(--muted); font-size: .75rem; }
{{""}}#myForm$$ .column-indicator { width: .65rem; height: .65rem; border-radius: .2rem; background: var(--accent); }
{{""}}#myForm$$ .task-list { display: grid; gap: .6rem; }
{{""}}#myForm$$ .task-list-toolbar {
{{""}}  display: flex;
{{""}}  align-items: center;
{{""}}  justify-content: space-between;
{{""}}  gap: .4rem;
{{""}}  padding: .2rem .1rem .45rem;
{{""}}  color: var(--muted);
{{""}}  font-size: .8rem;
{{""}}}
{{""}}#myForm$$ .task-list-toolbar strong { color: var(--accent); }
{{""}}#myForm$$ button { font: inherit; }
{{""}}#myForm$$ .task-list-toolbar button,
{{""}}#myForm$$ .section-actions button {
{{""}}  padding: .25rem .5rem;
{{""}}  border: 1px solid #cbd5dc;
{{""}}  border-radius: .45rem;
{{""}}  background: white;
{{""}}  color: var(--ink);
{{""}}  font-size: .75rem;
{{""}}  cursor: pointer;
{{""}}}

{{""}}/* Compact cards expose the task title; details expand below the summary. */
{{""}}#myForm$$ .task-card {
{{""}}  min-width: 0;
{{""}}  padding: .6rem;
{{""}}  border: 1px solid #dbe2e8;
{{""}}  border-left: .25rem solid var(--accent);
{{""}}  border-radius: .7rem;
{{""}}  background: var(--card);
{{""}}  box-shadow: 0 .2rem .6rem #1f29370c;
{{""}}}
{{""}}#myForm$$ .task-summary { position: relative; display: flex; align-items: center; gap: .35rem; min-height: 1.8rem; min-width: 0; cursor: pointer; list-style: none; }
{{""}}#myForm$$ .task-summary::-webkit-details-marker { display: none; }
{{""}}#myForm$$ .task-summary::before { content: "▸"; flex: 0 0 auto; color: var(--accent); transition: transform .15s; }
{{""}}#myForm$$ details[open] > .task-summary::before { transform: rotate(90deg); }
{{""}}#myForm$$ .task-position { flex: 0 0 auto; color: var(--accent); font-size: .75rem; font-weight: 800; }
{{""}}#myForm$$ .task-summary input {
{{""}}  flex: 1 1 auto;
{{""}}  width: 4em;
{{""}}  max-width: 12em;
{{""}}  min-width: 0;
{{""}}  padding: .2rem;
{{""}}  border: 0;
{{""}}  background: transparent;
{{""}}  color: var(--ink);
{{""}}  font: inherit;
{{""}}  font-weight: 700;
{{""}}}
{{""}}#myForm$$ .task-details { padding: .55rem .1rem .1rem; }
{{""}}#myForm$$ .task-details label { display: grid; gap: .2rem; color: #44576a; font-size: .75rem; font-weight: 700; }
{{""}}#myForm$$ .task-details input:not([type="checkbox"]),
{{""}}#myForm$$ .task-details select,
{{""}}#myForm$$ .task-details textarea {
{{""}}  width: 95%;
{{""}}  min-width: 0;
{{""}}  padding: .4rem .5rem;
{{""}}  border: 1px solid #d4dde4;
{{""}}  border-radius: .4rem;
{{""}}  background: white;
{{""}}  color: var(--ink);
{{""}}  font: .82rem/1.4 system-ui, sans-serif;
{{""}}}
{{""}}#myForm$$ .task-description textarea { resize: vertical; }
{{""}}#myForm$$ .task-fields { display: grid; grid-template-columns: 1fr; gap: .4rem; margin-top: .5rem; }
{{""}}#myForm$$ .task-section { margin-top: .7rem; padding-top: .55rem; border-top: 1px solid #e8edf1; }
{{""}}#myForm$$ .section-heading { display: flex; align-items: baseline; justify-content: space-between; gap: .4rem; margin-bottom: .3rem; }
{{""}}#myForm$$ .section-heading h4 { margin: 0; color: var(--ink); font-size: .8rem; }
{{""}}#myForm$$ .section-hint { color: var(--muted); font-size: .65rem; text-align: right; }
{{""}}#myForm$$ .tag-list { display: flex; flex-wrap: wrap; gap: .3rem; min-height: 1.8rem; margin: 0; padding: 0; list-style: none; }
{{""}}#myForm$$ .tag-item {
{{""}}  display: inline-flex;
{{""}}  align-items: center;
{{""}}  gap: .15rem;
{{""}}  max-width: 100%;
{{""}}  padding: .1rem .25rem .1rem .45rem;
{{""}}  border-radius: 99px;
{{""}}  background: #edf3f6;
{{""}}}
{{""}}#myForm$$ .tag-item input {
{{""}}  flex: 0 1 7em;
{{""}}  width: 7em;
{{""}}  min-width: 3.5em;
{{""}}  padding: .15rem 0 !important;
{{""}}  border: 0 !important;
{{""}}  background: transparent !important;
{{""}}  font-size: .7rem !important;
{{""}}}
{{""}}#myForm$$ .tag-item button {
{{""}}  padding: .1rem .15rem;
{{""}}  border: 0;
{{""}}  background: transparent;
{{""}}  color: #5c6d7d;
{{""}}  cursor: pointer;
{{""}}  font-size: .7rem;
{{""}}}
{{""}}#myForm$$ .tag-item button:hover { color: #9b3731; }
{{""}}#myForm$$ .tags-empty,
{{""}}#myForm$$ .checklist-empty,
{{""}}#myForm$$ .activity-empty,
{{""}}#myForm$$ .attachments-empty {
{{""}}  color: var(--muted);
{{""}}  font-size: .75rem;
{{""}}  font-style: italic;
{{""}}}
{{""}}#myForm$$ .section-actions { display: flex; flex-wrap: wrap; gap: .3rem; margin-top: .35rem; }
{{""}}#myForm$$ .checklist { display: grid; gap: .25rem; margin: 0; padding: 0; list-style: none; }
{{""}}#myForm$$ .checklist-item { display: grid; grid-template-columns: auto minmax(0,1fr) auto; align-items: center; gap: .35rem; }
{{""}}#myForm$$ .checklist-item input[type="checkbox"] { accent-color: var(--accent); }
{{""}}#myForm$$ .checklist-item input[type="text"] { padding: .25rem .35rem; font-size: .75rem; }
{{""}}#myForm$$ .checklist-item button { border: 0; background: transparent; color: var(--muted); cursor: pointer; }
{{""}}#myForm$$ .activity-scroll {
{{""}}  max-height: 9rem;
{{""}}  overflow-y: auto;
{{""}}  overscroll-behavior: contain;
{{""}}  padding: .25rem .35rem;
{{""}}  border: 1px solid #e0e7ec;
{{""}}  border-radius: .45rem;
{{""}}  background: #f8fafb;
{{""}}}
{{""}}#myForm$$ .activity-list { display: grid; gap: .4rem; }
{{""}}#myForm$$ .activity-entry { padding-bottom: .35rem; border-bottom: 1px solid #e5ebef; }
{{""}}#myForm$$ .activity-meta { display: flex; justify-content: space-between; gap: .4rem; }
{{""}}#myForm$$ .activity-meta input {
{{""}}  width: auto;
{{""}}  max-width: 55%;
{{""}}  padding: .1rem !important;
{{""}}  border: 0 !important;
{{""}}  background: transparent !important;
{{""}}  font-size: .7rem !important;
{{""}}  font-weight: 700;
{{""}}}
{{""}}#myForm$$ .activity-entry textarea {
{{""}}  min-height: 2.4rem;
{{""}}  padding: .2rem !important;
{{""}}  border: 0 !important;
{{""}}  background: transparent !important;
{{""}}  font-size: .72rem !important;
{{""}}  resize: vertical;
{{""}}}
{{""}}#myForm$$ .attachments { display: grid; gap: .25rem; }
{{""}}#myForm$$ .attachment-item input { padding: .3rem !important; font-size: .7rem !important; }
{{""}}/* Float the actions over the title's right edge so idle cards show more of it. */
{{""}}#myForm$$ .card-actions {
{{""}}  position: absolute;
{{""}}  top: 50%;
{{""}}  right: 0;
{{""}}  z-index: 1;
{{""}}  display: flex;
{{""}}  flex: 0 0 auto;
{{""}}  transform: translateY(-50%);
{{""}}}
{{""}}#myForm$$ .card-menu-trigger {
{{""}}  min-width: 1.8rem;
{{""}}  min-height: 1.8rem;
{{""}}  border: 1px solid #dbe2e8;
{{""}}  border-radius: .4rem;
{{""}}  background: white;
{{""}}  color: var(--accent);
{{""}}  cursor: grab;
{{""}}  opacity: 0;
{{""}}  transition: opacity .12s ease;
{{""}}}
{{""}}/* Reveal the drag handle / menu toggle on hover, focus, or Ctrl-revealed menus. */
{{""}}#myForm$$ .task-card:is(:hover, :focus-within, :has(.card-actions.menu-open), :has(.card-actions [data-hotkey])) .card-menu-trigger {
{{""}}  opacity: 1;
{{""}}}
{{""}}#myForm$$ .task-card:is(:hover, :focus-within, :has(.card-actions.menu-open), :has(.card-actions [data-hotkey])) .task-summary input {
{{""}}  padding-right: 1.9rem;
{{""}}}
{{""}}#myForm$$ .card-menu {
{{""}}  display: none;
{{""}}  position: absolute;
{{""}}  top: calc(100% + .2rem);
{{""}}  right: 0;
{{""}}  z-index: 10;
{{""}}  min-width: 11.5rem;
{{""}}  padding: .25rem;
{{""}}  border: 1px solid #ccd6de;
{{""}}  border-radius: .55rem;
{{""}}  background: white;
{{""}}  box-shadow: 0 .4rem 1rem #20304424;
{{""}}}
{{""}}#myForm$$ .card-actions.menu-open-up .card-menu { top: auto; bottom: calc(100% + .2rem); }
{{""}}#myForm$$ .card-actions.menu-open .card-menu,
{{""}}#myForm$$ .card-actions:has([data-hotkey]) .card-menu { display: block; }
{{""}}#myForm$$ .card-menu button {
{{""}}  display: block;
{{""}}  width: 100%;
{{""}}  padding: .35rem .45rem;
{{""}}  border: 0;
{{""}}  border-radius: .3rem;
{{""}}  background: transparent;
{{""}}  color: var(--ink);
{{""}}  text-align: left;
{{""}}  cursor: pointer;
{{""}}  font-size: .75rem;
{{""}}}
{{""}}#myForm$$ .card-menu button:hover { background: #edf2f5; }
{{""}}#myForm$$ .card-menu button:disabled { opacity: .45; }
{{""}}#myForm$$ .task-list-empty {
{{""}}  padding: 1rem .5rem;
{{""}}  border: 1px dashed #b8c2ca;
{{""}}  border-radius: .6rem;
{{""}}  color: var(--muted);
{{""}}  font-size: .8rem;
{{""}}  text-align: center;
{{""}}}
{{""}}#myForm$$ .board-footnote { margin: .8rem 0 0; color: #586a79; font-size: .75rem; }
{{""}}#myForm$$ [data-hotkey] { position: relative; }
{{""}}/* Hints float above page controls and align to the right inside menu rows. */
{{""}}#myForm$$ [data-hotkey]::after {
{{""}}  position: absolute;
{{""}}  bottom: 100%;
{{""}}  left: 0;
{{""}}  padding: 1px 3px;
{{""}}  border-radius: 3px;
{{""}}  background: #243546;
{{""}}  color: white;
{{""}}  content: "Ctrl+" attr(data-hotkey);
{{""}}  font-size: .55rem;
{{""}}  white-space: nowrap;
{{""}}}
{{""}}#myForm$$ .card-menu button[data-hotkey] { padding-right: 5.5em; }
{{""}}#myForm$$ .card-menu button[data-hotkey]::after {
{{""}}  top: 50%;
{{""}}  right: .45rem;
{{""}}  bottom: auto;
{{""}}  left: auto;
{{""}}  transform: translateY(-50%);
{{""}}}
{{""}}#myForm$$ { padding: .4rem; font-size: .78rem; line-height: 1.3; }
{{""}}#myForm$$ .project-app { padding: .45rem; }
{{""}}#myForm$$ .project-header { margin-bottom: .45rem; }
{{""}}#myForm$$ .project-header h2 { font-size: 1.1rem; }
{{""}}#myForm$$ .kanban-board { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .3rem; }
{{""}}#myForm$$ .kanban-column { min-width: 0; padding: .3rem; }
{{""}}#myForm$$ .column-heading { padding: .2rem .1rem .35rem; }
{{""}}#myForm$$ .column-heading h3 { font-size: .85rem; }
{{""}}#myForm$$ .column-heading p { margin-left: .9rem; font-size: .65rem; }
{{""}}#myForm$$ .task-list { gap: .35rem; }
{{""}}#myForm$$ .task-list-toolbar { gap: .2rem; padding-bottom: .3rem; font-size: .68rem; }
{{""}}#myForm$$ .task-list-toolbar button,
{{""}}#myForm$$ .section-actions button { padding: .2rem .3rem; font-size: .68rem; }
{{""}}#myForm$$ .task-card { padding: .35rem; }
{{""}}#myForm$$ .task-summary { gap: .2rem; }
{{""}}#myForm$$ .task-position { font-size: .65rem; }
{{""}}#myForm$$ .task-summary input { max-width: none; padding: .1rem; font-size: .75rem; }
{{""}}#myForm$$ .card-menu-trigger { min-width: 1.55rem; min-height: 1.55rem; padding: .1rem; }
{{""}}#myForm$$ .task-details { padding-top: .3rem; }
{{""}}#myForm$$ .task-details label { font-size: .68rem; }
{{""}}#myForm$$ .task-details input:not([type="checkbox"], [type="file"]),
{{""}}#myForm$$ .task-details select,
{{""}}#myForm$$ .task-details textarea { width: 100%; padding: .3rem; font-size: .72rem; }
{{""}}#myForm$$ .task-section { margin-top: .45rem; padding-top: .35rem; }
{{""}}#myForm$$ .section-heading h4 { font-size: .72rem; }
{{""}}#myForm$$ .section-hint { font-size: .58rem; }
{{""}}#myForm$$ .section-actions { gap: .2rem; }
{{""}}#myForm$$ .activity-scroll { max-height: 7rem; }
{{""}}@media (max-width: 36rem) {
{{""}}  #myForm$$ .project-header { align-items: flex-start; flex-direction: column; }
{{""}}  #myForm$$ .kanban-column { padding: .3rem; }
{{""}}}
{{""}}/* Touch screens have no hover: keep the handle visible and reserve its space. */
{{""}}@media (hover: none) {
{{""}}  #myForm$$ .card-menu-trigger { opacity: 1; }
{{""}}  #myForm$$ .task-summary input { padding-right: 1.9rem; }
{{""}}}
{{""}}@media (prefers-reduced-motion: reduce) {
{{""}}  #myForm$$ .card-menu-trigger { transition: none; }
{{""}}}
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_kanban_js {{{ -->{% endraw %}
{% capture examples_kanban_js -%}
{
    const root = myForm.targetNode;
    // The board is its own scrollport: use its trailing padding before flipping a menu upward.
    const positionMenus = () => {
        const board = root.querySelector('.kanban-board');
        if (! board) return;
        const boardRect = board.getBoundingClientRect();
        const clipTop = boardRect.top + board.clientTop;
        const clipBottom = clipTop + board.clientHeight;
        for (const actions of root.querySelectorAll('.card-actions')) {
            const menu = actions.querySelector('.card-menu');
            if (getComputedStyle(menu).display === 'none') {
                actions.classList.remove('menu-open-up');
                continue;
            };
            actions.classList.remove('menu-open-up');
            let menuRect = menu.getBoundingClientRect();
            let actionsRect = actions.getBoundingClientRect();
            let roomAbove = actionsRect.top - clipTop;
            if (menuRect.bottom > clipBottom + 1) {
                // Scroll any remaining bottom padding to reveal the full menu below its handle.
                const remainingScroll = Math.max(
                    0,
                    board.scrollHeight - board.clientHeight - board.scrollTop
                );
                const scrollDown = Math.min(menuRect.bottom - clipBottom, remainingScroll);
                if (scrollDown > 0) {
                    board.scrollTop += scrollDown;
                    menuRect = menu.getBoundingClientRect();
                    actionsRect = actions.getBoundingClientRect();
                    roomAbove = actionsRect.top - clipTop;
                };
            };
            // If the trailing space is insufficient, use the available space above the handle.
            if (menuRect.bottom > clipBottom + 1 && roomAbove < menuRect.height + 8) {
                const shift = menuRect.height + 8 - roomAbove;
                const roomBelow = clipBottom - actionsRect.bottom;
                if (shift <= roomBelow && board.scrollTop >= shift) {
                    board.scrollTop -= shift;
                    menuRect = menu.getBoundingClientRect();
                    actionsRect = actions.getBoundingClientRect();
                    roomAbove = actionsRect.top - clipTop;
                };
            };
            if (menuRect.bottom > clipBottom + 1 && roomAbove >= menuRect.height + 8) {
                actions.classList.add('menu-open-up');
            };
        };
    };
    const syncMenus = () => {
        // Mirror the manual/Ctrl disclosure state in ARIA and sequential focus.
        for (const actions of root.querySelectorAll('.card-actions')) {
            const expanded = (
                actions.classList.contains('menu-open')
                || !! actions.querySelector('[data-hotkey]')
            );
            actions.querySelector('.card-menu-trigger')
                ?.setAttribute('aria-expanded', String(expanded));
            for (const action of actions.querySelectorAll('.card-menu button[data-smark]')) {
                action.tabIndex = expanded ? 0 : -1;
            };
        };
        positionMenus();
    };
    const closeMenus = () => {
        // Remove only manual-open state; syncMenus preserves any Ctrl reveal.
        root.querySelectorAll('.card-actions.menu-open')
            .forEach(actions => actions.classList.remove('menu-open', 'menu-open-up'));
        syncMenus();
    };

    root.addEventListener('click', event => {
        const trigger = event.target.closest?.('.card-menu-trigger');
        if (trigger && root.contains(trigger)) {
            event.preventDefault();
            const actions = trigger.parentElement;
            const opening = actions.classList.toggle('menu-open');
            if (opening) {
                root.querySelectorAll('.card-actions.menu-open')
                    .forEach(other => {
                        if (other !== actions) other.classList.remove('menu-open', 'menu-open-up');
                    });
            } else {
                actions.classList.remove('menu-open-up');
            };
            syncMenus();
            return;
        };
        if (! event.target.closest?.('.card-actions.menu-open')) closeMenus();
    });

    for (const eventName of ['keydown', 'keyup', 'focusin', 'focusout']) {
        root.addEventListener(eventName, syncMenus);
    };
    root.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        const trigger = root.querySelector('.card-actions.menu-open .card-menu-trigger');
        if (! trigger) return;
        // Escape closes the manual disclosure and restores focus to its trigger.
        event.preventDefault();
        event.stopPropagation();
        closeMenus();
        trigger.focus();
    });
    document.addEventListener('pointerdown', event => {
        // A pointer press outside the form dismisses manually opened menus.
        if (! root.contains(event.target)) closeMenus();
    });
};
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_kanban_notes {{{ -->{% endraw %}
{% capture examples_kanban_notes -%}
**Try it:** Each compact card shows its position and editable title; the
☰ task-action handle appears when you hover or focus the card (it stays visible
on touch screens) and floats over the title's right edge so idle cards show more
of the title. Use the native disclosure arrow to expand the task record. Open the
handle's menu to reorder the card or move it to an adjacent column. In the
details, edit its fields, add a checklist step or tag, scroll the activity
history, and attach a text or PDF file. The position number follows the card.

Choose **Add After** in a card's menu—or press <kbd>Ctrl</kbd>+<kbd>+</kbd>
while focused in that card—to insert a task immediately after it. The column
toolbar's Add task button continues to append at the end.

The column task lists use <code>role:"jump-boundary"</code>, so
`Ctrl`+`Enter` / `Ctrl`+`Shift`+`Enter` move focus between columns, restoring the
last focused field. Textareas retain their field-navigation behavior. If there
is no sibling boundary in that direction, navigation does nothing rather than
moving within the column's task list.

The status colors are deliberately pale behind white cards, with dark text and
stronger colored headings for contrast. Touch devices may need a drag-and-drop
polyfill such as [DragDropTouch]({{ "/showcase_examples/showcase#project-kanban-board" | relative_url }});
this Examples page does not load that polyfill globally.
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_kanban_demoValue {{{ -->{% endraw %}
{% capture examples_kanban_demoValue -%}
{
  "project": {
    "todo": [
      {
        "title": "Publish the 1.0 migration guide",
        "description": "Document the stable API surface, configuration changes, and upgrade path for existing projects.",
        "priority": "high",
        "assignee": "Maya Chen",
        "due_date": "2026-11-30",
        "tags": ["release", "docs"],
        "checklist": [
          {"done": true, "task": "Confirm the option migration table"},
          {"done": false, "task": "Add a tested upgrade example"},
          {"done": false, "task": "Review links and release wording"}
        ],
        "activity": [
          {"author": "Maya Chen", "date": "2026-11-21", "message": "Drafted the upgrade outline from the 0.26 migration notes."},
          {"author": "Nico Alvarez", "date": "2026-11-22", "message": "Please include a short section for custom component authors."},
          {"author": "Maya Chen", "date": "2026-11-23", "message": "Added the component-author checklist; API review is next."},
          {"author": "Iris Patel", "date": "2026-11-24", "message": "The examples read clearly. I will verify the links after the final edit."}
        ],
        "attachments": ["data:text/plain;name=release-scope.txt;size=4;lastModified=0;base64,UGxhbg=="]
      },
      {
        "title": "Audit keyboard and screen-reader flows",
        "description": "Walk through nested lists, disclosures, validation notices, and focus restoration with keyboard-only input.",
        "priority": "normal",
        "assignee": "Nico Alvarez",
        "due_date": "2026-12-02",
        "tags": ["accessibility", "qa"],
        "checklist": [
          {"done": false, "task": "Verify task movement announcements"},
          {"done": false, "task": "Check collapsed details navigation"}
        ],
        "activity": [
          {"author": "Nico Alvarez", "date": "2026-11-23", "message": "Started with the list movement examples; focus returns to the moved row."}
        ],
        "attachments": []
      }
    ],
    "progress": [
      {
        "title": "Rebuild the Examples page as live samples",
        "description": "Replace the selector-only showcase with realistic, editable sampletabs and keep the original downloads as a hidden archive.",
        "priority": "high",
        "assignee": "Iris Patel",
        "due_date": "2026-12-04",
        "tags": ["docs", "examples"],
        "checklist": [
          {"done": true, "task": "Keep the old example files reachable"},
          {"done": false, "task": "Add the project board sample"},
          {"done": false, "task": "Update build and asset synchronization"}
        ],
        "activity": [
          {"author": "Iris Patel", "date": "2026-11-24", "message": "The new page keeps the original route and adds a link to the legacy archive."},
          {"author": "Maya Chen", "date": "2026-11-24", "message": "The first sample is a complete release-planning board with nested task data."}
        ],
        "attachments": []
      },
      {
        "title": "Test file acquisition on mobile browsers",
        "description": "Verify multi-file selection, paste, and list-level drops on touch-capable browsers without changing ordinary page scrolling.",
        "priority": "normal",
        "assignee": "Sam Okafor",
        "due_date": "2026-12-05",
        "tags": ["media", "mobile"],
        "checklist": [
          {"done": true, "task": "Check Android picker behavior"},
          {"done": false, "task": "Verify iOS file-paste fallback"}
        ],
        "activity": [
          {"author": "Sam Okafor", "date": "2026-11-24", "message": "Desktop acquisition is covered; collecting mobile device results."}
        ],
        "attachments": []
      }
    ],
    "done": [
      {
        "title": "Ship keyboard list movement actions",
        "description": "Deliver bounded next/previous actions with rollback-safe cross-list transfer and live availability updates.",
        "priority": "normal",
        "assignee": "Maya Chen",
        "due_date": "2026-11-20",
        "tags": ["lists", "release"],
        "checklist": [
          {"done": true, "task": "Validate source and destination bounds"},
          {"done": true, "task": "Add keyboard and drag regression tests"}
        ],
        "activity": [
          {"author": "Maya Chen", "date": "2026-11-19", "message": "Movement actions passed Chromium, Firefox, and WebKit checks."},
          {"author": "Nico Alvarez", "date": "2026-11-20", "message": "Merged after the cross-list rollback review."}
        ],
        "attachments": []
      }
    ]
  }
}
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_kanban_tests {{{ -->{% endraw %}
{% capture examples_kanban_tests -%}
export default async ({ expect, root, readField, writeField, page }) => {
    await expect(root).toBeVisible();

    const task = (title, overrides = {}) => ({
        title,
        description: 'A realistic task description for the sprint board.',
        priority: 'high',
        assignee: 'Maya Chen',
        due_date: '2026-12-02',
        tags: ['release', 'docs'],
        checklist: [
            {done: true, task: 'Confirm the approach'},
            {done: false, task: 'Complete the implementation'},
        ],
        activity: [
            {author: 'Maya Chen', date: '2026-11-23', message: 'The first review is complete.'},
            {author: 'Nico Alvarez', date: '2026-11-24', message: 'I added a follow-up and checked the acceptance notes.'},
            {author: 'Iris Patel', date: '2026-11-24', message: 'The final verification is queued for tomorrow morning.'},
            {author: 'Sam Okafor', date: '2026-11-24', message: 'Please keep the mobile upload path in the final regression run.'},
        ],
        attachments: ['data:text/plain;name=brief.txt;size=4;lastModified=0;base64,UGxhbg=='],
        ...overrides,
    });
    const todoTasks = [task('Publish the migration guide'), task('Audit keyboard flows')];
    const progressTasks = [task('Rebuild the Examples page')];
    const doneTasks = [task('Ship list movement actions')];
    await writeField('/project/todo', todoTasks);
    await writeField('/project/progress', progressTasks);
    await writeField('/project/done', doneTasks);

    expect(await readField('/project/todo/0/priority')).toBe('high');
    expect(await readField('/project/todo/0/checklist')).toHaveLength(2);
    expect(await readField('/project/todo/0/attachments')).toHaveLength(1);
    await expect(root.locator('.column-todo .task-position')).toHaveText(['1', '2']);
    await expect(root.locator('.column-progress .task-position')).toHaveText(['1']);
    const columnTops = await root.locator('.kanban-column').evaluateAll(columns =>
        columns.map(column => column.getBoundingClientRect().top)
    );
    expect(Math.max(...columnTops) - Math.min(...columnTops)).toBeLessThan(2);

    const firstCard = root.locator('.column-todo .task-card').first();
    const taskDetails = firstCard.locator('details');
    expect(await taskDetails.locator('summary').evaluate(summary =>
        getComputedStyle(summary, '::before').content
    )).toBe('"▸"');
    const menuTrigger = firstCard.getByRole('button', {name: 'Task actions'});
    const menu = firstCard.locator('[data-card-menu]');

    // The action handle overlays the title and stays hidden on idle desktop cards.
    const noHover = await page.evaluate(() => matchMedia('(hover: none)').matches);
    const handleLayout = () => firstCard.locator('.card-menu-trigger').evaluate(trigger => {
        const input = trigger.closest('.task-summary').querySelector('input[name="title"]');
        const inputStyle = getComputedStyle(input);
        return {
            opacity: Number(getComputedStyle(trigger).opacity),
            paddingRight: parseFloat(inputStyle.paddingRight),
            textWidth: input.clientWidth - parseFloat(inputStyle.paddingLeft) - parseFloat(inputStyle.paddingRight),
            overlapsTitle: trigger.getBoundingClientRect().left < input.getBoundingClientRect().right - 2,
        };
    });
    await root.locator('.project-header h2').hover();
    await page.evaluate(() => document.activeElement?.blur());
    const idleHandle = await handleLayout();
    expect(idleHandle.overlapsTitle).toBe(true);
    if (noHover) {
        expect(idleHandle.opacity).toBe(1);
        expect(idleHandle.paddingRight).toBeGreaterThan(20);
    } else {
        expect(idleHandle.opacity).toBe(0);
        expect(idleHandle.paddingRight).toBeLessThan(5);
        await firstCard.hover();
        await expect(menuTrigger).toHaveCSS('opacity', '1');
        const hoveredHandle = await handleLayout();
        expect(hoveredHandle.textWidth).toBeLessThan(idleHandle.textWidth - 20);
        expect(hoveredHandle.paddingRight).toBeGreaterThan(20);
        await root.locator('.project-header h2').hover();
        await expect(menuTrigger).toHaveCSS('opacity', '0');
        await firstCard.locator('input[name="title"]').focus();
        await expect(menuTrigger).toHaveCSS('opacity', '1');
        await page.evaluate(() => document.activeElement?.blur());
    }

    await expect(taskDetails).not.toHaveAttribute('open', '');
    await menuTrigger.click();
    await expect(menu).toBeVisible();
    await expect(taskDetails).not.toHaveAttribute('open', '');
    await page.keyboard.press('Escape');
    await expect(menu).not.toBeVisible();
    await expect(menuTrigger).toHaveAttribute('aria-expanded', 'false');

    await firstCard.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(taskDetails).toHaveAttribute('open', '');
    await expect(firstCard.locator('textarea[name="description"]')).toBeVisible();
    const boardScrollsVertically = await root.locator('.kanban-board').evaluate(board => {
        board.style.maxHeight = '18rem';
        return getComputedStyle(board).overflowY === 'auto'
            && board.scrollHeight > board.clientHeight;
    });
    expect(boardScrollsVertically).toBe(true);
    await expect(firstCard.locator('.activity-scroll')).toHaveCSS('overflow-y', 'auto');
    const activityScrolls = await firstCard.locator('.activity-scroll').evaluate(el =>
        el.scrollHeight > el.clientHeight
    );
    expect(activityScrolls).toBe(true);

    const board = root.locator('.kanban-board');
    await board.evaluate(node => { node.scrollTop = node.scrollHeight; });
    const scrollBeforeMenu = await board.evaluate(node => node.scrollTop);
    const bottomCard = root.locator('.column-todo .task-card').last();
    const bottomMenuTrigger = bottomCard.getByRole('button', {name: 'Task actions'});
    await bottomMenuTrigger.click();
    const bottomMenu = bottomCard.locator('.card-menu');
    const menuBounds = await bottomMenu.evaluate((menu, scrollBeforeMenu) => {
        const board = menu.closest('.kanban-board');
        const menuRect = menu.getBoundingClientRect();
        const boardRect = board.getBoundingClientRect();
        const top = boardRect.top + board.clientTop;
        const bottom = top + board.clientHeight;
        return {
            top: menuRect.top,
            bottom: menuRect.bottom,
            boardTop: top,
            boardBottom: bottom,
            scrollTop: board.scrollTop,
            scrollBeforeMenu,
            scrollHeight: board.scrollHeight,
            clientHeight: board.clientHeight,
            actions: {
                className: menu.parentElement.className,
                top: menu.parentElement.getBoundingClientRect().top,
                bottom: menu.parentElement.getBoundingClientRect().bottom,
            },
        };
    }, scrollBeforeMenu);
    expect(
        menuBounds.top >= menuBounds.boardTop - 1
        && menuBounds.bottom <= menuBounds.boardBottom + 1,
        JSON.stringify(menuBounds)
    ).toBe(true);
    await page.keyboard.press('Escape');

    await firstCard.getByRole('button', {name: /Add tag/}).click();
    const tagInputs = firstCard.locator('.tag-item input');
    await expect(tagInputs).toHaveCount(3);
    await tagInputs.last().fill('audit');
    await expect.poll(() => readField('/project/todo/0/tags')).toEqual(['release', 'docs', 'audit']);
    await firstCard.locator('.tag-item').first().getByRole('button', {name: 'Remove tag'}).click();
    await expect.poll(() => readField('/project/todo/0/tags')).toEqual(['docs', 'audit']);
    await menuTrigger.click();
    await menu.getByRole('button', {name: /Next Column/}).click();
    await expect.poll(() => readField('/project/todo')).toHaveLength(1);
    await expect.poll(() => readField('/project/progress')).toHaveLength(2);
    await expect.poll(() => readField('/project/progress/1/title')).toBe('Publish the migration guide');
    await expect(root.locator('.column-progress .task-position')).toHaveText(['1', '2']);

    const measureBoardLayout = () => root.evaluate(form => {
        const board = form.querySelector('.kanban-board');
        const columns = [...board.querySelectorAll('.kanban-column')];
        return {
            boardWidth: board.clientWidth,
            boardScrollWidth: board.scrollWidth,
            columnWidths: columns.map(column => column.getBoundingClientRect().width),
            gridColumns: getComputedStyle(board).gridTemplateColumns,
        };
    });
    const assertBoardFits = layout => {
        expect(layout.columnWidths).toHaveLength(3);
        expect(layout.columnWidths.every(width => width > 0)).toBe(true);
        expect(layout.gridColumns.trim().split(/\s+/)).toHaveLength(3);
        expect(layout.boardScrollWidth).toBeLessThanOrEqual(layout.boardWidth + 1);
    };
    for (const width of [320, 390, 768]) {
        await page.setViewportSize({width, height: 844});
        await page.evaluate(() => document.body.classList.remove('smarkform-maximized'));
        assertBoardFits(await measureBoardLayout());
        await page.evaluate(() => document.body.classList.add('smarkform-maximized'));
        assertBoardFits(await measureBoardLayout());
    }

    await writeField('/project/todo', [
        {title:'Sketch task one'},
        {title:'Sketch task two'},
    ]);
    await writeField('/project/progress', [{title:'Review the release notes'}]);
    await writeField('/project/done', [{title:'Publish the build'}]);
    const todoTitles = root.locator('.column-todo .task-card input[name="title"]');
    const progressTitle = root.locator('.column-progress .task-card input[name="title"]').first();
    await todoTitles.first().focus();
    await page.waitForTimeout(25);
    await page.keyboard.press('Control+Enter');
    await expect(progressTitle).toBeFocused();
    await page.waitForTimeout(25);
    await page.keyboard.press('Control+Shift+Enter');
    await expect(todoTitles.first()).toBeFocused();

    await todoTitles.nth(1).focus();
    await page.waitForTimeout(25);
    await page.keyboard.press('Control+Shift+Enter');
    await expect(todoTitles.nth(1)).toBeFocused(); // Don't fall back inside the first boundary.
    await writeField('/project/done', [
        {title:'Finished task one'},
        {title:'Finished task two'},
    ]);
    const doneTitles = root.locator('.column-done .task-card input[name="title"]');
    await doneTitles.first().focus();
    await page.waitForTimeout(25);
    await page.keyboard.press('Control+Enter');
    await expect(doneTitles.first()).toBeFocused(); // Don't fall back inside the last boundary.

    await writeField('/project/todo', [
        {title:'First task'},
        {title:'Second task'},
    ]);
    let todoCards = root.locator('.column-todo .task-card');
    await todoCards.first().getByRole('button', {name:'Task actions'}).click();
    await todoCards.first().locator('.card-menu').getByRole('button', {name:/Add After/}).click();
    await expect(todoCards).toHaveCount(3);
    const todoCardTitles = () => todoCards.locator('input[name="title"]')
        .evaluateAll(inputs => inputs.map(input => input.value));
    expect(await todoCardTitles()).toEqual(['First task', '', 'Second task']);
    await todoCards.nth(1).locator('input[name="title"]').fill('Inserted from menu');
    await todoCards.nth(1).getByRole('button', {name:'Task actions'}).focus();
    await page.keyboard.press('Enter');
    const addAfter = todoCards.nth(1).locator('.card-menu').getByRole('button', {name:/Add After/});
    await todoCards.nth(1).locator('input[name="title"]').focus();
    await page.waitForTimeout(25);
    await page.keyboard.down('Control');
    await expect(addAfter).toHaveAttribute('data-hotkey', '+');
    await expect(addAfter).toBeVisible();
    const readHintStyle = button => {
        const hint = getComputedStyle(button, '::after');
        return {
            content: hint.content,
            position: hint.position,
            top: hint.top,
            right: hint.right,
            bottom: hint.bottom,
            left: hint.left,
            transform: hint.transform,
        };
    };
    const addHint = await addAfter.evaluate(readHintStyle);
    expect(addHint.content).toContain('Ctrl+');
    expect(addHint.position).toBe('absolute');
    expect(parseFloat(addHint.top)).toBeGreaterThan(0);
    expect(parseFloat(addHint.left)).toBeGreaterThan(0);
    expect(parseFloat(addHint.right)).toBeGreaterThan(0);
    expect(addHint.transform).not.toBe('none');
    const removeAfter = todoCards.nth(1).locator('.card-menu').getByRole('button', {name:/Remove Task/i});
    await expect(removeAfter).toHaveAttribute('data-hotkey', '-');
    const removeHint = await removeAfter.evaluate(readHintStyle);
    expect(removeHint.content.replace(/["\s]/g, '')).toContain('Ctrl+-');
    expect(removeHint.position).toBe('absolute');
    expect(parseFloat(removeHint.left)).toBeGreaterThan(0);
    expect(parseFloat(removeHint.right)).toBeGreaterThan(0);
    expect(removeHint.transform).not.toBe('none');
    await page.keyboard.press('Shift+Equal');
    await page.keyboard.up('Control');
    await expect(todoCards).toHaveCount(4);
    await expect(todoCards.nth(2).locator('input[name="title"]')).toBeFocused();
    expect(await todoCardTitles()).toEqual([
        'First task', 'Inserted from menu', '', 'Second task',
    ]);
    const globalAdd = root.locator('.column-todo .task-list-toolbar')
        .getByRole('button', {name:/Add task/});
    await globalAdd.focus();
    await page.waitForTimeout(25);
    await page.keyboard.down('Control');
    await expect(globalAdd).toHaveAttribute('data-hotkey', '+');
    await page.keyboard.press('Shift+Equal');
    await page.keyboard.up('Control');
    await expect(todoCards).toHaveCount(5);
    expect(await todoCardTitles()).toEqual([
        'First task', 'Inserted from menu', '', 'Second task', '',
    ]);
};
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% include components/sampletabs_tpl.md
    formId="examples_project_kanban"
    title="Release planning with nested task records"
    htmlSource=examples_kanban_html
    cssSource=examples_kanban_css
    jsSource=examples_kanban_js
    notes=examples_kanban_notes
    demoValue=examples_kanban_demoValue
    tests=examples_kanban_tests
    showEditor=true
    selected="preview"
    minHeight=80
%}

## Product Catalog Back Office

This compact catalog editor keeps product records in a sortable SmarkForm list.
Its product grid stays bounded at a widescreen proportion and uses CSS Grid
`auto-fit` tracks with fixed gaps. As products are added, cells stretch to fill
the available space and additional columns appear when the viewport allows.
Product photos fill their tiles. A pencil opens a native dialog to edit the
product count, name, price, description, stock, or remove the product. Drag any
tile to reorder the catalog.
This is a product picker UI,
not a POS backend, inventory service, or order/payment system.

{% raw %}<!-- examples_catalog_html {{{ -->{% endraw %}
{% capture examples_catalog_html -%}
<div id="myForm$$">
  <div class="catalog-app" data-smark='{"type":"form","name":"catalog"}'>
    <header class="catalog-heading">
      <div>
        <p class="catalog-eyebrow">FIELDNOTES · SPRING COLLECTION</p>
        <h2>Product catalog</h2>
        <p>Arrange the shelf, update product details, and keep the catalog ready to browse.</p>
      </div>
      <span class="catalog-badge">Catalog workspace</span>
    </header>

    <div class="catalog-products" data-smark='{"type":"list","name":"products","of":"form","sortable":true,"min_items":0,"max_items":100,"export_empties":true}'>
      <div class="catalog-toolbar" data-smark='{"role":"header"}'>
        <button type="button" data-smark='{"action":"addItem"}'>＋ Add product</button>
        <button type="button" class="product-remove" data-smark='{"action":"removeItem","preserve_non_empty":true}' aria-label="Remove product" title="Prefer empty products; otherwise remove the last product">− Remove product</button>
      </div>
      <article class="product-card" data-smark='{"type":"form","role":"item"}'>
        <img class="product-photo" data-smark name="image" width="640" height="400" alt="Product image. Drag this tile to rearrange it; select the pencil to edit details.">
        <button type="button" class="product-edit-trigger" data-smark-action="form:catalog.toggleDialog" aria-label="Edit product details" title="Edit product details">✏️</button>

        <dialog class="product-dialog" aria-label="Edit product details">
          <form method="dialog" class="dialog-header">
            <h3>Edit product details</h3>
            <button type="submit" class="dialog-close" aria-label="Close product details">×</button>
          </form>
          <div class="product-count-label" aria-label="Total products in catalog"><span>Count</span>
            <output class="catalog-product-count" data-smark='{"action":"count","context":".."}'></output>
          </div>
          <label>Product name
            <input class="product-name" data-smark name="name" type="text" placeholder="Untitled product">
          </label>
          <label>Price
            <span class="price-input"><span aria-hidden="true">$</span><input data-smark name="price" type="number" min="0" step="0.01" placeholder="0.00" aria-label="Price in dollars"></span>
          </label>
          <label>Description
            <textarea data-smark name="description" rows="4" placeholder="Materials, dimensions, and care notes"></textarea>
          </label>
          <label>Stock on hand
            <input data-smark name="stock" type="number" min="0" step="1" placeholder="0">
          </label>
          <div class="dialog-actions">
            <button type="button" class="product-remove" data-smark='{"action":"removeItem"}' aria-label="Remove product">Remove</button>
            <button type="button" data-close-product-dialog>Done</button>
          </div>
        </dialog>
      </article>
      <div class="catalog-empty" data-smark-role="empty_list">No products yet. Add a product to start your catalog.</div>
    </div>
    <p class="catalog-footnote">Drag any product tile to rearrange the grid. Select its image to replace the photo or tap ✏️ for details and removal.</p>
  </div>
</div>
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_catalog_assets {{{ -->{% endraw %}
{% capture examples_catalog_assets -%}
<script type="module">
  if (navigator.maxTouchPoints > 0) {
    import("https://cdn.jsdelivr.net/npm/@dragdroptouch/drag-drop-touch@2.0.3/dist/drag-drop-touch.esm.min.js")
      .then(({enableDragDropTouch}) => enableDragDropTouch(document, document, {
        isPressHoldMode: true,
        pressHoldDelayMS: 400,
        pressHoldMargin: 25,
        pressHoldThresholdPixels: 5,
      }))
      .catch(error => console.warn('Touch drag helper could not load:', error));
  }
</script>
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_catalog_css {{{ -->{% endraw %}
{% capture examples_catalog_css -%}
{{""}}#myForm$$ {
{{""}}  --catalog-ink: #263b35;
{{""}}  --catalog-muted: #62746d;
{{""}}  --catalog-line: #dce5df;
{{""}}  --catalog-accent: #356b58;
{{""}}  box-sizing: border-box;
{{""}}  max-width: 90rem;
{{""}}  margin: 0 auto;
{{""}}  padding: 1rem;
{{""}}  color: var(--catalog-ink);
{{""}}  font: 1rem/1.45 system-ui, sans-serif;
{{""}}}
{{""}}#myForm$$ *,
{{""}}#myForm$$ *::before,
{{""}}#myForm$$ *::after { box-sizing: inherit; }
{{""}}#myForm$$ .catalog-app { display: grid; gap: 1rem; }
{{""}}#myForm$$ .catalog-heading {
{{""}}  display: flex;
{{""}}  align-items: center;
{{""}}  justify-content: space-between;
{{""}}  gap: 1rem;
{{""}}  padding: 1.15rem 1.3rem;
{{""}}  border-radius: .9rem;
{{""}}  background: linear-gradient(115deg, #edf5ef, #f8f2e8);
{{""}}}
{{""}}#myForm$$ .catalog-heading h2 { margin: .1rem 0 .25rem; font-size: clamp(1.45rem, 3vw, 2rem); }
{{""}}#myForm$$ .catalog-heading p { margin: 0; color: var(--catalog-muted); }
{{""}}#myForm$$ .catalog-eyebrow { color: var(--catalog-accent) !important; font-size: .72rem; font-weight: 750; letter-spacing: .12em; }
{{""}}#myForm$$ .catalog-badge { flex: 0 0 auto; padding: .4rem .7rem; border: 1px solid #c9d9cf; border-radius: 2rem; color: var(--catalog-accent); font-size: .8rem; font-weight: 650; }
{{""}}#myForm$$ .catalog-products {
{{""}}  display: grid;
{{""}}  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12.5rem), 1fr));
{{""}}  grid-auto-rows: 1fr;
{{""}}  gap: .3rem;
{{""}}  height: auto;
{{""}}  min-height: 0;
{{""}}  max-height: 48rem;
{{""}}  aspect-ratio: 16 / 9;
{{""}}  position: relative;
{{""}}  min-width: 0;
{{""}}  overflow: hidden;
{{""}}  padding: 3.5rem .25rem .75rem .1rem;
{{""}}}
{{""}}#myForm$$ .catalog-toolbar {
{{""}}  position: absolute;
{{""}}  top: .15rem;
{{""}}  right: .25rem;
{{""}}  left: .1rem;
{{""}}  display: flex;
{{""}}  align-items: center;
{{""}}  justify-content: space-between;
{{""}}  gap: .75rem;
{{""}}  padding: .15rem .1rem;
{{""}}  color: var(--catalog-muted);
{{""}}}
{{""}}#myForm$$ .catalog-toolbar strong { color: var(--catalog-ink); }
{{""}}#myForm$$ .catalog-toolbar button { white-space: nowrap; }
{{""}}#myForm$$ button {
{{""}}  min-height: 2.4rem;
{{""}}  padding: .42rem .7rem;
{{""}}  border: 1px solid #b9c9bf;
{{""}}  border-radius: .5rem;
{{""}}  background: #fff;
{{""}}  color: var(--catalog-ink);
{{""}}  font: inherit;
{{""}}  font-weight: 650;
{{""}}  cursor: pointer;
{{""}}}
{{""}}#myForm$$ button:hover { border-color: var(--catalog-accent); background: #f1f7f2; }
{{""}}#myForm$$ button:focus-visible,
{{""}}#myForm$$ input:focus-visible,
{{""}}#myForm$$ textarea:focus-visible { outline: 3px solid #75a88a; outline-offset: 2px; }
{{""}}#myForm$$ .product-card {
{{""}}  position: relative;
{{""}}  display: block;
{{""}}  width: 100%;
{{""}}  height: 100%;
{{""}}  min-width: 0;
{{""}}  min-height: 0;
{{""}}  padding: 0;
{{""}}  overflow: hidden;
{{""}}  border: 1px solid var(--catalog-line);
{{""}}  border-radius: .85rem;
{{""}}  background: #fff;
{{""}}  cursor: grab;
{{""}}}
{{""}}#myForm$$ .product-photo {
{{""}}  display: block;
{{""}}  width: 100%;
{{""}}  height: 100%;
{{""}}  min-height: 0;
{{""}}  border: 0;
{{""}}  border-radius: inherit;
{{""}}  background: #f0f3ed;
{{""}}  object-fit: cover;
{{""}}  cursor: grab;
{{""}}}
{{""}}#myForm$$ .product-card:active { cursor: grabbing; }
{{""}}#myForm$$ .product-edit-trigger {
{{""}}  position: absolute;
{{""}}  right: .7rem;
{{""}}  bottom: .7rem;
{{""}}  z-index: 5;
{{""}}  display: grid;
{{""}}  width: 3.2rem;
{{""}}  height: 3.2rem;
{{""}}  min-height: 3.2rem;
{{""}}  place-items: center;
{{""}}  padding: 0;
{{""}}  border: 1px solid #ffffffbd;
{{""}}  border-radius: 50%;
{{""}}  color: #23392f;
{{""}}  background: #fffffff0;
{{""}}  box-shadow: 0 .25rem .8rem #0005;
{{""}}  font-size: 1.4rem;
{{""}}  cursor: pointer;
{{""}}}
{{""}}#myForm$$ .product-dialog label { display: grid; gap: .25rem; color: var(--catalog-muted); font-size: .9rem; font-weight: 650; }
{{""}}#myForm$$ .product-count-label { display: flex !important; align-items: center; justify-content: space-between; padding: .6rem .7rem; border-radius: .5rem; background: #edf5ef; }
{{""}}#myForm$$ .catalog-product-count { color: var(--catalog-accent); font-size: 1.1rem; font-weight: 800; }
{{""}}#myForm$$ .product-dialog input,
{{""}}#myForm$$ .product-dialog textarea {
{{""}}  width: 100%;
{{""}}  min-width: 0;
{{""}}  padding: .55rem .6rem;
{{""}}  border: 1px solid #cbd7cf;
{{""}}  border-radius: .45rem;
{{""}}  background: #fff;
{{""}}  color: var(--catalog-ink);
{{""}}  font: 1rem/1.35 system-ui, sans-serif;
{{""}}}
{{""}}#myForm$$ .price-input { display: flex; align-items: center; gap: .4rem; color: var(--catalog-accent); font-size: 1.1rem; font-weight: 750; }
{{""}}#myForm$$ .dialog-actions { display: flex; align-items: center; justify-content: space-between; gap: .8rem; }
{{""}}#myForm$$ .product-remove { border-color: #e4b7b7; color: #9f2d2d; background: #fff0ef; }
{{""}}#myForm$$ .product-remove:hover { border-color: #c85c55; background: #ffe2df; }
{{""}}#myForm$$ .catalog-empty { grid-column: 1 / -1; padding: 2rem 1rem; border: 1px dashed #b9c9bf; border-radius: .75rem; color: var(--catalog-muted); text-align: center; }
{{""}}#myForm$$ .catalog-footnote { margin: 0; color: var(--catalog-muted); font-size: .82rem; }
{{""}}#myForm$$ .product-dialog {
{{""}}  width: min(32rem, calc(100% - 2rem));
{{""}}  max-height: min(85vh, 42rem);
{{""}}  padding: 1.2rem;
{{""}}  border: 1px solid var(--catalog-line);
{{""}}  border-radius: .9rem;
{{""}}  color: var(--catalog-ink);
{{""}}  box-shadow: 0 18px 60px rgba(20, 38, 28, .3);
{{""}}}
{{""}}#myForm$$ .product-dialog::backdrop { background: rgba(25, 40, 32, .56); }
{{""}}#myForm$$ .product-dialog[open] { display: grid; gap: 1rem; }
{{""}}#myForm$$ .dialog-header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin: 0; }
{{""}}#myForm$$ .dialog-header h3 { margin: 0; font-size: 1.25rem; }
{{""}}#myForm$$ .dialog-close { min-width: 2.5rem; font-size: 1.35rem; }
{{""}}#myForm$$ .product-dialog textarea { resize: vertical; }
{{""}}@media (max-width: 42rem) {
{{""}}  #myForm$$ { padding: .5rem; }
{{""}}  #myForm$$ .catalog-heading { align-items: flex-start; padding: .9rem; }
{{""}}  #myForm$$ .catalog-badge { display: none; }
{{""}}  #myForm$$ .catalog-products { height: 20rem; max-height: none; aspect-ratio: auto; }
{{""}}  #myForm$$ .catalog-toolbar { gap: .4rem; }
{{""}}  #myForm$$ .catalog-toolbar button { min-height: 2.2rem; padding: .35rem .4rem; font-size: .84rem; }
{{""}}}
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_catalog_jsHead {{{ -->{% endraw %}
{% capture examples_catalog_jsHead -%}
function toggleProductDialog(_data, options) {
    const {dialog} = this.component;
    if (!dialog) return;
    if (dialog.open) {
        dialog.close();
        return;
    }
    this.component.returnFocus = options.origin.targetNode;
    dialog.showModal();
}

function setupProductDialog({context}) {
    const dialog = context.targetNode.querySelector(".product-dialog");
    if (!dialog) return false;
    const state = {dialog, returnFocus: null};
    state.onClose = function restoreProductFocus() {
        const trigger = state.returnFocus;
        state.returnFocus = null;
        if (trigger?.isConnected) trigger.focus();
    };
    state.onDialogClick = function handleProductDialogClick(event) {
        if (event.target.closest?.("[data-close-product-dialog]")) {
            dialog.close();
            return;
        }
        if (event.target === dialog) dialog.close();
    };
    dialog.addEventListener("close", state.onClose);
    dialog.addEventListener("click", state.onDialogClick);
    return state;
}

function teardownProductDialog(state) {
    if (state.dialog.open) state.dialog.close();
    state.dialog.removeEventListener("close", state.onClose);
    state.dialog.removeEventListener("click", state.onDialogClick);
}

SmarkForm.registerCustomAction(
    "form:catalog.toggleDialog",
    toggleProductDialog,
    {
        setup: setupProductDialog,
        teardown: teardownProductDialog
    }
);

const value = JSON.parse(document.getElementById("demo-data").textContent);
const myForm = new SmarkForm(document.getElementById("myForm$$"), {value});
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_catalog_js {{{ -->{% endraw %}
{% capture examples_catalog_js -%}
// The typed custom action owns each product dialog's open/close lifecycle.
// List sorting, item removal, and image fields remain native SmarkForm features.
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_catalog_notes {{{ -->{% endraw %}
{% capture examples_catalog_notes -%}
**Try it:** Add a product and drag any tile to reorder it. The frame stays
bounded; as the catalog gets denser, the layout adds columns when that lets its
square-ish tiles use the available height more efficiently. Tap the
pencil to update the product count, name, price, description, or stock, or use
the red **Remove** button. Select a photo to replace it with an image from your device,
drop an image directly onto the photo, or paste one. The dialog's **Done**, close
button, backdrop, and <kbd>Escape</kbd> all close it and return focus to that
product's pencil button.

The toolbar's **Remove product** action removes an empty draft first; when no
empty products remain, it removes the last product.

The sample catalog payload and touch-drag support code are in the **Assets**
tab; the JavaScript reads the sample data from the preview's `demo-data` script
element.

This front-end catalog editor exports structured product data; it does not
implement checkout, inventory services, or payments.

The pencil uses a type-qualified custom action. Its per-product setup manages
dialog close and focus return; teardown closes an open dialog and removes its
listeners before SmarkForm removes that product.
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_catalog_demoValue {{{ -->{% endraw %}
{% capture examples_catalog_demoValue -%}
{
  "catalog": {
    "products": [
      {
        "name": "Linen Market Tote",
        "price": 28,
        "description": "A roomy everyday carryall in washed flax linen, with reinforced handles and a small inside pocket.",
        "stock": 18,
        "image": "data:image/svg+xml;name=linen-tote.svg;size=188;lastModified=0;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2NDAiIGhlaWdodD0iNDAwIiB2aWV3Qm94PSIwIDAgNjQwIDQwMCI+PHJlY3Qgd2lkdGg9IjY0MCIgaGVpZ2h0PSI0MDAiIGZpbGw9IiNlNmVkZTYiLz48cmVjdCB4PSIyMDUiIHk9IjE2MCIgd2lkdGg9IjIzMCIgaGVpZ2h0PSIxNzUiIHJ4PSIyMCIgZmlsbD0iI2I5Y2JiYyIvPjxwYXRoIGQ9Ik0yNTAgMTYwYzAtNzUgMTQwLTc1IDE0MCAwIiBmaWxsPSJub25lIiBzdHJva2U9IiM3MTg4N2EiIHN0cm9rZS13aWR0aD0iMTgiLz48L3N2Zz4="
      },
      {
        "name": "Speckled Stoneware Cup",
        "price": 22.5,
        "description": "Hand-finished stoneware with a soft oat glaze. Dishwasher safe; each piece has a slightly different speckle pattern.",
        "stock": 9,
        "image": "data:image/svg+xml;name=stoneware-cup.svg;size=194;lastModified=0;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2NDAiIGhlaWdodD0iNDAwIiB2aWV3Qm94PSIwIDAgNjQwIDQwMCI+PHJlY3Qgd2lkdGg9IjY0MCIgaGVpZ2h0PSI0MDAiIGZpbGw9IiNmMWU5ZGEiLz48cGF0aCBkPSJNMjMwIDEzMGgyMDBsLTIwIDE5MGMtMyAzMC0yNiA1MC04MCA1MHMtNzctMjAtODAtNTB6IiBmaWxsPSIjYzY3YjUzIi8+PHBhdGggZD0iTTQzMCAxNjBoNDBjNTAgMCA1MCA5MCAwIDkwIiBmaWxsPSJub25lIiBzdHJva2U9IiM5NjU4NGEiIHN0cm9rZS13aWR0aD0iMjAiLz48L3N2Zz4="
      },
      {
        "name": "Garden Notes Journal",
        "price": 16,
        "description": "A lay-flat, recycled-paper notebook for planting plans, sketches, and seasonal observations.",
        "stock": 24,
        "image": "data:image/svg+xml;name=garden-journal.svg;size=188;lastModified=0;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2NDAiIGhlaWdodD0iNDAwIiB2aWV3Qm94PSIwIDAgNjQwIDQwMCI+PHJlY3Qgd2lkdGg9IjY0MCIgaGVpZ2h0PSI0MDAiIGZpbGw9IiNlNWVkZTQiLz48cmVjdCB4PSIyMDAiIHk9Ijg1IiB3aWR0aD0iMjQwIiBoZWlnaHQ9IjIzMCIgcng9IjE0IiBmaWxsPSIjNjU4NTY4Ii8+PHBhdGggZD0iTTI0MCAxMzBoMTYwTTI0MCAxNjBoMTYwTTI0MCAxOTBoMTIwIiBzdHJva2U9IiNkN2U0ZDUiIHN0cm9rZS13aWR0aD0iMTAiLz48L3N2Zz4="
      }
    ]
  }
}
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_catalog_tests {{{ -->{% endraw %}
{% capture examples_catalog_tests -%}
export default async ({ expect, root, readField, writeField, page }) => {
    await expect(root).toBeVisible();
    await writeField('/catalog/products', [
        {name:'Linen Market Tote', price:28, description:'A soft linen tote.', stock:18},
        {},
        {name:'Stoneware Cup', price:22.5, description:'A hand-finished cup.', stock:9},
    ]);

    const cards = root.locator('.product-card');
    const productsFrame = root.locator('.catalog-products');
    const readGridMetrics = () => productsFrame.evaluate(node => {
        const style = getComputedStyle(node);
        const boxes = Array.from(node.querySelectorAll(':scope > .product-card'))
            .map(card => {
                const rect = card.getBoundingClientRect();
                const image = card.querySelector('.product-photo').getBoundingClientRect();
                return {
                    left:rect.left, right:rect.right, top:rect.top,
                    width:rect.width, height:rect.height,
                    imageFillsCard: image.width >= rect.width - 3
                        && image.height >= rect.height - 3,
                };
            });
        const firstRow = boxes.filter(box => Math.abs(box.top - boxes[0].top) < 1);
        return {
            // auto-fit leaves collapsed zero-width tracks in computed CSS.
            columns: style.gridTemplateColumns.trim().split(/\s+/)
                .filter(track => parseFloat(track) > 1).length,
            columnGap: parseFloat(style.columnGap),
            rowGap: parseFloat(style.rowGap),
            firstRowGap: firstRow.length > 1 ? firstRow[1].left - firstRow[0].right : null,
            frameRatio: node.getBoundingClientRect().width / node.getBoundingClientRect().height,
            firstTile: {width:boxes[0].width, height:boxes[0].height},
            imageFillsCard: boxes[0].imageFillsCard,
        };
    });
    await expect(cards).toHaveCount(3);
    expect(await readField('/catalog/products')).toEqual([
        {name:'Linen Market Tote', price:28, description:'A soft linen tote.', stock:18, image:null},
        {name:'', price:null, description:'', stock:null, image:null},
        {name:'Stoneware Cup', price:22.5, description:'A hand-finished cup.', stock:9, image:null},
    ]);
    await page.setViewportSize({width:1100, height:844});
    await page.evaluate(() => new Promise(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))
    ));
    const sparseMetrics = await readGridMetrics();
    expect(sparseMetrics.columnGap).toBeCloseTo(4.8, 1);
    expect(sparseMetrics.rowGap).toBeCloseTo(4.8, 1);
    expect(sparseMetrics.frameRatio).toBeGreaterThan(1.6);
    expect(sparseMetrics.frameRatio).toBeLessThan(2);
    expect(sparseMetrics.imageFillsCard).toBe(true);
    expect(sparseMetrics.firstRowGap).toBeCloseTo(sparseMetrics.columnGap, 0);
    const originalFrameHeight = await productsFrame.evaluate(node => node.getBoundingClientRect().height);
    const catalogToolbar = root.locator('.catalog-toolbar');
    await catalogToolbar.getByRole('button', {name:'Remove product'}).click();
    await expect(cards).toHaveCount(2);
    const fewerItemsMetrics = await readGridMetrics();
    expect(fewerItemsMetrics.firstRowGap).toBeCloseTo(fewerItemsMetrics.columnGap, 0);
    expect(fewerItemsMetrics.columnGap).toBeCloseTo(sparseMetrics.columnGap, 0);
    expect(await readField('/catalog/products/0/name')).toBe('Linen Market Tote');
    expect(await readField('/catalog/products/1/name')).toBe('Stoneware Cup');

    const first = cards.first();
    const firstPencil = first.getByRole('button', {name:'Edit product details'});
    await expect(first).toHaveJSProperty('draggable', true);
    await expect(firstPencil).not.toHaveAttribute('data-smark-role', 'drag-handle');
    await expect(first.locator('.product-photo')).toBeVisible();
    await firstPencil.click();
    const dialog = first.getByRole('dialog', {name:'Edit product details'});
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.catalog-product-count')).toHaveText('2');
    await expect(dialog.locator('input[name="name"]')).toHaveValue('Linen Market Tote');
    await expect(dialog.locator('input[name="price"]')).toHaveValue('28');
    await dialog.locator('input[name="name"]').fill('Linen Market Tote Mini');
    await dialog.locator('input[name="price"]').fill('30.5');
    await dialog.locator('textarea[name="description"]').fill('A compact linen tote.');
    await dialog.locator('input[name="stock"]').fill('12');
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(firstPencil).toBeFocused();

    await firstPencil.click();
    await dialog.getByRole('button', {name:'Close product details'}).click();
    await expect(dialog).not.toBeVisible();
    await firstPencil.click();
    await dialog.getByRole('button', {name:'Done'}).click();
    await expect(dialog).not.toBeVisible();
    await expect(firstPencil).toBeFocused();

    const second = cards.nth(1);
    const secondPencil = second.getByRole('button', {name:'Edit product details'});
    await secondPencil.click();
    const secondDialog = second.getByRole('dialog', {name:'Edit product details'});
    await expect(secondDialog).toBeVisible();
    await expect(secondDialog.locator('input[name="name"]')).toHaveValue('Stoneware Cup');
    await expect(dialog).not.toBeVisible();
    await secondDialog.getByRole('button', {name:'Done'}).click();
    await expect(secondPencil).toBeFocused();

    const dropEffect = await page.evaluate(async () => {
        const image = document.querySelector('.product-card .product-photo');
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 8;
        const context = canvas.getContext('2d');
        context.fillStyle = '#d24b43';
        context.fillRect(0, 0, 8, 8);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        const file = new File([blob], 'drop-replacement.png', {type:'image/png'});
        const transfer = {types:['Files'], files:[file], dropEffect:'none'};
        let advertisedDropEffect;
        image.addEventListener('dragover', event => {
            advertisedDropEffect = event.dataTransfer.dropEffect;
        });
        const dragover = new Event('dragover', {bubbles:true, cancelable:true});
        Object.defineProperty(dragover, 'dataTransfer', {value:transfer});
        const accepted = image.dispatchEvent(dragover);
        const drop = new Event('drop', {bubbles:true, cancelable:true});
        Object.defineProperty(drop, 'dataTransfer', {value:transfer});
        image.dispatchEvent(drop);
        return {dropEffect:advertisedDropEffect, accepted, prevented:dragover.defaultPrevented, types:Array.from(transfer.types)};
    });
    expect(dropEffect).toMatchObject({dropEffect:'copy', prevented:true});
    await expect.poll(() => readField('/catalog/products/0/image'))
        .toContain('name=drop-replacement.png');

    await catalogToolbar.getByRole('button', {name:/Add product/}).click();
    await expect(cards).toHaveCount(3);
    expect(await productsFrame.evaluate(node => node.getBoundingClientRect().height))
        .toBeCloseTo(originalFrameHeight, 0);
    const added = cards.last();
    await added.getByRole('button', {name:'Edit product details'}).click();
    const addedDialog = added.getByRole('dialog', {name:'Edit product details'});
    await expect(addedDialog.locator('.catalog-product-count')).toHaveText('3');
    await addedDialog.locator('input[name="name"]').fill('Canvas Garden Apron');
    await addedDialog.locator('input[name="price"]').fill('34.5');
    await addedDialog.locator('textarea[name="description"]').fill('A sturdy cotton apron with two deep pockets.');
    await addedDialog.locator('input[name="stock"]').fill('7');
    await addedDialog.getByRole('button', {name:'Remove product'}).click();
    await expect(cards).toHaveCount(2);
    await expect(addedDialog).not.toBeVisible();

    await cards.first().evaluate(source => {
        const target = source.parentElement.querySelectorAll('.product-card')[1];
        const targetRect = target.getBoundingClientRect();
        const dataTransfer = {setDragImage() {}};
        const fire = (type, node, clientY = 0) => {
            const event = new Event(type, {bubbles:true, cancelable:true});
            Object.defineProperty(event, 'dataTransfer', {value:dataTransfer});
            Object.defineProperty(event, 'clientY', {value:clientY});
            Object.defineProperty(event, 'offsetX', {value:0});
            node.dispatchEvent(event);
        };
        const image = source.querySelector('.product-photo');
        fire('mousedown', image);
        fire('dragstart', image);
        fire('dragover', target, targetRect.bottom - 1);
        fire('drop', target, targetRect.bottom - 1);
        fire('dragend', image);
    });
    await expect.poll(() => readField('/catalog/products/0/name')).toBe('Stoneware Cup');
    await expect.poll(() => readField('/catalog/products/1/name')).toBe('Linen Market Tote Mini');
    const exported = await readField('/catalog/products');
    expect(exported.map(({name, price, description, stock}) => ({name, price, description, stock}))).toEqual([
        {name:'Stoneware Cup', price:22.5, description:'A hand-finished cup.', stock:9},
        {name:'Linen Market Tote Mini', price:30.5, description:'A compact linen tote.', stock:12},
    ]);

    const sparseTile = (await readGridMetrics()).firstTile;
    await writeField('/catalog/products', Array.from({length:12}, (_, index) => ({
        name: `Product ${index + 1}`,
        price: index + 10,
        description: `Description for product ${index + 1}`,
        stock: index + 1,
    })));
    await expect(cards).toHaveCount(12);
    const denseMetrics = await readGridMetrics();
    expect(denseMetrics.columns).toBeGreaterThan(sparseMetrics.columns);
    expect(denseMetrics.columnGap).toBeCloseTo(sparseMetrics.columnGap, 0);
    expect(denseMetrics.firstRowGap).toBeCloseTo(denseMetrics.columnGap, 0);
    const denseTile = denseMetrics.firstTile;
    expect(denseTile.height).toBeLessThan(sparseTile.height);
    expect(denseTile.width).toBeLessThan(sparseTile.width);
    expect(await productsFrame.evaluate(node => node.getBoundingClientRect().height))
        .toBeCloseTo(originalFrameHeight, 0);

    const columnsAtWidth = async width => {
        await page.setViewportSize({width, height:844});
        await page.evaluate(() => new Promise(resolve =>
            requestAnimationFrame(() => requestAnimationFrame(resolve))
        ));
        return (await readGridMetrics()).columns;
    };
    const narrowColumns = await columnsAtWidth(360);
    const mobileToolbarFits = await catalogToolbar.evaluate(toolbar => {
        const bounds = toolbar.parentElement.getBoundingClientRect();
        return Array.from(toolbar.querySelectorAll('button')).every(button => {
            const rect = button.getBoundingClientRect();
            return rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1;
        });
    });
    expect(mobileToolbarFits).toBe(true);
    const wideColumns = await columnsAtWidth(1100);
    expect(narrowColumns).toBeLessThan(wideColumns);
};
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% include components/sampletabs_tpl.md
    formId="examples_product_catalog"
    title="Product catalog editor and picker"
    htmlSource=examples_catalog_html
    assetsSource=examples_catalog_assets
    cssSource=examples_catalog_css
    jsHead=examples_catalog_jsHead
    jsSource=examples_catalog_js
    notes=examples_catalog_notes
    demoValue=examples_catalog_demoValue
    tests=examples_catalog_tests
    showEditor=true
    selected="preview"
    minHeight=65
%}

## Adventure Tracking Planner

Plan an excursion from its origin to its destination, add route stops, and list
the organizers and participants. This is a planning form only: it does not
collect live GPS locations or provide emergency dispatch.

{% raw %}<!-- examples_adventure_html {{{ -->{% endraw %}
{% capture examples_adventure_html -%}
<div id="myForm$$">
  <main class="adventure-app" data-smark='{"type":"form","name":"trip"}'>
    <header class="adventure-heading">
      <p class="adventure-kicker">FIELD PLAN · OUTDOOR TEAM</p>
      <h2>Alpine Lake Circuit</h2>
      <p>Plan the route and keep the trip details together before setting out.</p>
    </header>

    <details class="activity-fields" data-smark='{"type":"form","name":"activity"}'>
      <summary class="activity-summary"><strong>Activity</strong><input data-smark name="title" type="text" aria-label="Trip name" placeholder="Name this excursion"></summary>
      <label data-smark>Plan notes<textarea data-smark name="description" rows="2" placeholder="Route notes, equipment, and meeting details"></textarea></label>
    </details>

    <div class="route-sequence" data-smark='{"type":"form","name":"route"}'>
      <details class="route-point route-origin" data-smark='{"type":"form","name":"origin"}'>
        <summary class="route-summary">
          <strong>Origin</strong>
          <input data-smark class="route-place" name="place" type="text" aria-label="Trailhead" placeholder="Starting place">
          <span class="route-time-summary"><span>Depart</span><input data-smark name="departure" type="datetime-local" aria-label="Departure date and time"></span>
        </summary>
        <div class="route-point-details">
          <label data-smark>City or area<input data-smark name="city" type="text"></label>
          <label data-smark>Coordinates<input data-smark name="coordinates" type="text" placeholder="Lat, Lng"></label>
        </div>
      </details>

      <section class="route-stops">
        <div class="route-list-heading">
          <div><p class="adventure-kicker">ITINERARY</p><h3>Intermediate stops</h3></div>
      <button type="button" data-smark='{"action":"addItem","context":"stops","hotkey":"+"}'>＋ Add stop</button>
        </div>
        <ul class="adventure-stop-list" data-smark='{"type":"list","name":"stops","of":"form","sortable":true,"min_items":0,"max_items":8,"export_empties":false}'>
          <li class="route-stop-row" data-smark='{"type":"form","role":"item"}'>
            <details class="route-point route-stop-details">
              <summary class="route-summary" data-smark-role="drag-handle" title="Drag this summary to reorder the stop">
                <span class="stop-position" data-smark-action="position"></span>
                <strong>Stop</strong>
                <input data-smark class="route-place" name="place" type="text" aria-label="Stop place" placeholder="Checkpoint">
                <span class="route-time-summary"><span>Arrive</span><input data-smark name="arrival" type="datetime-local" aria-label="Arrival date and time"></span>
              </summary>
              <div class="route-point-details">
                <label data-smark>City<input data-smark name="city" type="text"></label>
                <label data-smark>Coordinates<input data-smark name="coordinates" type="text" placeholder="Lat, Lng"></label>
              </div>
            </details>
            <button type="button" class="stop-remove" data-smark='{"action":"removeItem","hotkey":"-"}' title="Remove stop" aria-label="Remove stop">×</button>
          </li>
          <li class="adventure-empty" data-smark-role="empty_list">No stops added yet.</li>
        </ul>
      </section>

      <details class="route-point route-destination" data-smark='{"type":"form","name":"destination"}'>
        <summary class="route-summary">
          <strong>Destination</strong>
          <input data-smark class="route-place" name="place" type="text" aria-label="Destination" placeholder="End point">
          <span class="route-time-summary"><span>Arrive</span><input data-smark name="arrival" type="datetime-local" aria-label="Arrival date and time"></span>
        </summary>
        <div class="route-point-details">
          <label data-smark>City or area<input data-smark name="city" type="text"></label>
          <label data-smark>Coordinates<input data-smark name="coordinates" type="text" placeholder="Lat, Lng"></label>
        </div>
      </details>
    </div>

      <section class="team-card" data-smark='{"type":"form","name":"team"}'>
      <section class="team-section organizers-section">
        <div class="team-heading">
          <div><p class="adventure-kicker">RESPONSIBLE</p><h3>Organizers</h3></div>
          <button type="button" data-smark='{"action":"addItem","context":"organizers","hotkey":"+"}'>＋ Add organizer</button>
        </div>
        <ul class="adventure-team-list organizer-list" data-smark='{"type":"list","name":"organizers","of":"form","role":"jump-boundary","min_items":1,"max_items":6,"export_empties":false}'>
          <li class="team-member" data-smark='{"type":"form","role":"item"}'>
            <span class="team-position" data-smark-action="position"></span>
            <label data-smark>Name<input data-smark name="name" type="text" placeholder="Full name"></label>
            <label data-smark>Phone<input data-smark name="phone" type="tel" placeholder="Contact number"></label>
            <button type="button" data-smark='{"action":"removeItem","hotkey":"-"}' title="Remove organizer" aria-label="Remove organizer">×</button>
          </li>
        </ul>
      </section>

      <section class="team-section participants-section">
        <div class="team-heading">
          <details class="participants-fold">
            <summary><span><strong>Participants</strong><small>Optional attendees · <span data-smark='{"action":"count","context":"participants"}'></span></small></span></summary>
            <button type="button" data-smark='{"action":"addItem","context":"participants","hotkey":"+"}'>＋ Add participant</button>
            <ul class="adventure-team-list participant-list" data-smark='{"type":"list","name":"participants","of":"form","role":"jump-boundary","min_items":0,"max_items":12,"export_empties":false}'>
              <li class="team-member" data-smark='{"type":"form","role":"item"}'>
                <span class="team-position" data-smark-action="position"></span>
                <label data-smark>Name<input data-smark name="name" type="text" placeholder="Full name"></label>
                <label data-smark>Phone<input data-smark name="phone" type="tel" placeholder="Contact number"></label>
                <button type="button" data-smark='{"action":"removeItem","hotkey":"-"}' title="Remove participant" aria-label="Remove participant">×</button>
              </li>
              <li class="adventure-empty" data-smark-role="empty_list">No participants added.</li>
            </ul>
          </details>
        </div>
      </section>
    </section>
  </main>
</div>{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_adventure_css {{{ -->{% endraw %}
{% capture examples_adventure_css -%}
{{""}}#myForm$$ { max-width: 76rem; margin: 0 auto; color: #183346; font: 1rem/1.45 system-ui, sans-serif; }
{{""}}#myForm$$ *, #myForm$$ *::before, #myForm$$ *::after { box-sizing: border-box; }
{{""}}#myForm$$ .adventure-app { display: grid; gap: .55rem; padding: .7rem; border: 1px solid #cbd9dc; border-radius: 1.2rem; background: linear-gradient(145deg, #f5fbf8, #fff 60%, #eef6fa); }
{{""}}#myForm$$ .adventure-heading { padding: .5rem .75rem; border-radius: .8rem; color: #fff; background: linear-gradient(110deg, #173f4e, #26735f); }
{{""}}#myForm$$ .adventure-heading h2 { margin: .1rem 0 .2rem; font-size: 1.25rem; }
{{""}}#myForm$$ .adventure-heading p:last-child { margin: 0; color: #e2f5ee; }
{{""}}#myForm$$ .adventure-kicker { margin: 0; font-size: .72rem; font-weight: 800; letter-spacing: .12em; opacity: .8; }
{{""}}#myForm$$ .activity-fields, #myForm$$ .route-point, #myForm$$ .route-stops, #myForm$$ .team-card, #myForm$$ .team-section { min-width: 0; padding: .6rem; border: 1px solid #d5e0e1; border-radius: .8rem; background: #ffffffd9; }
{{""}}#myForm$$ h3 { margin: 0; font-size: 1.05rem; }
{{""}}#myForm$$ .adventure-app details > summary { display: flex; align-items: center; gap: .45rem; cursor: pointer; list-style: none; user-select: none; }
{{""}}#myForm$$ .adventure-app details > summary::-webkit-details-marker { display: none; }
{{""}}#myForm$$ .adventure-app details > summary::before { content: "▸"; flex: 0 0 1rem; color: #26735f; font-size: 1.1rem; transition: transform .15s ease; }
{{""}}#myForm$$ .adventure-app details[open] > summary::before { transform: rotate(90deg); }
{{""}}#myForm$$ .activity-summary strong { flex: 0 0 auto; color: #26735f; }
{{""}}#myForm$$ .activity-summary input { flex: 1 1 12rem; min-width: 0; }
{{""}}#myForm$$ .activity-fields[open] > summary { margin-bottom: .5rem; }
{{""}}#myForm$$ label { display: grid; gap: .25rem; min-width: 0; color: #536b75; font-size: .82rem; font-weight: 650; }
{{""}}#myForm$$ input, #myForm$$ select, #myForm$$ textarea { width: 100%; min-width: 0; padding: .5rem .6rem; border: 1px solid #bdcdd0; border-radius: .45rem; color: #183346; background: white; font: inherit; }
{{""}}#myForm$$ textarea { resize: vertical; }
{{""}}#myForm$$ .route-sequence { display: grid; gap: .45rem; }
{{""}}#myForm$$ .route-summary { flex-wrap: wrap; padding: .1rem; }
{{""}}#myForm$$ .route-summary > strong { flex: 0 0 auto; color: #26735f; }
{{""}}#myForm$$ .route-place { flex: 1 1 11rem; min-width: 7rem; }
{{""}}#myForm$$ .route-time-summary { display: flex; flex: 0 1 15rem; align-items: center; gap: .35rem; min-width: 11rem; color: #536b75; font-size: .78rem; font-weight: 700; }
{{""}}#myForm$$ .route-time-summary input { flex: 1 1 auto; min-width: 0; padding: .35rem; font-size: .8rem; }
{{""}}#myForm$$ .route-point[open] > summary { margin-bottom: .45rem; }
{{""}}#myForm$$ .route-point-details { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .5rem; padding: .15rem 1.45rem .1rem; }
{{""}}#myForm$$ .route-stops { padding: .65rem; }
{{""}}#myForm$$ .route-list-heading, #myForm$$ .team-heading { display: flex; align-items: center; justify-content: space-between; gap: .6rem; margin-bottom: .5rem; }
{{""}}#myForm$$ .route-list-heading > div, #myForm$$ .team-heading > div { min-width: 0; }
{{""}}#myForm$$ .route-list-heading h3, #myForm$$ .team-heading h3 { margin-top: .1rem; }
{{""}}#myForm$$ .route-list-heading button, #myForm$$ .team-heading > button { flex: 0 0 auto; white-space: nowrap; }
{{""}}#myForm$$ .adventure-stop-list, #myForm$$ .adventure-team-list { display: grid; gap: .45rem; margin: 0; padding: 0; list-style: none; }
{{""}}#myForm$$ .route-stop-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: .35rem; }
{{""}}#myForm$$ .route-stop-details { min-width: 0; padding: .6rem; }
{{""}}#myForm$$ .route-stop-details > summary[data-smark-role="drag-handle"] { cursor: grab; }
{{""}}#myForm$$ .stop-position, #myForm$$ .team-position { flex: 0 0 auto; color: #26735f; font-size: .8rem; font-weight: 800; }
{{""}}#myForm$$ .route-stop-row > .stop-remove { grid-column: 2; grid-row: 1; min-width: 2.2rem; padding: .2rem; color: #9e3b39; background: #fff2f0; }
{{""}}#myForm$$ .team-card { display: grid; gap: .7rem; }
{{""}}#myForm$$ .team-section { min-width: 0; padding: .65rem; }
{{""}}#myForm$$ .participants-fold { position: relative; display: block; flex: 1 1 auto; width: 100%; min-width: 0; }
{{""}}#myForm$$ .participants-fold > summary { justify-content: flex-start; padding-right: 10.5rem; }
{{""}}#myForm$$ .participants-fold > summary > span { display: grid; }
{{""}}#myForm$$ .participants-fold > summary small { color: #647a80; font-size: .78rem; font-weight: 500; }
{{""}}#myForm$$ .participants-fold > button { position: absolute; top: -.3rem; right: 0; white-space: nowrap; }
{{""}}#myForm$$ .participants-fold[open] .adventure-team-list { width: 100%; margin-top: .45rem; padding: 0 0 .2rem; }
{{""}}#myForm$$ .team-member { display: grid; grid-template-columns: 1.3rem minmax(0, 1fr) minmax(0, 1fr) auto; align-items: end; gap: .45rem; padding: .55rem; border: 1px solid #dce5e5; border-radius: .6rem; background: #fbfdfc; }
{{""}}#myForm$$ .team-member > button { min-width: 2.2rem; padding: .2rem; color: #9e3b39; background: #fff2f0; }
{{""}}#myForm$$ button { min-height: 2.3rem; padding: .4rem .7rem; border: 1px solid #b7cfca; border-radius: .5rem; color: #174e43; background: #eef8f3; font: inherit; font-weight: 650; cursor: pointer; }
{{""}}#myForm$$ button:hover { border-color: #26735f; background: #e0f2e9; }
{{""}}#myForm$$ .adventure-empty { color: #71858a; font-size: .85rem; }
{{""}}#myForm$$ .adventure-app button[data-hotkey] { position: relative; }
{{""}}#myForm$$ .adventure-app button[data-hotkey]::after { position: absolute; z-index: 20; bottom: calc(100% + .15rem); left: 50%; transform: translateX(-50%); padding: .12rem .35rem; border-radius: .3rem; background: #243546; color: white; content: "Ctrl+" attr(data-hotkey); font-size: .65rem; line-height: 1.2; white-space: nowrap; pointer-events: none; }
{{""}}#myForm$$ button:focus-visible, #myForm$$ input:focus-visible, #myForm$$ select:focus-visible, #myForm$$ textarea:focus-visible { outline: 3px solid #68aa91; outline-offset: 2px; }
{{""}}@media (max-width: 38rem) { #myForm$$ .route-point-details { grid-template-columns: minmax(0, 1fr); } #myForm$$ .route-time-summary { flex-basis: 100%; margin-left: 1.4rem; } #myForm$$ .route-summary > strong { margin-right: auto; } #myForm$$ .route-stop-row { grid-template-columns: minmax(0, 1fr) auto; } #myForm$$ .participants-fold > summary { padding-right: 9.5rem; } #myForm$$ .participants-fold > button { min-height: 2rem; padding: .3rem .4rem; font-size: .82rem; } #myForm$$ .team-member { grid-template-columns: 1.2rem minmax(0, 1fr) minmax(0, 1fr) auto; } }
{{""}}@media (max-width: 26rem) { #myForm$$ .route-stop-row, #myForm$$ .team-member { gap: .3rem; padding: .35rem; } #myForm$$ .team-member { grid-template-columns: 1.1rem minmax(0, 1fr) auto; } #myForm$$ .team-member label:nth-of-type(2) { grid-column: 2; grid-row: 2; } #myForm$$ .team-member > button { grid-column: 3; grid-row: 1; } }
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_adventure_js {{{ -->{% endraw %}
{% capture examples_adventure_js -%}
// The route, stops, and team are declarative nested SmarkForm components.
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_adventure_notes {{{ -->{% endraw %}
{% capture examples_adventure_notes -%}
**Try it:** Read the route in order: origin, any intermediate stops, then
destination. Each folded summary shows the place and planned date/time; expand
one for city and coordinates. Organizers are required and separate from optional
participants. Use <kbd>Ctrl</kbd>+<kbd>Enter</kbd> between those lists; it opens
the folded participant list when needed. While focused in a list, press
<kbd>Ctrl</kbd>+<kbd>+</kbd> / <kbd>Ctrl</kbd>+<kbd>-</kbd> to add or remove an
item; hold <kbd>Ctrl</kbd> to reveal the action hints. The plan does not track
live locations or dispatch help.
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_adventure_demoValue {{{ -->{% endraw %}
{% capture examples_adventure_demoValue -%}
{
  "trip": {
    "activity": {
      "title": "Alpine Lake Circuit",
      "description": "A moderate day hike with a lunch stop beside the lake."
    },
    "route": {
      "origin": {
        "place": "Pine Creek Trailhead",
        "city": "Boulder",
        "coordinates": "40.0562, -105.6154",
        "departure": "2026-09-12T07:30:00"
      },
      "stops": [
        {
          "place": "Aspen Ridge Lookout",
          "city": "Boulder County",
          "coordinates": "40.0731, -105.6402",
          "arrival": "2026-09-12T09:15:00"
        },
        {
          "place": "Blue Lake",
          "city": "Boulder County",
          "coordinates": "40.0893, -105.6721",
          "arrival": "2026-09-12T11:45:00"
        }
      ],
      "destination": {
        "place": "Pine Creek Trailhead",
        "city": "Boulder",
        "coordinates": "40.0562, -105.6154",
        "arrival": "2026-09-12T15:30:00"
      }
    },
    "team": {
      "organizers": [{"name": "Jordan Lee", "phone": "+1 555 0140"}],
      "participants": [
        {"name": "Sam Rivera", "phone": "+1 555 0141"},
        {"name": "Alex Chen", "phone": "+1 555 0142"}
      ]
    }
  }
}
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_adventure_tests {{{ -->{% endraw %}
{% capture examples_adventure_tests -%}
export default async ({ expect, root, readField, page }) => {
    await expect(root).toBeVisible();
    const emitHotkey = async (field, key) => field.evaluate((node, key) => {
        node.dispatchEvent(new KeyboardEvent('keydown', {
            key, ctrlKey: true, bubbles: true, cancelable: true,
        }));
    }, key);
    const route = root.locator('.route-sequence');
    const order = await route.locator(':scope > *').evaluateAll(nodes => nodes.map(node =>
        node.classList.contains('route-origin') ? 'origin'
        : node.classList.contains('route-stops') ? 'stops'
        : node.classList.contains('route-destination') ? 'destination'
        : 'unexpected'
    ));
    expect(order).toEqual(['origin', 'stops', 'destination']);
    await expect(route.locator('.route-origin')).not.toHaveAttribute('open', '');
    await expect(route.locator('.route-destination')).not.toHaveAttribute('open', '');
    for (const disclosure of await root.locator('.adventure-app details').all()) {
        expect(await disclosure.locator('summary').evaluate(summary =>
            getComputedStyle(summary, '::before').content
        )).toBe('"▸"');
    }

    const stops = root.locator('.adventure-stop-list > .route-stop-row');
    const addStop = root.getByRole('button', {name:'Add stop'});
    await expect(stops).toHaveCount(0);
    await addStop.click();
    expect(await stops.first().locator('summary').evaluate(summary =>
        getComputedStyle(summary, '::before').content
    )).toBe('"▸"');
    await stops.first().locator('input[name="place"]').fill('Aspen Ridge Lookout');
    await stops.first().locator('input[name="arrival"]').fill('2026-09-12T09:15');
    await addStop.click();
    await stops.nth(1).locator('input[name="place"]').fill('Blue Lake');
    await stops.nth(1).locator('input[name="arrival"]').fill('2026-09-12T11:45');
    expect(await readField('/trip/route/stops')).toHaveLength(2);
    const secondStopField = stops.nth(1).locator('input[name="place"]');
    const removeSecondStop = stops.nth(1).getByTitle('Remove stop');
    await secondStopField.focus();
    await page.keyboard.down('Control');
    await expect(addStop).toHaveAttribute('data-hotkey', '+');
    await expect(removeSecondStop).toHaveAttribute('data-hotkey', '-');
    await expect.poll(() => removeSecondStop.evaluate(button =>
        getComputedStyle(button, '::after').content.replace(/["\s]/g, '')
    )).toBe('Ctrl+-');
    await emitHotkey(secondStopField, '-');
    await page.keyboard.up('Control');
    await expect(stops).toHaveCount(1);
    expect((await readField('/trip/route/stops'))[0]).toMatchObject({
        place: 'Aspen Ridge Lookout',
        arrival: '2026-09-12T09:15:00',
    });
    await stops.first().locator('input[name="place"]').focus();
    await page.keyboard.down('Control');
    await expect(addStop).toHaveAttribute('data-hotkey', '+');
    await expect.poll(() => addStop.evaluate(button =>
        getComputedStyle(button, '::after').content.replace(/["\s]/g, '')
    )).toBe('Ctrl++');
    await emitHotkey(stops.first().locator('input[name="place"]'), '+');
    await page.keyboard.up('Control');
    await expect(stops).toHaveCount(2);

    const organizers = root.locator('.organizer-list > .team-member');
    const addOrganizer = root.getByRole('button', {name:'Add organizer'});
    await expect(organizers).toHaveCount(1);
    await expect(organizers.first().getByTitle('Remove organizer')).toBeDisabled();
    await organizers.first().locator('input[name="name"]').fill('Jordan Lee');
    await addOrganizer.click();
    await organizers.nth(1).locator('input[name="name"]').fill('Casey Morgan');
    expect(await readField('/trip/team/organizers')).toHaveLength(2);
    await organizers.nth(1).locator('input[name="name"]').focus();
    await page.keyboard.down('Control');
    await expect(addOrganizer).toHaveAttribute('data-hotkey', '+');
    await expect(organizers.nth(1).getByTitle('Remove organizer'))
        .toHaveAttribute('data-hotkey', '-');
    await page.keyboard.up('Control');
    await organizers.nth(1).getByTitle('Remove organizer').click();
    await expect(organizers).toHaveCount(1);
    await expect(organizers.first().getByTitle('Remove organizer')).toBeDisabled();

    const participantsFold = root.locator('.participants-fold');
    await expect(participantsFold).not.toHaveAttribute('open', '');
    expect(await participantsFold.locator('summary').evaluate(summary =>
        getComputedStyle(summary, '::before').content
    )).toBe('"▸"');
    await participantsFold.locator('summary').click();
    const addParticipant = root.getByRole('button', {name:'Add participant'});
    await addParticipant.click();
    const participants = root.locator('.participant-list > .team-member');
    await expect(participantsFold).toHaveAttribute('open', '');
    const participantHeadingLayout = await participantsFold.evaluate(details => {
        const title = details.querySelector(':scope > summary strong').getBoundingClientRect();
        const add = details.querySelector(':scope > button').getBoundingClientRect();
        const container = details.getBoundingClientRect();
        return {
            titleDelta: Math.abs((title.top + title.height / 2) - (add.top + add.height / 2)),
            rightInset: container.right - add.right,
        };
    });
    expect(participantHeadingLayout.titleDelta).toBeLessThan(3);
    expect(Math.abs(participantHeadingLayout.rightInset)).toBeLessThan(2);
    await participants.first().locator('input[name="name"]').fill('Sam Rivera');
    expect((await readField('/trip/team/participants'))[0].name).toBe('Sam Rivera');
    await participants.first().locator('input[name="name"]').focus();
    await page.keyboard.down('Control');
    await expect(addParticipant).toHaveAttribute('data-hotkey', '+');
    await expect(participants.first().getByTitle('Remove participant'))
        .toHaveAttribute('data-hotkey', '-');
    await page.keyboard.up('Control');

    await participantsFold.evaluate(details => { details.open = false; });
    const organizerPhone = organizers.first().locator('input[name="phone"]');
    await organizerPhone.focus();
    await page.waitForTimeout(25);
    await page.keyboard.press('Control+Enter');
    await expect(participantsFold).toHaveAttribute('open', '');
    await expect(participants.first().locator('input[name="name"]')).toBeFocused();
};
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% include components/sampletabs_tpl.md
    formId="examples_adventure_tracking"
    title="Plan an outdoor excursion"
    htmlSource=examples_adventure_html
    cssSource=examples_adventure_css
    jsSource=examples_adventure_js
    notes=examples_adventure_notes
    demoValue=examples_adventure_demoValue
    tests=examples_adventure_tests
    showEditor=true
    selected="preview"
%}

## Beach Safety Schedule

Plan seasonal beach patrols, boat coverage, and observation posts. Each service
period owns its own schedule and staff list, so the exported value follows the
same nested structure as the plan.

{% raw %}<!-- examples_beach_html {{{ -->{% endraw %}
{% capture examples_beach_html -%}
<div id="myForm$$">
  <main class="beach-app" data-smark='{"type":"form","name":"beach"}'>
    <header class="beach-heading">
      <p class="beach-kicker">COASTAL OPERATIONS · SEASON PLAN</p>
      <h2>North Shore Beach</h2>
      <p>Plan patrols, boat coverage, and observation posts for summer.</p>
    </header>

    <section class="beach-profile" data-smark='{"type":"form","name":"profile"}'>
      <label data-smark>Beach name<input data-smark name="name" type="text" placeholder="Beach or coastline"></label>
      <label data-smark>Municipality<input data-smark name="municipality" type="text"></label>
      <label data-smark>Coordinates<input data-smark name="coordinates" type="text" placeholder="Lat, Lng"></label>
      <label data-smark>Risk level<select data-smark name="risk"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
    </section>

    <section class="beach-operations" data-smark='{"type":"form","name":"operations"}'>
      <div class="periods-heading">
        <div><p class="beach-kicker">SEASONAL COVERAGE</p><h3 data-smark="label">Service periods</h3></div>
        <button type="button" data-smark='{"action":"addItem","context":"periods","hotkey":"+"}'>＋ Add period</button>
      </div>
      <ul class="beach-period-list" data-smark='{"type":"list","name":"periods","of":"form","min_items":1,"max_items":4,"sortable":true,"export_empties":false}'>
        <li class="beach-period" data-smark='{"type":"form","role":"item"}'>
      <details class="period-fold">
            <summary>
              <span class="period-number" data-smark-action="position"></span>
              <input data-smark class="period-name" name="name" type="text" placeholder="Period name" aria-label="Period name">
              <span class="period-date-range" data-smark='{"type":"form","name":"dates"}'>
                <input data-smark name="start_date" type="date" aria-label="Starts">
                <input data-smark name="end_date" type="date" aria-label="Ends">
              </span>
            </summary>
            <p class="period-instruction">Expand to edit service hours and observation posts.</p>
            <div class="period-services" data-smark='{"type":"form","name":"services"}'>
              <section class="service-panel">
                <h4>Beach patrol shifts</h4>
                <ul class="inline-shifts" data-smark='{"type":"list","name":"patrol_shifts","of":"form","min_items":0,"max_items":3}'>
                  <li class="shift-time" data-smark='{"type":"form","role":"item"}'>
                    <input data-smark name="start" type="time" aria-label="Patrol start">
                    <span aria-hidden="true">–</span>
                    <input data-smark name="end" type="time" aria-label="Patrol end">
                    <button type="button" data-smark='{"action":"removeItem","hotkey":"-"}' title="Remove patrol interval" aria-label="Remove patrol interval">×</button>
                  </li>
                  <li class="shift-empty" data-smark-role="empty_list">No patrol shifts</li>
                  <li class="shift-separator" data-smark-role="separator">, </li>
                  <li class="shift-last-separator" data-smark-role="last_separator"> and </li>
                </ul>
                <button type="button" class="add-patrol-shift" data-smark='{"action":"addItem","context":"patrol_shifts","hotkey":"+"}'>＋ Add patrol interval</button>
              </section>
              <section class="service-panel">
                <h4>Rescue boat shifts</h4>
                <ul class="inline-shifts" data-smark='{"type":"list","name":"boat_shifts","of":"form","min_items":0,"max_items":3}'>
                  <li class="shift-time" data-smark='{"type":"form","role":"item"}'>
                    <input data-smark name="start" type="time" aria-label="Boat start">
                    <span aria-hidden="true">–</span>
                    <input data-smark name="end" type="time" aria-label="Boat end">
                    <button type="button" data-smark='{"action":"removeItem","hotkey":"-"}' title="Remove boat interval" aria-label="Remove boat interval">×</button>
                  </li>
                  <li class="shift-empty" data-smark-role="empty_list">No boat shifts</li>
                  <li class="shift-separator" data-smark-role="separator">, </li>
                  <li class="shift-last-separator" data-smark-role="last_separator"> and </li>
                </ul>
                <button type="button" data-smark='{"action":"addItem","context":"boat_shifts","hotkey":"+"}'>＋ Add boat interval</button>
              </section>
            </div>
            <div class="period-observations" data-smark='{"type":"form","name":"observations"}'>
              <h4 data-smark="label">Observation posts</h4>
              <ul class="observation-list" data-smark='{"type":"list","name":"posts","of":"form","min_items":0,"max_items":6,"sortable":true,"export_empties":false}'>
                <li class="observation-post" data-smark='{"type":"form","role":"item"}'>
                  <span class="post-number" data-smark-action="position"></span>
                  <label class="post-name" data-smark>Post name<input data-smark name="name" type="text" placeholder="North tower"></label>
                  <label class="post-type" data-smark>Post type<select data-smark name="type"><option value="tower">Tower</option><option value="station">Lifeguard station</option><option value="roving">Roving patrol</option></select></label>
                  <span data-smark='{"type":"color","name":"color"}' class="post-color"><input data-smark aria-label="Post marker color"></span>
                  <label class="post-location" data-smark>Location<input data-smark name="position" type="text" placeholder="Area or coordinates"></label>
                  <button class="post-remove" type="button" data-smark='{"action":"removeItem","hotkey":"-"}' title="Remove post" aria-label="Remove post">×</button>
                </li>
                <li class="observation-empty" data-smark-role="empty_list">No observation posts</li>
              </ul>
              <button type="button" data-smark='{"action":"addItem","context":"posts","hotkey":"+"}'>＋ Add observation post</button>
            </div>
          </details>
          <button type="button" class="period-remove" data-smark='{"action":"removeItem","hotkey":"-"}' title="Remove period" aria-label="Remove period">×</button>
        </li>
      </ul>
    </section>
  </main>
</div>{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_beach_css {{{ -->{% endraw %}
{% capture examples_beach_css -%}
{{""}}#myForm$$ { max-width: 76rem; margin: 0 auto; color: #173a43; font: 1rem/1.45 system-ui, sans-serif; }
{{""}}#myForm$$ *, #myForm$$ *::before, #myForm$$ *::after { box-sizing: border-box; }
{{""}}#myForm$$ .beach-app { display: grid; gap: 1rem; padding: clamp(1rem, 3vw, 2rem); border: 1px solid #c9d8d5; border-radius: 1.2rem; background: linear-gradient(145deg, #f1f8f6, #fff 58%, #edf6fa); }
{{""}}#myForm$$ .beach-heading { padding: .5rem .75rem; border-radius: .85rem; color: #fff; background: linear-gradient(110deg, #145267, #197b72); }
{{""}}#myForm$$ .beach-heading h2 { margin: .05rem 0 .1rem; font-size: 1.1rem; }
{{""}}#myForm$$ .beach-heading p:last-child { margin: 0; color: #e2f5ef; }
{{""}}#myForm$$ .beach-kicker { margin: 0; color: #278071; font-size: .7rem; font-weight: 800; letter-spacing: .12em; }
{{""}}#myForm$$ .beach-heading .beach-kicker { color: #d3eee7; }
{{""}}#myForm$$ .beach-profile, #myForm$$ .beach-operations { padding: .5rem; border: 1px solid #d5e0df; border-radius: .85rem; background: #ffffffdc; }
{{""}}#myForm$$ .beach-profile { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .4rem; }
{{""}}#myForm$$ label { display: grid; gap: .25rem; min-width: 0; color: #526b70; font-size: .82rem; font-weight: 650; }
{{""}}#myForm$$ .beach-profile label { grid-template-columns: minmax(4.5rem, auto) minmax(0, 1fr); align-items: center; gap: .25rem; white-space: nowrap; }
{{""}}#myForm$$ input, #myForm$$ select { box-sizing: border-box; width: 100%; min-width: 0; padding: .5rem .6rem; border: 1px solid #c0d0ce; border-radius: .45rem; color: #173a43; background: white; font: inherit; }
{{""}}#myForm$$ button { min-height: 2.25rem; padding: .4rem .7rem; border: 1px solid #b7cfca; border-radius: .5rem; color: #175c58; background: #eef8f3; font: inherit; font-weight: 650; cursor: pointer; }
{{""}}#myForm$$ button:hover { border-color: #278071; background: #e1f3eb; }
{{""}}#myForm$$ .beach-app button[data-hotkey] { position: relative; }
{{""}}#myForm$$ .beach-app button[data-hotkey]::after { position: absolute; z-index: 20; bottom: calc(100% + .15rem); left: 50%; transform: translateX(-50%); padding: .12rem .35rem; border-radius: .3rem; background: #173a43; color: white; content: "Ctrl+" attr(data-hotkey); font-size: .65rem; line-height: 1.2; white-space: nowrap; pointer-events: none; }
{{""}}#myForm$$ .periods-heading, #myForm$$ .team-heading { display: flex; align-items: center; justify-content: space-between; gap: .4rem; margin-bottom: .25rem; }
{{""}}#myForm$$ .periods-heading h3 { margin: .1rem 0 0; }
{{""}}#myForm$$ .periods-heading > div { flex: 1; min-width: 0; }
{{""}}#myForm$$ .periods-heading button { flex: 0 0 auto; padding-inline: .5rem; white-space: nowrap; }
{{""}}#myForm$$ .beach-period-list, #myForm$$ .observation-list { display: grid; gap: .3rem; margin: 0; padding: 0; list-style: none; }
{{""}}#myForm$$ .beach-period { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: .25rem; padding: .3rem; border: 1px solid #dae4e2; border-radius: .75rem; background: #fbfdfc; }
{{""}}#myForm$$ .period-fold { min-width: 0; }
{{""}}#myForm$$ .period-fold > summary { display: grid; grid-template-columns: 1.1rem 1.5rem minmax(0, 1.3fr) minmax(0, 1.4fr); align-items: center; gap: .4rem; cursor: pointer; list-style: none; }
{{""}}#myForm$$ .period-fold > summary::-webkit-details-marker { display: none; }
{{""}}#myForm$$ .period-fold > summary::before { content: "▸"; color: #278071; font-size: 1.1rem; transition: transform .15s ease; }
{{""}}#myForm$$ .period-fold[open] > summary::before { transform: rotate(90deg); }
{{""}}#myForm$$ .period-fold[open] > summary { margin-bottom: .65rem; }
{{""}}#myForm$$ .period-fold > summary input { padding: .35rem .45rem; font-size: .85rem; }
{{""}}#myForm$$ .period-fold > summary .period-name { font-weight: 700; }
{{""}}#myForm$$ .period-date-range { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .3rem; min-width: 0; }
{{""}}#myForm$$ .period-number { align-self: center; color: #278071; font-size: 1.2rem; font-weight: 850; }
{{""}}#myForm$$ .beach-period > .period-remove { grid-column: 2; grid-row: 1; min-width: 2rem; padding: .2rem; color: #9c3d3b; background: #fff1ef; }
{{""}}#myForm$$ .period-services { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .75rem; }
{{""}}#myForm$$ .service-panel { min-width: 0; padding: .7rem; border: 1px solid #e0e9e7; border-radius: .65rem; background: #f5faf8; }
{{""}}#myForm$$ h4 { margin: 0 0 .5rem; font-size: .95rem; }
{{""}}#myForm$$ .inline-shifts { display: flex; flex-wrap: wrap; align-items: center; gap: .2rem; margin: 0 0 .5rem; padding: 0; list-style: none; }
{{""}}#myForm$$ .shift-time { display: inline-flex; align-items: center; gap: .25rem; }
{{""}}#myForm$$ .shift-time input { width: 7.3rem; padding: .3rem; font-size: .9rem; }
{{""}}#myForm$$ .shift-time button { min-height: 1.8rem; padding: .1rem .35rem; color: #9c3d3b; background: #fff1ef; }
{{""}}#myForm$$ .shift-empty { color: #758b8e; font-size: .85rem; }
{{""}}#myForm$$ .shift-separator, #myForm$$ .shift-last-separator { white-space: pre; color: #647a7c; }
{{""}}#myForm$$ .period-observations { display: grid; gap: .5rem; padding-top: .2rem; }
{{""}}#myForm$$ .observation-post { display: grid; grid-template-columns: 1.3rem minmax(0, 1.2fr) minmax(0, 1fr) 2.5rem; align-items: end; gap: .45rem; padding: .6rem; border: 1px solid #e1e9e8; border-radius: .6rem; background: white; }
{{""}}#myForm$$ .post-number { align-self: center; color: #278071; font-weight: 750; }
{{""}}#myForm$$ .post-name { grid-column: 2; grid-row: 1; }
{{""}}#myForm$$ .post-type { grid-column: 3; grid-row: 1; }
{{""}}#myForm$$ .post-color { grid-column: 4; grid-row: 1; }
{{""}}#myForm$$ .post-location { grid-column: 2 / 5; grid-row: 2; }
{{""}}#myForm$$ .post-remove { grid-column: 4; grid-row: 3; justify-self: end; }
{{""}}#myForm$$ .post-color { display: grid; gap: .25rem; }
{{""}}#myForm$$ .post-color input { height: 2.4rem; padding: .2rem; }
{{""}}#myForm$$ .observation-post > button { min-width: 2.1rem; padding: .2rem; color: #9c3d3b; background: #fff1ef; }
{{""}}#myForm$$ .observation-empty { color: #758b8e; font-size: .85rem; }
{{""}}#myForm$$ .beach-period-list > .adventure-empty { color: #758b8e; }
{{""}}#myForm$$ button:focus-visible, #myForm$$ input:focus-visible, #myForm$$ select:focus-visible { outline: 3px solid #70b49e; outline-offset: 2px; }
{{""}}@media (max-width: 48rem) { #myForm$$ .period-services { grid-template-columns: minmax(0, 1fr); } #myForm$$ .observation-post { grid-template-columns: 1.2rem minmax(0, 1.2fr) minmax(0, 1fr) 2.2rem; gap: .35rem; } #myForm$$ .post-color { grid-column: 4; } #myForm$$ .post-location { grid-column: 2 / 5; } #myForm$$ .post-remove { grid-column: 4; grid-row: 3; } }
{{""}}@media (max-width: 42rem) { #myForm$$ .beach-profile { grid-template-columns: repeat(2, minmax(0, 1fr)); } #myForm$$ .period-fold > summary { grid-template-columns: 1.1rem minmax(0, 1fr); } #myForm$$ .period-fold > summary .period-number { grid-column: 2; grid-row: 1; } #myForm$$ .period-fold > summary .period-name { grid-column: 2; grid-row: 2; } #myForm$$ .period-date-range { grid-column: 2; grid-row: 3; grid-template-columns: repeat(2, minmax(0, 1fr)); } #myForm$$ .period-services { grid-template-columns: minmax(0, 1fr); } }
{{""}}@media (max-width: 32rem) { #myForm$$ .beach-profile { grid-template-columns: minmax(0, 1fr); } #myForm$$ .period-fold > summary { grid-template-columns: 1.1rem minmax(0, 1fr); } #myForm$$ .period-fold > summary .period-number { grid-column: 2; grid-row: 1; } #myForm$$ .period-fold > summary .period-name { grid-column: 2; grid-row: 2; } #myForm$$ .period-date-range { grid-column: 2; grid-row: 3; grid-template-columns: repeat(2, minmax(0, 1fr)); } #myForm$$ .observation-post { grid-template-columns: 1.1rem minmax(0, 1fr) minmax(0, .8fr) 2rem; gap: .25rem; padding: .4rem; } #myForm$$ .post-color { grid-column: 4; } #myForm$$ .post-location { grid-column: 2 / 5; } #myForm$$ .post-remove { grid-column: 4; grid-row: 3; } }
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_beach_js {{{ -->{% endraw %}
{% capture examples_beach_js -%}
// Periods, time intervals, and observation posts use nested SmarkForm lists.
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_beach_notes {{{ -->{% endraw %}
{% capture examples_beach_notes -%}
**Try it:** Expand a period, then add a beach patrol interval, a boat interval,
or an observation post. Each period owns its schedule and staff. While focused
in a list, use <kbd>Ctrl</kbd>+<kbd>+</kbd> / <kbd>Ctrl</kbd>+<kbd>-</kbd> to
add or remove an item; hold <kbd>Ctrl</kbd> to reveal the available hints. The
form records a plan; it does not dispatch staff or monitor live locations.
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_beach_demoValue {{{ -->{% endraw %}
{% capture examples_beach_demoValue -%}
{
  "beach": {
    "profile": {
      "name": "North Shore Beach",
      "municipality": "Seabrook",
      "coordinates": "47.7630, -122.4410",
      "risk": "medium"
    },
    "operations": {
      "periods": [
        {
          "name": "Early summer",
          "dates": {"start_date": "2026-06-01", "end_date": "2026-07-14"},
          "services": {
            "patrol_shifts": [
              {"start": "09:00:00", "end": "13:00:00"},
              {"start": "13:30:00", "end": "18:00:00"}
            ],
            "boat_shifts": [{"start": "10:00:00", "end": "16:00:00"}]
          },
          "observations": {
            "posts": [
              {"name": "North tower", "type": "tower", "position": "North access", "color": "#e45b52"},
              {"name": "Harbor station", "type": "station", "position": "Boat launch", "color": "#3478b9"}
            ]
          }
        }
      ]
    }
  }
}
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_beach_tests {{{ -->{% endraw %}
{% capture examples_beach_tests -%}
export default async ({ expect, root, readField, page }) => {
    await expect(root).toBeVisible();
    const emitHotkey = async (field, key) => field.evaluate((node, key) => {
        node.dispatchEvent(new KeyboardEvent('keydown', {
            key, ctrlKey: true, bubbles: true, cancelable: true,
        }));
    }, key);
    const expectHotkeyOption = async (button, key) => {
        const options = JSON.parse(await button.getAttribute('data-smark'));
        expect(options.hotkey).toBe(key);
    };
    const periods = root.locator('.beach-period-list > .beach-period');
    await expect(periods).toHaveCount(1);
    const periodFold = periods.first().locator('.period-fold');
    await expect(periodFold).not.toHaveAttribute('open', '');
    expect(await periodFold.locator('summary').evaluate(summary =>
        getComputedStyle(summary, '::before').content
    )).toBe('"▸"');
    await periodFold.evaluate(details => { details.open = true; });
    const addPost = periods.first().getByRole('button', {name:'＋ Add observation post'});
    await expectHotkeyOption(root.locator('.periods-heading button'), '+');
    await expectHotkeyOption(periods.first().locator('.period-remove'), '-');
    await expectHotkeyOption(periods.first().locator('.add-patrol-shift'), '+');
    await expectHotkeyOption(periods.first().locator('.service-panel').nth(1).locator(':scope > button'), '+');
    await expectHotkeyOption(addPost, '+');
    await addPost.click();
    const posts = periods.first().locator('.observation-post');
    await expectHotkeyOption(posts.first().getByTitle('Remove post'), '-');
    const firstPostName = posts.first().locator('input[name="name"]');
    await firstPostName.focus();
    await page.keyboard.down('Control');
    await expect(addPost).toHaveAttribute('data-hotkey', '+');
    await expect(posts.first().getByTitle('Remove post')).toHaveAttribute('data-hotkey', '-');
    await expect.poll(() => posts.first().getByTitle('Remove post').evaluate(button =>
        getComputedStyle(button, '::after').content.replace(/["\s]/g, '')
    )).toBe('Ctrl+-');
    await emitHotkey(firstPostName, '+');
    await page.keyboard.up('Control');
    await expect(posts).toHaveCount(2);
    await posts.nth(1).locator('input[name="name"]').focus();
    await page.keyboard.down('Control');
    await emitHotkey(posts.nth(1).locator('input[name="name"]'), '-');
    await page.keyboard.up('Control');
    await expect(posts).toHaveCount(1);
    const postLayout = await periods.first().locator('.observation-post').first().evaluate(post => {
        const gridPosition = selector => {
            const style = getComputedStyle(post.querySelector(selector));
            return [style.gridColumnStart, style.gridColumnEnd, style.gridRowStart];
        };
        return {
            postType: gridPosition('.post-type'),
            color: gridPosition('.post-color'),
            location: gridPosition('.post-location'),
            remove: gridPosition('.post-remove'),
        };
    });
    expect(postLayout).toEqual({
        postType: ['3', 'auto', '1'],
        color: ['4', 'auto', '1'],
        location: ['2', '5', '2'],
        remove: ['4', 'auto', '3'],
    });
    const patrolList = periods.first().locator('.inline-shifts').first();
    const addPatrol = periods.first().getByRole('button', {name:'＋ Add patrol interval'});
    await addPatrol.click();
    await patrolList.locator('input[name="start"]').nth(0).fill('09:00');
    await patrolList.locator('input[name="end"]').nth(0).fill('12:00');
    await addPatrol.click();
    await patrolList.locator('input[name="start"]').nth(1).fill('13:00');
    await patrolList.locator('input[name="end"]').nth(1).fill('17:00');
    await expect(patrolList.locator('.shift-time')).toHaveCount(2);
    await expectHotkeyOption(patrolList.getByTitle('Remove patrol interval').first(), '-');
    await patrolList.locator('input[name="start"]').nth(1).focus();
    await page.keyboard.down('Control');
    await expect(addPatrol).toHaveAttribute('data-hotkey', '+');
    await expect(patrolList.getByTitle('Remove patrol interval').nth(1))
        .toHaveAttribute('data-hotkey', '-');
    await page.keyboard.up('Control');
    expect(await readField('/beach/operations/periods/0/services/patrol_shifts')).toEqual([
        {start:'09:00:00', end:'12:00:00'},
        {start:'13:00:00', end:'17:00:00'},
    ]);
    await patrolList.getByTitle('Remove patrol interval').first().click();
    await expect(patrolList.locator('.shift-time')).toHaveCount(1);
    expect(await readField('/beach/operations/periods/0/services/patrol_shifts')).toEqual([
        {start:'13:00:00', end:'17:00:00'},
    ]);

    const boatList = periods.first().locator('.inline-shifts').nth(1);
    const addBoat = periods.first().locator('.service-panel').nth(1).locator(':scope > button');
    await addBoat.click();
    await boatList.locator('input[name="start"]').fill('10:00');
    await boatList.locator('input[name="end"]').fill('16:00');
    await expectHotkeyOption(boatList.getByTitle('Remove boat interval'), '-');

    const addPeriod = root.getByRole('button', {name:'＋ Add period'});
    await addPeriod.click();
    await expect(periods).toHaveCount(2);
    await periods.nth(1).locator('input[name="name"]').fill('Late summer');
    await expectHotkeyOption(periods.nth(1).getByTitle('Remove period'), '-');
    expect((await readField('/beach/operations/periods'))[1].name).toBe('Late summer');
};
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% include components/sampletabs_tpl.md
    formId="examples_beach_safety"
    title="Plan beach patrols and observation posts"
    htmlSource=examples_beach_html
    cssSource=examples_beach_css
    jsSource=examples_beach_js
    notes=examples_beach_notes
    demoValue=examples_beach_demoValue
    tests=examples_beach_tests
    showEditor=true
    selected="preview"
%}

## Personal TODO List

A personal checklist is a classic task-management example. This version stays
focused on a single list: each task has a completion flag, priority, due date,
notes, and its own checklist. Unlike the Showcase Kanban, it does not organize
tasks into workflow columns.

{% raw %}<!-- examples_todo_html {{{ -->{% endraw %}
{% capture examples_todo_html -%}
<div id="myForm$$">
  <main class="todo-app" data-smark='{"type":"form","name":"planner"}'>
    <header class="todo-header">
      <div><p class="todo-kicker">PERSONAL PLANNER</p><h2>Today and next</h2></div>
      <span class="todo-date">Week 38 · September</span>
    </header>
    <section class="todo-board" data-smark='{"type":"form","name":"board"}'>
      <div class="todo-list-heading">
        <h3 data-smark="label">Tasks</h3>
        <strong><span data-smark='{"action":"count","context":"tasks"}'></span> items</strong>
          <button type="button" data-smark='{"action":"addItem","context":"tasks","hotkey":"+"}'>＋ Add task</button>
      </div>
      <ul class="todo-list" data-smark='{"type":"list","name":"tasks","of":"form","min_items":0,"max_items":20,"sortable":true,"export_empties":false}'>
        <li class="todo-item" data-smark='{"type":"form","role":"item"}'>
          <span class="todo-position" data-smark-action="position"></span>
          <label class="todo-complete"><input data-smark name="completed" type="checkbox" aria-label="Mark task complete"></label>
          <label class="todo-title">Task<input data-smark name="title" type="text" placeholder="What needs doing?"></label>
          <button type="button" class="todo-remove" data-smark='{"action":"removeItem","hotkey":"-"}' title="Remove task" aria-label="Remove task">×</button>
          <details class="todo-details">
            <summary>Details and checklist</summary>
            <label class="todo-priority">Priority<select data-smark name="priority"><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option></select></label>
            <label class="todo-due">Due date<input data-smark name="due_date" type="date"></label>
            <label class="todo-notes">Notes<textarea data-smark name="notes" rows="2" placeholder="Useful context"></textarea></label>
            <div class="todo-checklist" data-smark='{"type":"form","name":"checklist"}'>
              <h4>Checklist</h4>
              <ul class="todo-steps" data-smark='{"type":"list","name":"steps","of":"input","min_items":0,"max_items":8,"export_empties":false}'>
                <li data-smark='{"type":"input","name":"step"}'>
                  <input data-smark type="text" placeholder="Checklist step">
                  <button type="button" data-smark='{"action":"removeItem","hotkey":"-"}' title="Remove checklist step" aria-label="Remove checklist step">−</button>
                </li>
                <li class="todo-empty-step" data-smark-role="empty_list">No checklist steps</li>
              </ul>
              <button type="button" data-smark='{"action":"addItem","context":"steps","hotkey":"+"}'>＋ Add step</button>
            </div>
          </details>
        </li>
        <li class="todo-empty" data-smark-role="empty_list">Your task list is clear. Add a task to get started.</li>
      </ul>
    </section>
  </main>
</div>{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_todo_css {{{ -->{% endraw %}
{% capture examples_todo_css -%}
{{""}}#myForm$$ { max-width: 62rem; margin: 0 auto; color: #28334d; font: 1rem/1.45 system-ui, sans-serif; }
{{""}}#myForm$$ *, #myForm$$ *::before, #myForm$$ *::after { box-sizing: border-box; }
{{""}}#myForm$$ .todo-app { display: grid; width: 100%; min-width: 0; gap: .6rem; padding: .8rem; border: 1px solid #d5d9e3; border-radius: 1rem; background: linear-gradient(145deg, #f8f8fc, #fff 58%, #f2f6ff); }
{{""}}#myForm$$ .todo-header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: .7rem .95rem; border-radius: .8rem; color: #fff; background: linear-gradient(110deg, #313d68, #596ba4); }
{{""}}#myForm$$ .todo-header h2 { margin: .15rem 0 0; }
{{""}}#myForm$$ .todo-kicker { margin: 0; color: #dce5ff; font-size: .7rem; font-weight: 800; letter-spacing: .12em; }
{{""}}#myForm$$ .todo-date { padding: .35rem .65rem; border: 1px solid #ffffff55; border-radius: 2rem; white-space: nowrap; }
{{""}}#myForm$$ .todo-board { min-width: 0; max-width: 100%; padding: .65rem; border: 1px solid #dce0e8; border-radius: .8rem; background: #ffffffd9; }
{{""}}#myForm$$ .todo-list-heading { display: flex; align-items: center; gap: .7rem; margin-bottom: .7rem; }
{{""}}#myForm$$ .todo-list-heading h3 { margin: 0; }
{{""}}#myForm$$ .todo-list-heading strong { margin-right: auto; color: #6c7898; font-size: .85rem; }
{{""}}#myForm$$ .todo-list, #myForm$$ .todo-steps { display: grid; gap: .6rem; width: 100%; min-width: 0; max-width: 100%; margin: 0; padding: 0; list-style: none; }
{{""}}#myForm$$ .todo-list { grid-template-columns: minmax(0, 1fr); }
{{""}}#myForm$$ .todo-item { display: grid; width: 100%; min-width: 0; grid-template-columns: 1.4rem 1.5rem minmax(0, 1fr) auto; align-items: center; gap: .55rem; padding: .65rem .75rem; border: 1px solid #dfe3eb; border-radius: .7rem; background: #fff; }
{{""}}#myForm$$ .todo-position { color: #7783a0; font-size: .8rem; font-weight: 750; }
{{""}}#myForm$$ .todo-complete { display: flex; place-content: center; }
{{""}}#myForm$$ .todo-complete input { width: 1.1rem; height: 1.1rem; accent-color: #497a62; }
{{""}}#myForm$$ .todo-item label { display: grid; gap: .2rem; min-width: 0; color: #6a7184; font-size: .78rem; font-weight: 650; }
{{""}}#myForm$$ .todo-item input[type="text"], #myForm$$ .todo-item input[type="date"], #myForm$$ .todo-item select, #myForm$$ .todo-item textarea { width: 100%; min-width: 0; padding: .4rem .5rem; border: 1px solid #cfd5df; border-radius: .4rem; color: #28334d; background: #fff; font: inherit; }
{{""}}#myForm$$ .todo-title { grid-column: 3; grid-row: 1; }
{{""}}#myForm$$ .todo-title input { font-size: 1rem !important; font-weight: 700; }
{{""}}#myForm$$ .todo-remove { grid-column: 4; grid-row: 1; min-width: 2.2rem; padding: .2rem; color: #a34040; background: #fff1ef; }
{{""}}#myForm$$ .todo-app button[data-hotkey] { position: relative; }
{{""}}#myForm$$ .todo-app button[data-hotkey]::after { position: absolute; z-index: 20; bottom: calc(100% + .15rem); left: 50%; transform: translateX(-50%); padding: .12rem .35rem; border-radius: .3rem; background: #28334d; color: white; content: "Ctrl+" attr(data-hotkey); font-size: .65rem; line-height: 1.2; white-space: nowrap; pointer-events: none; }
{{""}}#myForm$$ .todo-details { display: grid; grid-column: 2 / -1; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .55rem; width: 100%; min-width: 0; max-width: 100%; }
{{""}}#myForm$$ .todo-details > summary { display: flex; grid-column: 1 / -1; align-items: center; gap: .4rem; color: #53658f; font-size: .82rem; font-weight: 700; cursor: pointer; list-style: none; }
{{""}}#myForm$$ .todo-details > summary::-webkit-details-marker { display: none; }
{{""}}#myForm$$ .todo-details > summary::before { content: "▸"; flex: 0 0 .9rem; color: #596ba4; font-size: 1rem; transition: transform .15s ease; }
{{""}}#myForm$$ .todo-details[open] > summary::before { transform: rotate(90deg); }
{{""}}#myForm$$ .todo-notes { grid-column: 1 / -1; }
{{""}}#myForm$$ .todo-checklist { display: grid; grid-column: 1 / -1; gap: .45rem; width: 100%; min-width: 0; max-width: 100%; padding: .65rem; border-radius: .5rem; background: #f5f7fb; }
{{""}}#myForm$$ .todo-checklist h4 { margin: 0; font-size: .85rem; }
{{""}}#myForm$$ .todo-steps { gap: .3rem; }
{{""}}#myForm$$ .todo-steps > li[data-smark] { display: flex; align-items: center; gap: .35rem; min-width: 0; max-width: 100%; }
{{""}}#myForm$$ .todo-steps input { flex: 1; }
{{""}}#myForm$$ .todo-steps button { padding: .15rem .4rem; color: #a34040; background: #fff1ef; }
{{""}}#myForm$$ .todo-empty, #myForm$$ .todo-empty-step { color: #7783a0; font-size: .85rem; }
{{""}}#myForm$$ button { min-height: 2.2rem; padding: .4rem .7rem; border: 1px solid #c3ccdd; border-radius: .5rem; color: #34446f; background: #f5f7fd; font: inherit; font-weight: 650; cursor: pointer; }
{{""}}#myForm$$ button:hover { border-color: #596ba4; background: #edf1fc; }
{{""}}#myForm$$ button:focus-visible, #myForm$$ input:focus-visible, #myForm$$ select:focus-visible, #myForm$$ textarea:focus-visible { outline: 3px solid #8396cf; outline-offset: 2px; }
{{""}}@media (max-width: 42rem) { #myForm$$ .todo-item { grid-template-columns: 1.2rem 1.4rem minmax(0, 1fr) auto; } #myForm$$ .todo-details { grid-column: 2 / 5; } }
{{""}}@media (max-width: 25rem) { #myForm$$ .todo-header { align-items: flex-start; flex-direction: column; } #myForm$$ .todo-list-heading { flex-wrap: wrap; } #myForm$$ .todo-details { grid-template-columns: minmax(0, 1fr); } #myForm$$ .todo-details > summary, #myForm$$ .todo-notes, #myForm$$ .todo-checklist { grid-column: 1; } }
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_todo_js {{{ -->{% endraw %}
{% capture examples_todo_js -%}
// Tasks and their checklist steps are nested declarative lists.
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_todo_notes {{{ -->{% endraw %}
{% capture examples_todo_notes -%}
**Try it:** Mark a task complete. Expand its details to change priority, set a
due date, add notes, and manage checklist steps. Drag the ⠿ position number to
reorder tasks. Use <kbd>Ctrl</kbd>+<kbd>+</kbd> / <kbd>Ctrl</kbd>+<kbd>-</kbd>
in the task or checklist list to add and remove entries; hold <kbd>Ctrl</kbd> to
reveal the hints. This is a personal checklist with nested steps. For a
multi-column team workflow, see the
[Project Kanban]({{ "/showcase_examples/examples" | relative_url }}#project-kanban).
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_todo_demoValue {{{ -->{% endraw %}
{% capture examples_todo_demoValue -%}
{
  "planner": {
    "board": {
      "tasks": [
        {
          "completed": false,
          "title": "Confirm the picnic site",
          "priority": "high",
          "due_date": "2026-09-10",
          "notes": "Check the covered area in case of rain.",
          "checklist": {"steps": ["Call the park office", "Confirm the reservation"]}
        }
      ]
    }
  }
}
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% raw %}<!-- examples_todo_tests {{{ -->{% endraw %}
{% capture examples_todo_tests -%}
export default async ({ expect, root, readField, page }) => {
    await expect(root).toBeVisible();
    const emitHotkey = async (field, key) => field.evaluate((node, key) => {
        node.dispatchEvent(new KeyboardEvent('keydown', {
            key, ctrlKey: true, bubbles: true, cancelable: true,
        }));
    }, key);
    const tasks = root.locator('.todo-list > .todo-item');
    await expect(tasks).toHaveCount(0);
    const addTask = root.getByRole('button', {name:'＋ Add task'});
    await addTask.click();
    await expect(tasks).toHaveCount(1);
    await tasks.first().locator('input[name="title"]').fill('Prepare the gear list');
    await tasks.first().locator('input[name="title"]').focus();
    await page.keyboard.down('Control');
    await expect(addTask).toHaveAttribute('data-hotkey', '+');
    await expect(tasks.first().getByTitle('Remove task')).toHaveAttribute('data-hotkey', '-');
    await expect.poll(() => addTask.evaluate(button =>
        getComputedStyle(button, '::after').content.replace(/["\s]/g, '')
    )).toBe('Ctrl++');
    await emitHotkey(tasks.first().locator('input[name="title"]'), '+');
    await page.keyboard.up('Control');
    await expect(tasks).toHaveCount(2);
    await tasks.nth(1).locator('input[name="title"]').fill('Pick up water');
    await tasks.nth(1).locator('input[name="title"]').focus();
    await page.keyboard.down('Control');
    await expect(tasks.nth(1).getByTitle('Remove task')).toHaveAttribute('data-hotkey', '-');
    await emitHotkey(tasks.nth(1).locator('input[name="title"]'), '-');
    await page.keyboard.up('Control');
    await expect(tasks).toHaveCount(1);
    const taskDetails = tasks.first().locator('.todo-details');
    const readTodoWidths = () => root.locator('.todo-app').evaluate(app => {
        const width = selector => app.querySelector(selector).getBoundingClientRect().width;
        return {
            app:app.getBoundingClientRect().width,
            board:width('.todo-board'),
            list:width('.todo-list'),
            item:width('.todo-item'),
            document:document.documentElement.scrollWidth,
        };
    });
    const collapsedWidths = await readTodoWidths();
    const collapsedWidth = await tasks.first().evaluate(node => node.getBoundingClientRect().width);
    expect(await taskDetails.locator('summary').evaluate(summary =>
        getComputedStyle(summary, '::before').content
    )).toBe('"▸"');
    await taskDetails.evaluate(details => { details.open = true; });
    const expandedWidth = await tasks.first().evaluate(node => node.getBoundingClientRect().width);
    expect(Math.abs(expandedWidth - collapsedWidth)).toBeLessThan(1);
    const expandedEmptyChecklistWidths = await readTodoWidths();
    for (const key of Object.keys(collapsedWidths)) {
        expect(Math.abs(expandedEmptyChecklistWidths[key] - collapsedWidths[key])).toBeLessThan(1);
    }
    await tasks.first().locator('select[name="priority"]').selectOption('high');
    await tasks.first().locator('input[name="completed"]').check();
    const addStep = tasks.first().getByRole('button', {name:'＋ Add step'});
    await addStep.click();
    const stepFields = tasks.first().locator('.todo-steps input[type="text"]');
    const expandedWithEmptyStepWidths = await readTodoWidths();
    for (const key of Object.keys(collapsedWidths)) {
        expect(Math.abs(expandedWithEmptyStepWidths[key] - collapsedWidths[key])).toBeLessThan(1);
    }
    await stepFields.first().fill('Pack the first-aid kit');
    const expandedWithChecklistWidths = await readTodoWidths();
    for (const key of Object.keys(collapsedWidths)) {
        expect(Math.abs(expandedWithChecklistWidths[key] - collapsedWidths[key])).toBeLessThan(1);
    }
    await stepFields.first().focus();
    await page.keyboard.down('Control');
    await expect(addStep).toHaveAttribute('data-hotkey', '+');
    await expect(tasks.first().locator('.todo-steps').getByTitle('Remove checklist step').first())
        .toHaveAttribute('data-hotkey', '-');
    await emitHotkey(stepFields.first(), '+');
    await page.keyboard.up('Control');
    await expect(stepFields).toHaveCount(2);
    const expandedWithSecondStepWidths = await readTodoWidths();
    for (const key of Object.keys(collapsedWidths)) {
        expect(Math.abs(expandedWithSecondStepWidths[key] - collapsedWidths[key])).toBeLessThan(1);
    }
    await stepFields.nth(1).fill('Pack water');
    const expandedWithTwoChecklistItemsWidths = await readTodoWidths();
    for (const key of Object.keys(collapsedWidths)) {
        expect(Math.abs(expandedWithTwoChecklistItemsWidths[key] - collapsedWidths[key])).toBeLessThan(1);
    }
    await stepFields.nth(1).focus();
    await page.keyboard.down('Control');
    await emitHotkey(stepFields.nth(1), '-');
    await page.keyboard.up('Control');
    await expect(stepFields).toHaveCount(1);
    expect(await readField('/planner/board/tasks/0')).toMatchObject({
        title:'Prepare the gear list',
        priority:'high',
        completed:true,
        checklist:{steps:['Pack the first-aid kit']},
    });
    await addTask.click();
    await tasks.nth(1).locator('input[name="title"]').fill('Pick up water');
    await tasks.nth(1).getByTitle('Remove task').click();
    await expect(tasks).toHaveCount(1);
    expect((await readField('/planner/board/tasks'))[0].title).toBe('Prepare the gear list');
};
{%- endcapture %}{% raw %}<!-- }}} -->{% endraw %}

{% include components/sampletabs_tpl.md
    formId="examples_personal_todo"
    title="A personal TODO list with nested checklists"
    htmlSource=examples_todo_html
    cssSource=examples_todo_css
    jsSource=examples_todo_js
    notes=examples_todo_notes
    demoValue=examples_todo_demoValue
    tests=examples_todo_tests
    showEditor=true
    selected="preview"
%}

{: .hint }
> The earlier standalone forms are preserved in the
> [Legacy Examples archive]({{ "/showcase_examples/legacy_examples" | relative_url }}).
> It is hidden from navigation and search and is no longer maintained.
