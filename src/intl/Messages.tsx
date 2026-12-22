'use client';

import React from 'react';
import { createIntl, createIntlCache, IntlContext, RawIntlProvider, type IntlConfig } from 'react-intl';
import { createGalicianIntl } from './galician';

const cache = createIntlCache();

/**
 * Every error and not only some: this used to discard `MISSING_TRANSLATION` too, and missing strings
 * piled up without a warning. A reader can do nothing with it, so production stays quiet.
 */
const reportError: IntlConfig['onError'] = (error) => {
    if (process.env.NODE_ENV === 'production') return;
    console.error(`[intl:${error.code}] ${error.message}`);
};

type Props = { children: React.ReactNode; locale: string; messages: Record<string, string> };

/**
 * The messages for what is inside, on top of the ones outside.
 *
 * Built here rather than by `IntlProvider`, which can only hand the locale to the native `Intl`. Chromium
 * has no Galician data, so on /gl that meant the browser's language: see `galician.ts`.
 */
const Messages = ({ children, locale, messages }: Props) => {
    const outer = React.useContext(IntlContext) as { messages?: object } | null;
    const config = { messages: { ...outer?.messages, ...messages }, onError: reportError };
    const intl = locale === 'gl' ? createGalicianIntl(config, cache) : createIntl({ ...config, locale }, cache);

    return <RawIntlProvider value={intl}>{children}</RawIntlProvider>;
};

export default Messages;
