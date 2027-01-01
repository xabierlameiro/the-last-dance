import 'server-only';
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
 * @description The snapshot for the page, as it was at the build. The browser asks for the current one, so without an
 * answer the page starts with no figures.
 */
export const readSnapshot = async (): Promise<BitcoinSnapshot | null> => {
    try {
        return await fetchSnapshot();
    } catch (error) {
        console.error('Bitcoin snapshot:', error);
        return null;
    }
};
