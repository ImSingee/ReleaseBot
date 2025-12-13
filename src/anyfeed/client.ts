import { ofetch } from 'ofetch';

import type { SubscriptionSourceConfig } from '~/db/schema';
import type { DynamicRequest, JSONFeed } from './types';

const ANYFEED_URL = process.env.ANYFEED_URL;

/**
 * Custom error class for feed fetch errors
 * Includes HTTP status code to help determine retry behavior
 */
export class FeedFetchError extends Error {
  public readonly statusCode: number | undefined;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = 'FeedFetchError';
    this.statusCode = statusCode;
  }

  /**
   * Check if this error should be retried
   * - 5xx errors (server errors): should retry
   * - 4xx errors (client/config errors): should NOT retry
   * - Network errors (no status code): should retry
   */
  get isRetryable(): boolean {
    if (this.statusCode === undefined) {
      // Network error, should retry
      return true;
    }
    // Only retry on 5xx server errors
    return this.statusCode >= 500 && this.statusCode < 600;
  }
}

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
    // Use FeedFetchError to include status code for retry decisions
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
      throw new FeedFetchError(
        `Feed fetch failed: ${fetchError.statusCode} ${errorMessage}`,
        fetchError.statusCode,
      );
    }
    // Network error - no status code, should be retried
    throw new FeedFetchError('Feed fetch failed: Network error');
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
