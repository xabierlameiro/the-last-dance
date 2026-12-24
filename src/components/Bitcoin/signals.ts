import type { BitcoinSnapshot, Reading, Series, Signal } from '../../types/bitcoin';
import type { GoodSide } from './Chart';
import type { Figures } from './figures';

/** The dollar index is computed by the API, from the rates of the European Central Bank. */
export const DOLLAR_RATES = ['ecb'];

type SignalView = {
    id: Signal['id'];
    /** Its place in the address: `/bitcoin#etf-flows`. */
    slug: string;
    /** Prefix of its messages: `bitcoin.etf.name`, `bitcoin.etf.rule`… */
    key: string;
    history: keyof BitcoinSnapshot['history'];
    bars?: GoodSide;
    /** The figure on screen when it is not the one that is judged: the index and not its move. */
    level?: (snapshot: BitcoinSnapshot) => Reading;
    /** Sources behind a figure that the API computes. */
    computedFrom?: string[];
    write: (figures: Figures) => (value: number) => string;
    /** The points of the chart, when they are written in another unit or with less detail. */
    writePoint?: (figures: Figures) => (value: number) => string;
    writeAxis?: (figures: Figures) => (value: number) => string;
};

/** In the order of the list, which is the one of their weights. */
export const SIGNALS: readonly SignalView[] = [
    {
        id: 'etf_flow_7d',
        slug: 'etf-flows',
        key: 'etf',
        history: 'etf_flow',
        bars: 'above',
        write: (figures) => figures.signedCoins,
        writeAxis: (figures) => figures.number,
    },
    {
        id: 'dollar_1d',
        slug: 'dollar-index',
        key: 'dollar',
        history: 'dollar_index',
        level: ({ macro }) => macro.dollar_index,
        computedFrom: DOLLAR_RATES,
        write: (figures) => (value) => figures.number(value, 2),
        writeAxis: (figures) => (value) => figures.number(value, 1),
    },
    {
        id: 'mvrv',
        slug: 'mvrv',
        key: 'mvrv',
        history: 'mvrv',
        write: (figures) => (value) => figures.number(value, 2),
    },
    {
        id: 'exchange_netflow_7d',
        slug: 'exchange-flow',
        key: 'exchange',
        history: 'exchange_netflow',
        bars: 'below',
        write: (figures) => figures.signedCoins,
        writeAxis: (figures) => figures.number,
    },
    {
        id: 'fed_liquidity_7d',
        slug: 'fed-liquidity',
        key: 'fed',
        history: 'fed_liquidity',
        level: ({ macro }) => macro.net_liquidity,
        // In billions at the source.
        write: (figures) => (value) => figures.amount(value * 1e9),
    },
    {
        id: 'm2_yoy',
        slug: 'money-supply',
        key: 'money',
        history: 'm2_yoy',
        write: (figures) => figures.signedPercent,
        writePoint: (figures) => figures.percent,
    },
    {
        id: 'funding_rate',
        slug: 'funding-rate',
        key: 'funding',
        history: 'funding_rate',
        write: (figures) => (value) => figures.percent(value, 3),
    },
];

export type SignalReading = SignalView & { signal: Signal; figure: Reading; series: Series | null };

/** Each signal with its figure. Without a verdict there is no figure either: the row says "no data". */
export const readSignals = (snapshot: BitcoinSnapshot): SignalReading[] =>
    SIGNALS.flatMap((view) => {
        const signal = snapshot.confluence.signals.find(({ id }) => id === view.id);
        if (!signal) return [];
        const figure = signal.status === 'unavailable' || !view.level ? signal : view.level(snapshot);
        return [{ ...view, signal, figure, series: snapshot.history[view.history] }];
    });

/** Weight of the signals on each side, in the order of the balance bar. */
export const balanceOf = ({ confluence }: BitcoinSnapshot) => {
    const side = (signal: Signal) => (signal.status === 'measured' ? (signal.verdict ?? 'noData') : 'noData');
    return (['bearish', 'neutral', 'noData', 'bullish'] as const)
        .map((id) => ({
            id,
            weight: confluence.signals
                .filter((signal) => side(signal) === id)
                .reduce((sum, { weight_pct }) => sum + weight_pct, 0),
        }))
        .filter(({ weight }) => weight > 0);
};
