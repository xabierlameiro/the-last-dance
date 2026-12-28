import 'server-only';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { fetchJson } from '@/helpers/http';
import { bitcoinSnapshotSchema, type BitcoinSnapshot } from '../types/bitcoin';

/** The latest snapshot of the BTC Intel API, whose address and token stay on this side. Null when there is none to ask. */
export const fetchSnapshot = async (): Promise<BitcoinSnapshot | null> => {
    const url = process.env.BTC_INTEL_API_URL;
    const token = process.env.BTC_INTEL_API_TOKEN;
    if (!url || !token) return null;

    return fetchJson(new URL('/v1/snapshot', url), bitcoinSnapshotSchema, {
        headers: { Authorization: `Bearer ${token}` },
    });
};

/**
 * @description The snapshot for the page. When the API fails, a build goes on without figures and a
 * regeneration throws, which makes Next keep the page it already had.
 */
export const readSnapshot = async (): Promise<BitcoinSnapshot | null> => {
    const building = process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD;
    try {
        const snapshot = await fetchSnapshot();
        // Variables that only the build had would otherwise empty the page at its first regeneration.
        if (!snapshot && !building && process.env.NODE_ENV === 'production') {
            throw new Error('BTC_INTEL_API_URL or BTC_INTEL_API_TOKEN is missing');
        }
        return snapshot;
    } catch (error) {
        if (!building) throw error;
        console.error('Bitcoin snapshot:', error);
        return null;
    }
};
