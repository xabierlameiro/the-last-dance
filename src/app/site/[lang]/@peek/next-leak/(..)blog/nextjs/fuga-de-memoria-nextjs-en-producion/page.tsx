import PostSheet from '@/components/PostDocument/PostSheet';
import { nextLeak } from '@/constants/nextLeak';

/** The post of the tool, opened from its page. The folder has the slug of `nextLeak.post.gl`. */
const Page = () => <PostSheet lang="gl" href={nextLeak.post.gl.href} />;

export default Page;
