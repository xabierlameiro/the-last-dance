'use client';

import React from 'react';
import { MDXRemote } from 'next-mdx-remote';
import { useDialog } from '@/context/dialog';
import Dialog from '@/components/Dialog';
import ControlButtons from '@/components/ControlButtons';
import SidesShift from '@/components/SidesShift';
import useSideShift from '@/hooks/useSideShift';
import { useIntl } from 'react-intl';
import { AsidePanel, ArticlePanel, NavList, PostList } from '@/components/Blog';
import usePostComponents from '@/components/Blog/PostByline';
import Loading from '@/components/RenderManager/Loading';
import styles from '@/styles/blog.module.css';
import { clx } from '@/helpers';
import dynamic from 'next/dynamic';
import useWindowResize from '@/hooks/useWindowResize';
import SEO from '@/components/SEO';

import { ADSENSE_ENABLED } from '@/components/GoogleAdsense';

const GoogleAdsense = dynamic(() => import('@/components/GoogleAdsense'), {
    loading: () => <Loading />,
    ssr: false,
});

type Props = {
    /** The category or tag being browsed. */
    segment: string;
    post: {
        meta: {
            title: string;
            description: string;
            slug: string;
            readTime: number;
            tags: string[];
            date?: string | null;
        };
        content: {
            compiledSource: string;
        };
    };
    tags: React.ComponentProps<typeof NavList>['list'];
    categories: React.ComponentProps<typeof NavList>['list'];
    posts: {
        meta: {
            title: string;
            excerpt: string;
            slug: string;
            category: string;
        };
    }[];
};

/** @description Which side panel the swipe gesture has opened, if any. */
const resolveSideClass = (left: boolean, right: boolean) => {
    if (right) return styles.openCategories;
    if (left) return styles.openPosts;
    return '';
};

const PostPage = ({ post, tags, categories, posts, segment }: Props) => {
    const { formatMessage: f } = useIntl();
    const { open, dispatch } = useDialog();
    const { isMobile } = useWindowResize();
    const { left, onSideShiftLeft, right, onSideShiftRight, toggleLeft, toggleRight } = useSideShift();
    const close = () => dispatch({ type: 'close' });
    const postComponents = usePostComponents(post.meta);
    const sideClass = resolveSideClass(left, right);

    return (
        <>
            {/* AdSense temporarily hidden — the ads are not serving, so we skip
                loading the library. Restore alongside ADSENSE_ENABLED in GoogleAdsense. */}
            <SEO meta={{ ...post.meta }} isBlog />
            <Dialog
                modalMode={isMobile}
                open={open}
                body={
                    <div className={clx(styles.container, sideClass)} onTouchStart={onSideShiftLeft}>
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
                                <PostList posts={posts} slug={post.meta.slug} category={segment} />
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
                        <article className={styles.article}>
                            <ArticlePanel readTime={String(post.meta.readTime)} />
                            <div className={clx(styles.body, ADSENSE_ENABLED ? styles.withAd : '')}>
                                <div className={styles.mdx}>
                                    <MDXRemote
                                        frontmatter={undefined}
                                        {...post.content}
                                        components={postComponents}
                                        scope={{}}
                                    />
                                </div>
                                {ADSENSE_ENABLED && (
                                    <aside className={styles.verticalAd}>
                                        <GoogleAdsense slot="2425121235" />
                                    </aside>
                                )}
                            </div>
                        </article>
                    </div>
                }
            ></Dialog>
        </>
    );
};

export default PostPage;
