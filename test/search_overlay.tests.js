import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const headCustom = readFileSync(
    new URL('../docs/_includes/head_custom.html', import.meta.url),
    'utf8'
);
const searchOverlayCss = readFileSync(
    new URL('../docs/assets/css/search-overlay.css', import.meta.url),
    'utf8'
);

// Minimal reproduction of the relevant JustTheDocs stacking rules
// (docs/_site/assets/css/just-the-docs-default.css) and the sticky chapter
// TOC in docs/_layouts/chapter.md, with the site's override appended last.
const themeStackingCss = `
.search { position: relative; z-index: 2; }
.search-results { position: absolute; left: 0; width: 20rem; height: 10rem; background: #fff; }
.search-overlay { position: fixed; top: 0; left: 0; z-index: 1; width: 100%; height: 100%; background: rgba(0,0,0,.3); }
.search-active .search { position: fixed; top: 0; left: 0; width: 100%; height: 100%; }
.search-active .search-results { display: block; }
.search-active .search-overlay { width: 100%; height: 100%; }
.main-content details.chaptertoc { position: sticky; top: 0; z-index: 100; width: 20rem; height: 8rem; background: #f9f9f9; }
`;

test('search overlay stylesheet is loaded after the theme', () => {
    expect(headCustom).toContain("'/assets/css/search-overlay.css' | relative_url");
    expect(headCustom.indexOf('search-overlay.css')).toBeGreaterThan(
        headCustom.indexOf('auto-color-scheme.css')
    );
});

test('active search results and overlay paint above the sticky chapter TOC', async ({ page }) => {
    await page.setContent(`<!doctype html><html><head><style>
        ${themeStackingCss}\n${searchOverlayCss}
    </style></head><body class="search-active">
        <header>
            <div class="search"><input id="search-input"><div class="search-results">Results</div></div>
            <div class="search-overlay"></div>
        </header>
        <main><div class="main-content">
            <details class="chaptertoc" open><summary>TOC</summary>Chapter TOC</details>
        </div></main>
    </body></html>`);

    const zIndexes = await page.evaluate(() => ({
        search: getComputedStyle(document.querySelector('.search')).zIndex,
        overlay: getComputedStyle(document.querySelector('.search-overlay')).zIndex,
        toc: getComputedStyle(document.querySelector('details.chaptertoc')).zIndex,
    }));
    expect(Number(zIndexes.toc)).toBe(100);
    expect(Number(zIndexes.overlay)).toBeGreaterThan(Number(zIndexes.toc));
    expect(Number(zIndexes.search)).toBeGreaterThan(Number(zIndexes.overlay));

    const hitClass = (x, y) => page.evaluate(([px, py]) =>
        document.elementFromPoint(px, py)?.className, [x, y]);
    expect(await hitClass(80, 80)).toBe('search-results');
    expect(['search', 'search-overlay']).toContain(await hitClass(500, 40));
});
