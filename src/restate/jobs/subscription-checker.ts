import * as restate from '@restatedev/restate-sdk';
import { TerminalError } from '@restatedev/restate-sdk';
import { eq } from 'drizzle-orm';

import { telegramNotifier } from './telegram-notifier';
import { db } from '~/db';
import { subscriptions } from '~/db/schema';
import { FeedFetchError, fetchFeed } from '~/anyfeed/client';

// State key for storing feed history
const STATE_KEY = 'state';

/**
 * Stored feed item (full data for diff)
 */
export type FeedItemState = {
  id: string;
  title?: string;
  url?: string;
  content_html?: string;
  content_text?: string;
  date_published?: string;
  date_modified?: string;
};

/**
 * Full stored state for a subscription
 */
export type StoredState = {
  lastFeed: {
    title?: string;
    description?: string;
    home_page_url?: string;
  };
  lastItems: Array<FeedItemState>;
  lastCheckedAt: string;
};

/**
 * Trigger source for the check request
 */
export type CheckTrigger = 'init' | 'cron' | 'update';

/**
 * Request to check and notify for a subscription
 * All other data (userId, telegramChatId, sourceConfig, subscriptionName)
 * are fetched from database using ctx.key (subscriptionId)
 */
export type CheckRequest = {
  /** Source of the trigger (init = subscription creation, cron = scheduled check) */
  trigger?: CheckTrigger;
  /** Silent mode: update state without sending notifications (used when re-activating a subscription) */
  silent?: boolean;
};

export const subscriptionChecker = restate.object({
  name: 'SubscriptionChecker',
  handlers: {
    /**
     * Check for updates and send notification if there are new items
     * - First check: store all items as history, no notification
     * - Subsequent checks: diff and send batch notification for new items
     */
    checkAndNotify: async (ctx: restate.ObjectContext, req: CheckRequest) => {
      const subscriptionId = ctx.key;

      // 1. Fetch subscription info from database
      const subscriptionInfo = await ctx.run('fetch-subscription', async () => {
        const [subscription] = await db
          .select({
            id: subscriptions.id,
            userId: subscriptions.userId,
            name: subscriptions.name,
            source: subscriptions.source,
            sourceConfig: subscriptions.sourceConfig,
            enabled: subscriptions.enabled,
          })
          .from(subscriptions)
          .where(eq(subscriptions.id, subscriptionId));

        return subscription ?? null;
      });

      // Subscription not found or deleted
      if (!subscriptionInfo) {
        throw new TerminalError(
          `Subscription ${subscriptionId} not found, skipping check`,
        );
      }

      // Subscription disabled
      if (!subscriptionInfo.enabled) {
        return {
          subscriptionId,
          skipped: true,
          reason: 'subscription_disabled',
          trigger: req.trigger,
        };
      }

      const { userId, sourceConfig } = subscriptionInfo;

      // 2. Fetch latest feed from anyfeed API
      // Handle errors based on whether they are retryable:
      // - 5xx errors (server errors) and network errors: let Restate retry
      // - 4xx errors (client/config errors): throw TerminalError to stop retries
      const feed = await ctx.run('fetch-feed', async () => {
        try {
          return await fetchFeed(sourceConfig);
        } catch (error) {
          if (error instanceof FeedFetchError && !error.isRetryable) {
            // Config error (4xx) - don't retry
            throw new TerminalError(error.message, {
              errorCode: error.statusCode,
            });
          }
          // Server error (5xx) or network error - let Restate retry
          throw error;
        }
      });

      // Use subscription name, fallback to feed title (display name), then source type
      const subscriptionName =
        subscriptionInfo.name || feed.title || subscriptionInfo.source;

      // 3. Get stored full history state
      const lastState = await ctx.get<StoredState>(STATE_KEY);
      const isFirstCheck = lastState === null;

      // 4. Calculate new items (diff)
      let newItems: Array<FeedItemState> = [];
      if (!isFirstCheck) {
        const lastItemIds = new Set(lastState.lastItems.map((item) => item.id));
        newItems = feed.items
          .filter((item) => !lastItemIds.has(item.id))
          .map((item) => ({
            id: item.id,
            title: item.title,
            url: item.url,
            content_html: item.content_html,
            content_text: item.content_text,
            date_published: item.date_published,
            date_modified: item.date_modified,
          }));
      }

      // 5. If there are new items and not first check, send batch notification
      //    First check: store all items as history, don't send notification
      //    Silent mode: update state without sending notifications (used when re-activating)
      //    TelegramNotifier will fetch telegramChatId internally based on userId
      if (newItems.length > 0 && !isFirstCheck && !req.silent) {
        // Send one batch notification (containing all new versions)
        ctx.serviceSendClient(telegramNotifier).sendBatchUpdateNotification({
          userId,
          subscriptionName,
          newItems: newItems.map((item) => ({
            id: item.id,
            title: item.title,
            url: item.url,
            content_text: item.content_text,
            date_published: item.date_published,
          })),
        });
      }

      // 6. Update stored state (full)
      const newState: StoredState = {
        lastFeed: {
          title: feed.title,
          description: feed.description,
          home_page_url: feed.home_page_url,
        },
        lastItems: feed.items.map((item) => ({
          id: item.id,
          title: item.title,
          url: item.url,
          content_html: item.content_html,
          content_text: item.content_text,
          date_published: item.date_published,
          date_modified: item.date_modified,
        })),
        lastCheckedAt: new Date(await ctx.date.now()).toISOString(),
      };
      ctx.set<StoredState>(STATE_KEY, newState);

      return {
        subscriptionId,
        newItemsCount: newItems.length,
        totalItems: feed.items.length,
        isFirstCheck,
        notificationSent: newItems.length > 0 && !isFirstCheck && !req.silent,
        silent: req.silent,
        trigger: req.trigger,
      };
    },

    /**
     * Get current stored state (for debugging)
     */
    getState: restate.handlers.object.shared(
      async (ctx: restate.ObjectSharedContext) => {
        return ctx.get<StoredState>(STATE_KEY);
      },
    ),

    /**
     * Clear state (call when subscription is deleted)
     */
    clear: async (ctx: restate.ObjectContext) => {
      ctx.clearAll();
      return { cleared: true, subscriptionId: ctx.key };
    },
  },
});

export type SubscriptionCheckerService = typeof subscriptionChecker;
