import { notFound, permanentRedirect } from 'next/navigation';
import { getAllPosts } from '@/helpers/fileReader';
import { serialize } from '@/helpers/mdx';
import { readPostPage } from '@/helpers/postPage';
import PostPage from '@/views/post';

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

    const { post, ...listings } = page;
    return <PostPage {...listings} segment={category} post={{ ...post, content: await serialize(post.content) }} />;
};

export default Page;
