/**
 * JSDoc plugin: strip TypeScript with Babel before JSDoc parses a file.
 *
 * Replaces `jsdoc-babel`, unmaintained since 2020, which calls `babel.transform()` synchronously.
 * Babel 8 made `transform()` callback-only and throws on a synchronous call, so `npm run jsdoc`
 * failed on the first file. `transformSync()` is the same transform. `retainLines` keeps every
 * doclet on its source line, which is what jsdoc-babel's own line-number bookkeeping was for.
 *
 * Options come from the `babel` key of jsdoc.json; `extensions` selects the files to transform.
 * `parserOpts.plugins: ["jsx"]` sits there because Babel 8's preset-typescript no longer turns on
 * JSX parsing for .tsx files by itself.
 */
/* global env -- JSDoc exposes its parsed config as the global `env`. */
const { transformSync } = require('@babel/core');

exports.handlers = {
    beforeParse(event) {
        const { extensions = ['js'], ...options } = env.conf.babel ?? {};
        if (!extensions.includes(event.filename.split('.').pop())) return;

        const result = transformSync(event.source, { ...options, filename: event.filename, retainLines: true });
        if (result?.code != null) event.source = result.code;
    },
};
