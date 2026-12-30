'use client';

import React from 'react';
import { useSelectedLayoutSegments } from 'next/navigation';
import ControlButtons from '@/components/ControlButtons';
import styles from '@/styles/legal.module.css';
import SearchInput from '@/components/SearchInput';
import { BiCookie } from 'react-icons/bi';
import { VscLaw } from 'react-icons/vsc';
import { MdOutlinePrivacyTip } from 'react-icons/md';
import { useIntl } from 'react-intl';
import { Link } from '@/navigation';
import SidesShift from '@/components/SidesShift';
import WindowContent from '@/components/Window/Content';
import useSideShift from '@/hooks/useSideShift';
import { clx, readableSegment } from '@/helpers';

/**
 * The window of the legal documents, which stays from one to another. It belongs to the layout, so the open
 * document comes from the URL.
 */
const Legal = ({ children }: { children: React.ReactNode }) => {
    const [slug] = (useSelectedLayoutSegments() ?? []).map(readableSegment);
    const { formatMessage: f } = useIntl();
    const { left, onSideShiftLeft, toggleLeft } = useSideShift();

    const links = [
        {
            title: f({ id: 'legal.cookies-policy' }),
            href: '/legal/cookies-policy',
            icon: <BiCookie />,
        },
        {
            title: f({ id: 'legal.legal-notice' }),
            href: '/legal/legal-notice',
            icon: <VscLaw />,
        },
        {
            title: f({ id: 'legal.privacy-policy' }),
            href: '/legal/privacy-policy',
            icon: <MdOutlinePrivacyTip />,
        },
    ];

    return (
        <WindowContent
            className={styles.frame}
            body={
                <div className={clx(styles.container, left ? styles.open : '')} onTouchStart={onSideShiftLeft}>
                    <nav className={styles.nav} aria-label={f({ id: 'nav.legal' })}>
                        <SidesShift
                            className={styles.handle}
                            handleClick={toggleLeft}
                            label={f({ id: 'nav.legal' })}
                            expanded={left}
                        />
                        <div className={styles.documents}>
                            <ControlButtons />
                            <SearchInput placeHolderText={f({ id: 'legal.search-placeholder' })} />
                            <span className={styles.title}>{f({ id: 'legal.title' })}</span>
                            <ul>
                                {links.map((link) => {
                                    /*
                                     * SDD-L08: which item is highlighted comes from the URL now.
                                     * It was `useState(0)`, initialised to the first item and only
                                     * ever changed by an in-page click — so arriving at
                                     * /legal/privacy-policy from anywhere else (a link, a bookmark,
                                     * a search result, a full reload) highlighted "Cookies Policy"
                                     * while the reader looked at the privacy document. State that
                                     * mirrors the route belongs to the route.
                                     */
                                    const isCurrent = link.href === `/legal/${slug}`;
                                    return (
                                        /* SDD-L05: handler moved from the <li> to the <Link>, as in the Dock —
                                           a list item is not an interaction target, and on the <li> it fired
                                           for clicks in the row's padding where no link exists. */
                                        <li key={link.href} className={isCurrent ? styles.selected : ''}>
                                            <Link href={link.href} aria-current={isCurrent ? 'page' : undefined}>
                                                {link.icon}
                                                <span>{link.title}</span>
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    </nav>
                    {children}
                </div>
            }
        />
    );
};

export default Legal;
