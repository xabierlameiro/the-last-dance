'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { useSelectedLayoutSegments } from 'next/navigation';
import { useIntl } from 'react-intl';
import { AsidePanel, NavList, PostList } from '@/components/Blog';
import ControlButtons from '@/components/ControlButtons';
import { ADSENSE_ENABLED } from '@/components/GoogleAdsense';
import Loading from '@/components/RenderManager/Loading';
import SidesShift from '@/components/SidesShift';
import WindowContent from '@/components/Window/Content';
import { clx, readableSegment } from '@/helpers';
import { isInSegment } from '@/helpers/postPath';
import type { readBlogIndex } from '@/helpers/postPage';
import useSideShift from '@/hooks/useSideShift';
import styles from '@/styles/blog.module.css';

const GoogleAdsense = dynamic(() => import('@/components/GoogleAdsense'), {
    loading: () => <Loading />,
    ssr: false,
});

type Props = ReturnType<typeof readBlogIndex> & {
    /** The article. */
    children: React.ReactNode;
};

/** @description Which side panel the swipe gesture has opened, if any. */
const resolveSideClass = (left: boolean, right: boolean) => {
    if (right) return styles.openCategories;
    if (left) return styles.openPosts;
    return '';
};

/** What is open by its address can be far down a list. What was chosen in the list is in view, and nothing moves. */
const revealCurrent = (list: HTMLElement) => {
    const row = list.querySelector('[aria-current]')?.getBoundingClientRect();
    const box = list.getBoundingClientRect();
    if (!row || (row.top >= box.top && row.bottom <= box.bottom)) return;
    list.scrollTop += (row.top + row.bottom - box.top - box.bottom) / 2;
};

/**
 * The window of the blog with its lists. It belongs to the layout, so it stays from post to post with its
 * panels, its scroll and the focus, and the open post comes from the URL.
 */
const Blog = ({ children, posts, tags, categories }: Props) => {
    const { formatMessage: f } = useIntl();
    const { left, onSideShiftLeft, right, onSideShiftRight, toggleLeft, toggleRight } = useSideShift();
    /** The category or tag being browsed. */
    const [segment = '', slug = ''] = (useSelectedLayoutSegments() ?? []).map(readableSegment);
    const taxonomy = React.useRef<HTMLDivElement>(null);
    const postLinks = React.useRef<HTMLDivElement>(null);

    React.useLayoutEffect(() => {
        [taxonomy, postLinks].forEach(({ current }) => current && revealCurrent(current));
    }, [segment, slug]);

    return (
        <WindowContent
            className={styles.frame}
            body={
                <div
                    className={clx(styles.container, resolveSideClass(left, right))}
                    onTouchStart={onSideShiftLeft}
                >
                    <nav
                        className={styles.nav}
                        onTouchStart={onSideShiftRight}
                        aria-label={f({ id: 'nav.taxonomy' })}
                    >
                        <SidesShift
                            className={styles.handle}
                            handleClick={toggleRight}
                            label={f({ id: 'blog.toggleCategories' })}
                            expanded={right}
                        />
                        <div className={styles.taxonomy}>
                            <ControlButtons />
                            <div className={styles.navListContainer} ref={taxonomy}>
                                <NavList
                                    title={f({ id: 'blog.categories' })}
                                    list={categories}
                                    category={segment}
                                    isCategory
                                />
                                <NavList title={f({ id: 'blog.tags' })} list={tags} category={segment} />
                            </div>
                            {ADSENSE_ENABLED && (
                                <aside className={styles.navAd}>
                                    <GoogleAdsense slot="2616692922" />
                                </aside>
                            )}
                        </div>
                    </nav>
                    <nav
                        className={styles.secondNav}
                        onTouchStart={onSideShiftRight}
                        aria-label={f({ id: 'nav.posts' })}
                    >
                        <SidesShift
                            className={styles.handle}
                            handleClick={toggleLeft}
                            label={f({ id: 'blog.togglePosts' })}
                            expanded={left}
                        />
                        <div className={styles.posts}>
                            <AsidePanel />
                            <div className={styles.postLinks} ref={postLinks}>
                                <PostList
                                    posts={posts.filter(({ meta }) => isInSegment(meta, segment))}
                                    slug={slug}
                                    category={segment}
                                />
                            </div>
                        </div>
                    </nav>
                    {children}
                </div>
            }
        />
    );
};

export default Blog;
