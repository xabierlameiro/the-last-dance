import 'server-only';
import { BetaAnalyticsDataClient } from '@google-analytics/data';
import type { AnalyticsData } from '../types/api';

const PROPERTY = 'properties/348472560';
/** Since the property started collecting, so the counters are totals of all time. */
const SINCE = '2023-01-01';

type Credentials = { email: string; key: string; projectId: string };

export const analyticsCredentials = (): Credentials | undefined => {
    const { ANALYTICS_CLIENT_EMAIL: email, ANALYTICS_PRIVATE_KEY: key, ANALYTICS_PROJECT_ID: projectId } = process.env;
    return email && key && projectId ? { email, key, projectId } : undefined;
};

let client: BetaAnalyticsDataClient | undefined;

/** One per process: each client opens a connection and asks Google for a token of its own. */
const getClient = ({ email, key, projectId }: Credentials) =>
    (client ??= new BetaAnalyticsDataClient({
        credentials: { client_email: email, private_key: key.replace(/\\n/g, '\n') },
        projectId,
    }));

/** Google sends every metric as text, and nothing when there is no value. */
const toCount = (value: string | null | undefined): number => {
    const count = Number(value);
    return Number.isFinite(count) ? count : 0;
};

/** @param slug - The path of a page, or nothing for the whole site. */
export const readAnalytics = async (credentials: Credentials, slug?: string): Promise<AnalyticsData> => {
    const [report] = await getClient(credentials).runReport({
        property: PROPERTY,
        dateRanges: [{ startDate: SINCE, endDate: 'today' }],
        metrics: [{ name: 'screenPageViews' }, { name: 'newUsers' }],
        ...(slug && {
            dimensionFilter: {
                filter: { fieldName: 'pagePath', stringFilter: { matchType: 'EXACT' as const, value: slug } },
            },
        }),
    });
    const [row] = report.rows ?? [];

    // A page that nobody has visited has no row. The whole site always has one.
    if (!row && !slug) throw new Error('Google Analytics gave no totals');

    const [pageViews, newUsers] = row?.metricValues ?? [];
    return { pageViews: toCount(pageViews?.value), newUsers: toCount(newUsers?.value) };
};
