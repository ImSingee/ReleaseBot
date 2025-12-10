import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import type { UserLimits } from '~/plan';
import { auth } from '~auth/server';
import { getUserLimitsById } from '~/plan';

export type { UserLimits };

/**
 * Get user limits for the current user.
 * Returns default Free limits if no userLimits entry exists.
 */
export const getUserLimits = createServerFn({
  method: 'GET',
}).handler(async (): Promise<UserLimits> => {
  const request = getRequest();
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session) {
    throw new Error('Unauthorized');
  }

  return getUserLimitsById(session.user.id);
});
