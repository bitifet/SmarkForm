// Custom actions are registered process-wide, while setup scopes are owned by
// the registration, form root, and eligible component instance respectively.
const registrations = new Map();

export function parseCustomActionName(name) {
    if (typeof name !== 'string') return null;
    const separator = name.indexOf(':');
    if (separator <= 0 || separator !== name.lastIndexOf(':')) return null;
    const type = name.slice(0, separator);
    const action = name.slice(separator + 1);
    if (!action || /[\s:]/.test(action)) return null;
    return {type, action};
};

export function registerCustomAction(name, handler, options, isKnownType) {
    const parsed = parseCustomActionName(name);
    if (!parsed || (parsed.type !== '*' && !isKnownType(parsed.type))) {
        throw new Error(
            'SmarkForm.registerCustomAction: name must use a registered type '
            + 'or * followed by a non-empty custom action name.'
        );
    }
    if (typeof handler !== 'function') throw new Error(
        'SmarkForm.registerCustomAction: handler must be a function.'
    );
    if (
        options !== undefined
        && (!options || typeof options !== 'object' || Array.isArray(options))
    ) throw new Error(
        'SmarkForm.registerCustomAction: options must be an object or undefined.'
    );
    const {setup, teardown, allowedPaths} = options || {};
    if (setup !== undefined && typeof setup !== 'function') throw new Error(
        'SmarkForm.registerCustomAction: options.setup must be a function or undefined.'
    );
    if (teardown !== undefined && typeof teardown !== 'function') throw new Error(
        'SmarkForm.registerCustomAction: options.teardown must be a function or undefined.'
    );
    if (registrations.has(name)) throw new Error(
        `SmarkForm.registerCustomAction: duplicate registration for "${name}".`
    );

    const registration = {
        name,
        type: parsed.type,
        action: parsed.action,
        handler,
        setup,
        teardown,
        allowedPaths,
        globalState: {},
    };
    registrations.set(name, registration);
    return registration;
};

export function getCustomAction(name) {
    return registrations.get(name);
};

export async function setupCustomActions(component) {
    const root = component.root;
    if (!root._customActionRootStates) root._customActionRootStates = new Map();
    if (!component._customActionScopes) component._customActionScopes = new Map();

    for (const registration of registrations.values()) {
        if (
            registration.type !== '*'
            && registration.type !== component.options.type
        ) continue;
        if (component._customActionScopes.has(registration)) continue;

        if (!root._customActionRootStates.has(registration)) {
            root._customActionRootStates.set(registration, {});
        }
        const scope = {
            global: registration.globalState,
            root: root._customActionRootStates.get(registration),
            component: {},
            context: component,
            rootForm: root,
        };

        try {
            if (registration.setup) {
                const result = await registration.setup.call(scope, {
                    action: registration.name,
                    context: component,
                    root,
                });
                if (result === false) continue;
                if (result !== undefined) {
                    if (!result || typeof result !== 'object' || Array.isArray(result)) {
                        throw new TypeError(
                            `Setup for custom action "${registration.name}" must return an object, false, or undefined.`
                        );
                    }
                    Object.assign(scope.component, result);
                }
            }
        } catch (error) {
            const cleanupErrors = await teardownCustomActions(component);
            if (cleanupErrors.length) throw new AggregateError(
                [error, ...cleanupErrors],
                `Setup for custom action "${registration.name}" failed and prior scopes could not all be torn down.`
            );
            throw error;
        }

        component._customActionScopes.set(registration, scope);
    }
};

export async function teardownCustomActions(component) {
    const scopes = component._customActionScopes;
    if (!scopes) return [];
    const errors = [];
    // Delete before invoking user code so a reentrant removal cannot run the
    // same teardown a second time.
    const entries = [...scopes.entries()];
    scopes.clear();
    for (const [registration, scope] of entries) {
        if (!registration.teardown) continue;
        try {
            await registration.teardown.call(scope, scope.component);
        } catch (error) {
            errors.push(error);
        }
    }
    return errors;
};

export function resolveCustomAction(component, type, action) {
    const exact = type === '*'
        ? getCustomAction(`${component.options.type}:${action}`)
        : getCustomAction(`${type}:${action}`);
    if (exact && component._customActionScopes?.has(exact)) {
        return exact;
    }
    if (type !== '*') return null;
    const generic = getCustomAction(`*:${action}`);
    return generic && component._customActionScopes?.has(generic)
        ? generic
        : null;
};
