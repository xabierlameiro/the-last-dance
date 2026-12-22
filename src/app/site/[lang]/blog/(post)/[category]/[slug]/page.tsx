import { notFound, permanentRedirect } from 'next/navigation';
import { getAllPosts } from '@/helpers/fileReader';
import { readPostPage } from '@/helpers/postPage';
import { PostMdx } from '@/components/Mdx';
import Post from '@/views/post';

type Params = { lang: string; category: string; slug: string };

/** Only the canonical URLs, the ones in the sitemap. The tag renders are built when somebody asks. */
export const generateStaticParams = ({ params: { lang } }: { params: { lang: string } }) =>
    getAllPosts()
        .filter(({ meta }) => meta.locale === lang)
        .map(({ meta }) => ({ category: meta.category.toLowerCase(), slug: meta.slug }));

const Page = async ({ params }: { params: Promise<Params> }) => {
    const { lang, category, slug } = await params;
    const page = readPostPage({ category, slug: decodeURIComponent(slug) }, lang);

    if (!page) notFound();
    if (page.redirectTo !== undefined) permanentRedirect(encodeURI(page.redirectTo));

    const { content, meta } = page.post;
    return (
        <Post meta={meta}>
            <PostMdx source={content} date={meta.date} />
        </Post>
    );
};

export default Page;
