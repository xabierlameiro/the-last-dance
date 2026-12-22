import type { Page } from '@playwright/test';

/** Tags the framework writes for its own files. They change on every build. */
const BUILD_TAG = /rel="(?:preload|stylesheet|modulepreload)"|name="next-/;
const TAG = /<(?:meta|link)\b[^>]*>|<(?:title|script)\b[^>]*>[^<]*<\/(?:title|script)\b[^>]*>/gi;
/** Attributes the framework or the tests add. They say nothing to a search engine. */
const INTERNAL_ATTRIBUTE = /^(?:data-|title=)/;

const describe = (tag: string): string => {
    const name = /^<(\w+)/.exec(tag)?.[1] ?? '';
    const body = tag.slice(tag.indexOf('>') + 1, tag.lastIndexOf('</'));
    if (name === 'script') return `json-ld ${body}`;
    if (name === 'title') return `title ${body}`;
    const attributes = [...tag.matchAll(/ ([\w:-]+)="([^"]*)"/g)]
        .map(([, key = '', value]) => `${key.toLowerCase()}="${value}"`)
        .filter((attribute) => !INTERNAL_ATTRIBUTE.test(attribute))
        // The order of the attributes means nothing.
        .sort((a, b) => a.localeCompare(b, 'en'));
    return `${name} ${attributes.join(' ')}`;
};

const tagsOf = (html: string): string[] =>
    (html.match(TAG) ?? [])
        .filter((tag) => !BUILD_TAG.test(tag) && (!tag.startsWith('<script') || tag.includes('type="application/ld+json"')))
        .map(describe);

/** What a search engine or a link preview reads in a page's HTML, one signal per line. */
export const recordHead = (html: string, origin: string): string => {
    const lang = /<html[^>]* lang="([^"]*)"/.exec(html)?.[1];
    const tags = tagsOf(html).sort((a, b) => a.localeCompare(b, 'en'));
    return [`lang ${lang}`, ...tags, ''].join('\n').replaceAll(origin, '{origin}');
};

/** The tags that ended up outside `<head>`. JSON-LD counts anywhere in the document; the rest do not. */
export const tagsOutsideHead = (html: string): string[] =>
    tagsOf(html.slice(html.indexOf('</head>'))).filter((tag) => !tag.startsWith('json-ld'));

/** The signals a page must have exactly once, also after a client navigation. */
export const SINGLE_TAGS = ['title', 'link[rel="canonical"]', 'meta[name="robots"]', 'meta[name="description"]'];

export const singleTags = (page: Page) =>
    page.evaluate(
        (selectors) => ({
            lang: document.documentElement.lang,
            ...Object.fromEntries(
                selectors.map((selector) => [
                    selector,
                    [...document.head.querySelectorAll(selector)].map(
                        (tag) => tag.getAttribute('content') ?? tag.getAttribute('href') ?? tag.textContent
                    ),
                ])
            ),
        }),
        SINGLE_TAGS
    );
