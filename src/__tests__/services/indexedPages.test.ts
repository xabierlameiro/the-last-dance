/** @jest-environment node */
import fs from 'fs/promises';

const query = jest.fn();
const getSearchConsoleClient = jest.fn();

jest.mock('@/helpers/searchConsole', () => ({
    getSearchConsoleClient: () => getSearchConsoleClient(),
    SITE_URL: 'https://xabierlameiro.com/',
}));

import { countIndexedPages } from '@/services/indexedPages';

const SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset><url><loc>https://a</loc></url><url><loc>https://b</loc></url><url><loc>https://c</loc></url></urlset>`;

describe('countIndexedPages', () => {
    beforeEach(() => {
        query.mockReset();
        getSearchConsoleClient.mockReset();
        jest.restoreAllMocks();
        jest.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    it('reports the row count Search Console returns', async () => {
        query.mockResolvedValue({ data: { rows: [{}, {}, {}, {}, {}] } });
        getSearchConsoleClient.mockReturnValue({ searchanalytics: { query } });

        expect(await countIndexedPages()).toBe(5);
    });

    // Without credentials the client is null; counting our own sitemap beats inventing a number
    it('falls back to the sitemap when Search Console is unavailable', async () => {
        getSearchConsoleClient.mockReturnValue(null);
        jest.spyOn(fs, 'readFile').mockResolvedValue(SITEMAP);

        expect(await countIndexedPages()).toBe(3);
    });

    it('falls back to the sitemap when the Search Console query throws', async () => {
        getSearchConsoleClient.mockReturnValue({ searchanalytics: { query } });
        query.mockRejectedValue(new Error('quota exceeded'));
        jest.spyOn(fs, 'readFile').mockResolvedValue(SITEMAP);

        expect(await countIndexedPages()).toBe(3);
    });

    it('fails when neither source can produce a count', async () => {
        getSearchConsoleClient.mockReturnValue(null);
        jest.spyOn(fs, 'readFile').mockRejectedValue(new Error('sitemap.xml missing'));

        await expect(countIndexedPages()).rejects.toThrow('sitemap.xml missing');
    });
});
