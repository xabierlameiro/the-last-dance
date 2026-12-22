import { nextCoverage } from '@/constants/nextCoverage';
import { readLatestVersion } from '@/helpers/latestVersion';
import NextCoverage from '@/views/next-coverage';

export const revalidate = 3600;

const Page = async () => (
    <NextCoverage latestVersion={await readLatestVersion('next-coverage', nextCoverage.checkedVersion)} />
);

export default Page;
