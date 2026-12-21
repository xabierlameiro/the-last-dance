import { author, employer, jobTitle, siteName } from '@/constants/site';
import { fillDurations } from '@/helpers/experience';

const PERSON: Record<string, string> = { author, siteName, jobTitle, employer: employer.name };

/**
 * @description Replace the `{{key}}` placeholders of `data/home/*.mdx`: the person's from
 * `constants/site.ts`, the durations from `constants/experience.ts`. An unknown key throws.
 */
export const fillHome = (source: string, locale: string) =>
    fillDurations(
        source.replace(/\{\{(\w+)\}\}/g, (match, key: string) => PERSON[key] ?? match),
        locale,
    );
