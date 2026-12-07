import { test, expect } from '@playwright/test';
import { renderPug } from '../src/lib/test/helpers.js';

function makePage({body = '', setup = '', afterInit = ''} = {}) {
    const bodyIndented = body
        .split('\n')
        .filter(line => line.length)
        .map(line => `            ${line}`)
        .join('\n');
    const setupIndented = setup
        .split('\n')
        .map(line => `            ${line}`)
        .join('\n');
    const afterInitIndented = afterInit
        .split('\n')
        .map(line => `            ${line}`)
        .join('\n');
    return `doctype html
html
    head
        title Custom action tests
    body
        div#sfroot
${bodyIndented}
        script(src="../../dist/SmarkForm.umd.js")
        script.
            window.actionLog = [];
            window.actionErrors = [];
            window.addEventListener('unhandledrejection', ev => {
                window.actionErrors.push(ev.reason?.code || ev.reason?.message || String(ev.reason));
                ev.preventDefault();
            });
${setupIndented}
            window.form = new SmarkForm(document.querySelector('#sfroot'));
${afterInitIndented}
`;
}

async function setupPage(page, options) {
    const rendered = await renderPug({title: 'Custom action tests', src: makePage(options)});
    await page.goto(rendered.url);
    await page.waitForFunction(() => typeof window.form !== 'undefined');
    await page.evaluate(async () => {
        await form.rendered;
        if (window.form2) await form2.rendered;
    });
    return rendered.onClosed;
}

test.describe('typed custom action registry and dispatch', () => {
    test('validates qualified names and rejects duplicate registrations', async ({page}) => {
        let onClosed;
        try {
            onClosed = await setupPage(page, {
                setup: `
                    window.registrationErrors = [];
                    for (const name of ['', 'run', 'missing:run', 'form:', 'form:a:b']) {
                        try { SmarkForm.registerCustomAction(name, () => {}); }
                        catch (error) { window.registrationErrors.push(name); }
                    }
                    window.invalidCallbacks = [];
                    for (const [name, handler, options] of [
                        ['form:acme.badHandler', null],
                        ['form:acme.badOptions', () => {}, null],
                        ['form:acme.badLegacySignature', () => {}, () => {}],
                        ['form:acme.badSetup', () => {}, {setup: null}],
                        ['form:acme.badTeardown', () => {}, {teardown: null}],
                        ['form:acme.badAllowedPaths', () => {}, {allowedPaths: 'foo/bar'}],
                        ['form:acme.badAllowedPathEntry', () => {}, {allowedPaths: ['/foo', '']}],
                        ['form:acme.badAllowedPathPattern', () => {}, {allowedPaths: ['/foo/*']}],
                    ]) {
                        try { SmarkForm.registerCustomAction(name, handler, options); }
                        catch (error) { window.invalidCallbacks.push(name); }
                    }
                    SmarkForm.registerCustomAction('form:acme.run', () => {});
                    try { SmarkForm.registerCustomAction('form:acme.run', () => {}); }
                    catch (error) { window.duplicateRejected = true; }
                `,
            });
            const result = await page.evaluate(() => ({
                registrationErrors,
                invalidCallbacks: window.invalidCallbacks,
                duplicateRejected: window.duplicateRejected,
            }));
            expect(result.registrationErrors).toEqual(['', 'run', 'missing:run', 'form:', 'form:a:b']);
            expect(result.invalidCallbacks).toEqual([
                'form:acme.badHandler',
                'form:acme.badOptions',
                'form:acme.badLegacySignature',
                'form:acme.badSetup',
                'form:acme.badTeardown',
                'form:acme.badAllowedPaths',
                'form:acme.badAllowedPathEntry',
                'form:acme.badAllowedPathPattern',
            ]);
            expect(result.duplicateRejected).toBe(true);
        } finally {
            if (onClosed) await onClosed();
        }
    });

    test('typed discovery selects the nearest matching component and does not use wildcard fallback', async ({page}) => {
        let onClosed;
        try {
            onClosed = await setupPage(page, {
                body: `div(data-smark={type:"form", name:"outer"})
    div(data-smark={type:"form", name:"inner"})
        button#typed(data-smark={action:"form:acme.run"}) Run
        button#wildcard(data-smark={action:"form:acme.missing"}) Missing`,
                setup: `
                    SmarkForm.registerCustomAction('form:acme.run', (data, options) => {
                        window.actionLog.push(options.context.getPath());
                    });
                    SmarkForm.registerCustomAction('*:acme.missing', () => {
                        window.actionLog.push('wildcard');
                    });
                `,
            });
            await page.locator('#typed').click();
            await page.locator('#wildcard').click();
            const result = await page.evaluate(() => ({actionLog, actionErrors}));
            expect(result.actionLog).toEqual(['/outer/inner']);
            expect(result.actionErrors).toContain('UNKNOWN_ACTION');
        } finally {
            if (onClosed) await onClosed();
        }
    });

    test('allowedPaths matches absolute paths exactly and relative paths as trigger-path suffixes', async ({page}) => {
        let onClosed;
        try {
            onClosed = await setupPage(page, {
                body: `div(data-smark={type:"form", name:"foo"})
    div(data-smark={type:"form", name:"bar"})
        button#absolute(data-smark={action:"form:acme.path"}) Absolute
    div(data-smark={type:"form", name:"baz"})
        div(data-smark={type:"form", name:"qux"})
            button#nestedSuffix(data-smark={action:"form:acme.path"}) Nested suffix
    div(data-smark={type:"form", name:"blocked"})
        button#blocked(data-smark={action:"form:acme.path"}) Blocked
        button#wildcardFallback(data-smark={action:"*:acme.path"}) Wildcard fallback
div(data-smark={type:"form", name:"baz"})
    div(data-smark={type:"form", name:"qux"})
        button#rootSuffix(data-smark={action:"form:acme.path"}) Root suffix`,
                setup: `
                    SmarkForm.registerCustomAction('form:acme.path', (data, options) => {
                        window.actionLog.push('typed:' + options.origin.getPath());
                    }, {allowedPaths: ['/foo/bar', 'baz/qux']});
                    SmarkForm.registerCustomAction('*:acme.path', (data, options) => {
                        window.actionLog.push('wildcard:' + options.origin.getPath());
                    });
                `,
            });
            await page.locator('#absolute').click();
            await page.locator('#nestedSuffix').click();
            await page.locator('#rootSuffix').click();
            await page.locator('#wildcardFallback').click();
            await page.locator('#blocked').click();
            await page.waitForTimeout(20);
            const result = await page.evaluate(() => ({actionLog, actionErrors}));
            expect(result.actionLog).toEqual([
                'typed:/foo/bar',
                'typed:/foo/baz/qux',
                'typed:/baz/qux',
                'wildcard:/foo/blocked',
            ]);
            expect(result.actionErrors).toContain('UNKNOWN_ACTION');
        } finally {
            if (onClosed) await onClosed();
        }
    });

    test('malformed qualified actions fail even with explicit wildcard context', async ({page}) => {
        let onClosed;
        try {
            onClosed = await setupPage(page, {
                body: `div(data-smark={type:"form", name:"one"})
    button#malformed(data-smark={action:"form:acme:malformed", context:"*"}) Malformed`,
            });
            await page.locator('#malformed').click();
            await page.waitForTimeout(20);
            const result = await page.evaluate(() => actionErrors);
            expect(result).toContain('UNKNOWN_ACTION');
        } finally {
            if (onClosed) await onClosed();
        }
    });

    test('wildcard dispatch prefers exact type at the nearest candidate, then nearest generic over distant exact', async ({page}) => {
        let onClosed;
        try {
            onClosed = await setupPage(page, {
                body: `div(data-smark={type:"form", name:"outer"})
    ul(data-smark={type:"list", name:"tasks", min_items:0, of:"form"})
        li(data-smark={role:"header"})
            button#nearest(data-smark={action:"*:acme.nearest"}) Nearest
        li`,
                setup: `
                    SmarkForm.registerCustomAction('form:acme.nearest', (data, options) => {
                        window.actionLog.push('exact:' + options.context.getPath());
                    });
                    SmarkForm.registerCustomAction('*:acme.nearest', (data, options) => {
                        window.actionLog.push('generic:' + options.context.getPath());
                    });
                    SmarkForm.registerCustomAction('form:acme.precedence', (data, options) => {
                        window.actionLog.push('outer-exact:' + options.context.getPath());
                    });
                    SmarkForm.registerCustomAction('*:acme.precedence', (data, options) => {
                        window.actionLog.push('nearest-generic:' + options.context.getPath());
                    });
                `,
            });
            await page.locator('#nearest').click();
            const result = await page.evaluate(() => actionLog);
            expect(result).toEqual(['generic:/outer/tasks']);
        } finally {
            if (onClosed) await onClosed();
        }
    });

    test('wildcard query uses exact registration before generic on the same component', async ({page}) => {
        let onClosed;
        try {
            onClosed = await setupPage(page, {
                body: `div(data-smark={type:"form", name:"outer"})
    button#run(data-smark={action:"*:acme.pick"}) Run`,
                setup: `
                    SmarkForm.registerCustomAction('form:acme.pick', (data, options) => {
                        window.actionLog.push('exact:' + options.context.getPath());
                    });
                    SmarkForm.registerCustomAction('*:acme.pick', (data, options) => {
                        window.actionLog.push('generic:' + options.context.getPath());
                    });
                `,
            });
            await page.locator('#run').click();
            const result = await page.evaluate(() => actionLog);
            expect(result).toEqual(['exact:/outer']);
        } finally {
            if (onClosed) await onClosed();
        }
    });

    test('explicit context is authoritative and wildcard context dispatches eligible matches in order', async ({page}) => {
        let onClosed;
        try {
            onClosed = await setupPage(page, {
                body: `div(data-smark={type:"form", name:"one"})
    input(data-smark={type:"input", name:"value"})
    button#explicit(data-smark={action:"form:acme.explicit", context:"..", target:"one"}) Explicit
div(data-smark={type:"form", name:"two"})
button#wild(data-smark={action:"*:acme.all", context:"*"}) All`,
                setup: `
                    SmarkForm.registerCustomAction('form:acme.explicit', (data, options) => {
                        window.actionLog.push({
                            kind: 'explicit',
                            context: options.context.getPath(),
                            target: options.target?.getPath(),
                            origin: options.origin.targetNode.id,
                        });
                    });
                    SmarkForm.registerCustomAction('*:acme.all', (data, options) => {
                        window.actionLog.push({
                            context: options.context.getPath(),
                            origin: options.origin.targetNode.id,
                        });
                    });
                `,
            });
            await page.locator('#explicit').click();
            await page.locator('#wild').click();
            const result = await page.evaluate(() => actionLog);
            expect(result).toEqual([
                {kind: 'explicit', context: '/', target: '/one', origin: 'explicit'},
                {context: '/one', origin: 'wild'},
                {context: '/two', origin: 'wild'},
            ]);
        } finally {
            if (onClosed) await onClosed();
        }
    });

    test('qualified registration cannot replace an unqualified built-in action', async ({page}) => {
        let onClosed;
        try {
            onClosed = await setupPage(page, {
                body: `input(data-smark={type:"input", name:"value"})
button#export(data-smark={action:"export"}) Export`,
                setup: `
                    SmarkForm.registerCustomAction('form:acme.export', () => {
                        window.actionLog.push('custom');
                    });
                `,
            });
            await page.locator('#export').click();
            const result = await page.evaluate(() => ({
                actionLog,
                actions: Object.keys(form.actions),
            }));
            expect(result.actionLog).toEqual([]);
            expect(result.actions).toContain('export');
        } finally {
            if (onClosed) await onClosed();
        }
    });

    test('setup and handler share global/root/component scopes with independent lifetimes', async ({page}) => {
        let onClosed;
        try {
            onClosed = await setupPage(page, {
                body: `button#run(data-smark={action:"form:acme.scoped"}) Run`,
                setup: `
                    window.scopesByRoot = new Map();
                    SmarkForm.registerCustomAction(
                        'form:acme.scoped',
                        function (_data, options) {
                            window.actionLog.push({
                                globalCount: this.global.count,
                                rootCount: this.root.count,
                                componentMarker: this.component.marker,
                                sameScope: window.scopesByRoot.get(options.context.targetNode.id) === this,
                                contextMatches: options.context === this.context,
                                rootMatches: this.rootForm === this.context.root,
                            });
                        },
                        {setup: async function ({root}) {
                            await Promise.resolve();
                            this.global.count = (this.global.count || 0) + 1;
                            this.root.count = (this.root.count || 0) + 1;
                            window.scopesByRoot.set(root.targetNode.id, this);
                            return {marker: this.global.count};
                        }}
                    );
                `,
                afterInit: `
                    const second = document.querySelector('#sfroot').cloneNode(true);
                    second.id = 'second';
                    document.body.appendChild(second);
                    window.form2 = new SmarkForm(second);
                `,
            });
            await page.locator('#sfroot #run').click();
            await page.locator('#second #run').click();
            const result = await page.evaluate(() => actionLog);
            expect(result).toEqual([
                {
                    globalCount: 2,
                    rootCount: 1,
                    componentMarker: 1,
                    sameScope: true,
                    contextMatches: true,
                    rootMatches: true,
                },
                {
                    globalCount: 2,
                    rootCount: 1,
                    componentMarker: 2,
                    sameScope: true,
                    contextMatches: true,
                    rootMatches: true,
                },
            ]);
        } finally {
            if (onClosed) await onClosed();
        }
    });

    test('setup decline removes that registration and permits wildcard fallback only for wildcard triggers', async ({page}) => {
        let onClosed;
        try {
            onClosed = await setupPage(page, {
                body: `button#wild(data-smark={action:"*:acme.decline"}) Wildcard
button#typed(data-smark={action:"form:acme.decline"}) Typed`,
                setup: `
                    SmarkForm.registerCustomAction(
                        'form:acme.decline',
                        () => window.actionLog.push('exact-handler'),
                        {setup: () => false}
                    );
                    SmarkForm.registerCustomAction(
                        '*:acme.decline',
                        () => window.actionLog.push('generic-handler')
                    );
                `,
            });
            await page.locator('#wild').click();
            await page.locator('#typed').click();
            await page.waitForTimeout(20);
            const result = await page.evaluate(() => ({actionLog, actionErrors}));
            expect(result.actionLog).toEqual(['generic-handler']);
            expect(result.actionErrors).toContain('UNKNOWN_ACTION');
        } finally {
            if (onClosed) await onClosed();
        }
    });

    test('teardown runs after beforeRemoval while the context DOM remains connected', async ({page}) => {
        let onClosed;
        try {
            onClosed = await setupPage(page, {
                body: `ul(data-smark={type:"list", name:"items", min_items:0, of:"form"})
    li
        input(data-smark={type:"input", name:"value"})`,
                setup: `
                    SmarkForm.registerCustomAction(
                        'form:acme.lifecycle',
                        () => {},
                        {
                            setup: () => ({ready: true}),
                            teardown: function (state) {
                            window.actionLog.push({
                                type: 'teardown',
                                path: this.context.getPath(),
                                sameState: state === this.component,
                                connected: this.context.targetNode.isConnected,
                            });
                            }
                        }
                    );
                    SmarkForm.registerCustomAction(
                        'form:acme.noSetup',
                        () => {},
                        {teardown: function (state) {
                            window.actionLog.push({
                                type: 'empty-state teardown',
                                empty: Object.keys(state).length === 0,
                                connected: this.context.targetNode.isConnected,
                            });
                        }}
                    );
                `,
            });
            const result = await page.evaluate(async () => {
                const list = form.find('/items');
                await list.addItem(null, {silent: true});
                const item = list.children[0];
                form.onAll('beforeRemoval', ev => actionLog.push({
                    type: 'event',
                    path: ev.context.getPath(),
                    connected: ev.context.targetNode.isConnected,
                }));
                await list.removeItem(null, {target: item, silent: true});
                return {
                    actionLog,
                    detached: !item.targetNode.isConnected,
                    count: list.children.length,
                };
            });
            expect(result.actionLog).toEqual([
                {type: 'event', path: '/items/0/value', connected: true},
                {type: 'event', path: '/items/0', connected: true},
                {type: 'teardown', path: '/items/0', sameState: true, connected: true},
                {type: 'empty-state teardown', empty: true, connected: true},
            ]);
            expect(result.detached).toBe(true);
            expect(result.count).toBe(0);
        } finally {
            if (onClosed) await onClosed();
        }
    });

    test('setup failures use render-error handling and settle the rendered promise', async ({page}) => {
        let onClosed;
        try {
            onClosed = await setupPage(page, {
                body: `input(data-smark={type:"input", name:"value"})`,
                setup: `
                    SmarkForm.registerCustomAction(
                        'form:acme.prior',
                        () => {},
                        {
                            setup: () => { window.actionLog.push('prior setup'); return {}; },
                            teardown: () => { window.actionLog.push('prior rollback'); },
                        }
                    );
                    SmarkForm.registerCustomAction(
                        'form:acme.broken',
                        () => {},
                        {setup: () => { throw new Error('setup exploded'); }}
                    );
                `,
            });
            const result = await page.evaluate(async () => {
                await form.rendered;
                return {
                    text: document.body.textContent,
                    actionLog,
                };
            });
            expect(result.text).toContain('CUSTOM_ACTION_SETUP_ERROR');
            expect(result.actionLog).toEqual(['prior setup', 'prior rollback']);
        } finally {
            if (onClosed) await onClosed();
        }
    });

    test('teardown errors do not skip other teardown callbacks or list bookkeeping', async ({page}) => {
        let onClosed;
        try {
            onClosed = await setupPage(page, {
                body: `ul(data-smark={type:"list", name:"items", min_items:0, of:"form"})
    li`,
                setup: `
                    SmarkForm.registerCustomAction('form:acme.failTeardown', () => {}, {
                        setup: () => ({}),
                        teardown: () => { window.actionLog.push('failed teardown'); throw new Error('teardown exploded'); },
                    });
                    SmarkForm.registerCustomAction('form:acme.keepTeardown', () => {}, {
                        setup: () => ({}),
                        teardown: () => { window.actionLog.push('continued teardown'); },
                    });
                `,
            });
            const result = await page.evaluate(async () => {
                const list = form.find('/items');
                await list.addItem(null, {silent: true});
                const item = list.children[0];
                let error = '';
                try {
                    await list.removeItem(null, {target: item, silent: true});
                } catch (caught) {
                    error = [caught.message, ...(caught.errors || []).flatMap(error =>
                        [error.message, ...(error.errors || []).map(nested => nested.message)]
                    )].join(' | ');
                }
                return {
                    error,
                    actionLog,
                    detached: !item.targetNode.isConnected,
                    count: list.children.length,
                };
            });
            expect(result.error).toContain('teardown exploded');
            expect(result.actionLog).toEqual(['failed teardown', 'continued teardown']);
            expect(result.detached).toBe(true);
            expect(result.count).toBe(0);
        } finally {
            if (onClosed) await onClosed();
        }
    });
});
