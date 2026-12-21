/**
 * Pure builders for the JSON-LD payloads embedded by <SEO />.
 *
 * They live outside the component so the structured data can be unit-tested on its
 * own: it is invisible in the rendered page, so a regression here is silent until
 * Search Console flags it weeks later.
 */

import {
    author as personName,
    defaultLocale,
    employer,
    jobTitle,
    personDescription,
    siteName,
    socialNetworks,
} from '@/constants/site';

/** The WebSite node every page carries. It has the short name; the person has the full one. */
export const websiteJsonLd = (domain?: string) => ({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${domain}/#website`,
    url: domain,
    name: siteName,
    inLanguage: ['en', 'es', 'gl'],
    publisher: { '@id': `${domain}/#person` },
});

/**
 * The Person node every page carries. Name, job, employer and specialities match LinkedIn and
 * GitHub: when one of them changes, the three change together.
 *
 * The home presents the bio as source code inside the editor window, which crawlers read as <code>,
 * not as prose. `description` carries the same facts, in the language of the page.
 *
 * SDD-L04: no `mainEntityOfPage` here. #profilepage is only defined on the home, so on every other
 * URL it was a dangling @id; the ProfilePage node already points this way with `mainEntity`.
 */
export const personJsonLd = (locale: string, domain?: string) => ({
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${domain}/#person`,
    name: personName,
    alternateName: siteName,
    url: domain,
    description: personDescription[locale] ?? personDescription[defaultLocale],
    sameAs: socialNetworks,
    email: 'mailto:xabier.lameiro@gmail.com',
    image: {
        '@type': 'ImageObject',
        url: `${domain}/xabier-lameiro-cardama.jpg`,
        width: 1000,
        height: 1000,
        caption: personName,
    },
    jobTitle,
    worksFor: { '@type': 'Organization', ...employer },
    knowsAbout: [
        'Web development',
        'React',
        'Next.js',
        'TypeScript',
        'JavaScript',
        'Software testing',
        'Web security',
        'Web performance',
        'IoT',
    ],
    address: {
        '@type': 'PostalAddress',
        addressLocality: 'Moraña',
        addressRegion: 'Pontevedra',
        addressCountry: 'ES',
    },
});

type ArticleInput = {
    title?: string;
    description?: string;
    url: string;
    locale?: string;
    imageUrl?: string;
    date?: string | null;
    updated?: string | null;
    author: string;
    domain?: string;
};

type BreadcrumbInput = {
    title?: string;
    url: string;
    category?: string;
    categorySlug?: string;
    langPrefix: string;
    domain?: string;
};

type FaqEntry = { question: string; answer: string };

export const articleJsonLd = ({
    title,
    description,
    url,
    locale,
    imageUrl,
    date,
    updated,
    author,
    domain,
}: ArticleInput) => ({
    '@context': 'https://schema.org',
    // SDD-L04: BlogPosting rather than the generic Article — these are blog posts, and the more
    // specific type is what Google's own examples use for them.
    '@type': 'BlogPosting',
    // An @id makes the node addressable, so `isPartOf` and `publisher` below are real graph edges
    // instead of repeated literals. Search Console reported only Breadcrumbs as detected structured
    // data on an indexed post, with the article node floating unlinked.
    '@id': `${url}#article`,
    headline: title,
    description,
    url,
    inLanguage: locale,
    ...(imageUrl && { image: [imageUrl] }),
    ...(date && { datePublished: date, dateModified: updated ?? date }),
    author: [
        {
            '@type': 'Person',
            '@id': `${domain}/#person`,
            name: author,
            url: domain,
        },
    ],
    // Both point at nodes _document.tsx already defines, so the post joins the site graph rather
    // than describing itself in isolation.
    publisher: { '@id': `${domain}/#person` },
    isPartOf: { '@id': `${domain}/#website` },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
});

export const breadcrumbJsonLd = ({ title, url, category, categorySlug, langPrefix, domain }: BreadcrumbInput) => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${domain}${langPrefix}` },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${domain}${langPrefix}/blog` },
        {
            '@type': 'ListItem',
            position: 3,
            name: category,
            item: `${domain}${langPrefix}/blog/${categorySlug}`,
        },
        { '@type': 'ListItem', position: 4, name: title, item: url },
    ],
});

export const faqJsonLd = (faq: FaqEntry[]) => ({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map(({ question, answer }) => ({
        '@type': 'Question',
        name: question,
        acceptedAnswer: {
            '@type': 'Answer',
            text: answer,
        },
    })),
});

type SoftwareApplicationInput = {
    name: string;
    description?: string;
    url: string;
    version: string;
    operatingSystem: string;
    requirements: string;
    sameAs: string[];
    author: string;
    domain?: string;
};

/**
 * A tool page, not an article. `author` points at the Person node _document.tsx defines, so the
 * software joins the same graph as the blog posts; `sameAs` ties this page to the repository and the
 * npm package, which is how a crawler learns that the three describe one thing.
 */
export const softwareApplicationJsonLd = ({
    name,
    description,
    url,
    version,
    operatingSystem,
    requirements,
    sameAs,
    author,
    domain,
}: SoftwareApplicationInput) => ({
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': `${url}#software`,
    name,
    description,
    url,
    applicationCategory: 'DeveloperApplication',
    operatingSystem,
    softwareVersion: version,
    softwareRequirements: requirements,
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    author: { '@type': 'Person', '@id': `${domain}/#person`, name: author, url: domain },
    sameAs,
});

type PageBreadcrumbInput = {
    name: string;
    url: string;
    langPrefix: string;
    domain?: string;
};

/**
 * Home → this page, for a top-level page that is not a blog post.
 *
 * `breadcrumbJsonLd` above cannot serve this: it hardcodes the four blog levels. Two levels is a
 * legitimate trail — it is what lets a result show `xabierlameiro.com › next-leak` instead of the
 * bare URL — and the Home item points at the locale's own home, not at the English one.
 */
export const pageBreadcrumbJsonLd = ({ name, url, langPrefix, domain }: PageBreadcrumbInput) => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${domain}${langPrefix}` },
        { '@type': 'ListItem', position: 2, name, item: url },
    ],
});
