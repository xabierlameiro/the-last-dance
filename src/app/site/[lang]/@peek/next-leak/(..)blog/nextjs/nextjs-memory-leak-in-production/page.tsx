import PostSheet from '@/components/PostDocument/PostSheet';
import { nextLeak } from '@/constants/nextLeak';

/** The post of the tool, opened from its page. The folder has the slug of `nextLeak.post.en`. */
const Page = () => <PostSheet lang="en" href={nextLeak.post.en.href} />;

// The Amplify adapter cannot write the rule of an intercepting route that is a file.
export const revalidate = 604800;

export default Page;
