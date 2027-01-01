import React from 'react';
import { Link, usePublicPath } from '@/navigation';
import { useIntl } from 'react-intl';
import type { StaticImageData } from 'next/image';
import Bounce from '@/components/Dock/Bounce';
import Icon from '@/components/Dock/Icon';
import type { Tool } from '@/constants/navMenu';
import { useWindows } from '@/context/windows';
import { clx } from '@/helpers';
import styles from './folder.module.css';
import labels from '../label.module.css';

type Props = {
    label: string;
    img: StaticImageData;
    tools: Array<Tool>;
};

const PANEL_ID = 'dock-tools-panel';

/**
 * A Dock folder: one slot that opens a small panel above the Dock listing the tools.
 *
 * It is not a route. The page of each tool stays the canonical entry, so the folder
 * must not take a URL of its own or appear in the sitemap.
 *
 * The panel is always in the DOM and only `hidden` when closed, so its anchors are in the server
 * HTML. That is how `/next-leak` is reachable from the home page today, and a panel that only
 * existed after hydration would take that away from the new page.
 */
const Folder = ({ label, img, tools }: Props) => {
    const { formatMessage: f } = useIntl();
    const { front, statusOf, toggle } = useWindows();
    const path = usePublicPath();
    const [open, setOpen] = React.useState(false);
    const trigger = React.useRef<HTMLButtonElement>(null);
    const wrapper = React.useRef<HTMLDivElement>(null);
    const statuses = tools.map(({ app }) => statusOf(app));
    const running = (['open', 'minimised'] as const).find((status) => statuses.includes(status));

    // A route change means the panel did its job, or the user left by other means.
    React.useEffect(() => {
        setOpen(false);
    }, [path]);

    React.useEffect(() => {
        if (!open) return undefined;
        const onPointerDown = (event: MouseEvent) => {
            if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            setOpen(false);
            // Escape returns focus to the trigger; otherwise it lands on <body>.
            trigger.current?.focus();
        };
        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [open]);

    return (
        <div
            className={styles.folder}
            ref={wrapper}
            onBlur={(event) => {
                // Tab went on: the panel would stay over the page.
                if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
            }}
        >
            <button
                ref={trigger}
                type="button"
                className={clx(labels.item, styles.trigger)}
                aria-label={running && f({ id: `dock.state.${running}` }, { name: label })}
                data-dock-app={tools.map(({ app }) => app).join(' ')}
                aria-expanded={open}
                aria-controls={PANEL_ID}
                onClick={() => setOpen((was) => !was)}
            >
                <Icon src={img} alt="" />
                <span className={labels.label}>{label}</span>
            </button>
            <ul id={PANEL_ID} hidden={!open} className={clx(styles.panel, open ? styles.opened : '')}>
                {tools.map(({ app, labelId, link, testId }) => {
                    const label = f({ id: labelId });
                    const status = statusOf(app);
                    return (
                        <li key={link} data-testid={`tools-${testId}`}>
                            <Link
                                href={link}
                                draggable={false}
                                className={clx(
                                    styles.entry,
                                    status === 'closed' ? '' : styles.running,
                                    app === front ? styles.current : '',
                                )}
                                aria-label={
                                    status === 'closed' ? undefined : f({ id: `dock.state.${status}` }, { name: label })
                                }
                                aria-current={app === front ? 'page' : undefined}
                                onNavigate={(event) => {
                                    setOpen(false);
                                    if (toggle(app)) event.preventDefault();
                                }}
                            >
                                {label}
                                <Bounce />
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};

export default Folder;
