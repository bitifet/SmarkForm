// lib/clear_triggers.js
// =====================

// Keeps value-clearing triggers disabled when there is nothing left to clear.
// Two built-in action forms are covered:
//   * {"action":"clear"} — disabled while the resolved context isEmpty()
//   * {"action":"removeItem","failback":"clear"} — disabled at min_items when
//     the item that would be cleared is empty (otherwise removal is available)
//
// The count/min/max policy for add/remove/move triggers stays in
// src/types/list.decorators/smartdisabling.deco.js and
// src/types/list.decorators/move_actions.deco.js.

async function _clearTargetOf(options) {
    const {action, context, target, failback, preserve_non_empty} = options || {};
    if (!context) return null;
    if (action === "clear") return context;
    if (action !== "removeItem" || failback !== "clear") return null;
    // Above min_items, removeItem removes an item instead of clearing it.
    if (!Array.isArray(context.children) || context.children.length > context.min_items) {
        return null;
    };
    // Mirror removeItem's target selection so the enabled state matches the
    // item that would actually be cleared.
    let selected = target;
    if (!selected && preserve_non_empty) for (
        const child of [...context.children].reverse()
    ) if (await child.isEmpty()) {
        selected = child;
        break;
    };
    if (!selected) selected = context.children[context.children.length - 1];
    return selected || null;
}

async function _isCleared(target) {
    if (!!target && typeof target.isEmpty === "function" && await target.isEmpty()) {
        return true;
    };
    const sig = clearedSignatures.get(target);
    if (sig === undefined || typeof target.export !== "function") return false;
    try {
        return sig === signature(await target.export(null, {silent: true}));
    } catch { return false; };
}

async function _disabledForClear(options) {
    // A multi-context wildcard trigger is useful if at least one of its
    // contexts has something to clear. Returns null when no clear target
    // applies (e.g. removeItem above min_items), leaving count-based
    // disabling rules untouched.
    let hasClearTarget = false;
    for (const task of options._triggerContexts || [options]) {
        const target = await _clearTargetOf(task);
        if (!target) continue;
        hasClearTarget = true;
        if (! await _isCleared(target)) return false;
    };
    return hasClearTarget ? true : null;
}

export async function updateClearTriggers(root) {
    for (const component of root.getAllTriggers()) {
        const action = component.options.action;
        if (typeof action !== "string" || action.includes(':')) continue;
        const options = component.getTriggerArgs?.();
        if (!options) continue;
        const tasks = options._triggerContexts || [options];
        if (!tasks.some(t => t.action === "clear"
            || (t.action === "removeItem" && t.failback === "clear"))) continue;
        const disabled = await _disabledForClear(options);
        if (disabled !== null) component.targetNode.disabled = disabled;
    };
}

// Some fields always carry a non-empty default that clear() cannot remove
// (e.g. <input type="color" value="#3498db"> or a nested form's own default).
// Remember the exported state right after each clear() so a subsequent clear
// can be identified as a no-op even when isEmpty() is false.
const clearedSignatures = new WeakMap();

function signature(value) {
    try { return JSON.stringify(value); } catch { return null; };
}

export async function recordClearedState(component) {
    if (!component || typeof component.export !== "function") return;
    try {
        clearedSignatures.set(
            component
            , signature(await component.export(null, {silent: true}))
        );
    } catch { /* Custom exporters: fall back to isEmpty() alone. */ };
    for (const child of Object.values(component.children || {})) {
        await recordClearedState(child);
    };
}

export function beginListMutation(root) {
    if (!root) return;
    root._clearTriggerListMutationDepth = (root._clearTriggerListMutationDepth || 0) + 1;
}

function _flushDeferredClearTriggers(root) {
    if (
        !root
        || root._clearTriggerListMutationDepth > 0
        || !root._clearTriggersDeferred
        || root._clearTriggersPromise
    ) return;
    root._clearTriggersDeferred = false;
    void scheduleClearTriggers(root);
}

export function endListMutation(root) {
    if (!root) return;
    root._clearTriggerListMutationDepth = Math.max(
        0
        , (root._clearTriggerListMutationDepth || 1) - 1
    );
    _flushDeferredClearTriggers(root);
}

// Coalesce synchronous updates (nested imports, multiple input events) into a
// single pass, while returning a promise callers can await for deterministic
// trigger state.
export function scheduleClearTriggers(root) {
    if (!root) return;
    // A clear-state scan can export a component that contains the list currently
    // being mutated. Defer that scan instead of awaiting the same list mutex from
    // inside addItem()/removeItem() (or an import that creates list rows).
    if (root._clearTriggerListMutationDepth > 0) {
        root._clearTriggersDeferred = true;
        return Promise.resolve();
    };
    if (root._clearTriggersPromise) return root._clearTriggersPromise;
    const task = (async () => {
        await Promise.resolve();
        // A list mutation may have started during the coalescing yield.
        if (root._clearTriggerListMutationDepth > 0) {
            root._clearTriggersDeferred = true;
            return;
        };
        await updateClearTriggers(root);
    })();
    root._clearTriggersPromise = task;
    const clearPending = () => {
        if (root._clearTriggersPromise === task) root._clearTriggersPromise = null;
        _flushDeferredClearTriggers(root);
    };
    void task.then(clearPending, clearPending);
    return task;
}

export class clearTriggers_handler {
    constructor(form) {
        const me = this;
        me.form = form;
        const refresh = () => { void scheduleClearTriggers(form); };
        form.targetNode.addEventListener("change", refresh, true);
        form.targetNode.addEventListener("input", refresh, true);
    };
}
