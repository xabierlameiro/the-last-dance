import { dotenvCodegen } from '@/constants/dotenvCodegen';
import { readLatestVersion } from '@/helpers/latestVersion';
import DotenvCodegen from '@/views/dotenv-codegen';
import Messages from '../../../../intl/Messages';
import { toolMessages } from '../../../../intl/pageMessages';

export const revalidate = 3600;

const Page = async ({ params }: { params: Promise<{ lang: string }> }) => {
    const { lang } = await params;

    return (
        <Messages locale={lang} messages={toolMessages(lang, 'dotenvCodegen')}>
            <DotenvCodegen latestVersion={await readLatestVersion('dotenv-codegen', dotenvCodegen.checkedVersion)} />
        </Messages>
    );
};

export default Page;
