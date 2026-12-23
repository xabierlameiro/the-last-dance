// Traffic report runner (measure-real-traffic). Usage:
//   npm run traffic-report -- --from 2026-09-01 --to 2026-09-28
// Reads AI-crawler hits from the dedicated GA4 property the proxy writes to, and prints them
// next to the visitors and the AI search referrals of the site property. Runs under Node's type
// stripping.
import { BetaAnalyticsDataClient } from '@google-analytics/data';
import * as z from 'zod';
import {
    AI_REFERRAL_SOURCES,
    CRAWLER_EVENT_NAME,
    TOP_PATHS,
    formatTrafficReport,
    parseReportArgs,
    parseReportRows,
} from './lib.ts';
import type { ReportOptions } from './lib.ts';

const envSchema = z.object({
    GA_CRAWLER_PROPERTY_ID: z.string().regex(/^\d+$/, 'numeric GA4 property id of the crawler property'),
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

const countCrawlerHitsBy = async (dimension: 'customEvent:bot' | 'customEvent:path', limit?: number) => {
    const [response] = await client.runReport({
        property: `properties/${env.data.GA_CRAWLER_PROPERTY_ID}`,
        dateRanges: [{ startDate: options.from, endDate: options.to }],
        dimensions: [{ name: dimension }],
        metrics: [{ name: 'eventCount' }],
        dimensionFilter: { filter: { fieldName: 'eventName', stringFilter: { value: CRAWLER_EVENT_NAME } } },
        orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }],
        limit,
    });
    return parseReportRows(response);
};

// The property of the site, which gtag writes to after consent. The same as src/pages/api/analytics.ts.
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

const [visitors, referrals, byBot, byPath] = await Promise.all([
    countVisitors(),
    countAiReferrals(),
    countCrawlerHitsBy('customEvent:bot'),
    countCrawlerHitsBy('customEvent:path', TOP_PATHS),
]);

console.log(formatTrafficReport(options, { visitors, referrals, byBot, byPath }));
