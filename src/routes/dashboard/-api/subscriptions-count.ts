import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { count, eq } from 'drizzle-orm';
import { auth } from '~auth/server';
import { db, schema } from '~/db';

/**
 * Get subscription count for the current user.
 */
export const getSubscriptionsCount = createServerFn({
  method: 'GET',
}).handler(async (): Promise<number> => {
  const request = getRequest();
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session) {
    throw new Error('Unauthorized');
  }

  const [result] = await db
    .select({ count: count() })
    .from(schema.subscriptions)
    .where(eq(schema.subscriptions.userId, session.user.id));

  return result.count;
});
