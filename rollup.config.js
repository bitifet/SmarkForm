import { babel } from '@rollup/plugin-babel';
import * as babelCore from '@babel/core';
import cleanup from 'rollup-plugin-cleanup';
import terser from '@rollup/plugin-terser';
import del from 'rollup-plugin-del'
import copy from 'rollup-plugin-copy'
import { readFileSync, promises as fs } from 'fs';
import path from 'path';

///import pkg from './package.json' assert { type: 'json' };
///-> Importing JSON modules is an experimental feature and might change at any time
const pkg = JSON.parse(readFileSync('./package.json'));

const delTargets = [
    "dist/*",
    "docs/resources/dist",
    "docs/_data/package.json",
];

const copyTargets = [
    { src: "package.json", dest: "docs/_data/" },
    { src: "dist/*", dest: "docs/resources/dist" },
];



const watch_package_json = ()=>({
    name: 'watch_package_json',
    buildStart() {
        this.addWatchFile('./package.json');
    },
});

// Rollup 5's hook filters skip virtual ("\0"-prefixed) module IDs, so
// @rollup/plugin-babel's own filter-based resolveId/load hooks no longer serve
// the `\0rollupPluginBabelHelpers.js` module it emits with `babelHelpers:'bundled'`.
// Providing the same helper module through filter-less hooks keeps the bundle
// self-contained instead of leaving an unresolved external dependency.
const babelBundledHelpers = ()=>{
    const HELPERS = '\0rollupPluginBabelHelpers.js';
    return {
        name: 'babel_bundled_helpers',
        resolveId(id) {
            return id === HELPERS ? id : null;
        },
        load(id) {
            return id === HELPERS ? babelCore.buildExternalHelpers(null, 'module') : null;
        },
    };
};


const computed_plugin = ()=>({
    name: 'computed_plugin',
    async writeBundle() {
        const filePath = path.resolve('dist', 'SmarkForm.esm.js');
        try {
            const stats = await fs.stat(filePath);
            const bundleSizeKB = Math.round(stats.size / 1024);
            const lastUpdated = (new Date()).toDateString();

            const fileContents = JSON.stringify({
                bundleSizeKB,
                lastUpdated,
            });

            // Write the file size to another file
            const outputFilePath = path.resolve('docs/_data', 'computed.json');
            await fs.writeFile(outputFilePath, fileContents);

        } catch (error) {
            console.error(`compute_plugin: Error generating computed data: ${error.message}`);
        }
    },
});




export default [
    // ESM build — modern browsers only (esmodules target)
    {
        input: 'src/main.js',
        output: {
            file: pkg.browser,
            format: 'es',
            compact: true,
            sourcemap: true,
        },
        plugins: [
            del({
                targets: delTargets,
                runSync: true,
            }),
            babel({
                babelHelpers: 'bundled',
                presets: [
                    ['@babel/preset-env', {
                        targets: { esmodules: true },
                    }],
                ],
                plugins: [
                    ["@babel/plugin-proposal-decorators", { "version": "2023-11" }]
                ]
            }),
            babelBundledHelpers(),
            cleanup(),
            terser(),
            watch_package_json(),
            computed_plugin(),
            copy({
                targets: copyTargets,
                copySync: true,
                hook: 'writeBundle',
            }),
        ]
    },
    // UMD build — broad browser support (uses browserslist from package.json)
    {
        input: 'src/main.js',
        output: {
            name: 'SmarkForm',
            file: pkg.umd,
            format: 'umd',
            compact: true,
            sourcemap: true,
        },
        plugins: [
            babel({
                babelHelpers: 'bundled',
                presets: [
                    ['@babel/preset-env', {
                        // uses browserslist from package.json: "> 0.25%, not dead"
                    }],
                ],
                plugins: [
                    ["@babel/plugin-proposal-decorators", { "version": "2023-11" }]
                ]
            }),
            babelBundledHelpers(),
            cleanup(),
            terser(),
            watch_package_json(),
            copy({
                targets: copyTargets,
                copySync: true,
                hook: 'writeBundle',
            }),
        ]
    },
];
