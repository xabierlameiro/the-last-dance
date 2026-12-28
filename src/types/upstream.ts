/**
 * SDD-L07. Shapes of the third-party responses this site's API routes consume.
 *
 * Kept out of `./schemas.ts` deliberately: those run in the browser, these run only inside serverless
 * functions, and one barrel import is all it takes for a schema nobody in the browser needs to end up
 * in the shared chunk. Nothing here is imported from a component or a hook.
 *
 * Every schema is loose about fields the routes do not read. The goal is not to model Vercel or
 * Open-Meteo completely — it is to fail with a sentence naming the field that moved, instead of a
 * `TypeError: Cannot read properties of undefined` fifteen lines later.
 */
import * as z from 'zod/mini';

/** GitHub `GET /repos/{owner}/{repo}`. */
export const githubRepositorySchema = z.object({
    stargazers_count: z.number(),
    forks_count: z.number(),
    subscribers_count: z.number(),
    open_issues_count: z.number(),
    pushed_at: z.string(),
});

/** GitHub `GET /repos/{owner}/{repo}/deployments`. */
export const githubDeploymentsSchema = z.array(
    z.object({
        id: z.number(),
        created_at: z.string(),
        creator: z.optional(z.nullable(z.object({ login: z.string(), type: z.string() }))),
    })
);

/** GitHub `GET /repos/{owner}/{repo}/deployments/{id}/statuses`, newest first. */
export const githubDeploymentStatusesSchema = z.array(z.object({ state: z.string(), created_at: z.string() }));

/**
 * CoinGecko `simple/price?ids=ripple&vs_currencies=eur&include_24hr_change=true`.
 *
 * The route did `data.ripple.eur.toFixed(4)` after checking only that `data.ripple` exists. A
 * response with `ripple` present but `eur` missing — which is what CoinGecko returns for an
 * unsupported currency, not an error status — threw a `TypeError` caught by the outer handler and
 * reported as a flat 500, so the log said nothing about why.
 */
export const coinGeckoXrpSchema = z.object({
    ripple: z.object({
        eur: z.number(),
        eur_24h_change: z.number(),
    }),
});

/** Ariston plant data. Each item has a value of its own type, and only two are read. */
export const aristonPlantSchema = z.object({
    data: z.object({ items: z.array(z.object({ id: z.string(), value: z.unknown() })) }),
});

/** npm `GET /<package>/latest`. */
export const npmLatestSchema = z.object({ version: z.string() });

/** Open-Meteo geocoding. `results` is absent, not empty, for an unknown place. */
export const geocodingSchema = z.object({
    results: z.optional(
        z.array(
            z.object({
                latitude: z.number(),
                longitude: z.number(),
                name: z.string(),
                country: z.optional(z.string()),
            })
        )
    ),
});

/** Open-Meteo forecast, `current=` block. */
export const forecastSchema = z.object({
    current: z.optional(
        z.object({
            temperature_2m: z.number(),
            relative_humidity_2m: z.number(),
            precipitation: z.number(),
            wind_speed_10m: z.number(),
            weather_code: z.number(),
        })
    ),
});

/**
 * MDX frontmatter, as gray-matter hands it over.
 *
 * `helpers/fileReader.ts` typed this `Record<string, any>` and cast the result to `PathPost`. All 45
 * posts currently carry every required field, so this is latent — but it is the one place the `as`
 * pattern can break a **deploy** rather than a widget: `generateStaticParams` maps over the corpus and
 * the post page reads `post.category`, so one post published without a category throws
 * during `next build` with no filename in the message. Validation turns that into a named field in a
 * named file.
 *
 * Deliberately permissive on everything the router does not need — `passthrough` semantics are not
 * used, but unknown keys are simply stripped from the parsed value while the raw object stays
 * available to callers that read extra frontmatter.
 */
export const postFrontmatterSchema = z.object({
    title: z.string(),
    category: z.string(),
    slug: z.optional(z.string()),
    date: z.optional(z.union([z.string(), z.date()])),
});
