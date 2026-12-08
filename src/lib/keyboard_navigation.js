const lastFocusedFieldIndex = new WeakMap();
const rootsWithFocusMemory = new WeakSet();

function isFormOrList(component) {
    return !! component
        && ! component.isSingleton
        && (component.options?.type === 'form' || component.options?.type === 'list');
}

function childrenOf(component) {
    const children = component?.children;
    return Array.isArray(children) ? children : Object.values(children || {});
}

function closedDetailsAncestors(node) {
    const ancestors = [];
    let current = node?.parentElement;
    while (current) {
        if (current.tagName === 'DETAILS' && ! current.open) {
            const summary = current.querySelector(':scope > summary');
            if (!summary || ! summary.contains(node)) ancestors.push(current);
        }
        current = current.parentElement;
    }
    return ancestors;
}

function hasOtherVisibilityBlocker(node) {
    for (let current = node; current; current = current.parentElement) {
        const style = window.getComputedStyle(current);
        if (
            style.display === 'none'
            || style.visibility === 'hidden'
            || style.visibility === 'collapse'
            || style.contentVisibility === 'hidden'
        ) return true;
    }
    return false;
}

function isAvailableField(component, {allowClosedDetails = false} = {}) {
    if (
        ! component?._isField
        || component.getTriggerArgs?.() !== undefined
        || ! component.targetFieldNode
    ) return false;

    const node = component.targetFieldNode;
    const closedDetails = closedDetailsAncestors(node);
    if (
        ! node.isConnected
        || node.matches?.(':disabled')
        || (closedDetails.length && ! allowClosedDetails)
        || node.closest?.('[inert], [aria-hidden="true"]')
        || (
            node.getClientRects().length === 0
            && (! allowClosedDetails || ! closedDetails.length || hasOtherVisibilityBlocker(node))
        )
    ) return false;

    const style = window.getComputedStyle(node);
    if (
        style.display === 'none'
        || style.visibility === 'hidden'
        || style.visibility === 'collapse'
    ) return false;

    return true;
}

function getFieldsHiddenOnlyByClosedDetails(component) {
    const fields = [];
    const visit = current => {
        if (! current || current.getTriggerArgs?.() !== undefined) return;
        if (current._isField && current.targetFieldNode) {
            if (
                closedDetailsAncestors(current.targetFieldNode).length
                && isAvailableField(current, {allowClosedDetails:true})
            ) fields.push(current);
            return;
        };
        for (const child of childrenOf(current)) visit(child);
    };
    visit(component);
    return fields;
}

function hasNavigableFields(component) {
    return getAvailableFields(component).length > 0
        || getFieldsHiddenOnlyByClosedDetails(component).length > 0;
}

export function getAvailableFields(component) {
    const fields = [];
    const visit = current => {
        if (! current || current.getTriggerArgs?.() !== undefined) return;
        if (current._isField && current.targetFieldNode) {
            if (isAvailableField(current)) fields.push(current);
            return;
        };
        for (const child of childrenOf(current)) visit(child);
    };
    visit(component);
    return fields;
}

export function findAdjacentFormOrList(context, backwards = false) {
    let branch = context;
    while (branch?.parent) {
        const parent = branch.parent;
        if (isFormOrList(branch) && isFormOrList(parent)) {
            const siblings = childrenOf(parent);
            const isItemList = parent.options.type === 'list';
            const hasSiblingContext = isItemList
                ? (parent.tplType === 'form' || siblings.some(isFormOrList))
                : siblings.filter(isFormOrList).length > 1;
            if (hasSiblingContext) {
                const index = siblings.indexOf(branch);
                const step = backwards ? -1 : 1;
                for (let i = index + step; i >= 0 && i < siblings.length; i += step) {
                    const candidate = siblings[i];
                    if (
                        isFormOrList(candidate)
                        && hasNavigableFields(candidate)
                    ) return candidate;
                };
                // This is the nearest context containing sibling forms/lists.
                // Do not climb out of it when its boundary is reached.
                return null;
            };
        };
        branch = parent;
    };
    return null;
}

export function findJumpBoundaryDestination(context, backwards = false) {
    // Explicit jump boundaries take precedence over implicit list-item
    // boundaries, allowing a form/list subtree to jump between outer peers.
    for (let boundary = context; boundary; boundary = boundary.parent) {
        if (
            ! isFormOrList(boundary)
            || boundary.options.role !== 'jump-boundary'
        ) continue;
        if (! isFormOrList(boundary.parent)) {
            return {found: true, destination: null};
        };

        const siblings = childrenOf(boundary.parent);
        const index = siblings.indexOf(boundary);
        const step = backwards ? -1 : 1;
        for (let i = index + step; i >= 0 && i < siblings.length; i += step) {
            const candidate = siblings[i];
            if (
                isFormOrList(candidate)
                && candidate.options.role === 'jump-boundary'
                && hasNavigableFields(candidate)
            ) return {found: true, destination: candidate};
        };
        // A marked boundary is an explicit scope: at its edge, don't fall back
        // to implicit sibling traversal inside the marked component.
        return {found: true, destination: null};
    };
    return {found: false, destination: null};
}

export function focusAvailableField(component, backwards = false, {openClosedDetails = false} = {}) {
    const fields = getAvailableFields(component);
    if (! fields.length) {
        if (! openClosedDetails) return false;
        const foldedFields = getFieldsHiddenOnlyByClosedDetails(component);
        const field = foldedFields[backwards ? foldedFields.length - 1 : 0];
        if (! field) return false;
        for (const details of closedDetailsAncestors(field.targetFieldNode)) {
            details.open = true;
        }
        field.targetFieldNode.focus();
        return true;
    }
    const rememberedIndex = lastFocusedFieldIndex.get(component);
    const index = Number.isInteger(rememberedIndex)
        ? Math.min(rememberedIndex, fields.length - 1)
        : backwards ? fields.length - 1 : 0;
    const field = fields[index];
    if (! field) return false;
    field.targetFieldNode.focus();
    return true;
}

function fieldContainsTarget(field, target) {
    return [field.targetFieldNode, field.targetNode].some(node =>
        node === target || node?.contains?.(target)
    );
}

export function enableLastFocusedMemory(root) {
    if (! root?.targetNode || rootsWithFocusMemory.has(root)) return;
    rootsWithFocusMemory.add(root);
    root.targetNode.addEventListener('focusin', event => {
        const focused = root.getComponent(event.target);
        if (! focused?._isField || focused.getTriggerArgs?.() !== undefined) return;
        for (let context = focused; context; context = context.parent) {
            if (! isFormOrList(context)) continue;
            const fields = getAvailableFields(context);
            const index = fields.findIndex(field => fieldContainsTarget(field, event.target));
            if (index >= 0) lastFocusedFieldIndex.set(context, index);
        };
    }, true);
}
