import type React from 'react';
import { Fragment as DevFragment, jsxDEV } from 'react/jsx-dev-runtime';
import { Fragment, jsx, jsxs } from 'react/jsx-runtime';
import { readPrecompiled } from '@/helpers/mdxPrecompiled';

type Content = React.ComponentType<{ components?: object }>;

/**
 * Compiled documents, by their source.
 *
 * Compiling is most of a render: about 0.4 s of CPU for a post with Code Hike, against tens of
 * milliseconds for the rest. Amplify keeps no page cache on its servers, so every request that misses
 * the CDN rendered the page from scratch and compiled it again. The build leaves the documents compiled
 * (`scripts/compile-mdx.ts`), and a server process compiles once any other.
 *
 * The keys are the documents of the repository, so the map stops growing at their number.
 */
const compiled = new Map<string, Promise<Content>>();

/**
 * What `MDXRemote` from `next-mdx-remote/rsc` does, keeping the result. The compiled code is a function
 * body that receives the JSX runtime and the frontmatter, and returns the module.
 */
const compile = async (source: string): Promise<Content> => {
    const compiledSource =
        readPrecompiled(source) ?? (await (await import('@/helpers/mdxSerialize')).serializeMdx(source));
    const jsxRuntime =
        process.env.NODE_ENV === 'production' ? { Fragment, jsx, jsxs } : { Fragment: DevFragment, jsxDEV };
    const hydrate = Reflect.construct(Function, ['opts', 'frontmatter', compiledSource]) as (
        opts: object,
        frontmatter: object,
    ) => { default: Content };
    return hydrate(jsxRuntime, {}).default;
};

export const compileMdx = (source: string): Promise<Content> => {
    let content = compiled.get(source);
    if (!content) {
        content = compile(source);
        // A failed compile is not kept: the next request tries again.
        content.catch(() => compiled.delete(source));
        compiled.set(source, content);
    }
    return content;
};
