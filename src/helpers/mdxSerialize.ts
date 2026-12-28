import { serialize } from 'next-mdx-remote/serialize';
import { mdxOptions } from './mdx.ts';

/** The compiler apart from its cache: the server only loads it, highlighter included, when it has to compile. */
export const serializeMdx = async (source: string): Promise<string> =>
    (await serialize(source, mdxOptions, true)).compiledSource;
