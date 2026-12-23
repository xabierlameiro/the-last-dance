import type { NextApiRequest, NextApiResponse } from 'next';
import allowCors from '../../helpers/cors';
import { fetchSnapshot } from '@/helpers/bitcoinSnapshot';
import { CACHE } from '@/helpers/http';
import type { BitcoinSnapshot } from '../../types/bitcoin';

/**
 * @description The latest snapshot of the BTC Intel API, whose address and token stay on this side.
 * @example localhost:3000/api/bitcoin
 */
export default allowCors(async function handler(
    _request: NextApiRequest,
    res: NextApiResponse<BitcoinSnapshot | { error: string }>,
) {
    try {
        const snapshot = await fetchSnapshot();
        if (!snapshot) {
            res.setHeader('Cache-Control', CACHE.error);
            return res.status(503).json({ error: 'Not configured' });
        }
        res.setHeader('Cache-Control', CACHE.bitcoin);
        return res.status(200).json(snapshot);
    } catch (error: unknown) {
        console.error('Bitcoin API Error:', error);
        res.setHeader('Cache-Control', CACHE.error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});
