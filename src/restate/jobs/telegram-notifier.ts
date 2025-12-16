import * as restate from '@restatedev/restate-sdk';
import { TerminalError } from '@restatedev/restate-sdk';
import { and, eq, sql } from 'drizzle-orm';

import { db } from '~/db';
import {
  notificationChannels,
  notificationStats,
  userSettings,
} from '~/db/schema';

// Telegram API permanent error codes (should not retry)
const TELEGRAM_PERMANENT_ERROR_CODES = [
  403, // Forbidden - bot was blocked by the user
  400, // Bad Request - chat not found, user deactivated, etc.
];

// Specific permanent error descriptions
const TELEGRAM_PERMANENT_ERROR_DESCRIPTIONS = [
  'bot was blocked by the user',
  'user is deactivated',
  'chat not found',
  'group chat was deactivated',
  'PEER_ID_INVALID',
];

// Error description to user-friendly pause reason mapping
const PAUSE_REASON_MAP: Record<string, string> = {
  'bot was blocked by the user': 'you blocked the bot',
  'user is deactivated': 'your Telegram account is deactivated',
  'chat not found': 'the chat was not found',
  'group chat was deactivated': 'the group chat was deactivated',
  peer_id_invalid: 'the chat ID is invalid',
};

// Default pause reason when no specific match is found
const DEFAULT_PAUSE_REASON = 'Telegram notification failed permanently';

// Max length for content_text in notification
const MAX_CONTENT_LENGTH = 400;

// Telegram API message length limit
const TELEGRAM_MAX_MESSAGE_LENGTH = 4096;

export type NewItemInfo = {
  id: string;
  title?: string;
  url?: string;
  content_text?: string;
  date_published?: string;
};

export type BatchUpdateNotificationRequest = {
  userId: string;
  subscriptionName: string;
  newItems: Array<NewItemInfo>;
};

export const telegramNotifier = restate.service({
  name: 'TelegramNotifier',
  handlers: {
    /**
     * Send batch update notification and record stats
     * Multiple new versions are combined into one message
     * Fetches telegramChatId internally based on userId
     */
    sendBatchUpdateNotification: async (
      ctx: restate.Context,
      req: BatchUpdateNotificationRequest,
    ) => {
      // 1. Fetch telegram channel for the user
      const telegramChatId = await ctx.run(
        'fetch-telegram-chat-id',
        async () => {
          const [channel] = await db
            .select({
              telegramChatId: notificationChannels.telegramChatId,
            })
            .from(notificationChannels)
            .where(
              and(
                eq(notificationChannels.userId, req.userId),
                eq(notificationChannels.type, 'telegram'),
                eq(notificationChannels.enabled, true),
              ),
            );

          return channel?.telegramChatId ?? null;
        },
      );

      // If no telegram channel configured, skip notification
      if (!telegramChatId) {
        return {
          sent: false,
          userId: req.userId,
          itemCount: req.newItems.length,
          reason: 'no_telegram_channel',
        };
      }

      // 2. Format and split messages if needed (Telegram limit: 4096 chars)
      const messages = formatMessagesForTelegram(
        req.subscriptionName,
        req.newItems,
      );

      // 3. Send Telegram messages (with permanent error detection and auto-pause)
      // Send each message in sequence; stop on first permanent error
      for (let i = 0; i < messages.length; i++) {
        const message = messages[i];
        const sendResult = await ctx.run(
          `send-telegram-${i + 1}-of-${messages.length}`,
          async () => {
            try {
              await sendTelegramMessageWithErrorHandling(
                Number(telegramChatId),
                message,
              );
              return { success: true, error: null };
            } catch (error) {
              if (error instanceof TerminalError) {
                // Permanent error: return error info for later handling
                return { success: false, error: error.message };
              }
              // Temporary error: re-throw for Restate to retry
              throw error;
            }
          },
        );

        // 4. If permanent error, auto-pause user notification and stop sending
        if (!sendResult.success && sendResult.error) {
          await ctx.run('auto-pause-notification', async () => {
            await autoPauseUserNotification(req.userId, sendResult.error);
          });

          return {
            sent: false,
            userId: req.userId,
            itemCount: req.newItems.length,
            reason: 'telegram_permanent_error',
            error: sendResult.error,
            autoPaused: true,
            messagesSent: i,
            totalMessages: messages.length,
          };
        }
      }

      // 5. Update notification stats (notificationStats table)
      //    Note: one batch notification counts as 1, not by item count
      await ctx.run('update-stats', async () => {
        const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

        await db
          .insert(notificationStats)
          .values({
            userId: req.userId,
            date: today,
            count: 1,
          })
          .onConflictDoUpdate({
            target: [notificationStats.userId, notificationStats.date],
            set: {
              count: sql`${notificationStats.count} + 1`,
              updatedAt: new Date(),
            },
          });
      });

      return {
        sent: true,
        userId: req.userId,
        itemCount: req.newItems.length,
        messageCount: messages.length,
      };
    },
  },
});

export type TelegramNotifierService = typeof telegramNotifier;

/**
 * Send Telegram message, distinguishing permanent vs temporary errors
 * - Permanent error: throw TerminalError, no retry
 * - Temporary error: throw normal Error, Restate will auto retry
 */
async function sendTelegramMessageWithErrorHandling(
  chatId: number,
  text: string,
): Promise<void> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    throw new TerminalError('TELEGRAM_BOT_TOKEN is not set');
  }

  const response = await fetch(
    `https://api.telegram.org/bot${botToken}/sendMessage`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'MarkdownV2',
        disable_web_page_preview: true,
      }),
    },
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorDescription =
      (errorData as { description?: string }).description || '';

    // Check if it's a permanent error
    const isPermanentError =
      TELEGRAM_PERMANENT_ERROR_CODES.includes(response.status) &&
      TELEGRAM_PERMANENT_ERROR_DESCRIPTIONS.some((desc) =>
        errorDescription.toLowerCase().includes(desc.toLowerCase()),
      );

    if (isPermanentError) {
      // Permanent error: throw TerminalError, Restate won't retry
      throw new TerminalError(
        `Telegram permanent error: ${response.status} - ${errorDescription}`,
      );
    }

    // Temporary error: throw normal Error, Restate will auto retry
    throw new Error(
      `Telegram temporary error: ${response.status} - ${errorDescription}`,
    );
  }
}

/**
 * Format batch notification message
 * Combines multiple new versions into one message
 */
function formatBatchNotificationMessage(
  subscriptionName: string,
  items: Array<NewItemInfo>,
): string {
  const lines: Array<string> = [
    `🔔 *${escapeMarkdownV2(subscriptionName)}*`,
    '',
    items.length === 1
      ? escapeMarkdownV2('New release:')
      : escapeMarkdownV2(`${items.length} new releases:`),
  ];

  // List each new version
  for (const item of items) {
    lines.push('');

    // Title (bold)
    const title = item.title
      ? escapeMarkdownV2(item.title)
      : escapeMarkdownV2(item.id);
    if (item.url) {
      lines.push(`*• [${title}](${escapeMarkdownV2Url(item.url)})*`);
    } else {
      lines.push(`*• ${title}*`);
    }

    // Date
    if (item.date_published) {
      const date = new Date(item.date_published);
      const dateStr = date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
      lines.push(`  📅 ${escapeMarkdownV2(dateStr)}`);
    }

    // Content (truncated, in code block)
    if (item.content_text) {
      const content = truncateContent(item.content_text, MAX_CONTENT_LENGTH);
      if (content) {
        lines.push(`\`\`\`\n${escapeMarkdownV2CodeBlock(content)}\n\`\`\``);
      }
    }
  }

  return lines.join('\n');
}

/**
 * Format a single item for the notification message
 */
function formatSingleItem(item: NewItemInfo): string {
  const lines: Array<string> = [];

  // Title (bold)
  const title = item.title
    ? escapeMarkdownV2(item.title)
    : escapeMarkdownV2(item.id);
  if (item.url) {
    lines.push(`*• [${title}](${escapeMarkdownV2Url(item.url)})*`);
  } else {
    lines.push(`*• ${title}*`);
  }

  // Date
  if (item.date_published) {
    const date = new Date(item.date_published);
    const dateStr = date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    lines.push(`  📅 ${escapeMarkdownV2(dateStr)}`);
  }

  // Content (truncated, in code block)
  if (item.content_text) {
    const content = truncateContent(item.content_text, MAX_CONTENT_LENGTH);
    if (content) {
      lines.push(`\`\`\`\n${escapeMarkdownV2CodeBlock(content)}\n\`\`\``);
    }
  }

  return lines.join('\n');
}

/**
 * Format the header part of the notification message
 */
function formatMessageHeader(
  subscriptionName: string,
  itemCount: number,
  partIndex?: number,
  totalParts?: number,
): string {
  const lines: Array<string> = [`🔔 *${escapeMarkdownV2(subscriptionName)}*`];

  if (partIndex !== undefined && totalParts !== undefined && totalParts > 1) {
    lines.push(escapeMarkdownV2(`(${partIndex}/${totalParts})`));
  }

  lines.push('');
  lines.push(
    itemCount === 1
      ? escapeMarkdownV2('New release:')
      : escapeMarkdownV2(`${itemCount} new releases:`),
  );

  return lines.join('\n');
}

/**
 * Split items into multiple messages if the total length exceeds Telegram's limit
 * Each message will have its own header with the subscription name
 */
function formatMessagesForTelegram(
  subscriptionName: string,
  items: Array<NewItemInfo>,
): Array<string> {
  // If there's only one item, no need to split
  if (items.length === 1) {
    return [formatBatchNotificationMessage(subscriptionName, items)];
  }

  // Pre-format all items
  const formattedItems = items.map((item) => formatSingleItem(item));

  // Try to fit all items in one message first
  const singleMessage = formatBatchNotificationMessage(subscriptionName, items);
  if (singleMessage.length <= TELEGRAM_MAX_MESSAGE_LENGTH) {
    return [singleMessage];
  }

  // Need to split: group items into chunks that fit within the limit
  const itemChunks: Array<Array<NewItemInfo>> = [];
  let currentItems: Array<{ item: NewItemInfo; formatted: string }> = [];
  let currentLength = 0;

  // Estimate header length (will be recalculated for each message)
  const baseHeaderLength =
    formatMessageHeader(subscriptionName, items.length, 1, 99).length + 10; // +10 for safety margin

  for (let i = 0; i < items.length; i++) {
    const itemText = formattedItems[i];
    const itemLength = itemText.length + 2; // +2 for the blank line before each item

    // Check if adding this item would exceed the limit
    if (
      currentItems.length > 0 &&
      currentLength + itemLength + baseHeaderLength >
        TELEGRAM_MAX_MESSAGE_LENGTH
    ) {
      // Save current chunk and start a new one
      itemChunks.push(currentItems.map((x) => x.item));
      currentItems = [];
      currentLength = 0;
    }

    currentItems.push({ item: items[i], formatted: itemText });
    currentLength += itemLength;
  }

  // Don't forget the last chunk
  if (currentItems.length > 0) {
    itemChunks.push(currentItems.map((x) => x.item));
  }

  // Now format each chunk with proper headers
  const totalParts = itemChunks.length;
  return itemChunks.map((chunkItems, index) => {
    const header = formatMessageHeader(
      subscriptionName,
      chunkItems.length,
      index + 1,
      totalParts,
    );

    const itemsText = chunkItems
      .map((item) => '\n' + formatSingleItem(item))
      .join('\n');

    return header + itemsText;
  });
}

/**
 * Escape MarkdownV2 special characters for normal text
 * Characters that need escaping: _ * [ ] ( ) ~ ` > # + - = | { } . !
 */
function escapeMarkdownV2(text: string): string {
  return text.replace(/[_*[\]()~`>#+\-=|{}.!\\]/g, '\\$&');
}

/**
 * Escape characters inside pre and code entities
 * According to Telegram MarkdownV2 rules: all ` and \ must be escaped
 */
function escapeMarkdownV2CodeBlock(text: string): string {
  return text.replace(/[`\\]/g, '\\$&');
}

/**
 * Escape characters inside inline link URL (the (...) part)
 * According to Telegram MarkdownV2 rules: all ) and \ must be escaped
 */
function escapeMarkdownV2Url(url: string): string {
  return url.replace(/[)\\]/g, '\\$&');
}

/**
 * Truncate content to max length, adding ellipsis if needed
 */
function truncateContent(text: string, maxLength: number): string {
  // Clean up whitespace
  const cleaned = text.replace(/\s+/g, ' ').trim();

  if (cleaned.length <= maxLength) {
    return cleaned;
  }

  return cleaned.slice(0, maxLength - 3) + '...';
}

/**
 * Extract user-friendly pause reason from Telegram error description
 */
function getPauseReasonFromError(errorDescription: string): string {
  const lowerDesc = errorDescription.toLowerCase();

  for (const [key, reason] of Object.entries(PAUSE_REASON_MAP)) {
    if (lowerDesc.includes(key.toLowerCase())) {
      return reason;
    }
  }

  return DEFAULT_PAUSE_REASON;
}

/**
 * Auto-pause user notification when a permanent error is detected
 */
async function autoPauseUserNotification(
  userId: string,
  errorDescription: string,
): Promise<void> {
  const pauseReason = getPauseReasonFromError(errorDescription);

  await db
    .insert(userSettings)
    .values({
      userId,
      notificationMode: 'paused',
      scheduledDailyPushTime: null,
      pausedReason: pauseReason,
    })
    .onConflictDoUpdate({
      target: userSettings.userId,
      set: {
        notificationMode: 'paused',
        pausedReason: pauseReason,
        updatedAt: new Date(),
      },
    });
}
