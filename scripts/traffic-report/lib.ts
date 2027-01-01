// Pure half of the traffic report (measure-real-traffic): argument parsing, GA4 row validation, the
// count of the access log and the markdown output. index.ts does the I/O. Runs under Node's type stripping — relative imports
// carry explicit `.ts` extensions and tsconfig paths are unavailable.
import * as z from 'zod';
import { AI_CRAWLERS } from '../../src/constants/aiCrawlers.ts';

export const TOP_PATHS = 10;

export type ReportOptions = { from: string; to: string };

export type CountRow = { key: string; count: number };

/** Where visits from AI search come from: the `sessionSource` GA4 gives them. */
export const AI_REFERRAL_SOURCES = [
    'chatgpt.com',
    'perplexity.ai',
    'claude.ai',
    'gemini.google.com',
    'copilot.microsoft.com',
];

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'expected YYYY-MM-DD');

const readFlag = (argv: string[], name: string): string | undefined => {
    const index = argv.indexOf(`--${name}`);
    return index === -1 ? undefined : argv[index + 1];
};

export const parseReportArgs = (argv: string[]): ReportOptions => {
    const from = isoDate.safeParse(readFlag(argv, 'from'));
    const to = isoDate.safeParse(readFlag(argv, 'to'));
    if (!from.success || !to.success) {
        throw new Error('usage: npm run traffic-report -- --from YYYY-MM-DD --to YYYY-MM-DD');
    }
    if (from.data > to.data) throw new Error(`--from ${from.data} is after --to ${to.data}`);
    return { from: from.data, to: to.data };
};

const reportRowsSchema = z.object({
    rows: z
        .array(
            z.object({
                dimensionValues: z.array(z.object({ value: z.string() })).min(1),
                metricValues: z.array(z.object({ value: z.string() })).min(1),
            }),
        )
        .nullish(),
});

/**
 * @description Validate a GA4 `runReport` response with one dimension and one metric. GA4 omits
 * `rows` entirely when nothing matched, which is a valid empty result, not an error.
 */
export const parseReportRows = (response: unknown): CountRow[] => {
    const parsed = reportRowsSchema.parse(response);
    return (parsed.rows ?? []).map((row) => ({
        key: row.dimensionValues[0]!.value,
        count: Number(row.metricValues[0]!.value),
    }));
};

const accessSchema = z.object({ user_agent: z.string().nullish(), path: z.string() });

/** The pages and the text files that crawlers read: robots.txt, llms.txt, the sitemap and the feeds. */
const CONTENT = /^\/(?!(?:api|_next)\/)[^.]*(?:\.(?:txt|xml))?$/u;

const findCrawler = (userAgent: string) => {
    // Operators are not consistent about the casing.
    const normalized = userAgent.toLowerCase();
    return AI_CRAWLERS.find(({ token }) => normalized.includes(token.toLowerCase()))?.token;
};

const countBy = (keys: string[]): CountRow[] => {
    const counts = new Map<string, number>();
    for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
    return [...counts].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count);
};

/** Counts the AI crawlers in the access log of Amplify, which has one JSON object per request. */
export const countCrawlers = (lines: string[]): { byBot: CountRow[]; byPath: CountRow[] } => {
    const hits = lines.flatMap((line) => {
        const { user_agent: userAgent, path } = accessSchema.parse(JSON.parse(line));
        const bot = findCrawler(userAgent ?? '');
        return bot && CONTENT.test(path) ? [{ bot, path }] : [];
    });
    return {
        byBot: countBy(hits.map(({ bot }) => bot)),
        byPath: countBy(hits.map(({ path }) => path)).slice(0, TOP_PATHS),
    };
};

const DAY = 24 * 60 * 60 * 1000;

/** The days of the report in UTC, both included, as CloudWatch takes them. */
export const logRange = ({ from, to }: ReportOptions) => ({ start: Date.parse(from), end: Date.parse(to) + DAY - 1 });

const table = (heading: string, rows: CountRow[], emptyNote: string): string[] => {
    if (rows.length === 0) return [`| ${heading} | Count |`, '| --- | ---: |', `| ${emptyNote} | 0 |`];
    return [`| ${heading} | Count |`, '| --- | ---: |', ...rows.map((row) => `| ${row.key} | ${row.count} |`)];
};

export type ReportData = { visitors: number; referrals: CountRow[]; byBot: CountRow[]; byPath: CountRow[] };

export const formatTrafficReport = (
    options: ReportOptions,
    { visitors, referrals, byBot, byPath }: ReportData,
): string => {
    const totalCrawlerHits = byBot.reduce((sum, row) => sum + row.count, 0);

    return [
        `# Traffic report ${options.from} → ${options.to}`,
        '',
        '## Humans (GA4, visits that accepted cookies)',
        '',
        `- Visitors: ${visitors}`,
        '',
        ...table('AI referral source', referrals, 'no visits from AI search'),
        '',
        `## AI crawlers (access log) — ${totalCrawlerHits} requests`,
        '',
        ...table('Bot', byBot, 'no crawler hits recorded'),
        '',
        `### Top ${TOP_PATHS} crawled paths`,
        '',
        ...table('Path', byPath, 'no crawler hits recorded'),
        '',
        '> Crawler counts cover declared user agents only, and the days that the access log still keeps.',
    ].join('\n');
};
