import React from 'react';
import SEO from '@/components/SEO';
import Dialog from '@/components/Dialog';
import ControlButtons from '@/components/ControlButtons';
import { AiFillFolder } from 'react-icons/ai';
import styles from '@/styles/comments.module.css';
import Data from '../../data/comments/index.mdx';
import { useIntl } from 'react-intl';

const Comments = () => {
    const dialogRef = React.useRef<HTMLDivElement>(null);
    const { formatMessage: f } = useIntl();
    const [height, setHeight] = React.useState(0);
    const [width, setWidth] = React.useState(0);

    React.useEffect(() => {
        if (dialogRef.current) {
            setHeight(dialogRef.current.clientHeight);
            setWidth(dialogRef.current.clientWidth);
        }
    }, [dialogRef]);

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
            <h1 className="visuallyHidden">{f({ id: 'comments.seo.title' })}</h1>
            <Dialog
                open
                modalMode
                className="comments"
                dialogRef={dialogRef}
                header={
                    <div className={styles.header}>
                        <ControlButtons />

                        <div>
                            <AiFillFolder />
                            xabier.lameirocardama - bash - {width}x{height}
                        </div>
                    </div>
                }
                body={<Data />}
            />
        </>
    );
};

export { getStaticProps } from '@/helpers/staticPage';

export default Comments;
