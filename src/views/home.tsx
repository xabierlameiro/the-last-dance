'use client';

import { jsonLdString } from '@/helpers';
import type React from 'react';
import ControlButtons from '@/components/ControlButtons';
import LanguageLinks from '@/components/LanguageLinks';
import VisibilityManager from '@/components/VisibilityManager';
import WindowContent from '@/components/Window/Content';
import { useWindow } from '@/context/windows';
import { useIntl } from 'react-intl';
import SEO from '@/components/SEO';
import styles from '@/styles/home.module.css';
import ProfilePhotoToken from '@/components/ProfilePhotoToken';

/** The two documents of the editor window. */
type Props = { desktop: React.ReactElement; mobile: React.ReactElement };

const Home = ({ desktop, mobile }: Props) => {
    const isFront = useWindow()?.isFront ?? true;
    const { formatMessage: f } = useIntl();

    return (
        <>
            <SEO
                meta={{
                    title: f({ id: 'home.seo.title' }),
                    description: f({ id: 'home.seo.description' }),
                }}
            />
            {isFront && (
                <>
                    {/* Person/WebSite JSON-LD lives once in the layout (SDD-002 D4) — no per-page copies.
                        ProfilePage belongs here and only here: /about used to carry it, but the bio,
                        experience and contact details are the three tabs of this page's editor window,
                        so this URL is the entity page. It must not move to the layout, which would claim
                        every URL on the site is the profile. */}
                    <script
                        data-testid="profilepage-jsonld"
                        type="application/ld+json"
                        key="profilepage-jsonld"
                        // skipcq: JS-0440 - dangerouslySetInnerHTML is safe here for JSON-LD structured data
                        dangerouslySetInnerHTML={{
                            __html: jsonLdString({
                                '@context': 'https://schema.org',
                                '@type': 'ProfilePage',
                                '@id': `${process.env.NEXT_PUBLIC_DOMAIN}/#profilepage`,
                                url: process.env.NEXT_PUBLIC_DOMAIN,
                                mainEntity: { '@id': `${process.env.NEXT_PUBLIC_DOMAIN}/#person` },
                            }),
                        }}
                    />
                    {/* SDD-L05: this page rendered with no heading at all, so heading navigation found
                        nothing and the document had no programmatic title. The window chrome is the visual
                        title in this design, so the <h1> is visually hidden rather than bolted on. */}
                    <h1 className="visuallyHidden">{f({ id: 'home.seo.title' })}</h1>
                </>
            )}
            <WindowContent
                header={
                    <div className={styles.controls}>
                        <ControlButtons />
                    </div>
                }
                body={
                    <>
                        <div className={styles.mobileEditor}>
                            <VisibilityManager hideOnDesktop hideOnTablet>
                                {mobile}
                            </VisibilityManager>
                        </div>
                        <div className={styles.desktopEditor}>
                            <VisibilityManager hideOnMobile>{desktop}</VisibilityManager>
                        </div>
                    </>
                }
                footer={<LanguageLinks />}
            />
            <ProfilePhotoToken />
        </>
    );
};

export default Home;
