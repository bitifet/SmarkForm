import {test, expect} from '@playwright/test';
import {renderPug} from '../src/lib/test/helpers.js';

const pug = `extends layout.pug
block mainForm
    div(data-smark={type: "form", name: "media"})
        input.file-target(type="file", data-smark={type: "file", name: "document"})
        img.image-target(data-smark={type: "image", name: "picture"}, width="16", height="16")
        audio.audio-target(data-smark={type: "audio", name: "sound"})
        video.video-target(data-smark={type: "video", name: "movie"}, width="16", height="16")
`;

test('file-like fields advertise copy for native file drops', async ({page}) => {
    const rendered = await renderPug({title: 'File drop targets', src: pug});
    try {
        await page.goto(rendered.url);
        await page.evaluate(() => window.form.rendered);

        const result = await page.evaluate(() => {
            const targets = {
                file: document.querySelector('.file-target'),
                image: document.querySelector('.image-target'),
                audio: document.querySelector('.audio-target'),
                video: document.querySelector('.video-target'),
            };
            return Object.fromEntries(Object.entries(targets).map(([name, node]) => {
                let advertisedDropEffect;
                node.addEventListener('dragover', event => {
                    advertisedDropEffect = event.dataTransfer.dropEffect;
                }, {once: true});
                const dataTransfer = {
                    types: ['Files'],
                    files: [],
                    dropEffect: 'none',
                };
                const event = new Event('dragover', {bubbles: true, cancelable: true});
                Object.defineProperty(event, 'dataTransfer', {value: dataTransfer});
                node.dispatchEvent(event);
                return [name, {
                    dropEffect: advertisedDropEffect,
                    defaultPrevented: event.defaultPrevented,
                }];
            }));
        });

        for (const [type, resultForType] of Object.entries(result)) {
            expect(resultForType, `${type} field drop handling`).toEqual({
                dropEffect: 'copy',
                defaultPrevented: true,
            });
        };
    } finally {
        await rendered.onClosed?.();
    };
});
