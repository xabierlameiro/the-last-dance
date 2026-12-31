import PostSheet from '@/components/PostDocument/PostSheet';
import { nextLeak } from '@/constants/nextLeak';

/** The post of the tool, opened from its page. The folder has the slug of `nextLeak.post.gl`. */
const Page = () => <PostSheet lang="gl" href={nextLeak.post.gl.href} />;

// The Amplify adapter cannot write the rule of an intercepting route that is a file.
export const revalidate = 604800;

export default Page;
