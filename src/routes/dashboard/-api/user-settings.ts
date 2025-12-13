import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import type { NotificationMode } from '~/db/schema';
import { db, schema } from '~/db';
import { auth } from '~auth/server';

/** Default settings for users without a userSettings entry */
export const DEFAULT_USER_SETTINGS = {
  notificationMode: 'paused' as NotificationMode,
  scheduledDailyPushTime: null,
  pausedReason: null,
} as const;

export interface UserSettingsResponse {
  notificationMode: NotificationMode;
  scheduledDailyPushTime: number | null;
  pausedReason: string | null;
}

/**
 * Get user settings for the current user.
 * Returns default settings if no userSettings entry exists.
 */
export const getUserSettings = createServerFn({
  method: 'GET',
}).handler(async (): Promise<UserSettingsResponse> => {
  const request = getRequest();
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session) {
    throw new Error('Unauthorized');
  }

  const userSettings = await db.query.userSettings.findFirst({
    where: eq(schema.userSettings.userId, session.user.id),
  });

  if (!userSettings) {
    return { ...DEFAULT_USER_SETTINGS };
  }

  return {
    notificationMode: userSettings.notificationMode,
    scheduledDailyPushTime: userSettings.scheduledDailyPushTime,
    pausedReason: userSettings.pausedReason,
  };
});

// Save user settings schema
const SaveUserSettingsSchema = z
  .object({
    notificationMode: z.enum(['paused', 'daily']),
    /** Hour in UTC (0-23). Required when notificationMode is 'daily'. */
    scheduledDailyPushTime: z.number().int().min(0).max(23).nullable(),
  })
  .refine(
    (data) => {
      // scheduledDailyPushTime is required when mode is 'daily'
      if (data.notificationMode === 'daily') {
        return data.scheduledDailyPushTime !== null;
      }
      return true;
    },
    {
      message:
        'scheduledDailyPushTime is required when notification mode is daily',
      path: ['scheduledDailyPushTime'],
    },
  );

export type SaveUserSettingsInput = z.infer<typeof SaveUserSettingsSchema>;

/**
 * Save user settings for the current user.
 * Uses upsert to create or update the settings.
 */
export const saveUserNotificationSettings = createServerFn({
  method: 'POST',
})
  .inputValidator(SaveUserSettingsSchema)
  .handler(async ({ data }): Promise<UserSettingsResponse> => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request.headers });

    if (!session) {
      throw new Error('Unauthorized');
    }

    const userId = session.user.id;

    // Upsert user settings
    // Clear pausedReason when user manually changes notification settings
    await db
      .insert(schema.userSettings)
      .values({
        userId,
        notificationMode: data.notificationMode,
        scheduledDailyPushTime: data.scheduledDailyPushTime,
        pausedReason: null,
      })
      .onConflictDoUpdate({
        target: schema.userSettings.userId,
        set: {
          notificationMode: data.notificationMode,
          scheduledDailyPushTime: data.scheduledDailyPushTime,
          pausedReason: null,
          updatedAt: new Date(),
        },
      });

    return {
      notificationMode: data.notificationMode,
      scheduledDailyPushTime: data.scheduledDailyPushTime,
      pausedReason: null,
    };
  });
