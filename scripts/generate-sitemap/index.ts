/**
 * Writes public/sitemap.xml. Runs in `prebuild`, like the feeds, and reads no environment: the file is
 * committed, and CI fails when it does not match data/blog.
 */
import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import * as z from 'zod/mini';
import { describeIssues } from '../../src/types/schemas.ts';
import { postFrontmatterSchema } from '../../src/types/upstream.ts';
import { readPublishDate } from '../check-frontmatter/lib.ts';
import { LOCALES, renderSitemap, type SitemapPost } from './lib.ts';

const BLOG_DIR = 'data/blog';
const LEGAL_DIR = 'data/legal';
const OUT_FILE = 'public/sitemap.xml';

const sitemapPostSchema = z.extend(postFrontmatterSchema, {
    slug: z.string(),
    locale: z.enum(LOCALES),
    updated: z.optional(z.string()),
});

const mdxFiles = (dir: string): string[] =>
    fs
        .readdirSync(dir, { recursive: true })
        .map(String)
        .filter((file) => file.endsWith('.mdx'))
        // By folder and then by language: the order on disk is not the same everywhere.
        .sort((a, b) => path.dirname(a).localeCompare(path.dirname(b), 'en') || a.localeCompare(b, 'en'));

const readPost = (file: string): SitemapPost => {
    const { data, content } = matter(fs.readFileSync(path.join(BLOG_DIR, file), 'utf8'));
    const parsed = sitemapPostSchema.safeParse(data);
    if (!parsed.success) throw new Error(`Invalid frontmatter in ${file}: ${describeIssues(parsed.error.issues)}`);

    const { locale, category, slug, updated } = parsed.data;
    const published = readPublishDate(content);
    return { locale, category, slug, lastmod: updated ?? (published && `${published}T00:00:00+00:00`) };
};

// Asking for a page to be indexed while the page says `noindex` is a contradiction Google reports.
const isIndexable = (file: string): boolean =>
    matter(fs.readFileSync(path.join(LEGAL_DIR, file), 'utf8')).data['noindex'] !== true;

const posts = mdxFiles(BLOG_DIR).map(readPost);
if (posts.length === 0) throw new Error(`No posts found in ${BLOG_DIR}`);
const legalSlugs = mdxFiles(LEGAL_DIR)
    .filter(isIndexable)
    .map((file) => file.replace('.mdx', ''));

fs.writeFileSync(OUT_FILE, renderSitemap(posts, legalSlugs));
console.log(`[sitemap] ${posts.length} posts`);
