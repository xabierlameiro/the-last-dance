/** @jest-environment node */
import fs from 'fs/promises';
import { ask } from '../../__test__/apiRequest';

const query = jest.fn();
const getSearchConsoleClient = jest.fn();

jest.mock('@/helpers/searchConsole', () => ({
    getSearchConsoleClient: () => getSearchConsoleClient(),
    SITE_URL: 'https://xabierlameiro.com/',
}));

import { GET } from '../../app/api/indexed-pages/route';

const SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset><url><loc>https://a</loc></url><url><loc>https://b</loc></url><url><loc>https://c</loc></url></urlset>`;

describe('/api/indexed-pages', () => {
    beforeEach(() => {
        query.mockReset();
        getSearchConsoleClient.mockReset();
        jest.restoreAllMocks();
        jest.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    it('reports the row count Search Console returns', async () => {
        query.mockResolvedValue({ data: { rows: [{}, {}, {}, {}, {}] } });
        getSearchConsoleClient.mockReturnValue({ searchanalytics: { query } });

        const res = await ask(GET);

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ num: 5 });
    });

    // Without credentials the client is null; counting our own sitemap beats inventing a number
    it('falls back to the sitemap when Search Console is unavailable', async () => {
        getSearchConsoleClient.mockReturnValue(null);
        jest.spyOn(fs, 'readFile').mockResolvedValue(SITEMAP);

        const res = await ask(GET);

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ num: 3 });
    });

    it('falls back to the sitemap when the Search Console query throws', async () => {
        getSearchConsoleClient.mockReturnValue({ searchanalytics: { query } });
        query.mockRejectedValue(new Error('quota exceeded'));
        jest.spyOn(fs, 'readFile').mockResolvedValue(SITEMAP);

        const res = await ask(GET);

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ num: 3 });
    });

    it('errors when neither source can produce a count', async () => {
        getSearchConsoleClient.mockReturnValue(null);
        jest.spyOn(fs, 'readFile').mockRejectedValue(new Error('sitemap.xml missing'));

        const res = await ask(GET);

        expect(res.status).toBe(500);
        expect(await res.json()).toEqual({ error: 'Internal server error' });
    });
});
