import 'server-only';
import fs from 'fs/promises';
import path from 'path';
import { getSearchConsoleClient, SITE_URL } from '@/helpers/searchConsole';

const WINDOW_MS = 28 * 24 * 60 * 60 * 1000;
/** Plenty for this site, and a smaller answer than the default of the API. */
const MAX_PAGES = 1000;

const toDay = (time: number) => new Date(time).toISOString().slice(0, 10);

/** The pages that Google showed in the last 28 days, or 0 without credentials. */
const countFromSearchConsole = async (): Promise<number> => {
    const now = Date.now();
    const response = await getSearchConsoleClient()?.searchanalytics.query({
        siteUrl: SITE_URL,
        requestBody: {
            startDate: toDay(now - WINDOW_MS),
            endDate: toDay(now),
            dimensions: ['page'],
            rowLimit: MAX_PAGES,
        },
    });
    return response?.data.rows?.length ?? 0;
};

/** The pages that the site publishes: a true number to show when Google gives none. */
const countFromSitemap = async (): Promise<number> => {
    const sitemap = await fs.readFile(path.join(process.cwd(), 'public', 'sitemap.xml'), 'utf8');
    return sitemap.match(/<loc>/g)?.length ?? 0;
};

export const countIndexedPages = async (): Promise<number> => {
    const shown = await countFromSearchConsole().catch((error: unknown) => {
        console.error('Search Console:', error);
        return 0;
    });
    return shown || countFromSitemap();
};
