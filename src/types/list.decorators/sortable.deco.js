// types/list.decorators/sortable.deco.js
// ======================================

import {mutex, sym_mutex_key} from "../../decorators/mutex.deco.js";
import {collectPrefixedOptions, parseJSON} from "../../lib/helpers.js";

// Selector for interactive fields where a drag should not start.
const INTERACTIVE_FIELDS_SELECTOR = "input, textarea, select, button, a, [contenteditable='true']";

// A SmarkForm label is the default drag handle. Authors may assign the
// `drag-handle` role to another element, including an interactive control.
const DRAG_HANDLE_CANDIDATE_SELECTOR = [
    "[data-smark-label]",
    "[data-smark]",
    "[data-smark-role]",
].join(", ");

function _hasRole(node, role) {//{{{
    const options = {
        ...(parseJSON(node.getAttribute("data-smark")) || {}),
        ...collectPrefixedOptions(node),
    };
    return options.role === role;
};//}}}

function _isDragHandle(node) {//{{{
    return node.hasAttribute("data-smark-label")
        || _hasRole(node, "drag-handle");
};//}}}

function _closestDragHandle(target, itemRoot) {//{{{
    let node = target?.nodeType === 1 ? target : target?.parentElement;
    while (node) {
        if (_isDragHandle(node)) return node;
        if (node === itemRoot) break;
        node = node.parentElement;
    };
    return null;
};//}}}

// Module-level cross-list drag state.  Set by the source list during
// dragstart, extended by the target list during drop, consumed by the
// source list during dragend.  Only one native drag can be active at a
// time, so a single shared object is safe.
let _crossListDrop = {
    sourceList: null,   // list instance that initiated the drag
    target_list: null,   // list instance where the drop landed (different from sourceList)
    to: null,           // target component in the destination list (null = append)
    position: "after",  // "before" or "after" relative to `to`
};

function snapshotDisclosureState(itemNode) {//{{{
    if (! itemNode) return null;
    const details = [
        ...(itemNode.tagName === "DETAILS" ? [itemNode] : []),
        ...itemNode.querySelectorAll("details"),
    ];
    return details.map(node => node.open);
};//}}}

function restoreDisclosureState(itemNode, state) {//{{{
    if (! itemNode || ! Array.isArray(state)) return;
    const details = [
        ...(itemNode.tagName === "DETAILS" ? [itemNode] : []),
        ...itemNode.querySelectorAll("details"),
    ];
    // Same-list moves clone the same template and import the same data. If a
    // custom render changes its disclosure structure during import, avoid
    // applying unrelated states by position.
    if (details.length !== state.length) return;
    details.forEach((node, index) => { node.open = state[index]; });
};//}}}

export const sortable = function list_sortable_decorator(target, {kind}) {
    if (kind == "class") {
        return class sortableTarget extends target {
            async render(...args) {//{{{
                const retv = await super.render(...args);
                const me = this;

                me.sortable = !!me.options.sortable;
                // moving_depth: 0 / false = disabled, true = Infinity, N = max sibling distance
                const raw = me.options.moving_depth;
                me.moving_depth = raw === true ? Infinity : (Number(raw) || 0);
                me._dragEnabled = me.sortable || me.moving_depth > 0;

                // Whether the item template resolves to a file-capable type
                // (one providing the `acquire` batch acquisition contract).
                const tplController = me.tplType ? me.types[me.tplType] : null;
                const fileCapable = !! (
                    tplController
                    && typeof tplController.acquire === "function"
                );

                // OS file-drop interception for file-capable lists.  Wired
                // OUTSIDE the _dragEnabled gate so it works automatically even
                // when the list isn't sortable (spec §10).  OS file drops never
                // collide with internal drag handling: they arrive with
                // dataTransfer.files present, while SmarkForm internal
                // reordering never populates files.  The list-level `file_drop`
                // option (default true) is the escape hatch.
                if (fileCapable) {
                    me.targetNode.addEventListener("dragover", e => e.preventDefault());
                    me.targetNode.addEventListener("drop", e => {
                        if (
                            e.dataTransfer?.files?.length > 0
                            && me.options.file_drop !== false
                        ) {
                            e.preventDefault();
                            void me._addFiles(Array.from(e.dataTransfer.files));
                        };
                    });
                };

                if (me._dragEnabled) {
                    me.templates.item.setAttribute("draggable", "true");

                    let dragSource = null;
                    let dragDest = null;
                    let _sameListPosition = "after";

                    let lastMousedownTarget = null;
                    me.targetNode.addEventListener("mousedown", e => {
                        lastMousedownTarget = e.target;
                    }, { capture: true, passive: true });

                    me.targetNode.addEventListener("dragstart", e => {
                        if (dragSource === null) {
                            let itemRoot = e.target;
                            while (
                                itemRoot.parentElement
                                && itemRoot.parentElement !== me.targetNode
                            ) {
                                itemRoot = itemRoot.parentElement;
                            };

                            const handles = _dragHandles(itemRoot);
                            if (handles.length > 0) {
                                const handle = _closestDragHandle(lastMousedownTarget, itemRoot);
                                if (!handle) {
                                    e.preventDefault();
                                    return;
                                };
                                const interactive = lastMousedownTarget?.closest(INTERACTIVE_FIELDS_SELECTOR);
                                if (interactive && interactive !== handle) {
                                    e.preventDefault();
                                    return;
                                };
                            } else {
                                if (lastMousedownTarget?.closest(INTERACTIVE_FIELDS_SELECTOR)) {
                                    e.preventDefault();
                                    return;
                                };
                            };

                            dragSource = itemRoot;
                            _crossListDrop.sourceList = me;
                            _crossListDrop.target_list = null;
                            e.stopPropagation();
                            me.getComponent(dragSource)?.focus();

                            const _ghostEl = itemRoot.querySelector('summary') || itemRoot;
                            e.dataTransfer.setDragImage(
                                _ghostEl,
                                Math.min(e.offsetX ?? 16, _ghostEl.offsetWidth  - 4),
                                Math.round(_ghostEl.offsetHeight / 2),
                            );
                        } else {
                            e.preventDefault();
                        };
                    });
                    me.targetNode.addEventListener("dragover", e => e.preventDefault());
                    me.targetNode.addEventListener("drop", e => {
                        if (dragSource) {
                            let target = e.target;
                            while (
                                target.parentElement
                                && target.parentElement != dragSource.parentElement
                            ) target = target.parentElement;
                            const targetComp = me.getComponent(target);
                            // Fall back to the source item if drop target is not a
                            // regular list item (e.g. header/footer/container).
                            const fallback = (
                                targetComp && !isNaN(Number(targetComp.name ?? ""))
                                ? target
                                : dragSource
                            );
                            const rect = fallback.getBoundingClientRect();
                            dragDest = fallback;
                            _sameListPosition = (
                                e.clientY < rect.top + rect.height / 2
                                ? "before" : "after"
                            );
                            e.stopPropagation();
                        } else if (
                            _crossListDrop.sourceList
                            && _crossListDrop.sourceList !== me
                        ) {
                            let target = e.target;
                            while (
                                target.parentElement
                                && target.parentElement !== me.targetNode
                            ) target = target.parentElement;
                            const targetComp = (
                                target !== me.targetNode
                                ? me.getComponent(target)
                                : null
                            );
                            // If the target is not a regular list item (e.g.
                            // header, footer, or the list container itself),
                            // insert at the end.
                            const targetName = String(targetComp?.name ?? "");
                            _crossListDrop.target_list = me;
                            _crossListDrop.to = (
                                targetComp && !isNaN(Number(targetName))
                                ? targetComp
                                : null
                            );
                            // Insert before or after based on mouse vertical
                            // position. When dropping on a non-item
                            // (to === null), always append.
                            if (_crossListDrop.to) {
                                const rect = target.getBoundingClientRect();
                                _crossListDrop.position = (
                                    e.clientY < rect.top + rect.height / 2
                                    ? "before" : "after"
                                );
                            } else {
                                _crossListDrop.position = "after";
                            }
                            // The inner list is the real drop target. Stop the
                            // event so an enclosing sortable list does not
                            // overwrite _crossListDrop with itself (which broke
                            // cross-list drags between nested lists, e.g. the
                            // school_groups showcase).
                            e.stopPropagation();
                        };
                    });
                    me.targetNode.addEventListener("dragend", async e => {
                        if (dragDest) {
                            await me.move({
                                from: me.getComponent(dragSource),
                                to: me.getComponent(dragDest),
                                position: _sameListPosition,
                            });
                            e.stopPropagation();
                        } else if (
                            _crossListDrop.target_list
                            && _crossListDrop.target_list !== me
                        ) {
                            await me.move({
                                from: me.getComponent(dragSource),
                                to: _crossListDrop.to,
                                target_list: _crossListDrop.target_list,
                                position: _crossListDrop.position,
                            });
                            e.stopPropagation();
                        };
                        dragSource = null;
                        dragDest = null;
                        _sameListPosition = "after";
                        _crossListDrop.sourceList = null;
                        _crossListDrop.target_list = null;
                        _crossListDrop.to = null;
                        _crossListDrop.position = "after";
                    });
                } else {
                    me.templates.item.setAttribute("draggable", "false");
                };

                return retv;
            };//}}}
            @mutex("list_mutating")
            async move(options = {}) {//{{{
                const me = this;
                let { from, to, target_list, position: explicitPosition } = options;
                const ongoingKey = options[sym_mutex_key];

                if (from === null) return;
                if (to === null && !target_list) return;
                if (to && Number(from.name) === Number(to.name) && (!target_list || target_list === me)) return;

                const destList = target_list || me;
                const disclosureState = destList === me
                    ? snapshotDisclosureState(from.targetNode)
                    : null;

                // Same-list: only allowed when sortable is enabled
                if (destList === me && !me.sortable) return;

                const srcDepthNum = me.moving_depth === true ? Infinity : (me.moving_depth || 0);
                const dstDepthNum = destList.moving_depth === true ? Infinity : (destList.moving_depth || 0);

                // Cross-list: enforce sibling distance limits
                if (destList !== me) {
                    // A transfer must preserve the source list's lower bound
                    // and must not remove the item before a full target rejects
                    // insertion.
                    if (me.children.length <= me.min_items) return;
                    if (destList.children.length >= destList.max_items) return;
                    const dist = siblingDistance(me, destList);
                    if (dist > srcDepthNum || dist > dstDepthNum) return;
                    // Force append when destination is not sortable
                    if (!destList.sortable) {
                        to = null;
                        explicitPosition = "after";
                    };
                };

                const fromi = Number(from.name);
                const position = explicitPosition || (
                    to === undefined ? "before"
                    : destList !== me ? "after"
                    : fromi < Number(to.name) ? "after"
                    : "before"
                );

                // 1. Export item data (preserve empties)
                const data = await from.export(null, {silent: true, export_empties: true});

                // 2. Remove from source
                await me.removeItem(null, {
                    target: from,
                    silent: true,
                    focus: false,
                    failback: "none",
                    [sym_mutex_key]: ongoingKey,
                });

                const restoreSource = async () => {
                    const restoreTarget = me.children[fromi] || null;
                    const restoredItem = await me.addItem(null, {
                        target: restoreTarget,
                        position: restoreTarget ? "before" : "after",
                        silent: true,
                        focus: false,
                        [sym_mutex_key]: ongoingKey,
                    });
                    await restoredItem?.import(data, {silent: true, set_default: false});
                };

                // 3. Insert into destination
                let newItem;
                try {
                    newItem = await destList.addItem(null, {
                        target: to,
                        position,
                        silent: true,
                        focus: false,
                        ...(destList === me ? { [sym_mutex_key]: ongoingKey } : {}),
                    });
                    if (!newItem) {
                        await restoreSource();
                        return;
                    };

                    // 4. Restore the data. Keep this inside the transaction so
                    // an import failure removes the partial destination row
                    // and reinstates the original source item.
                    await newItem.import(data, {silent: true, set_default: false});
                    // Same-list reordering recreates the item from its
                    // template, so keep native disclosure UI state alongside
                    // the data that the SmarkForm export/import preserves.
                    restoreDisclosureState(newItem.targetNode, disclosureState);
                } catch (error) {
                    if (newItem) await destList.removeItem(null, {
                        target: newItem,
                        silent: true,
                        focus: false,
                        failback: "none",
                        ...(destList === me ? { [sym_mutex_key]: ongoingKey } : {}),
                    });
                    await restoreSource();
                    throw error;
                };

                // 5. Restore focus to the moved item
                if (
                    me.renderedSync
                    && !options.silent
                    && options.focus !== false
                ) newItem?.focus();

            };//}}}
            async renum() {//{{{
                const me = this;
                const result = await super.renum();
                if (me._dragEnabled) {
                    me.children.forEach(c => _applyDraggable(me, c.targetNode));
                };
                return result;
            };//}}}
        };
    };
};

/**
 * Ensure the item root is draggable and apply cursor hints to any label
 * handles inside it.
 *
 * The item root (<li>) is always the draggable element — NOT the individual
 * label handles.  The recommended drag-handle pattern is to use the <summary>
 * element itself as the SmarkForm label:
 *   <summary data-smark='{"type":"label"}'>
 * This lets the entire summary row act as the drag handle while interactive
 * descendants (inputs, buttons) are excluded by the dragstart guard.  The
 * <summary> also provides the native disclosure triangle and fold/unfold on
 * click, so no additional CSS workarounds are needed for those features.
 *
 * Origin validation (restrict drag to handle / block interactive fields) is
 * done in the dragstart listener via the lastMousedownTarget tracker.
 *
 * Items with no label handles retain the original whole-item-draggable
 * behaviour (backward-compatible).
 */
function _applyDraggable(me, itemRoot) {
    // Item root is always the draggable element.
    itemRoot.setAttribute("draggable", "true");
    // Apply grab cursor to any label handles as a visual hint.
    const handles = _dragHandles(itemRoot);
    handles.forEach(h => _applyCursorGrab(h));
};

function _dragHandles(itemRoot) {
    return [
        ...(_isDragHandle(itemRoot) ? [itemRoot] : []),
        ...itemRoot.querySelectorAll(DRAG_HANDLE_CANDIDATE_SELECTOR),
    ].filter(_isDragHandle);
}

/**
 * Set cursor:grab on a drag-handle element unless the cursor has already
 * been explicitly customised via an inline style or a CSS rule other than
 * the browser default.
 */
function _applyCursorGrab(handle) {
    if (handle.style.cursor) return; // inline style already set — don't override
    try {
        const computed = getComputedStyle(handle).cursor;
        if (computed === "auto" || computed === "default") {
            handle.style.cursor = "grab";
        };
    } catch (_e) {
        // Not in a browser context (e.g. unit-test environment) — skip.
    };
};

/**
 * Compute the sibling distance between two components in the component tree.
 *
 * Distance is the number of levels remaining from the first divergent ancestor
 * pair that both have numeric names (i.e. are list items). Components in the
 * same list have distance 0. Components whose ancestor paths have different
 * lengths, or whose first divergent ancestors are not both list items, are
 * considered incompatible (returns Infinity).
 *
 * Shared by dragging and the list movement-action decorator so both interfaces
 * enforce the same structural compatibility and `moving_depth` limits.
 */
export function siblingDistance(a, b) {
    if (a === b) return 0;

    function ancestors(comp) {
        const path = [];
        let c = comp;
        while (c) {
            path.unshift(c);
            c = c.parent;
        };
        return path;
    };

    const aPath = ancestors(a);
    const bPath = ancestors(b);

    if (aPath.length !== bPath.length) return Infinity;

    let i = 0;
    while (i < aPath.length && aPath[i] === bPath[i]) i++;
    if (i === aPath.length) return 0;

    const aName = String(aPath[i].name ?? "");
    const bName = String(bPath[i].name ?? "");
    // Allow cross-list drag when both lists share the same mixin template
    // (identified by data-sf-tpl set on the template root before cloning).
    const aTpl = a.targetNode?.dataset?.sfTpl;
    const bTpl = b.targetNode?.dataset?.sfTpl;
    if (aTpl && bTpl && aTpl === bTpl) return 0;
    if (isNaN(Number(aName)) || isNaN(Number(bName))) return Infinity;

    return aPath.length - i;
};
