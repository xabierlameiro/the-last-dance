import PostSheet from '@/components/PostDocument/PostSheet';
import { nextLeak } from '@/constants/nextLeak';

/** The post of the tool, opened from its page. The folder has the slug of `nextLeak.post.es`. */
const Page = () => <PostSheet lang="es" href={nextLeak.post.es.href} />;

export default Page;
