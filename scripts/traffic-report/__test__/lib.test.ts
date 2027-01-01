import { countCrawlers, formatTrafficReport, logRange, parseReportArgs, parseReportRows } from '../lib';

const request = (userAgent: string | null, path: string) =>
    JSON.stringify({ user_agent: userAgent, path, status_code: 200 });
const GPTBOT = 'Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)';

describe('countCrawlers', () => {
    it('counts the crawlers by name and by path, the most frequent first', () => {
        const log = [
            request('CCBot/2.0 (https://commoncrawl.org/faq/)', '/es'),
            request(GPTBOT, '/llms.txt'),
            request(GPTBOT, '/es'),
        ];
        expect(countCrawlers(log)).toEqual({
            byBot: [
                { key: 'GPTBot', count: 2 },
                { key: 'CCBot', count: 1 },
            ],
            byPath: [
                { key: '/es', count: 2 },
                { key: '/llms.txt', count: 1 },
            ],
        });
    });

    it('finds a crawler in any casing', () => {
        expect(countCrawlers([request('Meta-ExternalAgent/1.1', '/')]).byBot).toEqual([
            { key: 'meta-externalagent', count: 1 },
        ]);
    });

    it('leaves out browsers, search engines and requests without a user agent', () => {
        const log = [
            request('Mozilla/5.0 Chrome/140.0.0.0 Safari/537.36', '/'),
            request('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', '/'),
            request(null, '/'),
        ];
        expect(countCrawlers(log)).toEqual({ byBot: [], byPath: [] });
    });

    it.each(['/_next/static/chunks/main.js', '/api/news', '/posts/cover.png', '/favicon.ico'])(
        'leaves out %s, which is not content',
        (path) => {
            expect(countCrawlers([request(GPTBOT, path)]).byBot).toEqual([]);
        },
    );

    it('keeps the ten paths with more requests', () => {
        const log = Array.from({ length: 12 }, (_, index) => request(GPTBOT, `/post-${index}`));
        expect(countCrawlers(log).byPath).toHaveLength(10);
    });

    it('fails when the log changes its shape', () => {
        expect(() => countCrawlers(['{"user_agent":"GPTBot"}'])).toThrow();
    });
});

describe('logRange', () => {
    it('takes both days whole', () => {
        const { start, end } = logRange({ from: '2026-12-28', to: '2026-12-28' });
        expect(new Date(start).toISOString()).toBe('2026-12-28T00:00:00.000Z');
        expect(new Date(end).toISOString()).toBe('2026-12-28T23:59:59.999Z');
    });
});

describe('parseReportArgs', () => {
    it('reads the date range', () => {
        expect(parseReportArgs(['--from', '2026-09-01', '--to', '2026-09-28'])).toEqual({
            from: '2026-09-01',
            to: '2026-09-28',
        });
    });

    it('rejects missing or malformed dates with the usage line', () => {
        expect(() => parseReportArgs(['--from', '2026-09-01'])).toThrow(/usage: npm run traffic-report/);
        expect(() => parseReportArgs(['--from', '01/09/2026', '--to', '2026-09-28'])).toThrow(/usage/);
    });

    it('rejects a range that ends before it starts', () => {
        expect(() => parseReportArgs(['--from', '2026-09-28', '--to', '2026-09-01'])).toThrow(/is after/);
    });
});

describe('parseReportRows', () => {
    it('turns GA4 rows into counts', () => {
        const response = {
            rows: [
                { dimensionValues: [{ value: 'GPTBot' }], metricValues: [{ value: '120' }] },
                { dimensionValues: [{ value: 'ClaudeBot' }], metricValues: [{ value: '45' }] },
            ],
        };
        expect(parseReportRows(response)).toEqual([
            { key: 'GPTBot', count: 120 },
            { key: 'ClaudeBot', count: 45 },
        ]);
    });

    it('treats a response without rows as an empty result', () => {
        expect(parseReportRows({})).toEqual([]);
        expect(parseReportRows({ rows: null })).toEqual([]);
    });

    it('rejects a response of the wrong shape', () => {
        expect(() => parseReportRows({ rows: [{ dimensionValues: [] }] })).toThrow();
    });
});

describe('formatTrafficReport', () => {
    const options = { from: '2026-09-01', to: '2026-09-28' };

    it('prints humans, referrals, crawler totals and top paths', () => {
        const report = formatTrafficReport(options, {
            visitors: 412,
            referrals: [{ key: 'chatgpt.com', count: 3 }],
            byBot: [
                { key: 'GPTBot', count: 120 },
                { key: 'ClaudeBot', count: 45 },
            ],
            byPath: [{ key: '/llms.txt', count: 80 }],
        });

        expect(report).toContain('# Traffic report 2026-09-01 → 2026-09-28');
        expect(report).toContain('- Visitors: 412');
        expect(report).toContain('| chatgpt.com | 3 |');
        expect(report).toContain('— 165 requests');
        expect(report).toContain('| GPTBot | 120 |');
        expect(report).toContain('| /llms.txt | 80 |');
    });

    it('says what is missing instead of printing empty tables', () => {
        const report = formatTrafficReport(options, { visitors: 0, referrals: [], byBot: [], byPath: [] });

        expect(report).toContain('| no visits from AI search | 0 |');
        expect(report).toContain('no crawler hits recorded');
        expect(report).toContain('— 0 requests');
    });
});
