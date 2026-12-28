import React from 'react';
import { useIntl } from 'react-intl';
import { clx } from '@/helpers';
import type { Series } from '../../types/bitcoin';
import { createFigures } from './figures';
import { knownValues, scaleOf, stretches, type Scale } from './series';
import styles from './bitcoin.module.css';

/** Which side of zero is good for the price: coins that enter exchanges are for sale. */
export type GoodSide = 'above' | 'below';

type MarksProps = {
    series: Series;
    scale: Scale;
    /** Bars with a good side; a line without one. */
    bars?: GoodSide;
};

const SIZE = 1000;

const Marks = ({ series, scale, bars }: MarksProps) => {
    const slot = SIZE / series.length;
    const y = (value: number) => ((scale.max - value) / (scale.max - scale.min)) * SIZE;

    if (bars) {
        return series.map(([day, value], index) => {
            if (value === null) return null;
            const good = value > 0 === (bars === 'above');
            return (
                <rect
                    key={day}
                    x={(index * slot + slot * 0.15).toFixed(1)}
                    y={y(Math.max(value, 0)).toFixed(1)}
                    width={(slot * 0.7).toFixed(1)}
                    height={Math.abs(y(value) - y(0)).toFixed(1)}
                    className={good ? styles.barGood : styles.barBad}
                />
            );
        });
    }

    return stretches(series).map((stretch) => {
        const at = stretch.map(({ index, value }) => `${((index + 0.5) * slot).toFixed(1)},${y(value).toFixed(1)}`);
        const [start = ''] = at;
        const end = at.at(-1) ?? '';
        return (
            <React.Fragment key={start}>
                <polygon
                    className={styles.area}
                    points={`${start.split(',')[0]},${SIZE} ${at.join(' ')} ${end.split(',')[0]},${SIZE}`}
                />
                {/* A known day between two gaps is a dot: a line needs two. */}
                <polyline
                    className={styles.line}
                    points={at.length === 1 ? `${start} ${start}` : at.join(' ')}
                    vectorEffect="non-scaling-stroke"
                />
            </React.Fragment>
        );
    });
};

/** The small line of a row. The figure and the verdict beside it say the same in words. */
export const Sparkline = ({ series, bars }: { series: Series | null; bars?: GoodSide }) => {
    if (!series || knownValues(series).length < 2) return <span className={styles.sparkline} />;
    return (
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} preserveAspectRatio="none" aria-hidden="true" className={styles.sparkline}>
            <Marks series={series} scale={scaleOf(series, Boolean(bars))} bars={bars} />
        </svg>
    );
};

type ChartProps = {
    label: string;
    series: Series;
    bars?: GoodSide;
    /** Writes a value, for the axis and for the day under the pointer. */
    write: (value: number) => string;
    writeAxis?: (value: number) => string;
};

/** How many dates fit under the chart. */
const DATES = 4;

/**
 * @description A line or signed bars, with the value of a day under the pointer or the arrow keys.
 * It is a slider for assistive tech: one stop, and each arrow reads a day.
 */
const Chart = ({ label, series, bars, write, writeAxis = write }: ChartProps) => {
    const intl = useIntl();
    const { day: writeDay } = createFigures(intl);
    const [pointed, setPointed] = React.useState<number | null>(null);

    const count = series.length;
    if (knownValues(series).length === 0) {
        return <p className={styles.empty}>{intl.formatMessage({ id: 'bitcoin.chart.empty' })}</p>;
    }

    const scale = scaleOf(series, Boolean(bars));
    const top = (value: number) => ((scale.max - value) / (scale.max - scale.min)) * 100;
    const left = (index: number) => ((index + 0.5) / count) * 100;
    const read = (index: number) => {
        const [day, value] = series[index] ?? ['', null];
        const figure = value === null ? intl.formatMessage({ id: 'bitcoin.noData' }) : write(value);
        return `${writeDay(day)}: ${figure}`;
    };

    const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
        const box = event.currentTarget.getBoundingClientRect();
        if (!box.width) return;
        const index = Math.floor(((event.clientX - box.left) / box.width) * count);
        setPointed(Math.min(Math.max(index, 0), count - 1));
    };

    const onKeyDown = (event: React.KeyboardEvent) => {
        const current = pointed ?? count - 1;
        const moves: Partial<Record<string, number>> = {
            ArrowLeft: current - 1,
            ArrowDown: current - 1,
            ArrowRight: current + 1,
            ArrowUp: current + 1,
            Home: 0,
            End: count - 1,
        };
        const move = moves[event.key];
        if (move === undefined) return;
        event.preventDefault();
        setPointed(Math.min(Math.max(move, 0), count - 1));
    };

    const shown = pointed === null ? null : Math.min(pointed, count - 1);
    const dates = Array.from({ length: Math.min(DATES, count) }, (_, i) => Math.floor((i * count) / DATES));

    return (
        <div className={styles.chart}>
            <div
                role="slider"
                tabIndex={0}
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={count - 1}
                aria-valuenow={shown ?? count - 1}
                aria-valuetext={read(shown ?? count - 1)}
                className={styles.plot}
                onPointerMove={onPointerMove}
                onPointerDown={onPointerMove}
                onPointerLeave={() => setPointed(null)}
                onKeyDown={onKeyDown}
                onBlur={() => setPointed(null)}
            >
                {scale.ticks.map((tick) => (
                    <span key={tick} className={styles.gridline} style={{ top: `${top(tick).toFixed(2)}%` }} />
                ))}
                <svg viewBox={`0 0 ${SIZE} ${SIZE}`} preserveAspectRatio="none" aria-hidden="true">
                    <Marks series={series} scale={scale} bars={bars} />
                </svg>
                {shown !== null && (
                    <>
                        <span className={styles.crosshair} style={{ left: `${left(shown).toFixed(2)}%` }} />
                        <span
                            className={styles.readout}
                            style={{
                                left: `${left(shown).toFixed(2)}%`,
                                transform: `translateX(-${left(shown).toFixed(2)}%)`,
                            }}
                        >
                            {read(shown)}
                        </span>
                    </>
                )}
            </div>
            <div aria-hidden="true" className={styles.axis}>
                {scale.ticks.map((tick) => (
                    <span key={tick} style={{ top: `${top(tick).toFixed(2)}%` }}>
                        {writeAxis(tick)}
                    </span>
                ))}
            </div>
            <div aria-hidden="true" className={styles.dates}>
                {dates.map((index) => (
                    <span key={index} className={clx(index === 0 ? styles.firstDate : '')}>
                        {writeDay(series[index]?.[0] ?? '')}
                    </span>
                ))}
            </div>
        </div>
    );
};

export default Chart;
