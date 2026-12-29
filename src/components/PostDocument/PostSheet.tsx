import Sheet from '@/components/Sheet';
import PostDocument from '.';

type Props = { lang: string; href: string };

/** @description A post over the window that links to it. */
const PostSheet = ({ lang, href }: Props) => {
    const [, , category = '', slug = ''] = href.split('/');

    return (
        <Sheet app="blog" path={href}>
            <PostDocument lang={lang} category={category} slug={slug} />
        </Sheet>
    );
};

export default PostSheet;
