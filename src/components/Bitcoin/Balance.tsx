import React from 'react';
import { useIntl } from 'react-intl';
import type { BitcoinSnapshot } from '../../types/bitcoin';
import { createFigures } from './figures';
import { balanceOf } from './signals';
import styles from './bitcoin.module.css';

const PARTS = {
    bearish: styles.partBad,
    neutral: styles.partNeutral,
    noData: styles.partNoData,
    bullish: styles.partGood,
};

/** The verdict and the weight of the signals on each side of it. */
const Balance = ({ snapshot }: { snapshot: BitcoinSnapshot }) => {
    const intl = useIntl();
    const { formatMessage: f } = intl;
    const { percent } = createFigures(intl);
    const { direction, conviction_pct, informed, total } = snapshot.confluence;
    const parts = balanceOf(snapshot);

    return (
        <div className={styles.balance}>
            <p>
                <strong>{f({ id: `bitcoin.balance.${direction ?? 'none'}` })}</strong>{' '}
                <small>
                    {direction
                        ? f(
                              { id: 'bitcoin.balance.detail' },
                              { conviction: percent(conviction_pct, 0), informed, total },
                          )
                        : f({ id: 'bitcoin.balance.informed' }, { informed, total })}
                </small>
            </p>
            <div aria-hidden="true" className={styles.bar}>
                {parts.map(({ id, weight }) => (
                    <span key={id} className={PARTS[id]} style={{ flexGrow: weight }} />
                ))}
            </div>
            <ul className={styles.barLabels}>
                {parts.map(({ id, weight }) => (
                    <li key={id} style={{ flexGrow: weight }}>
                        {f({ id: `bitcoin.balance.part.${id}` }, { weight })}
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default Balance;
