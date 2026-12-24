import { readSnapshot } from '@/helpers/bitcoinSnapshot';
import BitcoinView from '@/views/bitcoin';
import Messages from '../../../../intl/Messages';
import { toolMessages } from '../../../../intl/pageMessages';

export const revalidate = 300;

const Page = async ({ params }: { params: Promise<{ lang: string }> }) => {
    const { lang } = await params;

    return (
        <Messages locale={lang} messages={toolMessages(lang, 'bitcoin')}>
            <BitcoinView snapshot={await readSnapshot()} />
        </Messages>
    );
};

export default Page;
