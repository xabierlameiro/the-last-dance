'use client';

import '../../styles/globals.css';
import Window from '@/components/Window';
import { siteMessages } from '@/intl/pageMessages';
import { CrashRouteProvider } from '@/navigation';
import ErrorPage from './error';
import Shell from './shell';

/** The 500 page with everything it needs, for when there is no layout to give it. */
const Crash = ({ locale }: { locale: string }) => (
    <Shell locale={locale} messages={siteMessages(locale)} Route={CrashRouteProvider}>
        <Window app="error">
            <ErrorPage status="500" />
        </Window>
    </Shell>
);

export default Crash;
