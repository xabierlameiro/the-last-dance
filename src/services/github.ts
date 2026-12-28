import 'server-only';
import type * as z from 'zod/mini';
import { REPOSITORY_URL } from '@/constants/site';
import { fetchJson } from '@/helpers/http';
import { githubDeploymentsSchema, githubDeploymentStatusesSchema, githubRepositorySchema } from '../types/upstream';
import type { DeploymentData, DeploymentEnvironment, DeploymentStatus, GithubStarsData } from '../types/api';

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

/** @param path - What follows the repository in the URL. */
const askGithub = <Schema extends z.ZodMiniType>(path: string, schema: Schema) => {
    const token = process.env.GITHUB_TOKEN;
    return fetchJson(`https://api.github.com/repos/${owner}/${repo}${path}`, schema, {
        headers: {
            Accept: 'application/vnd.github+json',
            ...(token && { Authorization: `Bearer ${token}` }),
        },
    });
};

/** The counters of the repository, and nothing else of what GitHub answers. */
export const readRepositoryStats = async (): Promise<GithubStarsData> => {
    const repository = await askGithub('', githubRepositorySchema);
    return {
        stars: repository.stargazers_count,
        forks: repository.forks_count,
        watchers: repository.subscribers_count,
        issues: repository.open_issues_count,
        pushedAt: repository.pushed_at,
    };
};

/**
 * The last deployment of the site. Every host that deploys this repository leaves its record in GitHub, so this
 * does not depend on which one it is.
 */
export const readLatestDeployment = async (environment: DeploymentEnvironment): Promise<DeploymentData> => {
    const name = `${environment.charAt(0).toUpperCase()}${environment.slice(1)}`;
    const [deployment] = await askGithub(`/deployments?environment=${name}&per_page=1`, githubDeploymentsSchema);
    if (!deployment) throw new Error('No deployment found');

    // Newest first.
    const statuses = await askGithub(
        `/deployments/${deployment.id}/statuses?per_page=100`,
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
