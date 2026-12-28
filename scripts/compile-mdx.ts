// Compile every MDX document before the build (npm prebuild), for the server to read the result.
//
// Amplify keeps the pages of the build out of the server, so whatever misses the CDN is rendered again.
// Compiling was most of it: about a second of CPU for the first post of each server process.
//
// A document that is not here is compiled when it is asked for, as before. That happens to the home when the
// month changes, because its text counts the months of experience, until the next deploy.
import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { locales } from '../src/constants/site.ts';
import { fillHome } from '../src/helpers/homeText.ts';
import { PRECOMPILED_PATH, precompiledName } from '../src/helpers/mdxPrecompiled.ts';
import { serializeMdx } from '../src/helpers/mdxSerialize.ts';

// The compiler picks its JSX runtime by this, when it is called.
Object.assign(process.env, { NODE_ENV: 'production' });

const mdxFiles = (dir: string): string[] =>
    fs
        .readdirSync(dir, { recursive: true })
        .map(String)
        .filter((file) => file.endsWith('.mdx'))
        .map((file) => path.join(dir, file));

const read = (file: string) => fs.readFileSync(file, 'utf8');

const sources = [
    ...[...mdxFiles('data/blog'), ...mdxFiles('data/legal')].map((file) => matter(read(file)).content),
    ...locales.flatMap((lang) =>
        ['desktop', 'mobile'].map((layout) => fillHome(read(`data/home/${layout}.${lang}.mdx`), lang)),
    ),
];

fs.rmSync(PRECOMPILED_PATH, { recursive: true, force: true });
fs.mkdirSync(PRECOMPILED_PATH, { recursive: true });
for (const source of sources) {
    fs.writeFileSync(path.join(PRECOMPILED_PATH, precompiledName(source)), await serializeMdx(source));
}

console.log(`✅ ${sources.length} MDX documents compiled`);
