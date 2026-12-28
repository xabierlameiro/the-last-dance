import React from 'react';
import { useIntl } from 'react-intl';
import { clx } from '@/helpers';
import type { BitcoinSnapshot } from '../../types/bitcoin';
import { createFigures, show } from './figures';
import styles from './bitcoin.module.css';

/** What each US spot ETF holds, and what went in or out in the last session. */
const Funds = ({ snapshot }: { snapshot: BitcoinSnapshot }) => {
    const intl = useIntl();
    const { formatMessage: f } = intl;
    const { number, signed, amount, day, coins } = createFigures(intl);
    const { funds, holdings, session } = snapshot.institutional;
    const days = funds.flatMap((fund) =>
        fund.holdings.status === 'unavailable' ? [] : [fund.holdings.observed_at.slice(0, 10)],
    );
    const lastDay = days.reduce((last, next) => (next > last ? next : last), '');
    /** A balance that could not be read again keeps its day. */
    const olderDay = ({ holdings: held }: (typeof funds)[number]) =>
        held.status !== 'unavailable' &&
        held.observed_at.slice(0, 10) < lastDay && <small> ({day(held.observed_at)})</small>;
    const estimated = funds.some((fund) => fund.holdings.status === 'proxy');

    return (
        <div>
            <table className={clx(styles.table, styles.funds)}>
                <caption>
                    {f({ id: 'bitcoin.funds' })}{' '}
                    <small>
                        {f({ id: 'bitcoin.funds.held' }, { coins: show(holdings, coins), funds: funds.length })}
                    </small>
                </caption>
                <thead>
                    <tr>
                        <th scope="col">{f({ id: 'bitcoin.funds.fund' })}</th>
                        <th scope="col">{f({ id: 'bitcoin.funds.holdings' })}</th>
                        <th scope="col">{f({ id: 'bitcoin.funds.value' })}</th>
                        <th scope="col">
                            {session
                                ? f({ id: 'bitcoin.funds.flowOf' }, { day: day(session) })
                                : f({ id: 'bitcoin.funds.flow' })}
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {funds.map((fund) => (
                        <tr key={fund.ticker}>
                            <th scope="row">{fund.ticker}</th>
                            <td>
                                {show(fund.holdings, number)}
                                {fund.holdings.status === 'proxy' && ' *'}
                                {olderDay(fund)}
                            </td>
                            <td>{show(fund.holdings_usd, amount)}</td>
                            <td>{show(fund.flow, signed)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            {estimated && <p className={styles.note}>{f({ id: 'bitcoin.funds.estimated' })}</p>}
        </div>
    );
};

export default Funds;
