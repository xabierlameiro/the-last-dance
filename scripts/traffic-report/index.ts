// Traffic report runner (measure-real-traffic). Usage:
//   npm run traffic-report -- --from 2026-09-01 --to 2026-09-28
// Counts the AI crawlers in the access log of Amplify, and prints them next to the visitors and the
// AI search referrals of the GA4 property of the site. It needs the AWS CLI with a session in the
// account. Runs under Node's type stripping.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { BetaAnalyticsDataClient } from '@google-analytics/data';
import * as z from 'zod';
import {
    AI_REFERRAL_SOURCES,
    countCrawlers,
    formatTrafficReport,
    logRange,
    parseReportArgs,
    parseReportRows,
} from './lib.ts';
import type { ReportOptions } from './lib.ts';

const envSchema = z.object({
    ANALYTICS_CLIENT_EMAIL: z.string().min(1),
    ANALYTICS_PRIVATE_KEY: z.string().min(1),
    ANALYTICS_PROJECT_ID: z.string().min(1),
});

const env = envSchema.safeParse(process.env);
if (!env.success) {
    const missing = env.error.issues.map((issue) => issue.path.join('.')).join(', ');
    console.error(`[traffic-report] missing or invalid environment: ${missing}`);
    process.exit(1);
}

const readOptions = (): ReportOptions => {
    try {
        return parseReportArgs(process.argv.slice(2));
    } catch (error) {
        console.error(`[traffic-report] ${error instanceof Error ? error.message : String(error)}`);
        process.exit(1);
    }
};

const options = readOptions();

const client = new BetaAnalyticsDataClient({
    credentials: {
        client_email: env.data.ANALYTICS_CLIENT_EMAIL,
        private_key: env.data.ANALYTICS_PRIVATE_KEY.replace(/\\n/g, '\n'),
    },
    projectId: env.data.ANALYTICS_PROJECT_ID,
});

const ACCESS_LOG = '/aws/amplifygen3/the-last-dance/production/access-logs';

const readAccessLog = async (): Promise<string[]> => {
    const { start, end } = logRange(options);
    const { stdout } = await promisify(execFile)(
        'aws',
        [
            ...['logs', 'filter-log-events', '--region', 'eu-west-1', '--log-group-name', ACCESS_LOG],
            ...['--start-time', String(start), '--end-time', String(end)],
            ...['--query', 'events[].message', '--output', 'json'],
        ],
        { maxBuffer: 1024 ** 3 },
    );
    return z.array(z.string()).parse(JSON.parse(stdout));
};

// The property of the site, which gtag writes to after consent. The same as src/services/analytics.ts.
const SITE_PROPERTY = 'properties/348472560';

const countVisitors = async () => {
    const [response] = await client.runReport({
        property: SITE_PROPERTY,
        dateRanges: [{ startDate: options.from, endDate: options.to }],
        metrics: [{ name: 'activeUsers' }],
    });
    return Number(response.rows?.[0]?.metricValues?.[0]?.value ?? 0);
};

const countAiReferrals = async () => {
    const [response] = await client.runReport({
        property: SITE_PROPERTY,
        dateRanges: [{ startDate: options.from, endDate: options.to }],
        dimensions: [{ name: 'sessionSource' }],
        metrics: [{ name: 'sessions' }],
        dimensionFilter: { filter: { fieldName: 'sessionSource', inListFilter: { values: AI_REFERRAL_SOURCES } } },
        orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
    });
    return parseReportRows(response);
};

const [visitors, referrals, accessLog] = await Promise.all([countVisitors(), countAiReferrals(), readAccessLog()]);

console.log(formatTrafficReport(options, { visitors, referrals, ...countCrawlers(accessLog) }));
