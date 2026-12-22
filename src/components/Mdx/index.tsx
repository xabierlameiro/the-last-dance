import React from 'react';
import Image from 'next/image';
import { MDXRemote, type MDXRemoteProps } from 'next-mdx-remote/rsc';
import { mdxOptions } from '@/helpers/mdx';
import CodeFirstPaint from '@/components/CodeFirstPaint';
import PostByline from '@/components/Blog/PostByline';
import { Background, Box, Code, CodeLink, ControlButtons, GoogleAdsense, Label, Mark, WithClass } from './client';

const annotations = { box: Box, bg: Background, label: Label, link: CodeLink, mark: Mark, withClass: WithClass };

const components = {
    CH: { Code, annotations },
    ControlButtons,
    GoogleAdsense,
    Image,
    // The byline shows the date. The tag stays in the documents because `extractPostDate` reads it for
    // datePublished and for the sitemap.
    Date: () => null,
};

// The terminal is the first thing on screen, so its code is painted in the server HTML too.
const homeComponents = { ...components, CH: { Code: CodeFirstPaint, annotations } };

/** @description A document compiled and rendered on the server. The browser gets no compiler and no source. */
const Mdx = ({ source, extra = components }: { source: string; extra?: object }) => (
    // The types of MDX have no room for a group of components such as `CH`.
    <MDXRemote source={source} options={mdxOptions} components={extra as MDXRemoteProps['components']} />
);

export const HomeMdx = ({ source }: { source: string }) => <Mdx source={source} extra={homeComponents} />;

/**
 * Every post opens with `# Title`. The byline goes in through the heading to land right under it without
 * editing the documents.
 */
export const PostMdx = ({ source, date }: { source: string; date?: string | null }) => {
    const Title = ({ children, ...props }: React.ComponentPropsWithoutRef<'h1'>) => (
        <>
            <h1 {...props}>{children}</h1>
            <PostByline date={date} />
        </>
    );

    return <Mdx source={source} extra={{ ...components, h1: Title }} />;
};

export default Mdx;
