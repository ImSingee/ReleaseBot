import { and, eq } from 'drizzle-orm';
import { sendTelegramMessage } from './telegram';
import { db, schema } from '~/db';

type TelegramUser = {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
};

type BindResult =
  | { success: true }
  | { success: false; error: 'invalid_code' | 'already_bound' };

export async function handleBindCommand(
  chatId: number,
  bindCode: string,
  from: TelegramUser,
) {
  const chatIdStr = String(chatId);

  const result = await db.transaction(async (tx): Promise<BindResult> => {
    // Try to delete and get the verification code in one operation
    const deletedRows = await tx
      .delete(schema.verificationCodes)
      .where(
        and(
          eq(schema.verificationCodes.code, bindCode),
          eq(schema.verificationCodes.type, 'telegram_bind_id'),
        ),
      )
      .returning();

    const userId = deletedRows[0]?.userId;

    if (!userId) {
      return { success: false, error: 'invalid_code' };
    }

    // Check if this chat is already bound to another account
    const existingChannel = await tx.query.notificationChannels.findFirst({
      where: eq(schema.notificationChannels.telegramChatId, chatIdStr),
    });

    if (existingChannel && existingChannel.userId !== userId) {
      return { success: false, error: 'already_bound' };
    }

    // Check if user already has a telegram channel
    const userChannel = await tx.query.notificationChannels.findFirst({
      where: and(
        eq(schema.notificationChannels.userId, userId),
        eq(schema.notificationChannels.type, 'telegram'),
      ),
    });

    const info = {
      from,
    };

    if (userChannel) {
      // Update existing channel
      await tx
        .update(schema.notificationChannels)
        .set({ telegramChatId: chatIdStr, info })
        .where(eq(schema.notificationChannels.id, userChannel.id));
    } else {
      // Create new channel
      await tx.insert(schema.notificationChannels).values({
        userId,
        name: 'Telegram',
        type: 'telegram',
        info,
        telegramChatId: chatIdStr,
      });
    }

    return { success: true };
  });

  // Send response based on result
  if (!result.success) {
    const message =
      result.error === 'invalid_code'
        ? '❌ Invalid or expired code. Please get a new code from the dashboard.'
        : '❌ This Telegram account is already connected to another user.';
    await sendTelegramMessage(chatId, message);
    return;
  }

  await sendTelegramMessage(
    chatId,
    '✅ Successfully connected! You will now receive release notifications here.',
  );
}
