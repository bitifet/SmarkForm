import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getServerPort } from '../src/lib/test/helpers.js';
import { minimatch } from 'minimatch';
import * as smoke_tests from './co_located_tests_smoke.include.js';
import { parseFragment } from 'parse5';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


const testArgsStart = process.argv.indexOf(path.basename(__filename)) + 1;


const [filePattern] = (
    testArgsStart > 0 ? process.argv.slice(testArgsStart) // First call
    : [] // Subsequent executions that take no arguments (¿workers?)
);

const skipFile = (
    !(filePattern || "").trim() ? ()=>false
    : (file)=>!minimatch(file, filePattern)
);




// Load the manifest of documentation examples
const manifestPath = path.join(__dirname, '.cache', 'docs_examples.json');
let examples = [];

try {
  const manifestContent = fs.readFileSync(manifestPath, 'utf-8');
  examples = JSON.parse(manifestContent);
} catch (error) {
  console.error('Failed to load examples manifest:', error.message);
  console.error('Make sure to run: node scripts/collect-docs-examples.js');
}


/**
 * Recursively normalizes a value for loose comparison in tests:
 *
 * 1. Removes falsy values from arrays (null, undefined, "", false, 0 stays!)
 * 2. Collapses single-item arrays to the scalar value (helps with legacy scalar → array migration)
 * 3. Coerces numeric-looking strings and YYYY-MM-DD strings to numbers
 *
 * Object properties are preserved even if falsy.
 * Non-array structures keep their values as-is except for the numeric string coercion.
 *
 * Main use case: compare form-submitted data against "demo" / golden values
 * that may use strings, null placeholders in arrays, etc.
 *
 * @example
 * normalizeForLooseComparison({ a: ["", 42, null, "17", "2024-05-03"] })
 * // → { a: [42, 17, 20240503] }
 *
 * @param {*} value - value to normalize
 * @returns {*} normalized value
 */
function normalizeForLooseComparison(value) {
  // Handle arrays – filter falsy + recurse + coerce
  if (Array.isArray(value)) {
    const filtered = value
      .filter(Boolean)               // remove falsy values
      .map(normalizeForLooseComparison);

    // Special case: single-item arrays → unwrap to scalar
    // (helps when form field changed from scalar → array)
    if (filtered.length === 1) {
      return filtered[0];
    }

    return filtered;
  }

  // Handle plain objects – recurse only
  if (value !== null && typeof value === 'object') {
    const result = {};
    for (const [key, val] of Object.entries(value)) {
      result[key] = normalizeForLooseComparison(val);
    }
    return result;
  }

  // Leaf values: try to coerce strings that look numeric or date-like
  if (typeof value === 'string' && value.trim() !== '') {
    // File/image fields export embedded data-URL strings even when the demoValue
    // seeded them from a plain URL (the file/image URL-import sugar). Equate both
    // sides by the file name they carry so round-trips of URL-seeded values can
    // be asserted loosely: a URL string reduces to its last path segment, and a
    // data-URL string reduces to the name recorded in its self-describing header
    // (e.g. "/assets/avatar_alex.jpg" ⇄ "data:image/jpeg;name=avatar_alex.jpg;…").
    if (/^data:[a-z0-9.+-]+\//i.test(value)) {
      const encoded = value.match(/;name=([^;]*)/);
      return encoded ? decodeURIComponent(encoded[1]) : value;
    }
    const URL_VALUE_RE = /^(?:[a-z][a-z0-9+.-]*:|\/\/|\/|\.{1,2}\/)/i;
    if (URL_VALUE_RE.test(value)) {
      const bare = value.split(/[?#]/)[0];
      const base = bare.split('/').pop();
      return base ? decodeURIComponent(base) : value;
    }

    // Pure number
    if (!isNaN(value)) {
      return Number(value);
    }

    // YYYY-MM-DD → YYYYMMDD number (common in some form/DB roundtrips)
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return Number(value.replaceAll(/-/g, ''));
    }
  }

  // Everything else → unchanged
  return value;
}


/**
 * Validate a collected htmlSource fragment for well-formed HTML.
 *
 * Two complementary checks:
 *
 * 1. parse5 syntax errors (malformed tags, broken attribute syntax, unclosed
 *    tag delimiters, etc.). parse5 follows the HTML5 parsing spec and fires
 *    parse-error callbacks for spec-defined violations.
 *
 * 2. Tag-balance check: counts opening vs. closing tags for a set of non-void
 *    block elements. The HTML5 parser silently recovers from unclosed elements
 *    without emitting a spec error, so we need a separate count to detect them
 *    (e.g. a missing </div> on the outer form wrapper).
 *
 * Note: <li>, <p>, <dt>, <dd> are optional-close in HTML5 — they are excluded
 * from the balance check to avoid false positives from legitimate omitted
 * close tags. Self-closing syntax for non-void elements (e.g. <div/>) is
 * already caught by parse5 as a spec error, so the regex uses `[\\s>]` and
 * does not count `<div/>` as an open tag.
 *
 * @param {string} html  Raw HTML fragment string.
 * @returns {string[]}   Array of issue descriptions. Empty ⇒ valid.
 */
const BALANCED_TAGS = [
  'div', 'form', 'fieldset',
  'ul', 'ol', 'table', 'tbody', 'thead', 'tfoot', 'tr', 'td', 'th',
  'details', 'summary',
  'script', 'template',
  'select', 'datalist',
];

function validateHtmlSource(html) {
  const issues = [];

  // --- Check 1: parse5 syntax errors ---
  const parseErrors = [];
  parseFragment(html, {
    onParseError(err) {
      parseErrors.push(
        `parse5 error "${err.code}" at line ${err.startLine}, col ${err.startCol}`
      );
    },
  });
  issues.push(...parseErrors);

  // --- Check 2: tag balance ---
  for (const tag of BALANCED_TAGS) {
    const openCount  = (html.match(new RegExp(`<${tag}[\\s>]`, 'gi')) || []).length;
    const closeCount = (html.match(new RegExp(`<\\/${tag}\\s*>`,  'gi')) || []).length;
    if (openCount !== closeCount) {
      issues.push(`Unbalanced <${tag}> tags: ${openCount} opening, ${closeCount} closing`);
    }
  }

  return issues;
}


/**
 * Generate a minimal HTML page for testing an example
 */
/**
 * Returns true when the htmlSource already contains a root element with
 * id="myForm-<formId>" (either a <form> tag or a <div id="myForm-...">),
 * meaning it must not be wrapped in an extra container.
 */
function isFormRoot(htmlSource) {
  // Skip leading <script> tags (e.g. CDN imports before the form wrapper)
  // so that <script src="..."><div id="myForm..."> is recognised as having a root.
  const cleaned = htmlSource.replace(
    /^\s*(?:<script\b[^>]*>[\s\S]*?<\/script>\s*)*/i, ''
  );
  return /^\s*<[\w]+[^>]*\bid="myForm[^"]*"/i.test(cleaned);
}

function makeDemoDataScript(value) {
  const json = JSON.stringify(value).replace(/</g, '\\u003c');
  return `<script id="demo-data" type="application/json">${json}</script>`;
}

function generateTestHTML(example) {
  const { formId, htmlSource, assetsSource, cssSource, jsHidden, jsSource, smarkformOptions } = example;
  let { jsHead } = example;

  // If smarkformOptions is present, patch the default constructor call to include options.
  // Only applied when jsHead uses the simple no-options pattern so that custom jsHeads
  // (which may already include options or have a different shape) are left untouched.
  if (smarkformOptions) {
    const defaultPattern = new RegExp(
      `^(const myForm = new SmarkForm\\(document\\.getElementById\\("myForm-${formId}"\\))\\);\\s*$`
    );
    if (defaultPattern.test(jsHead.trim())) {
      jsHead = `const myForm = new SmarkForm(document.getElementById("myForm-${formId}"), ${JSON.stringify(smarkformOptions)});`;
    }
  }

  // Combine all JS sections
  const combinedJS = [jsHead, jsHidden, jsSource]
    .filter(js => js && js.trim() !== '')
    .join('\n\n');

  // When the root element is already a <form>, do not add an extra wrapper div
  // to avoid creating a duplicate id (the form itself carries id="myForm-<formId>").
  const bodyContent = isFormRoot(htmlSource)
    ? htmlSource
    : `<div id="myForm-${formId}">\n    ${htmlSource}\n  </div>`;
  const emptyDemoData = example.hasDemoValue
    ? `${makeDemoDataScript({})}\n`
    : '';
  
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Test: ${formId}</title>
  <style>
    body {
      font-family: system-ui, -apple-system, sans-serif;
      padding: 20px;
      max-width: 1200px;
      margin: 0 auto;
    }
    ${cssSource}
  </style>
</head>
<body>
  ${emptyDemoData}
  ${bodyContent}
  ${assetsSource}
  
  <script src="/dist/SmarkForm.umd.js"></script>
  <script>
    window.myForm = (function() {
      ${combinedJS}
       return myForm;
    })();
  </script>
</body>
</html>`;
}

/**
 * Generate a minimal HTML page for testing demoValue round-trip.
 *
 * The demo payload is embedded in the same `demo-data` JSON script used by
 * sampletab previews; the test constructor parses it and initializes the form.
 *
 * Note: jsHead is intentionally replaced with a simple constructor call that
 * passes the value option.  jsHidden and jsSource are kept so that any event
 * listeners or extra setup defined by the example are still active.
 */
function generateDemoValueTestHTML(example) {
  const { formId, htmlSource, assetsSource, cssSource, jsHidden, jsSource, demoValue, smarkformOptions } = example;

  // Read the same copyable data script that the interactive sampletab preview uses.
  const constructorOpts = JSON.stringify(smarkformOptions || {});
  const demoJsHead = `const demoValue = JSON.parse(document.getElementById("demo-data").textContent);\nconst myForm = new SmarkForm(document.getElementById("myForm-${formId}"), Object.assign({}, ${constructorOpts}, {value: demoValue}));`;

  // Replace alert() and window.alert() with console.log() so that any
  // dialog-blocking JS in jsSource does not stall Playwright's test runner.
  const sanitizeJS = (js) => js.replace(/\b(?:window\.)?alert\s*\(/g, 'console.log(');

  const combinedJS = [demoJsHead, jsHidden, jsSource]
    .filter(js => js && js.trim() !== '')
    .map(sanitizeJS)
    .join('\n\n');

  // When the root element is already a <form>, do not add an extra wrapper div.
  const bodyContent = isFormRoot(htmlSource)
    ? htmlSource
    : `<div id="myForm-${formId}">\n    ${htmlSource}\n  </div>`;
  const demoData = makeDemoDataScript(demoValue);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Test demoValue: ${formId}</title>
  <style>
    body {
      font-family: system-ui, -apple-system, sans-serif;
      padding: 20px;
      max-width: 1200px;
      margin: 0 auto;
    }
    ${cssSource}
  </style>
</head>
<body>
  ${demoData}
  ${bodyContent}
  ${assetsSource}

  <script src="/dist/SmarkForm.umd.js"></script>
  <script>
    window.myForm = (function() {
      ${combinedJS}
       return myForm;
    })();
  </script>
</body>
</html>`;
}

/**
 * Helper functions for interacting with the form on the page
 */
function helpers(id, page) {
    return {
      root: page.locator(`#myForm-${id}`),
      readField: async (fldPath) => {
        return page.evaluate(async(fldPath) => {
            return await myForm.find(fldPath).export();
        }, fldPath);
      },
      writeField: async (fldPath, value) => {
        return page.evaluate(async({fldPath, value}) => {
        return (await myForm.find(fldPath).import(value));
        }, {fldPath, value});
      },
    };
};

// Generate tests for each example
for (const example of examples) {
  if (skipFile(example.file)) continue;
  test(`[${example.file}] ${example.formId}`, async ({ page }, testInfo) => {

    // --- HTML validity smoke check (static, no browser needed) -----------
    // Runs as the first assertion so markup errors surface immediately with
    // a clear message before any browser overhead.
    if (example.htmlSource && example.htmlSource !== '-') {
      const htmlIssues = validateHtmlSource(example.htmlSource);
      if (htmlIssues.length > 0) {
        const msg = [
          `HTML validity failed for example "${example.formId}" in ${example.file}:`,
          ...htmlIssues.map(i => `  • ${i}`),
        ].join('\n');
        expect(htmlIssues, msg).toHaveLength(0);
      }
    }
    // ---------------------------------------------------------------------

    const testHTML = generateTestHTML(example);
    
    // Create a temporary HTML file
    const tmpDir = path.join(__dirname, 'tmp');
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }
    
    const tempSuffix = `${process.pid}-${testInfo.project.name}-w${testInfo.workerIndex}-r${testInfo.retry}`;
    const tmpFileName = `docs_example_${example.id}_${tempSuffix}.html`;
    const tmpFilePath = path.join(tmpDir, tmpFileName);
    fs.writeFileSync(tmpFilePath, testHTML);
    
    // Track console messages
    const consoleMessages = [];
    const consoleErrors = [];
    
    page.on('console', msg => {
      const type = msg.type();
      const text = msg.text();
      consoleMessages.push({ type, text });
      
      if (type === 'error') {
        consoleErrors.push(text);
      }
    });
    
    // Track page errors
    const pageErrors = [];
    page.on('pageerror', error => {
      pageErrors.push(error.message);
    });
    
    // Use HTTP server to serve the file (like existing tests do)
    const port = await getServerPort();
    const url = `http://127.0.0.1:${port}/test/tmp/${tmpFileName}`;
    
    // Navigate to the test page
    await page.goto(url);
    
    // Wait for SmarkForm to be available and initialized
    await page.waitForFunction(() => {
      return typeof window.SmarkForm !== 'undefined';
    }, { timeout: 5000 });
    
    // Wait for the form instance to finish rendering (covers focus_on_click and
    // any render-dependent behaviour).  Uses a short race timeout so that error
    // examples (where rendered may never resolve/reject) don't stall the suite.
    await page.evaluate(() => Promise.race([
      window.myForm ? window.myForm.rendered : Promise.resolve(),
      new Promise(r => setTimeout(r, 1000)),
    ])).catch(() => {});
    
    // Give the example a small moment to settle after rendering
    await page.waitForTimeout(100);
    
    // Execute commonplace tests
    await smoke_tests.default({
      page,
      expect,
      id: example.formId,
      ...helpers(example.formId, page),
    });

    // Verify console errors match expectations
    const expectedConsoleErrors = example.expectedConsoleErrors || 0;
    // // Debug:
    // if (consoleErrors.length > 0) {
    //   console.log('Console errors:', consoleErrors);
    // }
    expect(
      consoleErrors, 
      `Expected ${expectedConsoleErrors} console error(s) in example ${example.id}, got ${consoleErrors.length}`
    ).toHaveLength(expectedConsoleErrors);
    
    // Verify page errors match expectations
    const expectedPageErrors = example.expectedPageErrors || 0;
    // // Debug:
    // if (pageErrors.length > 0) {
    //   console.log('Page errors:', pageErrors);
    // }
    expect(
      pageErrors, 
      `Expected ${expectedPageErrors} page error(s) in example ${example.id}, got ${pageErrors.length}`
    ).toHaveLength(expectedPageErrors);
    
    // Enforce tests presence check
    if (!example.tests || example.tests === '') {
      throw new Error(
        `Example ${example.id} is missing co-located tests. ` +
        `Please add a tests= parameter to the {% include %} block, or use tests=false to explicitly disable testing.`
      );
    }
    
    // Run co-located custom tests if defined and not explicitly disabled
    if (example.tests && example.tests !== 'false') {
      // Create temporary test module file
      const testModuleFileName = `docs_example_test_${example.id}_${tempSuffix}.mjs`;
      const testModulePath = path.join(tmpDir, testModuleFileName);
      
      try {
        fs.writeFileSync(testModulePath, example.tests);
        
        // Dynamic import the test module
        const testModuleUrl = `file://${testModulePath}`;
        const testModule = await import(testModuleUrl);
        
        // Verify default export exists and is a function
        if (typeof testModule.default !== 'function') {
          throw new Error(
            `Test module for ${example.id} must export a default function. ` +
            `Found: ${typeof testModule.default}`
          );
        }
        
        // Execute the custom test
        await testModule.default({
          page,
          expect,
          id: example.formId,
          ...helpers(example.formId, page),
        });
        
      } finally {
        // Clean up test module
        try {
          fs.unlinkSync(testModulePath);
        } catch (e) {
          // Ignore cleanup errors
        }
      }
    }
    
    // Clean up
    try {
      fs.unlinkSync(tmpFilePath);
    } catch (e) {
      // Ignore cleanup errors
    }
  });
}

// Generate demoValue round-trip smoke tests for examples that have demoValue set.
//
// Each test initializes the form from the embedded demo-data script, then
// exports it and asserts that the data matches demoValue after filtering falsy
// array values (to account for export_empties:false stripping empty list slots).
for (const example of examples) {
  if (skipFile(example.file)) continue;
  if (!example.hasDemoValue) continue;

  test(`[${example.file}] ${example.formId} (demoValue round-trip)`, async ({ page }, testInfo) => {
    const testHTML = generateDemoValueTestHTML(example);

    const tmpDir = path.join(__dirname, 'tmp');
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }

    const tempSuffix = `${process.pid}-${testInfo.project.name}-w${testInfo.workerIndex}-r${testInfo.retry}`;
    const tmpFileName = `docs_example_demovalue_${example.id}_${tempSuffix}.html`;
    const tmpFilePath = path.join(tmpDir, tmpFileName);
    fs.writeFileSync(tmpFilePath, testHTML);

    // Track page errors — none are expected for demoValue tests
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));

    const port = await getServerPort();
    const url = `http://127.0.0.1:${port}/test/tmp/${tmpFileName}`;

    await page.goto(url);

    await page.waitForFunction(() => {
      return typeof window.SmarkForm !== 'undefined';
    }, { timeout: 5000 });

    // Wait for the root form (and the entire component tree) to finish
    // rendering, including all nested sub-forms.  The `rendered` promise
    // resolves after the form's `render()` completes AND its onRendered
    // tasks run (which include importing the `value` constructor option).
    // After this point the form should already contain the demoValue data
    // — no explicit re-import should be needed.
    await page.evaluate(async () => {
      await myForm.rendered;
    });

    // Export the form and compare against demoValue.
    const exported = await page.evaluate(async () => {
      return await myForm.export();
    });

    expect(
      normalizeForLooseComparison(exported),
      `demoValue round-trip failed for ${example.id}`
    ).toEqual(normalizeForLooseComparison(example.demoValue));

    // No page errors expected
    // // Debug:
    // if (pageErrors.length > 0) {
    //   console.log('Page errors:', pageErrors);
    // }
    expect(
      pageErrors,
      `Unexpected page error(s) in demoValue test for ${example.id}`
    ).toHaveLength(0);

    // Clean up
    try {
      fs.unlinkSync(tmpFilePath);
    } catch (e) {
      // Ignore cleanup errors
    }
  });
}
