import { test, expect } from '@playwright/test';
import {renderPug} from '../src/lib/test/helpers.js';

const pugSrc = (
`extends layout.pug
block mainForm
    div(data-smark={
        type: "form",
        name: "profile",
        value: {name: "Ada", email: "ada@example.com"}
    })
        p
            label Name
            input(data-smark name="name" type="text")
        p
            label Email
            input(data-smark name="email" type="text")
        p
            button(data-smark-action="clear") Clear profile
            button(data-smark-action="reset") Reset profile
        div(data-smark={type: "form", name: "nested", value: {city: "London"}})
            input(data-smark name="city" type="text")
            button(data-smark='{"action":"clear"}') Clear nested
        button(data-smark='{"action":"clear","context":"nested"}') Clear nested from root

    div(data-smark={type: "form", name: "simple", value: {note: "Hello"}})
        input(data-smark name="note" type="text")
        button(data-smark-action="clear") Clear simple

    ul(data-smark={type: "list", name: "tags", of: "input", min_items: 0, value: [""]})
        li
            input(data-smark type="text")
    button(data-smark='{"action":"clear","context":"tags"}') Clear tags

    ul(data-smark={
        type: "list",
        name: "items",
        of: "form",
        min_items: 1,
        max_items: 4
    })
        div(data-smark)
            input(data-smark name="title" type="text")
            button(data-smark='{"action":"removeItem","failback":"clear"}') Clear item
    button(data-smark='{"action":"removeItem","context":"items","preserve_non_empty":true,"failback":"clear"}') Remove or clear item
`);

test.describe('Empty-state disabling for clear actions', () => {
    const test_title = 'Empty-state disabling for clear actions';

    test('clear triggers reflect the field isEmpty() state', async ({ page }) => {
        const rendered = await renderPug({title: test_title, src: pugSrc});
        try {
            await page.goto(rendered.url);

            const clearProfile = page.getByRole('button', {name: 'Clear profile'});
            const resetProfile = page.getByRole('button', {name: 'Reset profile'});
            const clearNested = page.getByRole('button', {name: 'Clear nested', exact: true});
            const clearNestedFromRoot = page.getByRole('button', {name: 'Clear nested from root'});
            const clearSimple = page.getByRole('button', {name: 'Clear simple'});
            const note = page.locator('input[name="note"]');
            const city = page.locator('input[name="city"]');

            // Defaults make the forms non-empty on initial render.
            await expect(clearProfile).toBeEnabled();
            await expect(clearNested).toBeEnabled();
            await expect(clearNestedFromRoot).toBeEnabled();
            await expect(clearSimple).toBeEnabled();

            // Click, DOM input, and programmatic imports/clears all refresh the state.
            await clearSimple.click();
            await expect(clearSimple).toBeDisabled();
            await expect(note).toHaveValue('');

            // Clearing a form with a nested default still records a cleared
            // state, so its own clear trigger disables until something changes.
            await clearProfile.click();
            await expect(clearProfile).toBeDisabled();
            await resetProfile.click();
            await expect(clearProfile).toBeEnabled();
            await note.fill('Again');
            await expect(clearSimple).toBeEnabled();
            await page.evaluate(async () => {
                await form.find('/simple').import({});
            });
            await expect(clearSimple).toBeDisabled();
            await page.evaluate(async () => {
                await form.find('/simple').import({note: 'Programmatic'});
            });
            await expect(clearSimple).toBeEnabled();
            await page.evaluate(async () => {
                await form.find('/simple').clear();
            });
            await expect(clearSimple).toBeDisabled();

            // Nested and explicitly targeted clear triggers follow their field.
            await city.fill('');
            await expect(clearNested).toBeDisabled();
            await expect(clearNestedFromRoot).toBeDisabled();
            await expect(clearProfile).toBeEnabled(); // name/email still set

            await city.fill('Paris');
            await expect(clearNested).toBeEnabled();
            await expect(clearNestedFromRoot).toBeEnabled();
            await clearNestedFromRoot.click();
            await expect(clearNested).toBeDisabled();
            await expect(city).toHaveValue('');

            await resetProfile.click();
            await expect(clearNested).toBeEnabled();
            await expect(city).toHaveValue('London');
        } finally {
            await rendered.onClosed();
        }
    });

    test('clear trigger on a list follows list emptiness', async ({ page }) => {
        const rendered = await renderPug({title: test_title, src: pugSrc});
        try {
            await page.goto(rendered.url);

            const clearTags = page.getByRole('button', {name: 'Clear tags'});
            const tag = page.locator('ul > li > input[data-smark]');
            await expect(clearTags).toBeDisabled();
            await tag.fill('urgent');
            await expect(clearTags).toBeEnabled();
            await clearTags.click();
            await expect(clearTags).toBeDisabled();
            await expect(page.locator('ul > li > input[data-smark]')).toHaveCount(0);
        } finally {
            await rendered.onClosed();
        }
    });

    test('removeItem with failback:"clear" disables when the target is empty', async ({ page }) => {
        const rendered = await renderPug({title: test_title, src: pugSrc});
        try {
            await page.goto(rendered.url);

            const items = page.locator('ul:has(input[name="title"])');
            const title = items.locator('input[name="title"]');
            const clearItem = page.getByRole('button', {name: 'Clear item', exact: true});
            const removeOrClear = page.getByRole('button', {name: 'Remove or clear item'});

            await expect(items.locator(':scope > div')).toHaveCount(1);
            await expect(clearItem).toBeDisabled();
            await expect(removeOrClear).toBeDisabled();

            await title.fill('First task');
            await expect(clearItem).toBeEnabled();
            await expect(removeOrClear).toBeEnabled();

            // At min_items the action clears the item instead of removing it.
            await clearItem.click();
            await expect(items.locator(':scope > div')).toHaveCount(1);
            await expect(title).toHaveValue('');
            await expect(clearItem).toBeDisabled();
            await expect(removeOrClear).toBeDisabled();

            await page.evaluate(async () => {
                await form.find('/items/0').import({title: 'Second task'});
            });
            await expect(clearItem).toBeEnabled();
            await expect(removeOrClear).toBeEnabled();
            await removeOrClear.click();
            await expect(items.locator(':scope > div')).toHaveCount(1);
            await expect(title).toHaveValue('');
            await expect(clearItem).toBeDisabled();
            await expect(removeOrClear).toBeDisabled();

            // With more than min_items, a normal remove is still available.
            await page.evaluate(async () => {
                await form.find('/items').addItem();
            });
            await expect(items.locator(':scope > div')).toHaveCount(2);
            await expect(removeOrClear).toBeEnabled();
        } finally {
            await rendered.onClosed();
        }
    });
});
