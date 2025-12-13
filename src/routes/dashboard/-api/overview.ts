import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { and, count, eq, gte } from 'drizzle-orm';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import type { SubscriptionSourceType } from '~/db/schema';
import { auth } from '~auth/server';
import { db, schema } from '~/db';

dayjs.extend(utc);

export interface NotificationDayStat {
  date: string;
  count: number;
}

export interface SubscriptionSourceStat {
  source: SubscriptionSourceType;
  count: number;
}

export interface OverviewStats {
  subscriptionsCount: number;
  notificationsLast7Days: Array<NotificationDayStat>;
  subscriptionSources: Array<SubscriptionSourceStat>;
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

  // Get last 7 days notifications (UTC date)
  const today = dayjs.utc();
  const sevenDaysAgo = today.subtract(6, 'day').format('YYYY-MM-DD');

  const statsRows = await db.query.notificationStats.findMany({
    where: and(
      eq(schema.notificationStats.userId, userId),
      gte(schema.notificationStats.date, sevenDaysAgo),
    ),
  });

  // Create a map of date -> count from DB results
  const statsMap = new Map(statsRows.map((row) => [row.date, row.count]));

  // Build array for last 7 days (oldest to newest)
  const notificationsLast7Days: Array<NotificationDayStat> = [];
  for (let i = 6; i >= 0; i--) {
    const date = today.subtract(i, 'day').format('YYYY-MM-DD');
    notificationsLast7Days.push({
      date,
      count: statsMap.get(date) ?? 0,
    });
  }

  // Get subscription sources distribution
  const sourcesResult = await db
    .select({
      source: schema.subscriptions.source,
      count: count(),
    })
    .from(schema.subscriptions)
    .where(eq(schema.subscriptions.userId, userId))
    .groupBy(schema.subscriptions.source);

  const subscriptionSources: Array<SubscriptionSourceStat> = sourcesResult.map(
    (row) => ({
      source: row.source,
      count: row.count,
    }),
  );

  return {
    subscriptionsCount: subscriptionsResult.count,
    notificationsLast7Days,
    subscriptionSources,
  };
});
