import fetchMock from 'jest-fetch-mock';
import { SWRConfig } from 'swr';
import { render, screen, waitFor } from '@/test';
import useAnalytics from '../useAnalytics';
import useGithubStars from '../useGithubStars';
import useHeating from '../useHeating';
import useNews from '../useNews';
import useXRP from '../useXRP';

const WIDGETS = {
    deployment: null,
    xrp: { price: 2.1, todaySummary: 'Up', todayPercentage: '+1.00%' },
    indexedPages: { num: 78 },
    analytics: { pageViews: 120, newUsers: 45 },
    postViews: { '/blog/react/hooks': 7 },
    heating: null,
    githubStars: { stars: 0, forks: 7, watchers: 3, issues: 5, pushedAt: '2026-09-19T08:00:00Z' },
    weather: null,
    news: [{ city: 'limerick+ireland', news: [{ link: 'https://a', title: 'One', published: '', description: '' }] }],
};

const stateOf = ({ error, loading }: { error: Error | undefined; loading: boolean }) => {
    if (error) return 'error';
    return loading ? 'loading' : 'ready';
};

const Bar = () => {
    const xrp = useXRP();
    const stars = useGithubStars();
    const site = useAnalytics(true);
    const heating = useHeating();
    const news = useNews('limerick+ireland');
    const missing = useNews('vigo');
    return (
        <>
            <i data-testid="xrp">{`${stateOf(xrp)} ${xrp.data?.price}`}</i>
            <i data-testid="stars">{`${stateOf(stars)} ${stars.data?.stars}`}</i>
            <i data-testid="site">{`${stateOf(site)} ${site.data.pageViews}`}</i>
            <i data-testid="heating">{`${stateOf(heating)} ${heating.data.outsideTemp}`}</i>
            <i data-testid="news">{`${stateOf(news)} ${news.data?.news[0]?.title}`}</i>
            <i data-testid="missing">{stateOf(missing)}</i>
        </>
    );
};

const show = () =>
    render(
        <SWRConfig value={{ provider: () => new Map(), shouldRetryOnError: false }}>
            <Bar />
        </SWRConfig>
    );

describe('useWidget', () => {
    beforeEach(() => {
        fetchMock.resetMocks();
    });

    it('gives each widget its part of a single request', async () => {
        fetchMock.mockResponse(JSON.stringify(WIDGETS));
        show();
        expect(screen.getByTestId('stars')).toHaveTextContent('loading undefined');

        await waitFor(() => expect(screen.getByTestId('xrp')).toHaveTextContent('ready 2.1'));

        expect(screen.getByTestId('stars')).toHaveTextContent('ready 0');
        expect(screen.getByTestId('site')).toHaveTextContent('ready 120');
        expect(screen.getByTestId('news')).toHaveTextContent('ready One');
        expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(['/api/widgets']);
    });

    it('fails only the widget that has no data', async () => {
        fetchMock.mockResponse(JSON.stringify(WIDGETS));
        show();

        await waitFor(() => expect(screen.getByTestId('heating')).toHaveTextContent('error 0'));

        expect(screen.getByTestId('missing')).toHaveTextContent('error');
        expect(screen.getByTestId('xrp')).toHaveTextContent('ready');
    });

    it('fails all of them when the request does', async () => {
        fetchMock.mockResponse('{}', { status: 500 });
        show();

        await waitFor(() => expect(screen.getByTestId('xrp')).toHaveTextContent('error'));

        for (const id of ['stars', 'site', 'heating', 'news']) expect(screen.getByTestId(id)).toHaveTextContent('error');
    });
});
