import type { GetStaticProps } from 'next';
import { fetchWithTimeout } from '@/helpers/http';
import { npmLatestSchema } from '../types/upstream';

export type LatestVersionProps = { latestVersion: string };

const HOUR = 3600;

const fetchLatestVersion = async (tool: string): Promise<string> => {
    const response = await fetchWithTimeout(`https://registry.npmjs.org/${tool}/latest`);
    if (!response.ok) throw new Error(`npm answered ${response.status} for ${tool}`);
    return npmLatestSchema.parse(await response.json()).version;
};

/**
 * @description `getStaticProps` for a tool page: the release npm serves, read again every hour, so a
 * new one shows without a deploy.
 *
 * When npm fails, a build falls back to `checkedVersion` and a regeneration throws, which makes Next
 * keep the page it already had. `PIN_TOOL_VERSIONS` skips npm for the visual suite.
 */
export const latestVersionProps =
    (tool: string, checkedVersion: string): GetStaticProps<LatestVersionProps> =>
    async ({ revalidateReason }) => {
        if (process.env.PIN_TOOL_VERSIONS) return { props: { latestVersion: checkedVersion } };
        try {
            return { props: { latestVersion: await fetchLatestVersion(tool) }, revalidate: HOUR };
        } catch (error) {
            if (revalidateReason !== 'build') throw error;
            console.error(`Latest version of ${tool}:`, error);
            return { props: { latestVersion: checkedVersion }, revalidate: 60 };
        }
    };
