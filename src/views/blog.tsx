'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { useIntl } from 'react-intl';
import { AsidePanel, NavList, PostList } from '@/components/Blog';
import ControlButtons from '@/components/ControlButtons';
import Dialog from '@/components/Dialog';
import { ADSENSE_ENABLED } from '@/components/GoogleAdsense';
import Loading from '@/components/RenderManager/Loading';
import SidesShift from '@/components/SidesShift';
import { useDialog } from '@/context/dialog';
import { clx } from '@/helpers';
import { isInSegment } from '@/helpers/postPath';
import type { readBlogIndex } from '@/helpers/postPage';
import { useParam } from '@/navigation';
import useSideShift from '@/hooks/useSideShift';
import useWindowResize from '@/hooks/useWindowResize';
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

/**
 * The window of the blog with its lists. It belongs to the layout, so it stays from post to post with its
 * panels, its scroll and the focus, and the open post comes from the URL.
 */
const Blog = ({ children, posts, tags, categories }: Props) => {
    const { formatMessage: f } = useIntl();
    const { open, dispatch } = useDialog();
    const { isMobile } = useWindowResize();
    const { left, onSideShiftLeft, right, onSideShiftRight, toggleLeft, toggleRight } = useSideShift();
    /** The category or tag being browsed. */
    const segment = useParam('category');
    const slug = useParam('slug');
    const close = () => dispatch({ type: 'close' });

    return (
        <Dialog
            modalMode={isMobile}
            open={open}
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
                        <ControlButtons onClickClose={close} onClickMinimise={close} />
                        <div className={styles.navListContainer}>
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
                    </nav>
                    <nav
                        className={styles.secondNav}
                        onTouchStart={onSideShiftRight}
                        aria-label={f({ id: 'nav.posts' })}
                    >
                        <AsidePanel />
                        <div className={styles.postLinks}>
                            <PostList posts={posts.filter(({ meta }) => isInSegment(meta, segment))} slug={slug} category={segment} />
                        </div>
                        {/* SDD-L05: these two rendered with no handleClick, so the only visible
                            affordance for the side panels did nothing and the real gesture was
                            touch-only. */}
                        <SidesShift
                            leftPosition
                            handleClick={toggleRight}
                            label={f({ id: 'blog.toggleCategories' })}
                            expanded={right}
                        />
                        <SidesShift
                            handleClick={toggleLeft}
                            label={f({ id: 'blog.togglePosts' })}
                            expanded={left}
                        />
                    </nav>
                    {children}
                </div>
            }
        />
    );
};

export default Blog;
