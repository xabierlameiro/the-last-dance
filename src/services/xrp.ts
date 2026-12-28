import 'server-only';
import { fetchJson } from '@/helpers/http';
import { coinGeckoXrpSchema } from '../types/upstream';
import type { XRPData } from '../types/api';

const PRICE_URL = 'https://api.coingecko.com/api/v3/simple/price?ids=ripple&vs_currencies=eur&include_24hr_change=true';

/** The price of XRP in euros, and how it moved in 24 hours. */
export const readXrpPrice = async (): Promise<XRPData> => {
    const { ripple } = await fetchJson(PRICE_URL, coinGeckoXrpSchema, {
        headers: { Accept: 'application/json', 'User-Agent': 'xabierlameiro.com' },
    });
    const change = ripple.eur_24h_change;

    return {
        price: Number(ripple.eur.toFixed(4)),
        todaySummary: change > 0 ? 'Up' : 'Down',
        todayPercentage: `${change > 0 ? '+' : ''}${change.toFixed(2)}%`,
    };
};
