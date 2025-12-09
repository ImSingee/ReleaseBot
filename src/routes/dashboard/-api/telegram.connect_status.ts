import { queryOptions } from '@tanstack/react-query';
import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { and, eq } from 'drizzle-orm';
import { auth } from '~auth/server';
import { db, schema } from '~/db';

export interface TelegramConnectStatus {
  telegramChatId: string | null;
  telegramBindId: string | null;
}

function generateBindCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 18; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export const getTelegramConnectStatus = createServerFn({
  method: 'GET',
}).handler(async (): Promise<TelegramConnectStatus> => {
  const request = getRequest();
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session) {
    throw new Error('Unauthorized');
  }

  const userId = session.user.id;

  // Check if user already has a telegram channel with chatId
  const channel = await db.query.notificationChannels.findFirst({
    where: and(
      eq(schema.notificationChannels.userId, userId),
      eq(schema.notificationChannels.type, 'telegram'),
    ),
  });

  if (channel?.telegramChatId) {
    return {
      telegramChatId: channel.telegramChatId,
      telegramBindId: null,
    };
  }

  // No telegramChatId, check for existing bind code
  let verification = await db.query.verificationCodes.findFirst({
    where: and(
      eq(schema.verificationCodes.userId, userId),
      eq(schema.verificationCodes.type, 'telegram_bind_id'),
    ),
  });

  if (!verification) {
    // Generate and store a new bind code
    const code = generateBindCode();
    const [newVerification] = await db
      .insert(schema.verificationCodes)
      .values({
        code,
        type: 'telegram_bind_id',
        userId,
        value: {},
      })
      .returning();
    verification = newVerification;
  }

  return {
    telegramChatId: null,
    telegramBindId: verification.code,
  };
});

export const telegramConnectStatusQueryOptions = queryOptions({
  queryKey: ['telegram', 'connect_status'],
  queryFn: () => getTelegramConnectStatus(),
  refetchOnWindowFocus: true,
});
