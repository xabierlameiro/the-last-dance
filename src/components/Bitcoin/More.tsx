import React from 'react';
import { useIntl } from 'react-intl';
import { clx } from '@/helpers';
import type { BitcoinSnapshot, Reading } from '../../types/bitcoin';
import { createFigures, NO_FIGURE, valueOf } from './figures';
import { Readings, sourcesIn, VerdictChip } from './parts';
import { DOLLAR_RATES } from './signals';
import styles from './bitcoin.module.css';

type Props = { snapshot: BitcoinSnapshot };

const Title = ({ id }: { id: string }) => (
    <h2 className={styles.title} tabIndex={-1}>
        {useIntl().formatMessage({ id })}
    </h2>
);

export const Technical = ({ snapshot }: Props) => {
    const intl = useIntl();
    const { formatMessage: f } = intl;
    const figures = createFigures(intl);
    const { technical, cycle, price } = snapshot;
    const spot = valueOf(price.spot);

    /** How far the price is from an average. */
    const distance = (average: Reading) => {
        const value = valueOf(average);
        if (!value || spot === null) return undefined;
        const gap = (spot / value - 1) * 100;
        return f(
            { id: gap < 0 ? 'bitcoin.technical.below' : 'bitcoin.technical.above' },
            { gap: figures.percent(Math.abs(gap), 1) },
        );
    };
    const average = (labelId: string, reading: Reading) => ({
        labelId,
        reading,
        write: figures.dollars,
        note: distance(reading),
    });

    return (
        <>
            <Title id="bitcoin.nav.technical" />
            <Readings
                snapshot={snapshot}
                titleId="bitcoin.technical.trend"
                rows={[
                    average('bitcoin.row.sma111', technical.sma_111d),
                    average('bitcoin.row.ema200', technical.ema_200d),
                    average('bitcoin.row.sma350', technical.sma_350d),
                    average('bitcoin.row.piCycle', technical.pi_cycle_level),
                ]}
            />
            <Readings
                snapshot={snapshot}
                titleId="bitcoin.technical.momentum"
                rows={[
                    { labelId: 'bitcoin.row.macd', reading: technical.macd_line, write: figures.number },
                    { labelId: 'bitcoin.row.macdHistogram', reading: technical.macd_histogram, write: figures.number },
                    {
                        labelId: 'bitcoin.row.rsi',
                        reading: technical.rsi_14d,
                        write: (value) => figures.number(value, 1),
                    },
                    {
                        labelId: 'bitcoin.row.volumeDelta',
                        reading: technical.volume_delta_24h,
                        write: figures.signedCoins,
                    },
                    {
                        labelId: 'bitcoin.row.riseFromLow',
                        reading: cycle.rise_from_low,
                        write: (value) => figures.signedPercent(value, 1),
                    },
                ]}
            />
            <section>
                <h3>{f({ id: 'bitcoin.halving' })}</h3>
                <p>
                    {f(
                        { id: 'bitcoin.halving.last' },
                        {
                            days: cycle.days_since_halving,
                            day: figures.dayAndYear(cycle.last_halving),
                            block: figures.number(cycle.last_halving_block),
                        },
                    )}{' '}
                    {f(
                        { id: 'bitcoin.halving.next' },
                        { progress: figures.percent(cycle.progress_pct, 0), year: cycle.next_halving.slice(0, 4) },
                    )}
                </p>
            </section>
        </>
    );
};

export const Network = ({ snapshot }: Props) => {
    const intl = useIntl();
    const { formatMessage: f } = intl;
    const figures = createFigures(intl);
    const { onchain } = snapshot;
    const [fastAverage, slowAverage] =
        'hash_rate_sma_30d' in onchain
            ? [onchain.hash_rate_sma_30d, onchain.hash_rate_sma_60d]
            : [onchain.hash_rate_ema_30d, onchain.hash_rate_ema_60d];
    const slow = valueOf(slowAverage);
    const fee = (value: number) => `${figures.number(value, 1)} sat/vB`;

    return (
        <>
            <Title id="bitcoin.nav.network" />
            <Readings
                snapshot={snapshot}
                titleId="bitcoin.network.mining"
                rows={[
                    {
                        labelId: 'bitcoin.row.hashRate',
                        reading: onchain.hash_rate,
                        write: (value) => `${figures.number(value)} EH/s`,
                    },
                    {
                        labelId: 'bitcoin.row.hashRibbon',
                        reading: fastAverage,
                        write: (fast) =>
                            slow === null
                                ? NO_FIGURE
                                : f({ id: fast < slow ? 'bitcoin.hashRibbon.under' : 'bitcoin.hashRibbon.over' }),
                    },
                    {
                        labelId: 'bitcoin.row.difficulty',
                        reading: onchain.difficulty,
                        write: (value) => `${figures.number(value / 1e12, 2)} T`,
                    },
                    {
                        labelId: 'bitcoin.row.nextAdjustment',
                        reading: onchain.next_difficulty_change,
                        write: figures.signedPercent,
                    },
                ]}
            />
            <Readings
                snapshot={snapshot}
                titleId="bitcoin.network.mempool"
                rows={[
                    {
                        labelId: 'bitcoin.row.pending',
                        reading: onchain.pending_transactions,
                        write: figures.number,
                    },
                    { labelId: 'bitcoin.row.feeNext', reading: onchain.fee_next_block, write: fee },
                    { labelId: 'bitcoin.row.feeHour', reading: onchain.fee_one_hour, write: fee },
                    { labelId: 'bitcoin.row.feeMinimum', reading: onchain.fee_minimum, write: fee },
                ]}
            />
        </>
    );
};

/** In words, whether the model does better than always calling the most common direction. */
const useModelRecord = ({ prediction: { record } }: BitcoinSnapshot) => {
    const { formatMessage: f, formatNumber } = useIntl();
    if (record.status === 'unavailable') {
        return f({ id: 'bitcoin.outlook.noRecord' }, { reason: f({ id: `bitcoin.reason.${record.reason}` }) });
    }
    const judged = record.horizons.filter(({ direction }) => direction !== null);
    if (judged.length === 0) return f({ id: 'bitcoin.outlook.unproven' });
    const beaten = judged.filter(({ direction }) => direction?.beats_baseline);
    if (beaten.length === 0) return f({ id: 'bitcoin.outlook.notBeaten' });
    return f({ id: 'bitcoin.outlook.beaten' }, { days: beaten.map(({ days }) => formatNumber(days)).join(', ') });
};

export const Outlook = ({ snapshot }: Props) => {
    const intl = useIntl();
    const { formatMessage: f } = intl;
    const figures = createFigures(intl);
    const { latest, record } = snapshot.prediction;
    const modelRecord = useModelRecord(snapshot);
    const share = (value: number | undefined) => (value === undefined ? NO_FIGURE : figures.percent(value, 0));

    return (
        <>
            <Title id="bitcoin.nav.outlook" />
            {latest.status === 'unavailable' ? (
                <p>{f({ id: 'bitcoin.outlook.none' }, { reason: f({ id: `bitcoin.reason.${latest.reason}` }) })}</p>
            ) : (
                <>
                    <dl className={styles.tiles}>
                        <div>
                            <dt>{f({ id: 'bitcoin.outlook.direction' })}</dt>
                            <dd>
                                <VerdictChip verdict={latest.direction} />
                            </dd>
                            <dd className={styles.note}>
                                {f(
                                    { id: 'bitcoin.outlook.confidence' },
                                    { confidence: figures.percent(latest.stated_confidence_pct, 0) },
                                )}
                            </dd>
                        </div>
                        {latest.targets.map(({ days, low_usd, high_usd }) => (
                            <div key={days}>
                                <dt>{f({ id: 'bitcoin.outlook.target' }, { days })}</dt>
                                <dd>{`${figures.dollars(low_usd)} – ${figures.dollars(high_usd)}`}</dd>
                            </div>
                        ))}
                    </dl>
                    <p className={styles.note}>
                        {f({ id: 'bitcoin.outlook.written' }, { moment: figures.moment(latest.made_at) })}{' '}
                        {latest.price_then_usd !== null &&
                            f({ id: 'bitcoin.outlook.from' }, { price: figures.dollars(latest.price_then_usd) })}
                    </p>
                </>
            )}
            <p>{modelRecord}</p>
            {latest.status === 'available' && latest.is_overtaken && <p>{f({ id: 'bitcoin.outlook.overtaken' })}</p>}
            {latest.status === 'available' && latest.contradicts_confluence && snapshot.confluence.direction && (
                <p>{f({ id: 'bitcoin.outlook.contradicts' })}</p>
            )}
            {record.status === 'available' && (
                <table className={clx(styles.table, styles.funds)}>
                    <caption>
                        {f({ id: 'bitcoin.outlook.record' })} <small>{f({ id: 'bitcoin.outlook.naive' })}</small>
                    </caption>
                    <thead>
                        <tr>
                            {['horizon', 'right', 'guess', 'inRange', 'settled'].map((column) => (
                                <th key={column} scope="col">
                                    {f({ id: `bitcoin.outlook.column.${column}` })}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {record.horizons.map(({ days, direction, range, settled, predictions }) => (
                            <tr key={days}>
                                <th scope="row">{f({ id: 'bitcoin.outlook.days' }, { days })}</th>
                                <td>{share(direction?.right_pct)}</td>
                                <td>{share(direction?.baseline_pct)}</td>
                                <td>{share(range?.in_range_pct)}</td>
                                <td>{f({ id: 'bitcoin.outlook.settled' }, { settled, predictions })}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
            {latest.status === 'available' && (
                <section>
                    <h3>{f({ id: 'bitcoin.outlook.cited' })}</h3>
                    {/* The model writes in English, whatever the page is in. */}
                    <ul lang="en" className={styles.cited}>
                        {[...latest.cited, ...latest.risks].map((text) => (
                            <li key={text}>{text}</li>
                        ))}
                    </ul>
                </section>
            )}
        </>
    );
};

const SECTIONS = ['price', 'institutional', 'macro', 'onchain', 'derivatives', 'technical', 'news'] as const;

export const Sources = ({ snapshot }: Props) => {
    const { formatMessage: f } = useIntl();
    const parts = SECTIONS.map((section) => ({
        section,
        ids: new Set([...sourcesIn(snapshot[section]), ...(section === 'macro' ? DOLLAR_RATES : [])]),
    }));
    const used = snapshot.sources
        .map((source) => ({
            ...source,
            sections: parts.filter(({ ids }) => ids.has(source.id)).map(({ section }) => section),
        }))
        .filter(({ sections }) => sections.length > 0);

    return (
        <>
            <Title id="bitcoin.nav.sources" />
            <table className={styles.table}>
                <caption className="visuallyHidden">{f({ id: 'bitcoin.nav.sources' })}</caption>
                <thead>
                    <tr>
                        {['source', 'usedFor', 'licence'].map((column) => (
                            <th key={column} scope="col">
                                {f({ id: `bitcoin.column.${column}` })}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {used.map(({ id, name, url, license, license_url, notice, sections }) => {
                        const licence = license ?? f({ id: 'bitcoin.licence.terms' });
                        return (
                            <tr key={id}>
                                <th scope="row">
                                    {url ? <a href={url}>{name}</a> : name}
                                    {notice && (
                                        <small lang="en" className={styles.notice}>
                                            {notice}
                                        </small>
                                    )}
                                </th>
                                <td>{sections.map((section) => f({ id: `bitcoin.section.${section}` })).join(', ')}</td>
                                <td>{license_url ? <a href={license_url}>{licence}</a> : licence}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
            <section>
                <h3>{f({ id: 'bitcoin.limits' })}</h3>
                <p>{f({ id: 'bitcoin.limits.days' })}</p>
                <p>{f({ id: 'bitcoin.limits.missing' })}</p>
                <p>{f({ id: 'bitcoin.limits.personal' })}</p>
            </section>
        </>
    );
};
