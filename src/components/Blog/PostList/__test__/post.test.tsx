import type { ComponentProps } from 'react';
import { useRouter } from 'next/navigation';
import PostList from '..';
import { RouteProvider } from '@/navigation';
import { fireEvent, render, screen } from '@/test';

type LinkProps = ComponentProps<'a'> & {
    prefetch?: boolean | null;
    onNavigate?: (event: { preventDefault: () => void }) => void;
};

jest.mock('next/link', () => ({
    __esModule: true,
    default: ({ prefetch, children, href, onNavigate, ...props }: LinkProps) => (
        <a
            href={href}
            data-prefetch={String(prefetch)}
            {...props}
            onClick={(event) => {
                event.preventDefault();
                onNavigate?.(event);
            }}
        >
            {children}
        </a>
    ),
}));

describe('PostList', () => {
    it('should not render because dont have posts', () => {
        render(<PostList />);
        expect(screen.queryByTestId('post-list')).not.toBeInTheDocument();
    });

    it('should render the post list', () => {
        const posts = [
            {
                meta: {
                    title: 'title',
                    excerpt: 'excerpt',
                    slug: 'slug',
                    category: 'React',
                },
            },
        ];
        render(<PostList posts={posts} slug="slug" category="category" />);
        expect(screen.getByTestId('post-list')).toBeInTheDocument();
    });

    it('should render the post list with slug', () => {
        const posts = [
            {
                meta: {
                    title: 'title',
                    excerpt: 'excerpt',
                    slug: 'slug',
                    category: 'React',
                },
            },
        ];
        render(<PostList posts={posts} slug="slug" category="category" />);
        expect(screen.getByTestId('post-list')).toBeInTheDocument();
        expect(screen.getByTestId('post-list').children[0].className).toBe('selected');
        expect(screen.getByRole('link')).toHaveAttribute('aria-current', 'page');
    });

    /*
     * The regression #186 shipped, pinned so it cannot come back: a click has to keep the segment being
     * browsed. When the links carried nothing but each post's own category, opening a post inside a tag
     * listing deselected the tag, which made walking a tag impossible. The `href` is the plain address of
     * the post, which is the only one crawlers should see, and the click adds the segment as `?tag=`.
     */
    it('should keep the browsed segment in every click so the tag stays selected', () => {
        const posts = [
            {
                meta: {
                    title: 'Publish the coverage report',
                    excerpt: 'excerpt',
                    slug: 'publish-report-testing-react',
                    category: 'React',
                },
            },
            {
                meta: {
                    title: 'Deploying my storybook',
                    excerpt: 'excerpt',
                    slug: 'deploying-my-storybook-is-very-simple',
                    category: 'React',
                },
            },
        ];
        render(<PostList posts={posts} slug="publish-report-testing-react" category="ci" />, {
            wrapper: RouteProvider,
        });

        const { push } = useRouter();
        const links = [
            ['Publish the coverage report', '/blog/react/publish-report-testing-react'],
            ['Deploying my storybook', '/blog/react/deploying-my-storybook-is-very-simple'],
        ] as const;
        for (const [title, path] of links) {
            const link = screen.getByTitle(title);
            expect(link).toHaveAttribute('href', path);
            fireEvent.click(link);
            expect(push).toHaveBeenLastCalledWith(`${path}?tag=ci`);
        }
    });

    it('should link to the bare canonical URL when browsing the post\'s own category', () => {
        const posts = [
            {
                meta: {
                    title: 'Publish the coverage report',
                    excerpt: 'excerpt',
                    slug: 'publish-report-testing-react',
                    category: 'React',
                },
            },
        ];
        render(<PostList posts={posts} slug="publish-report-testing-react" category="react" />);

        expect(screen.getByTitle('Publish the coverage report')).toHaveAttribute(
            'href',
            '/blog/react/publish-report-testing-react',
        );
    });
});
