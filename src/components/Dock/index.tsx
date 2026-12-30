import React from 'react';
import { menu } from '@/constants/navMenu';
import Bounce from '@/components/Dock/Bounce';
import Icon from '@/components/Dock/Icon';
import Folder from '@/components/Dock/Folder';
import { appOf, appOfLink } from '@/constants/apps';
import { Link, useLocale, useRoute } from '@/navigation';
import { useWindows } from '@/context/windows';
import styles from './dock.module.css';
import usePeek from './usePeek';
import labels from './label.module.css';
import { clx } from '@/helpers';
import { useIntl } from 'react-intl';

/**
 * @description This component is the dock that appears on the bottom of the screen
 * @returns JSX.Element
 */
const Dock = () => {
    const locale = useLocale();
    const { formatMessage: f } = useIntl();
    const { front, statusOf, toggle } = useWindows();
    const route = useRoute();
    const dock = React.useRef<HTMLElement>(null);
    usePeek(dock);
    // Notes: `/blog` goes on to the newest post.
    const redirecting = appOf(route) ? undefined : appOfLink(route);

    return (
        <>
            <nav ref={dock} className={styles.dock} data-testid="dock" aria-label={f({ id: 'nav.applications' })}>
                <ul>
                    {menu.map(({ link, img, labelId, shortLabelId, testId, tools }, index) => {
                        const label = f({ id: labelId });
                        const href = (typeof link === 'object' ? link[locale as keyof typeof link] : link) ?? '/';
                        const app = appOfLink(href);
                        const status = app ? statusOf(app) : 'closed';
                        const isRunning = tools
                            ? tools.some((tool) => statusOf(tool.app) !== 'closed')
                            : status !== 'closed';
                        return (
                            <li key={index} className={clx(isRunning ? styles.running : '')} data-testid={testId}>
                                {tools ? (
                                    <Folder label={label} img={img} tools={tools} />
                                ) : (
                                    <Link
                                        href={href}
                                        data-dock-app={app}
                                        aria-label={
                                            status === 'closed'
                                                ? label
                                                : f({ id: `dock.state.${status}` }, { name: label })
                                        }
                                        aria-current={app === front ? 'page' : undefined}
                                        onClick={(event) => {
                                            // The second click of a double one would undo the first.
                                            if (event.detail > 1) event.preventDefault();
                                        }}
                                        onNavigate={(event) => {
                                            if (app && toggle(app)) event.preventDefault();
                                        }}
                                        draggable={false}
                                        className={clx(labels.item, shortLabelId ? labels.hasShortLabel : '')}
                                    >
                                        {/*
                                         * SDD-L08: the icon's alt is empty and the label below carries
                                         * the name instead. With both, a screen reader announced the
                                         * destination twice per item; with only the alt, a touch user
                                         * saw nothing at all, since the hover cue sits behind
                                         * `@media (hover: hover)`.
                                         */}
                                        <Icon src={img} alt="" />
                                        <span className={labels.label}>{label}</span>
                                        {shortLabelId && (
                                            <span className={clx(labels.label, labels.shortLabel)} aria-hidden="true">
                                                {f({ id: shortLabelId })}
                                            </span>
                                        )}
                                        <Bounce isRedirecting={status === 'closed' && app === redirecting} />
                                    </Link>
                                )}
                            </li>
                        );
                    })}
                </ul>
            </nav>
        </>
    );
};

export default Dock;
