import { test, expect } from '@playwright/test';
import { renderPug } from '../src/lib/test/helpers.js';

const pugSrc = `doctype html
html
    head
        title Component removal lifecycle
    body
        div#sfroot
            ul(data-smark={type:"list", name:"items", min_items:0, of:"form"})
                li
                    div(data-smark={type:"form", name:"nested"})
                        input(data-smark={type:"input", name:"value"})
        script(src="../../dist/SmarkForm.umd.js")
        script.
            window.form = new SmarkForm(document.querySelector("#sfroot"));
`;

async function setupPage(page) {
    const rendered = await renderPug({ title: 'Component removal lifecycle', src: pugSrc });
    await page.goto(rendered.url);
    await page.waitForFunction(() => typeof window.form !== 'undefined');
    await page.evaluate(async () => {
        await form.rendered;
        await form.find('/items').addItem(null, {silent: true});
    });
    return rendered.onClosed;
}

test.describe('component subtree removal lifecycle', () => {
    test('keeps beforeUnrender root-only, then notifies descendants before detaching once', async ({ page }) => {
        let onClosed;
        try {
            onClosed = await setupPage(page);
            const result = await page.evaluate(async () => {
                const list = form.find('/items');
                const item = list.children[0];
                const nested = item.children.nested;
                const field = nested.children.value;
                const log = [];

                item.onLocal('beforeUnrender', ev => log.push({
                    type: 'beforeUnrender',
                    context: ev.context.getPath(),
                }));
                form.onAll('beforeUnrender', ev => log.push({
                    type: 'rootSawBeforeUnrender',
                    context: ev.context.getPath(),
                }));
                for (const component of [field, nested, item]) {
                    component.onLocal('beforeRemoval', ev => {
                        log.push({
                            type: 'beforeRemoval',
                            context: ev.context.getPath(),
                            connected: component.targetNode.isConnected,
                            itemConnected: item.targetNode.isConnected,
                            cancelable: typeof ev.preventDefault === 'function',
                        });
                        ev.preventDefault?.();
                    });
                }

                await list.removeItem(null, {target: item, silent: true});
                return {
                    log,
                    itemDetached: !item.targetNode.isConnected,
                    listChildren: list.children.length,
                };
            });

            expect(result.log.filter(({type}) => type === 'beforeUnrender')).toHaveLength(1);
            expect(result.log.filter(({type}) => type === 'rootSawBeforeUnrender')).toHaveLength(1);
            expect(result.log.filter(({type}) => type === 'beforeRemoval').map(({context}) => context))
                .toEqual(['/items/0/nested/value', '/items/0/nested', '/items/0']);
            expect(result.log.filter(({type}) => type === 'beforeRemoval').every(
                ({connected, itemConnected, cancelable}) => connected && itemConnected && !cancelable
            )).toBe(true);
            expect(result.itemDetached).toBe(true);
            expect(result.listChildren).toBe(0);
        } finally {
            if (onClosed) await onClosed();
        }
    });

    test('continues descendant cleanup and completes list bookkeeping when a cleanup listener throws', async ({ page }) => {
        let onClosed;
        try {
            onClosed = await setupPage(page);
            const result = await page.evaluate(async () => {
                const list = form.find('/items');
                const item = list.children[0];
                const nested = item.children.nested;
                const field = nested.children.value;
                const log = [];

                field.onLocal('beforeRemoval', () => {
                    log.push('field');
                    throw new Error('field cleanup failed');
                });
                nested.onLocal('beforeRemoval', () => log.push('nested'));
                item.onLocal('beforeRemoval', () => log.push('item'));

                let error = null;
                try {
                    await list.removeItem(null, {target: item, silent: true});
                } catch (caught) {
                    error = caught.message;
                }
                return {
                    error,
                    log,
                    itemDetached: !item.targetNode.isConnected,
                    listChildren: list.children.length,
                };
            });

            expect(result.error).toContain('field cleanup failed');
            expect(result.log).toEqual(['field', 'nested', 'item']);
            expect(result.itemDetached).toBe(true);
            expect(result.listChildren).toBe(0);
        } finally {
            if (onClosed) await onClosed();
        }
    });
});
