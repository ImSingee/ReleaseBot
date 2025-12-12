import { ofetch } from 'ofetch';

import type { SubscriptionSourceConfig } from '~/db/schema';
import type { DynamicRequest, JSONFeed } from './types';

const ANYFEED_URL = process.env.ANYFEED_URL;

if (!ANYFEED_URL) {
  console.warn('ANYFEED_URL environment variable is not set');
}

/**
 * Convert SubscriptionSourceConfig to anyfeed DynamicRequest body
 */
export function sourceConfigToDynamicRequest(
  config: SubscriptionSourceConfig,
): DynamicRequest {
  // For advanced type, use the body directly as it's already a DynamicRequest
  if (config.type === 'advanced') {
    return config.body as DynamicRequest;
  }

  return {
    source: {
      type: 'module',
      id: config.type,
      params: config.params as Record<string, unknown>,
    },
    output: {
      limit: 100,
    },
  };
}

/**
 * Fetch feed from anyfeed Dynamic API
 * @param config - Subscription source configuration
 * @returns JSON Feed response
 */
export async function fetchFeed(
  config: SubscriptionSourceConfig,
): Promise<JSONFeed> {
  if (!ANYFEED_URL) {
    throw new Error('ANYFEED_URL environment variable is not set');
  }

  const body = sourceConfigToDynamicRequest(config);

  try {
    const data = await ofetch<JSONFeed>(
      `${ANYFEED_URL}/_/dynamic?format=jsonfeed`,
      {
        method: 'POST',
        body,
      },
    );

    return data;
  } catch (error: unknown) {
    // Re-throw error without exposing ANYFEED_URL
    const fetchError = error as {
      statusCode?: number;
      statusMessage?: string;
      data?: unknown;
    };
    if (fetchError.statusCode) {
      const errorMessage =
        fetchError.data &&
        typeof fetchError.data === 'object' &&
        'error' in fetchError.data
          ? String((fetchError.data as { error: unknown }).error)
          : fetchError.statusMessage || 'Unknown error';
      throw new Error(
        `Feed fetch failed: ${fetchError.statusCode} ${errorMessage}`,
      );
    }
    throw new Error('Feed fetch failed: Network error');
  }
}

/**
 * Fetch feed preview - returns items with formatted data
 * @param config - Subscription source configuration
 * @returns JSON Feed items
 */
export async function fetchFeedPreview(config: SubscriptionSourceConfig) {
  const feed = await fetchFeed(config);
  return {
    title: feed.title,
    description: feed.description,
    items: feed.items,
  };
}
