import type { ReactNode } from 'react';
import { readBlogIndex } from '@/helpers/postPage';
import Blog from '@/views/blog';

type Props = { children: ReactNode; params: Promise<{ lang: string }> };

/** In a group of its own because `/blog` and `/blog/<category>` only redirect. */
const BlogLayout = async ({ children, params }: Props) => <Blog {...readBlogIndex((await params).lang)}>{children}</Blog>;

export default BlogLayout;
