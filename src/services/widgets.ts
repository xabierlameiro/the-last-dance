import 'server-only';
import { FETCH_TIMEOUT_MS } from '@/helpers/http';
import { analyticsCredentials, readAnalytics, readPostViews } from './analytics';
import { readLatestDeployment, readRepositoryStats } from './github';
import { heatingCredentials, readHeating } from './heating';
import { countIndexedPages } from './indexedPages';
import { readNews } from './news';
import { readWeather } from './weather';
import { readXrpPrice } from './xrp';
import { deploymentEnvironmentSchema } from '../types/schemas';
import type { WidgetsData } from '../types/api';

/** As the panel of the clock shows them, in this order. */
export const CITIES = ['limerick+ireland', 'moraña+galicia', 'vilagarcía+galicia'];

/**
 * The slowest widget holds the answer of all, and the Google clients have no timeout of their own. Room for two
 * calls in a row at their limit, which is what the weather, the heating and the deployment make.
 */
export const WIDGET_TIMEOUT_MS = 2 * FETCH_TIMEOUT_MS + 1_000;

const readDeployment = () => {
    const environment = deploymentEnvironmentSchema.safeParse(process.env.NEXT_PUBLIC_ENV);
    if (!environment.success) throw new Error('NEXT_PUBLIC_ENV has to be production or preview');
    return readLatestDeployment(environment.data);
};

const googleCredentials = () => {
    const credentials = analyticsCredentials();
    if (!credentials) {
        throw new Error('Missing ANALYTICS_CLIENT_EMAIL, ANALYTICS_PRIVATE_KEY or ANALYTICS_PROJECT_ID');
    }
    return credentials;
};

const readHouse = () => {
    const credentials = heatingCredentials();
    if (!credentials) throw new Error('Missing HEATING_CREDENTIALS, or ARISTON_USER and ARISTON_PASSWORD');
    return readHeating(credentials);
};

/** What a widget reads, or null with the reason in the log when it fails or takes too long. */
const settle = async <Data>(name: keyof WidgetsData, read: () => Promise<Data>): Promise<Data | null> => {
    let timer: NodeJS.Timeout | undefined;
    const tooLate = new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error(`No answer in ${WIDGET_TIMEOUT_MS} ms`)), WIDGET_TIMEOUT_MS);
    });
    try {
        // The async wrapper turns a missing variable, which throws at once, into a rejection.
        return await Promise.race([(async () => read())(), tooLate]);
    } catch (error) {
        console.error('Widget:', name, error);
        return null;
    } finally {
        clearTimeout(timer);
    }
};

/**
 * The data of all the widgets. The browser used to ask for each one on its own, and those requests, arriving
 * together, started up to nine servers for one visit.
 */
export const readWidgets = async (): Promise<WidgetsData> => {
    const [deployment, xrp, indexedPages, analytics, postViews, heating, githubStars, weather, news] =
        await Promise.all([
            settle('deployment', readDeployment),
            settle('xrp', readXrpPrice),
            settle('indexedPages', async () => ({ num: await countIndexedPages() })),
            settle('analytics', () => readAnalytics(googleCredentials())),
            settle('postViews', () => readPostViews(googleCredentials())),
            settle('heating', readHouse),
            settle('githubStars', readRepositoryStats),
            settle('weather', () => readWeather(CITIES)),
            settle('news', () => readNews(CITIES)),
        ]);
    return { deployment, xrp, indexedPages, analytics, postViews, heating, githubStars, weather, news };
};

/** Whether every widget has its data, and every city too. */
export const isComplete = (widgets: WidgetsData): boolean =>
    Object.values(widgets).every((data) => data !== null) &&
    widgets.weather?.length === CITIES.length &&
    widgets.news?.length === CITIES.length;
