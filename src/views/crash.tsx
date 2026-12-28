'use client';

import '../../styles/globals.css';
import { siteMessages } from '../intl/pageMessages';
import ErrorPage from './error';
import Shell from './shell';

/** The 500 page with everything it needs, for when there is no layout to give it. */
const Crash = ({ locale }: { locale: string }) => (
    <Shell locale={locale} messages={siteMessages(locale)}>
        <ErrorPage status="500" />
    </Shell>
);

export default Crash;
