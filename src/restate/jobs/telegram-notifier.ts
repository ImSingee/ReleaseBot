import * as restate from '@restatedev/restate-sdk';
import { TerminalError } from '@restatedev/restate-sdk';
import { and, eq, sql } from 'drizzle-orm';

import { db } from '~/db';
import { notificationChannels, notificationStats } from '~/db/schema';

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

// Max length for content_text in notification
const MAX_CONTENT_LENGTH = 200;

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

      // 2. Format batch message
      const message = formatBatchNotificationMessage(
        req.subscriptionName,
        req.newItems,
      );

      // 3. Send Telegram message (with permanent error detection)
      await ctx.run('send-telegram', async () => {
        await sendTelegramMessageWithErrorHandling(
          Number(telegramChatId),
          message,
        );
      });

      // 4. Update notification stats (notificationStats table)
      //    Note: one batch notification counts as 1, not by item count
      await ctx.run('update-stats', async () => {
        const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

        await db
          .insert(notificationStats)
          .values({
            userId: req.userId,
            date: today,
            count: '1',
          })
          .onConflictDoUpdate({
            target: [notificationStats.userId, notificationStats.date],
            set: {
              count: sql`(${notificationStats.count}::int + 1)::text`,
              updatedAt: new Date(),
            },
          });
      });

      return {
        sent: true,
        userId: req.userId,
        itemCount: req.newItems.length,
      };
    },

    /**
     * Send generic message (no stats recording, for system notifications etc.)
     */
    sendMessage: async (
      ctx: restate.Context,
      req: { telegramChatId: string; message: string },
    ) => {
      await ctx.run('send-telegram', async () => {
        await sendTelegramMessageWithErrorHandling(
          Number(req.telegramChatId),
          req.message,
        );
      });

      return { sent: true };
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
        parse_mode: 'HTML',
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
    `🔔 <b>${escapeHtml(subscriptionName)}</b>`,
    '',
    items.length === 1 ? '有新版本发布：' : `有 ${items.length} 个新版本发布：`,
  ];

  // List each new version
  for (const item of items) {
    lines.push('');

    // Title (bold)
    const title = item.title ? escapeHtml(item.title) : item.id;
    if (item.url) {
      lines.push(`<b>• <a href="${item.url}">${title}</a></b>`);
    } else {
      lines.push(`<b>• ${title}</b>`);
    }

    // Date
    if (item.date_published) {
      const date = new Date(item.date_published);
      const dateStr = date.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
      lines.push(`  📅 ${dateStr}`);
    }

    // Content (truncated)
    if (item.content_text) {
      const content = truncateContent(item.content_text, MAX_CONTENT_LENGTH);
      if (content) {
        lines.push(`  ${escapeHtml(content)}`);
      }
    }
  }

  return lines.join('\n');
}

/**
 * Escape HTML special characters
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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
