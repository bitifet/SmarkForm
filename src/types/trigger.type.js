// types/trigger.type.js
// =====================
import {SmarkComponent} from "../lib/component.js";
import {parseCustomActionName, resolveCustomAction} from "../lib/custom_actions.js";

function customActionOptions(triggerComponent, action, qualifier, customName, contextPath, targetPath, otherOptions, parents) {
    const explicitContext = !!contextPath;
    const opts = {
        action,
        origin: triggerComponent,
        ...otherOptions,
    };
    const eligible = candidate => {
        if (!candidate) return null;
        if (qualifier !== '*' && candidate.options.type !== qualifier) return null;
        const registration = resolveCustomAction(
            candidate,
            qualifier,
            customName,
            triggerComponent,
        );
        return registration ? {context: candidate, registration} : null;
    };
    const targetFor = context => (
        targetPath ? context?.find(targetPath)
        : explicitContext ? null
        : parents
            .slice(1)
            .find(component => component.parent?.targetNode.isSameNode(context?.targetNode))
            || null
    );

    if (explicitContext) {
        const requested = triggerComponent.parent.find(contextPath);
        if (Array.isArray(requested)) {
            const matches = requested
                .map(eligible)
                .filter(Boolean)
                .map(({context, registration}) => ({
                    ...opts,
                    context,
                    target: targetPath ? context.find(targetPath) : null,
                    _customActionRegistration: registration,
                }));
            opts._customTriggerContexts = matches;
            opts.context = matches[0]?.context;
            opts.target = matches[0]?.target ?? null;
            return opts;
        }
        const match = eligible(requested);
        if (!match) {
            return {
                ...opts,
                context: requested,
                target: targetPath ? requested?.find(targetPath) : null,
                _customActionUnresolved: true,
            };
        }
        return {
            ...opts,
            context: match.context,
            target: targetFor(match.context),
            _customActionRegistration: match.registration,
        };
    }

    for (const candidate of parents.slice(1)) {
        const match = eligible(candidate);
        if (!match) continue;
        return {
            ...opts,
            context: match.context,
            target: targetFor(match.context),
            _customActionRegistration: match.registration,
        };
    }
    return {...opts, context: null, target: null, _customActionUnresolved: true};
};

async function dispatchCustomAction(task) {
    const {_customActionRegistration: registration, ...options} = task;
    const scope = options.context?._customActionScopes?.get(registration);
    if (!scope) return;
    return await registration.handler.call(scope, options.data, options);
};

export const action = function action_decorator(targetMtd, {kind, name, addInitializer}) {
    if (kind == "method") addInitializer(function registerAction() {
        const me = this;
        // TODO: use private Symbol (see PROMPTS.md "Private actions")
        this.actions[name] = async function (data, options = {}) {
            // Actions are async functions that can be triggered by trigger
            // components.
            // They receive data and options as arguments.
            // They emit BeforeAction_<name> and AfterAction_<name> events.
            // The options argument is passed to event handlers as is but with
            // data property set to data argument.
            // If a BeforeAction_<name> event handler calls event.preventDefault(),
            // the action is cancelled.
            // Some actions may accept a "focus" option to focus the target component
            // after the action is performed. When tey are executed via trigger components,
            // the default value of that option is true.
            if (! Object.hasOwnProperty(options, "focus")) options.focus = true;
            let defaultPrevented = false;
            options.data = data;
            if (! options.silent) {
                defaultPrevented = ! await me.emit(`BeforeAction_${name}`, options);
                data = options.data; // Update data in case it was modified by event handlers.
            };
            if (defaultPrevented) return; // Action cancelled by event handler.
            // Cal the method implementing the action.
            // It receives data and options arguments.
            // Here options.data is set to the input data argument.
            // After execution, options.data is updated with the returned data.
            data = await targetMtd.call(me, data, options);
            options.data = data;
            if (! options.silent) {
                await me.emit(`AfterAction_${name}`, options);
            };
            // The resulting action method returns the data returned by the
            // original method.
            // Options object can be mutated inside the original method and
            // that mutations will be visible to the AfterAction_xxxx event
            // handlers.
            return data;
        };
    });
};

export class trigger extends SmarkComponent {
    constructor(node, options, ...args){
        delete options.name; // Triggers are always unnamed.
        return super(node, options, ...args);
    };
    render(){
        const me = this;
        me.parent.onRendered(()=>{
            const triggerArgs = me.getTriggerArgs();
            if (
                typeof triggerArgs.context?.onTriggerRender == "function"
            ) triggerArgs.context.onTriggerRender(triggerArgs);
        });
    };
    disable() {//{{{
        const me = this;
        me.targetNode.disabled = true;
    };//}}}
    enable() {//{{{
        const me = this;
        me.targetNode.disabled = false;
    };//}}}
    getTriggerArgs() {//{{{
        const me = this;
        const parents = [me, ...me.parents];
        const {
            // property: local variable
            action,
            context: contextPath,     // Define context component
            target: targetPath,       // Define targetted child component
            ...otherOptions
        } = me.options;
        if (! action) return; // Not a trigger component.

        // A colon is reserved for custom-action dispatch. Built-in action
        // lookup below remains byte-for-byte unchanged for unqualified names.
        if (action.includes(':')) {
            const parsed = parseCustomActionName(action);
            if (!parsed) return {
                action,
                origin: me,
                ...otherOptions,
                context: null,
                target: null,
                _customActionUnresolved: true,
            };
            return customActionOptions(
                me,
                action,
                parsed.type,
                parsed.action,
                contextPath,
                targetPath,
                otherOptions,
                parents,
            );
        }

        const context = (
            contextPath ? me.parent.find(contextPath)
            : parents.find(p=>(typeof p.actions[action] == "function"))
        );

        // Multi-context: a wildcard context path may resolve to several
        // components at once (see find()'s multi-match mode). Keep only those
        // that actually implement the action; the rest are skipped silently.
        const contexts = (
            Array.isArray(context)
                ? context.filter(c => c && typeof c.actions?.[action] === 'function')
                : null
        );

        const target = ( !contexts && (
            targetPath ? context?.find(targetPath) // Explicit target (context relative)
            : contextPath ? null // Explicit context path => don't mind component position
            : (
                parents
                    .slice(1) // Skip self
                    .find(p=>p.parent?.targetNode.isSameNode(context?.targetNode))
                || null
            )
        ));

        const opts = {
            action,
            origin: me,
            ...otherOptions,
        };
        if (contexts) {
            // Build one option block per matched context, each with its own
            // resolved target, then dispatch them in sequence (see
            // onTriggerClick). The first context is kept for back-compat.
            opts._triggerContexts = contexts.map(ctx => ({
                ...opts,
                context: ctx,
                target: targetPath ? ctx.find(targetPath) : null,
            }));
            opts.context = contexts[0];
            opts.target = opts._triggerContexts[0]?.target ?? null;
            return opts;
        }
        return { ...opts, context, target };

    };//}}}
};

export async function onTriggerClick(ev) {
    const me = this;
    const triggerComponent = me.getComponent(ev.target);
    const options = triggerComponent.getTriggerArgs();
    if (! options) return; // Not a trigger.
    if (options._customTriggerContexts) {
        for (const task of options._customTriggerContexts) {
            await dispatchCustomAction(task);
        }
        return;
    }
    if (options._customActionUnresolved) throw me.renderError(
        "UNKNOWN_ACTION",
        `Unknown custom action ${options.action}`
            + (options.context ? ` for ${options.context.options.type}` : "")
    );
    if (options._customActionRegistration) {
        return await dispatchCustomAction(options);
    }
    // Multi-context: dispatch the action once per matched context (each with
    // its own resolved target), skipping those that don't implement it.
    const {_triggerContexts} = options;
    if (_triggerContexts) {
        for (const task of _triggerContexts) {
            const {context, action} = task;
            const mtd = context?.actions[action];
            if (typeof mtd !== 'function') continue;
            await mtd(task.data, task);
        }
        return;
    }
    const {context, action, data} = options;
    const mtd = context?.actions[action]
    if (
        typeof mtd != "function"
    ) throw me.renderError(
        "UNKNOWN_ACTION"
        , `Unknown action ${action}`
        + (context ? ` for ${context.options.type}` : "")
    );
    return await mtd(data, options);
};
