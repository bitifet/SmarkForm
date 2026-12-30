// lib/component.js
// ================
const componentTypes = {};

import {events} from "./events.js";
import legacy from "./legacy.js";
import {parseJSON, replaceWrongNode, isHiddenByClosedDetails, collectPrefixedOptions} from "./helpers.js";
import {normalizeCommonOptions} from "./options.js";
import {isMixinRef, expandMixin} from "./mixin.js";
import {nextSourceId, stampSourceIds} from "./source_ids.js";
import {setupCustomActions, teardownCustomActions} from "./custom_actions.js";

const sym_smart = Symbol("smart_component");
const re_valid_typename_chars = /^[a-z0-9_]+$/i;
const re_has_wildcards = /[\*\?]/;
const wild2regex = wname => new RegExp(//{{{
    "^"
    + wname
        .replace(/\*+/g, ".*")
        .replace(/\?/g, ".")
    + "$"
);//}}}

const errors = {
    renderError: class renderError extends Error {//{{{
        constructor(code, message, path) {
            super(`RenderError(${path}): ${message}`);
            this.code = code;
            this.path = path;
            this.stack = this.stack
                .split("\n")
                .slice(2)
                .join("\n")
            ;
        };
    },//}}}
};

function inferType(node, parentComponent) {//{{{
    switch (node.tagName.toLowerCase()) {
        case "ul":
        case "ol":
        case "table":
        case "thead":
        case "tbody":
        case "tfoot":
            return "list";
        case "img":
            return "image";
        case "video":
            return "video";
        case "audio":
            return "audio";
        case "input":
            const type = String(node.getAttribute("type")||"").toLowerCase();
            if (parentComponent.isSingleton) return parentComponent.options.type;
            switch(type) {
                case "number":
                case "date":
                case "time":
                case "datetime-local":
                case "radio":
                case "color":
                    return type;
            };
        case "textarea":
        case "select":
            return "input";
        case "label":
            return "label";
        default:
            //(implicit)//if (parentComponent.options.type == "list") return "form";
        case "form":
            return "form";
    };
};//}}}

@events
export class SmarkComponent {
    constructor(//{{{
        targetNode
        , {
            _mixinChain,
            _scopedMasks,
            _mixinBase,
            ...options
        } = {}
        , parent
    ) {
        const me = this;

        // Store the mixin chain for circular-dependency detection.
        // Passed via constructor options so it is available immediately
        // (before the async IIFE runs its first render/enhance cycle).
        me._mixinChain = _mixinChain || null;

        // Store mixin-scoped masks (from <script type="smark-mask"> inside
        // an enclosing mixin template).  Available to this component and
        // its descendants for declarative mask resolution.
        me._scopedMasks = _scopedMasks || null;

        // Store the mixin source base (document + base URL) this component's
        // node was expanded from.  Inherited by descendants so that nested
        // mixin references inside an expanded external template resolve
        // against that template's own document/URL.
        me._mixinBase = _mixinBase || null;

        me.validName = (function nameGenerator() {//{{{
            let counter = 0;
            return function(...names){
                if (me.parent.isSingleton) return "";
                    // Singleton target components are unnamed.
                for (
                    let n0 of names
                ) if (
                    typeof n0 == "string"
                ) {
                    n0 = n0.trim();
                    if (n0.length) return n0;
                };
                return 'UNNAMED'+(++counter);
            };
        })();//}}}

        // TODO: Make this a private Symbol (#xx) — actions is an internal
        // wiring detail, not a public API. See PROMPTS.md "Private actions".
        me.actions = {};
        me.selector = "[data-smark]";
        me.types = componentTypes;
        me.targetNode = targetNode;
        me.options = options;
        me.setNodeOptions(me.targetNode, me.options);

        me.parent = parent;
        if (! me.parent instanceof SmarkComponent) throw me.renderError(
            'INVALID_PARENT'
            , `Smark Components must have valid Smark Component parent.`
        );
        me.root = (
            me.parent === null ? me
            : me.parent.root
        );

        // Parents iterator:
        me.parents = {};
        me.parents[Symbol.iterator] = function* () {
            let current = me.parent;
            while (current) {
                yield current;
                current = current.parent;
            };
        };

        // Calculate prefix or disable auto_id:
        const auto_id = me.inheritedOption("auto_id", false);
        me.genId = (
            auto_id === false ? false
                // Do not auto-generate IDs.
            : auto_id === true ? p => p.replace(/\//g, "_")
                // Use "_path_in_underscore_style".
            : typeof auto_id == "string" ? p => auto_id+p.replace(/\//g, "_")
                // Use "prefix" + "_path_in_underscore_style".
            : typeof auto_id == "function" ? auto_id
                // Use fn(path) custom style.
            : false
                // Failback to disabled.
        );

        me.onRenderedTasks = [];

        let setRendered;
        me.renderedSync = false;
        me.rendered = new Promise(resolve => setRendered = resolve);

        me.children = {};
        me.targetNode[sym_smart] = me;

        (async ()=>{
            try {
                await me.render();
                for (
                    const task of me.onRenderedTasks
                ) await task();
                me.onRenderedTasks = null;
                try {
                    await setupCustomActions(me);
                } catch (error) {
                    throw me.renderError(
                        "CUSTOM_ACTION_SETUP_ERROR",
                        `Custom-action setup failed: ${error?.message || error}`
                    );
                }
                setRendered(true);
                setTimeout(()=>me.renderedSync = true, 1);
                await me.emit("afterRender", {
                    context: me
                }, false);
            } catch (error) {
                if (me.handleRenderError(error)) {
                    me.onRenderedTasks = null;
                    setRendered(true);
                    setTimeout(()=>me.renderedSync = true, 1);
                    return;
                }
                throw error;
            }
        })();
        if (me.options.onRendered) me.onRendered(me.options.onRendered);

    };//}}}
    async unrender() {
        const me = this;
        await me.emit("beforeUnrender", {
            context: me
        }, false);

        // `beforeUnrender` remains the root-only visual lifecycle event. Once
        // it completes, notify every SmarkForm component in this subtree so
        // descendants can release resources before the shared DOM root goes.
        // Traverse component children (not DOM descendants) and visit them
        // depth-first, children before parents.
        const removalOrder = [];
        const visited = new Set();
        const visit = component => {
            if (!component || visited.has(component)) return;
            visited.add(component);
            const children = component.children;
            const childComponents = Array.isArray(children)
                ? children
                : Object.values(children || {});
            for (const child of childComponents) visit(child);
            removalOrder.push(component);
        };
        visit(me);

        const removalErrors = [];
        for (const component of removalOrder) {
            try {
                await component.emit("beforeRemoval", {
                    context: component,
                }, false, true);
            } catch (error) {
                // One failed cleanup must not prevent notifications for other
                // components in the subtree.
                removalErrors.push(error);
            }
            removalErrors.push(...await teardownCustomActions(component));
        };

        me.targetNode.remove();
        if (removalErrors.length) throw new AggregateError(
            removalErrors,
            `Component subtree removal failed (${removalErrors.length} cleanup error${removalErrors.length === 1 ? "" : "s"}).`
        );
    };
    onRendered(cbk) {//{{{
        const me = this;
        if (me.onRenderedTasks) {
            me.onRenderedTasks.push(cbk.bind(me));
        } else {
            cbk.bind(me)();
        };
    };//}}}
    getNodeOptions(node, defaultOptions) {//{{{
        const me = this;
        let optionsSrc = (
            node.dataset.smark || ""
        ).trim() || null;
        if (optionsSrc === "data-smark") {
            // Accept <input data-smark="data-smark"> as special case since
            // <input data-smark> is not automatically converted to
            // data-smark="true" by the browser like other tags.
            optionsSrc = null;
        };
        let explicitOptions = parseJSON(optionsSrc);
        if (! explicitOptions && optionsSrc !== null) {
            if (re_valid_typename_chars.test(optionsSrc)) {
                explicitOptions = {type: optionsSrc};
            } else {
                throw me.renderError(
                    "INVALID_OPTIONS_OBJECT"
                    , `data-smark: must be a valid JSON object.`
                    , node
                );
            };
        };
        const prefixedOptions = collectPrefixedOptions(node);
        const options = normalizeCommonOptions({
            ...defaultOptions,
            ...explicitOptions,
            ...prefixedOptions,
        });
        const isSingletonTarget = (
            me.isSingleton // New component's parent is a singleton
            && options.type !== "label"           // And not a trigger
            && ! options.hasOwnProperty("action") // Neither a label
        );
        if (isSingletonTarget) {
            // Merge singleton options into child component options:
            for (const key of Object.keys(me.options)) {
                if ( // Skip if...
                    key === "name"
                    || key === "type" && options[key] === "label"
                ) continue;
                if (options.hasOwnProperty(key)) {
                    throw me.renderError(
                        'SINGLETON_OPTION_CONFLICT',
                        `Singleton field option defined both in parent and schild for key: ${key}.`
                        , node
                    );
                };
                if (key !== "type") {
                    options[key] = me.options[key];
                };
            };
        };
        if (! options.action && ! options.type) options.type = inferType(node, me);
        me.setNodeOptions(node, options);
        return options;
    };//}}}
    setNodeOptions(node, options) {//{{{
        const me = this;
        function isSerializable(value, path = "", visited = new WeakSet()) {
            if (value === null || typeof value !== "object") {
                if (typeof value === "function") {
                    throw new Error(`Function found at ${path}`);
                }
                if (typeof value === "symbol") {
                    throw new Error(`Symbol found at ${path}`);
                }
                if (typeof value === "number" && (!Number.isFinite(value))) {
                    throw new Error(`Non-finite number found at ${path}`);
                }
                return;
            }
            if (visited.has(value)) {
                return;
            }
            visited.add(value);
            if (Array.isArray(value)) {
                value.forEach((item, i) => {
                    isSerializable(item, `${path}[${i}]`, visited);
                });
            } else {
                for (const key of Object.keys(value)) {
                    isSerializable(value[key], path ? `${path}.${key}` : key, visited);
                }
            }
        }
        // Filter out function-valued event callbacks and SmarkForm-owned
        // `smark_*` runtime settings before serializing options back to the DOM.
        // The namespace includes both root policies and field-level controls;
        // scope is determined by each option's consumer.
        const filtered = Object.fromEntries(
            Object.entries(options).filter(([k]) =>
                !k.startsWith('on') && !k.startsWith('smark_')
            )
        );
        isSerializable(filtered);
        node.dataset.smark = JSON.stringify(filtered);
    };//}}}
    async safeEnhance(node, defaultOptions) {//{{{
        const me = this;
        try {
            return await me.enhance(node, defaultOptions);
        } catch (error) {
            if (me.handleRenderError(error)) return null;
            throw error;
        }
    };//}}}
    async enhance(node, defaultOptions) {//{{{
        const me = this;

        // Sanityze and store options:{{{
        let options = me.getNodeOptions(node, defaultOptions);
        //}}}

        // Mixin expansion (preprocessing step):{{{
        // When the type is a mixin reference ("url#id" or "#id"), expand the
        // placeholder into a template clone before normal enhancement begins.
        let mixinExpansion = null;
        if (isMixinRef(options.type)) {
            mixinExpansion = await expandMixin(node, options, me);
            node = mixinExpansion.node;
            options = mixinExpansion.options;
            // Re-read options through getNodeOptions so that inferType and
            // singleton-target merges are applied correctly on the clone.
            options = me.getNodeOptions(node, {});
        }
        //}}}

        // Prevent default behaviours:{{{
        legacy.disEnhance(me);
        //}}}

        // Classify:{{{
        if (options.action) {
            if (! options.type) options.type = "trigger"; // Make type optional for triggers.
            if (options.type != "trigger") throw me.renderError(
                "ACTION_IN_NON_TRIGGER"
                , `"action" property is only allowed for "trigger" components but "${options.type}" type specified.`
                , node
            );
        } else if (typeof options.type != "string") {
            throw me.renderError(
                "NO_TYPE_PROVIDED"
                , `Invalid SmarkForm item: type is mandatory for non trigger components.`
                , node
            );
        };
        //}}}

        // Enhance:{{{
        const ctrl = me.types[options.type];
        if (! ctrl) throw me.renderError(
            "UNKNOWN_TYPE"
            , `Unimplemented SmarkForm component controller: ${options.type}`,
            node
        );

        // Pass the mixin chain and scoped masks via constructor options so
        // they are available immediately when the component's async IIFE
        // starts its render cycle (before `new ctrl()` returns).
        const inheritedChain = mixinExpansion
            ? mixinExpansion.childChain
            : (me._mixinChain || null);
        const inheritedMasks = mixinExpansion
            ? mixinExpansion.scopedMasks
            : (me._scopedMasks || null);
        const inheritedBase = mixinExpansion
            ? mixinExpansion.base
            : (me._mixinBase || null);
        const component = new ctrl(
            node
            , {
                ...options,
                _mixinChain: inheritedChain,
                _scopedMasks: inheritedMasks,
                _mixinBase: inheritedBase,
            }
            , me
        );

        // Post-expansion hooks (only when a mixin was expanded):{{{
        if (mixinExpansion) {
            // Execute per-instance mixin scripts after rendering completes.
            if (mixinExpansion.scripts.length > 0) {
                component.onRendered(async () => {
                    for (const scriptEl of mixinExpansion.scripts) {
                        // Execute script with `this` bound to the component.
                        // eslint-disable-next-line no-new-func
                        const fn = new Function(scriptEl.textContent);
                        fn.call(component);
                    }
                });
            }
        }
        //}}}

        return component;
        //}}}

    };//}}}
    getComponent(target) {//{{{
        // Walk to the nearest rendered component rather than the nearest
        // `[data-smark]` node: role-only annotations may carry that attribute
        // but are deliberately not components.
        for (let node = target; node; node = node.parentElement) {
            if (node[sym_smart]) return node[sym_smart];
        };
        return null;
    };//}}}
    getPath() {//{{{
        const me = this;
        const ancestors = me.parents ? [...me.parents].map(p=>p.name).reverse() : [];
        if (me.name) ancestors.push(me.name); // Compute parent path inside labels (or singletons?).
        return ancestors.join("/") || "/";
    };//}}}
    find(path="") { // {{{
        const me = this;
        let base = me;
        while ( // Always detect real fields in singletons, labels and triggers.
            ! base.name
            && base.parent !== null // Not root form
        ) {
            base = base.parent;
        };
        path = String(path); // Allow numbers (arrays simply won't match).
        if (path[0] == "/") while (base.parent) base = base.parent;
        const parts = path
            .split("/")
            .filter(x=>x)
        ;
        // (Recursive) Multi-match search (path with '*' wildcards):
        // (Returns array of components)
        const firstWildcardPos = parts.findIndex(p=>re_has_wildcards.test(p));
        if (firstWildcardPos >= 0) {
            const re_pattern = wild2regex(parts[firstWildcardPos]);
            const pivotPath = parts.slice(0, firstWildcardPos).join("/");
            const restPath = parts.slice(firstWildcardPos + 1).join("/");
            const pivot = base.find(pivotPath);
            const pivotChilds = Object.entries(pivot.children);
            return pivotChilds
                .filter(([name,child])=>child && re_pattern.test(name))
                .map(([,child])=>child.find(restPath))
                .flat(Infinity)
            ;
        };
        // Straight search (wildcardless path)
        // (Returns single component)
        return parts.reduce(
            (current, name)=>{
                if (current === undefined) return;   // No match.
                if (name == "..") return current.parent;  // Go up one level.
                if ( // Special syntax for list siblings (.+n / .-n)
                    name[0] == "."
                ) {
                    if (name == ".") return current; // Current node.
                    if (! current.parent) return; // Root node => no siblings.
                    const delta = parseInt(name.slice(1));
                    if (isNaN(delta)) return; // Invalid sibling syntax.
                    if (current.parent.options.type == "list") {
                        const n = parseInt(current.name) + delta
                        if (! isNaN(n)) return current.parent.children[n];
                    } else {
                        const keys = Object.keys(current.parent.children);
                        const currentPosition = keys.findIndex(key=>key==current.name);
                        const newKey = keys[currentPosition + delta];
                        return current.parent.children[newKey];
                    };
                } else {
                    return current.children[name];
                };
            }
            , base
        );
    };//}}}
    inheritedOption(optName, defaultValue) {//{{{
        const me = this;
        for (
            const p of [me, ...me.parents]
        ) if (
            p.options[optName] !== undefined
        ) return p.options[optName];
        return defaultValue;
    };//}}}
    moveTo(){//{{{
        const me = this;
        if (! me.targetNode.id) me.targetNode.id = me.getPath();
        document.location.hash = me.targetNode.id;
        // Avoid noisy url hash "randomish" effect:
        window.history.pushState({}, undefined,window.location.pathname);
            // Like 'document.location.hash = ""' but without leaving leading
            // hash character.
    };//}}}
    getAllTriggers() {//{{{
        const me = this;
        return [me, ...me.targetNode.querySelectorAll(me.selector)]
            .map(target=>target[sym_smart])
            .filter(x=>x && x.options?.action);
    };//}}}
    getTriggers(actionNames = "", limit = Infinity) {//{{{
        const me = this;
        const myCurrentActions = [];
        const actionKeys = new Set([actionNames]
            .flat()
            .map(String)
            .filter(x=>x)
        );
        const returnAll = actionKeys.has("*");
        for (
            const tgg
            of [me, ...me.root.targetNode.querySelectorAll(me.selector)]
                .map(target=>target[sym_smart])
                .filter(x=>x) // Ignore not yet rendered.
        ) {
            const options = tgg.getTriggerArgs()
            if (! options) continue; // Not a trigger
            if (
                ! Object.is(options.context, me) // Current context
                && ! Object.is(tgg, me)          // Trigger focused itself
            ) continue;
            if (
                returnAll
                || actionKeys.has(options.action)
            ) myCurrentActions.push(tgg);
            if (myCurrentActions.length >= limit) break;
        };
        return myCurrentActions;
    };//}}}
    updateId() {//{{{
        const me = this;
        if (me.genId === false) return; // Abort if disabled.
        const newId = me.genId(me.getPath());
        if (me.targetNode.id != newId) {
            me.targetNode.id = newId;
            for (
                const child
                of Object.values(me.children)
            ) child.updateId();
        };
        return me.targetNode.id
    };//}}}
    focus({backwards = false, openHidden = false} = {}) {//{{{
        const me = this;
        if (backwards) {
            // When navigating backwards, dive into the last non-trigger child
            // so that Shift+Enter lands on the last field of a container rather
            // than the first.  The direction is passed down recursively so that
            // nested containers (e.g. a list of forms) also resolve to their
            // last leaf field.
            const keys = Object.keys(me.children).reverse();
            for (const fname of keys) {
                const child = me.children[fname];
                if (child.getTriggerArgs() !== undefined) continue; // skip triggers
                if (isHiddenByClosedDetails(child.targetNode)) {
                    if (!openHidden) continue; // skip hidden fields in default nav
                    // openHidden (Alt+Shift+Enter): open the closed <details>
                    // ancestors of this child so it becomes visible, then recurse.
                    let node = child.targetNode.parentElement;
                    while (node) {
                        if (node.tagName === 'DETAILS' && !node.open) node.open = true;
                        node = node.parentElement;
                    }
                }
                return void child.focus({backwards: true, openHidden});
            }
        } else {
            for (const fname in me.children) {
                // Pick first with minimal function calls.
                return void me.children[fname].focus({openHidden});
            }
        }
        if (me.targetFieldNode) {
            // Prefer fields over triggers, forms, etc...
            me.targetFieldNode.focus();
        } else {
            me.targetNode.focus();
        }
    };//}}}
    getTriggerArgs() {}; // Let's easily filter out non trigger compoenents.
    // Error types:
    handleRenderError(error) {//{{{
        if (! (error instanceof errors.renderError)) return false;
        console.error(String(error));
        return true;
    };//}}}
    renderError(code, message, targetNodeOverride) {//{{{
        const me = this;
        const targetNode = targetNodeOverride ?? (
            me.parent?.isSingleton ? me.parent.targetNode
            : me.targetNode
        );
        const error = new errors.renderError(code, message, me.getPath());
        replaceWrongNode(targetNode, error);
        return error;
    };//}}}
};

export function createType(name, controller) {//{{{
    if (componentTypes[name] !== undefined) throw new Error(
        `Duplicate component type definition: ${name}`
    );
    if (! (controller.prototype instanceof SmarkComponent)) throw new Error(
        `Bad component type implementation for: ${name}`
    );
    componentTypes[name] = controller;
};//}}}

export function hasComponentType(name) {
    return Object.prototype.hasOwnProperty.call(componentTypes, name);
};
