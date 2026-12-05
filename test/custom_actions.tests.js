import { test, expect } from '@playwright/test';
import { renderPug } from '../src/lib/test/helpers.js';

function makePage({body = '', setup = ''} = {}) {
    const bodyIndented = body
        .split('\n')
        .filter(line => line.length)
        .map(line => `            ${line}`)
        .join('\n');
    const setupIndented = setup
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
`;
}

async function setupPage(page, options) {
    const rendered = await renderPug({title: 'Custom action tests', src: makePage(options)});
    await page.goto(rendered.url);
    await page.waitForFunction(() => typeof window.form !== 'undefined');
    await page.evaluate(() => form.rendered);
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
                    SmarkForm.registerCustomAction('form:acme.run', () => {});
                    try { SmarkForm.registerCustomAction('form:acme.run', () => {}); }
                    catch (error) { window.duplicateRejected = true; }
                `,
            });
            const result = await page.evaluate(() => ({
                registrationErrors,
                duplicateRejected: window.duplicateRejected,
            }));
            expect(result.registrationErrors).toEqual(['', 'run', 'missing:run', 'form:', 'form:a:b']);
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
    button#explicit(data-smark={action:"form:acme.explicit", context:".."}) Explicit
div(data-smark={type:"form", name:"two"})
button#wild(data-smark={action:"*:acme.all", context:"*"}) All`,
                setup: `
                    SmarkForm.registerCustomAction('form:acme.explicit', (data, options) => {
                        window.actionLog.push('explicit:' + options.context.getPath());
                    });
                    SmarkForm.registerCustomAction('*:acme.all', (data, options) => {
                        window.actionLog.push(options.context.getPath());
                    });
                `,
            });
            await page.locator('#explicit').click();
            await page.locator('#wild').click();
            const result = await page.evaluate(() => actionLog);
            expect(result).toEqual(['explicit:/', '/one', '/two']);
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
});
