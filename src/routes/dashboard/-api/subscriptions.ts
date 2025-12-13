import {
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { toast } from 'sonner';
import type { Subscription, SubscriptionSourceConfig } from '~/db/schema';
import { auth } from '~auth/server';
import { db, schema } from '~/db';
import { fetchFeedPreview } from '~/anyfeed';
import { subscriptionCheckerClient } from '~/restate/client';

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
  ignorePreRelease: z.boolean().optional(),
  arch: z.string().optional(),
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

    // Build sourceConfig based on source type
    let sourceConfig: SubscriptionSourceConfig;

    switch (data.source) {
      case 'github-release':
        sourceConfig = {
          type: 'github-release',
          params: {
            owner: data.sourceConfig.owner as string,
            repo: data.sourceConfig.repo as string,
            ignorePreRelease: data.ignorePreRelease,
          },
        };
        break;
      case 'github-tag':
        sourceConfig = {
          type: 'github-tag',
          params: {
            owner: data.sourceConfig.owner as string,
            repo: data.sourceConfig.repo as string,
          },
        };
        break;
      case 'github-commit':
        sourceConfig = {
          type: 'github-commit',
          params: {
            owner: data.sourceConfig.owner as string,
            repo: data.sourceConfig.repo as string,
          },
        };
        break;
      case 'dockerhub-image-tag':
        sourceConfig = {
          type: 'dockerhub-image-tag',
          params: {
            owner: data.sourceConfig.owner as string,
            image: data.sourceConfig.image as string,
            arch: data.arch,
          },
        };
        break;
      case 'ghcr-image-tag':
        sourceConfig = {
          type: 'ghcr-image-tag',
          params: {
            owner: data.sourceConfig.owner as string,
            image: data.sourceConfig.image as string,
            arch: data.arch,
          },
        };
        break;
      case 'npm-version':
        sourceConfig = {
          type: 'npm-version',
          params: {
            org: (data.sourceConfig.org as string) || undefined,
            package: data.sourceConfig.package as string,
          },
        };
        break;
      case 'cargo-version':
        sourceConfig = {
          type: 'cargo-version',
          params: {
            crate: data.sourceConfig.crate as string,
          },
        };
        break;
      case 'advanced':
        sourceConfig = {
          type: 'advanced',
          body: data.sourceConfig.body as Record<string, unknown>,
        };
        break;
      default:
        throw new Error(`Unsupported source type: ${data.source}`);
    }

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
    void subscriptionCheckerClient(subscription.id).checkAndNotify({
      userId,
      telegramChatId: '', // Not needed for first check (no notification sent)
      sourceConfig,
      subscriptionName: subscription.name || `${subscription.source}`,
      trigger: 'init',
    });

    return subscription;
  });

// Update subscription schema
const UpdateSubscriptionSchema = z.object({
  id: z.string(),
  name: z.string().optional().nullable(),
  enabled: z.boolean().optional(),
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

    const [subscription] = await db
      .update(schema.subscriptions)
      .set({
        name: data.name !== undefined ? data.name : existing.name,
        enabled: data.enabled !== undefined ? data.enabled : existing.enabled,
        updatedAt: new Date(),
      })
      .where(eq(schema.subscriptions.id, data.id))
      .returning();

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

    return subscription;
  });

// React hooks for mutations
export function useCreateSubscription() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: {
      name: string | null;
      source:
        | 'github-release'
        | 'github-tag'
        | 'github-commit'
        | 'dockerhub-image-tag'
        | 'ghcr-image-tag'
        | 'npm-version'
        | 'cargo-version'
        | 'advanced';
      sourceConfig: Record<string, unknown>;
      ignorePreRelease?: boolean;
      arch?: string;
    }) => createSubscription({ data: params }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
      toast.success('Subscription created successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create subscription');
    },
  });
}

export function useUpdateSubscription() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: {
      id: string;
      name?: string | null;
      enabled?: boolean;
    }) => updateSubscription({ data: { ...params, action: 'update' } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
      toast.success('Subscription updated successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update subscription');
    },
  });
}

export function useDeleteSubscription() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: { id: string }) =>
      deleteSubscription({ data: { id: params.id, action: 'delete' } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
      toast.success('Subscription deleted successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete subscription');
    },
  });
}

export function useToggleSubscription() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: { id: string }) =>
      toggleSubscription({ data: params }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to toggle subscription');
    },
  });
}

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

export function usePreviewSubscription() {
  return useMutation({
    mutationFn: (params: { id: string }) =>
      previewSubscription({ data: params }),
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to load preview');
    },
  });
}
