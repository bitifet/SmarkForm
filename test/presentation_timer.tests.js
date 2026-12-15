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

test('hiding the controls gives open speaker notes the freed bottom space', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.setContent(htmlWithStubAudio());
    const navigation = page.locator('#presentation-controls');
    const notes = page.locator('.slide.active .speaker-note');
    await page.locator('#notes-toggle').click();
    await notes.locator('.speaker-note-body').evaluate(node => {
        node.innerHTML = '<div style="height:260px"></div>';
    });
    await page.locator('.slide.active').focus();

    const measure = () => notes.evaluate(node => ({
        bottom: parseFloat(getComputedStyle(node).bottom),
        maxHeight: parseFloat(getComputedStyle(node).maxHeight),
        height: node.getBoundingClientRect().height,
    }));
    const collapsed = await measure();
    expect(collapsed.bottom).toBeGreaterThan(0);

    await page.keyboard.press('Space');
    await expect(navigation).toBeHidden();
    await expect.poll(async () => (await measure()).bottom).toBe(0);
    const expanded = await measure();
    expect(expanded.maxHeight).toBeGreaterThan(collapsed.maxHeight + 50);
    expect(expanded.height).toBeGreaterThan(collapsed.height + 20);

    await page.keyboard.press('Space');
    await expect(navigation).toBeVisible();
    await expect.poll(async () => (await measure()).bottom).toBe(collapsed.bottom);
    await expect.poll(async () => (await measure()).maxHeight).toBe(collapsed.maxHeight);
    expect((await measure()).height).toBe(collapsed.height);

    await notes.locator('[data-notes-fullscreen]').click();
    await expect(notes).toHaveClass(/fullscreen/);
    await expect.poll(() => notes.evaluate(node => parseFloat(getComputedStyle(node).bottom))).toBe(0);
    expect(await notes.evaluate(node => getComputedStyle(node).maxHeight)).toBe('none');
});

test('arrow keys scroll open speaker notes without changing slides', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.setContent(htmlWithStubAudio());
    await page.locator('#notes-toggle').click();
    const notes = page.locator('.slide.active .speaker-note');
    await notes.locator('.speaker-note-body').evaluate(node => {
        node.innerHTML = Array.from({length: 30}, (_, index) => `<p>Note line ${index + 1}</p>`).join('');
    });
    await page.locator('.slide.active').focus();

    await expect.poll(() => notes.evaluate(node => node.scrollHeight > node.clientHeight)).toBe(true);
    expect(await notes.evaluate(node => node.scrollTop)).toBe(0);

    await page.keyboard.press('ArrowDown');
    await expect.poll(() => notes.evaluate(node => node.scrollTop)).toBeGreaterThan(0);
    await expect(page.locator('.slide.active')).toHaveAttribute('aria-label', 'SmarkForm');

    await page.keyboard.press('ArrowUp');
    await expect.poll(() => notes.evaluate(node => node.scrollTop)).toBe(0);
    await expect(page.locator('.slide.active')).toHaveAttribute('aria-label', 'SmarkForm');
});

test('presentation notes stay visible between slides, use vim modes, and export as titled JSON', async ({ page }) => {
    await page.setContent(htmlWithStubAudio());

    const notesButton = page.locator('#notes-toggle');
    const activeSlide = page.locator('.slide.active');
    const firstNotes = activeSlide.locator('.speaker-note');
    const firstBody = activeSlide.locator('.speaker-note-body');
    await expect(firstBody).toHaveAttribute('contenteditable', 'false');
    await notesButton.click();
    await expect(firstNotes).toBeVisible();
    await expect(firstBody).toHaveAttribute('contenteditable', 'false');
    await expect(firstNotes.locator('.speaker-note-mode')).toContainText('Normal');

    await page.keyboard.press('i');
    await expect(firstBody).toHaveAttribute('contenteditable', 'true');
    await expect(firstNotes.locator('.speaker-note-mode')).toContainText('Insert');
    await page.keyboard.press('Escape');
    await expect(firstBody).toHaveAttribute('contenteditable', 'false');
    await expect(firstNotes).toBeVisible();

    await page.keyboard.press('ArrowRight');
    const secondSlide = page.locator('.slide.active');
    const secondNotes = secondSlide.locator('.speaker-note');
    const secondBody = secondSlide.locator('.speaker-note-body');
    await expect(secondNotes).toBeVisible();
    await expect(notesButton).toHaveAttribute('aria-pressed', 'true');

    await page.keyboard.press('i');
    await expect(secondBody).toHaveAttribute('contenteditable', 'true');
    await secondBody.evaluate(node => { node.innerHTML = '<p>Updated notes for review.</p>'; });
    await page.keyboard.press('Escape');
    await expect(secondBody).toHaveAttribute('contenteditable', 'false');

    await page.keyboard.press('Alt+N');

    const dialog = page.locator('#notes-json-dialog');
    await expect(dialog).toBeVisible();
    const notes = JSON.parse(await page.locator('#notes-json-output').textContent());
    expect(notes).toHaveLength(await page.locator('.slide').count());
    expect(notes[0]).toMatchObject({number:1, title:'SmarkForm'});
    expect(notes[0].notes).toContain('Welcome and thanks.');
    expect(notes[1]).toMatchObject({number:2, title:'Messy forms', notes:'Updated notes for review.'});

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
        title: 'Messy forms',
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

test('presentation notes fullscreen and insert mode do not capture space', async ({ page }) => {
    await page.setContent(htmlWithStubAudio());

    const notesButton = page.locator('#notes-toggle');
    const controls = page.locator('#presentation-controls');
    await notesButton.click();
    const notes = page.locator('.slide.active .speaker-note');
    const body = page.locator('.slide.active .speaker-note-body');
    await page.keyboard.press('i');
    await expect(body).toHaveAttribute('contenteditable', 'true');
    await page.keyboard.press('Space');
    await expect(controls).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(body).toHaveAttribute('contenteditable', 'false');
    await expect(notes).toBeVisible();

    await notes.locator('[data-notes-fullscreen]').click();
    await expect(notes).toHaveClass(/fullscreen/);
    await page.keyboard.press('Escape');
    await expect(notes).not.toHaveClass(/fullscreen/);
    await expect(notes).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(notes).toBeHidden();
});

test('presentation language switch renders translated texts and notes come from JSON source', async ({ page }) => {
    await page.setContent(htmlWithStubAudio());

    const firstBody = page.locator('.slide.active .speaker-note-body');
    await expect(firstBody).toContainText('Welcome and thanks.');
    await expect(page.locator('#notes-toggle')).toHaveText('Notes');
    await expect(page.locator('#controls-help')).toContainText('navigate');

    await page.locator('#lang-select').selectOption('es');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page.locator('#notes-toggle')).toHaveText('Notas');
    await expect(page.locator('#controls-help')).toContainText('navegar');
    await expect(firstBody).toContainText('Bienvenida y agradecimientos.');
    await expect(page.locator('#previous')).toHaveAttribute('aria-label', 'Diapositiva anterior');

    await page.locator('#notes-toggle').click();
    await page.keyboard.press('i');
    await firstBody.evaluate(node => { node.innerHTML = '<p>Nota editada.</p>'; });
    await page.keyboard.press('Escape');
    await page.keyboard.press('Alt+N');
    const notes = JSON.parse(await page.locator('#notes-json-output').textContent());
    expect(notes[0]).toMatchObject({number: 1, id: 'slide-01', notes: 'Nota editada.'});
});

test('presentation slide texts define weights and the messy-forms slide follows the cover', () => {
    const match = presentationHtml.match(/const PRESENTATION_TEXTS\s*=\s*([\s\S]*?);\s*<\/script>/);
    expect(match).not.toBeNull();
    // Note bodies are JS template literals so authors can edit their line breaks directly.
    const data = eval('(' + match[1] + ')');
    const noteBlocks = [...match[1].matchAll(/"notes":\s*\{\n([\s\S]*?)\n      \}/g)];
    expect(noteBlocks).toHaveLength(data.slides.length);
    for (const [, body] of noteBlocks) {
        expect(body).toContain('`');
        expect(body).not.toContain('\\n');
    }
    expect(data.slides[0].label.en).toBe('SmarkForm');
    expect(data.slides[1]).toMatchObject({
        label: {en: 'Messy forms'},
        weight: expect.any(Number),
    });
    expect(data.slides[6].label.en).toBe('Developers repeat code. Users repeat learning.');
    expect(data.slides[7].label.en).toBe('DRY');
    expect(data.slides[6].notes.en).toContain('been around for more than 30 years');
    expect(data.slides[7].notes.en).toContain('modern frameworks');
    expect(data.slides[7].notes.en).toContain('native <i>vanilla</i> HTML components');
    expect(data.slides[7].notes.es).toContain('componentes nativos de HTML <i>vanilla</i>');
    expect(data.slides[7].notes.es).toContain('traer los formularios de vuelta al futuro');
    expect(data.slides[3].notes.es).toContain('¡¡Y encima por duplicado!!');
    expect(data.slides[4].notes.en).toContain('fall asleep');
    expect(data.slides[5].notes.en).toContain('proof of concept');
    for (const slide of data.slides) {
        expect(typeof slide.weight).toBe('number');
        expect(slide.weight).toBeGreaterThan(0);
        expect(slide.weight).toBeLessThanOrEqual(1);
    }
});

test('presentation help hints are contextual and omit the redundant notes-edit hint', async ({ page }) => {
    await page.setContent(htmlWithStubAudio());
    const help = page.locator('#controls-help');
    await expect(help).not.toContainText('R ringtone');
    await expect(help).not.toContainText('I edit');
    for (let index = 0; index < 8; index++) await page.keyboard.press('ArrowRight');
    await expect(page.locator('.slide.active')).toHaveClass(/ringtone-slide/);
    await expect(help).toContainText('R ringtone');
    await page.keyboard.press('ArrowRight');
    await expect(help).not.toContainText('R ringtone');
    await page.locator('#lang-select').selectOption('es');
    await expect(help).not.toContainText('R tono');
    await page.keyboard.press('ArrowLeft');
    await expect(help).toContainText('R tono');
});

test('speaker notes show each slide duration from the normalized weight', async ({ page }) => {
    await page.setContent(htmlWithStubAudio());
    await page.keyboard.press('t');
    await page.locator('#expected-duration').fill('00:01');
    await page.locator('#timer-toggle').click();
    await expect(page.locator('.slide.active [data-slide-duration]')).toHaveText('00:00:03');
    await expect(page.locator('.slide.active [data-slide-duration]'))
        .toHaveAttribute('title', 'Expected time for this slide: 00:00:03');

    await page.locator('#timer-close').click();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.slide.active [data-slide-duration]')).toHaveText('00:00:02');
    await page.locator('#lang-select').selectOption('es');
    await expect(page.locator('.slide.active [data-slide-duration]'))
        .toHaveAttribute('title', 'Tiempo previsto para esta diapositiva: 00:00:02');
});

test('holding the video play shortcut does not pause on a repeated keydown', async ({ page }) => {
    await page.setContent(htmlWithStubAudio());
    await page.keyboard.press('ArrowRight');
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
