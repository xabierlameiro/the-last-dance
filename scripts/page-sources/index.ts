/**
 * Writes which file each page is written in, and what changed in them in the last 90 days, to the path
 * given. Runs in .github/workflows/build-artifacts.yml, for the monitor that reads that build.
 *
 * It needs the history. In a shallow clone the oldest commit looks like it touched every file.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { object, string } from 'zod/mini';
import { siteUrl } from '../../src/constants/site.ts';
import { pageFiles, publishedCommits, readLog } from './lib.ts';

const BLOG_DIR = 'data/blog';
const LEGAL_DIR = 'data/legal';
const since = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();

const postSchema = object({ locale: string(), category: string(), slug: string() });

const run = (command: string, args: string[]): string =>
    execFileSync(command, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const git = (...args: string[]): string => run('git', ['-c', 'core.quotePath=false', ...args]);

const mdxFiles = (dir: string): string[] =>
    fs
        .readdirSync(dir, { recursive: true })
        .map(String)
        .filter((file) => file.endsWith('.mdx'))
        .map((file) => path.posix.join(dir, file));

const [outFile] = process.argv.slice(2);
if (!outFile) throw new Error('Usage: node scripts/page-sources/index.ts <file>');
if (git('rev-parse', '--is-shallow-repository').trim() === 'true') throw new Error('The history is incomplete');

const pages = pageFiles(
    mdxFiles(BLOG_DIR).map((file) => ({ file, ...postSchema.parse(matter(fs.readFileSync(file, 'utf8')).data) })),
    mdxFiles(LEGAL_DIR).map((file) => path.basename(file, '.mdx')),
);

const missing = [
    ...[...fs.readFileSync('public/sitemap.xml', 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)]
        .map(([, url = '']) => new URL(url, siteUrl).pathname)
        .filter((page) => !pages[page]),
    ...Object.values(pages)
        .flat()
        .filter((file) => !fs.existsSync(file)),
];
if (missing.length > 0) throw new Error(`Without a source file: ${missing.join(', ')}`);

// Renames cost a read of both versions, and the monitor only asks for the names of today.
const log = git('log', `--since=${since}`, '--no-renames', '--name-only', '--format=%x00%H%x1f%cI%x1f%s');
const commits = publishedCommits(readLog(log), pages);

fs.writeFileSync(outFile, JSON.stringify({ version: 1, since, pages, commits }));
console.log(`[page-sources] ${Object.keys(pages).length} pages, ${commits.length} commits`);
