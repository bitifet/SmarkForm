import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const presentationHtml = readFileSync(
    new URL('../docs/presentations/index.html', import.meta.url),
    'utf8'
);

function htmlWithStubAudio() {
    return presentationHtml.replace('<body>', `<body><script>
      window.Audio = class {
        constructor(src) { this.src = src; this.currentTime = 0; this.volume = 1; this.loop = false; this.paused = true; }
        play() { this.paused = false; return Promise.resolve(); }
        pause() { this.paused = true; }
      };
    </script>`);
}

test('presentation Space toggles only the navigation bar and progress spans the whole deck', async ({ page }) => {
    await page.setContent(htmlWithStubAudio());

    const navigation = page.locator('#presentation-controls');
    const activeSlide = page.locator('.slide.active');
    await expect(navigation).toBeVisible();
    await expect(page.locator('#progress')).toHaveCSS('width', '0px');
    await page.keyboard.press('Space');
    await expect(navigation).toBeHidden();
    await expect(activeSlide).toHaveAttribute('aria-label', 'SmarkForm');
    await page.keyboard.press('Space');
    await expect(navigation).toBeVisible();

    await page.keyboard.press('End');
    await expect.poll(async () => page.locator('#progress').evaluate(node => node.getBoundingClientRect().width))
        .toBe(await page.evaluate(() => window.innerWidth));
});

test('presentation notes stay visible between slides, are editable, and export as titled JSON', async ({ page }) => {
    await page.setContent(htmlWithStubAudio());

    const notesButton = page.locator('#notes-toggle');
    const activeSlide = page.locator('.slide.active');
    const firstNotes = activeSlide.locator('.speaker-note');
    await expect(firstNotes).toHaveAttribute('contenteditable', 'true');
    await notesButton.click();
    await expect(firstNotes).toBeVisible();
    await page.keyboard.press('ArrowRight');
    const secondSlide = page.locator('.slide.active');
    const secondNotes = secondSlide.locator('.speaker-note');
    await expect(secondNotes).toBeVisible();
    await expect(notesButton).toHaveAttribute('aria-pressed', 'true');

    await secondNotes.locator('p').evaluate(node => { node.textContent = 'Updated notes for review.'; });
    await secondNotes.locator('p').focus();
    await page.keyboard.press('Alt+N');

    const dialog = page.locator('#notes-json-dialog');
    await expect(dialog).toBeVisible();
    const notes = JSON.parse(await page.locator('#notes-json-output').textContent());
    expect(notes).toHaveLength(await page.locator('.slide').count());
    expect(notes[0]).toMatchObject({number:1, title:'SmarkForm'});
    expect(notes[0].notes).toContain('Welcome the audience.');
    expect(notes[1]).toMatchObject({number:2, title:'Login form screenshot', notes:'Updated notes for review.'});

    await page.evaluate(() => {
        window.__copiedNotesJson = null;
        const clipboard = {writeText: async text => { window.__copiedNotesJson = text; }};
        try {
            Object.defineProperty(navigator, 'clipboard', {configurable: true, value: clipboard});
        } catch (_error) {
            try { navigator.clipboard.writeText = clipboard.writeText; }
            catch (_innerError) { window.__clipboardStubFailed = true; }
        }
    });
    await page.locator('#notes-json-copy').click();
    await expect(page.locator('#notes-json-copy')).toHaveText('Copied!');
    expect(JSON.parse(await page.evaluate(() => window.__copiedNotesJson))[1]).toMatchObject({
        number: 2,
        title: 'Login form screenshot',
        notes: 'Updated notes for review.',
    });

    const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.locator('#notes-json-download').click(),
    ]);
    expect(download.suggestedFilename()).toBe('smarkform-speaker-notes.json');
    const downloadPath = await download.path();
    expect(JSON.parse(readFileSync(downloadPath, 'utf8'))[0]).toMatchObject({number: 1, title: 'SmarkForm'});

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(secondNotes).toBeVisible();
    await notesButton.click();
    await expect(secondNotes).toBeHidden();
    await page.locator('#next').click();
    await expect(page.locator('.slide.active .speaker-note')).toBeHidden();
    await expect(notesButton).toHaveAttribute('aria-pressed', 'false');
});

test('holding the video play shortcut does not pause on a repeated keydown', async ({ page }) => {
    await page.setContent(htmlWithStubAudio());
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');

    const video = page.locator('#hero-video');
    await video.evaluate(node => {
        let playing = false;
        Object.defineProperty(node, 'paused', {configurable:true, get:() => !playing});
        node.play = () => { playing = true; return Promise.resolve(); };
        node.pause = () => { playing = false; };
    });
    await video.focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => video.evaluate(node => node.paused)).toBe(false);

    await video.dispatchEvent('keydown', {key:'Enter', bubbles:true, repeat:true});
    await expect.poll(() => video.evaluate(node => node.paused)).toBe(false);
});

test('presentation timer validates HH:MM, confirms edits and stopping, and restores progress color', async ({ page }) => {
    test.setTimeout(60_000);
    await page.setContent(htmlWithStubAudio());

    await page.keyboard.press('t');
    const timerDialog = page.locator('#timer-dialog');
    const duration = page.locator('#expected-duration');
    const toggle = page.locator('#timer-toggle');
    const confirmDialog = page.locator('#timer-confirm');
    await expect(timerDialog).toBeVisible();
    await expect(duration).toHaveAttribute('placeholder', 'hh:mm');

    await duration.fill('00:01');
    await toggle.click();
    await expect(toggle).toHaveText('⏹️');
    await page.waitForTimeout(850);
    const colorDuringTimer = await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue('--progress-end-color').trim()
    );
    expect(colorDuringTimer).not.toBe('rgb(103, 232, 249)');

    await duration.fill('00:02');
    await duration.press('Tab');
    await expect(confirmDialog).toBeVisible();
    await page.locator('#timer-confirm-no').click();
    await expect(duration).toHaveValue('00:01');

    await duration.fill('00:02');
    await duration.press('Tab');
    await expect(confirmDialog).toBeVisible();
    await page.locator('#timer-confirm-yes').click();
    await expect(duration).toHaveValue('00:02');

    await toggle.click();
    await expect(confirmDialog).toBeVisible();
    await page.locator('#timer-confirm-no').click();
    await expect(toggle).toHaveText('⏹️');
    await toggle.click();
    await expect(confirmDialog).toBeVisible();
    await page.locator('#timer-confirm-yes').click();
    await expect(toggle).toHaveText('▶️');
    await expect(page.locator('#countdown-display')).toHaveText('00:02:00');
    await expect.poll(() => page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue('--progress-end-color').trim()
    )).toBe('rgb(103, 232, 249)');
    await page.keyboard.press('t');
    await expect(timerDialog).toBeHidden();
});
