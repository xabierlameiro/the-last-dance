import { dotenvCodegen } from '@/constants/dotenvCodegen';
import { readLatestVersion } from '@/helpers/latestVersion';
import DotenvCodegen from '@/views/dotenv-codegen';

export const revalidate = 3600;

const Page = async () => (
    <DotenvCodegen latestVersion={await readLatestVersion('dotenv-codegen', dotenvCodegen.checkedVersion)} />
);

export default Page;
