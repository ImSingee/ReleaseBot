import { queryOptions } from '@tanstack/react-query';
import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { and, count, eq } from 'drizzle-orm';
import { z } from 'zod';
import {
  PreviewSubscriptionInputSchema,
  buildSubscriptionSourceConfig,
} from '../subscriptions/-preview';
import type { Subscription, SubscriptionSourceConfig } from '~/db/schema';
import { getUserLimitsById } from '~/plan';
import { auth } from '~auth/server';
import { db, schema } from '~/db';
import { fetchFeedPreview } from '~/anyfeed';
import { subscriptionCheckerSendClient } from '~/restate/client';

// Re-export type for client use
export type { Subscription };

// Get all subscriptions for the current user
export const getSubscriptions = createServerFn({
  method: 'GET',
}).handler(async () => {
  const request = getRequest();
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session) {
    throw new Error('Unauthorized');
  }

  const userId = session.user.id;

  const subscriptions = await db.query.subscriptions.findMany({
    where: eq(schema.subscriptions.userId, userId),
    orderBy: (subs, { desc }) => [desc(subs.createdAt)],
  });

  return subscriptions;
});

// Get a single subscription by ID
export const getSubscriptionById = createServerFn({
  method: 'GET',
})
  .inputValidator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request.headers });

    if (!session) {
      throw new Error('Unauthorized');
    }

    const userId = session.user.id;

    const subscription = await db.query.subscriptions.findFirst({
      where: and(
        eq(schema.subscriptions.id, data.id),
        eq(schema.subscriptions.userId, userId),
      ),
    });

    if (!subscription) {
      throw new Error('Subscription not found');
    }

    return subscription;
  });

export const subscriptionsQueryOptions = queryOptions({
  queryKey: ['subscriptions'],
  queryFn: () => getSubscriptions(),
  refetchOnWindowFocus: true,
});

// Create subscription schema
const CreateSubscriptionSchema = z.object({
  name: z.string().optional().nullable(),
  source: z.enum([
    'github-release',
    'github-tag',
    'github-commit',
    'dockerhub-image-tag',
    'ghcr-image-tag',
    'npm-version',
    'cargo-version',
    'advanced',
  ]),
  sourceConfig: z.record(z.string(), z.unknown()),
});

// Create a new subscription
export const createSubscription = createServerFn({
  method: 'POST',
})
  .inputValidator(CreateSubscriptionSchema)
  .handler(async ({ data }) => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request.headers });

    if (!session) {
      throw new Error('Unauthorized');
    }

    const userId = session.user.id;

    // Check subscription limit
    const [currentCountResult, userLimits] = await Promise.all([
      db
        .select({ count: count() })
        .from(schema.subscriptions)
        .where(eq(schema.subscriptions.userId, userId)),
      getUserLimitsById(userId),
    ]);
    const currentCount = currentCountResult[0].count;

    if (currentCount >= userLimits.subscriptionLimit) {
      throw new Error(
        `Subscription limit reached. You can have at most ${userLimits.subscriptionLimit} subscriptions.`,
      );
    }

    const sourceConfig: SubscriptionSourceConfig =
      buildSubscriptionSourceConfig({
        source: data.source,
        sourceConfig: data.sourceConfig,
      });

    const [subscription] = await db
      .insert(schema.subscriptions)
      .values({
        userId,
        name: data.name || null,
        source: data.source,
        sourceConfig,
        enabled: true,
      })
      .returning();

    // Trigger initial check via Restate to populate feed history
    // First check won't send notifications, just stores historical data
    // Using send() for fire-and-forget (non-blocking)
    await subscriptionCheckerSendClient(subscription.id).checkAndNotify({
      trigger: 'init',
    });

    return subscription;
  });

// Update subscription schema
const UpdateSubscriptionSchema = z.object({
  id: z.string(),
  name: z.string().optional().nullable(),
  enabled: z.boolean().optional(),
  source: z
    .enum([
      'github-release',
      'github-tag',
      'github-commit',
      'dockerhub-image-tag',
      'ghcr-image-tag',
      'npm-version',
      'cargo-version',
      'advanced',
    ])
    .optional(),
  sourceConfig: z.record(z.string(), z.unknown()).optional(),
  action: z.literal('update'),
});

// Update a subscription
export const updateSubscription = createServerFn({
  method: 'POST',
})
  .inputValidator(UpdateSubscriptionSchema)
  .handler(async ({ data }) => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request.headers });

    if (!session) {
      throw new Error('Unauthorized');
    }

    const userId = session.user.id;

    // Verify ownership
    const existing = await db.query.subscriptions.findFirst({
      where: and(
        eq(schema.subscriptions.id, data.id),
        eq(schema.subscriptions.userId, userId),
      ),
    });

    if (!existing) {
      throw new Error('Subscription not found');
    }

    // Check if source or sourceConfig changed
    const sourceChanged =
      data.source !== undefined && data.source !== existing.source;
    const sourceConfigChanged =
      data.sourceConfig !== undefined &&
      JSON.stringify(
        buildSubscriptionSourceConfig({
          source: data.source || existing.source,
          sourceConfig: data.sourceConfig,
        }),
      ) !== JSON.stringify(existing.sourceConfig);
    const enabledChanged =
      data.enabled !== undefined && data.enabled !== existing.enabled;

    // Build new sourceConfig if source or sourceConfig changed
    let newSourceConfig = existing.sourceConfig;
    if (data.source !== undefined || data.sourceConfig !== undefined) {
      newSourceConfig = buildSubscriptionSourceConfig({
        source: data.source || existing.source,
        sourceConfig: data.sourceConfig || {},
      });
    }

    const [subscription] = await db
      .update(schema.subscriptions)
      .set({
        name: data.name !== undefined ? data.name : existing.name,
        enabled: data.enabled !== undefined ? data.enabled : existing.enabled,
        source: data.source !== undefined ? data.source : existing.source,
        sourceConfig: newSourceConfig,
        updatedAt: new Date(),
      })
      .where(eq(schema.subscriptions.id, data.id))
      .returning();

    // Trigger silent check when source, sourceConfig, or enabled changed
    // This ensures version tracking is updated without sending notifications
    if (sourceChanged || sourceConfigChanged || enabledChanged) {
      try {
        await subscriptionCheckerSendClient(data.id).checkAndNotify({
          trigger: 'update',
          silent: true,
        });
      } catch (err) {
        console.error('Failed to trigger silent check on update:', err);
      }
    }

    return subscription;
  });

// Delete a subscription
export const deleteSubscription = createServerFn({
  method: 'POST',
})
  .inputValidator(z.object({ id: z.string(), action: z.literal('delete') }))
  .handler(async ({ data }): Promise<void> => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request.headers });

    if (!session) {
      throw new Error('Unauthorized');
    }

    const userId = session.user.id;

    // Verify ownership
    const existing = await db.query.subscriptions.findFirst({
      where: and(
        eq(schema.subscriptions.id, data.id),
        eq(schema.subscriptions.userId, userId),
      ),
    });

    if (!existing) {
      throw new Error('Subscription not found');
    }

    await db
      .delete(schema.subscriptions)
      .where(eq(schema.subscriptions.id, data.id));

    // Clear the subscription checker state for the deleted subscription
    try {
      await subscriptionCheckerSendClient(data.id).clear();
    } catch (err) {
      console.error('Failed to clear subscription checker state:', err);
    }
  });

// Toggle subscription enabled/disabled
export const toggleSubscription = createServerFn({
  method: 'POST',
})
  .inputValidator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request.headers });

    if (!session) {
      throw new Error('Unauthorized');
    }

    const userId = session.user.id;

    // Verify ownership
    const existing = await db.query.subscriptions.findFirst({
      where: and(
        eq(schema.subscriptions.id, data.id),
        eq(schema.subscriptions.userId, userId),
      ),
    });

    if (!existing) {
      throw new Error('Subscription not found');
    }

    const [subscription] = await db
      .update(schema.subscriptions)
      .set({
        enabled: !existing.enabled,
        updatedAt: new Date(),
      })
      .where(eq(schema.subscriptions.id, data.id))
      .returning();

    // When re-activating a subscription, trigger a silent check to update state
    // without sending notifications for versions released during deactivation
    if (!existing.enabled) {
      try {
        await subscriptionCheckerSendClient(data.id).checkAndNotify({
          trigger: 'update',
          silent: true,
        });
      } catch (err) {
        console.error('Failed to trigger silent check on reactivation:', err);
      }
    }

    return subscription;
  });

// Preview subscription feed
export const previewSubscription = createServerFn({
  method: 'POST',
})
  .inputValidator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request.headers });

    if (!session) {
      throw new Error('Unauthorized');
    }

    const userId = session.user.id;

    // Verify ownership and get subscription
    const subscription = await db.query.subscriptions.findFirst({
      where: and(
        eq(schema.subscriptions.id, data.id),
        eq(schema.subscriptions.userId, userId),
      ),
    });

    if (!subscription) {
      throw new Error('Subscription not found');
    }

    // Fetch feed preview using anyfeed
    const preview = await fetchFeedPreview(subscription.sourceConfig);

    return preview;
  });

// Preview subscription feed (by config; used by "new" page)
export const previewSubscriptionByConfig = createServerFn({
  method: 'POST',
})
  .inputValidator(PreviewSubscriptionInputSchema)
  .handler(async ({ data }) => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request.headers });

    if (!session) {
      throw new Error('Unauthorized');
    }

    const sourceConfig = buildSubscriptionSourceConfig(data);
    const preview = await fetchFeedPreview(sourceConfig);
    return preview;
  });
