/**
 * The snapshot of the BTC Intel API, version 1. The page and `/api/bitcoin` check it, and so does the
 * browser. Only what the window shows is here: the rest is dropped instead of travelling to the browser.
 */
import * as z from 'zod/mini';

const verdictSchema = z.enum(['bullish', 'bearish', 'neutral']);
const reasonSchema = z.enum([
    'read_failed',
    'not_collected',
    'source_unavailable',
    'implausible_source',
    'insufficient_history',
    // A figure too old to be shown.
    'stale',
]);

/** Text and not a list, so that a new source on the other side does not close the page. */
const sourceId = z.string();

/** It becomes a link, so nothing but the web. */
const webAddress = z.string().check(z.regex(/^https?:\/\//i));

const headlineSchema = z.object({
    title: z.string(),
    url: webAddress,
    publisher: z.string(),
    // Where it was found. Without it the headline is left out: its publisher does not allow showing it.
    source: sourceId,
    published_at: z.string(),
    sentiment: z.nullable(verdictSchema),
});

const measured = z.object({
    status: z.literal('measured'),
    value: z.number(),
    observed_at: z.string(),
    source: sourceId,
    verdict: z.optional(z.nullable(verdictSchema)),
});
/** A figure that stands in for one nobody publishes. */
const proxy = z.object({
    status: z.literal('proxy'),
    value: z.number(),
    observed_at: z.string(),
    source: sourceId,
});
const unavailable = z.object({ status: z.literal('unavailable'), reason: reasonSchema, source: sourceId });

const readingSchema = z.discriminatedUnion('status', [measured, proxy, unavailable]);

const signalFields = {
    id: z.enum([
        'etf_flow_7d',
        'dollar_1d',
        'mvrv',
        'exchange_netflow_7d',
        'fed_liquidity_7d',
        'm2_yoy',
        'funding_rate',
    ]),
    weight_pct: z.number(),
};
const signalSchema = z.discriminatedUnion('status', [
    z.extend(measured, signalFields),
    z.extend(proxy, signalFields),
    z.extend(unavailable, signalFields),
]);

/** Oldest first. A null value is a day the source got wrong, and a null series could not be read. */
const seriesSchema = z.nullable(z.array(z.tuple([z.string(), z.nullable(z.number())])));

const missingSection = z.object({ status: z.literal('unavailable'), reason: reasonSchema });

const readings = <Name extends string>(...names: Name[]) =>
    z.object(Object.fromEntries(names.map((name) => [name, readingSchema])) as Record<Name, typeof readingSchema>);

const ONCHAIN = [
    'mvrv_deviation',
    'nupl',
    'exchange_reserve',
    'exchange_netflow_1d',
    'stablecoin_supply_ratio',
    'hash_rate',
    'difficulty',
    'next_difficulty_change',
    'puell_multiple',
    'pending_transactions',
    'fee_minimum',
    'fee_one_hour',
    'fee_next_block',
] as const;

const onchain = <Average extends string>(...averages: Average[]) =>
    readings<(typeof ONCHAIN)[number] | Average>(...ONCHAIN, ...averages);

export const bitcoinSnapshotSchema = z.object({
    schema_version: z.literal(1),
    generated_at: z.string(),
    price: readings('spot', 'change_24h', 'change_7d', 'change_30d', 'market_cap', 'volume_24h', 'high_1y', 'low_1y'),
    trend: z.discriminatedUnion('status', [
        z.object({ status: z.literal('available'), score: z.number() }),
        missingSection,
    ]),
    confluence: z.object({
        // Null when less than half of the weight has data.
        direction: z.nullable(verdictSchema),
        conviction_pct: z.number(),
        informed: z.number(),
        total: z.number(),
        signals: z.array(signalSchema),
    }),
    institutional: z.object({
        session: z.nullable(z.string()),
        sessions_behind: z.nullable(z.number()),
        holdings: readingSchema,
        funds: z.array(
            z.object({
                ticker: z.string(),
                holdings: readingSchema,
                holdings_usd: readingSchema,
                flow: readingSchema,
            }),
        ),
        liquidations_long: readingSchema,
        liquidations_short: readingSchema,
    }),
    macro: readings(
        'fed_target_low',
        'fed_target_high',
        'fed_effective',
        'net_liquidity',
        'net_liquidity_change_7d',
        'm2',
        'dollar_index',
        'gold',
        'ten_year_yield',
        'cpi_yoy',
        'dollar_btc_correlation',
    ),
    // The averages of the hash rate come by either name, and always both of one kind.
    onchain: z.union([
        onchain('hash_rate_sma_30d', 'hash_rate_sma_60d'),
        onchain('hash_rate_ema_30d', 'hash_rate_ema_60d'),
    ]),
    derivatives: readings('funding_annualised', 'implied_volatility_30d', 'skew_25d_1m'),
    technical: readings(
        'sma_111d',
        'ema_200d',
        'sma_350d',
        'pi_cycle_level',
        'macd_line',
        'macd_histogram',
        'rsi_14d',
        'volume_delta_24h',
    ),
    cycle: z.object({
        last_halving: z.string(),
        last_halving_block: z.number(),
        days_since_halving: z.number(),
        next_halving: z.string(),
        progress_pct: z.number(),
        rise_from_low: readingSchema,
        next_fomc: z.nullable(z.string()),
    }),
    news: z.object({
        fear_and_greed: readingSchema,
        // Written by others, so one that does not fit is left out and the rest stays.
        headlines: z.pipe(
            z.array(z.unknown()),
            z.transform((items) =>
                items.flatMap((item) => {
                    const headline = headlineSchema.safeParse(item);
                    return headline.success ? [headline.data] : [];
                }),
            ),
        ),
    }),
    prediction: z.object({
        latest: z.discriminatedUnion('status', [
            z.object({
                status: z.literal('available'),
                made_at: z.string(),
                price_then_usd: z.nullable(z.number()),
                direction: verdictSchema,
                stated_confidence_pct: z.number(),
                targets: z.array(z.object({ days: z.number(), low_usd: z.number(), high_usd: z.number() })),
                cited: z.array(z.string()),
                risks: z.array(z.string()),
                is_overtaken: z.boolean(),
                contradicts_confluence: z.boolean(),
            }),
            missingSection,
        ]),
        record: z.discriminatedUnion('status', [
            z.object({
                status: z.literal('available'),
                horizons: z.array(
                    z.object({
                        days: z.number(),
                        predictions: z.number(),
                        settled: z.number(),
                        direction: z.nullable(
                            z.object({ right_pct: z.number(), baseline_pct: z.number(), beats_baseline: z.boolean() }),
                        ),
                        range: z.nullable(z.object({ in_range_pct: z.number() })),
                    }),
                ),
            }),
            missingSection,
        ]),
    }),
    history: z.object({
        price: seriesSchema,
        etf_flow: seriesSchema,
        dollar_index: seriesSchema,
        mvrv: seriesSchema,
        exchange_netflow: seriesSchema,
        fed_liquidity: seriesSchema,
        m2_yoy: seriesSchema,
        funding_rate: seriesSchema,
    }),
    sources: z.array(
        z.object({
            id: sourceId,
            name: z.string(),
            url: z.string(),
            license: z.nullable(z.string()),
            // A sentence the source asks to be shown.
            notice: z.optional(z.nullable(z.string())),
            license_url: z.optional(z.catch(z.nullable(webAddress), null)),
        }),
    ),
});

export type BitcoinSnapshot = z.infer<typeof bitcoinSnapshotSchema>;
export type Reading = z.infer<typeof readingSchema>;
export type Signal = z.infer<typeof signalSchema>;
export type Verdict = z.infer<typeof verdictSchema>;
export type Series = NonNullable<z.infer<typeof seriesSchema>>;
