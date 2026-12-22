import { remarkPlugins } from '../../mdx.plugins.ts';

/**
 * What next-mdx-remote compiles the posts, the legal pages and the home with. The plugins are the ones of
 * `next.config.ts`, so both pipelines read a document in the same way.
 *
 * MDX content is first-party (authored in this repo), so JS expressions are trusted.
 * next-mdx-remote v6 blocks them by default, which breaks Code Hike's compiled output; JS is
 * re-enabled while the guard against dangerous globals (eval/Function/require/...) stays on.
 */
export const mdxOptions = {
    blockJS: false,
    blockDangerousJS: true,
    mdxOptions: {
        // next-mdx-remote compiles a fragment: `CH` arrives via the components prop, not an import.
        remarkPlugins: remarkPlugins({ autoImport: false }),
        useDynamicImport: true,
    },
};
