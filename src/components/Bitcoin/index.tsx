import React from 'react';
import { useIntl } from 'react-intl';
import { BsChevronLeft } from 'react-icons/bs';
import ControlButtons from '@/components/ControlButtons';
import Dialog from '@/components/Dialog';
import { clx } from '@/helpers';
import { useNavigate } from '@/navigation';
import type { BitcoinSnapshot } from '../../types/bitcoin';
import Balance from './Balance';
import { createFigures } from './figures';
import List from './List';
import { Network, Outlook, Sources, Technical } from './More';
import Overview from './Overview';
import { readSignals } from './signals';
import SignalPanel from './SignalPanel';
import styles from './bitcoin.module.css';

const subscribeToHash = (onChange: () => void) => {
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
};

/** What the address asks for. The server does not see it. */
const useHash = () =>
    React.useSyncExternalStore(
        subscribeToHash,
        () => window.location.hash.slice(1),
        () => '',
    );

const HOME = 'bitcoin';
const rowOf = (slug: string) => document.querySelector<HTMLElement>(`a[href="#${slug}"]`);

/** On a phone the pressed link leaves the screen with its half of the window, and the focus with it. */
const useFocusAcrossViews = (slug: string | null) => {
    const previous = React.useRef<string | null>(null);
    React.useEffect(() => {
        const from = previous.current;
        previous.current = slug;
        const focused = document.activeElement;
        if (from === slug || !(focused instanceof HTMLElement)) return;
        if (focused === document.body || focused.offsetParent) return;
        const target = slug ? document.querySelector<HTMLElement>(`#panel-${slug} h2`) : from && rowOf(from);
        if (target) target.focus();
    }, [slug]);
};

type Props = { snapshot: BitcoinSnapshot; late: boolean };

const Panes = ({ snapshot, late }: Props) => {
    const intl = useIntl();
    const { formatMessage: f } = intl;
    const figures = createFigures(intl);
    const hash = useHash();
    const { spot } = snapshot.price;

    const panels = [
        { slug: HOME, content: (active: boolean) => <Overview snapshot={snapshot} active={active} /> },
        ...readSignals(snapshot).map((view) => ({
            slug: view.slug,
            content: (active: boolean) => <SignalPanel snapshot={snapshot} view={view} active={active} />,
        })),
        { slug: 'technical', content: () => <Technical snapshot={snapshot} /> },
        { slug: 'network', content: () => <Network snapshot={snapshot} /> },
        { slug: 'outlook', content: () => <Outlook snapshot={snapshot} /> },
        { slug: 'sources', content: () => <Sources snapshot={snapshot} /> },
    ];
    /** Null is the list alone, which only a phone shows. */
    const chosen = panels.some(({ slug }) => slug === hash) ? hash : null;
    const selected = chosen ?? HOME;
    useFocusAcrossViews(chosen);

    const detail = React.useRef<HTMLDivElement>(null);
    // The details share the box that scrolls.
    React.useLayoutEffect(() => {
        if (detail.current) detail.current.scrollTop = 0;
    }, [selected]);

    const priceAt = spot.status === 'unavailable' ? null : spot.observed_at;

    return (
        <div className={clx(styles.panes, chosen ? styles.showsDetail : '')}>
            {/* There from the start, or its text would not be announced. */}
            <div role="status" className={styles.status}>
                {late && priceAt && (
                    <p className={styles.late}>{f({ id: 'bitcoin.late' }, { moment: figures.moment(priceAt) })}</p>
                )}
            </div>
            <div className={styles.list}>
                <div className={styles.listTitle}>
                    <strong>Bitcoin</strong>
                    <span>{figures.day(priceAt ?? snapshot.generated_at)}</span>
                </div>
                <div className={styles.listBalance}>
                    <Balance snapshot={snapshot} />
                </div>
                <List snapshot={snapshot} selected={selected} />
                <p className={styles.disclaimer}>{f({ id: 'bitcoin.disclaimer' })}</p>
            </div>
            <div ref={detail} className={styles.detail}>
                {/* On its own on a phone, where the browser's button does the same. */}
                <a href="#list" className={styles.back}>
                    <BsChevronLeft aria-hidden="true" />
                    {f({ id: 'bitcoin.back' })}
                </a>
                {panels.map(({ slug, content }) => (
                    <section key={slug} id={`panel-${slug}`} hidden={slug !== selected} className={styles.panel}>
                        {content(slug === selected)}
                    </section>
                ))}
                <p className={styles.detailDisclaimer}>{f({ id: 'bitcoin.disclaimer' })}</p>
            </div>
        </div>
    );
};

/**
 * @description The Bitcoin window: a list with the price and the seven signals behind the verdict, and the
 * detail of the chosen one. The choice is the hash, so the back button undoes it.
 *
 * Every detail is in the server HTML, inactive ones `hidden`, for crawlers and readers without JavaScript.
 */
const Bitcoin = ({ snapshot, late }: { snapshot: BitcoinSnapshot | null; late: boolean }) => {
    const { formatMessage: f } = useIntl();
    const navigate = useNavigate();
    const close = () => navigate.push('/');

    return (
        <Dialog
            open
            modalMode
            wide
            label="Bitcoin"
            header={
                <div className={styles.controls}>
                    <ControlButtons disabled onClickClose={close} onClickMinimise={close} />
                </div>
            }
            body={
                snapshot ? (
                    <Panes snapshot={snapshot} late={late} />
                ) : (
                    <div className={styles.nothing}>
                        <h2>{f({ id: 'bitcoin.nothing' })}</h2>
                        <p>{f({ id: 'bitcoin.nothing.detail' })}</p>
                    </div>
                )
            }
        />
    );
};

export default Bitcoin;
