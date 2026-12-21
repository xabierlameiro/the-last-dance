/** First and last month of a period, both as `YYYY-MM` and both counted. No `end` means it is still open. */
export type Period = { start: string; end?: string };

/**
 * Dates behind the figures of the home's `knowledge.module.css` tab. `data/home/*.mdx` refers to
 * each entry as `{{key}}`. When a job ends, add its `end` here and nothing else changes.
 */
export const experience = {
    hiberus: { start: '2023-04' },
    plexus: { start: '2021-02', end: '2023-04' },
    orienteed: { start: '2019-10', end: '2021-02' },
    viewnext: { start: '2018-04', end: '2019-08' },
    interlinea: { start: '2016-03', end: '2016-06' },
    htmlCss: { start: '2018-04' },
    javascript: { start: '2018-04' },
    typescript: { start: '2019-10' },
    react: { start: '2019-10' },
    nextjs: { start: '2020-10' },
} satisfies Record<string, Period>;
