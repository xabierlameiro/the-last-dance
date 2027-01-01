/** @jest-environment node */
import { CACHE } from '@/helpers/http';
import { readAnalytics, readPostViews } from '@/services/analytics';
import { readLatestDeployment, readRepositoryStats } from '@/services/github';
import { readHeating } from '@/services/heating';
import { countIndexedPages } from '@/services/indexedPages';
import { readNews } from '@/services/news';
import { readWeather } from '@/services/weather';
import { CITIES, WIDGET_TIMEOUT_MS } from '@/services/widgets';
import { readXrpPrice } from '@/services/xrp';
import { GET } from '../../app/api/widgets/route';
import { ask, cacheOf } from '../../__test__/apiRequest';
import { widgetsSchema } from '../../types/schemas';

jest.mock('@/services/analytics', () => ({
    ...jest.requireActual('@/services/analytics'),
    readAnalytics: jest.fn(),
    readPostViews: jest.fn(),
}));
jest.mock('@/services/heating', () => ({ ...jest.requireActual('@/services/heating'), readHeating: jest.fn() }));
jest.mock('@/services/github');
jest.mock('@/services/indexedPages');
jest.mock('@/services/news');
jest.mock('@/services/weather');
jest.mock('@/services/xrp');

const DEPLOYMENT = {
    status: 'READY' as const,
    environment: 'production' as const,
    createdAt: '',
    buildingAt: '',
    ready: '',
    username: 'someone',
};
const XRP = { price: 2.1, todaySummary: 'Up', todayPercentage: '+1.00%' };
const STARS = { stars: 42, forks: 7, watchers: 3, issues: 5, pushedAt: '2026-09-19T08:00:00Z' };
const TOTALS = { pageViews: 120, newUsers: 45 };
const POSTS = { '/blog/react/hooks': 7 };
const HOUSE = { outsideTemp: 11, zoneMeasuredTemp: 21 };
const WEATHER = CITIES.map((city) => ({
    city,
    name: null,
    precipitation: null,
    humidity: null,
    windSpeed: null,
    grades: null,
}));
const NEWS = CITIES.map((city) => ({ city, news: [] }));

const ALL = {
    deployment: DEPLOYMENT,
    xrp: XRP,
    indexedPages: { num: 78 },
    analytics: TOTALS,
    postViews: POSTS,
    heating: HOUSE,
    githubStars: STARS,
    weather: WEATHER,
    news: NEWS,
};

describe('/api/widgets', () => {
    const originalEnv = { ...process.env };
    const log = jest.spyOn(console, 'error');

    beforeEach(() => {
        log.mockReset().mockImplementation(() => undefined);
        process.env.NEXT_PUBLIC_ENV = 'production';
        process.env.HEATING_CREDENTIALS = '{}';
        process.env.ANALYTICS_CLIENT_EMAIL = 'test@example.com';
        process.env.ANALYTICS_PRIVATE_KEY = 'key';
        process.env.ANALYTICS_PROJECT_ID = 'project';
        jest.mocked(readLatestDeployment).mockResolvedValue(DEPLOYMENT);
        jest.mocked(readXrpPrice).mockResolvedValue(XRP);
        jest.mocked(countIndexedPages).mockResolvedValue(78);
        jest.mocked(readAnalytics).mockResolvedValue(TOTALS);
        jest.mocked(readPostViews).mockResolvedValue(POSTS);
        jest.mocked(readHeating).mockResolvedValue(HOUSE);
        jest.mocked(readRepositoryStats).mockResolvedValue(STARS);
        jest.mocked(readWeather).mockResolvedValue(WEATHER);
        jest.mocked(readNews).mockResolvedValue(NEWS);
    });

    afterEach(() => {
        jest.useRealTimers();
        process.env = { ...originalEnv };
    });

    it('answers the data of every widget, as the browser checks it', async () => {
        const res = await ask(GET);
        const body = await res.json();

        expect(res.status).toBe(200);
        expect(body).toEqual(ALL);
        expect(widgetsSchema.safeParse(body).success).toBe(true);
        expect(cacheOf(res)).toBe(CACHE.widgets);
    });

    it('answers null for the widget that fails, keeps the others and says nothing of the reason', async () => {
        jest.mocked(readXrpPrice).mockRejectedValue(new Error('secret detail'));

        const res = await ask(GET);

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ ...ALL, xrp: null });
        expect(cacheOf(res)).toBe(CACHE.partial);
        expect(log).toHaveBeenCalledWith('Widget:', 'xrp', expect.any(Error));
    });

    it('does not wait for a widget longer than its time', async () => {
        jest.useFakeTimers();
        jest.mocked(readAnalytics).mockReturnValue(new Promise(() => undefined));

        const answer = ask(GET);
        await jest.advanceTimersByTimeAsync(WIDGET_TIMEOUT_MS);
        const res = await answer;

        expect(await res.json()).toEqual({ ...ALL, analytics: null });
        expect(cacheOf(res)).toBe(CACHE.partial);
        expect(jest.getTimerCount()).toBe(0);
    });

    it.each([
        ['deployment', ['NEXT_PUBLIC_ENV'], readLatestDeployment],
        ['heating', ['HEATING_CREDENTIALS', 'ARISTON_USER', 'ARISTON_PASSWORD'], readHeating],
    ])('leaves out %s without its variables', async (name, variables, read) => {
        for (const variable of variables) delete process.env[variable];
        jest.mocked<(...args: never[]) => unknown>(read).mockClear();

        const res = await ask(GET);

        expect(await res.json()).toEqual({ ...ALL, [name]: null });
        expect(read).not.toHaveBeenCalled();
    });

    it.each([
        ['weather', () => jest.mocked(readWeather).mockResolvedValue(WEATHER.slice(1))],
        ['news', () => jest.mocked(readNews).mockResolvedValue(NEWS.slice(1))],
    ])('asks again soon when a city is missing from the %s', async (_name, arrange) => {
        arrange();

        expect(cacheOf(await ask(GET))).toBe(CACHE.partial);
    });

    it('leaves out both counts without the Google variables', async () => {
        delete process.env.ANALYTICS_PRIVATE_KEY;

        expect(await (await ask(GET)).json()).toEqual({ ...ALL, analytics: null, postViews: null });
    });
});
