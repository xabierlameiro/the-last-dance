'use client';

import { useLocale, useRoute } from '@/navigation';
import React from 'react';
import { apps } from '@/constants/apps';
import { author } from '@/constants/site';
import { useWindow } from '@/context/windows';
import {
    alternateLinks,
    articleTags,
    blogTags,
    imageTags,
    jsonLdScript,
    ogLocaleTags,
    resolveSeoUrls,
    robotsTags,
    staticHreflangTags,
    type SeoMeta,
} from './tags';

export type JsonLdContext = {
    url: string;
    domain?: string;
    locale?: string;
    author: string;
    /** '' for English, '/es' or '/gl' otherwise — a builder needs it to link the locale's own home. */
    langPrefix: string;
};

type Props = {
    isBlog?: boolean;
    noimage?: boolean;
    meta?: SeoMeta;
    /**
     * Structured data for a page that is not a blog post, which otherwise emits none. A builder rather
     * than a value, so it is fed the same canonical URL the head tags use instead of recomputing it.
     */
    jsonLd?: (context: JsonLdContext) => unknown;
};

/**
 * @description The head of a page. Of all the open windows only the one in front writes it.
 * @example
 *     <SEO meta={meta} isBlog={true} />;
 *
 * @param {object} meta - The object containing the meta data for SEO
 * @param {boolean} isBlog - Whether the page is a blog post the SEO changes
 * @param {boolean} noimage - Whether to show the image in the SEO
 * @returns {JSX.Element}
 */
const SEO = ({ meta, isBlog, noimage = true, jsonLd }: Props) => {
    const locale = useLocale();
    const route = useRoute();
    const own = useWindow();
    // The address changes a moment before the windows do. An error has no page of its own.
    const pathname = own && own.app !== 'error' ? apps[own.app].route : route;
    const urls = resolveSeoUrls({ meta, isBlog, locale, pathname });
    const description = meta?.description;

    if (own && !own.isFront) return null;

    return (
        <>
            {isBlog ? blogTags({ meta, locale, author, urls }) : staticHreflangTags(urls.domain, urls.pagePath)}

            <title>{meta?.title}</title>
            {robotsTags(meta?.noindex)}
            <meta name="author" content={author} />
            <meta name="description" content={description} />
            <meta property="og:description" content={description} />
            <meta name="twitter:description" content={description} />
            <meta property="og:title" content={meta?.title} />
            <meta name="twitter:title" content={meta?.title} />
            <meta property="og:type" content={isBlog ? 'article' : 'website'} />
            {articleTags(isBlog, meta)}
            {imageTags(noimage, urls.imageUrl, meta?.title)}
            <meta property="og:url" content={urls.url} />
            {ogLocaleTags(locale)}
            <link rel="canonical" href={urls.url} title="Canonical url" />
            {alternateLinks(meta, urls.domain, urls.category)}
            {jsonLd &&
                jsonLdScript(
                    'page-jsonld',
                    'page-jsonld',
                    jsonLd({
                        url: urls.url,
                        domain: urls.domain,
                        locale,
                        author,
                        langPrefix: urls.langPrefix,
                    }),
                )}
        </>
    );
};

export default SEO;
