'use client';

import dynamic from 'next/dynamic';
import { useLocale } from '@/navigation';

// Apart, because Next downloads this file with every page and the messages come with it.
const Crash = dynamic(() => import('@/views/crash'));

/** The last resort: an error of the layout itself, which takes the whole document with it. */
const GlobalError = () => {
    const locale = useLocale();

    return (
        <html lang={locale} data-theme="light">
            <body>
                <div id="__next">
                    <Crash locale={locale} />
                </div>
            </body>
        </html>
    );
};

export default GlobalError;
