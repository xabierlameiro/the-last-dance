'use client';

import '../../styles/globals.css';
import { useLocale } from '@/navigation';
import ErrorPage from '@/views/error';
import Shell from '@/views/shell';

/** The last resort: an error of the layout itself, which takes the whole document with it. */
const GlobalError = () => {
    const locale = useLocale();

    return (
        <html lang={locale} data-theme="light">
            <body>
                <div id="__next">
                    <Shell locale={locale}>
                        <ErrorPage status="500" />
                    </Shell>
                </div>
            </body>
        </html>
    );
};

export default GlobalError;
