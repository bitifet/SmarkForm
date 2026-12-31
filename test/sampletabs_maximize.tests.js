import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { getServerPort } from '../src/lib/test/helpers.js';

const controller = readFileSync(
    new URL('../docs/_includes/components/sampletabs_ctrl.md', import.meta.url),
    'utf8'
);
const controllerScript = controller.match(/<script>\s*([\s\S]*?)<\/script>/)?.[1];
const controllerStyles = controller.match(/<style>\s*([\s\S]*?)<\/style>/)?.[1];

if (!controllerScript || !controllerStyles) {
    throw new Error('Could not extract the sampletabs controller script and styles');
}

function sampletabsFixture(exampleHtml = '<div id="myForm$$"><p>Preview content</p></div>', options = {}) {
    const logoSvg = (width, height) => `data:image/svg+xml,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"></svg>`
    )}`;
    const logoUrls = {
        fullLight: logoSvg(410, 100),
        fullDark: logoSvg(410, 100),
        compactLight: logoSvg(111, 100),
        compactDark: logoSvg(111, 100),
    };
    const hasDemoData = options.demoValue !== undefined;
    const hasCustomAssets = typeof options.assetsSource === 'string' && options.assetsSource.length > 0;
    const hasJavaScript = !!(options.jsHead || options.jsHeadDisplay || options.jsSource);
    const hasAssetsTab = hasDemoData || hasCustomAssets;
    const demoDataScript = options.demoDataScript || (
        hasDemoData
            ? `<script id="demo-data" type="application/json">${JSON.stringify(options.demoValue)}</script>`
            : '-'
    );
    const demoDataScriptWithEditor = options.demoDataScriptWithEditor || (
        hasDemoData
            ? `<script id="demo-data" type="application/json">${JSON.stringify({demo: options.demoValue})}</script>`
            : '-'
    );
    const escapedDemoDataScript = demoDataScript.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const escapedDemoDataScriptWithEditor = demoDataScriptWithEditor.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const escapedAssetsSource = hasCustomAssets
        ? options.assetsSource.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        : '';
    const visibleJavaScript = [
        options.jsHeadDisplay || options.jsHead,
        options.jsHidden ? '/* ... (Code already discussed) ... */' : '',
        options.jsSource,
    ]
        .filter(Boolean)
        .join('\n');
    const escapedJavaScript = visibleJavaScript.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const jsTab = hasJavaScript
        ? '<a class="tab-label" href="#example-max:js" data-tab="js">JS</a>'
        : '';
    const jsContent = hasJavaScript
        ? `<div class="tab-content tab-content-js tab-code"><pre><code>${escapedJavaScript}</code></pre></div>`
        : '';
    const assetsTab = hasAssetsTab
        ? '<a class="tab-label" href="#example-max:assets" data-tab="assets">📦 Assets</a>'
        : '';
    const assetsContent = hasAssetsTab
        ? `<div class="tab-content tab-content-assets tab-code">
             ${hasDemoData ? `<section class="smarkform-assets-data"><h3>Sample data</h3><div class="smarkform-assets-data-source">
               <div class="smarkform-demo-data-variant" data-demo-data-mode="plain"><pre><code>${escapedDemoDataScript}</code></pre></div>
               <div class="smarkform-demo-data-variant" data-demo-data-mode="editor" hidden><pre><code>${escapedDemoDataScriptWithEditor}</code></pre></div>
             </div></section>` : ''}
             ${hasCustomAssets ? `<section class="smarkform-assets-extra"><h3>Supporting assets</h3><div class="smarkform-assets-extra-source"><pre><code>${escapedAssetsSource}</code></pre></div></section>` : ''}
           </div>`
        : '';
    const labels = hasAssetsTab
         ? `<a class="tab-label" href="#example-max:html" data-tab="html">HTML</a>
            ${jsTab}
            ${assetsTab}
            <a class="tab-label tab-active" href="#example-max:preview" data-tab="preview">Preview</a>`
         : `<a class="tab-label tab-label-active" href="#example-max:preview" data-tab="preview">Preview</a>
            <a class="tab-label" href="#example-max:html" data-tab="html">HTML</a>
            ${jsTab}`;
    const contents = hasAssetsTab
         ? `<div class="tab-content tab-content-html tab-code"><pre>Example source</pre></div>
            ${jsContent}
            ${assetsContent}
            <div class="tab-content tab-content-preview tab-active">
             <div class="smarkform_example" style="overflow:auto">
                <div class="smarkform-preview-spinner"></div>
                <iframe class="smarkform-preview-frame" style="width:100%;border:none;display:none"></iframe>
             </div>
           </div>`
         : `<div class="tab-content tab-content-preview tab-active">
             <div class="smarkform_example" style="overflow:auto">
                <div class="smarkform-preview-spinner"></div>
                <iframe class="smarkform-preview-frame" style="width:100%;border:none;display:none"></iframe>
             </div>
            </div>
            <div class="tab-content tab-content-html tab-code"><pre>Example source</pre></div>
            ${jsContent}`;
    const data = {
        html: exampleHtml,
        htmlSource: exampleHtml,
        css: options.css || '-',
        cssHidden: options.cssHidden || '-',
        jsHead: options.jsHead || '-',
        jsHeadDisplay: options.jsHeadDisplay || options.jsHead || '-',
        jsHeadDisplayWithEditor: options.jsHeadDisplayWithEditor || options.jsHead || options.jsHeadDisplay || '-',
        jsHidden: options.jsHidden || '-',
        jsRuntime: options.jsRuntime || '-',
        jsSource: options.jsSource || '-',
        demoValue: hasDemoData ? options.demoValue : '-',
        assetsSource: hasCustomAssets ? options.assetsSource : '-',
        demoDataScript,
        demoDataScriptWithEditor,
        showEditor: options.showEditor !== false,
        editorToggleDisabled: false,
        minHeight: 0,
        smarkformUrl: 'data:text/javascript,',
    };

    return {logoUrls, html: `<!doctype html>
<html><head><style>${controllerStyles}${options.pageCss || ''}</style></head><body>
  <main>
    <div id="background-content">Page content behind the preview</div>
    <div id="example-max" class="tab-container" data-default-tab="preview">
      <a class="link-anchor" href="#example-max">Link</a>
      <div class="tab-labels">
        <div class="smarkform-tab-label-group">
          ${labels}
          <a class="tab-label tab-label-right" href="#example-max:notes" data-tab="notes">Notes</a>
        </div>
        <div class="smarkform-maximized-brand"><img alt="SmarkForm"
          data-full-light="${logoUrls.fullLight}" data-full-dark="${logoUrls.fullDark}"
          data-compact-light="${logoUrls.compactLight}" data-compact-dark="${logoUrls.compactDark}"></div>
      </div>
      <div class="smarkform-edit-toolbar">
        <label><input type="checkbox" class="smarkform-edit-toggle"> Edit</label>
        <label class="smarkform-show-editor-label"><input type="checkbox" class="smarkform-show-editor-toggle" checked> Show editor</label>
        <label class="smarkform-include-editor-label" style="display:none"><input type="checkbox" class="smarkform-include-editor-toggle"> Include editor</label>
        <button class="smarkform-run-btn" style="display:none">Run</button>
        <button type="button" class="smarkform-maximize-btn" title="Maximize" aria-label="Maximize" aria-pressed="false">🗖 </button>
        <a class="smarkform-playground-help" href="#help">❓</a>
      </div>
      ${contents}
      <div class="tab-content tab-content-notes"><p>Notes text should remain readable in a wide preview. This paragraph represents a longer note with enough content to show the intended line-length limit.</p></div>
      <script type="application/json" class="smarkform-src-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
    </div>
  </main>
  ${options.initialHash ? `<script>history.replaceState(history.state, '', ${JSON.stringify(options.initialHash)});</script>` : ''}
  <script>${controllerScript}</script>
</body></html>`};
}

test('sampletabs maximize toggles the viewport overlay and restores with Escape', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.setContent(sampletabsFixture().html);

    const container = page.locator('#example-max');
    await expect(container.locator('.smarkform-resize-handle')).toHaveCount(0);
    const button = container.locator('.smarkform-maximize-btn');
    await expect(button).toHaveAttribute('title', 'Maximize');
    await button.click();

    await expect(container).toHaveClass(/smarkform-maximized/);
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('#example-max:preview_fs');
    await expect(container).toHaveAttribute('role', 'dialog');
    await expect(container).toHaveAttribute('aria-modal', 'true');
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(button).toHaveAttribute('title', 'Restore');
    await expect(button).toHaveText('🗗');
    await expect(page.locator('body')).toHaveClass(/smarkform-has-maximized-sampletab/);
    await expect(page.locator('#background-content')).toHaveJSProperty('inert', true);
    await expect.poll(() => container.evaluate(node => getComputedStyle(node).position)).toBe('fixed');

    await page.keyboard.press('Escape');
    await expect(container).not.toHaveClass(/smarkform-maximized/);
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('#example-max:preview');
    await expect(button).toHaveAttribute('aria-pressed', 'false');
    await expect(button).toHaveAttribute('title', 'Maximize');
    await expect(page.locator('body')).not.toHaveClass(/smarkform-has-maximized-sampletab/);
    await expect(page.locator('#background-content')).toHaveJSProperty('inert', false);
    await expect(button).toBeFocused();

    await button.click();
    const frame = page.frameLocator('.smarkform-preview-frame');
    await frame.locator('.smarkform-editor-clear').focus();
    await frame.locator('.smarkform-editor-clear').press('Tab');
    await expect(frame.locator('.smarkform-maximized-qr a')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(container.locator('.tab-label[data-tab="preview"]')).toBeFocused();
    await frame.locator('.smarkform-editor-clear').focus();
    await page.keyboard.press('Escape');
    await expect(container).not.toHaveClass(/smarkform-maximized/);
    await expect(button).toBeFocused();
    await expect(button).toHaveText('🗖');
});

test('maximized preview horizontally centers content and aligns it to the top', async ({ page }) => {
    await page.setViewportSize({width:1280, height:800});
    const example = '<div id="myForm$$"><div id="preview-content" style="width:280px;height:80px">Centered example</div></div>';

    for (const showEditor of [true, false]) {
        await page.setContent(sampletabsFixture(example, {showEditor}).html);
        const container = page.locator('#example-max');
        const maximize = container.locator('.smarkform-maximize-btn');
        const content = page.frameLocator('.smarkform-preview-frame').locator('#preview-content');
        await expect(content).toBeVisible();
        await maximize.click();
        const metrics = await content.evaluate(node => {
            const contentRect = node.getBoundingClientRect();
            const parentRect = node.parentElement.getBoundingClientRect();
            return {
                horizontalOffset: Math.abs(
                    contentRect.left + contentRect.width / 2
                    - parentRect.left - parentRect.width / 2
                ),
                topOffset: contentRect.top - parentRect.top,
                parentHeight: parentRect.height,
            };
        });
        expect(metrics.horizontalOffset).toBeLessThan(2);
        expect(metrics.topOffset).toBeLessThan(40);
        expect(metrics.topOffset).toBeLessThan(metrics.parentHeight / 2 - 20);
        await maximize.click();
    }
});

test('sampletab hash links select tabs with or without the _fs fullscreen suffix', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.setContent(sampletabsFixture().html);

    const container = page.locator('#example-max');
    const maximizeButton = container.locator('.smarkform-maximize-btn');
    const tab = name => container.locator(`.tab-label[data-tab="${name}"]`);
    await expect(tab('data')).toHaveCount(0);

    await page.evaluate(() => { location.hash = '#example-max:html_fs'; });
    await expect(container).toHaveClass(/smarkform-maximized/);
    await expect(tab('html')).toHaveClass(/tab-label-active/);
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('#example-max:html_fs');

    await tab('notes').click();
    await expect(tab('notes')).toHaveClass(/tab-label-active/);
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('#example-max:notes_fs');
    await maximizeButton.click();
    await expect(container).not.toHaveClass(/smarkform-maximized/);
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('#example-max:notes');

    await page.evaluate(() => { location.hash = '#example-max@preview'; });
    await expect(tab('preview')).toHaveClass(/tab-label-active/);
    await expect(container).not.toHaveClass(/smarkform-maximized/);

    await page.evaluate(() => { location.hash = '#example-max:preview_fs'; });
    await expect(container).toHaveClass(/smarkform-maximized/);
    await expect(tab('preview')).toHaveClass(/tab-label-active/);

    await page.evaluate(() => { location.hash = '#example-max:html'; });
    await expect(container).not.toHaveClass(/smarkform-maximized/);
    await expect(tab('html')).toHaveClass(/tab-label-active/);

    await page.evaluate(() => { location.hash = '#example-max_fs'; });
    await expect(container).toHaveClass(/smarkform-maximized/);
    await expect(tab('preview')).toHaveClass(/tab-label-active/);
    await page.evaluate(() => { location.hash = '#example-max'; });
    await expect(container).not.toHaveClass(/smarkform-maximized/);
});

test('preview iframe tracks rendered content and viewport changes', async ({ page }) => {
    await page.setViewportSize({width:1280, height:800});
    await page.setContent(sampletabsFixture(
        '<div id="myForm$$"><p>Short preview</p></div>',
        {showEditor:false}
    ).html);

    const frame = page.locator('.smarkform-preview-frame');
    await expect.poll(() => frame.evaluate(node => node.dataset.smarkformAutosized)).toBe('1');
    const originalHeight = await frame.evaluate(node => node.clientHeight);
    await frame.evaluate(node => {
        const content = node.contentDocument.createElement('div');
        content.id = 'dynamic-content';
        content.style.height = '320px';
        node.contentDocument.querySelector('#myForm').appendChild(content);
    });
    await expect.poll(() => frame.evaluate(node => node.clientHeight)).toBeGreaterThan(originalHeight + 260);
    const expandedHeight = await frame.evaluate(node => node.clientHeight);

    await frame.evaluate(node => node.contentDocument.getElementById('dynamic-content').remove());
    await expect.poll(() => frame.evaluate(node => node.clientHeight)).toBeLessThan(expandedHeight - 260);

    await frame.evaluate(node => {
        node.contentDocument.querySelector('p').textContent =
            'SmarkForm preview sizing follows its content. '.repeat(50);
    });
    await expect.poll(() => frame.evaluate(node => node.clientHeight)).toBeGreaterThan(originalHeight + 80);
    const wideHeight = await frame.evaluate(node => node.clientHeight);
    await page.setViewportSize({width:390, height:844});
    await expect.poll(() => frame.evaluate(node => node.clientHeight)).toBeGreaterThan(wideHeight + 40);
    const narrowHeight = await frame.evaluate(node => node.clientHeight);
    await page.setViewportSize({width:1280, height:800});
    await expect.poll(() => frame.evaluate(node => node.clientHeight)).toBeLessThan(narrowHeight - 40);
});

test('preview autosizing fits a tall internally scrollable board with a stable max height', async ({ page }) => {
    await page.setViewportSize({width:1280, height:800});
    const example = '<div id="myForm$$"><div class="board" style="overflow:auto"><div style="height:1200px">Board items</div></div></div>';
    const css = '#myForm$$ .board{max-height:38rem;overflow:auto}';
    await page.setContent(sampletabsFixture(example, {css, showEditor:false}).html);

    const frame = page.locator('.smarkform-preview-frame');
    await expect.poll(() => frame.evaluate(node => node.dataset.smarkformAutosized)).toBe('1');
    const board = page.frameLocator('.smarkform-preview-frame').locator('.board');
    const firstHeight = await frame.evaluate(node => parseFloat(node.style.height));
    const firstBoardState = await board.evaluate(node => ({
        maxHeight:getComputedStyle(node).maxHeight,
        scrollHeight:node.scrollHeight,
        clientHeight:node.clientHeight,
    }));
    expect(firstBoardState.maxHeight).toBe('608px');
    expect(firstBoardState.scrollHeight).toBeGreaterThan(firstBoardState.clientHeight);
    expect(firstHeight).toBeGreaterThan(620);
    expect(firstHeight).toBeLessThan(700);

    await page.setViewportSize({width:1280, height:400});
    await page.waitForTimeout(700);
    const resizedHeight = await frame.evaluate(node => parseFloat(node.style.height));
    expect(Math.abs(resizedHeight - firstHeight)).toBeLessThan(2);
});

test('editor preview sizing includes content beyond the fixed root height', async ({ page }) => {
    await page.setViewportSize({width:1280, height:800});
    await page.setContent(sampletabsFixture(
        '<div id="myForm$$"><div style="height:760px">Tall example content</div></div>'
    ).html);

    const frame = page.locator('.smarkform-preview-frame');
    await expect.poll(() => frame.evaluate(node => node.dataset.smarkformAutosized)).toBe('1');
    await expect.poll(() => frame.evaluate(node => {
        const doc = node.contentDocument;
        return Math.max(doc.documentElement.scrollHeight, doc.body.scrollHeight)
            - node.clientHeight;
    })).toBeLessThanOrEqual(1);
    await expect.poll(() => frame.evaluate(node => {
        const doc = node.contentDocument;
        return doc.querySelector('.smarkform-editor-actions-rail')
            .getBoundingClientRect().bottom <= node.clientHeight;
    })).toBe(true);
    await expect.poll(() => frame.evaluate(node => {
        const doc = node.contentDocument;
        return doc.querySelector('.smarkform-json-editor')
            .getBoundingClientRect().bottom <= node.clientHeight;
    })).toBe(true);
});

test('iframe content resizing preserves the outer scroll after child focus', async ({ page }) => {
    await page.setViewportSize({width:1280, height:800});
    await page.setContent(sampletabsFixture(
        `<div id="myForm$$" data-smark='{"type":"form","name":"plan"}'>
           <button type="button" data-smark='{"action":"addItem","context":"rows","silent":true}'>Add row</button>
           <details>
             <summary>Rows</summary>
             <div style="height:650px"></div>
             <ul data-smark='{"type":"list","name":"rows","of":"form","min_items":0}'>
               <li data-smark='{"type":"form","role":"item"}'><input data-smark name="value"></li>
             </ul>
           </details>
         </div>`,
        {pageCss:'#background-content{height:600px}'}
    ).html);

    const container = page.locator('#example-max');
    const frame = container.locator('.smarkform-preview-frame');
    await expect.poll(() => frame.evaluate(node => node.dataset.smarkformAutosized)).toBe('1');
    const addRow = page.frameLocator('.smarkform-preview-frame').getByRole('button', {name:'Add row'});
    const originalHeight = await frame.evaluate(node => node.clientHeight);
    await addRow.click();
    await frame.evaluate(node => {
        const doc = node.contentDocument;
        doc.querySelector('details').open = true;
        doc.querySelector('input[name="value"]').focus();
    });
    await page.waitForTimeout(25);
    const focusedFieldScrollY = await page.evaluate(() => window.scrollY);
    await expect.poll(() => frame.evaluate(node => node.clientHeight))
        .toBeGreaterThan(originalHeight + 500);
    await page.waitForTimeout(300);
    const finalScrollY = await page.evaluate(() => window.scrollY);
    expect(finalScrollY).toBe(focusedFieldScrollY);
});

test('shell runtime code runs but remains invisible while jsHidden keeps its explanatory placeholder', async ({ page }) => {
    const visibleCode = 'window.exampleSetupLoaded = true;';
    const runtimeCode = 'window.sampletabInternalCodeLoaded = true;';
    const discussedCode = 'window.previouslyDiscussedCodeLoaded = true;';
    await page.setContent(sampletabsFixture(
        '<div id="myForm$$"><p>Preview</p></div>',
        {
            jsHead: visibleCode,
            jsHeadDisplay: visibleCode,
            jsHidden: discussedCode,
            jsRuntime: runtimeCode,
        }
    ).html);

    const frame = page.frameLocator('.smarkform-preview-frame');
    await expect.poll(() => frame.locator('body').evaluate(body =>
        body.ownerDocument.defaultView.sampletabInternalCodeLoaded
    )).toBe(true);
    await expect.poll(() => frame.locator('body').evaluate(body =>
        body.ownerDocument.defaultView.previouslyDiscussedCodeLoaded
    )).toBe(true);
    await expect(frame.locator('[data-smark-name="demo"]')).toBeVisible();

    await page.locator('.tab-label[data-tab="js"]').click();
    const visibleJs = page.locator('.tab-content-js');
    await expect(visibleJs).toContainText(visibleCode);
    await expect(visibleJs).toContainText('Code already discussed');
    await expect(visibleJs).not.toContainText(runtimeCode);
    await expect(visibleJs).not.toContainText(discussedCode);

    await page.locator('.smarkform-edit-toggle').check();
    const editableJs = page.locator('.tab-content-js .smarkform-ace-fallback');
    await expect(editableJs).toContainText(discussedCode);
    await expect(editableJs).not.toContainText(runtimeCode);
    await page.locator('.smarkform-run-btn').click();
    await expect.poll(() => frame.locator('body').evaluate(body =>
        body.ownerDocument.defaultView.sampletabInternalCodeLoaded
    )).toBe(true);
});

test('editor preview scopes authored root CSS to example content', async ({ page }) => {
    await page.setContent(sampletabsFixture(
        '<div id="myForm$$"><button class="demo-action">Example action</button></div>',
        {css: '#myForm button { color: rgb(255, 0, 0) !important; }'}
    ).html);

    const frame = page.frameLocator('.smarkform-preview-frame');
    await expect(frame.locator('[data-smark-name="demo"]')).toBeVisible();
    await expect(frame.locator('.smarkform-editor-demo')).toHaveCount(0);
    const demoColor = await frame.locator('.demo-action').evaluate(button => getComputedStyle(button).color);
    const editorButtonColor = await frame.locator('.smarkform-editor-actions button').first()
        .evaluate(button => getComputedStyle(button).color);
    expect(demoColor).toBe('rgb(255, 0, 0)');
    expect(editorButtonColor).not.toBe(demoColor);
});

test('demoValue appears in the Assets tab and embeds the JSON script in preview and editor modes', async ({ page }) => {
    const demoValue = {catalog: {products: [{name: 'Canvas $$ Bag', stock: 12, featured: true, note: null}]}};
    const json = JSON.stringify(demoValue, null, 2);
    const wrappedJson = JSON.stringify({demo: demoValue}, null, 2);
    const prettyScriptText = value => `\n${value}\n`;
    const demoDataScript = `<script id="demo-data" type="application/json">\n${json}\n</script>`;
    const demoDataScriptWithEditor = `<script id="demo-data" type="application/json">\n${wrappedJson}\n</script>`;
    const readData = 'window.previewDemoValue = JSON.parse(document.getElementById("demo-data").textContent);';
    await page.setContent(sampletabsFixture(
        '<div id="myForm$$"><p>Payload-driven preview</p></div>',
        {
            demoValue,
            demoDataScript,
            jsHeadDisplay: readData,
            jsHeadDisplayWithEditor: readData,
        }
    ).html);

    const container = page.locator('#example-max');
    const assetsTab = container.locator('.tab-label[data-tab="assets"]');
    const previewTab = container.locator('.tab-label[data-tab="preview"]');
    const tabOrder = await container.locator('.tab-label').evaluateAll(tabs =>
        tabs.map(tab => tab.dataset.tab)
    );
    expect(tabOrder.indexOf('assets')).toBe(tabOrder.indexOf('preview') - 1);

    await page.evaluate(() => { location.hash = '#example-max:assets'; });
    await expect(assetsTab).toHaveClass(/tab-label-active/);
    const assetsPanel = container.locator('.tab-content-assets');
    await expect(assetsPanel).toBeVisible();
    const plainSampleCode = assetsPanel.locator('.smarkform-assets-data-source [data-demo-data-mode="plain"] code');
    await expect(plainSampleCode).toContainText(demoDataScript);
    await expect(plainSampleCode.locator('.nt').first()).toContainText('<script');
    await expect(plainSampleCode.locator('.s2').first()).toHaveText('"catalog"');
    await expect(plainSampleCode.locator('.mi')).toHaveText(['12']);
    await expect(plainSampleCode.locator('.kc')).toHaveText(['true', 'null']);
    await expect(assetsPanel.locator('[data-demo-data-mode="editor"]')).toBeHidden();

    const frame = page.frameLocator('.smarkform-preview-frame');
    await previewTab.click();
    await expect.poll(() => frame.locator('body').evaluate(body =>
        body.ownerDocument.defaultView.previewDemoValue
    )).toEqual({demo: demoValue});
    await expect(frame.locator('#demo-data')).toHaveJSProperty('textContent', prettyScriptText(wrappedJson));
    await expect(frame.locator('[data-smark-name="demo"]')).toBeVisible();

    await container.locator('.smarkform-show-editor-toggle').uncheck();
    await expect.poll(() => frame.locator('body').evaluate(body =>
        body.ownerDocument.defaultView.previewDemoValue
    )).toEqual(demoValue);
    await expect(frame.locator('#demo-data')).toHaveJSProperty('textContent', prettyScriptText(json));
    await assetsTab.click();
    await expect(assetsPanel).toBeVisible();
    await expect(assetsPanel.locator('[data-demo-data-mode="plain"]')).toBeVisible();
    await expect(assetsPanel.locator('[data-demo-data-mode="editor"]')).toBeHidden();
    await expect(frame.locator('.smarkform-editor-stack')).toHaveCount(0);

    await container.locator('.smarkform-edit-toggle').check();
    await expect(assetsTab).toBeVisible();
    const sampleDataEditor = assetsPanel.locator('.smarkform-assets-data-source .smarkform-ace-editor');
    await expect(sampleDataEditor).toBeVisible();
    await expect(sampleDataEditor).toHaveJSProperty('textContent', demoDataScript);
    await container.locator('.smarkform-include-editor-toggle').check();
    await expect.poll(() => frame.locator('body').evaluate(body =>
        body.ownerDocument.defaultView.previewDemoValue
    )).toEqual({demo: demoValue});
    await expect(frame.locator('#demo-data')).toHaveJSProperty('textContent', prettyScriptText(wrappedJson));
    await expect(sampleDataEditor).toHaveJSProperty('textContent', demoDataScriptWithEditor);
    await previewTab.click();
    await expect(frame.locator('[data-smark-name="demo"]')).toBeVisible();
    const editedValue = {catalog: {products: [{name: 'Updated from Assets tab'}]}};
    const editedScript = `<script id="demo-data" type="application/json">${JSON.stringify({demo: editedValue})}</script>`;
    await assetsTab.click();
    await sampleDataEditor.fill(editedScript);
    await container.locator('.smarkform-run-btn').click();
    await expect.poll(() => frame.locator('body').evaluate(body =>
        body.ownerDocument.defaultView.previewDemoValue
    )).toEqual({demo: editedValue});
});

test('Assets tab displays additional snippets and Run injects the edited assets into the preview', async ({ page }) => {
    const assetsSource = '<script>window.supportingAssetLoaded = "original";</script>';
    await page.setContent(sampletabsFixture(
        '<div id="myForm$$"><p>Asset-backed preview</p></div>',
        {assetsSource}
    ).html);

    const container = page.locator('#example-max');
    const assetsTab = container.locator('.tab-label[data-tab="assets"]');
    const previewTab = container.locator('.tab-label[data-tab="preview"]');
    const assetsPanel = container.locator('.tab-content-assets');
    await expect(assetsTab).toBeVisible();
    expect(await container.locator('.tab-label').evaluateAll(tabs =>
        tabs.map(tab => tab.dataset.tab).indexOf('assets')
    )).toBeLessThan(await container.locator('.tab-label').evaluateAll(tabs =>
        tabs.map(tab => tab.dataset.tab).indexOf('preview')
    ));
    await expect(assetsPanel.locator('.smarkform-assets-extra-source pre')).toContainText(assetsSource);

    const frame = page.frameLocator('.smarkform-preview-frame');
    await previewTab.click();
    await expect.poll(() => frame.locator('body').evaluate(body =>
        body.ownerDocument.defaultView.supportingAssetLoaded
    )).toBe('original');

    await assetsTab.click();
    await container.locator('.smarkform-edit-toggle').check();
    const assetsEditor = assetsPanel.locator('.smarkform-assets-extra-source .smarkform-ace-editor');
    await expect(assetsEditor).toBeVisible();
    await expect(assetsEditor).toHaveJSProperty('textContent', assetsSource);
    const editedAssets = '<script>window.supportingAssetLoaded = "edited";</script>';
    await assetsEditor.fill(editedAssets);
    await container.locator('.smarkform-run-btn').click();
    await expect.poll(() => frame.locator('body').evaluate(body =>
        body.ownerDocument.defaultView.supportingAssetLoaded
    )).toBe('edited');
});

test('direct fullscreen hash restores scroll to the example when leaving fullscreen', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.setContent(sampletabsFixture(undefined, {
        initialHash: '#example-max:preview_fs',
        pageCss: 'html{scroll-behavior:smooth}#background-content{height:1500px}',
    }).html);

    const container = page.locator('#example-max');
    await expect(container).toHaveClass(/smarkform-maximized/);
    await container.locator('.smarkform-maximize-btn').click();
    await expect(container).not.toHaveClass(/smarkform-maximized/);
    await expect(container).toBeInViewport();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test('sampletabs maximized editor keeps horizontal buttons under the textarea and shows a share QR in landscape', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.setContent(sampletabsFixture().html);
    const container = page.locator('#example-max');
    const frame = page.frameLocator('.smarkform-preview-frame');
    const stack = frame.locator('.smarkform-editor-stack');
    const rail = frame.locator('.smarkform-editor-actions');
    const qr = frame.locator('.smarkform-maximized-qr');
    const qrHint = frame.locator('.smarkform-maximized-qr-hint');
    await expect(qr).toBeHidden();
    await expect(qrHint).toBeHidden();
    await expect(frame.locator('.smarkform-editor-arrow-vertical').first()).toBeVisible();
    await expect(frame.locator('.smarkform-editor-arrow-horizontal').first()).toBeHidden();
    await container.locator('.smarkform-maximize-btn').click();

    await expect(stack).toBeVisible();
    await expect.poll(() => stack.evaluate(node => getComputedStyle(node).display)).toBe('grid');
    await expect.poll(() => frame.locator('.smarkform-json-editor').evaluate(node => getComputedStyle(node).gridColumnStart)).toBe('2');
    await expect.poll(() => frame.locator('.smarkform-json-editor').evaluate(node => getComputedStyle(node).gridColumnEnd)).toBe('4');
    await expect.poll(() => qr.evaluate(node => getComputedStyle(node).gridColumnStart)).toBe('3');
    await expect.poll(() => qr.evaluate(node => getComputedStyle(node).gridRowStart)).toBe('2');
    await expect(qr).toBeVisible();
    await expect(qrHint).toBeVisible();
    await expect(qrHint).toContainText('Scan QR on your device');
    await expect.poll(() => rail.evaluate(node => getComputedStyle(node).transform)).toBe('none');
    await expect.poll(() => rail.evaluate(node => getComputedStyle(node).flexDirection)).toBe('column');
    await expect(frame.locator('.smarkform-editor-arrow-vertical').first()).toBeHidden();
    await expect(frame.locator('.smarkform-editor-arrow-horizontal').first()).toBeVisible();
    const editorLayout = await frame.locator('body').evaluate(body => {
        const editor = body.querySelector('.smarkform-json-editor');
        const actions = body.querySelector('.smarkform-editor-actions-rail');
        const qr = body.querySelector('.smarkform-maximized-qr');
        const textarea = body.querySelector('.smarkform-json-editor-input');
        const qrImage = body.querySelector('.smarkform-maximized-qr img');
        const stack = body.querySelector('.smarkform-editor-stack');
        const buttons = Array.from(body.querySelectorAll('.smarkform-editor-actions button'));
        return {
            editor: editor.getBoundingClientRect().toJSON(),
            actions: actions.getBoundingClientRect().toJSON(),
            qr: qr.getBoundingClientRect().toJSON(),
            qrImage: qrImage.getBoundingClientRect().toJSON(),
            textarea: textarea.getBoundingClientRect().toJSON(),
            stack: stack.getBoundingClientRect().toJSON(),
            buttonRects: buttons.map(button => button.getBoundingClientRect().toJSON()),
            qrHref: qr.querySelector('a').href,
            qrSrc: qr.querySelector('img').src,
            qrUrlText: ((qr.querySelector('.smarkform-maximized-qr-url') || {}).textContent || '').trim(),
            qrUrlVisible: (() => {
                const el = qr.querySelector('.smarkform-maximized-qr-url');
                if (!el) return false;
                const style = getComputedStyle(el);
                return style.display !== 'none' && style.visibility !== 'hidden';
            })(),
        };
    });
    expect(editorLayout.editor.height).toBeLessThan(editorLayout.stack.height);
    expect(editorLayout.actions.top).toBeGreaterThanOrEqual(editorLayout.editor.bottom - 1);
    expect(editorLayout.qr.top).toBeGreaterThanOrEqual(editorLayout.editor.bottom - 1);
    expect(editorLayout.qr.left).toBeGreaterThanOrEqual(editorLayout.actions.right - 1);
    expect(Math.abs((editorLayout.qrImage.left + editorLayout.qrImage.width / 2)
        - (editorLayout.qr.left + editorLayout.qr.width / 2))).toBeLessThan(2);
    expect(editorLayout.editor.width).toBeGreaterThan(editorLayout.actions.width);
    expect(editorLayout.buttonRects).toHaveLength(4);
    expect(editorLayout.buttonRects.every(rect => rect.width > rect.height)).toBe(true);
    expect(editorLayout.qrHref).toBe('about:blank#example-max:preview_fs');
    expect(editorLayout.qrSrc).toContain('api.qrserver.com/v1/create-qr-code/');
    expect(editorLayout.qrUrlText).toBe('about:blank#example-max:preview_fs');
    expect(editorLayout.qrUrlVisible).toBe(false);
    expect(decodeURIComponent(new URL(editorLayout.qrSrc).searchParams.get('data')))
        .toBe(editorLayout.qrHref);

    await container.locator('.tab-label[data-tab="html"]').click();
    await expect.poll(() => frame.locator('.smarkform-maximized-qr a').getAttribute('href'))
        .toBe('about:blank#example-max:preview_fs');
    await expect.poll(() => frame.locator('.smarkform-maximized-qr-url').textContent())
        .toBe('about:blank#example-max:preview_fs');
});

test('sampletabs keeps the editor stacked in a maximized portrait preview', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.setContent(sampletabsFixture().html);
    await page.locator('.smarkform-maximize-btn').click();

    const frame = page.frameLocator('.smarkform-preview-frame');
    const stack = frame.locator('.smarkform-editor-stack');
    await expect.poll(() => stack.evaluate(node => getComputedStyle(node).display)).toBe('grid');
    await expect.poll(() => frame.locator('.smarkform-editor-actions').evaluate(node => getComputedStyle(node).transform)).toBe('none');
    await expect(frame.locator('.smarkform-maximized-qr')).toBeVisible();
    await expect.poll(() => frame.locator('.smarkform-editor-actions').evaluate(node => getComputedStyle(node).flexDirection)).toBe('column');
    const portraitEditorLayout = await frame.locator('body').evaluate(body => {
        const editor = body.querySelector('.smarkform-json-editor');
        const demo = body.querySelector('[data-smark-name="demo"]');
        const actions = body.querySelector('.smarkform-editor-actions-rail');
        const qr = body.querySelector('.smarkform-maximized-qr');
        return {
            viewportHeight: document.documentElement.clientHeight,
            editorHeight: editor.getBoundingClientRect().height,
            demoHeight: demo.getBoundingClientRect().height,
            actionsWidth: actions.getBoundingClientRect().width,
            qrWidth: qr.getBoundingClientRect().width,
        };
    });
    expect(portraitEditorLayout.editorHeight)
        .toBeLessThanOrEqual(portraitEditorLayout.viewportHeight * 0.3 + 2);
    expect(portraitEditorLayout.demoHeight).toBeGreaterThan(100);
    expect(portraitEditorLayout.qrWidth).toBeGreaterThan(0);
    expect(portraitEditorLayout.actionsWidth).toBeGreaterThan(portraitEditorLayout.qrWidth);
});

test('normal sampletab editor does not constrain authored textarea flex sizing', async ({ page }) => {
    const exampleHtml = `<div id="myForm$$">
      <div style="display:flex;gap:8px;width:100%">
        <label for="comments">Comments</label>
        <textarea id="comments" data-smark name="comments" style="flex:1;min-width:0"></textarea>
      </div>
    </div>`;
    await page.setContent(sampletabsFixture(exampleHtml).html);

    const frame = page.frameLocator('.smarkform-preview-frame');
    const authoredTextarea = frame.locator('textarea[name="comments"]');
    const editorTextarea = frame.locator('.smarkform-json-editor-input');
    await expect(authoredTextarea).toBeVisible();
    await expect(editorTextarea).toBeVisible();
    const layout = await frame.locator('body').evaluate(body => {
        const authored = body.querySelector('textarea[name="comments"]');
        const editor = body.querySelector('.smarkform-json-editor-input');
        return {
            authoredWidth: authored.getBoundingClientRect().width,
            rowWidth: authored.parentElement.getBoundingClientRect().width,
            authoredFlexGrow: getComputedStyle(authored).flexGrow,
            authoredMaxHeight: getComputedStyle(authored).maxHeight,
            editorFontSize: getComputedStyle(editor).fontSize,
            editorMinHeight: getComputedStyle(editor).minHeight,
            editorMaxHeight: getComputedStyle(editor).maxHeight,
        };
    });
    expect(layout.authoredWidth).toBeGreaterThan(layout.rowWidth * 0.5);
    expect(layout.authoredFlexGrow).toBe('1');
    expect(layout.authoredMaxHeight).toBe('none');
    expect(parseFloat(layout.editorMinHeight))
        .toBeCloseTo(parseFloat(layout.editorFontSize) * 16, 1);
    expect(parseFloat(layout.editorMaxHeight))
        .toBeCloseTo(parseFloat(layout.editorFontSize) * 24, 1);
});

test('maximized tabbar moves Notes left and chooses the logo variant that fits', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const fixture = sampletabsFixture();
    await page.setContent(fixture.html);
    const container = page.locator('#example-max');
    const button = container.locator('.smarkform-maximize-btn');
    const tabbar = container.locator('.tab-labels');
    const notes = container.locator('.tab-label[data-tab="notes"]');
    const preview = container.locator('.tab-label[data-tab="preview"]');
    const brand = container.locator('.smarkform-maximized-brand');
    const logo = brand.locator('img');

    await expect(brand).toBeHidden();
    await button.click();
    const dark = await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches);
    await expect(logo).toHaveAttribute('src', dark ? fixture.logoUrls.fullDark : fixture.logoUrls.fullLight);
    await expect.poll(() => logo.evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
    await page.evaluate(() => new Promise(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))
    ));
    const leftOrder = await Promise.all([
        preview.boundingBox(), notes.boundingBox(), brand.boundingBox(),
    ]);
    expect(leftOrder[0].x).toBeLessThan(leftOrder[1].x);
    expect(leftOrder[1].x + leftOrder[1].width).toBeLessThan(leftOrder[2].x);
    const tabbarBox = await tabbar.boundingBox();
    const logoBox = await logo.boundingBox();
    expect(logoBox.height).toBeGreaterThan(50);
    const alignmentTolerance = 3; // Allow fractional CSS-pixel rounding after responsive image load.
    expect(Math.abs((leftOrder[2].y + leftOrder[2].height / 2)
        - (tabbarBox.y + tabbarBox.height / 2))).toBeLessThan(alignmentTolerance);
    expect(Math.abs((leftOrder[0].y + leftOrder[0].height)
        - (tabbarBox.y + tabbarBox.height))).toBeLessThan(alignmentTolerance);
    expect(Math.abs((leftOrder[1].y + leftOrder[1].height)
        - (tabbarBox.y + tabbarBox.height))).toBeLessThan(alignmentTolerance);
    expect(tabbarBox.x + tabbarBox.width - (leftOrder[2].x + leftOrder[2].width)).toBeGreaterThan(14);

    await tabbar.evaluate(node => { node.style.width = '280px'; });
    await expect(logo).toHaveAttribute('src', dark ? fixture.logoUrls.compactDark : fixture.logoUrls.compactLight);

    await notes.click();
    const noteLayout = await container.locator('.tab-content-notes p').evaluate(paragraph => ({
        width: paragraph.getBoundingClientRect().width,
        maxWidth: parseFloat(getComputedStyle(paragraph).maxWidth),
        panelWidth: paragraph.parentElement.getBoundingClientRect().width,
    }));
    expect(noteLayout.maxWidth).toBeLessThan(noteLayout.panelWidth);
    expect(noteLayout.width).toBeLessThanOrEqual(noteLayout.maxWidth + 1);
});

test('sampletab geometry animation is skipped when reduced motion is requested', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.setContent(sampletabsFixture().html);
    await page.evaluate(() => {
        const animate = Element.prototype.animate;
        window.__sampletabAnimations = [];
        Element.prototype.animate = function(...args) {
            window.__sampletabAnimations.push(args);
            return animate.apply(this, args);
        };
    });
    await page.emulateMedia({reducedMotion: 'no-preference'});
    const container = page.locator('#example-max');
    const button = container.locator('.smarkform-maximize-btn');
    await button.click();
    await expect.poll(() => page.evaluate(() => window.__sampletabAnimations.length)).toBe(1);

    await page.emulateMedia({reducedMotion: 'reduce'});
    await button.click();
    await expect(container).not.toHaveClass(/smarkform-maximized/);
    expect(await page.evaluate(() => window.__sampletabAnimations.length)).toBe(1);
});

test('maximized QR can be dragged to fullscreen and back', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.setContent(sampletabsFixture().html);
    const container = page.locator('#example-max');
    await container.locator('.smarkform-maximize-btn').click();

    const frame = page.frameLocator('.smarkform-preview-frame');
    const qr = frame.locator('.smarkform-maximized-qr');
    const qrUrl = frame.locator('.smarkform-maximized-qr-url');
    await expect(qr).toBeVisible();
    await expect(qr).not.toHaveClass(/smarkform-maximized-qr-fullscreen/);
    await expect(qr).toHaveAttribute('title', 'Drag to enlarge QR; drag again to restore');
    await expect(qrUrl).toBeHidden();

    const box = await qr.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2 + 40);
    await page.mouse.up();

    await expect(qr).toHaveClass(/smarkform-maximized-qr-fullscreen/);
    await expect(qr).toHaveAttribute('title', 'Drag to restore QR');
    const fullscreenBox = await qr.evaluate(node => {
        const r = node.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height, vw: window.innerWidth, vh: window.innerHeight };
    });
    expect(fullscreenBox.x).toBeLessThan(2);
    expect(fullscreenBox.y).toBeLessThan(2);
    expect(fullscreenBox.width).toBeGreaterThan(fullscreenBox.vw - 2);
    expect(fullscreenBox.height).toBeGreaterThan(fullscreenBox.vh - 2);

    const imgBox = await frame.locator('.smarkform-maximized-qr img').evaluate(node => {
        const r = node.getBoundingClientRect();
        return { width: r.width, height: r.height };
    });
    const minDim = Math.min(fullscreenBox.vw, fullscreenBox.vh);
    expect(imgBox.width).toBeGreaterThan(minDim * 0.55);
    expect(imgBox.width).toBeLessThan(minDim * 0.75);
    expect(Math.abs(imgBox.width - imgBox.height)).toBeLessThan(2);
    await expect(qrUrl).toBeVisible();
    await expect(qrUrl).toContainText('#example-max:preview_fs');

    const center = await qr.boundingBox();
    await page.mouse.move(center.x + center.width / 2, center.y + center.height / 2);
    await page.mouse.down();
    await page.mouse.move(center.x + center.width / 2 + 120, center.y + center.height / 2 + 40);
    await page.mouse.up();

    await expect(qr).not.toHaveClass(/smarkform-maximized-qr-fullscreen/);
    await expect(qr).toHaveAttribute('title', 'Drag to enlarge QR; drag again to restore');
    await expect(qrUrl).toBeHidden();
    const restoredBox = await qr.boundingBox();
    expect(restoredBox.width).toBeLessThan(fullscreenBox.width);
});

test('maximized no-editor preview shows QR footer and allows fullscreen QR', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.setContent(sampletabsFixture('<div id="myForm$$"><p>Simple example</p></div>', {showEditor:false}).html);
    const container = page.locator('#example-max');
    const frame = page.frameLocator('.smarkform-preview-frame');
    const footer = frame.locator('.smarkform-maximized-qr-footer');
    const qr = frame.locator('.smarkform-maximized-qr');
    const hint = frame.locator('.smarkform-maximized-qr-hint');

    await expect(footer).toBeHidden();
    await expect(qr).toBeHidden();

    await container.locator('.smarkform-maximize-btn').click();

    await expect(footer).toBeVisible();
    await expect(qr).toBeVisible();
    await expect(hint).toBeVisible();
    await expect(hint).toContainText('Scan QR on your device');

    const box = await qr.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2 + 40);
    await page.mouse.up();

    await expect(qr).toHaveClass(/smarkform-maximized-qr-fullscreen/);
    await expect(frame.locator('.smarkform-maximized-qr-url')).toBeVisible();
});

test('preview baseline styles disabled buttons distinctly in light and dark schemes', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const fixture = sampletabsFixture(
        '<div id="myForm$$"><button type="button" id="enabled">Enabled</button><button type="button" id="disabled" disabled>Disabled</button></div>',
        { css: '#myForm$$ button { background: #fff; color: #222; }' }
    ).html;

    for (const scheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme: scheme });
        await page.setContent(fixture);
        const frame = page.frameLocator('.smarkform-preview-frame');
        await expect(frame.locator('#disabled')).toBeVisible();
        const styles = await frame.locator('#enabled, #disabled').evaluateAll(buttons =>
            buttons.map(button => {
                const style = getComputedStyle(button);
                return { id: button.id, opacity: style.opacity, filter: style.filter, cursor: style.cursor };
            })
        );
        const enabled = styles.find(style => style.id === 'enabled');
        const disabled = styles.find(style => style.id === 'disabled');
        expect(enabled.opacity).toBe('1');
        expect(enabled.filter).toBe('none');
        expect(parseFloat(disabled.opacity)).toBeLessThan(0.6);
        expect(disabled.filter).toContain('grayscale');
        expect(disabled.cursor).toBe('not-allowed');
    }
});

test('maximized edit-mode source editor fills the available tab-content height', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.setContent(sampletabsFixture('<div id="myForm$$"><p>Preview</p></div>', {
        initialHash: '#example-max:preview_fs',
    }).html);
    const container = page.locator('#example-max');
    await expect(container).toHaveClass(/smarkform-maximized/);
    await container.locator('.smarkform-edit-toggle').check();
    await container.locator('.tab-label[data-tab="html"]').click();
    const editor = container.locator('.tab-content-html .smarkform-ace-editor');
    await expect(editor).toBeVisible();

    const geometry = await page.evaluate(() => {
        const tab = document.querySelector('.tab-content-html');
        const editor = tab.querySelector('.smarkform-ace-editor');
        return {
            editorBottom: editor.getBoundingClientRect().bottom,
            tabBottom: tab.getBoundingClientRect().bottom,
            editorHeight: editor.getBoundingClientRect().height,
            viewportHeight: window.innerHeight,
        };
    });
    expect(Math.abs(geometry.editorBottom - geometry.tabBottom)).toBeLessThan(3);
    expect(geometry.editorHeight).toBeGreaterThan(geometry.viewportHeight * 0.6);

    await page.keyboard.press('Escape');
    await expect(container).not.toHaveClass(/smarkform-maximized/);
    const restoredHeight = await editor.evaluate(el => el.getBoundingClientRect().height);
    expect(restoredHeight).toBeLessThan(geometry.editorHeight * 0.9);

    /* Maximizing while Edit is already checked also fills the full tab height. */
    await container.locator('.smarkform-maximize-btn').click();
    await expect(container).toHaveClass(/smarkform-maximized/);
    const maximizedAgain = await page.evaluate(() => {
        const tab = document.querySelector('.tab-content-html');
        const editor = tab.querySelector('.smarkform-ace-editor');
        return {
            editorBottom: editor.getBoundingClientRect().bottom,
            tabBottom: tab.getBoundingClientRect().bottom,
        };
    });
    expect(Math.abs(maximizedAgain.editorBottom - maximizedAgain.tabBottom)).toBeLessThan(3);
});

test('playground Clear then Reset does not stall list Add/Remove actions', async ({ page }) => {
    test.setTimeout(20_000);
    await page.setViewportSize({width: 1280, height: 900});

    const errors = [];
    page.on('pageerror', error => errors.push({type: 'pageerror', message: error.message}));
    page.on('console', message => {
        if (message.type() === 'error') errors.push({type: 'console', message: message.text()});
    });

    const html = `<div id="myForm$$">
  <h3>Simple task list</h3>
  <ul class="tasks" data-smark='{"type":"list","name":"tasks","min_items":1,"max_items":4}'>
    <li>
      <label data-smark>Task:</label>
      <input data-smark name="title" type="text">
      <button type="button" data-smark='{"action":"removeItem","failback":"clear"}' title="Remove this task">Remove</button>
    </li>
  </ul>
  <button type="button" data-smark='{"action":"addItem","context":"tasks"}' title="Add task">Add task</button>
</div>`;
    const demoValue = {tasks: [{title: 'Seed task'}]};
    const js = `const value = JSON.parse(document.getElementById("demo-data").textContent);
const myForm = new SmarkForm(document.getElementById("myForm$$"), {value});
window.__actionEvents = [];
for (const action of ['clear', 'reset', 'addItem', 'removeItem']) {
    for (const phase of ['BeforeAction_', 'AfterAction_']) {
        myForm.on(phase + action, () => window.__actionEvents.push(phase + action));
    }
}`;
    const jsRuntime = `if (typeof myForm !== 'undefined' && myForm.rendered) myForm.rendered.then(function() {
    const editor = myForm.find('/editor');
    if (!editor) return;
    editor.on('change', async function() { await this.import(await this.export()); });
});`;
    const fixture = sampletabsFixture(html, {
        jsHeadDisplay: js,
        jsHeadDisplayWithEditor: js,
        jsRuntime,
        demoValue,
        showEditor: true,
    }).html;
    const port = await getServerPort();
    await page.setContent(fixture.replaceAll(
        'data:text/javascript,',
        `http://127.0.0.1:${port}/dist/SmarkForm.umd.js`
    ));

    const frame = page.frameLocator('.smarkform-preview-frame');
    const rows = frame.locator('ul.tasks > li');
    const title = rows.locator('input[name="title"]');
    await expect(rows).toHaveCount(1);
    await expect(title).toHaveValue('Seed task');

    // Both controls are SmarkForm triggers injected by the sampletab playground.
    const clearDemo = frame.locator('button[title="Clear the whole form"]');
    const resetDemo = frame.locator('button[title="Reset the form to its default values"]');
    await clearDemo.click();
    await expect(title).toHaveValue('');
    await expect(clearDemo).toBeDisabled();
    await resetDemo.click();
    await expect(title).toHaveValue('Seed task');

    await frame.locator('button[title="Add task"]').click();
    await expect(rows).toHaveCount(2);
    const removeLast = rows.last().locator('button[title="Remove this task"]');
    await expect(removeLast).toBeEnabled();
    await removeLast.click();

    // Give the async action time to finish; retain a readable field probe if it stalls.
    let removeCompleted = false;
    try {
        await expect(rows).toHaveCount(1, {timeout: 3_500});
        removeCompleted = true;
    } catch {}
    if (!removeCompleted && await rows.count() === 2) {
        await rows.last().locator('input[name="title"]').fill('Field still responds');
    }

    const renderErrors = await frame.locator('body *').evaluateAll(nodes =>
        nodes
            .filter(node => node.children.length === 0 && /↧$/.test((node.textContent || '').trim()))
            .map(node => ({tag: node.tagName, text: node.textContent}))
    );
    const actionEvents = await frame.locator('body').evaluate(() => window.__actionEvents);
    await test.info().attach('post-clear-reset-list-state.json', {
        body: JSON.stringify({
            rows: await rows.count(),
            titles: await frame.locator('ul.tasks input[name="title"]').evaluateAll(nodes => nodes.map(node => node.value)),
            removeCompleted,
            actionEvents,
            errors,
            renderErrors,
        }, null, 2),
        contentType: 'application/json',
    });

    expect(errors).toEqual([]);
    expect(renderErrors).toEqual([]);
    expect(actionEvents).toEqual(expect.arrayContaining([
        'AfterAction_clear',
        'AfterAction_reset',
        'AfterAction_addItem',
        'AfterAction_removeItem',
    ]));
    expect(removeCompleted, `Remove should complete and restore the row count; events: ${actionEvents.join(', ')}`).toBe(true);
});
