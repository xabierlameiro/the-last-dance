import React from 'react';
import { useIntl } from 'react-intl';
import type { BitcoinSnapshot } from '../../types/bitcoin';
import ChartPanel from './ChartPanel';
import { createFigures, show, valueOf, type Figures } from './figures';
import Funds from './Funds';
import { Credit, ReadingChip, Readings, type Row } from './parts';
import type { SignalReading } from './signals';
import styles from './bitcoin.module.css';

/** What else is known about the subject of each signal. */
const relatedRows = (key: string, snapshot: BitcoinSnapshot, figures: Figures): Row[] => {
    const { macro, onchain, derivatives, institutional } = snapshot;
    const to = (digits: number) => (value: number) => figures.number(value, digits);
    const billions = (value: number) => figures.amount(value * 1e9);
    const targetLow = valueOf(macro.fed_target_low);

    const rows: Record<string, Row[]> = {
        etf: [
            {
                labelId: 'bitcoin.row.liquidationsLong',
                reading: institutional.liquidations_long,
                write: figures.amount,
            },
            {
                labelId: 'bitcoin.row.liquidationsShort',
                reading: institutional.liquidations_short,
                write: figures.amount,
            },
        ],
        dollar: [
            { labelId: 'bitcoin.row.tenYear', reading: macro.ten_year_yield, write: figures.percent },
            { labelId: 'bitcoin.row.cpi', reading: macro.cpi_yoy, write: figures.percent },
            { labelId: 'bitcoin.row.gold', reading: macro.gold, write: figures.dollars },
            { labelId: 'bitcoin.row.correlation', reading: macro.dollar_btc_correlation, write: to(2) },
        ],
        mvrv: [
            { labelId: 'bitcoin.row.nupl', reading: onchain.nupl, write: to(2) },
            {
                labelId: 'bitcoin.row.mvrvDeviation',
                reading: onchain.mvrv_deviation,
                write: (value) => `${figures.number(value, 2)} σ`,
            },
            { labelId: 'bitcoin.row.puell', reading: onchain.puell_multiple, write: to(2) },
            { labelId: 'bitcoin.row.stablecoins', reading: onchain.stablecoin_supply_ratio, write: to(2) },
        ],
        exchange: [
            { labelId: 'bitcoin.row.netflow1d', reading: onchain.exchange_netflow_1d, write: figures.signedCoins },
            { labelId: 'bitcoin.row.reserve', reading: onchain.exchange_reserve, write: figures.coins },
        ],
        fed: [
            {
                labelId: 'bitcoin.row.target',
                reading: macro.fed_target_high,
                write: (high) =>
                    targetLow === null
                        ? figures.percent(high)
                        : `${figures.percent(targetLow)} – ${figures.percent(high)}`,
            },
            { labelId: 'bitcoin.row.effective', reading: macro.fed_effective, write: figures.percent },
            {
                labelId: 'bitcoin.row.liquidityChange',
                reading: macro.net_liquidity_change_7d,
                write: (value) => figures.amount(value * 1e9, 'always'),
            },
        ],
        money: [{ labelId: 'bitcoin.row.m2', reading: macro.m2, write: billions }],
        funding: [
            {
                labelId: 'bitcoin.row.annualised',
                reading: derivatives.funding_annualised,
                write: figures.signedPercent,
            },
            { labelId: 'bitcoin.row.volatility', reading: derivatives.implied_volatility_30d, write: to(1) },
            {
                labelId: 'bitcoin.row.skew',
                reading: derivatives.skew_25d_1m,
                write: (value) => figures.signed(value, 1),
            },
        ],
    };
    return rows[key] ?? [];
};

type Props = { snapshot: BitcoinSnapshot; view: SignalReading; active: boolean };

const SignalPanel = ({ snapshot, view, active }: Props) => {
    const intl = useIntl();
    const { formatMessage: f } = intl;
    const figures = createFigures(intl);
    const { signal, figure, key } = view;
    const write = view.write(figures);
    const { sessions_behind: behind } = snapshot.institutional;

    return (
        <>
            <ChartPanel
                title={f({ id: `bitcoin.${key}.name` })}
                subtitle={f({ id: `bitcoin.${key}.subtitle` })}
                figure={show(figure, write)}
                aside={() => <ReadingChip reading={signal} />}
                series={view.series}
                ranges={['1M', '3M']}
                bars={view.bars}
                write={view.writePoint?.(figures) ?? write}
                writeAxis={view.writeAxis?.(figures)}
                active={active}
            />
            <section>
                <h3>{f({ id: 'bitcoin.judged' })}</h3>
                {signal.status === 'unavailable' && (
                    <p>
                        {f({ id: 'bitcoin.judged.missing' }, { reason: f({ id: `bitcoin.reason.${signal.reason}` }) })}
                    </p>
                )}
                <p>
                    {f({ id: `bitcoin.${key}.rule` })}
                    {view.level && signal.status !== 'unavailable' && (
                        <> {f({ id: `bitcoin.${key}.move` }, { change: figures.signedPercent(signal.value) })}</>
                    )}
                </p>
                <p className={styles.note}>
                    {signal.status !== 'unavailable' &&
                        f({ id: 'bitcoin.readingFrom' }, { day: figures.moment(signal.observed_at) })}{' '}
                    {key === 'etf' && behind ? f({ id: 'bitcoin.etf.behind' }, { behind }) : null}{' '}
                    <Credit snapshot={snapshot} ids={[signal.source, ...(view.computedFrom ?? [])]} />
                </p>
            </section>
            {key === 'etf' && <Funds snapshot={snapshot} />}
            <Readings
                snapshot={snapshot}
                titleId={`bitcoin.${key}.related`}
                rows={relatedRows(key, snapshot, figures)}
            />
            {key === 'fed' && snapshot.cycle.next_fomc && (
                <p className={styles.note}>
                    {f({ id: 'bitcoin.fed.next' }, { day: figures.day(snapshot.cycle.next_fomc) })}
                </p>
            )}
        </>
    );
};

export default SignalPanel;
