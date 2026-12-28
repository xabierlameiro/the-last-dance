import { nextCoverage } from '@/constants/nextCoverage';
import { readLatestVersion } from '@/helpers/latestVersion';
import NextCoverage from '@/views/next-coverage';
import Messages from '../../../../intl/Messages';
import { toolMessages } from '../../../../intl/pageMessages';

export const revalidate = 3600;

const Page = async ({ params }: { params: Promise<{ lang: string }> }) => {
    const { lang } = await params;

    return (
        <Messages locale={lang} messages={toolMessages(lang, 'nextCoverage')}>
            <NextCoverage latestVersion={await readLatestVersion('next-coverage', nextCoverage.checkedVersion)} />
        </Messages>
    );
};

export default Page;
