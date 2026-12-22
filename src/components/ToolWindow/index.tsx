import React from 'react';
import { useIntl } from 'react-intl';
import { useRouter } from 'next/router';
import type { IconType } from 'react-icons';
import { BsCheck2, BsClipboard } from 'react-icons/bs';
import Dialog from '@/components/Dialog';
import ControlButtons from '@/components/ControlButtons';
import { clx } from '@/helpers';
import styles from './toolWindow.module.css';

export type ToolSection<Id extends string = string> = {
    readonly id: Id;
    readonly labelId: string;
    readonly Icon: IconType;
};

type TitlebarProps = {
    /** The package name. It is the window's title and the prefix of every tab and panel id. */
    name: string;
    /** Prefix of the tool's messages: `nextLeak` reads `nextLeak.pitch`, `nextLeak.copy`… */
    messages: string;
    version: string;
    install: string;
};

type Props<Id extends string> = TitlebarProps & {
    sections: ReadonlyArray<ToolSection<Id>>;
    initialSection: Id;
    panels: Record<Id, React.ReactNode>;
    /** The status bar: what the page shows on the left, when it was checked on the right. */
    status: [React.ReactNode, React.ReactNode];
};

const Titlebar = ({ name, messages, version, install }: TitlebarProps) => {
    const { formatMessage: f, locale } = useIntl();
    const router = useRouter();
    const [copied, setCopied] = React.useState(false);

    React.useEffect(() => {
        if (!copied) return undefined;
        const timer = window.setTimeout(() => setCopied(false), 2000);
        return () => window.clearTimeout(timer);
    }, [copied]);

    // Same exit as /settings: a client-side push that keeps the visitor's language.
    const close = () => {
        router.push('/', '/', { locale: router.locale ?? locale });
    };

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(install);
            setCopied(true);
        } catch {
            // No clipboard (insecure context, denied permission): the command stays selectable.
        }
    };

    return (
        <div className={styles.titlebar}>
            <div className={styles.toolbar}>
                <ControlButtons disabled onClickClose={close} onClickMinimise={close} />
                <div className={styles.appName}>
                    <span className={styles.appTitle}>{name}</span>
                    <span className={styles.appVersion}>{`${version} · CLI`}</span>
                </div>
                <div className={styles.install}>
                    <code className={styles.command}>{install}</code>
                    <button
                        type="button"
                        className={styles.copyButton}
                        onClick={copy}
                        aria-label={f({ id: `${messages}.copyLabel` }, { command: install })}
                    >
                        {copied ? (
                            <BsCheck2 aria-hidden="true" className={styles.copyIcon} />
                        ) : (
                            <BsClipboard aria-hidden="true" className={styles.copyIcon} />
                        )}
                        <span aria-live="polite">{f({ id: `${messages}.${copied ? 'copied' : 'copy'}` })}</span>
                    </button>
                </div>
            </div>
            <p className={styles.pitch}>{f({ id: `${messages}.pitch` })}</p>
        </div>
    );
};

/**
 * @description The window of a tool page (/next-leak, /next-coverage, /dotenv-codegen): title bar with
 * the install command, sidebar of sections, one panel per section and a status bar.
 *
 * Every panel is in the server HTML, inactive ones `hidden`, so crawlers and no-JS readers get them all.
 */
const ToolWindow = <Id extends string>({
    name,
    messages,
    version,
    install,
    sections,
    initialSection,
    panels,
    status,
}: Props<Id>) => {
    const { formatMessage: f } = useIntl();
    const [section, setSection] = React.useState<Id>(initialSection);
    const tabs = React.useRef<Array<HTMLButtonElement | null>>([]);
    const tabId = (id: Id) => `${name}-tab-${id}`;
    const panelId = (id: Id) => `${name}-panel-${id}`;

    // WAI-ARIA tabs: arrows move and select, Home/End jump. The list is vertical on desktop and
    // horizontal on a phone, so both axes move.
    const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
        const current = sections.findIndex(({ id }) => id === section);
        const moves: Partial<Record<string, number>> = {
            ArrowDown: current + 1,
            ArrowRight: current + 1,
            ArrowUp: current - 1,
            ArrowLeft: current - 1,
            Home: 0,
            End: sections.length - 1,
        };
        const move = moves[event.key];
        if (move === undefined) return;
        event.preventDefault();
        const next = (move + sections.length) % sections.length;
        const target = sections[next];
        if (!target) return;
        setSection(target.id);
        tabs.current[next]?.focus();
    };

    return (
        <Dialog
            open
            modalMode
            large
            label={name}
            header={<Titlebar name={name} messages={messages} version={version} install={install} />}
            body={
                <div className={styles.body}>
                    <div className={styles.sidebar}>
                        <p className={styles.sidebarTitle} aria-hidden="true">
                            {f({ id: `${messages}.sections` })}
                        </p>
                        <div role="tablist" aria-label={f({ id: `${messages}.sections` })} className={styles.tabs}>
                            {sections.map(({ id, labelId, Icon }, i) => (
                                <button
                                    key={id}
                                    ref={(node) => {
                                        tabs.current[i] = node;
                                    }}
                                    type="button"
                                    role="tab"
                                    id={tabId(id)}
                                    aria-selected={id === section}
                                    aria-controls={panelId(id)}
                                    tabIndex={id === section ? 0 : -1}
                                    className={clx(styles.tab, id === section ? styles.selected : '')}
                                    onClick={() => setSection(id)}
                                    onKeyDown={onKeyDown}
                                >
                                    <Icon aria-hidden="true" className={styles.tabIcon} />
                                    <span>{f({ id: labelId })}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                    {sections.map(({ id }) => (
                        <div
                            key={id}
                            role="tabpanel"
                            id={panelId(id)}
                            aria-labelledby={tabId(id)}
                            hidden={id !== section}
                            className={styles.panel}
                        >
                            {panels[id]}
                        </div>
                    ))}
                </div>
            }
            footer={
                <div className={styles.statusbar}>
                    <span>{status[0]}</span>
                    <span>{status[1]}</span>
                </div>
            }
        />
    );
};

export default ToolWindow;
