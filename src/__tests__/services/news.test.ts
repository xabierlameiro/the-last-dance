/** @jest-environment node */
import fetchMock from 'jest-fetch-mock';
import { readNews } from '@/services/news';

const RSS_FIXTURE = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Search</title>
<item>
  <title>Limerick headline</title>
  <link>https://example.com/a</link>
  <pubDate>Thu, 16 Jul 2026 10:00:00 GMT</pubDate>
  <description>&lt;a href="https://example.com/a"&gt;Limerick headline&lt;/a&gt;</description>
  <source url="https://outlet.example">Outlet</source>
</item>
<item>
  <title></title>
  <link></link>
</item>
</channel></rss>`;

describe('readNews', () => {
    beforeEach(() => {
        fetchMock.resetMocks();
    });

    // Regression for SDD-001: the UI sends "city+region" and the old validation rejected '+'
    it('accepts "city+region" values and parses the Google News RSS feed', async () => {
        fetchMock.mockResponseOnce(RSS_FIXTURE);

        const cities = await readNews(['limerick+ireland']);

        expect(String(fetchMock.mock.calls[0]?.[0])).toContain('news.google.com/rss/search');
        // '+' in the input becomes a space in the query ("limerick ireland"), URL-encoded as '+'
        expect(String(fetchMock.mock.calls[0]?.[0])).toContain('q=limerick+ireland');
        expect(cities).toEqual([{
            city: 'limerick+ireland',
            news: [
                {
                    title: 'Limerick headline',
                    description: 'Outlet',
                    link: 'https://example.com/a',
                    published: '2026-07-16',
                },
            ],
        }]);
    });

    it('returns an empty list when the feed has no items', async () => {
        fetchMock.mockResponseOnce('<?xml version="1.0"?><rss version="2.0"><channel></channel></rss>');

        const cities = await readNews(['limerick']);

        expect(cities).toEqual([{ city: 'limerick', news: [] }]);
    });

    it('reads CDATA and entities, and returns at most ten items', async () => {
        const item = '<item><title><![CDATA[A <b> & B]]></title><link>https://example.com/?a=1&amp;b=2</link></item>';
        fetchMock.mockResponseOnce(`<rss><channel>${item.repeat(12)}</channel></rss>`);

        const cities = await readNews(['limerick']);

        const news = cities[0]?.news ?? [];
        expect(news).toHaveLength(10);
        expect(news[0]).toEqual({
            title: 'A <b> & B',
            description: '',
            link: 'https://example.com/?a=1&b=2',
            published: '',
        });
    });

    it('leaves out the city whose feed is not well-formed XML', async () => {
        const log = jest.spyOn(console, 'error').mockImplementationOnce(() => undefined);
        fetchMock.mockResponse(async ({ url }) =>
            url.includes('vigo') ? '<rss><channel><item></channel></rss>' : RSS_FIXTURE
        );

        const cities = await readNews(['vigo', 'limerick']);

        expect(cities.map(({ city }) => city)).toEqual(['limerick']);
        expect(log).toHaveBeenCalledWith('News:', expect.any(Error));
    });

    it('fails when no city answers', async () => {
        jest.spyOn(console, 'error').mockImplementationOnce(() => undefined);
        fetchMock.mockResponseOnce('', { status: 503 });

        await expect(readNews(['limerick'])).rejects.toThrow('News: no city answered');
    });
});
