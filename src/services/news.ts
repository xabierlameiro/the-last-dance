import 'server-only';
import { SaxesParser } from 'saxes';
import { fetchWithTimeout } from '@/helpers/http';
import { readEachCity } from './cities';
import type { CityNews } from '../types/api';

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
 * The latest news of a city, from the Google News feed.
 *
 * @param city - As the page sends it, e.g. "limerick+ireland".
 */
const readCityNews = async (city: string): Promise<CityNews> => {
    const query = city.replace(/\+/g, ' ').trim();

    const url = new URL('https://news.google.com/rss/search');
    url.searchParams.set('q', query);
    url.searchParams.set('hl', 'en-US');
    url.searchParams.set('gl', 'US');
    url.searchParams.set('ceid', 'US:en');

    const response = await fetchWithTimeout(url, {
        headers: { accept: 'application/rss+xml, application/xml, text/xml' },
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

export const readNews = (cities: string[]): Promise<CityNews[]> => readEachCity('News', cities, readCityNews);
