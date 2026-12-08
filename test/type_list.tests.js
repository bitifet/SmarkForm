import { test, expect } from '@playwright/test';
import {renderPug} from '../src/lib/test/helpers.js';

const pugSrc = (// {{{
`extends layout.pug
block mainForm
    .section
        div
            span
                span Employees (
                span(data-smark={
                    action: "count",
                    context: "employees",
                })
                span )
            button(data-smark = {
                action: "addItem",
                context: "employees",
                autoscroll: "self",
            }) ➕
            button(data-smark = {
                action: "removeItem",
                context: "employees",
                preserve_non_empty: true,
            }, title="Remove last non-empty employee") ➖
            button(data-smark = {
                action: "removeItem",
                context: "employees",
                target: "*",
                preserve_non_empty: true,
            }, title="Clear all empty employee") 🧹
        div(data-smark = {
            type: "list",
            export_empties: true,
            name: "employees",
            min_items: 0,
        })
            fieldset(data-smark={
                export_empties: false
            })
                button(data-smark = {
                    action: "removeItem",
                    hotkey: "-",
                }) ➖
                p
                    label First Name
                    input(
                        data-smark="input"
                        name="name"
                        placeholder="Name"
                    )
                p
                    label Last Name
                    input(
                        data-smark="input"
                        name="lastName"
                        placeholder="Surnme"
                    )
                +inputlist("Telephones")(
                    name="phones"
                    type="tel",
                    max_items=4,
                    placeholder="Telephone",
                    removeFailback="clear"
                )
                +inputlist("Emails")(
                    type="email",
                    max_items=4,
                    placeholder="Email",
                    removeFailback="clear"
                )
        div
            button(data-smark = {
                action: "addItem",
                context: "employees",
                autoscroll: "elegant",
                hotkey: "+",
            }) ➕
            button(data-smark = {
                action: "removeItem",
                context: "employees",
                preserve_non_empty: true,
                autoscroll: "elegant",
            }, title="Remove last non-empty employee") ➖
            button(data-smark = {
                action: "removeItem",
                context: "employees",
                target: "*",
                autoscroll: "elegant",
                preserve_non_empty: true,
            }, title="Clear all empty employees") 🧹
mixin inputlist(label="Annonymous")
    div
        -
            //- Acccepted attributes:
            const {
                name=label.toLowerCase(),
                min_items,
                max_items,
                removeFailback, // none / clear / throw
                ...atts // Extra attributes for inputs (placeholder, etc...)
            } = attributes;
        label= label
        ul(data-smark = {
            name: name,
            type: "list",
            of: "input",
            min_items,
            max_items,
        })
            li
                button(data-smark = {
                    action: "addItem",
                }) ➕
                input(data-smark)&attributes(atts)
                button(data-smark = {
                    action: "removeItem",
                    failback: removeFailback,
                }) ➖
`);// }}}

const TheSimpsons = {//{{{
    "employees": [
        {
            "name": "Homer",
            "lastName": "Simpson",
            "phones": [
                "555123456",
                "555000555"
            ],
            "emails": [
                "homer@simpsons.homer",
                "TheSimpsons@simpsons.home"
            ]
        },
        {
            "name": "Marge",
            "lastName": "Simpson",
            "phones": [
                "555654321",
                "555000555"
            ],
            "emails": [
                "marge@simpsons.home",
                "TheSimpsons@simpsons.home"
            ]
        },
        {
            "name": "Bart",
            "lastName": "Simpson",
            "phones": [
                "555000555"
            ],
            "emails": [
                "TheSimpsons@simpsons.home",
            ]
        },
        {
            "name": "Lisa",
            "lastName": "Simpson",
            "phones": [
                "555000555"
            ],
            "emails": [
                "TheSimpsons@simpsons.home"
            ]
        }
    ]
};//}}}


test.describe('List Component Type Test', () => {
    const test_title = 'List Component Type Test';

    // Configure tests to run serially to maintain state replay logic
    test.describe.configure({ mode: 'serial' });

    test('addItem action works', async ({ page }) => {//{{{
        let onClosed;
        try {
            const rendered = await renderPug({
                title: test_title,
                src: pugSrc,
            });
            onClosed = rendered.onClosed;
            await page.goto(rendered.url);
            const listLength = await page.evaluate(async () => {
                const list = form.find("/employees");
                await list.addItem();
                await list.addItem();
                await list.addItem();
                return list.count();
            });
            expect(listLength).toBe(3);
        } finally {
            if (onClosed) await onClosed();
        }
    });//}}}

    test('removeItem action works', async ({ page }) => {//{{{
        let onClosed;
        try {
            const rendered = await renderPug({
                title: test_title,
                src: pugSrc,
            });
            onClosed = rendered.onClosed;
            await page.goto(rendered.url);

            const listLength = await page.evaluate(async () => {
                const list = form.find("/employees");
                // Replay ops from previous test
                await list.addItem();
                await list.addItem();
                await list.addItem();
                // Current test operation
                await list.removeItem();
                return list.count();
            });
            expect(listLength).toBe(2);
        } finally {
            if (onClosed) await onClosed();
        }
    });//}}}


    test('min_items limit applies', async ({ page }) => {//{{{
        let onClosed;
        try {
            const rendered = await renderPug({
                title: test_title,
                src: pugSrc,
            });
            onClosed = rendered.onClosed;
            await page.goto(rendered.url);

            const lengths = await page.evaluate(async () => {
                // Replay ops from previous tests
                const list = form.find("/employees");
                await list.addItem();
                await list.addItem();
                await list.addItem();
                await list.removeItem();
                // Current test operation
                let errorCode, bubbledErrorCode;
                form.onAll("error", err=>bubbledErrorCode=err.code);
                const phonesList = form.find("/employees/0/phones");
                phonesList.onAll("error", err=>errorCode=err.code);
                const initial = phonesList.count(); // Items after initial render.
                await phonesList.removeItem();
                const final = phonesList.count(); // Items after removal attempt.
                return {initial, final, errorCode, bubbledErrorCode};
            });
            expect(lengths.initial).toBe(1);
            expect(lengths.final).toBe(1);
            expect(lengths.errorCode).toBe("LIST_MIN_ITEMS_REACHED");
            expect(lengths.bubbledErrorCode).toBe("LIST_MIN_ITEMS_REACHED");
        } finally {
            if (onClosed) await onClosed();
        }
    });//}}}

    test('max_items limit applies', async ({ page }) => {//{{{
        let onClosed;
        try {
            const rendered = await renderPug({
                title: test_title,
                src: pugSrc,
            });
            onClosed = rendered.onClosed;
            await page.goto(rendered.url);

            const lengths = await page.evaluate(async () => {
                // Replay ops from previous tests
                const list = form.find("/employees");
                await list.addItem();
                await list.addItem();
                await list.addItem();
                await list.removeItem();
                // Current test operation
                let errorCode, bubbledErrorCode;
                form.onAll("error", err=>bubbledErrorCode=err.code);
                const phonesList = form.find("/employees/0/phones");
                phonesList.onAll("error", err=>errorCode=err.code);
                const initial = phonesList.count(); // Items after initial render.
                await phonesList.addItem();
                await phonesList.addItem();
                await phonesList.addItem();
                await phonesList.addItem();
                await new Promise(resolve=>setTimeout(resolve, 0)); // (bubbling...)
                const final = phonesList.count(); // Items after removal attempt.
                return {initial, final, errorCode, bubbledErrorCode};
            });
            expect(lengths.initial).toBe(1);
            expect(lengths.final).toBe(4);
            expect(lengths.errorCode).toBe("LIST_MAX_ITEMS_REACHED");
            expect(lengths.bubbledErrorCode).toBe("LIST_MAX_ITEMS_REACHED");
        } finally {
            if (onClosed) await onClosed();
        }
    });//}}}

    test('Imports correctly', async ({ page }) => {//{{{
        let onClosed;
        try {
            const rendered = await renderPug({
                title: test_title,
                src: pugSrc,
            });
            onClosed = rendered.onClosed;
            await page.goto(rendered.url);

            const picks = await page.evaluate(async data => {

                // Let's make some changes...
                data.foo = "Some ignored data";
                data.employees[2].emails.push(
                    "bart@simpsons.home",
                    "barty@simpsons.home",
                    "bartisgreat@simpsons.home",
                    "onlybart@simpsons.home",
                );
                data.employees[3].phones.push("", "");

                await form.import(data);

                return {
                    overallLength: await form.find("/employees").count(),
                    housePhone: await form.find("/employees/0/phones/1").export(),
                    bartEmailsCount: await form.find("/employees/2/emails").count(),
                    lisaImportedPhones: await form.find("/employees/3/phones").count(),
                };

            }, TheSimpsons);

            expect(picks.overallLength).toBe(4);
            expect(picks.housePhone).toBe("555000555");
            expect(picks.bartEmailsCount).toBe(4);
            expect(picks.lisaImportedPhones).toBe(3);
        } finally {
            if (onClosed) await onClosed();
        }
    });//}}}

    test('Exports correctly', async ({ page }) => {//{{{
        let onClosed;
        try {
            const rendered = await renderPug({
                title: test_title,
                src: pugSrc,
            });
            onClosed = rendered.onClosed;
            await page.goto(rendered.url);

            const exported = await page.evaluate(async data => {
                // Replay import from previous test
                data.foo = "Some ignored data";
                data.employees[2].emails.push(
                    "bart@simpsons.home",
                    "barty@simpsons.home",
                    "bartisgreat@simpsons.home",
                    "onlybart@simpsons.home",
                );
                data.employees[3].phones.push("", "");
                await form.import(data);

                // Current test operation: Fix Hommer's email.
                form.find("/employees/0/emails/0")
                    .targetNode
                    .querySelector("input")
                    .value = "homer@simpsons.home"
                ;

                return await form.export();

            }, TheSimpsons);

            expect(exported.employees[0].emails[0]).toBe("homer@simpsons.home");
            expect(exported.employees[1]).toEqual(TheSimpsons.employees[1]);
        } finally {
            if (onClosed) await onClosed();
        }
    });//}}}

    test('list\'s "count" action triggers to be updated', async ({ page }) => {//{{{
        let onClosed;
        try {
            const rendered = await renderPug({
                title: test_title,
                src: pugSrc,
            });
            onClosed = rendered.onClosed;
            await page.goto(rendered.url);

            const countUpdates = await page.evaluate(async () => {
                const list = form.find("/employees");
                const countTrigger = document.querySelector('[data-smark*="count"]');
                
                await list.import([]); // Start from empty list
                const initialCount = countTrigger.textContent;
                
                await list.addItem();
                const afterAddCount = countTrigger.textContent;
                
                await list.addItem();  
                const afterSecondAddCount = countTrigger.textContent;
                
                await list.removeItem();
                const afterRemoveCount = countTrigger.textContent;
                
                return {
                    initial: parseInt(initialCount) || 0,
                    afterAdd: parseInt(afterAddCount) || 0,
                    afterSecondAdd: parseInt(afterSecondAddCount) || 0,
                    afterRemove: parseInt(afterRemoveCount) || 0
                };
            });
            
            // The list starts with min_items: 0, so should start with 0 items
            expect(countUpdates.initial).toBe(0);
            expect(countUpdates.afterAdd).toBe(1);
            expect(countUpdates.afterSecondAdd).toBe(2);
            expect(countUpdates.afterRemove).toBe(1);
        } finally {
            if (onClosed) await onClosed();
        }
    });//}}}

    // TODO: Review this test.  (It passes unconditionally...)
    // it('list\'s addItem and removeItem triggers to be non navigable', async function() {//{{{
    //     const navigationResult = await page.evaluate(async () => {
    //         // Check for buttons that have hotkeys and are inside the list context
    //         const buttons = Array.from(document.querySelectorAll('button[data-smark]'));
    //         const results = {};
    //         
    //         buttons.forEach((button, index) => {
    //             try {
    //                 const smData = JSON.parse(button.getAttribute('data-smark'));
    //                 if (smData.action === 'addItem' || smData.action === 'removeItem') {
    //                     results[`button_${index}_action`] = smData.action;
    //                     results[`button_${index}_hasHotkey`] = !!smData.hotkey;
    //                     results[`button_${index}_tabIndex`] = button.tabIndex;
    //                     results[`button_${index}_hasTabIndexAttr`] = button.hasAttribute('tabindex');
    //                 }
    //             } catch (e) {
    //                 // Skip buttons with invalid JSON
    //             }
    //         });
    //         
    //         return results;
    //     });
    //     
    //     // The implementation makes buttons non-navigable only if they have hotkeys AND are inside list context
    //     // For buttons that have hotkeys, they should be non-navigable (tabindex -1)
    //     Object.keys(navigationResult).forEach(key => {
    //         if (key.includes('_hasHotkey') && navigationResult[key]) {
    //             const index = key.split('_')[1];
    //             const tabIndexKey = `button_${index}_hasTabIndexAttr`;
    //             const tabIndexValueKey = `button_${index}_tabIndex`;
    //             if (navigationResult[tabIndexKey]) {
    //                 assert.strictEqual(
    //                     navigationResult[tabIndexValueKey], 
    //                     -1, 
    //                     `Button with hotkey should have tabindex -1 to be non-navigable`
    //                 );
    //             }
    //         }
    //     });
    // });//}}}

});

// ─── Sortable list (drag-and-drop reorder) ────────────────────────────────────

const sortablePugSrc = `extends layout.pug
block mainForm
    div(data-smark={
        type: "list",
        sortable: true,
        name: "items",
        min_items: 0,
        max_items: 10,
    })
        input(data-smark={
            type: "input",
            name: "val",
        })
`;

test.describe('Sortable List – move reorder integrity', () => {
    test.describe.configure({ mode: 'serial' });

    test('move reorders items and subsequent add/remove still works after', async ({ page }) => {
        let onClosed;
        try {
            const rendered = await renderPug({
                title: 'Sortable List Test',
                src: sortablePugSrc,
            });
            onClosed = rendered.onClosed;
            await page.goto(rendered.url);

            const result = await page.evaluate(async () => {
                const list = form.find("/items");

                await list.addItem(null, {silent: true});
                await list.addItem(null, {silent: true});
                await list.addItem(null, {silent: true});

                await list.children[0].import("first", {silent: true});
                await list.children[1].import("second", {silent: true});
                await list.children[2].import("third", {silent: true});

                await list.move({
                    from: list.children[2],
                    to: list.children[0],
                });

                const afterMove = await list.export(null, {silent: true, export_empties: true});

                await list.addItem(null, {silent: true});
                await list.children[3].import("fourth", {silent: true});
                const afterAdd = await list.export(null, {silent: true, export_empties: true});

                await list.removeItem(null, {silent: true, failback: "none"});
                const afterRemove = await list.export(null, {silent: true, export_empties: true});

                return { afterMove, afterAdd, afterRemove };
            });

            expect(result.afterMove).toEqual(["third", "first", "second"]);
            expect(result.afterAdd).toEqual(["third", "first", "second", "fourth"]);
            expect(result.afterRemove).toEqual(["third", "first", "second"]);
        } finally {
            if (onClosed) await onClosed();
        }
    });

    test('drag reordering preserves each folded details state', async ({ page }) => {
        let onClosed;
        try {
            const rendered = await renderPug({
                title: 'Sortable Foldable Items',
                src: `extends layout.pug
block mainForm
    ul(data-smark={type:"list", name:"items", sortable:true, min_items:0, max_items:10})
        li(data-smark={type:"form", role:"item"})
            details.outer
                summary(data-smark-role="drag-handle") Record
                input(data-smark, name="name")
                details.inner
                    summary Nested details
                    input(data-smark, name="note")
`,
            });
            onClosed = rendered.onClosed;
            await page.goto(rendered.url);
            await page.evaluate(async () => {
                await form.import({items: [
                    {name: 'Alpha', note: 'Alpha note'},
                    {name: 'Beta', note: 'Beta note'},
                ]}, {silent: true});
                const list = form.find('/items');
                const sourceDetails = list.children[0].targetNode.querySelectorAll('details');
                sourceDetails[0].open = true;
                sourceDetails[1].open = true;
            });

            const result = await page.evaluate(async () => {
                const list = form.find('/items');
                const source = list.children[0].targetNode;
                const target = list.children[1].targetNode;
                const targetRect = target.getBoundingClientRect();
                const dataTransfer = {setDragImage() {}};
                const fire = (type, node, clientY = 0) => {
                    const event = new Event(type, {bubbles: true, cancelable: true});
                    Object.defineProperty(event, 'dataTransfer', {value: dataTransfer});
                    Object.defineProperty(event, 'clientY', {value: clientY});
                    Object.defineProperty(event, 'offsetX', {value: 0});
                    node.dispatchEvent(event);
                };

                fire('mousedown', source.querySelector('.outer > summary'));
                fire('dragstart', source);
                fire('dragover', target, targetRect.bottom - 1);
                fire('drop', target, targetRect.bottom - 1);
                fire('dragend', source);

                for (let i = 0; i < 80; i++) {
                    const values = await list.export(null, {silent: true, export_empties: true});
                    if (values[0]?.name === 'Beta') break;
                    await new Promise(resolve => setTimeout(resolve, 25));
                }

                return {
                    values: await list.export(null, {silent: true, export_empties: true}),
                    disclosureStates: list.children.map(item =>
                        Array.from(item.targetNode.querySelectorAll('details'), details => details.open)
                    ),
                };
            });

            expect(result.values.map(item => item.name)).toEqual(['Beta', 'Alpha']);
            expect(result.disclosureStates).toEqual([[false, false], [true, true]]);
        } finally {
            if (onClosed) await onClosed();
        }
    });
});

test('silent addItem triggers skip auto-opening and focus', async ({page}) => {
    let onClosed;
    try {
        const rendered = await renderPug({
            title: 'Silent List Addition',
            src: `extends layout.pug
block mainForm
    div(data-smark={type:"form", name:"plan"})
        button(type="button", data-smark={action:"addItem", context:"rows", silent:true}) Add row
        details.fold
            summary Rows
            ul(data-smark={type:"list", name:"rows", of:"form", min_items:0})
                li(data-smark={type:"form", role:"item"})
                    input(data-smark, name="value")
`,
        });
        onClosed = rendered.onClosed;
        await page.goto(rendered.url);

        const addButton = page.getByRole('button', {name:'Add row'});
        await addButton.focus();
        await addButton.click();

        await expect(page.locator('details.fold')).not.toHaveAttribute('open', '');
        await expect(page.locator('details.fold > ul > li')).toHaveCount(1);
        await expect(addButton).toBeFocused();
    } finally {
        if (onClosed) await onClosed();
    }
});

const interactiveDragHandlePugSrc = `extends layout.pug
block mainForm
    ul(data-smark={type:"list", name:"items", sortable:true, min_items:0})
        li
            button.menu-handle(type="button", data-smark-role="drag-handle", data-smark-action="removeItem") Menu
            div.handle-wrapper(data-smark={role:"drag-handle"})
                button.nested-button(type="button") Nested control
                input(data-smark, name="value")
            span.shorthand-role-only(data-smark-role="drag-handle") Shorthand handle
`;

test('drag-handle is not a list-template role', async ({ page }) => {
    let onClosed;
    try {
        const rendered = await renderPug({
            title: 'Role Context',
            src: `extends layout.pug
block mainForm
    ul(data-smark={type:"list", name:"items", sortable:true})
        li(data-smark-role="drag-handle") Invalid list template role
`,
        });
        onClosed = rendered.onClosed;
        await page.goto(rendered.url);
        await expect(page.getByText('LIST_UNKNOWN_TEMPLATE_ROLE')).toBeVisible();
    } finally {
        if (onClosed) await onClosed();
    }
});

test('an explicitly marked interactive handle can drag, but its interactive child cannot', async ({ page }) => {
    let onClosed;
    try {
        const rendered = await renderPug({
            title: 'Interactive Drag Handle',
            src: interactiveDragHandlePugSrc,
        });
        onClosed = rendered.onClosed;
        await page.goto(rendered.url);
        await page.evaluate(async () => {
            await form.import({items: [{value: 'A'}, {value: 'B'}]});
        });

        const result = await page.evaluate(async () => {
            const list = form.find('/items');
            const source = list.children[0].targetNode;
            const target = list.children[1].targetNode;
            const roleOnlyWrapper = source.querySelector('.handle-wrapper');
            const menuHandle = source.querySelector('.menu-handle');
            const discovery = {
                roleOnlyNodeResolvesToItem: list.getComponent(roleOnlyWrapper) === list.children[0],
                shorthandRoleOnlyNodeResolvesToItem: list.getComponent(source.querySelector('.shorthand-role-only')) === list.children[0],
                componentRole: list.getComponent(menuHandle)?.options?.role,
                nestedField: !!list.getComponent(source.querySelector('input')),
            };
            const dataTransfer = {setDragImage() {}};
            const fire = (type, node, clientY = 0) => {
                const event = new Event(type, {bubbles: true, cancelable: true});
                Object.defineProperty(event, 'dataTransfer', {value: dataTransfer});
                Object.defineProperty(event, 'clientY', {value: clientY});
                Object.defineProperty(event, 'offsetX', {value: 0});
                node.dispatchEvent(event);
            };

            // The nested button is interactive content inside a marked handle,
            // so it must not accidentally start a drag.
            fire('mousedown', source.querySelector('.nested-button'));
            fire('dragstart', source);
            fire('dragover', target);
            fire('drop', target);
            fire('dragend', source);
            const afterNestedControl = await list.export(null, {silent: true, export_empties: true});

            // The marked button itself is both the menu control and drag grip.
            const targetRect = target.getBoundingClientRect();
            fire('mousedown', source.querySelector('.menu-handle'));
            fire('dragstart', source);
            fire('dragover', target, targetRect.bottom - 1);
            fire('drop', target, targetRect.bottom - 1);
            fire('dragend', source);

            for (let i = 0; i < 40; i++) {
                const values = await list.export(null, {silent: true, export_empties: true});
                if (values[0]?.value === 'B') {
                    return {afterNestedControl, afterMarkedHandle: values, discovery};
                };
                await new Promise(resolve => setTimeout(resolve, 25));
            };
            return {
                afterNestedControl,
                afterMarkedHandle: await list.export(null, {silent: true, export_empties: true}),
                discovery,
            };
        });

        expect(result.afterNestedControl).toEqual([{value: 'A'}, {value: 'B'}]);
        expect(result.afterMarkedHandle).toEqual([{value: 'B'}, {value: 'A'}]);
        expect(result.discovery).toEqual({
            roleOnlyNodeResolvesToItem: true,
            shorthandRoleOnlyNodeResolvesToItem: true,
            componentRole: 'drag-handle',
            nestedField: true,
        });
    } finally {
        if (onClosed) await onClosed();
    }
});

const rootDragHandlePugSrc = `extends layout.pug
block mainForm
    ul(data-smark={type:"list", name:"rows", sortable:true, min_items:0})
        div Row
`;

test('an item root remains the fallback drag target when it has no explicit handles', async ({ page }) => {
    let onClosed;
    try {
        const rendered = await renderPug({
            title: 'Root Drag Handle',
            src: rootDragHandlePugSrc,
        });
        onClosed = rendered.onClosed;
        await page.goto(rendered.url);
        await page.evaluate(async () => {
            const list = form.find('/rows');
            await list.addItem(null, {silent: true});
            await list.addItem(null, {silent: true});
        });

        const dragged = await page.evaluate(async () => {
            const list = form.find('/rows');
            const source = list.children[0].targetNode;
            const target = list.children[1].targetNode;
            const targetRect = target.getBoundingClientRect();
            const dataTransfer = {setDragImage() {}};
            const fire = (type, node, clientY = 0) => {
                const event = new Event(type, {bubbles: true, cancelable: true});
                Object.defineProperty(event, 'dataTransfer', {value: dataTransfer});
                Object.defineProperty(event, 'clientY', {value: clientY});
                Object.defineProperty(event, 'offsetX', {value: 0});
                node.dispatchEvent(event);
            };
            fire('mousedown', source);
            fire('dragstart', source);
            fire('dragover', target, targetRect.bottom - 1);
            fire('drop', target, targetRect.bottom - 1);
            fire('dragend', source);
            for (let i = 0; i < 40 && source.isConnected; i++) {
                await new Promise(resolve => setTimeout(resolve, 25));
            };
            return !source.isConnected;
        });
        expect(dragged).toBe(true);
    } finally {
        if (onClosed) await onClosed();
    }
});

const smarkLabelButtonHandlePugSrc = `extends layout.pug
block mainForm
    ul(data-smark={type:"list", name:"items", sortable:true, min_items:0})
        li
            button.label-handle(type="button", data-smark={type:"label"}) Handle
            input(data-smark, name="value")
`;

test('a button that is itself a SmarkForm label can be a drag handle', async ({ page }) => {
    let onClosed;
    try {
        const rendered = await renderPug({
            title: 'Smark Label Button Drag Handle',
            src: smarkLabelButtonHandlePugSrc,
        });
        onClosed = rendered.onClosed;
        await page.goto(rendered.url);
        await page.evaluate(async () => {
            await form.import({items: [{value: 'A'}, {value: 'B'}]});
        });

        const values = await page.evaluate(async () => {
            const list = form.find('/items');
            const source = list.children[0].targetNode;
            const target = list.children[1].targetNode;
            const handle = source.querySelector('.label-handle');
            const targetRect = target.getBoundingClientRect();
            const dataTransfer = {setDragImage() {}};
            const fire = (type, node, clientY = 0) => {
                const event = new Event(type, {bubbles: true, cancelable: true});
                Object.defineProperty(event, 'dataTransfer', {value: dataTransfer});
                Object.defineProperty(event, 'clientY', {value: clientY});
                Object.defineProperty(event, 'offsetX', {value: 0});
                node.dispatchEvent(event);
            };
            fire('mousedown', handle);
            fire('dragstart', source);
            fire('dragover', target, targetRect.bottom - 1);
            fire('drop', target, targetRect.bottom - 1);
            fire('dragend', source);
            for (let i = 0; i < 40; i++) {
                const result = await list.export(null, {silent: true, export_empties: true});
                if (result[0]?.value === 'B') return result;
                await new Promise(resolve => setTimeout(resolve, 25));
            };
            return await list.export(null, {silent: true, export_empties: true});
        });
        expect(values).toEqual([{value: 'B'}, {value: 'A'}]);
    } finally {
        if (onClosed) await onClosed();
    }
});

// ─── Cross-list drag between nested sortable lists (moving_depth) ──────────────
//
// Regression for the showcase "school_groups" example: the students lists are
// nested one level below the groups list.  When a drop lands inside an inner
// students list, the event bubbles up to the outer groups list, whose drop
// handler overwrote `_crossListDrop.target_list` with the groups list itself
// (missing `e.stopPropagation()`), so `move()` saw an incompatible sibling
// distance and silently aborted the drag.

const nestedCrossListPugSrc = `extends layout.pug
block mainForm
    div
        ul(data-smark={
            type: "list",
            name: "groups",
            sortable: true,
            min_items: 0,
        })
            li
                input(data-smark={
                    type: "input",
                    name: "groupName",
                })
                ul(data-smark={
                    type: "list",
                    name: "students",
                    sortable: true,
                    moving_depth: 2,
                    min_items: 0,
                })
                    li
                        input(data-smark={
                            type: "input",
                            name: "sname",
                        })
`;

test.describe('Nested sortable lists – moving_depth cross-list drag', () => {
    test('drops an item into a nested sibling list without the outer list stealing the drop', async ({ page }) => {
        let onClosed;
        try {
            const rendered = await renderPug({
                title: 'Nested Cross-list Drag',
                src: nestedCrossListPugSrc,
            });
            onClosed = rendered.onClosed;
            await page.goto(rendered.url);
            await page.evaluate(() => form.rendered);

            const result = await page.evaluate(async () => {
                const groups = form.find("/groups");
                await groups.addItem(null, {silent: true});
                await groups.addItem(null, {silent: true});
                await groups.children[0].import({groupName: "A"}, {silent: true});
                await groups.children[1].import({groupName: "B"}, {silent: true});

                const students0 = form.find("/groups/0/students");
                const students1 = form.find("/groups/1/students");
                await students0.addItem(null, {silent: true});
                await students0.children[0].import({sname: "Alice"}, {silent: true});

                const srcItem = students0.children[0].targetNode;
                const dstNode = students1.targetNode;

                // Synthetic drag sequence (no real pointer): dragstart on the
                // source item, then drop on the *inner* destination list.
                const dt = {setDragImage() {}};
                const fire = (type, target) => {
                    const ev = new Event(type, {bubbles: true, cancelable: true});
                    Object.defineProperty(ev, "dataTransfer", {value: dt});
                    Object.defineProperty(ev, "clientY", {value: 0});
                    Object.defineProperty(ev, "offsetX", {value: 0});
                    target.dispatchEvent(ev);
                };
                fire("dragstart", srcItem);
                fire("dragover", dstNode);
                fire("drop", dstNode);
                fire("dragend", srcItem);

                // Let the async move() settle.
                for (
                    let i = 0;
                    i < 100
                    && !(students0.children.length === 0 && students1.children.length === 1);
                    i++
                ) {
                    await new Promise(r => setTimeout(r, 50));
                }

                const out = await form.export(null, {silent: true});
                return {
                    srcCount: students0.children.length,
                    dstCount: students1.children.length,
                    moved: out.groups[1]?.students[0]?.sname,
                };
            });

            expect(result.srcCount).toBe(0);
            expect(result.dstCount).toBe(1);
            expect(result.moved).toBe("Alice");
        } finally {
            if (onClosed) await onClosed();
        }
    });
});

// ─── Enter-key navigation inside a scalar list ────────────────────────────────
// Regression for: mobile Brave skips one field per Enter keypress.
//
// Root cause: Chromium communicates IME_ACTION_NEXT to the Android virtual
// keyboard when inputs are inside a form with more inputs (causing "Next" to
// appear on the keyboard action key).  When the user presses it, Chromium
// calls FocusNextElement() at the native layer — completely bypassing
// JavaScript — and focus advances BEFORE any JS event fires.  The keyboard
// also sends a synthetic KeyEvent(ENTER); SmarkForm's async keydown hook
// picks that up and advances focus again → double advance.
//
// Fix: set enterkeyhint="done" on SmarkForm-managed text inputs during
// render() so that Chromium uses IME_ACTION_DONE instead (no native advance).
// SmarkForm's JS Enter hook then remains the sole navigation handler.

const enterNavPugSrc = (
`extends layout.pug
block mainForm
    .section
        ul(data-smark = {
            name: "phones",
            type: "list",
            of: "input",
            min_items: 3,
        })
            li
                button(data-smark = { action: "addItem" }) ➕
                input(data-smark placeholder="Phone")
                button(data-smark = { action: "removeItem" }) ➖
`);

function makeEnterNavTests(suiteName) {
    test.describe(suiteName, () => {

        test('managed text inputs have enterkeyhint="done" set', async ({ page }) => {//{{{
            let onClosed;
            try {
                const rendered = await renderPug({
                    title: 'Enter nav test',
                    src: enterNavPugSrc,
                });
                onClosed = rendered.onClosed;
                await page.goto(rendered.url);
                await page.evaluate(() => form.rendered);

                // All plain text inputs managed by SmarkForm should have
                // enterkeyhint="done" so Chromium does not use IME_ACTION_NEXT.
                const attrs = await page.evaluate(() =>
                    Array.from(document.querySelectorAll('input[placeholder="Phone"]'))
                         .map(el => el.getAttribute('enterkeyhint'))
                );
                expect(attrs.length).toBeGreaterThan(0);
                for (const attr of attrs) {
                    expect(attr).toBe('done');
                }
            } finally {
                if (onClosed) await onClosed();
            }
        });//}}}

        test('IME-advance simulation: focus+keydown within threshold does not double-navigate', async ({ page }) => {//{{{
            // Simulates what Chromium does for IME_ACTION_NEXT:
            //   1. Focus advances to the next field (natively, before any JS event)
            //   2. A synthetic keydown(Enter) fires on the newly-focused field
            // Both happen in the same page.evaluate call — so `focus` and
            // `keydown` are < 1 ms apart, well within IME_FOCUS_AGE_MS (20 ms).
            // SmarkForm must NOT navigate a second time.
            let onClosed;
            try {
                const rendered = await renderPug({
                    title: 'Enter nav test',
                    src: enterNavPugSrc,
                });
                onClosed = rendered.onClosed;
                await page.goto(rendered.url);
                await page.evaluate(() => form.rendered);

                // Start on item 0.
                await page.evaluate(() => form.find('/phones/0').focus());

                // Simulate the IME advance in a single synchronous call so that
                // focus and keydown(Enter) are well within IME_FOCUS_AGE_MS (20 ms),
                // triggering the IME-advance detection in events.js.
                // Use the raw <input> element — calling focus() on the SmarkForm
                // component wrapper would delegate through .focus() → children,
                // and we need to fire the focus event on the exact element that
                // the keydown will target.
                await page.evaluate(() => {
                    const field1 = document.querySelectorAll('input[placeholder="Phone"]')[1];
                    field1.focus();
                    field1.dispatchEvent(new KeyboardEvent('keydown', {
                        key: 'Enter', bubbles: true, cancelable: true, composed: true,
                    }));
                });

                // Field 1 should still be focused — no further advance.
                const idx = await page.evaluate(() => {
                    const active = document.activeElement;
                    if (!active) return -1;
                    const item = active.closest('li');
                    if (!item) return -1;
                    return Array.from(item.parentElement.children).indexOf(item);
                });
                expect(idx).toBe(1);
            } finally {
                if (onClosed) await onClosed();
            }
        });//}}}


        test('Enter advances focus by exactly one list item', async ({ page }) => {//{{{
            let onClosed;
            try {
                const rendered = await renderPug({
                    title: 'Enter nav test',
                    src: enterNavPugSrc,
                });
                onClosed = rendered.onClosed;
                await page.goto(rendered.url);

                // Wait for the list to be rendered with its min_items.
                await page.evaluate(() => form.rendered);

                // Focus the first item's input.
                await page.evaluate(() => form.find('/phones/0').focus());
                // Wait long enough to be clear of the IME-advance detection window
                // (IME_FOCUS_AGE_MS = 20 ms).  This ensures the programmatic focus
                // above is not misidentified as an IME advance when keyboard.press
                // fires only one CDP round-trip later.
                await page.waitForTimeout(30);

                // Press Enter — should move to item 1 (0-indexed).
                await page.keyboard.press('Enter');

                // The focused element's data-smark should belong to item 1, not item 2.
                const focusedIdx = await page.evaluate(() => {
                    const active = document.activeElement;
                    if (!active) return -1;
                    const item = active.closest('li');
                    if (!item) return -1;
                    return Array.from(item.parentElement.children).indexOf(item);
                });

                expect(focusedIdx).toBe(1);
            } finally {
                if (onClosed) await onClosed();
            }
        });//}}}


        test('Shift+Enter moves focus backwards by exactly one list item', async ({ page }) => {//{{{
            let onClosed;
            try {
                const rendered = await renderPug({
                    title: 'Enter nav test',
                    src: enterNavPugSrc,
                });
                onClosed = rendered.onClosed;
                await page.goto(rendered.url);

                await page.evaluate(() => form.rendered);

                // Focus item 1 (middle item).
                await page.evaluate(() => form.find('/phones/1').focus());
                // Ensure gap > IME_FOCUS_AGE_MS (20 ms) before keyboard event.
                await page.waitForTimeout(30);

                // Shift+Enter should go back to item 0.
                await page.keyboard.press('Shift+Enter');

                const focusedIdx = await page.evaluate(() => {
                    const active = document.activeElement;
                    if (!active) return -1;
                    const item = active.closest('li');
                    if (!item) return -1;
                    return Array.from(item.parentElement.children).indexOf(item);
                });

                expect(focusedIdx).toBe(0);
            } finally {
                if (onClosed) await onClosed();
            }
        });//}}}

        test('Sequential Enter presses advance focus one item at a time', async ({ page }) => {//{{{
            let onClosed;
            try {
                const rendered = await renderPug({
                    title: 'Enter nav test',
                    src: enterNavPugSrc,
                });
                onClosed = rendered.onClosed;
                await page.goto(rendered.url);

                await page.evaluate(() => form.rendered);

                // Focus item 0.
                await page.evaluate(() => form.find('/phones/0').focus());
                // Ensure gap > IME_FOCUS_AGE_MS (20 ms) before keyboard event.
                await page.waitForTimeout(30);

                const getFocusedIdx = () => page.evaluate(() => {
                    const active = document.activeElement;
                    if (!active) return -1;
                    const item = active.closest('li');
                    if (!item) return -1;
                    return Array.from(item.parentElement.children).indexOf(item);
                });

                // First Enter: 0 → 1
                await page.keyboard.press('Enter');
                expect(await getFocusedIdx()).toBe(1);

                // Ensure gap > IME_FOCUS_AGE_MS before second Enter.
                // (SmarkForm's focus(1) fired during the first keyboard.press;
                //  the getFocusedIdx + waitForTimeout guarantees > 20 ms gap.)
                await page.waitForTimeout(30);

                // Second Enter: 1 → 2
                await page.keyboard.press('Enter');
                expect(await getFocusedIdx()).toBe(2);
            } finally {
                if (onClosed) await onClosed();
            }
        });//}}}

    });
}

// Run on all configured browsers / devices (including the 'chromium-mobile'
// Playwright project which uses Pixel 5 device emulation — see playwright.config.js).
makeEnterNavTests('Enter-key navigation in scalar list');
