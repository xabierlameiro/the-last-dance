import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { isSafeSlug } from './slug';

const LEGAL_PATH = path.join(process.cwd(), 'data/legal');

export const legalSlugs = (): string[] =>
    fs
        .readdirSync(LEGAL_PATH)
        .filter((file) => file.endsWith('.mdx'))
        .map((file) => path.basename(file, '.mdx'));

/** @returns The document and its metadata, or null when there is no such document. */
export const readLegalDoc = (slug: string) => {
    if (!isSafeSlug(slug) || !legalSlugs().includes(slug)) return null;

    const { content, data } = matter(fs.readFileSync(path.join(LEGAL_PATH, `${slug}.mdx`), 'utf8'));
    return { content, meta: { ...data, title: String(data['title']), url: `/legal/${slug}` } };
};
