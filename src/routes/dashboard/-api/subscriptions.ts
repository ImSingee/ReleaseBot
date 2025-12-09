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
import type { JsonValue } from 'type-fest';
import { auth } from '~auth/server';
import { db, schema } from '~/db';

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
    'docker',
    'ghcr',
    'npm',
    'cargo',
    'advanced',
    'rss',
  ]),
  sourceConfig: z.record(z.string(), z.unknown()),
  includePrereleases: z.enum(['yes', 'no']).optional(),
  architecture: z.enum(['all', 'amd64', 'arm64']).optional(),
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
          repo: data.sourceConfig.repo as string,
          includePrereleases: data.includePrereleases === 'yes',
        };
        break;
      case 'github-tag':
        sourceConfig = {
          type: 'github-tag',
          repo: data.sourceConfig.repo as string,
        };
        break;
      case 'docker':
        sourceConfig = {
          type: 'docker',
          image: data.sourceConfig.image as string,
          architecture: data.architecture || 'all',
        };
        break;
      case 'ghcr':
        sourceConfig = {
          type: 'ghcr',
          image: data.sourceConfig.image as string,
        };
        break;
      case 'npm':
        sourceConfig = {
          type: 'npm',
          package: data.sourceConfig.package as string,
        };
        break;
      case 'cargo':
        sourceConfig = {
          type: 'cargo',
          crate: data.sourceConfig.crate as string,
        };
        break;
      case 'advanced':
        sourceConfig = {
          type: 'advanced',
          config: data.sourceConfig.config as Record<string, JsonValue>,
        };
        break;
      case 'rss':
        sourceConfig = {
          type: 'rss',
          url: data.sourceConfig.url as string,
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
        | 'docker'
        | 'ghcr'
        | 'npm'
        | 'cargo'
        | 'advanced'
        | 'rss';
      sourceConfig: Record<string, unknown>;
      includePrereleases?: 'yes' | 'no';
      architecture?: 'all' | 'amd64' | 'arm64';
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
