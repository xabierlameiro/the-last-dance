'use client';

import { useIntl } from 'react-intl';
import { Link } from '@/navigation';
import ControlButtons from '@/components/ControlButtons';
import SEO from '@/components/SEO';
import WindowContent from '@/components/Window/Content';
import { useWindow } from '@/context/windows';
import styles from '@/styles/error.module.css';

const ErrorPage = ({ status }: { status: '404' | '500' }) => {
    const { formatMessage: f } = useIntl();
    const isFront = useWindow()?.isFront ?? true;

    return (
        <>
            <SEO
                meta={{
                    title: status,
                    description: f({ id: `error.${status}.message` }),
                    noindex: true,
                }}
            />
            {/* SDD-L05: this page rendered with no heading at all, so heading navigation found
                nothing and the document had no programmatic title. The window chrome is the visual
                title in this design, so the <h1> is visually hidden rather than bolted on. */}
            {isFront && <h1 className="visuallyHidden">{f({ id: `error.${status}.title` })}</h1>}
            <WindowContent
                withPadding
                header={<ControlButtons />}
                body={
                    /* SDD-L08: was hardcoded English on a trilingual site, and offered no way out —
                       a visitor who landed here had the Dock and nothing else. The message now says
                       what happened; the link says what to do about it. */
                    <div className={styles.body}>
                        <p>{f({ id: `error.${status}.message` })}</p>
                        <Link href="/" className={styles.home}>
                            {f({ id: 'error.home' })}
                        </Link>
                    </div>
                }
            />
        </>
    );
};

export default ErrorPage;
