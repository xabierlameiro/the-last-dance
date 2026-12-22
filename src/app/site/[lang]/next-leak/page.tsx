import { nextLeak } from '@/constants/nextLeak';
import { readLatestVersion } from '@/helpers/latestVersion';
import NextLeak from '@/views/next-leak';
import Messages from '../../../../intl/Messages';
import { toolMessages } from '../../../../intl/pageMessages';

export const revalidate = 3600;

const Page = async ({ params }: { params: Promise<{ lang: string }> }) => {
    const { lang } = await params;

    return (
        <Messages locale={lang} messages={toolMessages(lang, 'nextLeak')}>
            <NextLeak latestVersion={await readLatestVersion('next-leak', nextLeak.checkedVersion)} />
        </Messages>
    );
};

export default Page;
