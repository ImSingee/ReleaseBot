import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { and, count, eq } from 'drizzle-orm';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { auth } from '~auth/server';
import { db, schema } from '~/db';

dayjs.extend(utc);

export interface OverviewStats {
  subscriptionsCount: number;
  notificationsTodayCount: number;
}

// Get overview stats for the current user
export const getOverviewStats = createServerFn({
  method: 'GET',
}).handler(async (): Promise<OverviewStats> => {
  const request = getRequest();
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session) {
    throw new Error('Unauthorized');
  }

  const userId = session.user.id;

  // Get subscriptions count
  const [subscriptionsResult] = await db
    .select({ count: count() })
    .from(schema.subscriptions)
    .where(eq(schema.subscriptions.userId, userId));

  // Get today's notifications count (UTC date)
  const todayUtc = dayjs.utc().format('YYYY-MM-DD');

  const todayStats = await db.query.notificationStats.findFirst({
    where: and(
      eq(schema.notificationStats.userId, userId),
      eq(schema.notificationStats.date, todayUtc),
    ),
  });

  return {
    subscriptionsCount: subscriptionsResult.count,
    notificationsTodayCount: todayStats ? parseInt(todayStats.count, 10) : 0,
  };
});
