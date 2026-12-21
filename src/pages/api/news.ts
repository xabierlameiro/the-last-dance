// Next.js API route support: https://nextjs.org/docs/api-routes/introduction
import type { NextApiRequest, NextApiResponse } from 'next';
import { SaxesParser } from 'saxes';
import allowCors from '../../helpers/cors';
import { CACHE, fetchWithTimeout } from '@/helpers/http';
import { isValidCityName } from '../../helpers/city';

interface NewsItem {
    title: string;
    description: string;
    link: string;
    published: string;
}

interface NewsData {
    city: string;
    news: NewsItem[];
}

type NewsResponse = NewsData | { error: string };

const MAX_NEWS_ITEMS = 10;

/** Google News RSS for one city runs well under 100 KB; 2 MB is a generous ceiling, not a target. */
const MAX_FEED_BYTES = 2 * 1024 * 1024;

const FEED_FIELDS = ['title', 'link', 'source', 'pubDate'] as const;

type FeedField = (typeof FEED_FIELDS)[number];
type FeedItem = Record<FeedField, string>;

const isFeedField = (name: string): name is FeedField => (FEED_FIELDS as readonly string[]).includes(name);

/**
 * @description Read the first items of an RSS feed. Throws when the XML is not well formed.
 *
 * @param xml {string} - The feed
 * @returns {FeedItem[]} - At most MAX_NEWS_ITEMS, with '' for a missing field
 */
const parseFeedItems = (xml: string): FeedItem[] => {
    const items: FeedItem[] = [];
    let item: FeedItem | null = null;
    let field: FeedField | null = null;

    const addText = (text: string) => {
        if (item && field) item[field] += text;
    };

    const parser = new SaxesParser();
    parser.on('opentag', ({ name }) => {
        if (name === 'item') item = { title: '', link: '', source: '', pubDate: '' };
        else field = isFeedField(name) ? name : null;
    });
    parser.on('text', addText);
    parser.on('cdata', addText);
    parser.on('closetag', ({ name }) => {
        field = null;
        if (name !== 'item' || !item) return;
        for (const key of FEED_FIELDS) item[key] = item[key].trim();
        if (items.length < MAX_NEWS_ITEMS) items.push(item);
        item = null;
    });
    parser.write(xml).close();

    return items;
};

/**
 * @description Get the latest news for a city from the Google News RSS feed.
 * Replaces the old Google SERP scraper (hardcoded CSS selectors) that was
 * blocked by bot detection and silently returned an empty list (SDD-001).
 *
 * @param city {string} - City as sent by the UI, e.g. "limerick+ireland"
 * @returns Promise<NewsData>
 * @example getCityNews('limerick+ireland')
 */
const getCityNews = async (city: string): Promise<NewsData> => {
    const query = city.replace(/\+/g, ' ').trim();

    const url = new URL('https://news.google.com/rss/search');
    url.searchParams.set('q', query);
    url.searchParams.set('hl', 'en-US');
    url.searchParams.set('gl', 'US');
    url.searchParams.set('ceid', 'US:en');

    const response = await fetchWithTimeout(url.toString(), {
        headers: { accept: 'application/rss+xml, application/xml, text/xml' },
        redirect: 'follow',
    });
    if (!response.ok) {
        throw new Error(`News RSS HTTP error! status: ${response.status}`);
    }

    // Cap the body before it reaches the parser. `response.text()` was unbounded and fed straight into an
    // XML parse, so a large or slow feed turned each request into a multi-second CPU-and-memory burn —
    // a cheap path to function timeouts once someone noticed the endpoint was uncached.
    const declaredLength = Number(response.headers.get('content-length') ?? 0);
    if (declaredLength > MAX_FEED_BYTES) {
        throw new Error(`News RSS response too large: ${declaredLength} bytes`);
    }

    const raw = await response.text();
    if (raw.length > MAX_FEED_BYTES) {
        throw new Error(`News RSS response too large: ${raw.length} bytes`);
    }
    const news = parseFeedItems(raw)
        .map((item) => {
            const pubDate = item.pubDate;
            const parsedDate = pubDate ? new Date(pubDate) : null;
            return {
                title: item.title,
                // The RSS <description> just repeats the headline as HTML; the outlet name is more useful
                description: item.source,
                link: item.link,
                published:
                    parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString().slice(0, 10) : pubDate,
            };
        })
        .filter((item) => item.title && item.link);

    return { city, news };
};

/**
 *
 * @description Get news for a city
 * @param req {NextApiRequest}
 * @param res {NextApiResponse}
 * @returns Promise<void>
 * @example http://localhost:3000/api/news?city=London
 */
export default allowCors(async function handler(req: NextApiRequest, res: NextApiResponse<NewsResponse>) {
    // Only allow GET requests
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { query } = req;
    const { city } = query;

    // Validate city parameter
    if (!city || typeof city !== 'string') {
        return res.status(400).json({ error: 'City parameter is required and must be a string' });
    }

    if (!isValidCityName(city)) {
        return res.status(400).json({ error: 'Invalid city name format' });
    }

    try {
        const data = await getCityNews(city);
        res.setHeader('Cache-Control', CACHE.news);
        res.status(200).json(data);
    } catch (error) {
        console.error('News API Error:', error);
        res.setHeader('Cache-Control', CACHE.error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
