import React from 'react';
import useSWR from 'swr';
import createFetcher from '@/helpers/createFetcher';
import { bitcoinSnapshotSchema, type BitcoinSnapshot } from '../types/bitcoin';

const fetchBitcoin = createFetcher(bitcoinSnapshotSchema, '/api/bitcoin');

const LATE_AFTER_MS = 30 * 60 * 1000;

const newest = (page: BitcoinSnapshot | null, refreshed: BitcoinSnapshot | undefined) => {
    if (!page || !refreshed) return refreshed ?? page;
    return Date.parse(refreshed.generated_at) >= Date.parse(page.generated_at) ? refreshed : page;
};

const isLate = (snapshot: BitcoinSnapshot | null, now: number | null) => {
    if (now === null || snapshot?.price.spot.status !== 'measured') return false;
    return now - Date.parse(snapshot.price.spot.observed_at) > LATE_AFTER_MS;
};

/**
 * @description The snapshot of the page, asked for once more on mount: the page can be hours old.
 * `late` waits for that answer, so that an old page with a working API does not warn.
 */
const useBitcoin = (page: BitcoinSnapshot | null): { snapshot: BitcoinSnapshot | null; late: boolean } => {
    const [answeredAt, setAnsweredAt] = React.useState<number | null>(null);
    const answered = () => setAnsweredAt(Date.now());

    const { data } = useSWR<BitcoinSnapshot, Error>('/api/bitcoin', fetchBitcoin, {
        revalidateOnFocus: false,
        revalidateOnReconnect: false,
        shouldRetryOnError: false,
        onSuccess: answered,
        onError: answered,
    });
    const snapshot = newest(page, data);

    return { snapshot, late: isLate(snapshot, answeredAt) };
};

export default useBitcoin;
