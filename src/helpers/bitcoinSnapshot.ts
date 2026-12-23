import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { fetchWithTimeout } from '@/helpers/http';
import { bitcoinSnapshotSchema, type BitcoinSnapshot } from '../types/bitcoin';
import { describeIssues } from '../types/schemas';

/** Null when this server has no API to ask. */
export const fetchSnapshot = async (): Promise<BitcoinSnapshot | null> => {
    const url = process.env.BTC_INTEL_API_URL;
    const token = process.env.BTC_INTEL_API_TOKEN;
    if (!url || !token) return null;

    const response = await fetchWithTimeout(new URL('/v1/snapshot', url), {
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error(`BTC Intel answered ${response.status}`);

    const parsed = bitcoinSnapshotSchema.safeParse(await response.json());
    if (!parsed.success) throw new Error(`BTC Intel did not match: ${describeIssues(parsed.error.issues)}`);
    return parsed.data;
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
