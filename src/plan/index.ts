import { eq } from 'drizzle-orm';
import { db, schema } from '~/db';

/** Default limits for users without a userLimits entry (Free plan) */
export const DEFAULT_FREE_LIMITS = {
  planName: 'Free',
  subscriptionLimit: 50,
} as const;

export interface UserLimits {
  planName: string;
  subscriptionLimit: number;
}

/**
 * Get user limits for any user by userId.
 * Returns default Free limits if no userLimits entry exists.
 */
export async function getUserLimitsById(userId: string): Promise<UserLimits> {
  const userLimit = await db.query.userLimits.findFirst({
    where: eq(schema.userLimits.userId, userId),
  });

  if (!userLimit) {
    return { ...DEFAULT_FREE_LIMITS };
  }

  return {
    planName: userLimit.planName,
    subscriptionLimit: userLimit.subscriptionLimit,
  };
}
