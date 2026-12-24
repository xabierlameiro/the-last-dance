import React from 'react';
import { useIntl } from 'react-intl';
import { BsCpu, BsFileText, BsGraphUp, BsHddNetwork } from 'react-icons/bs';
import { clx } from '@/helpers';
import type { BitcoinSnapshot } from '../../types/bitcoin';
import type { GoodSide } from './Chart';
import { Sparkline } from './Chart';
import { createFigures, NO_FIGURE, show, valueOf } from './figures';
import { NoDataChip, ReadingChip } from './parts';
import { priceTone } from './Overview';
import { readSignals } from './signals';
import styles from './bitcoin.module.css';

export const MORE = [
    { slug: 'technical', Icon: BsGraphUp },
    { slug: 'network', Icon: BsHddNetwork },
    { slug: 'outlook', Icon: BsCpu },
    { slug: 'sources', Icon: BsFileText },
] as const;

/** Days of the small line. */
const SPARK_DAYS = 90;

type RowProps = {
    slug: string;
    name: string;
    detail: string;
    figure: string;
    chip: React.ReactNode;
    series: React.ComponentProps<typeof Sparkline>['series'];
    bars?: GoodSide;
    tone?: string;
};

const useSelection = (selected: string) => (slug: string) => ({
    href: `#${slug}`,
    className: clx(styles.row, slug === selected ? styles.selected : ''),
    'aria-current': slug === selected ? ('true' as const) : undefined,
});

/** Up and down go through the rows. Beside the detail they open it too, as in macOS; alone, Enter does. */
const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    const rows = [...event.currentTarget.querySelectorAll<HTMLAnchorElement>('a')];
    const current = rows.findIndex((row) => row === document.activeElement);
    const moves: Partial<Record<string, number>> = {
        ArrowDown: current + 1,
        ArrowUp: current - 1,
        Home: 0,
        End: rows.length - 1,
    };
    const move = moves[event.key];
    if (move === undefined || current < 0) return;
    event.preventDefault();
    const row = rows[(move + rows.length) % rows.length];
    row?.focus();
    // `replace`, so that going down the list does not fill the browser's history.
    if (row && window.matchMedia?.('(min-width: 769px)').matches) window.location.replace(row.hash);
};

const List = ({ snapshot, selected }: { snapshot: BitcoinSnapshot; selected: string }) => {
    const intl = useIntl();
    const { formatMessage: f } = intl;
    const figures = createFigures(intl);
    const linkTo = useSelection(selected);
    const { spot, change_24h: change } = snapshot.price;
    const rose = valueOf(change);

    const rows: RowProps[] = [
        {
            slug: 'bitcoin',
            name: 'Bitcoin',
            detail: 'BTC / USD',
            figure: show(spot, figures.dollars),
            chip:
                rose === null ? (
                    <NoDataChip />
                ) : (
                    <span className={clx(styles.chip, rose < 0 ? styles.bad : styles.good)}>
                        {figures.signedPercent(rose)}
                    </span>
                ),
            series: snapshot.history.price,
            tone: priceTone(rose),
        },
        ...readSignals(snapshot).map(({ slug, key, signal, figure, write, series, bars }) => ({
            slug,
            name: f({ id: `bitcoin.${key}.name` }),
            detail: f(
                { id: 'bitcoin.weight' },
                { span: f({ id: `bitcoin.${key}.span` }), weight: figures.percent(signal.weight_pct, 0) },
            ),
            figure: figure.status === 'unavailable' ? NO_FIGURE : write(figures)(figure.value),
            chip: <ReadingChip reading={signal} />,
            series,
            bars,
        })),
    ];

    return (
        // The keys only move between the links inside, which work without them.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
        <nav aria-label={f({ id: 'bitcoin.signals' })} onKeyDown={onKeyDown}>
            <ul className={styles.rows}>
                {rows.map(({ slug, name, detail, figure, chip, series, bars, tone }) => (
                    <li key={slug}>
                        <a {...linkTo(slug)}>
                            <span className={styles.rowName}>
                                <strong>{name}</strong>
                                <small>{detail}</small>
                            </span>
                            <span className={clx(styles.rowLine, tone)}>
                                <Sparkline series={series && series.slice(-SPARK_DAYS)} bars={bars} />
                            </span>
                            <span className={styles.rowFigure}>
                                <span>{figure}</span>
                                {chip}
                            </span>
                        </a>
                    </li>
                ))}
            </ul>
            <p className={styles.more}>{f({ id: 'bitcoin.more' })}</p>
            <ul className={styles.rows}>
                {MORE.map(({ slug, Icon }) => (
                    <li key={slug}>
                        <a {...linkTo(slug)}>
                            <Icon aria-hidden="true" />
                            <span>{f({ id: `bitcoin.nav.${slug}` })}</span>
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    );
};

export default List;
