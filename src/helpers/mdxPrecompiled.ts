import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';

/** Written by `scripts/compile-mdx.ts` before the build. Not in the repository. */
export const PRECOMPILED_PATH = path.join(process.cwd(), 'data/compiled');

export const precompiledName = (source: string): string => `${createHash('sha256').update(source).digest('hex')}.txt`;

/** The code of a document that the build compiled, if it did and the document is still the same. */
export const readPrecompiled = (source: string): string | undefined => {
    // `next dev` needs the other JSX runtime, and has to follow the changes of the compiler.
    if (process.env.NODE_ENV !== 'production') return undefined;
    try {
        return fs.readFileSync(path.join(PRECOMPILED_PATH, precompiledName(source)), 'utf8');
    } catch {
        return undefined;
    }
};
