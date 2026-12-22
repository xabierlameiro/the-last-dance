import { nextLeak } from '@/constants/nextLeak';
import { readLatestVersion } from '@/helpers/latestVersion';
import NextLeak from '@/views/next-leak';

export const revalidate = 3600;

const Page = async () => <NextLeak latestVersion={await readLatestVersion('next-leak', nextLeak.checkedVersion)} />;

export default Page;
