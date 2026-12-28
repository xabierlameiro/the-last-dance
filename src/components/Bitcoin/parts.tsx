import React from 'react';
import { useIntl } from 'react-intl';
import { clx } from '@/helpers';
import type { BitcoinSnapshot, Reading, Verdict } from '../../types/bitcoin';
import { createFigures, NO_FIGURE } from './figures';
import styles from './bitcoin.module.css';

const CHIPS: Record<Verdict, string | undefined> = {
    bullish: styles.good,
    bearish: styles.bad,
    neutral: styles.neutral,
};

export const VerdictChip = ({ verdict }: { verdict: Verdict }) => (
    <span className={clx(styles.chip, CHIPS[verdict])}>
        {useIntl().formatMessage({ id: `bitcoin.verdict.${verdict}` })}
    </span>
);

export const NoDataChip = () => (
    <span className={clx(styles.chip, styles.noData)}>{useIntl().formatMessage({ id: 'bitcoin.noData' })}</span>
);

/** Its verdict, "no data", or nothing for a figure that is not judged. */
export const ReadingChip = ({ reading }: { reading: Reading }) => {
    if (reading.status === 'unavailable') return <NoDataChip />;
    return reading.status === 'measured' && reading.verdict ? <VerdictChip verdict={reading.verdict} /> : null;
};

/** Every `source` in a part of the snapshot, at any depth. */
export const sourcesIn = (part: unknown): string[] => {
    if (typeof part !== 'object' || part === null) return [];
    return Object.entries(part).flatMap(([key, value]) =>
        key === 'source' && typeof value === 'string' ? [value] : sourcesIn(value),
    );
};

/** The names of the sources, each with its link and its licence. */
export const Credit = ({ snapshot, ids }: { snapshot: BitcoinSnapshot; ids: string[] }) => {
    const { formatMessage: f } = useIntl();
    const sources = snapshot.sources.filter(({ id }) => ids.includes(id));
    if (sources.length === 0) return null;
    return f(
        { id: 'bitcoin.credit' },
        {
            sources: sources.map(({ id, name, url, license }, index) => (
                <React.Fragment key={id}>
                    {index > 0 && ', '}
                    {url ? <a href={url}>{name}</a> : name}
                    {license && ` (${license})`}
                </React.Fragment>
            )),
        },
    );
};

export type Row = {
    labelId: string;
    reading: Reading;
    write: (value: number) => string;
    /** In place of the day of the reading. */
    note?: string;
};

type ReadingsProps = { snapshot: BitcoinSnapshot; titleId: string; rows: Row[] };

/** Metric, reading, verdict and day, and where they come from. An absent reading says why instead of the day. */
export const Readings = ({ snapshot, titleId, rows }: ReadingsProps) => {
    const intl = useIntl();
    const { formatMessage: f } = intl;
    const { moment } = createFigures(intl);
    const noteOf = ({ reading, note }: Row) => {
        if (reading.status === 'unavailable') return f({ id: `bitcoin.reason.${reading.reason}` });
        return note ?? moment(reading.observed_at);
    };

    return (
        <div>
            <table className={clx(styles.table, styles.readings)}>
                <caption>{f({ id: titleId })}</caption>
                <thead>
                    <tr>
                        {['metric', 'reading', 'verdict', 'asOf'].map((column) => (
                            <th key={column} scope="col">
                                {f({ id: `bitcoin.column.${column}` })}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr key={row.labelId}>
                            <th scope="row">{f({ id: row.labelId })}</th>
                            <td>{row.reading.status === 'unavailable' ? NO_FIGURE : row.write(row.reading.value)}</td>
                            <td>
                                <ReadingChip reading={row.reading} />
                            </td>
                            <td>{noteOf(row)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <p className={styles.note}>
                <Credit snapshot={snapshot} ids={sourcesIn(rows)} />
            </p>
        </div>
    );
};
