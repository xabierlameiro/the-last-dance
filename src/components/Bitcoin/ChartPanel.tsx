import React from 'react';
import { useIntl } from 'react-intl';
import type { Series } from '../../types/bitcoin';
import Chart, { type GoodSide } from './Chart';
import { rangesOf, within, type Range } from './series';
import styles from './bitcoin.module.css';

type Props = {
    title: string;
    subtitle: string;
    figure: string;
    /** Next to the figure: a verdict, or the change over the range on screen. */
    aside: (shown: Series, range: Range | null) => React.ReactNode;
    series: Series | null;
    ranges: readonly Range[];
    bars?: GoodSide;
    write: (value: number) => string;
    writeAxis?: (value: number) => string;
    lineClass?: (shown: Series) => string | undefined;
    /** Only the panel on screen draws its chart. */
    active: boolean;
};

/** Three months, or the longest there is. */
const START: Range = '3M';

/** Title, figure, range and chart: the top of Bitcoin and of each signal. */
const ChartPanel = ({
    title,
    subtitle,
    figure,
    aside,
    series,
    ranges,
    bars,
    write,
    writeAxis,
    lineClass,
    active,
}: Props) => {
    const { formatMessage: f } = useIntl();
    const [chosen, setChosen] = React.useState<Range>(START);

    const all = series ?? [];
    const offered = rangesOf(all, ranges);
    const range = offered.includes(chosen) ? chosen : (offered.at(-1) ?? null);
    const shown = range ? within(all, range) : all;

    return (
        <>
            <div className={styles.top}>
                <div>
                    <h2 className={styles.title} tabIndex={-1}>
                        {title} <small>{subtitle}</small>
                    </h2>
                    <p className={styles.figure}>
                        <strong>{figure}</strong> {aside(shown, range)}
                    </p>
                </div>
                {offered.length > 1 && (
                    <div role="group" aria-label={f({ id: 'bitcoin.range' })} className={styles.ranges}>
                        {offered.map((option) => (
                            <button
                                key={option}
                                type="button"
                                aria-pressed={option === range}
                                title={f({ id: `bitcoin.range.${option}` })}
                                onClick={() => setChosen(option)}
                            >
                                {f({ id: `bitcoin.range.${option}.short` })}
                            </button>
                        ))}
                    </div>
                )}
            </div>
            {active && (
                <div className={lineClass?.(shown)}>
                    <Chart
                        label={`${title}. ${subtitle}`}
                        series={shown}
                        bars={bars}
                        write={write}
                        writeAxis={writeAxis}
                    />
                </div>
            )}
        </>
    );
};

export default ChartPanel;
