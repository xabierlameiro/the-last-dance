import { notFound, permanentRedirect } from 'next/navigation';
import { PostMdx } from '@/components/Mdx';
import { readPostPage, translationsOf } from '@/helpers/postPage';
import Post from '@/views/post';

type Props = { lang: string; category: string; slug: string };

/** @description A post as `/blog/<category>/<slug>` answers it: in its window and in a sheet. */
const PostDocument = ({ lang, category, slug }: Props) => {
    const page = readPostPage({ category, slug: decodeURIComponent(slug) }, lang);

    if (!page) notFound();
    if (page.redirectTo !== undefined) permanentRedirect(encodeURI(page.redirectTo));

    const { content, meta } = page.post;
    return (
        <Post meta={meta} translations={translationsOf(meta)}>
            <PostMdx source={content} date={meta.date} />
        </Post>
    );
};

export default PostDocument;
