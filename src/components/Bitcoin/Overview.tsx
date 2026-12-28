import React from 'react';
import { useIntl } from 'react-intl';
import type { BitcoinSnapshot, Series } from '../../types/bitcoin';
import Balance from './Balance';
import ChartPanel from './ChartPanel';
import { createFigures, NO_FIGURE, show, valueOf } from './figures';
import { Credit, sourcesIn, VerdictChip } from './parts';
import { knownValues, type Range } from './series';
import styles from './bitcoin.module.css';

const HOUR_MS = 3_600_000;

/** The price now against the first close on screen. */
const changeOver = (shown: Series, price: number | null) => {
    const [first] = knownValues(shown);
    return first && price !== null ? (price / first - 1) * 100 : null;
};

/** Over the last day and up to 1Y, which is what its history covers. */
export const priceTone = (change: number | null) => (change !== null && change < 0 ? styles.toneBad : styles.toneGood);

const Headlines = ({ snapshot }: { snapshot: BitcoinSnapshot }) => {
    const { formatMessage: f, formatRelativeTime } = useIntl();
    const { headlines } = snapshot.news;
    const foundIn = sourcesIn(headlines);
    // From the snapshot and not from the clock, so that the server and the browser write the same.
    const hoursAgo = (iso: string) =>
        Math.max(0, Math.round((Date.parse(snapshot.generated_at) - Date.parse(iso)) / HOUR_MS));

    return (
        <section>
            <h3>{f({ id: 'bitcoin.headlines' })}</h3>
            {headlines.length === 0 && <p className={styles.note}>{f({ id: 'bitcoin.headlines.none' })}</p>}
            <ul className={styles.headlines}>
                {headlines.map(({ url, title, publisher, published_at, sentiment }) => (
                    <li key={url}>
                        <span lang="en">
                            <a href={url}>{title}</a> <small>{publisher}</small>
                        </span>
                        <span className={styles.headlineAside}>
                            {sentiment && <VerdictChip verdict={sentiment} />}{' '}
                            {formatRelativeTime(-hoursAgo(published_at), 'hour', { numeric: 'auto' })}
                        </span>
                    </li>
                ))}
            </ul>
            {foundIn.length > 0 && (
                <p className={styles.note}>
                    <Credit snapshot={snapshot} ids={foundIn} />
                </p>
            )}
        </section>
    );
};

const Overview = ({ snapshot, active }: { snapshot: BitcoinSnapshot; active: boolean }) => {
    const intl = useIntl();
    const { formatMessage: f } = intl;
    const figures = createFigures(intl);
    const { price, technical, trend, news } = snapshot;
    const spot = valueOf(price.spot);

    const figure = (id: string, value: string) => ({ id, value });
    const columns = [
        [
            figure('marketCap', show(price.market_cap, figures.amount)),
            figure('volume', show(price.volume_24h, figures.amount)),
            figure('fear', show(news.fear_and_greed, figures.number)),
        ],
        [
            figure('change7d', show(price.change_7d, figures.signedPercent)),
            figure('change30d', show(price.change_30d, figures.signedPercent)),
            figure(
                'rsi',
                show(technical.rsi_14d, (value) => figures.number(value, 1)),
            ),
        ],
        [
            figure('high', show(price.high_1y, figures.dollars)),
            figure('low', show(price.low_1y, figures.dollars)),
            figure('trend', trend.status === 'available' ? figures.number(trend.score) : NO_FIGURE),
        ],
    ];

    const change = (shown: Series, range: Range | null) => {
        const value = changeOver(shown, spot);
        if (value === null || range === null) return null;
        return (
            <span className={value < 0 ? styles.badText : styles.goodText}>
                {f({ id: `bitcoin.change.${range}` }, { change: figures.signedPercent(value) })}
            </span>
        );
    };

    return (
        <>
            <ChartPanel
                title="Bitcoin"
                subtitle="BTC / USD"
                figure={show(price.spot, figures.dollars)}
                aside={change}
                series={snapshot.history.price}
                ranges={['1W', '1M', '3M', '6M', '1Y']}
                write={figures.dollars}
                lineClass={(shown) => priceTone(changeOver(shown, spot))}
                active={active}
            />
            <Balance snapshot={snapshot} />
            <div className={styles.figures}>
                {columns.map((column) => (
                    <dl key={column[0]?.id}>
                        {column.map(({ id, value }) => (
                            <React.Fragment key={id}>
                                <dt>{f({ id: `bitcoin.figure.${id}` })}</dt>
                                <dd>{value}</dd>
                            </React.Fragment>
                        ))}
                    </dl>
                ))}
            </div>
            <Headlines snapshot={snapshot} />
            <p className={styles.note}>
                <Credit snapshot={snapshot} ids={[price.spot.source, price.high_1y.source]} />{' '}
                {f({ id: 'bitcoin.price.history' })}
            </p>
        </>
    );
};

export default Overview;
