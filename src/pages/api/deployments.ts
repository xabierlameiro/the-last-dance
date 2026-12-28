import type { NextApiRequest, NextApiResponse } from 'next';
import allowCors from '../../helpers/cors';
import { CACHE, fetchWithTimeout } from '@/helpers/http';
import { REPOSITORY_URL } from '@/constants/site';
import { deploymentEnvironmentSchema, describeIssues } from '../../types/schemas';
import { githubDeploymentsSchema, githubDeploymentStatusesSchema } from '../../types/upstream';
import type { DeploymentData, DeploymentEnvironment, DeploymentStatus } from '../../types/api';
import type * as z from 'zod/mini';

// `types/api.ts` holds the contract. Exported again so the old import path still resolves.
export type { DeploymentStatus, DeploymentEnvironment, DeploymentData as DeploymentResponse } from '../../types/api';

type DeploymentResponseType = DeploymentData | { error: string };

/** What GitHub calls each state, and what the widget paints. A deployment with none yet is queued. */
const STATUS_BY_STATE: Record<string, DeploymentStatus> = {
    error: 'ERROR',
    failure: 'ERROR',
    inactive: 'DELETED',
    in_progress: 'BUILDING',
    pending: 'QUEUED',
    queued: 'QUEUED',
    success: 'READY',
};

const [, owner = '', repo = ''] = new URL(REPOSITORY_URL).pathname.split('/');
const API_URL = `https://api.github.com/repos/${owner}/${repo}/deployments`;

const fetchFromGithub = async <T>(url: string, schema: z.ZodMiniType<T>): Promise<T> => {
    const token = process.env.GITHUB_TOKEN;
    const result = await fetchWithTimeout(url, {
        headers: {
            Accept: 'application/vnd.github+json',
            ...(token && { Authorization: `Bearer ${token}` }),
        },
    });
    // An error envelope has no deployments either, and "none yet" is a different situation.
    if (!result.ok) throw new Error(`GitHub API responded ${result.status}`);

    const parsed = schema.safeParse(await result.json());
    if (!parsed.success) throw new Error(`GitHub API response did not match: ${describeIssues(parsed.error.issues)}`);
    return parsed.data;
};

/**
 * @description The last deployment of the site, as GitHub records it. Every host that deploys this
 * repository leaves its record there, so the widget does not depend on which one it is.
 * @param environment - `production` or `preview`.
 */
const fetchLatestDeployment = async (environment: DeploymentEnvironment): Promise<DeploymentData> => {
    const name = `${environment.charAt(0).toUpperCase()}${environment.slice(1)}`;
    const [deployment] = await fetchFromGithub(`${API_URL}?environment=${name}&per_page=1`, githubDeploymentsSchema);
    if (!deployment) throw new Error('No deployment found');

    // Newest first.
    const statuses = await fetchFromGithub(
        `${API_URL}/${deployment.id}/statuses?per_page=100`,
        githubDeploymentStatusesSchema
    );
    const state = statuses[0]?.state ?? 'queued';
    const status = STATUS_BY_STATE[state];
    // A state GitHub adds later fails here instead of painting an invisible dot.
    if (!status) throw new Error(`Unknown GitHub deployment state: ${state}`);

    const reachedAt = (wanted: string) => statuses.findLast(({ state }) => state === wanted)?.created_at ?? '';

    return {
        status,
        environment,
        createdAt: deployment.created_at,
        buildingAt: reachedAt('in_progress'),
        ready: reachedAt('success'),
        // Deployments are recorded by an app. The person behind it is the owner of the repository.
        username: deployment.creator?.type === 'User' ? deployment.creator.login : owner,
    };
};

/**
 * @description Get the last deployment status
 * @param _request NextApiRequest
 * @param res NextApiResponse
 * @returns {Promise<DeploymentResponse>}
 * @example localhost:3000/api/deployments
 */
export default allowCors(async function handler(
    _request: NextApiRequest,
    res: NextApiResponse<DeploymentResponseType>
) {
    const environment = deploymentEnvironmentSchema.safeParse(process.env.NEXT_PUBLIC_ENV);
    if (!environment.success) {
        console.error('NEXT_PUBLIC_ENV has to be production or preview');
        res.setHeader('Cache-Control', CACHE.error);
        return res.status(500).json({ error: 'Configuration error' });
    }

    try {
        const deployment = await fetchLatestDeployment(environment.data);
        res.setHeader('Cache-Control', CACHE.deployment);
        return res.status(200).json(deployment);
    } catch (err: unknown) {
        // The detail stays in the log: error text from upstream is not for an anonymous caller.
        console.error('Deployments API Error:', err);
        res.setHeader('Cache-Control', CACHE.error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});
