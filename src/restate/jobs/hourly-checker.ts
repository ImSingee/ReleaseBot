import * as restate from '@restatedev/restate-sdk';
import { and, eq } from 'drizzle-orm';

import { subscriptionChecker } from './subscription-checker';
import { db } from '~/db';
import { notificationChannels, subscriptions, userSettings } from '~/db/schema';

/**
 * User with subscriptions ready for notification
 */
type UserWithSubscriptions = {
  userId: string;
  telegramChatId: string;
  subscriptions: Array<{
    id: string;
    name: string | null;
    source: string;
    sourceConfig: unknown;
  }>;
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
      const usersWithSubscriptions = await ctx.run('fetch-users', async () => {
        return fetchUsersForHour(currentHour);
      });

      // 3. Trigger check for each subscription (async, don't wait)
      let subscriptionCount = 0;
      for (const user of usersWithSubscriptions) {
        for (const subscription of user.subscriptions) {
          ctx
            .objectSendClient(subscriptionChecker, subscription.id)
            .checkAndNotify({
              userId: user.userId,
              telegramChatId: user.telegramChatId,
              sourceConfig: subscription.sourceConfig as any,
              subscriptionName: subscription.name || `${subscription.source}`,
            });
          subscriptionCount++;
        }
      }

      return {
        checkedAt: new Date(await ctx.date.now()).toISOString(),
        hour: currentHour,
        userCount: usersWithSubscriptions.length,
        subscriptionCount,
      };
    },
  },
});

export type HourlyCheckerService = typeof hourlyChecker;

/**
 * Fetch users scheduled for a specific hour with their subscriptions
 * Query conditions:
 * - userSettings.scheduledDailyPushTime == hour
 * - userSettings.notificationMode == 'daily'
 * - notificationChannels.type == 'telegram' and enabled
 * - subscriptions enabled
 */
async function fetchUsersForHour(
  hour: number,
): Promise<Array<UserWithSubscriptions>> {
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

  // Get telegram channels for these users
  const channels = await db
    .select({
      userId: notificationChannels.userId,
      telegramChatId: notificationChannels.telegramChatId,
    })
    .from(notificationChannels)
    .where(
      and(
        eq(notificationChannels.type, 'telegram'),
        eq(notificationChannels.enabled, true),
      ),
    );

  // Filter to only users in our list and with telegram chat id
  const userTelegramMap = new Map<string, string>();
  for (const channel of channels) {
    if (userIds.includes(channel.userId) && channel.telegramChatId) {
      userTelegramMap.set(channel.userId, channel.telegramChatId);
    }
  }

  if (userTelegramMap.size === 0) {
    return [];
  }

  // Get enabled subscriptions for these users
  const userSubscriptions = await db
    .select({
      id: subscriptions.id,
      userId: subscriptions.userId,
      name: subscriptions.name,
      source: subscriptions.source,
      sourceConfig: subscriptions.sourceConfig,
    })
    .from(subscriptions)
    .where(eq(subscriptions.enabled, true));

  // Group subscriptions by user
  const result: Array<UserWithSubscriptions> = [];
  for (const [userId, telegramChatId] of userTelegramMap) {
    const userSubs = userSubscriptions.filter((s) => s.userId === userId);
    if (userSubs.length > 0) {
      result.push({
        userId,
        telegramChatId,
        subscriptions: userSubs.map((s) => ({
          id: s.id,
          name: s.name,
          source: s.source,
          sourceConfig: s.sourceConfig,
        })),
      });
    }
  }

  return result;
}
