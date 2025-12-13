import * as restate from '@restatedev/restate-sdk';
import { and, eq } from 'drizzle-orm';

import { subscriptionChecker } from './subscription-checker';
import { db } from '~/db';
import { subscriptions, userSettings } from '~/db/schema';

/**
 * User with subscription IDs ready for notification
 */
type UserWithSubscriptionIds = {
  userId: string;
  subscriptionIds: Array<string>;
};

export const hourlyChecker = restate.service({
  name: 'HourlyChecker',
  handlers: {
    /**
     * Check all users scheduled for the current hour
     * Called by CronJob every hour at minute 0
     */
    check: async (ctx: restate.Context) => {
      // 1. Get current UTC hour
      const currentHour = new Date(await ctx.date.now()).getUTCHours();

      // 2. Query database: find users scheduled for current hour
      const usersWithSubscriptionIds = await ctx.run(
        'fetch-users',
        async () => {
          return fetchUsersForHour(currentHour);
        },
      );

      // 3. Trigger check for each subscription (async, don't wait)
      let subscriptionCount = 0;
      for (const user of usersWithSubscriptionIds) {
        for (const subscriptionId of user.subscriptionIds) {
          ctx
            .objectSendClient(subscriptionChecker, subscriptionId)
            .checkAndNotify({ trigger: 'cron' });
          subscriptionCount++;
        }
      }

      return {
        checkedAt: new Date(await ctx.date.now()).toISOString(),
        hour: currentHour,
        userCount: usersWithSubscriptionIds.length,
        subscriptionCount,
      };
    },
  },
});

export type HourlyCheckerService = typeof hourlyChecker;

/**
 * Fetch users scheduled for a specific hour with their subscription IDs
 * Query conditions:
 * - userSettings.scheduledDailyPushTime == hour
 * - userSettings.notificationMode == 'daily'
 * - subscriptions enabled
 */
async function fetchUsersForHour(
  hour: number,
): Promise<Array<UserWithSubscriptionIds>> {
  // Get users with daily mode and matching push time
  const usersWithSettings = await db
    .select({
      userId: userSettings.userId,
    })
    .from(userSettings)
    .where(
      and(
        eq(userSettings.notificationMode, 'daily'),
        eq(userSettings.scheduledDailyPushTime, hour),
      ),
    );

  if (usersWithSettings.length === 0) {
    return [];
  }

  const userIds = usersWithSettings.map((u) => u.userId);

  // Get enabled subscriptions for these users
  const userSubscriptions = await db
    .select({
      id: subscriptions.id,
      userId: subscriptions.userId,
    })
    .from(subscriptions)
    .where(eq(subscriptions.enabled, true));

  // Group subscription IDs by user
  const result: Array<UserWithSubscriptionIds> = [];
  for (const userId of userIds) {
    const userSubIds = userSubscriptions
      .filter((s) => s.userId === userId)
      .map((s) => s.id);
    if (userSubIds.length > 0) {
      result.push({
        userId,
        subscriptionIds: userSubIds,
      });
    }
  }

  return result;
}
