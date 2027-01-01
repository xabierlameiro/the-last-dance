'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { ArticlePanel } from '@/components/Blog';
import { ADSENSE_ENABLED } from '@/components/GoogleAdsense';
import Loading from '@/components/RenderManager/Loading';
import SEO from '@/components/SEO';
import { rememberTranslations, type PostTranslations } from '@/helpers/postTranslations';
import { useLocale } from '@/navigation';
import { clx } from '@/helpers';
import styles from '@/styles/blog.module.css';

const GoogleAdsense = dynamic(() => import('@/components/GoogleAdsense'), {
    loading: () => <Loading />,
    ssr: false,
});

type Props = {
    meta: {
        title: string;
        description: string;
        slug: string;
        readTime: number;
        tags: string[];
        date?: string | null;
    };
    translations: PostTranslations;
    /** The document. */
    children: React.ReactNode;
};

/** The article. `views/blog` is the window around it. */
const Post = ({ meta, translations, children }: Props) => {
    const locale = useLocale();

    React.useEffect(() => rememberTranslations(locale, meta.slug, translations), [locale, meta.slug, translations]);

    return (
        <>
            {/* AdSense temporarily hidden — the ads are not serving, so we skip
            loading the library. Restore alongside ADSENSE_ENABLED in GoogleAdsense. */}
            <SEO meta={{ ...meta }} isBlog />
            <article className={styles.article}>
                <ArticlePanel readTime={String(meta.readTime)} />
                <div className={clx(styles.body, ADSENSE_ENABLED ? styles.withAd : '')}>
                    <div className={styles.mdx}>{children}</div>
                    {ADSENSE_ENABLED && (
                        <aside className={styles.verticalAd}>
                            <GoogleAdsense slot="2425121235" />
                        </aside>
                    )}
                </div>
            </article>
        </>
    );
};

export default Post;
