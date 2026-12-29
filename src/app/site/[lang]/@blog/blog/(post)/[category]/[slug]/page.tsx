import PostDocument from '@/components/PostDocument';
import { getAllPosts } from '@/helpers/fileReader';

type Params = { lang: string; category: string; slug: string };

/** Only the canonical URLs, the ones in the sitemap. The tag renders are built when somebody asks. */
export const generateStaticParams = ({ params: { lang } }: { params: { lang: string } }) =>
    getAllPosts()
        .filter(({ meta }) => meta.locale === lang)
        .map(({ meta }) => ({ category: meta.category.toLowerCase(), slug: meta.slug }));

const Page = async ({ params }: { params: Promise<Params> }) => <PostDocument {...await params} />;

export default Page;
