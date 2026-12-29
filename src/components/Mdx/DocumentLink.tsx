import type React from 'react';
import { siteUrl } from '@/constants/site';
import { Link } from '@/navigation';

/**
 * The path of a page of this site, or undefined. The posts name the site in full, for the readers of the feed.
 * What has an extension is a file.
 */
const pagePathOf = (href = ''): string | undefined => {
    const path = href.startsWith(`${siteUrl}/`) ? href.slice(siteUrl.length) : href;
    return /^\/(?!\/|api\/)[^.?#]*(?:[?#]|$)/.test(path) ? path : undefined;
};

/** @description A link of a document. A page of the site opens on the desktop, and the rest is a plain link. */
const DocumentLink = ({ href, children, ...props }: React.ComponentPropsWithoutRef<'a'>) => {
    const path = pagePathOf(href);
    return path ? (
        <Link href={path} {...props}>
            {children}
        </Link>
    ) : (
        <a href={href} {...props}>
            {children}
        </a>
    );
};

export default DocumentLink;
