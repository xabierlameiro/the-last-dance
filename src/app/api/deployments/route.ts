import { ApiError, apiRoute } from '@/helpers/apiRoute';
import { CACHE } from '@/helpers/http';
import { readLatestDeployment } from '@/services/github';
import { deploymentEnvironmentSchema } from '../../../types/schemas';

export const GET = apiRoute(CACHE.deployment, () => {
    const environment = deploymentEnvironmentSchema.safeParse(process.env.NEXT_PUBLIC_ENV);
    if (!environment.success) {
        console.error('NEXT_PUBLIC_ENV has to be production or preview');
        throw new ApiError(500, 'Configuration error');
    }
    return readLatestDeployment(environment.data);
});
