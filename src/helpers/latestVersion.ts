import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { fetchWithTimeout } from '@/helpers/http';
import { npmLatestSchema } from '../types/upstream';

export type LatestVersionProps = { latestVersion: string };

const fetchLatestVersion = async (tool: string): Promise<string> => {
    const response = await fetchWithTimeout(`https://registry.npmjs.org/${tool}/latest`);
    if (!response.ok) throw new Error(`npm answered ${response.status} for ${tool}`);
    return npmLatestSchema.parse(await response.json()).version;
};

/**
 * @description The release npm serves, for a tool page. The page reads it again every hour, so a new one
 * shows without a deploy.
 *
 * When npm fails, a build falls back to `checkedVersion` and a regeneration throws, which makes Next
 * keep the page it already had. `PIN_TOOL_VERSIONS` skips npm for the visual suite.
 */
export const readLatestVersion = async (tool: string, checkedVersion: string): Promise<string> => {
    if (process.env.PIN_TOOL_VERSIONS) return checkedVersion;
    try {
        return await fetchLatestVersion(tool);
    } catch (error) {
        if (process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD) throw error;
        console.error(`Latest version of ${tool}:`, error);
        return checkedVersion;
    }
};
