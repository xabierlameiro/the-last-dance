'use client';

import React from 'react';
import SEO from '@/components/SEO';
import WindowContent from '@/components/Window/Content';
import ControlButtons from '@/components/ControlButtons';
import { AiFillFolder } from 'react-icons/ai';
import styles from '@/styles/comments.module.css';
import { useIntl } from 'react-intl';
import { useWindow } from '@/context/windows';

const Comments = ({ children }: { children: React.ReactNode }) => {
    const isFront = useWindow()?.isFront ?? true;
    const content = React.useRef<HTMLDivElement>(null);
    const { formatMessage: f } = useIntl();
    const [size, setSize] = React.useState('');

    React.useEffect(() => {
        const node = content.current;
        if (!node) return undefined;
        // The layout size, which the launch of the window does not scale.
        const observer = new ResizeObserver(() => setSize(` - ${node.offsetWidth}x${node.offsetHeight}`));
        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    return (
        <>
            <SEO
                meta={{
                    title: f({ id: 'comments.seo.title' }),
                    description: f({ id: 'comments.seo.description' }),
                    // SDD-L04: both this page and /settings were indexed by Google while being
                    // excluded from the sitemap — content-free UI demos ranking under the brand and
                    // diluting site-quality signals. /survey already did this correctly, so the
                    // pattern existed and these two just never got it.
                    noindex: true,
                }}
            />

            {/* SDD-L05: this page rendered with no heading at all, so heading navigation found
                nothing and the document had no programmatic title. The window chrome is the visual
                title in this design, so the <h1> is visually hidden rather than bolted on. */}
            {isFront && <h1 className="visuallyHidden">{f({ id: 'comments.seo.title' })}</h1>}
            <WindowContent
                ref={content}
                header={
                    <div className={styles.header}>
                        <ControlButtons />

                        <div>
                            <AiFillFolder />
                            xabier.lameirocardama - bash{size}
                        </div>
                    </div>
                }
                body={children}
            />
        </>
    );
};

export default Comments;
